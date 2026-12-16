import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ekDi, model, faizHesapla } from '../veri/model.js';
import { tufeTablosu, tufeTablodan, faizTablosu } from '../veri/tcmb.js';

const ornek = (f) => readFileSync(new URL('./ornek/' + f, import.meta.url), 'utf8');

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

test('TCMB enflasyon sayfası: Kasım 2026 resmî rakamlarla aynı', () => {
  const t = tufeTablodan(tufeTablosu(ornek('tcmb-tufe.html')));
  assert.deepEqual(t, { donem: '2026-11', yillik: 30.08, oncekiYillik: 29.77, onIkiAylikOrtalama: 31.13 });
});

test('TCMB faiz sayfası', () => {
  const s = faizTablosu(ornek('tcmb-faiz.html'));
  assert.deepEqual(s.at(-1), { tarih: '2026-10-23', deger: 36 });
  assert.deepEqual(faizHesapla(s, '2026-12-16'), { oran: 36, oncesi: 36, birYilOnce: 38, karar: '2026-12-10' });
});

test('faiz: karar günü tablo daha değişmemişse önceki karar anlatılır', () => {
  const s = faizTablosu(ornek('tcmb-faiz.html'));
  // 10 Aralık kararı günü ve ertesi gün: "değiştirmedi" demek için erken
  assert.equal(faizHesapla(s, '2026-12-10').karar, '2026-10-22');
  assert.equal(faizHesapla(s, '2026-12-11').karar, '2026-10-22');
  assert.equal(faizHesapla(s, '2026-12-12').karar, '2026-12-10');
  // 21 Ocak'ta indirim, 22 Ocak'ta yürürlükte: ertesi gün hemen görünür
  const yeni = s.concat({ tarih: '2027-01-22', deger: 34.5 });
  const f = faizHesapla(yeni, '2027-01-22');
  assert.deepEqual(f, { oran: 34.5, oncesi: 36, birYilOnce: 38, karar: '2027-01-21' });
  assert.equal(model({ faiz: f, bugun: '2027-01-22' }).kartlar[0].metin, "Merkez Bankası 21 Ocak kararında 1,5 puan indirdi. Bir yıl önce %38'di.");
});

test('eksik ay varsa kira hesabı yapılmaz', () => {
  const t = tufeTablosu(ornek('tcmb-tufe.html')).filter((x) => x.donem !== '2026-03');
  assert.equal(tufeTablodan(t), null);
});
