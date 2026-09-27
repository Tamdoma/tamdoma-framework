// Shared loopback static server (satellite-build design.md, "Static HTTP server").
// Extracted from test-audit-design-impeccable/kit/scripts/review-variants.mjs.
// 127.0.0.1:0. Exact bytes when transform is null. Directory URL -> index.html.
// Missing route -> <root>/404.html with status 404 (plain body when no 404.html).
// Resolved paths outside root -> 403. Requests are logged in .requests for
// consumers that report failed subresource loads (review-variants).

import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf',
  '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

export function serveStatic(root, transform) {
  const resolvedRoot = resolve(root);
  const notFoundPath = resolve(resolvedRoot, '404.html');
  const requests = [];
  const server = createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
    catch { res.writeHead(400); res.end(); return; }
    const filePath = resolve(resolvedRoot, '.' + pathname);
    const inside = filePath === resolvedRoot || filePath.startsWith(resolvedRoot + sep);
    if (!inside) {
      requests.push({ path: pathname, status: 403 });
      res.writeHead(403); res.end('forbidden');
      return;
    }
    let file = existsSync(filePath) ? filePath : null;
    if (file && statSync(file).isDirectory()) {
      const index = resolve(file, 'index.html');
      file = existsSync(index) && statSync(index).isFile() ? index : null;
    }
    if (file === null || !statSync(file).isFile()) {
      // favicon is a browser-chrome request, not page-authored; keep it out of failed_requests
      if (pathname !== '/favicon.ico') requests.push({ path: pathname, status: 404 });
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end(existsSync(notFoundPath) ? readFileSync(notFoundPath) : 'not found');
      return;
    }
    const ext = extname(file).toLowerCase();
    requests.push({ path: pathname, status: 200 });
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
    const bytes = readFileSync(file);
    res.end(ext === '.html' && transform !== null ? transform(bytes.toString('utf8')) : bytes);
  });
  return new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => resolvePromise({
      origin: 'http://127.0.0.1:' + server.address().port,
      port: server.address().port,
      requests,
      close: () => new Promise((done) => server.close(() => done())),
    }));
  });
}
