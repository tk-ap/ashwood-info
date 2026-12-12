import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const code = readFileSync(new URL('../public/gallery.js', import.meta.url), 'utf8');
const start = code.indexOf('function move(delta)');
const end = code.indexOf('function orbitPose',start);
test('Keep walking moves along both aisles and goes around the outward end', () => {
  const buttons = {prev:{},next:{},detail:{},'stage-prev':{},'stage-next':{}};
  const log = [];
  const state = {
    $: id => buttons[id],
    stop: 0, perspective: 0, sketchStop: null, listening: false, animationFrame: 0, works: Array(5), sketchWalks: [],
    roomDirection: () => state.perspective ? -1 : 1,
    walk: index => { log.push(['walk',index]); state.stop=(index+state.works.length)%state.works.length; },
    walkAround: direction => {log.push(['turn',direction]); state.perspective=1-state.perspective;},
    closeup: () => {},
  };
  runInNewContext(code.slice(start,end),state);
  for(let i=0;i<4;i++) buttons.next.onclick();
  assert.equal(state.stop,4);
  state.animationFrame=1;
  buttons.next.onclick();
  assert.equal(log.length,4);
  state.animationFrame=0;
  buttons.next.onclick();
  assert.deepEqual(log.at(-1),['turn',1]);
  assert.equal(state.stop,4);
  assert.equal(state.perspective,1);
  for(let i=0;i<4;i++) buttons.next.onclick();
  buttons.next.onclick();
  assert.deepEqual(log.at(-1),['turn',-1]);
  assert.equal(state.stop,0);
  assert.equal(state.perspective,0);
  buttons.next.onclick();
  buttons.prev.onclick();
  assert.deepEqual(log.slice(-2),[['walk',1],['walk',0]]);
});

test('each active camera aisle shows only the physical face on that side', () => {
  const world = { style: {}, dataset: {} };
  const state = { world, focalLength: 300, camera: null };
  const functions = code.slice(code.indexOf('function placeCamera('),code.indexOf('function resizeCamera('));
  runInNewContext(functions,state);
  const css = readFileSync(new URL('../public/pov.css', import.meta.url), 'utf8');
  // Even if a browser composites a rotated photo's backface, the other
  // photo is explicitly hidden. From the edge, neither photo is displayed.
  const hidden = {
    near: ['far-face'],
    edge: ['exhibit-face'],
    far: ['near-face'],
  };
  assert.match(css,/\.exhibit-face\{visibility:hidden;pointer-events:none\}/);
  for (const [aisle,faces] of Object.entries(hidden)) {
    for (const face of faces) {
      const selector = '[data-art-side="' + aisle + '"] .' + face;
      assert.ok(css.includes(selector), selector);
    }
  }
  for (const direction of [1,-1]) {
    for (const t of [0,.2,.499,.5,.501,.8,1]) {
      const z = direction * 283 * Math.cos(Math.PI*t);
      const expected = t < .499 ? (direction > 0 ? 'near' : 'far') :
        t > .501 ? (direction > 0 ? 'far' : 'near') : 'edge';
      state.placeCamera({x:0,y:-152,z,pitch:0,yaw:direction * Math.PI * t});
      assert.equal(world.dataset.artSide,expected,'aisle for direction ' + direction + ' at ' + t);
    }
  }
});

