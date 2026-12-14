'use strict';
{
  const find = id => document.getElementById(id);
  find('world').append(find('process-corner-content').content.cloneNode(true));
  const screen = find('process-screen');
  const video = find('process-loop');
  const toggle = find('process-toggle');
  const entry = find('entry');
  const main = find('exhibition-main');
  const viewport = find('viewport');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let inView = false;
  let intent = 'auto';
  video.muted = true;
  video.defaultMuted = true;

  function updateControl() {
    const playing = !video.paused && !video.ended;
    toggle.setAttribute('aria-label', (playing ? 'Pause' : 'Play') + ' sketchbook footage');
    toggle.firstElementChild.textContent = playing ? 'Ⅱ' : '▶';
  }
  function sync({manual = false} = {}) {
    const visitorInside = !document.hidden && entry.hidden && !main.hidden;
    const wantsPlayback = intent === 'play' ||
      (intent === 'auto' && !reduced.matches && !navigator.connection?.saveData);
    if (!visitorInside || !wantsPlayback || (!inView && !manual)) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) video.src = video.dataset.src;
    if (video.paused) video.play().catch(updateControl);
  }

  for (const event of ['play', 'pause', 'ended', 'error']) video.addEventListener(event, updateControl);
  toggle.addEventListener('click', () => {
    intent = video.paused ? 'play' : 'pause';
    sync({manual: true});
  });
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([record]) => {
      inView = record.isIntersecting && record.intersectionRatio >= .3;
      sync();
    }, {root: viewport, threshold: [.3]});
    observer.observe(screen);
  }
  const observer = new MutationObserver(() => sync());
  for (const target of [entry, main]) observer.observe(target, {attributes: true, attributeFilter: ['hidden']});
  document.addEventListener('visibilitychange', () => sync());
  reduced.addEventListener?.('change', () => sync());
}
