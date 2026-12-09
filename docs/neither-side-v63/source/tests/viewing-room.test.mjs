import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {test} from 'node:test';
const get=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('public door and room connect inside the same site without pop-ups or embedded pages',()=>{
 const door=get('viewing-door.js'), room=get('viewing-room.html');
 assert.match(door,/portal\.href='\/viewing-room.html'/);
 assert.match(get('free-roam.js'),/towardViewingRoom&&window\.galleryViewingDoor\?\.cross\(position\)/);
 assert.match(room,/id="room-exit"[^>]+href="\/index\.html#viewing-room-return"/);
 assert.match(door,/location\.hash==='#viewing-room-return'[\s\S]*?enterGallery\(false\)/);
 assert.doesNotMatch(room, /<iframe|target="_blank"|viewing-room-study/);
});
test('only the approved six silent segments and six posters ship publicly',()=>{
 const assets=readdirSync(new URL('../public/viewing-footage/',import.meta.url));
 const room=get('viewing-room.html');
 const sources=[...room.matchAll(/src:'viewing-footage\/([^']+)'/g)].map(x=>x[1]);
 assert.equal(sources.length,6);
 assert.equal(new Set(sources).size,6);
 assert.equal(assets.length,12);
 for(const s of sources)assert.ok(assets.includes(s));
 assert.match(room,/queue=viewingCycle\(playlist,clipIndex\)/);
 assert.equal([...room.matchAll(/group:'create-consume'/g)].length,2);
});
