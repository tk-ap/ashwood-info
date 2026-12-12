'use strict';
// The walking thresholds sit just inside each door, before the wall collider.
window.galleryThresholds=Object.freeze({
  viewingIn:{axis:'x',direction:-1,plane:-857,middle:-180,half:61},
  viewingOut:{axis:'z',direction:1,plane:352,middle:0,half:61},
  studioIn:{axis:'z',direction:-1,plane:-548,middle:-436,half:62},
  studioOut:{axis:'z',direction:1,plane:355,middle:0,half:62}
});
window.crossesGalleryThreshold=(from,to,{axis,direction,plane,middle,half})=>{
  const lateral=axis==='x'?'z':'x';
  const forward=direction*(to[axis]-from[axis]);
  if(forward<=1e-5||direction*(to[axis]-plane)<0)return false;
  // Detect a diagonal step at the plane, or a visitor sliding into alignment
  // after reaching the wall. A purely sideways or outward step never enters.
  const distance=direction*(plane-from[axis]);
  const side=distance<=0?to[lateral]:
    from[lateral]+(to[lateral]-from[lateral])*Math.min(1,distance/forward);
  return Math.abs(side-middle)<=half;
};
