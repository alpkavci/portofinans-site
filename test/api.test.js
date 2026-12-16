import test from 'node:test';
import assert from 'node:assert/strict';
import { veriTopla } from '../api/veri.js';

function sahteFetch(cevaplar) {
  return async (url) => {
    for (const [parca, j] of cevaplar) if (String(url).includes(parca)) {
      if (j instanceof Error) throw j;
      return { ok: true, status: 200, json: async () => j };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

test('anahtar yoksa yedek değerler, hata yok', async () => {
  delete process.env.EVDS_KEY; delete process.env.IG_TOKEN;
  const m = await veriTopla(process.env);
  assert.equal(m.kaynak, 'yedek');
  assert.equal(m.kartlar.length, 4);
  assert.ok(m.notlar.includes('EVDS_KEY yok'));
});

test('EVDS ve Instagram cevaplarıyla canlı veri', async () => {
  const tufe = [];
  for (let i = 0; i < 26; i++) {
    const y = 2024 + Math.floor((i + 10) / 12), m = ((i + 10) % 12) + 1;
    tufe.push({ Tarih: y + '-' + m, TP_FG_J0: String(100 * 1.02 ** i) });
  }
  globalThis.fetch = sahteFetch([
    ['TP.FG.J0', { items: tufe }],
    ['TP.PY.P06', { items: [{ Tarih: '12-12-2025', TP_PY_P06_1HI: '38' }, { Tarih: '09-12-2026', TP_PY_P06_1HI: '36' }, { Tarih: '11-12-2026', TP_PY_P06_1HI: '35' }] }],
    ['graph.instagram.com/me/media', { data: Array.from({ length: 8 }, (_, i) => ({ caption: 'Haber ' + i + ' cümlesi burada bitiyor ve uzunca bir açıklama içeriyor. İkinci cümle. #ekonomi', media_type: 'IMAGE', media_url: 'https://cdn/' + i + '.jpg', permalink: 'https://instagram.com/p/' + i, timestamp: '2026-12-15T10:00:00+0000' })) }],
  ]);
  process.env.EVDS_KEY = 'x'; process.env.IG_TOKEN = 'y';
  const m = await veriTopla(process.env);
  assert.deepEqual(m.notlar, []);
  assert.equal(m.kaynak, 'canli');
  assert.equal(m.kartlar[0].deger, 35);
  assert.match(m.kartlar[0].metin, /1 puan indirdi/);
  assert.equal(m.kartlar[1].kaynak, 'TÜİK · Aralık 2026');
  assert.equal(m.gonderiler.length, 8);
  assert.equal(m.gonderiler[0].c, 'Haber 0 cümlesi burada bitiyor ve uzunca bir açıklama içeriyor.');
  assert.equal(m.gonderiler[0].d, '15 Aralık 2026');
});

test('EVDS hata verirse o kısım yedekten gelir', async () => {
  globalThis.fetch = sahteFetch([['evds3', new Error('zaman aşımı')]]);
  process.env.EVDS_KEY = 'x'; delete process.env.IG_TOKEN;
  const m = await veriTopla(process.env);
  assert.equal(m.kaynak, 'yedek');
  assert.equal(m.kartlar[0].deger, 36);
  assert.ok(m.notlar.some((n) => n.startsWith('faiz:')));
});
