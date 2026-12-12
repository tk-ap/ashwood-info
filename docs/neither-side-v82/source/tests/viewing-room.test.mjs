import assert from 'node:assert/strict';
import {readFileSync, readdirSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
const get=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('public door and room connect inside the same site without pop-ups or embedded pages',()=>{
 const door=get('viewing-door.js'), room=get('viewing-room.html');
 assert.match(door,/portal\.href='\/viewing-room.html'/);
 assert.match(get('free-roam.js'),/galleryViewingDoor\?\.cross\(prior,probe\)/);
 assert.match(room,/id="room-exit-door"[^>]+href="\/index\.html#viewing-room-return"/);
 assert.match(room,/crossesGalleryThreshold\(pose,next,galleryThresholds\.viewingOut\)/);
 assert.match(room,/id="room-exit"[^>]+href="\/index\.html#viewing-room-return"/);
 assert.match(door,/location\.hash==='#viewing-room-return'[\s\S]*?enterGallery\(false\)/);
 assert.doesNotMatch(room, /<iframe|target="_blank"|viewing-room-study/);
});
test('the six original and fifteen new silent excerpts ship with posters',()=>{
 const assets=readdirSync(new URL('../public/viewing-footage/',import.meta.url));
 const room=get('viewing-room.html');
 const sources=[...room.matchAll(/src:'viewing-footage\/([^']+)'/g)].map(x=>x[1]);
 assert.equal(sources.length,21);
 assert.equal(new Set(sources).size,21);
 assert.equal(assets.length,42);
 for(const s of sources)assert.ok(assets.includes(s));
 assert.match(room,/queue=viewingCycle\(playlist,clipIndex\)/);
 assert.equal([...room.matchAll(/group:'create-consume'/g)].length,2);
});
test('the full cut plays in a varied order without adjacent takes of the same subject',()=>{
 const room=get('viewing-room.html');
 const code=room.slice(room.indexOf('const playlist='),room.indexOf('const reduced='))+
   room.slice(room.indexOf('function viewingCycle('),room.indexOf('let queue='))+
   '({playlist,viewingCycle})';
 const {playlist,viewingCycle}=runInNewContext(code);
 assert.equal(playlist.length,21);
 assert.ok(playlist.reduce((sum,entry)=>sum+entry.duration,0)>100_000);
 let previous=-1;
 const firsts=new Set();
 for(let n=0;n<200;n++){
   const order=viewingCycle(playlist,previous);
   assert.equal(order.length,playlist.length);
   assert.equal(new Set(order).size,playlist.length);
   firsts.add(order[0]);
   for(const i of order){
     assert.notEqual(i,previous);
     if(playlist[i].group)assert.notEqual(playlist[i].group,playlist[previous]?.group);
     previous=i;
   }
 }
 assert.ok(firsts.size>6);
 for(const {poster,src,duration} of playlist){
   const read=f=>readFileSync(new URL('../public/'+f,import.meta.url));
   const data=read(src);
   assert.equal(data.toString('ascii',8,12),'WEBP');
   assert.equal(read(poster).toString('ascii',8,12),'WEBP');
   let total=0;
   for(let k=12;k+8<=data.length;){
     const size=data.readUInt32LE(k+4);
     if(data.toString('ascii',k,k+4)==='ANMF')total+=data.readUIntLE(k+20,3);
     k+=8+size+size%2;
   }
   if(!src.includes('create-consume') && !src.includes('sketchbook-displayed') &&
      !src.includes('love-thy-self-observation') && !src.includes('trust-canvas') &&
      !src.includes('green-red-portrait'))assert.equal(total,duration);
 }
});
