'use strict';
const $ = id => document.getElementById(id);
let stop = 0, perspective = 0, animationFrame = 0, previousFocus;
let listening = false, listeningOpener;
let freeWalking = false;
let sketchStop = null, queuedSketch = null;
let likes = {};
try { likes = JSON.parse(localStorage.getItem('ashwood-gallery-likes')) || {}; } catch {}
const modal = $('modal');
const modalBody = $('modal-body');

function circular(index) { return (index + works.length) % works.length; }
function path(key) { return signedArtFrames[key] ?? 'art/' + key + '.webp?v=3'; }
function sideLabel(work) { return work.faces.map(face => face[0]).join(' / '); }

function visibleFace(work) {
  return work.faces[perspective] ?? [work.faces[0][0], null];
}

function describeImage(img, work, decorative = false) {
  const [title,key] = visibleFace(work);
  img.src = path(key ?? 'unpictured');
  img.classList.toggle('unpictured', key === null);
  img.classList.toggle('landscape', key === null && work.faces[0][1] === 'morality');
  img.alt = decorative ? '' : key ? title : 'Reverse image unavailable for ' + title;
  img.draggable = false;
}

function roomDirection() { return perspective === 0 ? 1 : -1; }

function render() {
  const work = works[stop], [title,key] = visibleFace(work);
  const corner = $('corner-turntable');
  const cornerInView = sketchStop === null && (freeWalking || (perspective === 1 && stop === works.length - 1));
  corner.tabIndex = cornerInView ? 0 : -1;
  corner.setAttribute('aria-hidden', String(!cornerInView));
  exhibits.forEach((exhibit,index) => {
    const [name] = visibleFace(works[index]);
    for (const [side,face] of exhibit.faces.entries()) {
      face.tabIndex = side === perspective ? 0 : -1;
      face.setAttribute('aria-hidden', String(side !== perspective));
      face.setAttribute('aria-label','view ' + name.toLowerCase());
    }
  });
  $('room').textContent = work.room;
  $('title').textContent = title;
  $('film').hidden = !work.film;
  $('medium').textContent = key ? describeMedium(work) : 'Reverse image unavailable';
  $('position').textContent = 'Work ' + (stop + 1) + ' of ' + works.length;
  $('like').setAttribute('aria-pressed', String(Boolean(likes[work.faces[0][1]])));
  $('like').textContent = likes[work.faces[0][1]] ? '♥ liked' : '♡ like';
}

function walk(index) {
  if (freeWalking) window.galleryFreeRoam?.set(false,false);
  const fromSketch = sketchStop !== null;
  setSketchStop(null);
  exitListening(false);
  const target = circular(index);
  enterGallery(false);
  const from = camera;
  const to = positionFor(target);
  const follow = fromSketch ? perimeterWalk(from,to) : t => interpolate(from,to,t);
  const distance = Math.abs(to.x - from.x);
  const duration = Math.min(3000,850 + distance * 1.45);
  stop = target;
  render();
  animateCamera(duration, t => {
    const path = follow(t);
    const step = walkingStep(t,Math.max(1,Math.round(distance / 145)));
    if (!fromSketch) path.z += roomDirection() * Math.sin(Math.PI*t) ** 2 * Math.min(52,distance * .17);
    path.y += step.lift;
    path.pitch += step.pitch;
    return path;
  });
}

function button(label, action, metric, key) {
  const el = document.createElement('button');
  el.textContent = label.toLowerCase();
  el.onclick = action;
  if (metric) el.dataset.metric = metric;
  if (key) el.dataset.metricWork = key;
  return el;
}

let artworkZoom;
function open(title, ...content) {
  artworkZoom?.dispose();
  artworkZoom=null;
  $('modal-title').textContent = title;
  if(content[0] instanceof HTMLImageElement){
    artworkZoom=galleryArtworkZoom(content[0]);
    content[0]=artworkZoom.viewer;
  }
  modalBody.replaceChildren(...content);
  if (!modal.open) {
    previousFocus = document.activeElement;
    modal.showModal();
    $('close').focus();
  }
}

