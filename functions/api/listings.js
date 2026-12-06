import { json, withUrls } from '../_lib.js';
// Public: every listing, newest first.
export async function onRequestGet({ env }) {
  const { results } = await env.DB.prepare('SELECT id, created, data FROM listings ORDER BY created DESC LIMIT 2000').all();
  return json(results.map(r => withUrls({ id: r.id, created: r.created, ...JSON.parse(r.data) })));
}
