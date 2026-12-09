const pages = new Set(['gallery','machine']);
const actions = new Set(['enter','works','statement','close','previous','next','perspective','closeup','film','like','unlike','inquiry','copy_inquiry','instagram','select_work','artwork','request_price','offer','soundtrack','record']);
const works = new Set(['-','red','flowers','dont','human','morality']);
const normalPath = '/api/gallery-interaction';
const hostedGalleryOrigin = 'https://bright-cliff-cn26.here.now';
export async function metrics(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== normalPath) return null;
  const origin = request.headers.get('origin');
  const fromHostedGallery = origin === hostedGalleryOrigin;
  const reply = (status, extra = {}) => new Response(null, {status, headers:{
    'Cache-Control':'no-store',
    'Vary':'Origin',
    ...(fromHostedGallery ? {'Access-Control-Allow-Origin':hostedGalleryOrigin} : {}),
    ...extra,
  }});
  if (request.method === 'OPTIONS' && fromHostedGallery) {
    if (request.headers.get('access-control-request-method') !== 'POST') return reply(405);
    return reply(204,{
      'Access-Control-Allow-Methods':'POST',
      'Access-Control-Allow-Headers':'Content-Type',
      'Access-Control-Max-Age':'600',
      'Vary':'Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
    });
  }
  if (request.method !== 'POST') return reply(405);
  if (!fromHostedGallery && (origin !== url.origin || request.headers.get('sec-fetch-site') === 'cross-site')) return reply(403);
  if (request.headers.get('sec-gpc') === '1' || request.headers.get('dnt') === '1') return reply(204);
  if (request.headers.get('content-type')?.split(';')[0] !== 'application/json') return reply(415);
  const reader = request.body?.getReader();
  if (!reader) return reply(400);
  let payload = '', size = 0;
  try {
    const decoder = new TextDecoder('utf-8', {fatal:true});
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 128) { await reader.cancel(); return reply(413); }
      payload += decoder.decode(value,{stream:true});
    }
    payload += decoder.decode();
    const tuple = JSON.parse(payload);
    if (!Array.isArray(tuple) || tuple.length !== 3) return reply(400);
    const [page, action, work] = tuple;
    if (!pages.has(page) || !actions.has(action) || !works.has(work)) return reply(400);
    const day = new Date().toISOString().slice(0,10);
    await env.GALLERY_METRICS.prepare('INSERT INTO gallery_click_counts (day,page,action,work,taps) VALUES (?,?,?,?,1) ON CONFLICT (day,page,action,work) DO UPDATE SET taps=taps+1').bind(day,page,action,work).run();
    return reply(204);
  } catch { return reply(400); }
}