function paragraph(value) {
  const el = document.createElement('p');
  el.textContent = value;
  return el;
}
function closeup() {
  const work = works[stop], [title,key] = visibleFace(work);
  const img = new Image();
  describeImage(img,work);
  const content = key ? [img, paragraph(describeMedium(work))] : [paragraph('Reverse image unavailable.')];
  content.push(button('change your perspective', () => {
    changePerspective();
    closeup();
    modalBody.querySelector('[data-metric="perspective"]').focus();
  }, 'perspective'));
  if (work.film) content.push(button('watch the walkaround',showFilm, 'film'));
  open(title,...content);
}

function showFilm() {
  const work = works[stop];
  if (!work.film) return;
  const film = document.createElement('video');
  film.src = 'art/' + work.film + '.mp4';
  film.poster = path(work.faces[0][1]);
  film.controls = true;
  film.muted = true;
  film.playsInline = true;
  film.setAttribute('aria-label',sideLabel(work) + ' walkaround');
  open(sideLabel(work),film);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) film.play().catch(() => {});
}
$('film').onclick = showFilm;
modal.addEventListener('close',() => modalBody.querySelector('video')?.pause());

function move(delta) {
  if (sketchStop !== null) {
    const route = sketchWalks.find(candidate => candidate.tables.includes(sketchStop));
    if (!route) return;
    const cursor = route.tables.indexOf(sketchStop) + delta;
    if (cursor >= 0 && cursor < route.tables.length) approachSketch(route.tables[cursor],false);
    else {
      perspective = route.side;
      walk(delta > 0 ? route.after : route.before);
    }
    return;
  }
  if (listening) exitListening(false);
  const detour = sketchWalks.find(route => route.side === perspective &&
    stop === (delta > 0 ? route.before : route.after));
  if (detour) {
    approachSketch(delta > 0 ? detour.tables[0] : detour.tables.at(-1),false);
    return;
  }
  const direction = roomDirection();
  const target = stop + delta * direction;
  if (delta > 0 && (target < 0 || target >= works.length)) {
    // Follow the outside of the last work into the return aisle.
    if (!animationFrame) walkAround(direction);
    return;
  }
  walk(target);
}
function changePerspective() {
  perspective = 1 - perspective;
  placeCamera(positionFor(stop));
  render();
}
$('prev').onclick = () => move(-1);
$('next').onclick = () => move(1);
$('detail').onclick = closeup;
function orbitPose(origin,direction,progress) {
  const angle = Math.PI * progress;
  const x = origin.x + direction * 150 * Math.sin(angle);
  const z = origin.z * Math.cos(angle);
  const facing = origin.yaw - Math.sign(origin.z) * direction * angle;
  return lookAt(x,z,origin.x,0,facing);
}
function walkAround(direction = roomDirection(), progress = 0) {
  exitListening(false);
  const origin = positionFor(stop);
  const from = camera;
  animateCamera(2550 * (1 - progress), t => {
    const relative = progress + t * (1 - progress);
    const frame = orbitPose(origin,direction,relative);
    const blend = Math.min(1,t * 5);
    const point = interpolate(from,frame,blend * blend * (3 - 2 * blend));
    const step = walkingStep(t,3);
    point.y += step.lift;
    point.pitch += step.pitch;
    return point;
  },changePerspective);
}
$('turn').onclick = () => walkAround();
$('like').onclick = () => {
  const key = works[stop].faces[0][1];
  likes[key] = !likes[key];
  try { localStorage.setItem('ashwood-gallery-likes',JSON.stringify(likes)); } catch {}
  render();
};
function showInquiry(mode) {
  const name = sideLabel(works[stop]);
  const response = document.createElement('div');
  response.className = 'collector-response';
  response.append(
    paragraph('Thank you for asking and for your interest in purchasing my art.'),
    paragraph('The core collection is being held for its first in-person gallery showcase, so originals aren’t available for purchase just yet. I keep a private list for collectors who want first refusal after the exhibition — I’d be happy to add you.'),
    paragraph('Print availability varies by artwork, so not every piece has a print option. If a print is available, I can provide an individual quote with shipping and applicable tax included. The previously shared $60 price was for local pickup only. The digital gallery is always open if you’d like to spend time with the work.')
  );

  const status = paragraph('');
  status.setAttribute('role','status');
  const actions = document.createElement('div');
  actions.className = 'inquiry-actions';

  const collector = button('Join the private collector list', () => {
    if (modal.open) modal.close();
    const section = $('collector-interest');
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(() => $('collector-name')?.focus({ preventScroll: true }), 350);
  }, 'collector_interest');
  collector.classList.add('collector-cta');

  const link = document.createElement('a');
  link.className = 'dm';
  link.dataset.metric = 'instagram';
  link.href = 'https://ig.me/m/wai.iny';
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = 'message TK on Instagram';

  actions.append(collector, link);
  open('Thank you for your interest', response, paragraph('You were viewing: ' + name), actions, status);
}
$('inquire').onclick = () => showInquiry('inquiry');
$('offer').onclick = () => showInquiry('offer');
const artistStatementCopy = [
  'two realities, one object, and neither side front nor back. the observer decides.',
  'i’ve always been fascinated by the spectrum of duality and quantum entanglement, by the idea that two things can be apart and still be inseparably defined by and tethered to each other.',
  'that’s how i exist, too. nonbinary. queer. both at the same time. scaled to the curiosity of the observer.'
];
$('close').onclick = () => modal.close();
modal.addEventListener('close', () => {artworkZoom?.dispose();artworkZoom=null;previousFocus?.focus();});
document.addEventListener('keydown', event => {
  if (modal.open) return;
  if (!$('held-sketch').hidden) {
    if (event.key === 'Escape') putDownSketch(true);
    return;
  }
  if (listening && event.key === 'Escape') { exitListening(); return; }
  if (freeWalking || listening || !$('entry').hidden || modal.open || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (event.key === 'ArrowLeft') move(-1);
  if (event.key === 'ArrowRight') move(1);
});
const stage = $('stage');
let gesture;
let suppressClick = false;

function clearDrag() {
  stage.classList.remove('is-dragging');
}

stage.addEventListener('dragstart', event => event.preventDefault());
function startGesture(point, target, id) {
  suppressClick = false;
  if (freeWalking || listening || animationFrame || $('entry').contains(target) || !$('held-sketch').hidden) return;
  gesture = {id,x:point.clientX,y:point.clientY,artwork:sketchStop === null && exhibits[stop].element.contains(target),dx:0,dragging:false};
}

function trackGesture(point) {
  const dx = point.clientX - gesture.x;
  const dy = point.clientY - gesture.y;
  if (!gesture.dragging) {
    if (Math.max(Math.abs(dx),Math.abs(dy)) < 8) return false;
    if (Math.abs(dy) >= Math.abs(dx)) {
      gesture = undefined;
      return false;
    }
    gesture.dragging = true;
    stage.classList.add('is-dragging');
  }
  gesture.dx = dx;
  if (sketchStop !== null || matchMedia('(prefers-reduced-motion: reduce)').matches) return true;
  const shift = Math.max(-1, Math.min(1, dx / stage.clientWidth * 2));
  const origin = positionFor(stop);
  if (gesture.artwork) {
    gesture.orbitProgress = Math.min(.24, Math.abs(shift) * .28);
    placeCamera(orbitPose(origin,Math.sign(dx),gesture.orbitProgress));
  } else {
    placeCamera({...origin,x:origin.x - shift * 80,yaw:origin.yaw - shift * .42});
  }
  return true;
}

function endGesture(commit) {
  const {dragging,dx,artwork,orbitProgress = 0} = gesture;
  gesture = undefined;
  clearDrag();
  if (!dragging) return;
  if (sketchStop !== null) {
    if (!commit) return;
    suppressClick = true;
    if (Math.abs(dx) >= 45) move(dx < 0 ? 1 : -1);
    return;
  }
  if (!commit) { settleCamera(); return; }
  suppressClick = true;
  if (Math.abs(dx) < Math.min(90,Math.max(28,stage.clientWidth * .12))) { settleCamera(); return; }
  if (artwork) {
    walkAround(Math.sign(dx), orbitProgress);
  } else {
    move(dx < 0 ? 1 : -1);
  }
}

stage.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' || !event.isPrimary || event.button !== 0) return;
  startGesture(event,event.target,event.pointerId);
});
stage.addEventListener('pointermove', event => {
  if (event.pointerType === 'touch' || gesture?.id !== event.pointerId) return;
  const wasDragging = gesture.dragging;
  if (trackGesture(event) && !wasDragging) stage.setPointerCapture(event.pointerId);
});
for (const type of ['pointerup','pointercancel','lostpointercapture']) {
  stage.addEventListener(type,event => {
    if (event.pointerType !== 'touch' && gesture?.id === event.pointerId) endGesture(type === 'pointerup');
  });
}
stage.addEventListener('pointerleave', event => {
  if (event.pointerType !== 'touch' && !gesture?.dragging) gesture = undefined;
});
stage.addEventListener('touchstart', event => {
  if (event.touches.length !== 1) {
    if (gesture) endGesture(false);
    return;
  }
  const touch = event.changedTouches[0];
  startGesture(touch,event.target,touch.identifier);
},{passive:true});
stage.addEventListener('touchmove', event => {
  const touch = Array.from(event.changedTouches).find(point => point.identifier === gesture?.id);
  if (touch && trackGesture(touch) && event.cancelable) event.preventDefault();
},{passive:false});
for (const type of ['touchend','touchcancel']) {
  stage.addEventListener(type,event => {
    const touch = Array.from(event.changedTouches).find(point => point.identifier === gesture?.id);
    if (!touch) return;
    const commit = type === 'touchend';
    if (commit && gesture.dragging && event.cancelable) event.preventDefault();
    endGesture(commit);
  },{passive:false});
}
stage.addEventListener('click', event => {
  if (!suppressClick || event.detail === 0) return;
  suppressClick = false;
  event.preventDefault();
  event.stopPropagation();
},true);
const entry = $('entry');
const enter = $('enter');
const viewport = $('viewport');
const world = $('world');
let focalLength;
let camera;
const spacing = 250;
const galleryMidpoint = (works.length - 1) / 2;
const exhibits = works.map((work,index) => {
  const element = document.createElement('div');
  element.className = 'exhibit';
  element.style.setProperty('--exhibit-x', (index - galleryMidpoint) * spacing + 'px');
  const faces = [0,1].map(side => {
    const face = document.createElement('button');
    const img = new Image();
    const record = work.faces[side];
    face.dataset.metric = 'artwork';
    face.dataset.metricWork = work.faces[0][1];
    face.className = side ? 'exhibit-face far-face' : 'exhibit-face near-face';
    img.src = path(record?.[1] ?? 'unpictured');
    img.alt = record?.[0] ?? 'Reverse image unavailable';
    img.draggable = false;
    img.decoding = 'async';
    img.classList.toggle('blank-face',!record);
    face.append(img);
    face.onclick = () => {
      if (animationFrame || modal.open) return;
      stop = index;
      perspective = side;
      render();
      closeup();
    };
    return face;
  });
  const suspension = document.createElement('div');
  suspension.className = 'suspension';
  suspension.setAttribute('aria-hidden','true');
  element.append(suspension,...faces);
  $('exhibits').append(element);
  return {element,faces};
});

