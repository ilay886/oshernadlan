import { media } from '../_lib.js';
// Serve photos and videos, with Range support so videos play on phones.
export async function onRequestGet({ request, env, params }) {
  const key = (params.path || []).join('/');
  const store = media(env);
  if (!store || !/^[a-z0-9-]{8,80}\.(jpg|jpeg|png|webp|mp4|mov|webm)$/.test(key)) return new Response('Not found', { status: 404 });
  const m = (request.headers.get('range') || '').match(/^bytes=(\d*)-(\d*)$/);
  const range = m && (async size => {
    const start = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    return start >= 0 && start < size && start <= end ? { start, end } : null;
  });
  const o = await store.get(key, range || undefined);
  if (!o) return new Response('Not found', { status: 404 });
  if (o.bad) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${o.size}` } });
  const h = new Headers({ 'content-type': o.type || 'application/octet-stream', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' });
  if (range) { h.set('content-range', `bytes ${o.start}-${o.end}/${o.size}`); h.set('content-length', String(o.end - o.start + 1)); return new Response(o.body, { status: 206, headers: h }); }
  h.set('content-length', String(o.size));
  return new Response(o.body, { headers: h });
}
