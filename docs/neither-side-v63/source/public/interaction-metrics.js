'use strict';
const galleryMetricsEndpoint = window.location?.origin === 'https://bright-cliff-cn26.here.now'
  ? 'https://ashwood-neither-side.hire-tkashwood.chatgpt.site/api/gallery-interaction'
  : '/api/gallery-interaction';
window.installGalleryMetrics = ({page, work, buttons}) => {
  if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
  document.addEventListener('click', event => {
    if (!event.isTrusted || !(event.target instanceof Element)) return;
    const target = event.target.closest('button, a[data-metric]');
    if (!target || target.disabled || target.hidden) return;
    let action = target.dataset.metric || buttons[target.id];
    if (!action || (action === 'soundtrack' && target.getAttribute('aria-expanded') === 'true')) return;
    if (action === 'like') action = target.getAttribute('aria-pressed') === 'true' ? 'unlike' : 'like';
    const global = ['enter','works','statement','close','soundtrack'].includes(action);
    const data = JSON.stringify([page, action, global ? '-' : target.dataset.metricWork || work() || '-']);
    fetch(galleryMetricsEndpoint, {method:'POST', body:data, keepalive:true, credentials:'omit', referrerPolicy:'no-referrer', headers:{'Content-Type':'application/json'}}).catch(() => {});
  }, {capture:true});
};