const sketches = [
  {x:-600, z:-524, yaw:0, faces:[['Can I Live?', 'can-i-live']]},
  {x:-805, z:-524, yaw:0, faces:[['Heartbreaker', 'heartbreaker'], ['Love out Loud', 'love-out-loud']]},
  {x:874, z:-230, yaw:Math.PI/2, faces:[['Is It Really Suicide', 'is-it-really-suicide'], ['A Place for You', 'a-place-for-you']]},
  {x:874, z:-470, yaw:Math.PI/2, faces:[['Last Chance', 'last-chance']]},
];

const sketchWalks = [
  {side:0,before:0,after:1,tables:[1,0]}, // Back wall, encountered on the way in.
  {side:1,before:works.length-1,after:works.length-2,tables:[3,2]}, // East wall, on the way back.
];

function sketchImage([title, key]) {
  const image = new Image();
  image.src = 'art/sketches/' + key + '.webp';
  image.alt = title;
  image.decoding = 'async';
  image.draggable = false;
  return image;
}

const sketchTops = sketches.map((sketch, index) => {
  const table = document.createElement('div');
  table.className = 'sketch-table';
  table.style.setProperty('--table-x', sketch.x + 'px');
  table.style.setProperty('--table-z', sketch.z + 'px');
  table.style.setProperty('--table-yaw', (-sketch.yaw) + 'rad');
  for (const part of ['base', 'front', 'left', 'right', 'shadow']) {
    const panel = document.createElement('div');
    panel.className = 'sketch-table-' + part;
    panel.setAttribute('aria-hidden', 'true');
    table.append(panel);
  }
  const top = button('approach ' + sketch.faces[0][0], () => {
    if (sketchStop !== index) approachSketch(index);
    else if (animationFrame) queuedSketch = index;
    else inspectSketch();
  });
  top.className = 'sketch-table-top';
  top.setAttribute('aria-label', 'Explore ' + sideLabel(sketch));
  const preview = sketchImage(sketch.faces[0]);
  preview.alt = '';
  top.replaceChildren(preview);
  const plaque = document.createElement('div');
  plaque.className = 'sketch-table-plaque';
  plaque.setAttribute('aria-hidden','true');
  plaque.textContent = 'Sketchbook';
  table.append(top,plaque);
  $('sketch-tables').append(table);
  return top;
});

