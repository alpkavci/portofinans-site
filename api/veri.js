/*
 * GET /api/veri
 * Sitedeki dört rakamı, takvimi ve son Instagram gönderilerini döndürür.
 * Faiz ve enflasyon Merkez Bankası'nın herkese açık sayfalarından okunur (anahtar gerekmez).
 * Vercel önbelleği cevabı 6 saat saklar; yani kaynaklar günde en fazla birkaç kez sorgulanır.
 * Herhangi bir kaynak cevap vermezse o kısım veri/sabit.js'teki son bilinen değerle gelir.
 *
 * Ortam değişkenleri (Vercel > Settings > Environment Variables):
 *   IG_TOKEN          Instagram uzun ömürlü erişim anahtarı (ilk kurulum)
 *   KV_REST_API_URL, KV_REST_API_TOKEN
 *                     Upstash Redis (Vercel Marketplace). Instagram anahtarını
 *                     kendiliğinden yenileyip saklamak için. Yoksa IG_TOKEN 60 gün sonra biter.
 */
import { model, faizHesapla, bugunTR, AYLAR } from '../veri/model.js';
import { IG_HESAP_ID } from '../veri/sabit.js';
import { TCMB_SAYFA, tufeTablosu, tufeTablodan, faizTablosu } from '../veri/tcmb.js';

const BEKLE = 8000;

async function getir(url, secenek = {}, metin = false) {
  const ac = new AbortController();
  const z = setTimeout(() => ac.abort(), BEKLE);
  try {
    const r = await fetch(url, { ...secenek, signal: ac.signal });
    if (!r.ok) throw new Error(url.split('?')[0] + ' → ' + r.status);
    return metin ? await r.text() : await r.json();
  } finally {
    clearTimeout(z);
  }
}
const sayfa = (url) => getir(url, { headers: { 'User-Agent': 'Mozilla/5.0 (compatible; portofinans.com)', Accept: 'text/html' } }, true);

/* ---------- Instagram ---------- */

async function kv(komut) {
  const url = process.env.KV_REST_API_URL, tok = process.env.KV_REST_API_TOKEN;
  if (!url || !tok) return null;
  const r = await fetch(url, { method: 'POST', headers: { Authorization: 'Bearer ' + tok }, body: JSON.stringify(komut) });
  return r.ok ? (await r.json()).result : null;
}

async function igAnahtar() {
  let tok = process.env.IG_TOKEN || null, son = 0;
  const kvVar = !!process.env.KV_REST_API_URL;
  try {
    const kayit = await kv(['GET', 'ig_token']);
    if (kayit) ({ tok, son } = JSON.parse(kayit));
  } catch { /* KV yoksa ortam değişkeni */ }
  if (!tok) return null;
  /*
   * Instagram anahtarı 60 gün geçerli; yenilendikçe süre baştan başlar.
   * KV varsa yeni anahtar saklanır ve haftada bir yenilenir. KV yoksa her önbellek
   * yenilemesinde (günde birkaç kez) yenileme istenir: Instagram aynı anahtarın
   * süresini uzatır. Yenileme olmazsa site yedek gönderilere döner.
   */
  if (!kvVar || Date.now() - son > 7 * 864e5) {
    try {
      const y = await getir('https://graph.instagram.com/refresh_access_token?grant_type=ig_refresh_token&access_token=' + encodeURIComponent(tok));
      if (y.access_token) {
        tok = y.access_token;
        if (kvVar) await kv(['SET', 'ig_token', JSON.stringify({ tok, son: Date.now() })]);
      }
    } catch { /* eski anahtarla devam */ }
  }
  return tok;
}

export function kisalt(c) {
  const satirlar = String(c || '').split(/\n+/).map((x) => x.replace(/#[\p{L}\d_]+/gu, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
  // gönderilerin ilk satırı başlık: yeterince uzunsa yalnız onu göster
  if (satirlar.length > 1 && satirlar[0].length >= 25) c = satirlar[0];
  else c = satirlar.join(' ');
  const nokta = c.search(/[.!?](\s|$)/);
  if (nokta > 40 && nokta < 220) c = c.slice(0, nokta + 1);
  return c.length > 220 ? c.slice(0, 217).replace(/\s\S*$/, '') + '…' : c;
}

export async function igGonderiler() {
  const tok = await igAnahtar();
  if (!tok) return null;
  const alan = 'fields=caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=14&access_token=' + encodeURIComponent(tok);
  let j;
  try {
    // Instagram girişiyle alınan anahtar
    j = await getir('https://graph.instagram.com/me/media?' + alan);
  } catch (e) {
    // Meta işletme (sistem kullanıcısı) anahtarı
    try { j = await getir('https://graph.facebook.com/v23.0/' + IG_HESAP_ID + '/media?' + alan); }
    catch { throw e; }
  }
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

export async function veriTopla() {
  const bugun = bugunTR();
  const notlar = [];
  let faiz = null, tufe = null, gonderiler = null;

  const [f, t] = await Promise.allSettled([sayfa(TCMB_SAYFA.faiz), sayfa(TCMB_SAYFA.tufe)]);
  if (f.status === 'fulfilled') faiz = faizHesapla(faizTablosu(f.value), bugun); else notlar.push('faiz: ' + f.reason.message);
  if (t.status === 'fulfilled') tufe = tufeTablodan(tufeTablosu(t.value)); else notlar.push('tufe: ' + t.reason.message);
  if (f.status === 'fulfilled' && !faiz) notlar.push('faiz: tablo okunamadı');
  if (t.status === 'fulfilled' && !tufe) notlar.push('tufe: tablo okunamadı');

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
  // Tarayıcı 10 dk, Vercel önbelleği 6 saat saklar; süre dolunca eskisini (en fazla 1 gün) gösterirken arkada yeniler. Instagram görsel adresleri birkaç günde geçersizleştiği için daha uzun tutulmaz.
  res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=21600, stale-while-revalidate=86400');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(JSON.stringify(m));
}
