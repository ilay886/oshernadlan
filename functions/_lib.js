// Shared helpers for the Pages Functions.
export const json = (data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });

const CATS = ['דירה', 'וילה / בית פרטי', 'דירת גן / קרקע', 'מגרש / שטח', 'משק / נחלה', 'עסק / מסחרי / תעשייה'];
const FEATS = ['חניה', 'מרפסת', 'ממ"ד', 'מעלית', 'מחסן', 'מיזוג', 'משופצת', 'גינה', 'נגיש לנכים', 'מרוהטת'];
const str = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
const KEY = /^[a-z0-9-]{8,80}\.(jpg|jpeg|png|webp|mp4|mov|webm)$/;

// Whitelist and clean every field the browser sends.
export function cleanListing(b) {
  const photos = (Array.isArray(b.photos) ? b.photos : []).slice(0, 40)
    .filter(p => p && KEY.test(String(p.key || '')))
    .map(p => ({ key: p.key, type: p.type === 'video' ? 'video' : 'image' }));
  const price = Number(String(b.price ?? '').replace(/[^\d.]/g, ''));
  return {
    cat: CATS.includes(b.cat) ? b.cat : 'דירה',
    deal: b.deal === 'השכרה' ? 'השכרה' : 'מכירה',
    title: str(b.title, 200), city: str(b.city, 100), address: str(b.address, 200),
    price: Number.isFinite(price) && price > 0 ? Math.min(price, 1e10) : 0,
    rooms: str(b.rooms, 10), size: str(b.size, 10), floor: str(b.floor, 30),
    desc: str(b.desc, 5000), caption: str(b.caption, 6000),
    feats: (Array.isArray(b.feats) ? b.feats : []).filter(f => FEATS.includes(f)),
    photos, status: b.status === 'sold' ? 'sold' : 'active', share: !!b.share,
  };
}

export const withUrls = (l, origin = '') => ({ ...l, photos: (l.photos || []).map(p => ({ ...p, url: `${origin}/media/${p.key}` })) });

export function cleanSite(b) {
  const o = {};
  for (const k of ['heroTitle', 'heroSub', 'notice', 'about', 'hours1', 'hours2']) o[k] = str(b[k], k === 'about' ? 4000 : 600);
  return o;
}

// Media storage: R2 bucket (binding MEDIA) when available, otherwise Workers KV (binding MEDIA_KV, 25MB per file).
export function media(env) {
  if (env.MEDIA) return {
    max: 95 * 1024 * 1024,
    put: (key, body, type) => env.MEDIA.put(key, body, { httpMetadata: { contentType: type, cacheControl: 'public, max-age=31536000, immutable' } }),
    async get(key, range) {
      if (range) {
        const head = await env.MEDIA.head(key); if (!head) return null;
        const r = await range(head.size); if (!r) return { size: head.size, bad: true };
        const o = await env.MEDIA.get(key, { range: { offset: r.start, length: r.end - r.start + 1 } });
        return { body: o.body, type: head.httpMetadata?.contentType, size: head.size, ...r };
      }
      const o = await env.MEDIA.get(key); if (!o) return null;
      return { body: o.body, type: o.httpMetadata?.contentType, size: o.size };
    },
    del: keys => env.MEDIA.delete(keys),
  };
  if (env.MEDIA_KV) return {
    max: 25 * 1024 * 1024,
    put: async (key, body, type) => env.MEDIA_KV.put(key, await new Response(body).arrayBuffer(), { metadata: { type } }),
    async get(key, range) {
      const { value, metadata } = await env.MEDIA_KV.getWithMetadata(key, { type: 'arrayBuffer' });
      if (!value) return null;
      const size = value.byteLength, type = metadata?.type;
      if (range) { const r = await range(size); if (!r) return { size, bad: true }; return { body: value.slice(r.start, r.end + 1), type, size, ...r }; }
      return { body: value, type, size };
    },
    del: keys => Promise.all(keys.map(k => env.MEDIA_KV.delete(k))),
  };
  return null;
}
