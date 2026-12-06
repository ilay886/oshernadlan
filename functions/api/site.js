import { json } from '../_lib.js';
export async function onRequestGet({ env }) {
  const row = await env.DB.prepare('SELECT data FROM site WHERE id = 1').first();
  return json(row ? JSON.parse(row.data) : {});
}
