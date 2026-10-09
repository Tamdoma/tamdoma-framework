// Shared loopback static server (satellite-build design.md, "Static HTTP server").
// Extracted from test-audit-design-impeccable/kit/scripts/review-variants.mjs.
// 127.0.0.1:0. Exact bytes when transform is null. Directory URL -> index.html.
// Missing route -> <root>/404.html with status 404 (plain body when no 404.html).
// Resolved paths outside root -> 403. Requests are logged in .requests for
// consumers that report failed subresource loads (review-variants).
// Range: a single bytes=A-B / A- / -N range is honored with 206 so media
// elements expose a real seekable range, matching real static hosts (Lens
// serves ranges). Malformed or unsatisfiable ranges get 416; multi-range
// requests fall through to a plain 200.

import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { LENS_MOCKUP_CONTENT_TYPES as MIME } from '../../../../integrations/lens/mockup-types.ts';

export function resolveStaticFile(root, pathname) {
  const filePath = resolve(root, '.' + pathname);
  if (existsSync(filePath) && statSync(filePath).isFile()) return filePath;
  const htmlPath = filePath + '.html';
  if (filePath !== resolve(root) && extname(pathname) === '' && existsSync(htmlPath) && statSync(htmlPath).isFile()) return htmlPath;
  const indexPath = resolve(filePath, 'index.html');
  return existsSync(indexPath) && statSync(indexPath).isFile() ? indexPath : null;
}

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
    const file = resolveStaticFile(resolvedRoot, pathname);
    if (file === null) {
      // favicon is a browser-chrome request, not page-authored; keep it out of failed_requests
      if (pathname !== '/favicon.ico') requests.push({ path: pathname, status: 404 });
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' });
      res.end(existsSync(notFoundPath) ? readFileSync(notFoundPath) : 'not found');
      return;
    }
    const ext = extname(file).toLowerCase();
    const bytes = readFileSync(file);
    const mime = MIME[ext] || 'application/octet-stream';
    const rangeHeader = req.headers.range;
    const m = typeof rangeHeader === 'string' ? /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim()) : null;
    if (m && (m[1] !== '' || m[2] !== '')) {
      const start = m[1] === '' ? Math.max(0, bytes.length - Number(m[2])) : Number(m[1]);
      const end = m[2] === '' || m[1] === '' ? bytes.length - 1 : Math.min(Number(m[2]), bytes.length - 1);
      if (start >= bytes.length || start > end) {
        requests.push({ path: pathname, status: 416 });
        res.writeHead(416, { 'content-range': 'bytes */' + bytes.length });
        res.end();
        return;
      }
      requests.push({ path: pathname, status: 206 });
      res.writeHead(206, {
        'content-type': mime,
        'accept-ranges': 'bytes',
        'content-range': 'bytes ' + start + '-' + end + '/' + bytes.length,
        'content-length': end - start + 1,
      });
      res.end(bytes.subarray(start, end + 1));
      return;
    }
    requests.push({ path: pathname, status: 200 });
    res.writeHead(200, { 'content-type': mime, 'accept-ranges': 'bytes' });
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
