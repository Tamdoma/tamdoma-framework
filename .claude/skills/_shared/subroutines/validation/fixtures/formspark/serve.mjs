// Minimal stdlib static file server for the formspark fixture pages.
// Launched by fixture-server.mjs; binds an OS-assigned port unless PORT is set. No dependency.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 0);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ts': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

const server = http.createServer((req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
      res.end('<!doctype html><html><body><h1>formspark fixtures</h1></body></html>');
      return;
    }
    const filePath = path.join(root, pathname);
    if (!filePath.startsWith(root) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      res.end('not found');
      return;
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
    fs.createReadStream(filePath).pipe(res);
  } catch {
    res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('server error');
  }
});

server.on('error', (err) => {
  console.error('port ' + PORT + ': ' + err.message);
  process.exit(1);
});

server.listen(PORT, '127.0.0.1', () => {
  const bound = server.address().port;
  console.log('fixture server listening on http://127.0.0.1:' + bound);
});

// Exit when the launcher's stdin pipe closes so no server outlives its parent.
if (!process.stdin.isTTY) process.stdin.resume();
process.stdin.on('end', () => process.exit(0));
