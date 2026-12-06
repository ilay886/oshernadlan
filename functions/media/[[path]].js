// Serve photos and videos from R2, with Range support so videos play on phones.
export async function onRequestGet({ request, env, params }) {
  const key = (params.path || []).join('/');
  if (!/^[a-z0-9-]{8,80}\.(jpg|jpeg|png|webp|mp4|mov|webm)$/.test(key)) return new Response('Not found', { status: 404 });
  const range = request.headers.get('range');
  let r;
  const m = range && range.match(/bytes=(\d*)-(\d*)/);
  if (m) {
    const head = await env.MEDIA.head(key);
    if (!head) return new Response('Not found', { status: 404 });
    const size = head.size, start = m[1] ? +m[1] : size - +m[2], end = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1;
    if (start >= size || start > end) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${size}` } });
    r = await env.MEDIA.get(key, { range: { offset: start, length: end - start + 1 } });
    const h = new Headers(); r.writeHttpMetadata(h);
    h.set('content-range', `bytes ${start}-${end}/${size}`); h.set('accept-ranges', 'bytes'); h.set('content-length', String(end - start + 1));
    h.set('x-content-type-options', 'nosniff');
    return new Response(r.body, { status: 206, headers: h });
  }
  r = await env.MEDIA.get(key);
  if (!r) return new Response('Not found', { status: 404 });
  const h = new Headers(); r.writeHttpMetadata(h); h.set('etag', r.httpEtag); h.set('accept-ranges', 'bytes'); h.set('x-content-type-options', 'nosniff');
  return new Response(r.body, { headers: h });
}
