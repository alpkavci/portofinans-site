# portofinans.com

Tek sayfalık PortoFinans sitesi (Vite, çerçevesiz).

- `index.html`, `src/stil.css`, `src/main.js`: sayfa
- `api/veri.js`: `/api/veri`. Faiz ve enflasyonu Merkez Bankası'nın açık sayfalarından (anahtarsız), son gönderileri Instagram'dan alır. 6 saat önbellekte tutar.
- `veri/sabit.js`: elle tutulan tek dosya. Asgari ücret, veri takvimi ve servisler çalışmazsa gösterilen son değerler burada.
- `veri/tcmb.js`: Merkez Bankası sayfalarındaki tabloları okur. Kira tavanı aylık değişimlerden hesaplanır.
- `veri/model.js`: rakamlardan kart metinlerini üretir. Sunucu ve tarayıcı ortak kullanır.

## Ortam değişkenleri (Vercel)

| Ad | Ne için |
|---|---|
| `IG_TOKEN` | Instagram uzun ömürlü erişim anahtarı |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis. Instagram anahtarını kendiliğinden yeniler. |

Anahtarlar yoksa site `veri/sabit.js`'teki değerlerle çalışır.

## Komutlar

```
npm install
npm test                                   # hesap ve API testleri
npm run build && node scripts/yerel.mjs    # http://localhost:5190
```
