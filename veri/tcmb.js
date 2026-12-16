/*
 * Merkez Bankası'nın herkese açık istatistik sayfaları. Anahtar gerekmez.
 *   - Tüketici fiyatları: her ay için yıllık ve aylık % değişim (TÜİK verisi)
 *   - 1 hafta repo: politika faizinin yürürlük tarihleriyle geçmişi
 */
export const TCMB_SAYFA = {
  tufe: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Istatistikler/Enflasyon+Verileri/Tuketici+Fiyatlari',
  faiz: 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/Merkez+Bankasi+Faiz+Oranlari/1+Hafta+Repo',
};

function hucreler(html) {
  const satirlar = [];
  for (const tr of html.match(/<tr[^>]*>[\s\S]*?<\/tr>/gi) || []) {
    const h = [...tr.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) =>
      m[1].replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim());
    if (h.length) satirlar.push(h);
  }
  return satirlar;
}
const sayi = (s) => Number(String(s).replace(',', '.'));

// [{ donem:'2026-11', yillik:30.08, aylik:1.11 }] eskiden yeniye
export function tufeTablosu(html) {
  return hucreler(html)
    .filter((h) => h.length >= 3 && /^\d{1,2}-\d{4}$/.test(h[0]))
    .map((h) => {
      const [a, y] = h[0].split('-');
      return { donem: y + '-' + a.padStart(2, '0'), yillik: sayi(h[1]), aylik: sayi(h[2]) };
    })
    .filter((x) => Number.isFinite(x.yillik) && Number.isFinite(x.aylik))
    .sort((a, b) => (a.donem < b.donem ? -1 : 1));
}

/*
 * Yıllık oranı tablodan alır. Kira tavanı (12 aylık ortalamalara göre değişim)
 * aylık değişimler zincirlenerek kurulan endeksten hesaplanır.
 */
export function tufeTablodan(t) {
  if (t.length < 25) return null;
  // ardışık ay kontrolü: arada eksik ay varsa hesap yanlış olur
  const son = t.slice(-25);
  for (let i = 1; i < son.length; i++) {
    const [y0, m0] = son[i - 1].donem.split('-').map(Number), [y1, m1] = son[i].donem.split('-').map(Number);
    if (y1 * 12 + m1 - (y0 * 12 + m0) !== 1) return null;
  }
  const e = [100];
  for (let i = 1; i < son.length; i++) e.push(e[i - 1] * (1 + son[i].aylik / 100));
  const ort = (a, b) => e.slice(a, b + 1).reduce((x, y) => x + y, 0) / (b - a + 1);
  const n = son.length - 1;
  return {
    donem: son[n].donem,
    yillik: son[n].yillik,
    oncekiYillik: son[n - 1].yillik,
    onIkiAylikOrtalama: Math.round((ort(n - 11, n) / ort(n - 23, n - 12) - 1) * 10000) / 100,
  };
}

// [{ tarih:'2026-10-23', deger:36 }] eskiden yeniye (yürürlük tarihi)
export function faizTablosu(html) {
  return hucreler(html)
    .filter((h) => h.length >= 3 && /^\d{2}\.\d{2}\.\d{4}$/.test(h[0]))
    .map((h) => {
      const [g, a, y] = h[0].split('.');
      return { tarih: y + '-' + a + '-' + g, deger: sayi(h[h.length - 1]) };
    })
    .filter((x) => Number.isFinite(x.deger))
    .sort((a, b) => (a.tarih < b.tarih ? -1 : 1));
}
