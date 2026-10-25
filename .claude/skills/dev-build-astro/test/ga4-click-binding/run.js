import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createFixtureRoot } from '../../../_shared/libraries/fixture-install/index.mjs';

const sourceDir = path.dirname(fileURLToPath(import.meta.url));
const docPath = path.join(sourceDir, '..', '..', 'subroutines', 'analytics', 'ga4-direct.md');

// Extract the handler body from the "Add Custom Event Handlers" section's astro
// fenced block and compose handler.js the way define:vars compiles it: the
// serialized consts first, then the verbatim script. The test asserts the doc
// snippet's behavior, so the same body the build emits is the surface under test.
function extractHandlerSource(doc) {
  const section = doc.slice(doc.indexOf('### 2. Add Custom Event Handlers'));
  const match = /```astro\s*\n([\s\S]*?)```/.exec(section);
  if (!match) throw new Error('ga4-direct.md: no astro fenced block in "Add Custom Event Handlers"');
  const inline = /<script is:inline define:vars=\{\{[^}]*\}\}>\s*\n([\s\S]*?)<\/script>/.exec(match[1]);
  if (!inline) throw new Error('ga4-direct.md: no inline handler script in the astro block');
  return inline[1];
}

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

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
};

function createServer(siteDir) {
  return http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    const rel = pathname.replace(/^\/+/, '');
    const file = rel === '' ? 'index.html' : rel;
    const resolved = path.join(siteDir, file);
    if (!resolved.startsWith(siteDir + path.sep) || !fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(resolved).toLowerCase()] || 'application/octet-stream' }).end(fs.readFileSync(resolved));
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

const fx = createFixtureRoot(sourceDir, { installs: ['.'] });
process.on('exit', () => fx.dispose());
const here = fx.fixtureDir;

async function main() {
  const body = extractHandlerSource(fs.readFileSync(docPath, 'utf-8'));
  // `on === 'submit'` fixtures only prove the handler binds nothing for them;
  // no submit listener is installed, so the case passes vacuously unless the
  // handler code installs one. The events list keeps one to catch a wrong bind.
  const customEvents = fs.readFileSync(path.join(sourceDir, 'events.json'), 'utf-8').trim();
  const handlerJs = `const debug = false;\nconst customEvents = ${customEvents};\n${body}`;
  fs.writeFileSync(path.join(here, 'site', 'handler.js'), handlerJs);

  const siteDir = path.join(here, 'site');
  const server = createServer(siteDir);
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve());
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  console.log('ga4-click-binding: serving ' + siteDir + ' on ' + baseUrl);
  const outputDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ga4-click-e2e-'));
  let code = 1;
  try {
    const spec = await run('bunx', ['playwright', 'test', 'e2e/binding.spec.ts', '--project=chromium', '--output=' + outputDir], {
      cwd: here,
      env: { ...process.env, GA4_CLICK_BASE_URL: baseUrl, TAMDOMA_BROWSER_HELPER: path.resolve(sourceDir, '../../../_shared/libraries/browser-owner/index.mjs') },
    });
    process.stdout.write(spec.stdout);
    process.stderr.write(spec.stderr);
    code = spec.code;
  } finally {
    await new Promise((resolve) => server.close(() => resolve()));
  }
  const traces = findTraces(outputDir);
  console.log('ga4-click-binding: trace artifacts: ' + (traces.length > 0 ? traces.join(', ') : 'none'));
  if (code !== 0) { console.error('ga4-click-binding: FAILED'); process.exit(1); }
  if (traces.length === 0) { console.error('ga4-click-binding: run produced no trace.zip'); process.exit(1); }
  console.log('ga4-click-binding: ok');
}

main().catch((e) => { console.error(e); process.exit(1); });
