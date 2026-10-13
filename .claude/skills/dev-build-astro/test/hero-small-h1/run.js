import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
// The fresh root is the whole dev-build-astro skill: site/src/pages imports
// a component from the sibling skill design-create-compositions six levels
// up, which only resolves if the fixture sits at the same depth. The
// sibling skill itself is linked into the root.
const fx = createFixtureRoot(path.resolve(sourceDir, '..', '..'), { installs: ['test/hero-small-h1', 'test/hero-small-h1/site'] });
process.on('exit', () => fx.dispose());
fs.symlinkSync(path.resolve(sourceDir, '..', '..', '..', 'design-create-compositions'), path.join(fx.root, 'design-create-compositions'));
const here = path.join(fx.fixtureDir, 'test', 'hero-small-h1');
const siteDir = path.join(here, 'site');
const distDir = path.join(siteDir, 'dist');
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

async function build() {
  fs.rmSync(path.join(siteDir, '.astro'), { recursive: true, force: true });
  console.log('hero-small-h1: astro build...');
  const b = await run('bunx', ['astro', 'build'], { cwd: siteDir });
  process.stdout.write(b.stdout);
  process.stderr.write(b.stderr);
  if (b.code !== 0) { console.error('hero-small-h1: astro build failed'); process.exit(1); }
}

function createServer() {
  return http.createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const rel = pathname.replace(/^\/+/, '');
    const candidates = [];
    if (rel === '') candidates.push('index.html');
    else if (pathname.endsWith('/')) candidates.push(rel + 'index.html');
    else if (!path.extname(rel)) candidates.push(rel + '/index.html', rel + '.html');
    else candidates.push(rel);
    const file = candidates
      .map((c) => path.join(distDir, c))
      .find((f) => f.startsWith(distDir + path.sep) && fs.existsSync(f) && fs.statSync(f).isFile());
    if (!file) {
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

// TAMDOMA_DIAGNOSTIC_RERUN=1 turns Playwright tracing on (playwright.config.ts);
// default runs record nothing.
const diagnostic = process.env.TAMDOMA_DIAGNOSTIC_RERUN === '1';

async function main() {
  await build();
  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  console.log('hero-small-h1: serving ' + distDir + ' on ' + baseUrl);
  const evidenceDir = path.join(os.homedir(), '.local', 'state', 'tamdoma', 'test-evidence');
  fs.mkdirSync(evidenceDir, { recursive: true });
  const outputDir = fs.mkdtempSync(path.join(evidenceDir, 'hero-e2e-'));
  let code = 1;
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hero-e2e-'));
  try {
    const spec = await run('bunx', ['playwright', 'test', 'e2e/hero.spec.ts', '--project=chromium', '--output=' + outputDir], {
      cwd: here,
      env: { ...process.env, HERO_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs'), },
    });
    process.stdout.write(spec.stdout);
    process.stderr.write(spec.stderr);
    code = spec.code;
  } finally {
    await new Promise((resolve) => server.close(() => resolve()));
  }
  const traces = findTraces(outputDir);
  console.log('hero-small-h1: trace artifacts: ' + (traces.length > 0 ? traces.join(', ') : 'none'));
  if (diagnostic && traces.length === 0) { console.error('hero-small-h1: diagnostic rerun produced no trace.zip'); process.exit(1); }
  if (!diagnostic && traces.length > 0) { console.error('hero-small-h1: default run recorded a trace.zip'); process.exit(1); }
  if (code !== 0) {
    console.error('hero-small-h1: ' + (diagnostic ? 'diagnostic rerun failed; traces listed above' : 'spec failed; rerun with TAMDOMA_DIAGNOSTIC_RERUN=1 to record a trace'));
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('hero-small-h1: ' + (error.stack || String(error)));
  process.exit(1);
});
