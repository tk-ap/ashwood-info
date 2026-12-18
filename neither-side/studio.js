'use strict';
// Independent scene and camera: no studio interaction writes to the main gallery layout.
{
  const exhibition=$('exhibition-main'), studio=$('studio-room');
  const deck=$('studio-stage'), view=$('studio-viewport'), scene=$('studio-world');
  const panels=[...scene.querySelectorAll('.exhibit')].map(work=>[...work.querySelectorAll('.exhibit-face')]);
  const centers=[-120,120];
  const prev=$('studio-prev'), next=$('studio-next'), turn=$('studio-turn');
  let item=0, side=0, motion=0;
  let origin=null, originalScroll=0, pose=null, resumeRoam=false;
  const roomHash='#in-progress';
  const clearHash=()=>history.replaceState(history.state,'',location.pathname+location.search);
  const withoutMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const depth=()=>deck.clientWidth<540?220:258;
  const park=(i,s)=>({x:centers[i],z:s?-depth():depth(),yaw:s?Math.PI:0});
  function paint(p) {
    pose=p;
    const f=Math.min(deck.clientWidth*.82,deck.clientHeight*.9);
    view.style.perspective=f+'px';
    scene.dataset.artSide=p.z>2?'near':p.z< -2?'far':'edge';
    scene.style.transform=`translateZ(${f}px) rotateX(${p.pitch??0}rad) rotateY(${p.yaw}rad) translate3d(${-p.x}px, 152px, ${-p.z}px)`;
    panels.forEach(faces=>faces.forEach((face,s)=>{
      const showing=scene.dataset.artSide===(s?'far':'near');
      face.tabIndex=showing?0:-1;
      face.setAttribute('aria-hidden',String(!showing));
    }));
  }
  function caption() {
    $('studio-count').textContent='Work '+(item+1)+' of '+panels.length;
    $('studio-status').hidden=side===0;
    $('studio-face-title').textContent=panels[item][side].querySelector('img').alt;
    prev.disabled=Boolean(motion)||item===0;
    next.disabled=Boolean(motion)||item===panels.length-1;
    turn.disabled=Boolean(motion);
    $('studio-detail').disabled=Boolean(motion);
  }
  function animate(sample, finish, duration) {
    if(withoutMotion()) {paint(sample(1));finish();return;}
    let start;
    function frame(now) {
      start??=now;
      const t=Math.min(1,(now-start)/duration);
      paint(sample(t*t*(3-2*t)));
      if(t<1)motion=requestAnimationFrame(frame);
      else {motion=0;finish();}
    }
    motion=requestAnimationFrame(frame);
    caption();
  }
  function walkTo(target) {
    if(motion||target===item||!panels[target])return;
    const from=pose,to=park(target,side);
    animate(t=>interpolateStudio(from,to,t),()=>{item=target;caption();},700);
  }
  function walkAround() {
    if(motion)return;
    const center=centers[item], from=side, toward=item===0?-1:1, distance=depth();
    const begin=()=>animate(t=>{
      const angle=Math.PI*(from?1-t:t);
      const x=center+toward*150*Math.sin(angle), z=distance*Math.cos(angle);
      return {x,z,yaw:Math.atan2(center-x,z)};
    },()=>{side=1-from;paint(park(item,side));caption();},1200);
    const current=pose,dock=park(item,from);
    if(Math.hypot(current.x-dock.x,current.z-dock.z)>5||Math.abs(current.yaw-dock.yaw)>.05||Math.abs(current.pitch??0)>.05)
      animate(t=>interpolateStudio(current,dock,t),begin,460);
    else begin();
  }
  function closeStudy() {
    if(motion)return;
    const shown=panels[item][side].querySelector('img');
    const large=shown.cloneNode();
    if(side)open(shown.alt,large,paragraph('Work in progress'));
    else open(shown.alt,large);
  }
  // Coordinates of the shared doorway in the main scene and in studio-local space.
  const doorX=-436, doorZ=-580, interiorZ=-970;
  let transitioning=false, galleryPose=null;
  world.append($('annex-architecture').content.cloneNode(true));
  world.classList.add('has-annex');
  const door=$('annex-door');
  function showStudio(throughDoor) {
    if(location.hash!==roomHash)history.replaceState(history.state,'',roomHash);
    exhibition.hidden=true;
    studio.hidden=false;
    $('studio-title').focus({preventScroll:true});
    if(!throughDoor){paint(park(item,side));caption();window.scrollTo(0,0);return;}
    item=0;side=0;
    // These are the same position relative to the door on either side of the scene handoff.
    const entry={x:0,z:(doorZ-80)-interiorZ,yaw:0};
    const first=park(item,side);
    paint(entry);
    deck.scrollIntoView({block:'start',behavior:'instant'});
    animate(t=>interpolateStudio(entry,first,t),()=>{transitioning=false;caption();},720);
  }
  function interpolateStudio(a,b,t){
    const v=interpolate({...a,y:0,pitch:a.pitch??0},{...b,y:0,pitch:b.pitch??0},t);
    return {x:v.x,z:v.z,yaw:v.yaw,pitch:v.pitch};
  }
  function approachDoor(opener,alreadyAtDoor=false){
    if(transitioning||!studio.hidden)return false;
    transitioning=true;
    origin=opener;
    originalScroll=window.scrollY;
    resumeRoam=freeWalking;
    galleryPose={...camera};
    if(resumeRoam)window.galleryFreeRoam?.set(false,false);
    stage.classList.add('is-crossing-annex');
    const waypoint={x:doorX,y:-152,z:alreadyAtDoor?galleryPose.z:-380,yaw:0,pitch:0};
    const through={...waypoint,z:doorZ-80};
    const approach=perimeterWalk(galleryPose,waypoint);
    const goThrough=()=>animateCamera(alreadyAtDoor?560:920,
      t=>interpolate(waypoint,through,t),()=>{
        stage.classList.remove('is-crossing-annex');
        showStudio(true);
        if(withoutMotion())transitioning=false;
      });
    animateCamera(alreadyAtDoor?200:Math.min(2000,620+Math.hypot(waypoint.x-galleryPose.x,waypoint.z-galleryPose.z)*1.3),
      approach,goThrough);
    return true;
  }
  function returnToExhibition(walked=false){
    if(transitioning||studio.hidden)return;
    transitioning=true;
    cancelAnimationFrame(motion);motion=0;
    const from=pose;
    studioRoam.reset();
    const exit={x:0,z:382,yaw:Math.PI};
    const lineUp={x:0,z:from.z,yaw:Math.PI};
    const atThreshold=()=>{
      studio.hidden=true;
      exhibition.hidden=false;
      if(location.hash===roomHash)clearHash();
      const shared={x:doorX,y:-152,z:doorZ-80,yaw:Math.PI,pitch:0};
      const inside={...shared,z:-380};
      placeCamera(shared);
      resizeCamera();
      document.getElementById('stage').scrollIntoView({block:'start',behavior:'instant'});
      stage.classList.add('is-crossing-annex');
      animateCamera(900,t=>interpolate(shared,inside,t),()=>{
        const finish=()=>{
          stage.classList.remove('is-crossing-annex');
          if(walked||resumeRoam)window.galleryFreeRoam?.set(true,false);
          if(!walked){
            window.scrollTo(0,originalScroll);
            origin?.focus({preventScroll:true});
          }
          transitioning=false;
        };
        if(walked)finish();
        else animateCamera(880,perimeterWalk(inside,galleryPose),finish);
      });
    };
    if(walked)animate(t=>interpolateStudio(from,exit,t),atThreshold,480);
    else animate(t=>interpolateStudio(from,lineUp,t),()=>{
      animate(t=>interpolateStudio(lineUp,exit,t),atThreshold,920);
    },550);
  }
  function openLinkedRoom(){
    if(location.hash!==roomHash||!studio.hidden||transitioning)return;
    enterGallery(false);
    if(freeWalking)window.galleryFreeRoam?.set(false,false);
    setSketchStop(1);
    galleryPose=sketchPosition(sketches[1]);
    placeCamera(galleryPose);
    origin=door; originalScroll=0; resumeRoam=true;
    try{resumeRoam=sessionStorage.getItem('ashwood-gallery-navigation-mode')!=='guided';}catch{}
    showStudio(false);
  }
  window.galleryStudioDoor={
    cross(from,to){
      if(!crossesGalleryThreshold(from,to,galleryThresholds.studioIn))return false;
      return approachDoor(door,true);
    }
  };
  window.addEventListener('hashchange',openLinkedRoom);
  door.addEventListener('click',()=>approachDoor(door));
  $('studio-exit').addEventListener('click',()=>returnToExhibition());
  $('studio-exit-door').addEventListener('click',()=>returnToExhibition());
  turn.addEventListener('click',walkAround);
  prev.addEventListener('click',()=>walkTo(item-1));
  next.addEventListener('click',()=>walkTo(item+1));
  $('studio-detail').addEventListener('click',closeStudy);
  panels.forEach((faces,i)=>faces.forEach(face=>face.addEventListener('click',()=>{
    if(motion||transitioning)return;
    item=i;caption();closeStudy();
  })));
  const studioRoam=installRoomRoam({
    viewport:view,stick:$('studio-stick'),
    enabled:()=>!studio.hidden&&!transitioning&&!motion&&!modal.open,
    move(a,b,dt){
      const dx=(a*Math.cos(pose.yaw)-b*Math.sin(pose.yaw))*180*dt;
      const dz=(a*Math.sin(pose.yaw)+b*Math.cos(pose.yaw))*180*dt;
      const can=(x,z)=>Math.abs(x)<391&&Math.abs(z)<369&&
        !centers.some(center=>Math.abs(x-center)<100&&Math.abs(z)<18);
      let {x,z}=pose;
      if(can(x+dx,z))x+=dx;
      if(crossesGalleryThreshold(pose,{x,z:z+dz},galleryThresholds.studioOut)){returnToExhibition(true);return;}
      if(can(x,z+dz))z+=dz;
      paint({...pose,x,z});
      const n=Math.abs(x-centers[0])<=Math.abs(x-centers[1])?0:1;
      const face=z>2?0:z< -2?1:side;
      if(item!==n||side!==face){item=n;side=face;caption();}
    },
    look(yaw,pitch){paint({...pose,yaw:pose.yaw+yaw,pitch:Math.max(-.75,Math.min(.43,(pose.pitch??0)+pitch))});}
  });
  window.addEventListener('resize',()=>{if(!studio.hidden&&!motion&&pose)paint(pose);});
  document.addEventListener('keydown',event=>{
    if(studio.hidden||modal.open||event.altKey||event.metaKey||event.ctrlKey||event.shiftKey||event.key!=='Escape')return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!transitioning)returnToExhibition();
  },true);
  openLinkedRoom();
}
