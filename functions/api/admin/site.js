import { json, cleanSite } from '../../_lib.js';
export async function onRequestPut({ request, env }) {
  const b = await request.json().catch(() => null);
  if (!b) return json({ error: 'bad_json' }, 400);
  await env.DB.prepare('INSERT INTO site (id, data) VALUES (1, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data').bind(JSON.stringify(cleanSite(b))).run();
  return json({ ok: true });
}
