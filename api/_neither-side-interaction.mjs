const pages = new Set(['gallery', 'machine']);
const actions = new Set(['enter', 'works', 'statement', 'close', 'previous', 'next', 'perspective', 'closeup', 'film', 'like', 'unlike', 'inquiry', 'copy_inquiry', 'instagram', 'select_work', 'artwork', 'request_price', 'offer', 'soundtrack', 'record']);
const works = new Set(['-', 'red', 'flowers', 'dont', 'human', 'morality']);
const upstreamOrigin = 'https://ashwood-neither-side.hire-tkashwood.chatgpt.site';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  const reply = status => { res.statusCode = status; res.end(); };
  if (req.method !== 'POST') return reply(405);
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (req.headers.origin !== `https://${host}` || req.headers['sec-fetch-site'] === 'cross-site') return reply(403);
  if (req.headers['sec-gpc'] === '1' || req.headers.dnt === '1') return reply(204);
  if (req.headers['content-type']?.split(';')[0] !== 'application/json') return reply(415);
  try {
    const raw = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    if (!raw) return reply(400);
    if (Buffer.byteLength(raw) > 128) return reply(413);
    const tuple = JSON.parse(raw);
    if (!Array.isArray(tuple) || tuple.length !== 3 || !pages.has(tuple[0]) || !actions.has(tuple[1]) || !works.has(tuple[2])) return reply(400);
    const response = await fetch(`${upstreamOrigin}/api/gallery-interaction`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: upstreamOrigin },
      body: JSON.stringify(tuple),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    await response.body?.cancel();
    return reply(response.status === 204 ? 204 : 502);
  } catch {
    return reply(502);
  }
}
