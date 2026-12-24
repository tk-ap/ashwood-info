import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync, existsSync } from 'node:fs';
import handler from '../api/_neither-side-interaction.mjs';

test('the existing Work cards lead into the hosted exhibit', () => {
  const source = readFileSync(new URL('../work/index.html', import.meta.url), 'utf8');
  assert.match(source, /class="practice practice--physical" href="\/neither-side\/"/);
  assert.match(source, /href="\/neither-side\/digital-exhibition-design.html"/);
  assert.ok(!source.includes('ashwood-neither-side.hire-tkashwood.chatgpt.site'));
});

test('exhibit pages keep local assets and navigation inside their own route', () => {
  for (const page of ['index.html', 'machine.html', 'viewing-room.html', 'digital-exhibition-design.html']) {
    const source = readFileSync(new URL(`../neither-side/${page}`, import.meta.url), 'utf8');
    for (const match of source.matchAll(/(?:src|href)="([^"#]+)"/g)) {
      const target = new URL(match[1], `https://example.test/neither-side/${page}`);
      if (target.origin !== 'https://example.test') continue;
      assert.ok(target.pathname.startsWith('/neither-side/'), target.href);
      assert.ok(existsSync(new URL(`..${target.pathname}`, import.meta.url)), target.href);
    }
  }
});

test('tap relay sends only the allowlisted tuple and respects privacy controls', async context => {
  const requests = [];
  context.mock.method(globalThis, 'fetch', async (...args) => {
    requests.push(args);
    return new Response(null, { status: 204 });
  });
  const invoke = async (body, headers = {}, method = 'POST') => {
    const response = { setHeader() {}, end() {} };
    await handler({ method, body, headers: { host: 'preview.vercel.app', origin: 'https://preview.vercel.app', 'content-type': 'application/json', ...headers } }, response);
    return response.statusCode;
  };
  assert.equal(await invoke(['gallery', 'enter', '-'], { cookie: 'private', authorization: 'private' }), 204);
  assert.equal(requests.length, 1);
  assert.deepEqual(requests[0][1].headers, { 'Content-Type': 'application/json', Origin: 'https://ashwood-neither-side.hire-tkashwood.chatgpt.site' });
  assert.equal(requests[0][1].body, '["gallery","enter","-"]');
  assert.equal(await invoke(['gallery', 'enter', '-'], { 'sec-gpc': '1' }), 204);
  assert.equal(await invoke(['gallery', 'enter', '-'], { dnt: '1' }), 204);
  assert.equal(await invoke(['gallery', 'enter', '-'], { origin: 'https://other.test' }), 403);
  assert.equal(await invoke(['gallery', 'enter', '-', 'personal data']), 400);
  assert.equal(await invoke(['gallery', 'unknown', '-']), 400);
  assert.equal(await invoke('x'.repeat(129)), 413);
  assert.equal(await invoke([], {}, 'GET'), 405);
  assert.equal(requests.length, 1);
});


test('Neither Side includes an explicit collector first-refusal signup', () => {
  const source = readFileSync(new URL('../neither-side/index.html', import.meta.url), 'utf8');
  assert.match(source, /id="collector-interest"/);
  assert.match(source, /First refusal, before public release\./);
  assert.match(source, /action="\/api\/neither-side-collectors"/);
  assert.match(source, /name="consent"/);
  assert.match(source, /name="email"/);
  assert.ok(existsSync(new URL('../neither-side/collector-interest.js', import.meta.url)));
  assert.ok(existsSync(new URL('../api/neither-side-collectors.mjs', import.meta.url)));
});


test('artwork inquiries and offers explain the gallery-first collection and link to collector signup', () => {
  const source = readFileSync(new URL('../neither-side/gallery.js', import.meta.url), 'utf8');
  assert.match(source, /Thank you for asking and for your interest in purchasing my art\./);
  assert.match(source, /core collection is being held for its first in-person gallery showcase/);
  assert.match(source, /private list for collectors who want first refusal/);
  assert.match(source, /Print availability varies by artwork/);
  assert.match(source, /digital gallery is always open/);
  assert.match(source, /Join the private collector list/);
  assert.match(source, /collector-interest/);
});