function setSketchStop(index) {
  putDownSketch();
  queuedSketch = null;
  sketchStop = index;
  sketchTops.forEach((top,i) => top.setAttribute('aria-label',
    (i === index ? 'Pick up ' : 'Approach ') + sideLabel(sketches[i])));
  const viewing = index !== null;
  $('sketch-caption').hidden = !viewing;
  $('turn').hidden = viewing;
  document.querySelectorAll('[data-original-caption], .gallery-guide').forEach(element => {
    element.hidden = viewing;
  });
  if (viewing) {
    $('sketch-title').textContent = sideLabel(sketches[index]);
    $('position').textContent = 'Sketchbook work ' + (index + 1) + ' of ' + sketches.length;
    $('corner-turntable').tabIndex = -1;
    $('corner-turntable').setAttribute('aria-hidden', 'true');
  }
}

function sketchPosition(sketch) {
  return {x:sketch.x-Math.sin(sketch.yaw)*185,y:-152,
    z:sketch.z+Math.cos(sketch.yaw)*185,yaw:sketch.yaw,pitch:-.31};
}

function perimeterWalk(from,to) {
  if (Math.abs(from.z-to.z)<95 || (from.z< -2 && to.z< -2) || (from.z>2 && to.z>2)) {
    return t=>interpolate(from,to,t);
  }
  // Line up with a real opening between works when arriving from the other aisle.
  // A rounded path keeps the camera from pivoting at two separate waypoints.
  const gaps = [];
  for (let i=0;i<=works.length;i++) gaps.push((i-galleryMidpoint-.5)*spacing);
  const score = x=>Math.abs(x-from.x)*1.05+Math.abs(x-to.x);
  const gap = gaps.reduce((a,b)=>score(b)<score(a)?b:a);
  const nodes = [from,{x:gap,z:from.z},{x:gap,z:to.z},to];
  const points=[from];
  const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  for(let i=1;i<nodes.length-1;i++){
    const a=nodes[i-1], b=nodes[i], c=nodes[i+1];
    const trim=Math.min(49,dist(a,b)*.45,dist(b,c)*.45);
    if(trim<.5){points.push(b);continue;}
    const before=mix(b,a,trim/dist(a,b)), after=mix(b,c,trim/dist(b,c));
    points.push(before);
    for(let j=1;j<=8;j++){
      const t=j/8;
      points.push(mix(mix(before,b,t),mix(b,after,t),t));
    }
  }
  points.push(to);
  const distances=[0];
  for(let i=1;i<points.length;i++) distances.push(distances[i-1]+dist(points[i-1],points[i]));
  return t=>{
    if(t<=0)return from;
    if(t>=1)return to;
    const at=t*distances.at(-1);
    let i=1;
    while(i<distances.length-1 && distances[i]<at)i++;
    const span=distances[i]-distances[i-1];
    const point=mix(points[i-1],points[i],span?(at-distances[i-1])/span:0);
    return {...interpolate(from,to,t),...point};
  };
}

