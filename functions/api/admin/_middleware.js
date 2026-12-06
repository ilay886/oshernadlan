import { json } from '../../_lib.js';
// Every /api/admin request must carry a valid Cloudflare Access token for an owner email.
// Cloudflare Access already blocks strangers at the edge; this is a second, independent check.
let certs = { at: 0, keys: [] };
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '=')), c => c.charCodeAt(0));

async function verify(token, env) {
  const [h, p, s] = token.split('.');
  if (!s) return null;
  const head = JSON.parse(new TextDecoder().decode(b64u(h)));
  if (head.alg !== 'RS256') return null;
  if (Date.now() - certs.at > 3600e3 || !certs.keys.some(k => k.kid === head.kid)) {
    const r = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
    certs = { at: Date.now(), keys: (await r.json()).keys || [] };
  }
  const jwk = certs.keys.find(k => k.kid === head.kid);
  if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64u(s), new TextEncoder().encode(`${h}.${p}`));
  if (!ok) return null;
  const c = JSON.parse(new TextDecoder().decode(b64u(p)));
  const aud = Array.isArray(c.aud) ? c.aud : [c.aud];
  if (!aud.includes(env.ACCESS_AUD) || c.iss !== `https://${env.ACCESS_TEAM_DOMAIN}` || c.exp * 1000 < Date.now()) return null;
  return c;
}

export async function onRequest(ctx) {
  const { request, env } = ctx;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !env.ADMIN_EMAILS) return json({ error: 'not_configured' }, 503);
  if (request.method !== 'GET' && request.headers.get('x-osher') !== '1') return json({ error: 'forbidden' }, 403);
  const cookie = (request.headers.get('cookie') || '').match(/(?:^|;\s*)CF_Authorization=([^;]+)/);
  const token = request.headers.get('cf-access-jwt-assertion') || (cookie && cookie[1]);
  let claims = null;
  try { claims = token && await verify(token, env); } catch (e) { claims = null; }
  const allowed = env.ADMIN_EMAILS.split(',').map(e => e.trim().toLowerCase());
  if (!claims || !allowed.includes(String(claims.email || '').toLowerCase())) return json({ error: 'unauthorized' }, 401);
  ctx.data.email = claims.email;
  return ctx.next();
}
