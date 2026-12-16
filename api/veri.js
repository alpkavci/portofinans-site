/*
 * GET /api/veri
 * Sitedeki dört rakamı, takvimi ve son Instagram gönderilerini döndürür.
 * Vercel önbelleği cevabı 6 saat saklar; yani kaynaklar günde en fazla birkaç kez sorgulanır.
 * Herhangi bir kaynak cevap vermezse o kısım veri/sabit.js'teki son bilinen değerle gelir.
 *
 * Ortam değişkenleri (Vercel > Settings > Environment Variables):
 *   EVDS_KEY          Merkez Bankası EVDS API anahtarı
 *   IG_TOKEN          Instagram uzun ömürlü erişim anahtarı (ilk kurulum)
 *   KV_REST_API_URL, KV_REST_API_TOKEN
 *                     Upstash Redis (Vercel Marketplace). Instagram anahtarını
 *                     kendiliğinden yenileyip saklamak için. Yoksa IG_TOKEN 60 gün sonra biter.
 */
import { evds } from '../veri/sabit.js';
import { model, tufeHesapla, faizHesapla, bugunTR, AYLAR } from '../veri/model.js';

const BEKLE = 8000;

async function getir(url, secenek = {}) {
  const ac = new AbortController();
  const z = setTimeout(() => ac.abort(), BEKLE);
  try {
    const r = await fetch(url, { ...secenek, signal: ac.signal });
    if (!r.ok) throw new Error(url.split('?')[0] + ' → ' + r.status);
    return await r.json();
  } finally {
    clearTimeout(z);
  }
}

/* ---------- EVDS ---------- */

function gg(d) {
  return String(d.getUTCDate()).padStart(2, '0') + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + d.getUTCFullYear();
}
// EVDS tarihleri: "2026-11", "2026-11-03", "03-11-2026" → "2026-11" / "2026-11-03"
function tarihCoz(t) {
  t = String(t).trim();
  let m = t.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?$/);
  if (m) return m[1] + '-' + m[2].padStart(2, '0') + (m[3] ? '-' + m[3].padStart(2, '0') : '');
  m = t.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (m) return m[3] + '-' + m[2].padStart(2, '0') + '-' + m[1].padStart(2, '0');
  return null;
}
export async function evdsSeri(kod, gunGeri, anahtar) {
  const bit = new Date(), bas = new Date(Date.now() - gunGeri * 864e5);
  const url = evds.adres + 'series=' + kod + '&startDate=' + gg(bas) + '&endDate=' + gg(bit) + '&type=json';
  const j = await getir(url, { headers: { key: anahtar } });
  const alan = kod.replace(/\./g, '_');
  return (j.items || []).map((x) => ({ tarih: tarihCoz(x.Tarih), deger: x[alan] == null || x[alan] === '' ? NaN : Number(String(x[alan]).replace(',', '.')) }))
    .filter((x) => x.tarih);
}

/* ---------- Instagram ---------- */

async function kv(komut) {
  const url = process.env.KV_REST_API_URL, tok = process.env.KV_REST_API_TOKEN;
  if (!url || !tok) return null;
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + tok }, body: JSON.stringify(komut) });
  return r.ok ? (await r.json()).result : null;
}

async function igAnahtar() {
  let tok = process.env.IG_TOKEN || null, son = 0;
  try {
    const kayit = await kv(['GET', 'ig_token']);
    if (kayit) ({ tok, son } = JSON.parse(kayit));
  } catch { /* KV yoksa ortam değişkeni */ }
  if (!tok) return null;
  // Haftada bir yenile: anahtar 60 gün geçerli, her yenilemede süre baştan başlar.
  if (Date.now() - son > 7 * 864e5 && process.env.KV_REST_API_URL) {
    try {
      const y = await getir('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(tok));
      if (y.access_token) {
        tok = y.access_token;
        await kv(['SET', 'ig_token', JSON.stringify({ tok, son: Date.now() })]);
      }
    } catch { /* eski anahtarla devam */ }
  }
  return tok;
}

function kisalt(c) {
  c = (c || '').replace(/#[\p{L}\d_]+/gu, '').replace(/\s+/g, ' ').trim();
  const nokta = c.search(/[.!?](\s|$)/);
  if (nokta > 40 && nokta < 220) c = c.slice(0, nokta + 1);
  return c.length > 220 ? c.slice(0, 217).replace(/\s\S*$/, '') + '…' : c;
}

export async function igGonderiler() {
  const tok = await igAnahtar();
  if (!tok) return null;
  const j = await getir('https://graph.instagram.com/me/media?fields=caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=14&access_token=' + encodeURIComponent(tok));
  return (j.data || []).map((x) => {
    const src = x.media_type === 'VIDEO' ? x.thumbnail_url : x.media_url;
    const t = x.timestamp ? new Date(x.timestamp) : null;
    return src && {
      u: x.permalink, src, buyuk: src, c: kisalt(x.caption),
      d: t ? t.getDate() + ' ' + AYLAR[t.getMonth()] + ' ' + t.getFullYear() : '',
    };
  }).filter(Boolean).slice(0, 12);
}

/* ---------- cevap ---------- */

export async function veriTopla(env = process.env) {
  const bugun = bugunTR();
  const notlar = [];
  let faiz = null, tufe = null, gonderiler = null;

  if (env.EVDS_KEY) {
    const [f, t] = await Promise.allSettled([
      evdsSeri(evds.politikaFaizi, 420, env.EVDS_KEY),
      evdsSeri(evds.tufe, 31 * 27, env.EVDS_KEY),
    ]);
    if (f.status === 'fulfilled') faiz = faizHesapla(f.value, bugun); else notlar.push('faiz: ' + f.reason.message);
    if (t.status === 'fulfilled') tufe = tufeHesapla(t.value); else notlar.push('tufe: ' + t.reason.message);
    if (f.status === 'fulfilled' && !faiz) notlar.push('faiz: seri boş');
    if (t.status === 'fulfilled' && !tufe) notlar.push('tufe: seri kısa');
  } else notlar.push('EVDS_KEY yok');

  try { gonderiler = await igGonderiler(); if (!gonderiler) notlar.push('IG_TOKEN yok'); }
  catch (e) { notlar.push('instagram: ' + e.message); }

  const m = model({ faiz, tufe, gonderiler, bugun, kaynak: faiz && tufe ? 'canli' : 'yedek' });
  m.notlar = notlar;
  return m;
}

export default async function handler(req, res) {
  let m;
  try {
    m = await veriTopla();
  } catch (e) {
    m = model({});
    m.notlar = ['hata: ' + e.message];
  }
  // Tarayıcı 10 dk, Vercel önbelleği 6 saat saklar; süre dolunca eskisini gösterirken arkada yeniler.
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=604800');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(JSON.stringify(m));
}
