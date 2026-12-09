'use strict';
{
  const doorZ=-180, threshold=-895;
  const portal=document.createElement('a');
  portal.id='viewing-room-door';
  portal.className='viewing-room-door';
  portal.href='/viewing-room.html';
  portal.setAttribute('aria-label','Enter the viewing room');
  const label=document.createElement('span');
  label.textContent='Viewing room';
  portal.append(label);
  world.append(portal);
  let crossing=false;
  // The frame is on an empty stretch of the left wall. Either walk up to
  // the threshold or select the physical doorway to enter.
  window.galleryViewingDoor={
    cross(position){
      if(crossing||position.x>threshold||Math.abs(position.z-doorZ)>53)return false;
      crossing=true;
      const landing={...camera,x:-920,z:doorZ,y:-152,yaw:Math.PI/2,pitch:0};
      const from={...camera};
      window.galleryFreeRoam?.set(false,false);
      animateCamera(350,t=>interpolate(from,landing,t),()=>window.location.assign(portal.href));
      return true;
    }
  };
  if(location.hash==='#viewing-room-return'){
    // A normal same-tab link brings people inside the building, at the door.
    enterGallery(false);
    perspective=1;
    placeCamera({x:-705,y:-152,z:doorZ,yaw:-Math.PI/2,pitch:0});
    render();
    window.galleryFreeRoam?.startDefault();
    history.replaceState(history.state,'',location.pathname+location.search);
  }
}
