// Máy chủ tĩnh đơn giản để xem dist/ trên máy: node tools/serve.mjs [cổng]
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const LOAI = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.wasm': 'application/wasm', '.tar': 'application/x-tar', '.map': 'application/json' };
const goc = 'dist';
const cong = Number(process.argv[2] ?? 8080);
createServer(async (req, res) => {
  let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^(\.\.[/\\])+/, '');
  let f = join(goc, p);
  try {
    if ((await stat(f)).isDirectory()) f = join(f, 'index.html');
    const data = await readFile(f);
    res.writeHead(200, { 'content-type': LOAI[extname(f)] ?? 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end('Không có');
  }
}).listen(cong, '127.0.0.1', () => console.log(`Mở http://127.0.0.1:${cong}/`));
