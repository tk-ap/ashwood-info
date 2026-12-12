import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {test} from 'node:test';
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const context={window:{}};
runInNewContext(read('thresholds.js'),context);
const {galleryThresholds,crossesGalleryThreshold}=context.window;

for(const [name,d] of Object.entries(galleryThresholds)){
 test(name+' opens across the doorway, not elsewhere on the wall',()=>{
   const side=d.axis==='x'?'z':'x';
   const at=(depth,offset)=>({[d.axis]:d.plane+depth*d.direction,[side]:d.middle+offset});
   assert.ok(crossesGalleryThreshold(at(-7,0),at(5,0),d));
   assert.ok(crossesGalleryThreshold(at(-4,d.half+2),at(4,d.half-4),d));
   assert.ok(crossesGalleryThreshold(at(5,d.half+1),at(7,d.half-2),d));
   assert.ok(!crossesGalleryThreshold(at(-7,d.half+8),at(4,d.half+8),d));
   assert.ok(!crossesGalleryThreshold(at(5,0),at(4,0),d));
   assert.ok(!crossesGalleryThreshold(at(5,0),at(5,3),d));
   assert.ok(!crossesGalleryThreshold(at(-8,0),at(-1,0),d));
 });
}
test('In Progress has both movement transitions wired to the shared threshold checks',()=>{
 const studio=read('studio.js');
 assert.match(studio,/crossesGalleryThreshold\(from,to,galleryThresholds\.studioIn\)/);
 assert.match(studio,/crossesGalleryThreshold\(pose,\{x,z:z\+dz\},galleryThresholds\.studioOut\)\)\{returnToExhibition\(true\)/);
});
