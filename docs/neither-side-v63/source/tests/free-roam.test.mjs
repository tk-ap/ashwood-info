import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
const gallery=readFileSync(new URL('../public/gallery.js',import.meta.url),'utf8');
const code=readFileSync(new URL('../public/free-roam.js',import.meta.url),'utf8');
test('movement stays inside the room and slides along art and tables',()=>{
  const el={addEventListener(){}};
  const state={document:{getElementById:()=>el,addEventListener(){}},
    window:{addEventListener(){}},modal:el,works:Array(5).fill({}),galleryMidpoint:2,spacing:250,
  };
  const sketches=gallery.slice(gallery.indexOf('const sketches ='),gallery.indexOf('const sketchWalks ='));
  const instrumented=code.replace('window.galleryFreeRoam={set,startDefault};','window.galleryFreeRoam={set,canStand,offset};');
  runInNewContext(sketches+instrumented,state);
  const {canStand,offset}=state.window.galleryFreeRoam;
  assert.equal(canStand(911,100),false);
  assert.equal(canStand(0,558),false);
  assert.equal(canStand(0,0),false);
  assert.equal(canStand(874,-470),false);
  assert.equal(canStand(-805,-460),false);
  assert.equal(canStand(-600,-339),true);
  assert.equal(canStand(-696,-533),false,'first tabletop blocks motion along its long edge');
  assert.equal(canStand(745,406),false);
  assert.equal(canStand(625,0),true);
  const slide=offset(20,25,7,-10);
  assert.equal(slide.x,27);
  assert.equal(slide.z,25);
});
