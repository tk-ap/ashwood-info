import { metrics } from './metrics.mjs';

type Env = { ASSETS: {fetch(request: Request): Promise<Response>}; GALLERY_METRICS: unknown };

async function serveGalleryAsset(request: Request, env: Env, url: URL) {
  const base = await env.ASSETS.fetch(request);
  if (request.method !== 'GET' || !/^\/art\/[a-z-]+\.mp4$/.test(url.pathname) || base.status !== 200) return base;
  const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  const size = Number(base.headers.get('content-length'));
  if (!range || (!range[1] && !range[2]) || !Number.isSafeInteger(size) || size <= 0 || size > 8 * 1024 * 1024) return base;
  const ifRange = request.headers.get('if-range');
  if (ifRange && ifRange !== base.headers.get('etag') && ifRange !== base.headers.get('last-modified')) return base;
  const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
  const end = range[1] && range[2] ? Math.min(size - 1, Number(range[2])) : size - 1;
  const headers = new Headers(base.headers);
  headers.set('accept-ranges','bytes');
  headers.set('cache-control','no-store');
  headers.set('vary','Range');
  if (start >= size || start > end) {
    await base.body?.cancel();
    headers.set('content-range', 'bytes */'+size);
    headers.set('content-length','0');
    return new Response(null, {status:416,headers});
  }
  const data=await base.arrayBuffer();
  if (data.byteLength !== size) {
    headers.set('content-length', String(data.byteLength));
    return new Response(data,{status:200,headers});
  }
  headers.delete('content-encoding');
  headers.set('content-range', `bytes ${start}-${end}/${size}`);
  headers.set('content-length', String(end-start+1));
  return new Response(data.slice(start,end+1),{status:206,headers});
}

export default {
  async fetch(request: Request, env: Env) {
    const recorded = await metrics(request, env);
    if (recorded) return recorded;
    const url = new URL(request.url);
    if (url.pathname === '/') {
      url.pathname = '/index.html';
      return env.ASSETS.fetch(new Request(url, request));
    }
    return serveGalleryAsset(request, env, url);
  },
};
