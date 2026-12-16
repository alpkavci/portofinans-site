import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { veriTopla, kisalt } from '../api/veri.js';

const ornek = (f) => readFileSync(new URL('./ornek/' + f, import.meta.url), 'utf8');

function sahteFetch(cevaplar) {
  return async (url) => {
    for (const [parca, j] of cevaplar) if (String(url).includes(parca)) {
      if (j instanceof Error) throw j;
      return { ok: true, status: 200, json: async () => j, text: async () => j };
    }
    return { ok: false, status: 404, json: async () => ({}), text: async () => '' };
  };
}
const TCMB = [['Tuketici+Fiyatlari', ornek('tcmb-tufe.html')], ['1+Hafta+Repo', ornek('tcmb-faiz.html')]];

test('Merkez Bankası sayfalarından canlı veri, Instagram anahtarı yoksa yedek gönderiler', async () => {
  delete process.env.IG_TOKEN;
  globalThis.fetch = sahteFetch(TCMB);
  const m = await veriTopla();
  assert.equal(m.kaynak, 'canli');
  assert.deepEqual(m.notlar, ['IG_TOKEN yok']);
  assert.deepEqual(m.kartlar.map((k) => k.deger).slice(0, 3), [36, 30.08, 31.13]);
  assert.equal(m.gonderiler.length, 11);
});

test('Instagram anahtarıyla son gönderiler', async () => {
  globalThis.fetch = sahteFetch([...TCMB,
    ['graph.instagram.com/me/media', { data: Array.from({ length: 8 }, (_, i) => ({ caption: 'Haber ' + i + ' cümlesi burada bitiyor ve uzunca bir açıklama içeriyor. İkinci cümle. #ekonomi', media_type: i ? 'IMAGE' : 'VIDEO', media_url: 'https://cdn/' + i + '.mp4', thumbnail_url: 'https://cdn/' + i + '.jpg', permalink: 'https://instagram.com/p/' + i, timestamp: '2026-12-15T10:00:00+0000' })) }],
  ]);
  process.env.IG_TOKEN = 'y';
  const m = await veriTopla();
  assert.deepEqual(m.notlar, []);
  assert.equal(m.gonderiler.length, 8);
  assert.equal(m.gonderiler[0].src, 'https://cdn/0.jpg');
  assert.equal(m.gonderiler[0].c, 'Haber 0 cümlesi burada bitiyor ve uzunca bir açıklama içeriyor.');
  assert.equal(m.gonderiler[0].d, '15 Aralık 2026');
  delete process.env.IG_TOKEN;
});

test('işletme anahtarı: graph.facebook.com üzerinden', async () => {
  globalThis.fetch = sahteFetch([...TCMB,
    ['graph.facebook.com/v23.0/17841471430720116/media', { data: Array.from({ length: 7 }, (_, i) => ({ caption: 'Kısa haber ' + i, media_type: 'IMAGE', media_url: 'https://cdn/' + i + '.jpg', permalink: 'https://instagram.com/p/' + i, timestamp: '2026-12-14T10:00:00+0000' })) }],
  ]);
  process.env.IG_TOKEN = 'y';
  const m = await veriTopla();
  assert.deepEqual(m.notlar, []);
  assert.equal(m.gonderiler.length, 7);
  delete process.env.IG_TOKEN;
});

test('Merkez Bankası cevap vermezse son bilinen değerler', async () => {
  globalThis.fetch = sahteFetch([['tcmb.gov.tr', new Error('zaman aşımı')]]);
  const m = await veriTopla();
  assert.equal(m.kaynak, 'yedek');
  assert.equal(m.kartlar[0].deger, 36);
  assert.equal(m.kartlar.length, 4);
  assert.ok(m.notlar.some((n) => n.startsWith('faiz:')));
});

test('başlık satırı ayrı gelir', () => {
  assert.equal(kisalt("Borusan, ABD'nin çelik vergilerine karşı üretimi ABD'ye taşıdı\nABD'nin Türk çeliğine uyguladığı ek vergiler... #borusan"), "Borusan, ABD'nin çelik vergilerine karşı üretimi ABD'ye taşıdı");
  assert.equal(kisalt('Kısa\nİkinci satır burada bitiyor ve devam ediyor.'), 'Kısa İkinci satır burada bitiyor ve devam ediyor.');
});
