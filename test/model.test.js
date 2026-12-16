import test from 'node:test';
import assert from 'node:assert/strict';
import { ekDi, model, tufeHesapla, faizHesapla } from '../veri/model.js';

test('Türkçe ek', () => {
  assert.equal('%38' + ekDi('%38'), "%38'di");
  assert.equal('%29,77' + ekDi('%29,77'), "%29,77'ydi");
  assert.equal('%30' + ekDi('%30'), "%30'du");
  assert.equal('%40' + ekDi('%40'), "%40'tı");
  assert.equal('%45' + ekDi('%45'), "%45'ti");
  assert.equal('%33' + ekDi('%33'), "%33'tü");
  assert.equal('%100' + ekDi('%100'), "%100'dü");
});

test('yedek değerlerle bugünkü kartlar', () => {
  const m = model({ bugun: '2026-12-16' });
  assert.deepEqual(m.kartlar.map((k) => k.etiket), ['Politika faizi', 'Yıllık enflasyon', 'Aralık kira artış tavanı', '2026 net asgari ücret']);
  assert.equal(m.kartlar[0].metin, "Merkez Bankası 10 Aralık kararında değiştirmedi. Bir yıl önce %38'di.");
  assert.equal(m.kartlar[0].kaynak, 'TCMB · 10 Aralık 2026');
  assert.equal(m.kartlar[1].metin, "Geçen yıl 1.000 TL'ye aldığın ortalama sepet bugün yaklaşık 1.301 TL. Ekimde oran %29,77'ydi.");
  assert.equal(m.kartlar[2].metin, 'Sözleşmen aralıkta yenileniyorsa 20.000 TL kira en fazla 26.226 TL olabilir.');
  assert.equal(m.kartlar[3].metin, '2027 rakamı aralık sonunda belli olacak.');
  assert.equal(m.guncelleme, 'Son güncelleme: 10 Aralık 2026');
  assert.equal(m.takvim[0].tarih, '2026-12-17');
  assert.equal(m.gonderiler.length, 11);
});

test('ocakta asgari ücret eklenmemişse', () => {
  const m = model({ bugun: '2027-01-10' });
  assert.equal(m.kartlar[3].etiket, '2026 net asgari ücret');
  assert.equal(m.kartlar[3].metin, '2027 rakamı açıklanınca burada olacak.');
});

test('TÜFE hesabı: yıllık, önceki ay, 12 aylık ortalama', () => {
  // her ay %2 artan endeks → yıllık %26,82
  const seri = [];
  for (let i = 0; i < 26; i++) {
    const y = 2024 + Math.floor((i + 9) / 12), m = ((i + 9) % 12) + 1;
    seri.push({ tarih: y + '-' + String(m).padStart(2, '0'), deger: 100 * 1.02 ** i });
  }
  const t = tufeHesapla(seri);
  assert.equal(t.donem, '2026-11');
  assert.equal(t.yillik, 26.82);
  assert.equal(t.oncekiYillik, 26.82);
  assert.equal(t.onIkiAylikOrtalama, 26.82);
});

test('faiz: son karardan önceki oran ve bir yıl önce', () => {
  const s = [
    { tarih: '2025-12-12', deger: 38 }, { tarih: '2026-10-22', deger: 37 },
    { tarih: '2026-10-23', deger: 36 }, { tarih: '2026-12-11', deger: 36 },
  ];
  assert.deepEqual(faizHesapla(s, '2026-12-16'), { oran: 36, oncesi: 36, birYilOnce: 38 });
  const k = model({ faiz: { oran: 35, oncesi: 36.5, birYilOnce: 38 }, bugun: '2026-12-16' }).kartlar[0];
  assert.equal(k.metin, "Merkez Bankası 10 Aralık kararında 1,5 puan indirdi. Bir yıl önce %38'di.");
});
