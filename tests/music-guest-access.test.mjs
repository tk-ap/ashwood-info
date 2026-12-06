import assert from "node:assert/strict";
import { createServer } from "node:http";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { musicAccess } from "../api/_music-access.mjs";

test("demoDanceR offers anonymous listening without collecting contact details", async (t) => {
  const pg = new PGlite();
  const realStore = process.env.ASHWOOD_MUSIC_STORE_ID;
  process.env.ASHWOOD_MUSIC_STORE_ID = "test-fixture";
  const db = () => (strings, ...values) => pg.query(
    strings.reduce((sql, part, i) => sql + (i ? `$${i}` : "") + part, ""),
    values,
  ).then(({ rows }) => rows);
  const subscriptions = [];
  const reads = [];
  const server = createServer(async (req, res) => {
    const track = /^\/music\/listen\/([^/]+)$/.exec(req.url)?.[1];
    req.query = track ? { list: "music-media", track } : { list: "music-access" };
    let incoming = "";
    for await (const chunk of req) incoming += chunk;
    req.body = incoming;
    await musicAccess(req, res, {
      db,
      subscribe: (req, res) => {
        subscriptions.push(req.body);
        res.writeHead(303, { Location: "/music" }).end();
      },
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
    if (realStore === undefined) delete process.env.ASHWOOD_MUSIC_STORE_ID;
    else process.env.ASHWOOD_MUSIC_STORE_ID = realStore;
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
  assert.deepEqual(subscriptions, []);

  const listeningRoom = await fetch(base + "/music", { headers: { Cookie: cookie } });
  assert.equal(listeningRoom.status, 200);
  assert.match(await listeningRoom.text(), /havingmyway/);
  const sample = await fetch(base + "/music/listen/02-havingmyway.mp3", {
    headers: { Cookie: cookie, Range: "bytes=0-2" },
  });
  assert.equal(sample.status, 206);
  assert.equal(await sample.text(), "abc");
  assert.equal(reads.at(-1).options.access, "private");

  const signed = await submit({ name: "Listener", contact: "guest@example.com", updates: "yes" });
  assert.equal(signed.status, 303);
  assert.deepEqual(subscriptions, [{ email: "guest@example.com", first_name: "Listener" }]);
});
