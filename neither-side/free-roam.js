'use strict';
(() => {
  const stage = document.getElementById('stage');
  const viewport = document.getElementById('viewport');
  const toggle = document.getElementById('free-mode');
  const overlay = document.getElementById('free-ui');
  const stick = document.getElementById('free-stick');
  const keys = new Set();
  const clamp = (value,min,max)=>Math.min(max,Math.max(min,value));
  let thumb, look, timer=0, then=0, suppress=false;
  let inputX=0,inputY=0;
  const padding=17;
  const solids = [
    ...works.map((_,i)=>({x:(i-galleryMidpoint)*spacing,z:0,hw:82,hd:3})),
    ...sketches.map(({x,z,yaw})=>({x,z,hw:yaw===0?86:56,hd:yaw===0?56:86})),
    {x:745,z:406,hw:73,hd:51},
    {x:852,z:340,hw:39,hd:41},
  ];
  function canStand(x,z) {
    return x>=-910 && x<=910 && z>=-557 && z<=557 &&
      !solids.some(o=>Math.abs(x-o.x)<o.hw+padding && Math.abs(z-o.z)<o.hd+padding);
  }
  function offset(x,z,dx,dz) {
    // Resolve one axis at a time so movement slides along a wall instead of sticking.
    if(canStand(x+dx,z))x+=dx;
    if(canStand(x,z+dz))z+=dz;
    return {x,z};
  }
  function frame(next) {
    placeCamera(next);
    const current=Math.max(0,Math.min(works.length-1,Math.round(next.x/spacing+galleryMidpoint)));
    const side=next.z>12?0:next.z< -12?1:perspective;
    if(current!==stop||side!==perspective){stop=current;perspective=side;render();}
  }
  function still() { cancelAnimationFrame(timer);timer=0;then=0; }
  function drive(now) {
    timer=0;
    if(!freeWalking||modal.open)return;
    const dt=then?Math.min(.04,(now-then)/1000):0;
    then=now;
    let x=inputX+Number(keys.has('d'))-Number(keys.has('a'));
    let y=inputY+Number(keys.has('s'))-Number(keys.has('w'));
    const yaw=camera.yaw+(Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft')))*dt*1.9;
    const pitch=clamp(camera.pitch+(Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown')))*dt*1.45,-.94,.45);
    const mag=Math.max(1,Math.hypot(x,y));x/=mag;y/=mag;
    const pace=196*dt;
    const prior={x:camera.x,z:camera.z};
    const dx=(x*Math.cos(yaw)-y*Math.sin(yaw))*pace;
    const dz=(x*Math.sin(yaw)+y*Math.cos(yaw))*pace;
    const position=offset(prior.x,prior.z,dx,dz);
    // Probe in the intended direction even if the wall stops the camera.
    // Block this probe at the existing furniture/art collision volumes.
    const probe={x:prior.x+dx,z:prior.z+dz};
    const clear=!solids.some(o=>Math.abs(probe.x-o.x)<o.hw+padding && Math.abs(probe.z-o.z)<o.hd+padding);
    frame({...camera,...position,yaw,pitch});
    if(clear&&(window.galleryStudioDoor?.cross(prior,probe)||window.galleryViewingDoor?.cross(prior,probe)))return;
    if(keys.size||inputX||inputY)timer=requestAnimationFrame(drive);else then=0;
  }
  function wake(){if(!timer && (keys.size||inputX||inputY))timer=requestAnimationFrame(drive);}
  function stickAt(e){
    const rect=stick.getBoundingClientRect(), radius=32;
    const dx=e.clientX-rect.left-rect.width/2,dy=e.clientY-rect.top-rect.height/2;
    const magnitude=Math.hypot(dx,dy), divisor=Math.max(radius,magnitude);
    inputX=magnitude<4?0:dx/divisor;
    inputY=magnitude<4?0:dy/divisor;
    stick.style.setProperty('--stick-x',inputX*radius+'px');
    stick.style.setProperty('--stick-y',inputY*radius+'px');
    wake();
  }
  function resetInput(){
    thumb=null;look=null;inputX=0;inputY=0;suppress=false;
    stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');
    keys.clear();still();
  }
  function set(on,reframe=true) {
    if(on===freeWalking)return;
    resetInput();
    if(on){
      enterGallery(false);
      exitListening(false);
      setSketchStop(null);
      cancelAnimationFrame(animationFrame);animationFrame=0;
    }
    freeWalking=on;
    toggle.textContent=on?'guided walk':'free roam';
    toggle.setAttribute('aria-pressed',String(on));
    overlay.hidden=!on;
    stage.classList.toggle('is-free',on);
    stage.closest('.walk').classList.toggle('is-free',on);
    if(!on&&reframe)walk(stop);else render();
  }
  const navigationModeKey='ashwood-gallery-navigation-mode';
  function startDefault(){
    let mode;
    try{mode=sessionStorage.getItem(navigationModeKey);}catch{}
    if(mode!=='guided')set(true,false);
  }
  toggle.addEventListener('click',()=>{
    const roaming=!freeWalking;
    try{sessionStorage.setItem(navigationModeKey,roaming?'roam':'guided');}catch{}
    set(roaming);
  });
  stick.addEventListener('pointerdown',e=>{
    if(!freeWalking||thumb!==null)return;
    e.preventDefault();
    thumb=e.pointerId;stick.setPointerCapture(e.pointerId);stickAt(e);
  });
  stick.addEventListener('pointermove',e=>{if(e.pointerId===thumb)stickAt(e);});
  for(const action of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(action,e=>{
    if(e.pointerId!==thumb)return;
    thumb=null;inputX=0;inputY=0;
    stick.style.setProperty('--stick-x','0px');stick.style.setProperty('--stick-y','0px');
  });
  viewport.addEventListener('pointerdown',e=>{
    if(!freeWalking||look!==null||e.button!==0||modal.open)return;
    suppress=false;
    look={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:camera.yaw,pitch:camera.pitch,active:false};
  });
  viewport.addEventListener('pointermove',e=>{
    if(e.pointerId!==look?.id)return;
    const dx=e.clientX-look.x,dy=e.clientY-look.y;
    if(!look.active&&Math.hypot(dx,dy)<6)return;
    if(!look.active){viewport.setPointerCapture(e.pointerId);look.active=true;}
    suppress=true;
    frame({...camera,yaw:look.yaw-dx*.006,pitch:clamp(look.pitch+dy*.0045,-.94,.45)});
  });
  for(const action of ['pointerup','pointercancel','lostpointercapture','pointerleave']) viewport.addEventListener(action,e=>{
    if(e.pointerId===look?.id && (action!=='pointerleave'||!look.active))look=null;
  });
  viewport.addEventListener('click',e=>{
    if(freeWalking&&suppress&&e.detail>0){e.preventDefault();e.stopPropagation();suppress=false;}
  },true);
  const gameKeys = /^(?:[wasd]|Arrow(?:Left|Right|Up|Down))$/;
  document.addEventListener('keydown',e=>{
    if(!freeWalking||modal.open||e.metaKey||e.ctrlKey||e.altKey||e.target.closest?.('input,textarea,[contenteditable]'))return;
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(!gameKeys.test(key))return;
    e.preventDefault();keys.add(key);wake();
  });
  document.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
  window.addEventListener('blur',resetInput);
  modal.addEventListener('close',resetInput);
  window.galleryFreeRoam={set,startDefault};
  if(document.getElementById('entry').hidden&&location.hash!=='#in-progress')startDefault();
})();
