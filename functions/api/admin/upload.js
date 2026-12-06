import { json, media } from '../../_lib.js';
// Raw body upload of one photo or video into R2.
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
export async function onRequestPost({ request, env }) {
  const type = (request.headers.get('content-type') || '').split(';')[0].trim();
  const ext = TYPES[type];
  if (!ext) return json({ error: 'bad_type' }, 415);
  const len = Number(request.headers.get('content-length') || 0);
  const store = media(env);
  if (!store) return json({ error: 'no_storage' }, 503);
  if (!len || len > store.max) return json({ error: 'too_big', maxMB: Math.floor(store.max / 1048576) }, 413);
  const key = `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  await store.put(key, request.body, type);
  return json({ key, type: type.startsWith('video/') ? 'video' : 'image', url: `/media/${key}` });
}
