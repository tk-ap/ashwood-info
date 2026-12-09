'use strict';
window.installRoomRoam = ({viewport,stick,enabled,move,look})=>{
 const keys=new Set();
 let thumb=null,drag=null,x=0,y=0,raf=0,previous=0,swallow=false;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 const dials=()=>{stick.style.setProperty('--jx',x*32+'px');stick.style.setProperty('--jy',y*32+'px');};
 const allowed=k=>/^(?:[wasd]|Arrow(?:Left|Right|Up|Down))$/.test(k);
 const key=e=>e.key.length===1?e.key.toLowerCase():e.key;
 const reset=()=>{keys.clear();thumb=null;drag=null;x=y=0;swallow=false;dials();cancelAnimationFrame(raf);raf=previous=0;};
 function frame(now){
  raf=0;if(!enabled()){reset();return;}
  const dt=previous?Math.min(.04,(now-previous)/1000):0;previous=now;
  const a=x+Number(keys.has('d'))-Number(keys.has('a')),b=y+Number(keys.has('s'))-Number(keys.has('w')),m=Math.max(1,Math.hypot(a,b));
  if(dt){if(a||b)move(a/m,b/m,dt);
   const yaw=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
   const pitch=Number(keys.has('ArrowUp'))-Number(keys.has('ArrowDown'));
   if(yaw||pitch)look(yaw*dt*1.8,pitch*dt*1.2);}
  if(x||y||keys.size)raf=requestAnimationFrame(frame);else previous=0;
 }
 const wake=()=>{if(!raf)raf=requestAnimationFrame(frame);};
 function steer(e){
  const r=stick.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,d=Math.hypot(dx,dy),m=Math.max(32,d);
  x=d<4?0:dx/m;y=d<4?0:dy/m;dials();wake();
 }
 stick.addEventListener('pointerdown',e=>{if(!enabled()||thumb!==null)return;e.preventDefault();thumb=e.pointerId;stick.setPointerCapture(thumb);steer(e);});
 stick.addEventListener('pointermove',e=>{if(e.pointerId===thumb)steer(e);});
 for(const t of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(t,e=>{if(e.pointerId!==thumb)return;thumb=null;x=y=0;dials();});
 viewport.addEventListener('pointerdown',e=>{if(!enabled()||e.button!==0||drag)return;swallow=false;drag={id:e.pointerId,x:e.clientX,y:e.clientY,started:false};});
 viewport.addEventListener('pointermove',e=>{
  if(!enabled()||drag?.id!==e.pointerId)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.started&&Math.hypot(dx,dy)<6)return;
  if(!drag.started){viewport.setPointerCapture(e.pointerId);drag.started=true;}
  swallow=true;drag.x=e.clientX;drag.y=e.clientY;
  look(-dx*.006,clamp(dy*.0045,-.32,.32));
 });
 for(const t of ['pointerup','pointercancel','lostpointercapture','pointerleave'])viewport.addEventListener(t,e=>{if(drag?.id===e.pointerId&&(t!=='pointerleave'||!drag.started))drag=null;});
 viewport.addEventListener('click',e=>{if(swallow&&e.detail){e.preventDefault();e.stopPropagation();swallow=false;}},true);
 document.addEventListener('keydown',e=>{const k=key(e);if(!enabled()||!allowed(k)||e.altKey||e.metaKey||e.ctrlKey||e.target.closest?.('input,textarea,[contenteditable]'))return;e.preventDefault();keys.add(k);wake();});
 document.addEventListener('keyup',e=>keys.delete(key(e)));
 addEventListener('blur',reset);
 return {reset};
};
