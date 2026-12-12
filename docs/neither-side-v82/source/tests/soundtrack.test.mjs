import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
const code=readFileSync(new URL('../public/soundtrack.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
const gallery=readFileSync(new URL('../public/gallery.js',import.meta.url),'utf8');

test('in-room controls drive one opt-in SoundCloud transport that stays mounted while roaming',()=>{
  const el=()=>({children:[],attrs:{},hidden:true,disabled:true,append(x){this.children.push(x);},
    setAttribute(k,v){this.attrs[k]=v;},removeAttribute(k){delete this.attrs[k];},classList:{toggle(){}}});
  const ids=Object.fromEntries(['soundtrack-toggle','corner-turntable','soundtrack-panel','soundtrack-embed','soundtrack-fallback','soundtrack-note','soundtrack-source','soundtrack-play','soundtrack-prev','soundtrack-next','soundtrack-quick-pause'].map(k=>[k,el()]));
  const head=el(), table=el(), events={};
  const origin={}, timers=new Map();
  ids.stage={getBoundingClientRect:()=>({left:8,top:60,width:390,height:420})};
  Object.assign(ids['soundtrack-panel'],{offsetWidth:330,offsetHeight:160,style:{setProperty:(k,v)=>{origin[k]=v;}}});
  const deck={getBoundingClientRect:()=>({left:190,right:234,top:340})};
  let playing=false, index=0, playCalls=0, pauseCalls=0;
  const Widget=()=>({
    bind(name,fn){events[name]=fn;},getCurrentSoundIndex(cb){cb(index);},
    play(){playCalls++; if (playCalls===1) {events.pause();return;} playing=true;events.play();},
    pause(){pauseCalls++;playing=false;events.pause();},
    skip(i){index=i;if(playing)events.play();}
  });
  Widget.Events={READY:'ready',PLAY:'play',PAUSE:'pause',FINISH:'finish',ERROR:'error'};
  const window={SC:{Widget}};
  runInNewContext(code,{window,document:{getElementById:k=>ids[k],querySelector:selector=>selector==='.nook-deck' ? deck : table,createElement:el,head},ResizeObserver:class{observe(){}},URL,URLSearchParams,setTimeout:(fn,ms)=>(timers.set(ms,fn),ms),clearTimeout:id=>timers.delete(id)});
  assert.equal(ids['soundtrack-embed'].children.length,0);
  window.gallerySoundtrack.prepare();
  const [frame]=ids['soundtrack-embed'].children;
  assert.equal(new URL(frame.src).searchParams.get('auto_play'),'false');
  assert.equal(new URL(frame.src).searchParams.get('url'),'https://api.soundcloud.com/playlists/2340569241');
  head.children[0].onload(); events.ready();
  assert.equal(playCalls,0);
  window.gallerySoundtrack.seated(true);
  assert.equal(origin['--console-x'],'39px');
  assert.equal(origin['--console-y'],'108px');
  ids['soundtrack-play'].onclick();
  assert.equal(ids['soundtrack-note'].textContent,'Starting the record…');
  timers.get(550)();
  ids['soundtrack-next'].onclick();
  assert.equal(playCalls,2);
  assert.equal(timers.has(1900),false);
  assert.equal(ids['soundtrack-note'].textContent,'2 / 5 · havingmyway');
  window.gallerySoundtrack.seated(false);
  assert.equal(pauseCalls,0);
  assert.equal(ids['soundtrack-quick-pause'].hidden,false);
  ids['soundtrack-quick-pause'].onclick();
  assert.equal(pauseCalls,1);
  window.gallerySoundtrack.prepare();
  assert.equal(ids['soundtrack-embed'].children.length,1);
  assert.match(html,/<section id="soundtrack-panel" class="listening-console"/);
  assert.doesNotMatch(html,/<aside id="soundtrack-panel"/);
});

test('turntable click walks camera to chair, then restores the same artwork and aisle',()=>{
  const log=[], attrs={}, els=new Map();
  const start=gallery.indexOf('const listeningAisleX');
  const end=gallery.indexOf('enter.onclick',start);
  const env={
    listening:false,freeWalking:false,sketchStop:null,stop:3,listeningOpener:null,camera:{x:250,y:-152,z:-320,yaw:Math.PI,pitch:0},
    stage:{clientWidth:390,classList:{add:x=>log.push(x),remove:x=>log.push('/'+x)}},
    $:id=>{if(!els.has(id))els.set(id,{tabIndex:0,focus:()=>log.push('focus:'+id)});return els.get(id);},
    enterGallery:()=>{},lookAt:(x,z)=>({x,z,yaw:0,pitch:0}),
    animateCamera:(_dur,fn,done)=>{
      attrs.route=Array.from({length:101},(_,i)=>fn(i/100));
      env.camera=attrs.route.at(-1);
      done();
    },
    interpolate:(a,b,t)=>Object.fromEntries(Object.keys(b).map(k=>[k,a[k]+(b[k]-a[k])*t])),
    walkingStep:()=>({lift:0,pitch:0}),
    positionFor:(i)=>({x:i*250-500,y:-152,z:-320,yaw:Math.PI,pitch:0}),
    window:{gallerySoundtrack:{prepare:()=>log.push('prepare'),seated:on=>log.push('seated:'+on)}},
  };
  runInNewContext(gallery.slice(start,end), env);
  env.$('corner-turntable').onclick();
  assert.equal(env.camera.z,141);
  assert.equal(env.camera.x,798);
  assert.equal(attrs.route[35].z,-320);
  assert.ok(attrs.route.filter(p=>Math.abs(p.z)<80).every(p=>p.x===798),
    'the camera crosses the exhibit line beyond the last artwork');
  assert.match(readFileSync(new URL('../public/pov.css',import.meta.url),'utf8'),
    /translate3d\(745px,0,406px\) rotateY\(180deg\)/);
  assert.ok(gallery.includes('cornerInView = sketchStop === null && (freeWalking || (perspective === 1 && stop === works.length - 1))'));
  assert.equal(env.listening,true);
  env.$('soundtrack-close').onclick();
  assert.equal(env.listening,false);
  assert.equal(env.stop,3);
  assert.equal(env.camera.z,-320);
  assert.equal(env.camera.x,250);
  assert.ok(attrs.route.filter(p=>Math.abs(p.z)<80).every(p=>p.x===798));
  assert.deepEqual(log,['prepare','is-listening','seated:true','focus:listening-title','/is-listening','seated:false','focus:corner-turntable']);
});
