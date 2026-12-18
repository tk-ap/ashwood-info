'use strict';
{
  const doorZ=galleryThresholds.viewingIn.middle;
  const portal=document.createElement('a');
  portal.id='viewing-room-door';
  portal.className='viewing-room-door';
  portal.href='/neither-side/viewing-room.html';
  portal.setAttribute('aria-label','Enter the viewing room');
  for(const part of ['depth','return left','return right','floor','lintel','curtain left','curtain right']){
    const panel=document.createElement('i');
    panel.className='passage-'+part;
    panel.setAttribute('aria-hidden','true');
    portal.append(panel);
  }
  const label=document.createElement('span');
  label.textContent='Viewing room';
  portal.append(label);
  world.append(portal);
  const shade=document.createElement('div');
  shade.className='passage-shade';
  shade.setAttribute('aria-hidden','true');
  document.body.append(shade);

  let crossing=false;
  function go(){
    if(crossing)return false;
    crossing=true;
    const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    const arrive=()=>window.location.assign(portal.href+'#through-passage');
    if(reduced){arrive();return true;}
    const from={...camera}, landing={x:-922,z:doorZ,y:-152,yaw:-Math.PI/2,pitch:0};
    window.galleryFreeRoam?.set(false,false);
    animateCamera(680,t=>{
      shade.style.opacity=String(Math.max(0,(t-.62)/.38));
      return interpolate(from,landing,t);
    },arrive);
    return true;
  }
  portal.addEventListener('click',event=>{
    if(event.defaultPrevented||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||event.button!==0)return;
    event.preventDefault();
    go();
  });
  window.galleryViewingDoor={
    cross(from,to){
      if(!crossesGalleryThreshold(from,to,galleryThresholds.viewingIn))return false;
      return go();
    }
  };
  addEventListener('pageshow',({persisted})=>{
    if(!persisted)return;
    shade.style.opacity='0';
    if(!crossing)return;
    crossing=false;
    enterGallery(false);
    placeCamera({x:-795,y:-152,z:doorZ,yaw:-Math.PI/2,pitch:0});
    render();
    window.galleryFreeRoam?.startDefault();
  });
  if(location.hash==='#viewing-room-return'){
    enterGallery(false);
    perspective=1;
    placeCamera({x:-740,y:-152,z:doorZ,yaw:Math.PI/2,pitch:0});
    render();
    window.galleryFreeRoam?.startDefault();
    history.replaceState(history.state,'',location.pathname+location.search);
  }
}
