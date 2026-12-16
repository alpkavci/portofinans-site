// Yerelde dist/ ve /api/veri'yi birlikte sunar: npm run build && node scripts/yerel.mjs
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import handler from '../api/veri.js';

const KOK = join(process.cwd(), 'dist');
const TUR = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.jpg': 'image/jpeg', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };
const port = Number(process.env.PORT || 5190);

http.createServer(async (req, res) => {
  const yol = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (yol === '/api/veri') {
    const r = { setHeader: (k, v) => res.setHeader(k, v), status: (s) => { res.statusCode = s; return r; }, send: (b) => res.end(b) };
    return handler(req, r);
  }
  const dosya = normalize(join(KOK, yol.endsWith('/') ? yol + 'index.html' : yol));
  if (!dosya.startsWith(KOK)) { res.statusCode = 403; return res.end(); }
  try {
    const b = await readFile(dosya);
    res.setHeader('Content-Type', TUR[extname(dosya)] || 'application/octet-stream');
    res.end(b);
  } catch { res.statusCode = 404; res.end('yok'); }
}).listen(port, () => console.log('http://localhost:' + port));
