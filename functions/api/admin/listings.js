import { json, cleanListing, withUrls } from '../../_lib.js';
// Create or update a listing. A new listing marked "share" is sent to the social-media webhook.
export async function onRequestPost({ request, env, waitUntil }) {
  const b = await request.json().catch(() => null);
  if (!b) return json({ error: 'bad_json' }, 400);
  const l = cleanListing(b);
  if (!l.title || !l.city) return json({ error: 'missing_fields' }, 400);
  const id = /^[a-f0-9-]{36}$/.test(b.id || '') ? b.id : crypto.randomUUID();
  const old = await env.DB.prepare('SELECT created, data FROM listings WHERE id = ?').bind(id).first();
  const created = old ? old.created : Date.now();
  if (old) l.share = JSON.parse(old.data).share || false;
  l.link = `https://oshernadlan.com/#l-${id}`;
  await env.DB.prepare('INSERT INTO listings (id, created, data) VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data')
    .bind(id, created, JSON.stringify(l)).run();
  const rec = withUrls({ id, created, ...l }, 'https://oshernadlan.com');
  if (!old && l.share && env.SOCIAL_WEBHOOK_URL) {
    waitUntil(fetch(env.SOCIAL_WEBHOOK_URL, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ type: 'INSERT', record: rec }) }).catch(() => {}));
  }
  return json({ ...withUrls({ id, created, ...l }), sent: !old && l.share && !!env.SOCIAL_WEBHOOK_URL });
}
