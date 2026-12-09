'use strict';
const $ = id => document.getElementById(id);
const featured = $('featured');
const tray = $('tray');
const dialog = $('dialog');
const content = $('dialog-body');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let position = 0;
let side = 0;
let turning = false;
let likes = {};
try { likes = JSON.parse(localStorage.getItem('ashwood-gallery-likes')) || {}; } catch {}

function visibleFace(work) {
  return work.faces[side] ?? [work.faces[0][0], null];
}
function image(img, work, decorative = false) {
  const [title, asset] = visibleFace(work);
  img.src = signedArtFrames[asset] ?? 'art/' + (asset ?? 'unpictured') + '.webp?v=3';
  img.alt = decorative ? '' : asset ? title : 'Reverse image unavailable for ' + title;
  img.classList.toggle('backing', !asset);
  img.draggable = false;
}
function paragraph(text) {
  const el = document.createElement('p');
  el.textContent = text;
  return el;
}
function button(label, handler) {
  const el = document.createElement('button');
  el.type = 'button';
  el.textContent = label;
  el.onclick = handler;
  return el;
}
const slots = works.map((work,index) => {
  const slot = button('',() => select(index));
  slot.className = 'slot';
  slot.dataset.metric = 'select_work';
  slot.dataset.metricWork = work.faces[0][1];
  const thumb = new Image();
  slot.append(thumb);
  tray.append(slot);
  return {slot,thumb};
});
function render() {
  const work = works[position];
  const [title,asset] = visibleFace(work);
  $('art-title').textContent = title;
  $('medium').textContent = asset ? describeMedium(work) : 'Reverse image unavailable';
  $('other-title').textContent = work.faces.length === 2 ? 'Across the glass: ' + work.faces[1-side][0] : '';
  image(featured,work);
  for(const [i,{slot,thumb}] of slots.entries()) {
    image(thumb,works[i],true);
    slot.setAttribute('aria-label',visibleFace(works[i])[0].toLowerCase());
    slot.setAttribute('aria-pressed',String(i === position));
  }
  const liked = Boolean(likes[work.faces[0][1]]);
  $('like').textContent = liked ? '♥ liked' : '♡ like';
  $('like').setAttribute('aria-pressed',String(liked));
}
function select(index) {
  if (turning || index === position) return;
  position = index;
  render();
  if (!reducedMotion.matches) featured.animate([{transform:'translateY(-9%)',opacity:.2},{transform:'none',opacity:1}],{duration:460,easing:'ease-out'});
}
async function cross(direction = side ? -1 : 1) {
  if (turning) return;
  turning = true;
  $('perspective').disabled = true;
  if (!reducedMotion.matches) {
    await featured.animate([{transform:'none',opacity:1},{transform:'translateX(' + direction * 20 + '%) rotateY(' + direction * 76 + 'deg)',opacity:.18}],{duration:470,easing:'ease-in'}).finished;
  }
  side = 1 - side;
  render();
  if (!reducedMotion.matches) {
    await featured.animate([{transform:'translateX(' + direction * -20 + '%) rotateY(' + direction * -76 + 'deg)',opacity:.18},{transform:'none',opacity:1}],{duration:560,easing:'ease-out'}).finished;
  }
  turning = false;
  $('perspective').disabled = false;
}
function open(title,...nodes) {
  $('dialog-title').textContent = title;
  content.replaceChildren(...nodes);
  if (!dialog.open) dialog.showModal();
}
function inquire(mode) {
  const title = works[position].faces.map(face=>face[0]).join(' / ');
  const message = mode === 'price'
    ? 'Hi TK, could you tell me more about availability or print options for ' + title + '?'
    : 'Hi TK, I’d like to make a private offer of $___ for ' + title + '.';
  const status = paragraph('');
  status.setAttribute('role','status');
  const actions = document.createElement('div');
  actions.className = 'dialog-actions';
  const dm = document.createElement('a');
  dm.href = 'https://ig.me/m/wai.iny';
  dm.target = '_blank';
  dm.rel = 'noopener';
  dm.textContent = 'open instagram dm';
  dm.dataset.metric = 'instagram';
  const copy = button('copy message',async () => {
    try { await navigator.clipboard.writeText(message); status.textContent = 'Message copied.'; }
    catch { status.textContent = 'Select the message above to copy it.'; }
  });
  copy.dataset.metric = 'copy_inquiry';
  actions.append(copy,dm);
  open(mode === 'price' ? 'Ask about this piece' : 'Make an offer',paragraph(message),actions,status);
}
$('perspective').onclick = () => cross();
$('artwork-preview').onclick = () => {
  if (turning) return;
  const work = works[position], [title,asset] = visibleFace(work);
  const img = new Image();
  image(img,work);
  open(title,asset ? img : paragraph('Reverse image unavailable.'));
};
$('request').onclick = () => inquire('price');
$('offer').onclick = () => inquire('offer');
$('like').onclick = () => {
  const key = works[position].faces[0][1];
  likes[key] = !likes[key];
  try { localStorage.setItem('ashwood-gallery-likes',JSON.stringify(likes)); } catch {}
  render();
};
$('statement').onclick = () => open('Artist statement',
  paragraph('two realities, one object, and neither side front nor back. the observer decides.'),
  paragraph('i’ve always been fascinated by the spectrum of duality and quantum entanglement, by the idea that two things can be apart and still be inseparably defined by and tethered to each other.'),
  paragraph('that’s how i exist, too. nonbinary. queer. both at the same time. scaled to the curiosity of the observer.'),
  paragraph('This site counts button taps in aggregate. It doesn’t save your identity or the contents of any messages.'));
$('close').onclick = () => dialog.close();
render();

window.installGalleryMetrics?.({ page: 'machine', work: () => works[position]?.faces[0][1], buttons: {statement:'statement',perspective:'perspective','artwork-preview':'closeup',request:'inquiry',offer:'offer',like:'like',close:'close'} });