test('the back-wall pair and side-wall pair hug their walls and use open crossings', () => {
  const source = code.slice(code.indexOf('const sketches ='),code.indexOf('function sketchImage'));
  const route = code.slice(code.indexOf('function sketchPosition('),code.indexOf('function approachSketch('));
  const vectors = code.slice(code.indexOf('function interpolate('),code.indexOf('function placeCamera('));
  const result = runInNewContext(source+route+vectors+`
    sketches.map(sketch=>{
      const to=sketchPosition(sketch);
      const from={x:-500,y:-152,z:-Math.sign(to.z)*283,yaw:0,pitch:0};
      const route=perimeterWalk(from,to);
      const frames=Array.from({length:201},(_,i)=>route(i/200));
      const crosses=frames.filter(p=>Math.abs(p.z)<35).map(p=>p.x);
      return {x:sketch.x,z:sketch.z,toX:to.x,toZ:to.z,yaw:to.yaw,crosses,frames};
    });
  `,{works:Array(5),galleryMidpoint:2,spacing:250});
  for (const t of result) {
    if(t.yaw===0){
      assert.equal(t.z-56,-580,'outer tabletop edge meets the back wall');
      assert.equal(t.toX,t.x);
      assert.equal(t.toZ,t.z+185);
    }else{
      assert.equal(t.x+56,930,'outer tabletop edge meets the side wall');
      assert.ok(t.z+86<0,'side-wall tables stay away from the listening nook');
      assert.equal(t.toX,689);
      assert.equal(t.toZ,t.z);
      assert.equal(t.yaw,Math.PI/2);
    }
    assert.ok(t.crosses.length && t.crosses.every(x=>Math.abs(x)>=124 && Math.abs(x)%250===125));
    for(let i=1;i<t.frames.length;i++){
      const a=t.frames[i-1], b=t.frames[i];
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z)<15,'no jump at a corner');
    }
  }
  const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.doesNotMatch(html,/id="browse-sketches"/);
  assert.match(html,/<section id="held-sketch"/);
  const inspect=code.slice(code.indexOf('function inspectSketch('),code.indexOf('function settleCamera('));
  assert.doesNotMatch(inspect,/modal\.showModal/);
  assert.match(inspect,/button\('view close up', \(\) => \{[\s\S]*?open\(sketch\.faces\[face\]/);
  assert.equal((inspect.match(/\bopen\(/g)||[]).length,1,'only the optional close-up button opens the lightbox');
});

test('first arrival is closer on phone and desktop without changing the return aisle', () => {
  const state = {stage:{clientWidth:390}, perspective:0, galleryMidpoint:2, spacing:250};
  state.roomDirection=()=>state.perspective ? -1 : 1;
  runInNewContext(code.slice(code.indexOf('function positionFor('),code.indexOf('function interpolate(')),state);
  assert.equal(state.positionFor(0).z,224);
  assert.equal(state.positionFor(1).z,283);
  state.stage.clientWidth=1100;
  assert.equal(state.positionFor(0).z,268);
  assert.equal(state.positionFor(1).z,320);
  state.perspective=1;
  assert.equal(state.positionFor(0).z,-320);
});

test('the guided walk leads to both table groups, then resume the same aisle',()=>{
  const buttons={prev:{},next:{},detail:{},'stage-prev':{},'stage-next':{}};
  const log=[];
  const state={
    $:id=>buttons[id],stop:0,perspective:0,sketchStop:null,animationFrame:0,listening:false,works:Array(5),
    roomDirection:()=>state.perspective?-1:1,closeup(){},
    approachSketch(index){state.sketchStop=index;log.push('table:'+index);},
    walk(index){state.sketchStop=null;state.stop=index;log.push('art:'+index);},
    walkAround(){state.perspective=1-state.perspective;log.push('turn');},
  };
  runInNewContext(code.slice(code.indexOf('const sketchWalks ='),code.indexOf('function sketchImage'))+code.slice(start,end),state);
  buttons.next.onclick();
  buttons.next.onclick();
  buttons.next.onclick();
  assert.deepEqual(log,['table:1','table:0','art:1']);
  buttons.prev.onclick();
  buttons.prev.onclick();
  buttons.prev.onclick();
  assert.deepEqual(log.slice(-3),['table:0','table:1','art:0']);
  state.stop=4;
  buttons.next.onclick();
  buttons.next.onclick();
  buttons.next.onclick();
  buttons.next.onclick();
  assert.deepEqual(log.slice(-4),['turn','table:3','table:2','art:3']);
  assert.equal(state.perspective,1);
});

test('the threshold glance has a clear line to both back-wall tabletops',()=>{
  const sightline=code.slice(code.indexOf('function entrySightline('),code.indexOf('function enterGallery('));
  const tables=code.slice(code.indexOf('const sketches ='),code.indexOf('const sketchWalks ='));
  const {entrySightline,sketches}=runInNewContext(tables+sightline+';({entrySightline,sketches})');
  assert.equal(entrySightline(580),0);
  assert.ok(entrySightline(224)<.0001);
  const z=410, x=-500-182*entrySightline(z);
  for(const table of sketches.slice(0,2)){
    assert.equal(table.yaw,0);
    for(const edge of [-86,86]){
      const atArt=x+((table.x+edge)-x)*z/(z-table.z+56);
      for(const work of [-500,-250,0,250,500]) assert.ok(Math.abs(atArt-work)>82);
    }
  }
});
