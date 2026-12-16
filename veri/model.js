/*
 * Ham rakamları sitede görünen kartlara, takvime ve gönderilere çevirir.
 * Hem sunucu (api/veri.js) hem tarayıcı (src/main.js) aynı dosyayı kullanır;
 * böylece servis çalışmasa bile site aynı metinleri üretir.
 */
import { yedek, asgariUcret, takvim, gonderiler as yedekGonderiler } from './sabit.js';

export const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
const AYDA = ['ocakta', 'şubatta', 'martta', 'nisanda', 'mayısta', 'haziranda', 'temmuzda', 'ağustosta', 'eylülde', 'ekimde', 'kasımda', 'aralıkta'];

export function sayi(n, ondalik = 0) {
  return Number(n).toLocaleString('tr-TR', { minimumFractionDigits: ondalik, maximumFractionDigits: ondalik });
}

// "%38'di", "%29,77'ydi" gibi: sayının okunuşundaki son kelimeye göre ek.
const BIRLER = { 1: "'di", 2: "'ydi", 3: "'tü", 4: "'tü", 5: "'ti", 6: "'ydı", 7: "'ydi", 8: "'di", 9: "'du" };
const ONLAR = { 1: "'du", 2: "'ydi", 3: "'du", 4: "'tı", 5: "'ydi", 6: "'tı", 7: "'ti", 8: "'di", 9: "'dı" };
export function ekDi(metin) {
  const rakam = metin.replace(/\D/g, '').replace(/^0+/, '');
  if (!rakam) return "'dı";
  const s = rakam.length;
  if (rakam[s - 1] !== '0') return BIRLER[rakam[s - 1]];
  if (s >= 2 && rakam[s - 2] !== '0') return ONLAR[rakam[s - 2]];
  if (s >= 3 && rakam[s - 3] !== '0') return "'dü"; // yüz
  return "'di"; // bin
}

// Türkiye saatine göre bugünün tarihi: "2026-12-16"
export function bugunTR(simdi = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(simdi);
}

function tarihYaz(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return d + ' ' + AYLAR[m - 1] + ' ' + y;
}
function ayEkle(donem, n) {
  const [y, m] = donem.split('-').map(Number);
  const t = y * 12 + (m - 1) + n;
  return { y: Math.floor(t / 12), m: (t % 12) + 1 };
}
function isGunu(y, m, d) {
  const t = new Date(Date.UTC(y, m - 1, d));
  while (t.getUTCDay() === 0 || t.getUTCDay() === 6) t.setUTCDate(t.getUTCDate() + 1);
  return t.toISOString().slice(0, 10);
}

function faizKarti(faiz, bugun) {
  const kararlar = takvim.filter((x) => x.tur === 'faiz' && x.tarih <= bugun);
  const son = kararlar.length ? kararlar[kararlar.length - 1].tarih : null;
  const [, m, d] = son ? son.split('-').map(Number) : [0, 0, 0];
  let metin = '';
  if (son) {
    const fark = faiz.oncesi == null ? 0 : Math.round((faiz.oran - faiz.oncesi) * 100) / 100;
    const kim = 'Merkez Bankası ' + d + ' ' + AYLAR[m - 1] + ' kararında ';
    metin = fark === 0 ? kim + 'değiştirmedi.'
      : kim + sayi(Math.abs(fark), Math.abs(fark) % 1 ? 1 : 0) + ' puan ' + (fark > 0 ? 'artırdı.' : 'indirdi.');
  }
  if (faiz.birYilOnce != null && faiz.birYilOnce !== faiz.oran) {
    const t = '%' + sayi(faiz.birYilOnce, faiz.birYilOnce % 1 ? 2 : 0);
    metin += (metin ? ' ' : '') + 'Bir yıl önce ' + t + ekDi(t) + '.';
  }
  return {
    etiket: 'Politika faizi',
    deger: faiz.oran, ondalik: faiz.oran % 1 ? 2 : 0, onek: '%',
    metin,
    kaynak: 'TCMB' + (son ? ' · ' + tarihYaz(son) : ''),
    tarih: son,
  };
}

function enflasyonKarti(t) {
  const [y, m] = t.donem.split('-').map(Number);
  const sepet = Math.round(1000 * (1 + t.yillik / 100));
  let metin = "Geçen yıl 1.000 TL'ye aldığın ortalama sepet bugün yaklaşık " + sayi(sepet) + ' TL.';
  if (t.oncekiYillik != null) {
    const o = ayEkle(t.donem, -1), s = '%' + sayi(t.oncekiYillik, 2);
    metin += ' ' + AYDA[o.m - 1][0].toUpperCase() + AYDA[o.m - 1].slice(1) + ' oran ' + s + ekDi(s) + '.';
  }
  return { etiket: 'Yıllık enflasyon', deger: t.yillik, ondalik: 2, onek: '%', metin, kaynak: 'TÜİK · ' + AYLAR[m - 1] + ' ' + y };
}