function approachSketch(index,focusTable = true) {
  enterGallery(false);
  if (freeWalking) window.galleryFreeRoam?.set(false,false);
  exitListening(false);
  const from = camera;
  const to = sketchPosition(sketches[index]);
  setSketchStop(index);
  const pace = Math.min(2700,850 + Math.hypot(to.x-from.x,to.z-from.z)*1.44);
  animateCamera(pace,perimeterWalk(from,to), () => {
    if (sketchStop !== index) return;
    if (queuedSketch === index) {
      queuedSketch = null;
      inspectSketch();
    } else if (focusTable) sketchTops[index].focus({preventScroll:true});
  });
}

function putDownSketch(restore = false) {
  const holder = $('held-sketch');
  if (holder.hidden) return;
  holder.hidden = true;
  holder.replaceChildren();
  $('viewport').inert = false;
  if (restore && sketchStop !== null) sketchTops[sketchStop].focus({preventScroll:true});
}

function inspectSketch() {
  if (sketchStop === null) return;
  const sketch = sketches[sketchStop];
  const reversible = sketch.faces.length === 2;
  const inspection = document.createElement('div');
  inspection.className = 'sketch-inspection';
  inspection.tabIndex = 0;
  inspection.setAttribute('aria-label', 'Inspect sheet. Use arrow keys to turn it.');
  const sheet = document.createElement('div');
  sheet.className = 'inspection-sheet';
  const images = sketch.faces.map(sketchImage);
  images.forEach(image => sheet.append(image));
  inspection.append(sheet);

  const faceTitle = document.createElement('p');
  faceTitle.className = 'inspection-face-title';
  faceTitle.setAttribute('aria-live','polite');
  const hint = paragraph(reversible ? 'Drag or swipe the paper to turn it.' : 'Drag or swipe the paper to tilt it.');
  hint.className = 'inspection-hint';
  const actions = document.createElement('div');
  actions.className = 'actions';
  let yaw = 0, pitch = 0, grab;
  function pose() {
    const back = reversible && Math.cos(yaw * Math.PI / 180) < 0;
    const index = Number(back);
    sheet.style.transform = 'rotateX(' + pitch + 'deg) rotateY(' + yaw + 'deg)';
    images.forEach((image,side) => {
      image.setAttribute('aria-hidden', String(side !== index));
    });
    const name = sketch.faces[index][0];
    if (faceTitle.textContent !== name) faceTitle.textContent = name;
  }
  function turn(delta) {
    yaw = reversible ? Math.round(yaw / 180) * 180 + delta * 180 : Math.max(-55,Math.min(55,yaw + delta * 20));
    pitch = 0;
    pose();
  }
  if (reversible) actions.append(button('view the other face', () => turn(1)));
  actions.append(button('view close up', () => {
    const face=Number(reversible && Math.cos(yaw * Math.PI / 180) < 0);
    open(sketch.faces[face][0],sketchImage(sketch.faces[face]));
  }));
  actions.append(button('put down', () => putDownSketch(true)));
  inspection.addEventListener('pointerdown', event => {
    if (grab || !event.isPrimary || event.button !== 0) return;
    inspection.setPointerCapture(event.pointerId);
    grab = {id:event.pointerId, x:event.clientX, y:event.clientY, yaw, pitch};
    inspection.classList.add('is-held');
  });
  inspection.addEventListener('pointermove', event => {
    if (event.pointerId !== grab?.id) return;
    yaw = grab.yaw + (event.clientX-grab.x) * 1.4;
    if (!reversible) yaw = Math.max(-65,Math.min(65,yaw));
    pitch = Math.max(-55,Math.min(55,grab.pitch - (event.clientY-grab.y) * .45));
    pose();
  });
  function release(event) {
    if (event.pointerId !== grab?.id) return;
    if (reversible) yaw = Math.round(yaw / 180) * 180;
    pitch = 0;
    grab = undefined;
    inspection.classList.remove('is-held');
    pose();
  }
  for (const type of ['pointerup','pointercancel','lostpointercapture']) {
    inspection.addEventListener(type,release);
  }
  inspection.addEventListener('keydown', event => {
    const directions = {ArrowLeft:-1,ArrowRight:1};
    if (event.key in directions) turn(directions[event.key]);
    else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      pitch = Math.max(-55,Math.min(55,pitch + (event.key === 'ArrowUp' ? -15 : 15)));
      pose();
    } else return;
    event.preventDefault();
    event.stopPropagation();
  });
  pose();
  const holder = $('held-sketch');
  const details = document.createElement('div');
  details.className = 'held-sketch-controls';
  details.append(faceTitle,hint,actions);
  holder.replaceChildren(inspection,details);
  holder.hidden = false;
  $('viewport').inert = true;
  inspection.focus({preventScroll:true});
}

