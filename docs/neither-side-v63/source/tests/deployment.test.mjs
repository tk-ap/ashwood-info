import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import worker from '../dist/server/index.js';

test('built Worker preserves gallery routes and aggregates taps in SQLite',async () => {
  const sql = new DatabaseSync(':memory:');
  try {
    sql.exec(await readFile('drizzle/0000_gallery_clicks.sql','utf8'));
    const origin='https://neither.example';
    const env={
      ASSETS:{fetch: async req => {
        const path=new URL(req.url).pathname;
        if (path.endsWith('.mp4')) {
          assert.equal(req.headers.get('range'),'bytes=0-31');
          const bytes = path === '/art/sketchbook-loop.mp4'
            ? await readFile('dist/client'+path) : new Uint8Array(1200);
          return new Response(bytes,{status:200, headers:{'content-length':String(bytes.byteLength),'content-type':'video/mp4'}});
        }
        return new Response(await readFile('dist/client'+path));
      }},
      GALLERY_METRICS:{prepare: query => ({bind: (...values) => ({run: async () => sql.prepare(query).run(...values)})})},
    };
    for (const path of ['/', '/machine.html']) {
      const page=await worker.fetch(new Request(origin+path),env);
      assert.equal(page.status,200,path);
      const html=await page.text();
      assert.doesNotMatch(html,/asking-price|\$[35],000/);
      for (const copy of ['interaction-metrics.js','Prints may be available on request.','make an offer']) assert.ok(html.includes(copy),copy);
    }
    const video=await worker.fetch(new Request(origin+'/art/human-nothing.mp4',{headers:{range:'bytes=0-31'}}),env);
    assert.equal(video.status,206);
    assert.equal(video.headers.get('content-range'),'bytes 0-31/1200');
    assert.equal((await video.arrayBuffer()).byteLength,32);
    const catalog=await readFile('dist/client/works.js','utf8');
    assert.doesNotMatch(catalog,/originalAskingPrice|price\s*:/);
    const workCount=runInNewContext(catalog+'\nworks.length');
    assert.equal(workCount,5);
    const studio=await (await worker.fetch(new Request(origin+'/'),env)).text();
    assert.equal((studio.match(/>WORK IN PROGRESS</g)||[]).length,2);
    assert.ok(studio.includes('id="studio-room" aria-labelledby="studio-title" hidden'));
    assert.match(studio, /id="annex-door"[^>]*aria-label="Walk into In Progress"/);
    assert.doesNotMatch(studio,/studio-nearby|studio-entrance/);
    assert.match(studio,/id="studio-world"[^]*?class="exhibit-face near-face"[^]*?i-could-never-hate-you\.webp[^]*?class="exhibit-face far-face"[^]*?love-thy-self\.webp[^]*?class="exhibit-face near-face"[^]*?green-crowned-portrait\.webp[^]*?class="exhibit-face far-face"[^]*?abstract-collage\.webp/);
    for(const key of ['i-could-never-hate-you','love-thy-self','green-crowned-portrait','abstract-collage']){
      const photo=await worker.fetch(new Request(origin+'/art/in-progress/'+key+'.webp'),env);
      assert.equal(photo.status,200);
      const bytes=Buffer.from(await photo.arrayBuffer());
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
    }
    assert.match(studio,/class="exhibition-wall-title" role="group" aria-label="Neither Side by TK Ashwood"/);
    assert.doesNotMatch(studio,/id="index"|id="statement"/);
    assert.match(studio,/id="exhibition-wall-checklist"/);
    assert.match(studio,/aria-label="Read about TK Ashwood and the artist statement"/);
    for(const key of ['love-is-not-poison','yellow-totem-face','untitled-trust','green-yellow-canvas']){
      const canvas=await worker.fetch(new Request(origin+'/art/canvas/'+key+'.webp'),env);
      assert.equal(canvas.status,200);
      assert.equal(Buffer.from(await canvas.arrayBuffer()).toString('ascii',8,12),'WEBP');
    }
    assert.doesNotMatch(studio,/id="left-wall-studies"/);
    assert.match(studio,/id="process-loop" muted playsinline loop preload="none"/);
    const footage=await worker.fetch(new Request(origin+'/art/sketchbook-loop.mp4',{headers:{range:'bytes=0-31'}}),env);
    assert.equal(footage.status,206);
    assert.match(footage.headers.get('content-type'),/video\/mp4/);
    assert.match(footage.headers.get('content-range'),/^bytes 0-31\//);
    assert.equal(Buffer.from(await footage.arrayBuffer()).toString('ascii',4,8),'ftyp');
    const hanging = await (await worker.fetch(new Request(origin+'/exhibition-walls.js'),env)).text();
    assert.match(hanging,/green-yellow-canvas\.webp',x:540,width:172/);
    assert.match(hanging,/\.\.\.canvases,\s*\{title:paperTitle,src:'art\/wall\/green-red-portrait\.webp',x:750,width:51/);
    assert.match(hanging,/\$\('wall-canvases'\)\.append\(mount\)/);
    const paper=await worker.fetch(new Request(origin+'/art/wall/green-red-portrait.webp'),env);
    assert.equal(paper.status,200);
    assert.equal(Buffer.from(await paper.arrayBuffer()).toString('ascii',8,12),'WEBP');
    for(let i=0;i<2;i++) {
      const click=await worker.fetch(new Request(origin+'/api/gallery-interaction',{method:'POST',headers:{origin,'content-type':'application/json'},body:'["gallery","inquiry","human"]'}),env);
      assert.equal(click.status,204);
    }
    const entries=sql.prepare('SELECT page,action,work,taps FROM gallery_click_counts').all().map(x=>({...x}));
    assert.deepEqual(entries,[{page:'gallery',action:'inquiry',work:'human',taps:2}]);
  } finally {sql.close();}
});
