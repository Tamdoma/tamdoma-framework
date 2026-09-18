import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const skillDir = path.resolve(here, '..', '..');
const scriptsDir = path.join(skillDir, 'scripts');
const distDir = path.join(here, 'dist');
const NO_STORE = new Set(['/about', '/about.html']);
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
    let pathname = decodeURIComponent(url.pathname);
    if (pathname === '/') pathname = '/index.html';
    else if (!path.extname(pathname)) pathname = pathname + '.html';
    const file = path.join(distDir, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(distDir + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const cache = NO_STORE.has(url.pathname) || NO_STORE.has(pathname) ? 'no-store' : 'public, max-age=60';
    res.writeHead(200, {
      'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream',
      'Cache-Control': cache,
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
  const gateOutputs = [];
  console.log('mpa-navigation: fixture ' + here);

  if (!fs.existsSync(path.join(here, 'node_modules'))) {
    console.log('mpa-navigation: installing fixture deps...');
    const inst = await run('bun', ['install'], { cwd: here });
    process.stdout.write(inst.stdout);
    process.stderr.write(inst.stderr);
    if (inst.code !== 0) { console.error('mpa-navigation: bun install failed'); process.exit(1); }
  }

  // Stale generated types from a previous astro version poison config load under astro check.
  fs.rmSync(path.join(here, '.astro'), { recursive: true, force: true });

  console.log('mpa-navigation: astro build...');
  const build = await run('bunx', ['astro', 'build'], { cwd: here, env: { ...process.env, SITE: 'http://localhost' } });
  process.stdout.write(build.stdout);
  process.stderr.write(build.stderr);
  if (build.code !== 0) { console.error('mpa-navigation: astro build failed'); process.exit(1); }

  console.log('mpa-navigation: astro check...');
  const check = await run('bunx', ['astro', 'check'], { cwd: here, env: { ...process.env, SITE: 'http://localhost' } });
  process.stdout.write(check.stdout);
  process.stderr.write(check.stderr);
  if (check.code !== 0) { console.error('mpa-navigation: astro check failed'); failed = true; }

  const server = createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const port = server.address().port;
  const baseUrl = 'http://127.0.0.1:' + port;
  console.log('mpa-navigation: serving dist on ' + baseUrl + ' (/about no-store)');

  console.log('mpa-navigation: playwright test...');
  const spec = await run('bunx', ['playwright', 'test', '--project=chromium'], { cwd: here, env: { ...process.env, MPA_BASE_URL: baseUrl } });
  process.stdout.write(spec.stdout);
  process.stderr.write(spec.stderr);
  if (spec.code !== 0) { console.error('mpa-navigation: playwright spec failed'); failed = true; }
  await new Promise((resolve) => server.close(() => resolve()));

  const gates = [
    ['composition-coverage', 'node', [path.join(scriptsDir, 'verify-composition-coverage.js'), '--project-path', here, '--composition-maps-path', path.join(here, 'composition-maps')]],
    ['astro-architecture', 'node', [path.join(scriptsDir, 'verify-astro-architecture.js'), here, '--composition-maps-path', path.join(here, 'composition-maps'), '--component-library-path', path.join(here, 'component-library'), '--strict']],
    ['404', 'node', [path.join(scriptsDir, 'verify-404.js'), here]],
    ['data-granularity', 'node', [path.join(scriptsDir, 'verify-astro-data-granularity.js'), here, '--max-json-kb', '200']],
    ['markdown-leak', 'node', [path.join(scriptsDir, 'verify-markdown-leak.js'), here]],
    ['h1-meta-content', 'node', [path.join(scriptsDir, 'verify-h1-meta-content.js'), here]],
    ['motion-coverage', 'node', [path.join(scriptsDir, 'verify-motion-coverage.js'), here]],
    ['sitemap', 'node', [path.join(scriptsDir, 'verify-sitemap.js'), here]],
    ['nonindexable-archetypes', 'node', [path.join(scriptsDir, 'verify-nonindexable-archetypes.js'), '--self-test']],
    ['nav-closure', 'node', [path.join(scriptsDir, 'verify-nav-closure.js'), here, '--composition-maps-path', path.join(here, 'composition-maps'), '--navigation-closure-intent-path', '.navigation-closure-intent.json']],
    ['consent-lifecycle', 'node', [path.join(scriptsDir, 'verify-consent-lifecycle.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml')]],
    ['analytics-id', 'node', [path.join(scriptsDir, 'verify-analytics-id.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml')]],
    ['script-execution', 'node', [path.join(scriptsDir, 'verify-script-execution.js'), here, '--analytics-config-path', path.join(here, 'analytics-config.yaml')]],
    ['schema-conformance', 'node', [path.join(scriptsDir, 'verify-schema-conformance.js'), here]],
    ['mockup-prefix', 'node', [path.join(scriptsDir, 'verify-mockup-prefix.js'), '--self-test']],
  ];
  for (const [name, cmd, args] of gates) {
    console.log('mpa-navigation: gate ' + name + '...');
    const g = await run(cmd, args, { cwd: here });
    process.stdout.write(g.stdout);
    process.stderr.write(g.stderr);
    gateOutputs.push({ name, code: g.code });
    if (g.code !== 0) { console.error('mpa-navigation: gate failed: ' + name); failed = true; }
  }

  const traces = findTraces(path.join(here, 'test-results'));
  console.log('mpa-navigation: trace artifacts:');
  if (traces.length === 0) console.log('  (none found under test-results/)');
  for (const t of traces) console.log('  ' + t);

  console.log('mpa-navigation: gates: ' + gateOutputs.map((g) => g.name + '=' + (g.code === 0 ? 'pass' : 'FAIL')).join(' '));
  if (failed) { console.error('mpa-navigation: FAILED'); process.exit(1); }
  console.log('mpa-navigation: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