$('leave-sketches').onclick = () => {
  walk(stop);
  $('detail').focus({preventScroll:true});
};

function settleCamera() {
  const from = camera;
  const to = positionFor(stop);
  animateCamera(330,t => interpolate(from,to,t));
}
function walkingStep(t,count) {
  const envelope = Math.sin(Math.PI*t) ** 2;
  const phase = t * count * 2 * Math.PI;
  return {lift:Math.cos(phase) * envelope * 2.2,pitch:Math.sin(phase) * envelope * .007};
}
function lookAt(x,z,targetX,targetZ,reference) {
  let yaw = Math.atan2(targetX - x,z - targetZ);
  while (yaw - reference > Math.PI) yaw -= Math.PI * 2;
  while (yaw - reference < -Math.PI) yaw += Math.PI * 2;
  return {x,z,y:-152,yaw,pitch:0};
}
function positionFor(index) {
  const x = (index - galleryMidpoint) * spacing;
  const mobile = stage.clientWidth < 540;
  const arrival = index === 0 && perspective === 0;
  const viewingDistance = arrival ? (mobile ? 224 : 268) : (mobile ? 283 : 320);
  return {x,y:-152,z:roomDirection() * viewingDistance,yaw:perspective ? Math.PI : 0,pitch:0};
}
function interpolate(from,to,t) {
  let yaw = to.yaw;
  while (yaw - from.yaw > Math.PI) yaw -= Math.PI*2;
  while (yaw - from.yaw < -Math.PI) yaw += Math.PI*2;
  return {x:from.x+(to.x-from.x)*t,y:from.y+(to.y-from.y)*t,z:from.z+(to.z-from.z)*t,yaw:from.yaw+(yaw-from.yaw)*t,pitch:from.pitch+(to.pitch-from.pitch)*t};
}
function placeCamera(point) {
  camera = point;
  // The painted faces sit at z = ±2. Only show the face on the
  // camera's side, rather than relying on nested 3D backface culling.
  const artSide = point.z > 2 ? 'near' : point.z < -2 ? 'far' : 'edge';
  if (world.dataset.artSide !== artSide) world.dataset.artSide = artSide;
  world.style.transform = 'translateZ(' + focalLength + 'px) rotateX(' + point.pitch + 'rad) rotateY(' + point.yaw + 'rad) translate3d(' + -point.x + 'px,' + -point.y + 'px,' + -point.z + 'px)';
}
function resizeCamera() {
  focalLength = Math.min(stage.clientWidth * .82,stage.clientHeight * .9);
  viewport.style.perspective = focalLength + 'px';
  placeCamera(camera ?? positionFor(stop));
}
function animateCamera(duration,sample,done) {
  cancelAnimationFrame(animationFrame);
  animationFrame = 0;
  $('turn').disabled = sketchStop !== null;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    placeCamera(sample(1));
    done?.();
    return;
  }
  let start;
  $('turn').disabled = true;
  function frame(now) {
    start ??= now;
    const time = Math.min(1,(now-start)/duration);
    const progress = time**3 * (10 + time * (-15 + 6*time));
    placeCamera(sample(progress));
    if (time < 1) animationFrame = requestAnimationFrame(frame);
    else {
      animationFrame = 0;
      $('turn').disabled = sketchStop !== null;
      done?.();
    }
  }
  animationFrame = requestAnimationFrame(frame);
}
const inside = [viewport,document.querySelector('.controls'),document.querySelector('.caption')];
function setEntrance(show) {
  entry.hidden = !show;
  $('free-mode').hidden = show;
  inside.forEach(element => { element.inert = show; });
}
const entranceKey = 'ashwood-gallery-threshold-entered';
const entrancePlane = 580;
const stepDepth = 25;
const stepHeight = 8;
const stepCount = 4;
const firstWorkX = -galleryMidpoint * spacing;
const architecture = $('entrance-architecture');
for (let index = 0; index < stepCount; index++) {
  const z = entrancePlane + index * stepDepth;
  const y = index * stepHeight;
  const tread = document.createElement('div');
  tread.className = 'plane entrance-step tread';
  tread.style.transform = 'translate3d(0,' + y + 'px,' + (z + stepDepth/2) + 'px) rotateX(90deg)';
  const riser = document.createElement('div');
  riser.className = 'plane entrance-step riser';
  riser.style.transform = 'translate3d(0,' + y + 'px,' + (z + stepDepth) + 'px)';
  architecture.append(tread,riser);
}

