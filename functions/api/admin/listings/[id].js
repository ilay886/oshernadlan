import { json, media } from '../../../_lib.js';
const row = (env, id) => env.DB.prepare('SELECT data FROM listings WHERE id = ?').bind(id).first();
// Mark sold / available.
export async function onRequestPatch({ request, env, params }) {
  const r = await row(env, params.id);
  if (!r) return json({ error: 'not_found' }, 404);
  const b = await request.json().catch(() => ({}));
  const d = JSON.parse(r.data); d.status = b.status === 'sold' ? 'sold' : 'active';
  await env.DB.prepare('UPDATE listings SET data = ? WHERE id = ?').bind(JSON.stringify(d), params.id).run();
  return json({ ok: true });
}
// Delete the listing and its photos and videos.
export async function onRequestDelete({ env, params }) {
  const r = await row(env, params.id);
  if (!r) return json({ ok: true });
  const keys = (JSON.parse(r.data).photos || []).map(p => p.key);
  await env.DB.prepare('DELETE FROM listings WHERE id = ?').bind(params.id).run();
  const store = media(env);
  if (keys.length && store) await store.del(keys);
  return json({ ok: true });
}
