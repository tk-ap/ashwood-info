'use strict';
// Use the exact displayed image: no replacement pixels, and preserve its crop.
window.galleryArtworkZoom=image=>{
  const viewer=document.createElement('figure');
  viewer.className='art-zoom';
  const frame=document.createElement('div');
  frame.className='art-zoom-frame';
  frame.tabIndex=0;
  frame.setAttribute('role','region');
  frame.setAttribute('aria-label','Artwork detail. Scroll or use the arrow keys to pan when zoomed.');
  const surface=document.createElement('div');
  surface.className='art-zoom-surface';
  image.draggable=false;
  surface.append(image);
  frame.append(surface);
  const controls=document.createElement('div');
  controls.className='art-zoom-controls';
  const make=(label,text)=>{
    const b=document.createElement('button');
    b.type='button';b.setAttribute('aria-label',label);b.textContent=text;return b;
  };
  const minus=make('Zoom out','−'),plus=make('Zoom in','+'),fit=make('Fit the artwork','Fit');
  const status=document.createElement('output');
  status.setAttribute('aria-live','polite');
  controls.append(minus,status,plus,fit);
  viewer.append(frame,controls);
  const scales=[1,1.5,2,3];
  let step=0,grab=null;
  function size(center=false){
    if(!image.naturalWidth||!image.naturalHeight||!frame.clientWidth||!frame.clientHeight)return;
    const width=frame.clientWidth,height=frame.clientHeight;
    const previousX=frame.scrollWidth,previousY=frame.scrollHeight;
    const anchorX=center ? .5 : (frame.scrollLeft+width/2)/previousX;
    const anchorY=center ? .5 : (frame.scrollTop+height/2)/previousY;
    const scale=Math.min(width/image.naturalWidth,height/image.naturalHeight)*scales[step];
    viewer.style.setProperty('--art-width',image.naturalWidth*scale+'px');
    viewer.style.setProperty('--art-height',image.naturalHeight*scale+'px');
    frame.scrollLeft=frame.scrollWidth*anchorX-width/2;
    frame.scrollTop=frame.scrollHeight*anchorY-height/2;
  }
  function zoom(index){
    step=Math.max(0,Math.min(scales.length-1,index));
    viewer.toggleAttribute('data-zoomed',step>0);
    status.textContent=Math.round(scales[step]*100)+'%';
    minus.disabled=step===0;plus.disabled=step===scales.length-1;
    size();
  }
  minus.onclick=()=>zoom(step-1);plus.onclick=()=>zoom(step+1);fit.onclick=()=>zoom(0);
  frame.addEventListener('keydown',e=>{
    if(!['+','=','-','0'].includes(e.key))return;
    e.preventDefault();zoom(e.key==='0'?0:step+(e.key==='-'?-1:1));
  });
  frame.addEventListener('pointerdown',e=>{
    if(!step||e.button!==0||e.pointerType==='touch')return;
    frame.setPointerCapture(e.pointerId);
    grab={id:e.pointerId,x:e.clientX,y:e.clientY,left:frame.scrollLeft,top:frame.scrollTop};
    viewer.setAttribute('data-panning','');
  });
  frame.addEventListener('pointermove',e=>{
    if(e.pointerId!==grab?.id)return;
    frame.scrollLeft=grab.left+grab.x-e.clientX;
    frame.scrollTop=grab.top+grab.y-e.clientY;
  });
  for(const action of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(action,e=>{
    if(e.pointerId!==grab?.id)return;
    grab=null;viewer.removeAttribute('data-panning');
  });
  const onLoad=()=>size(true);
  image.addEventListener('load',onLoad);
  const observer=new ResizeObserver(size.bind(null,false));
  observer.observe(frame);
  zoom(0);
  return {viewer,dispose(){observer.disconnect();image.removeEventListener('load',onLoad);}};
};
