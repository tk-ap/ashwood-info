import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
const publicFile=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('artwork clicks open the close-up without starting a walk',()=>{
 const gallery=publicFile('gallery.js');
 const click=gallery.match(/face\.onclick = \(\) => \{([\s\S]*?)\n    \};/)?.[1];
 assert.match(click,/stop = index;[\s\S]*?perspective = side;[\s\S]*?closeup\(\)/);
 assert.doesNotMatch(click,/\bwalk\(/);
 assert.match(gallery,/content\[0\] instanceof HTMLImageElement[\s\S]*?galleryArtworkZoom\(content\[0\]\)/);
 assert.match(publicFile('art-zoom.js'),/scales=\[1,1\.5,2,3\]/);
 assert.match(publicFile('art-zoom.css'),/overflow:auto/);
});
test('the reverse face is titled Letter to Father Time',()=>{
 const works=publicFile('works.js');
 assert.match(works,/\['Letter to Father Time','time'\]/);
 assert.doesNotMatch(works,/Letter to Father Time \/ Repentance/);
});
