import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const siteDir = path.join(here, 'site');
const distDir = path.join(here, 'dist');
const templatePath = path.join(here, '..', '..', 'kit', 'thank-you.astro');
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function run(cmd, args, opts = {}) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d.toString(); });
    child.stderr.on('data', (d) => { stderr += d.toString(); });
    child.on('close', (code) => resolve({ code: code ?? 1, stdout, stderr }));
    child.on('error', (e) => resolve({ code: 1, stdout, stderr: stderr + String(e) }));
  });
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (req.method === 'POST' && pathname === '/formspark-stub') {
      let body = '';
      req.on('data', (c) => { body += c.toString(); if (body.length > 1024 * 1024) req.destroy(); });
      req.on('end', () => {
        const params = new URLSearchParams(body);
        const redirect = params.get('_redirect');
        if (!redirect || !redirect.startsWith('/')) {
          res.writeHead(400, { 'Content-Type': 'text/plain' }).end('Missing _redirect');
          return;
        }
        res.writeHead(302, { Location: redirect }).end();
      });
      return;
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    let rel = pathname;
    if (rel.endsWith('/')) rel = rel + 'index.html';
    else if (!path.extname(rel)) rel = rel + '.html';
    const file = path.join(distDir, rel.replace(/^\/+/, ''));
    if (!file.startsWith(distDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': 'public, max-age=60',
    }).end(fs.readFileSync(file));
  });
}

function findTraces(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...findTraces(full));
    else if (ent.isFile() && ent.name === 'trace.zip') out.push(full);
  }
  return out;
}

async function main() {
  let failed = false;
  console.log('lead-trigger: fixture ' + here);

  if (!fs.existsSync(path.join(here, 'node_modules'))) {
    console.log('lead-trigger: installing fixture deps...');
    const inst = await run('bun', ['install'], { cwd: here });
    process.stdout.write(inst.stdout);
    process.stderr.write(inst.stderr);
    if (inst.code !== 0) { console.error('lead-trigger: bun install failed'); process.exit(1); }
  }

  if (!fs.existsSync(templatePath)) {
    console.error('lead-trigger: kit file missing: ' + templatePath);
    process.exit(1);
  }
  console.log('lead-trigger: assembling dist from site + kit...');
  fs.rmSync(distDir, { recursive: true, force: true });
  fs.cpSync(siteDir, distDir, { recursive: true });
  const template = fs.readFileSync(templatePath, 'utf-8');
  const m = template.match(/<script is:inline slot="head">([\s\S]*?)<\/script>/);
  if (!m) { console.error('lead-trigger: seed block not found in kit/thank-you.astro'); process.exit(1); }
  const thankYouPath = path.join(distDir, 'thank-you', 'index.html');
  const thankYouHtml = fs.readFileSync(thankYouPath, 'utf-8').replace('<!--lead-seed-->', '<script>' + m[1] + '</script>');
  fs.writeFileSync(thankYouPath, thankYouHtml);

  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const port = server.address().port;
  const baseUrl = 'http://127.0.0.1:' + port;
  console.log('lead-trigger: serving dist on ' + baseUrl);

  console.log('lead-trigger: playwright test...');
  const spec = await run('bunx', ['playwright', 'test', '--project=chromium'], { cwd: here, env: { ...process.env, LEAD_BASE_URL: baseUrl } });
  process.stdout.write(spec.stdout);
  process.stderr.write(spec.stderr);
  if (spec.code !== 0) { console.error('lead-trigger: playwright spec failed'); failed = true; }
  await new Promise((resolve) => server.close(() => resolve()));

  const traces = findTraces(path.join(here, 'test-results'));
  console.log('lead-trigger: trace artifacts:');
  if (traces.length === 0) console.log('  (none found under test-results/)');
  for (const t of traces) console.log('  ' + t);

  if (failed) { console.error('lead-trigger: FAILED'); process.exit(1); }
  console.log('lead-trigger: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