function finishEntry() {
  entry.classList.remove('approaching');
  entry.style.removeProperty('opacity');
  $('entrance-photo').style.removeProperty('transform');
  enter.disabled = false;
  setEntrance(false);
  try { sessionStorage.setItem(entranceKey,'1'); } catch {}
}

function entrySightline(z) {
  // When the doorway clears, let the visitor glimpse the illuminated back
  // wall through the open aisle, then settle squarely on the first artwork.
  const t = Math.max(0, Math.min(1, (580-z)/340));
  return Math.sin(Math.PI*t)**2;
}

function enterGallery(animate = true) {
  if (entry.hidden) return;
  if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    $('turn').disabled = sketchStop !== null;
    finishEntry();
    placeCamera(positionFor(stop));
    if (animate) {
      window.galleryFreeRoam?.startDefault();
      exhibits[stop].faces[perspective].focus({preventScroll:true});
    }
    return;
  }
  if (enter.disabled) return;
  enter.disabled = true;
  entry.classList.add('approaching');
  const to = positionFor(stop);
  const exterior = {...to,x:firstWorkX,y:stepCount*stepHeight - 152,z:1025};
  placeCamera(exterior);
  animateCamera(5300,t => {
    const point = interpolate(exterior,to,t);
    const climb = Math.max(0,Math.min(1,(entrancePlane + stepCount*stepDepth - point.z)/(stepCount*stepDepth)));
    const stride = walkingStep(t,7);
    point.y = exterior.y - stepCount*stepHeight*climb + stride.lift;
    const glimpse = entrySightline(point.z);
    point.x -= 182*glimpse;
    point.pitch = stride.pitch - .085*glimpse;
    const openingDistance = exterior.z - entrancePlane;
    const currentDistance = Math.max(215,point.z - entrancePlane);
    $('entrance-photo').style.transform = 'scale(' + Math.min(2.1,openingDistance/currentDistance) + ')';
    const overlap = Math.min(1,Math.max(0,(t-.05)/.29));
    entry.style.opacity = String(1-overlap*overlap*(3-2*overlap));
    return point;
  },() => {
    finishEntry();
    window.galleryFreeRoam?.startDefault();
    exhibits[stop].faces[perspective].focus({preventScroll:true});
  });
}
const listeningAisleX = 798;
function seatPosition() {
  const mobile = stage.clientWidth < 540;
  return {...lookAt(listeningAisleX, mobile ? 141 : 157, 793,392,Math.PI), y:-128, pitch:0};
}
function walkToListeningPosition(from, to, returning, done) {
  const via = {...from, x:listeningAisleX, y:-152, z:returning ? to.z : from.z, pitch:0};
  const distance = Math.abs(from.x-to.x) + Math.abs(from.z-to.z);
  const split = returning ? .53 : .54;
  animateCamera(Math.min(2450,1420 + distance*.64), t => {
    const segment = t < split ? interpolate(from,via,t/split) : interpolate(via,to,(t-split)/(1-split));
    const stride = walkingStep(t,Math.max(3,Math.round(distance/145)));
    segment.y += stride.lift;
    segment.pitch += stride.pitch;
    return segment;
  },done);
}
function enterListening(opener) {
  if (listening || sketchStop !== null) return;
  enterGallery(false);
  if (freeWalking) window.galleryFreeRoam?.set(false,false);
  listening = true;
  listeningOpener = opener;
  window.gallerySoundtrack.prepare();
  walkToListeningPosition(camera, seatPosition(), false, () => {
    if (!listening) return;
    stage.classList.add('is-listening');
    window.gallerySoundtrack.seated(true);
    $('listening-title').focus({preventScroll:true});
  });
}
function exitListening(returnToWork = true) {
  if (!listening) return;
  listening = false;
  stage.classList.remove('is-listening');
  window.gallerySoundtrack.seated(false);
  if (returnToWork) {
    walkToListeningPosition(camera,positionFor(stop),true,() => {
      const opener = listeningOpener;
      (opener?.tabIndex >= 0 ? opener : $('free-mode')).focus({preventScroll:true});
    });
  }
}
$('corner-turntable').onclick = () => enterListening($('corner-turntable'));
$('soundtrack-close').onclick = () => exitListening();
enter.onclick = () => enterGallery();
try { setEntrance(sessionStorage.getItem(entranceKey) !== '1'); }
catch { setEntrance(true); }
new ResizeObserver(resizeCamera).observe(stage);
resizeCamera();
render();

window.installGalleryMetrics?.({ page: 'gallery', work: () => works[stop]?.faces[0][1], buttons: {enter:'enter',prev:'previous',next:'next',turn:'perspective',detail:'closeup',film:'film',like:'like',inquire:'inquiry',offer:'offer',close:'close'} });
