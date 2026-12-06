import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { musicAccess } from "../api/_music-access.mjs";
import { musicSubscription } from "../api/_music-subscription.mjs";
import { getMusicSql, musicDeliveryFor } from "../api/_music-preview.mjs";
import { readFile } from "node:fs/promises";

test("demoDanceR offers anonymous listening without collecting contact details", async (t) => {
  const pg = new PGlite();
  const settings = {
    ASHWOOD_MUSIC_STORE_ID: "test-fixture",
    AGENTMAIL_API_KEY: "fixture-do-not-send",
    ASHWOOD_DATABASE_URL: "postgresql://fixture:fixture@example.com/production",
    ASHWOOD_MUSIC_PREVIEW_DATABASE_URL: "",
    ASHWOOD_MUSIC_PREVIEW_MAIL_KEY: "preview-fixture-do-not-send",
    ASHWOOD_MUSIC_PREVIEW_INBOX: "test-sender@agentmail.to",
    ASHWOOD_MUSIC_PREVIEW_RECIPIENT: "guest@example.com",
    VERCEL_ENV: "preview",
    VERCEL_URL: "music-release-test.vercel.app",
  };
  const oldSettings = Object.fromEntries(Object.keys(settings).map(key => [key, process.env[key]]));
  Object.assign(process.env, settings);
  assert.throws(() => getMusicSql(), /Isolated music preview database is not configured/);
  assert.equal(musicDeliveryFor("different@example.com"), null);
  const db = () => (strings, ...values) => pg.query(
    strings.reduce((sql, part, i) => sql + (i ? `$${i}` : "") + part, ""),
    values,
  ).then(({ rows }) => rows);
  const deliveries = [];
  const deliver = async message => { deliveries.push(message); };
  const subscribe = (req, res) => musicSubscription(req, res, { db, deliver });
  const reads = [];
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const track = /^\/music\/listen\/([^/]+)$/.exec(url.pathname)?.[1];
    req.query = { ...Object.fromEntries(url.searchParams), ...track ? { list: "music-media", track } : {} };
    let incoming = "";
    for await (const chunk of req) incoming += chunk;
    req.body = incoming;
    if (url.pathname === "/api/dispatch-subscribe" && req.query.list === "music") return subscribe(req, res);
    if (url.pathname === "/music/media/demoDanceR-share.jpg") {
      res.setHeader("Content-Type", "image/jpeg");
      return res.end(await readFile(new URL("../music/media/demoDanceR-share.jpg", import.meta.url)));
    }
    await musicAccess(req, res, {
      db,
      subscribe,
      readBlob: async (path, options) => {
        reads.push({ path, options });
        const partial = options.headers?.Range === "bytes=0-2";
        const response = new Response(partial ? "abc" : "abcdef", {
          headers: partial
            ? { "content-type": "audio/mpeg", "content-range": "bytes 0-2/6", "accept-ranges": "bytes" }
            : { "content-type": "video/mp4" },
        });
        return { stream: response.body, headers: response.headers };
      },
    });
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  t.after(async () => {
    await new Promise(resolve => server.close(resolve));
    await pg.close();
    for (const [key, value] of Object.entries(oldSettings)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
  const base = `http://127.0.0.1:${server.address().port}`;
  const submit = (data, origin = "https://ashwood-info.vercel.app") => fetch(base + "/music", {
    method: "POST", body: new URLSearchParams(data), headers: { Origin: origin }, redirect: "manual",
  });
  const entrance = await (await fetch(base + "/music")).text();
  assert.match(entrance, /<\/form>\s*<form class="music-entry__skip" method="post" action="\/music">\s*<button[^>]+name="intent" value="listen-anonymously">no thanks, just listen<\/button>/);
  assert.equal((await fetch(base + "/music/listen/02-havingmyway.mp3")).status, 403);
  assert.equal((await fetch(base + "/music/listen/hlf.mp4")).status, 200);
  assert.equal((await submit({ intent: "listen-anonymously" }, "https://example.com")).status, 403);
  assert.equal((await submit({})).status, 400);
  assert.equal((await submit({ name: "Listener", contact: "2135550101" })).status, 400);
  assert.match(entrance, /name="contact" type="email"/);
  assert.match(entrance, /property="og:title" content="demoDanceR — t.kap"/);
  assert.match(entrance, /property="og:image" content="https:\/\/ashwood-info\.vercel\.app\/music\/media\/demoDanceR-share\.jpg"/);
  const share = await fetch(base + "/music/media/demoDanceR-share.jpg");
  assert.equal(share.headers.get("Content-Type"), "image/jpeg");
  assert.deepEqual([...new Uint8Array(await share.arrayBuffer()).slice(0, 3)], [255, 216, 255]);

  const guest = await submit({
    intent: "listen-anonymously",
    name: "ignored name",
    contact: "ignored@example.com",
    updates: "yes",
  });
  assert.equal(guest.status, 303);
  assert.equal(guest.headers.get("Location"), "/music");
  const setCookie = guest.headers.get("Set-Cookie");
  assert.match(setCookie, /^ashwood_music=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400$/);
  const cookie = setCookie.split(";")[0];
  const { rows } = await pg.query("SELECT name, contact, contact_type, updates_requested_at FROM music_guest_access");
  assert.deepEqual(rows, [{ name: "", contact: "", contact_type: "anonymous", updates_requested_at: null }]);
  assert.deepEqual(deliveries, []);

  const listeningRoom = await fetch(base + "/music", { headers: { Cookie: cookie } });
  assert.equal(listeningRoom.status, 200);
  assert.match(await listeningRoom.text(), /havingmyway/);
  const sample = await fetch(base + "/music/listen/02-havingmyway.mp3", {
    headers: { Cookie: cookie, Range: "bytes=0-2" },
  });
  assert.equal(sample.status, 206);
  assert.equal(await sample.text(), "abc");
  assert.equal(reads.at(-1).options.access, "private");
  for (const track of ["03-lies.mp3", "04-sorryma.mp3"]) {
    const t = await fetch(base + "/music/listen/" + track, { headers: { Cookie: cookie, Range: "bytes=0-2" } });
    assert.equal(t.status, 206);
    assert.equal(await t.text(), "abc");
  }
  assert.equal((await submit({ name: "No opt-in", contact: "no-opt-in@example.com" })).status, 303);
  assert.deepEqual(deliveries, []);

  const rejected = await submit({ name: "Different", contact: "different@example.com", updates: "yes" });
  assert.match(rejected.headers.get("Location"), /releases=error/);
  assert.deepEqual(deliveries, []);
  const signed = await submit({ name: "Listener", contact: "guest@example.com", updates: "yes" });
  assert.equal(signed.status, 303);
  assert.match(signed.headers.get("Location"), /releases=pending/);
  assert.equal(deliveries.length, 1);
  assert.equal(deliveries[0].to, "guest@example.com");
  assert.equal(deliveries[0].inbox, "test-sender@agentmail.to");
  assert.equal(deliveries[0].apiKey, "preview-fixture-do-not-send");
  const urls = deliveries[0].text.match(/https:\/\/[^\s]+/g).map(value => new URL(value));
  assert.equal(urls.length, 2);
  for (const url of urls) assert.equal(url.origin, "https://music-release-test.vercel.app");
  const row = async () => (await pg.query("SELECT email, confirmed_at FROM music_release_subscribers")).rows[0];
  assert.equal((await row()).confirmed_at, null);
  const follow = async (url, method) => fetch(base + url.pathname + url.search, {
    method, redirect: "manual",
    ...(method === "POST" ? { body: new URLSearchParams({ token: url.searchParams.get("token") }) } : {}),
  });
  assert.match(await (await follow(urls[0], "GET")).text(), /Confirm release updates/);
  assert.equal((await row()).confirmed_at, null);
  const confirmation = await follow(urls[0], "POST");
  assert.match(confirmation.headers.get("Location"), /releases=confirmed/);
  assert.ok((await row()).confirmed_at);
  assert.match(await (await fetch(base + confirmation.headers.get("Location"))).text(), /You’re on the list/);
  assert.match(await (await follow(urls[1], "GET")).text(), /Unsubscribe from release updates/);
  assert.ok(await row());
  const unsubscribe = await follow(urls[1], "POST");
  assert.match(unsubscribe.headers.get("Location"), /releases=unsubscribed/);
  assert.equal(await row(), undefined);
});
