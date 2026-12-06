import { json } from '../../_lib.js';
// Raw body upload of one photo or video into R2.
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const MAX = 95 * 1024 * 1024;
export async function onRequestPost({ request, env }) {
  const type = (request.headers.get('content-type') || '').split(';')[0].trim();
  const ext = TYPES[type];
  if (!ext) return json({ error: 'bad_type' }, 415);
  const len = Number(request.headers.get('content-length') || 0);
  if (!len || len > MAX) return json({ error: 'too_big' }, 413);
  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await env.MEDIA.put(key, request.body, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } });
  return json({ key, type: type.startsWith('video/') ? 'video' : 'image', url: `/media/${key}` });
}