function kiraKarti(t) {
  const g = ayEkle(t.donem, 1);
  const tavan = Math.round(20000 * (1 + t.onIkiAylikOrtalama / 100));
  return {
    etiket: AYLAR[g.m - 1] + ' kira artış tavanı',
    deger: t.onIkiAylikOrtalama, ondalik: 2, onek: '%',
    metin: 'Sözleşmen ' + AYDA[g.m - 1] + ' yenileniyorsa 20.000 TL kira en fazla ' + sayi(tavan) + ' TL olabilir.',
    kaynak: 'TÜİK · ' + AYLAR[g.m - 1] + ' ' + g.y,
  };
}

function asgariKarti(bugun) {
  const yil = Number(bugun.slice(0, 4)), ay = Number(bugun.slice(5, 7));
  const gecerli = asgariUcret.filter((x) => x.yil <= yil).sort((a, b) => b.yil - a.yil)[0] || asgariUcret[0];
  let metin;
  if (gecerli.yil < yil) metin = yil + ' rakamı açıklanınca burada olacak.';
  else if (ay === 12 && !asgariUcret.some((x) => x.yil === yil + 1)) metin = (yil + 1) + ' rakamı aralık sonunda belli olacak.';
  else metin = gecerli.yil + ' yılı boyunca geçerli.';
  return {
    etiket: gecerli.yil + ' net asgari ücret',
    deger: gecerli.net, ondalik: 2, onek: '₺', para: true,
    metin, kaynak: 'ÇSGB · ' + gecerli.yil,
  };
}

/*
 * faiz: { oran, oncesi, birYilOnce }   (oncesi: son karardan önceki oran)
 * tufe: { donem:'YYYY-MM', yillik, oncekiYillik, onIkiAylikOrtalama }
 */
export function model({ faiz, tufe, gonderiler, bugun = bugunTR(), kaynak = 'yedek' } = {}) {
  faiz = faiz || { oran: yedek.politikaFaizi.oran, oncesi: yedek.politikaFaizi.oran, birYilOnce: yedek.politikaFaizi.birYilOnce };
  tufe = tufe || yedek.tufe;
  const k1 = faizKarti(faiz, bugun);
  const sonraki = ayEkle(tufe.donem, 1);
  const tufeTarih = isGunu(sonraki.y, sonraki.m, 3);
  const guncel = [k1.tarih, tufeTarih].filter((x) => x && x <= bugun).sort().pop() || bugun;
  return {
    kaynak,
    guncelleme: 'Son güncelleme: ' + tarihYaz(guncel),
    kartlar: [k1, enflasyonKarti(tufe), kiraKarti(tufe), asgariKarti(bugun)],
    takvim: takvim.filter((x) => x.tarih >= bugun),
    gonderiler: gonderiler && gonderiler.length >= 6 ? gonderiler : yedekGonderiler.map((p) => ({
      u: p.u, c: p.c, d: p.d,
      src: 'assets/ig/480/' + p.img + '.jpg', buyuk: 'assets/ig/' + p.img + '.jpg',
    })),
  };
}

/* ---- EVDS cevabından hesap ---- */

// EVDS satırları: [{ tarih: Date-sıralanabilir 'YYYY-MM' ya da 'YYYY-MM-DD', deger: Number }]
export function tufeHesapla(seri) {
  const s = seri.filter((x) => Number.isFinite(x.deger)).sort((a, b) => (a.tarih < b.tarih ? -1 : 1));
  if (s.length < 25) return null;
  const n = s.length - 1;
  const yuzde = (a, b) => Math.round((a / b - 1) * 10000) / 100;
  const ort = (bas, son) => s.slice(bas, son + 1).reduce((t, x) => t + x.deger, 0) / (son - bas + 1);
  return {
    donem: s[n].tarih.slice(0, 7),
    yillik: yuzde(s[n].deger, s[n - 12].deger),
    oncekiYillik: yuzde(s[n - 1].deger, s[n - 13].deger),
    onIkiAylikOrtalama: yuzde(ort(n - 11, n), ort(n - 23, n - 12)),
  };
}

export function faizHesapla(seri, bugun = bugunTR()) {
  const s = seri.filter((x) => Number.isFinite(x.deger) && x.tarih <= bugun).sort((a, b) => (a.tarih < b.tarih ? -1 : 1));
  if (!s.length) return null;
  const oran = s[s.length - 1].deger;
  const kararlar = takvim.filter((x) => x.tur === 'faiz' && x.tarih <= bugun);
  const son = kararlar.length ? kararlar[kararlar.length - 1].tarih : null;
  const once = son ? s.filter((x) => x.tarih < son).pop() : null;
  const y = Number(bugun.slice(0, 4)) - 1 + bugun.slice(4);
  const gecen = s.filter((x) => x.tarih <= y).pop();
  return { oran, oncesi: once ? once.deger : oran, birYilOnce: gecen ? gecen.deger : null };
}
