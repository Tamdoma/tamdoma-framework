#!/usr/bin/env node

// Lighthouse performance-floor gate: serves the built dist over loopback HTTP
// and runs the framework-installed Lighthouse CLI once per selected page under
// the default mobile preset (simulated throttling). Exits non-zero when any
// measured page scores below the floor. Lighthouse resolves from the framework
// install via createRequire (never PATH); Chrome comes from @playwright/test
// and is passed as CHROME_PATH.
//
// Page selection: every **/*.html except 404.html at any depth, sorted by
// POSIX relative path; index.html (or the first sorted path when absent) plus
// the next four sorted paths. The listen port derives from the dist root path
// so repeated runs against one dist measure identical URLs (ephemeral port
// fallback on collision). Fail-closed codes: LIGHTHOUSE_NO_ROUTES,
// LIGHTHOUSE_PLAYWRIGHT_MISSING, LIGHTHOUSE_CHROME_MISSING,
// LIGHTHOUSE_RUN_FAILED, LIGHTHOUSE_REPORT_MISSING, LIGHTHOUSE_SCORE_MISSING.

const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { createRequire } = require('node:module');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir.js');

const FLOOR = 85;
const PAGE_LIMIT = 5;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8'
};

const frameworkRequire = createRequire(path.resolve(__dirname, '..', '..', '..', 'package.json'));

function listHtmlFiles(root) {
  const entries = fs.readdirSync(root, { withFileTypes: true });
  return entries.flatMap((entry) => {
    const entryPath = path.join(root, entry.name);
    if (entry.isDirectory()) return listHtmlFiles(entryPath);
    if (entry.isFile() && entry.name.endsWith('.html')) return [entryPath];
    return [];
  });
}

function routeFor(rel) {
  return '/' + rel.replace(/index\.html$/, '').replace(/\.html$/, '');
}

function resolveLighthouseCli() {
  const pkgPath = frameworkRequire.resolve('lighthouse/package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  return path.join(path.dirname(pkgPath), pkg.bin.lighthouse);
}

// Stable port per dist root below the Linux ephemeral range, skipping ports
// whose digits contain '404' (they would masquerade as the dropped route).
function preferredPort(distRoot) {
  let hash = 0;
  for (const ch of distRoot) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  for (let offset = 0; offset < 20000; offset += 1) {
    const port = 10000 + ((hash + offset) % 20000);
    if (!String(port).includes('404')) return port;
  }
  return 0;
}

function resolveFile(distRoot, pathname) {
  const filePath = path.join(distRoot, ...pathname.split('/'));
  const candidates = [filePath, filePath + '.html', path.join(filePath, 'index.html')];
  for (const candidate of candidates) {
    if (candidate.startsWith(distRoot + path.sep)
      && fs.existsSync(candidate)
      && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function serveDist(distRoot) {
  const notFoundPath = path.join(distRoot, '404.html');
  const server = http.createServer((request, response) => {
    const requestUrl = new URL(request.url, 'http://127.0.0.1');
    let pathname;
    try {
      pathname = decodeURIComponent(requestUrl.pathname);
    } catch {
      response.writeHead(400).end('Bad request');
      return;
    }
    const normalized = path.posix.normalize(pathname);
    if (normalized === '..' || normalized.startsWith('../') || normalized.startsWith('..\\')) {
      response.writeHead(404).end('Not found');
      return;
    }
    const file = resolveFile(distRoot, normalized.replace(/^\/+/, ''));
    if (file === null) {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(fs.existsSync(notFoundPath) ? fs.readFileSync(notFoundPath) : 'Not found');
      return;
    }
    const contentType = MIME_TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream';
    response.writeHead(200, { 'Content-Type': contentType }).end(fs.readFileSync(file));
  });
  return new Promise((resolvePromise, rejectPromise) => {
    let port = preferredPort(distRoot);
    server.on('error', (error) => {
      if (error && error.code === 'EADDRINUSE' && port !== 0) {
        port = 0;
        server.listen(0, '127.0.0.1');
      } else {
        rejectPromise(error);
      }
    });
    server.once('listening', () => resolvePromise(server));
    server.listen(port, '127.0.0.1');
  });
}

function runLighthouse(cliPath, url, reportPath, chromePath) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [
      cliPath,
      url,
      '--output=json',
      '--output-path',
      reportPath,
      '--quiet',
      '--only-categories=performance',
      '--chrome-flags=--headless=new --no-sandbox'
    ], {
      env: { ...process.env, CHROME_PATH: chromePath }
    });
    let stdout = '';
    let stderr = '';
    let error = null;
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (err) => { error = err; });
    child.on('close', (status) => resolve({ error, status, stdout, stderr }));
  });
}

function fail(code, detail) {
  console.error(detail === undefined ? code : code + ': ' + detail);
}

async function main() {
  const argv = process.argv.slice(2);
  const parsed = parseDistRoot(argv);
  if (parsed.error) {
    fail(parsed.error.code, parsed.error.message);
    return 1;
  }
  const projectArg = argv.find((arg) => !arg.startsWith('--') && arg !== parsed.distRoot);
  const projectPath = path.resolve(projectArg || '.');
  const asserted = assertDistRoot(projectPath, parsed.distRoot);
  if (asserted.error) {
    fail(asserted.error.code, asserted.error.message);
    return 1;
  }
  const distRoot = asserted.distRoot;

  const pages = listHtmlFiles(distRoot)
    .map((file) => path.relative(distRoot, file).split(path.sep).join('/'))
    .filter((rel) => path.posix.basename(rel) !== '404.html')
    .sort();
  if (pages.length === 0) {
    fail('LIGHTHOUSE_NO_ROUTES', distRoot + ' contains no eligible .html pages');
    return 1;
  }
  const first = pages.includes('index.html') ? 'index.html' : pages[0];
  const selected = [first, ...pages.filter((rel) => rel !== first).slice(0, PAGE_LIMIT - 1)];

  const cliPath = process.env.LIGHTHOUSE_FLOOR_BIN || resolveLighthouseCli();
  console.log('lighthouse-floor: lighthouse=' + cliPath);

  let chromium;
  try {
    ({ chromium } = await import('@playwright/test'));
  } catch {
    fail('LIGHTHOUSE_PLAYWRIGHT_MISSING',
      'cannot resolve @playwright/test; run bun install at the workspace root');
    return 1;
  }
  const chromePath = chromium.executablePath();
  if (!fs.existsSync(chromePath)) {
    fail('LIGHTHOUSE_CHROME_MISSING',
      chromePath + ' does not exist; run npx playwright install chromium');
    return 1;
  }

  const server = await serveDist(distRoot);
  const origin = 'http://127.0.0.1:' + server.address().port;
  const reportDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lighthouse-floor-'));
  let belowFloor = 0;
  try {
    for (const [index, rel] of selected.entries()) {
      const route = routeFor(rel);
      const url = origin + route;
      const reportPath = path.join(reportDir, index + '.json');
      // Async wait, not spawnSync: a synchronous wait would freeze the loop
      // and the in-process static server could not answer Chrome's requests.
      const run = await runLighthouse(cliPath, url, reportPath, chromePath);
      if (run.error || run.status !== 0) {
        const exit = typeof run.status === 'number' ? run.status : 1;
        fail('LIGHTHOUSE_RUN_FAILED:' + route + ':exit=' + exit);
        if (run.stderr) process.stderr.write(run.stderr);
        return exit;
      }
      if (!fs.existsSync(reportPath)) {
        fail('LIGHTHOUSE_REPORT_MISSING:' + route);
        return 1;
      }
      const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
      console.log('lighthouse-floor: route=' + route
        + ' version=' + report.lighthouseVersion
        + ' chrome="' + report.environment.hostUserAgent + '"'
        + ' throttling=' + report.configSettings.throttlingMethod);

      const rawScore = report.categories.performance.score;
      if (typeof rawScore !== 'number') {
        const runtimeCode = report.runtimeError && typeof report.runtimeError.code === 'string'
          ? report.runtimeError.code
          : 'UNKNOWN';
        fail('LIGHTHOUSE_SCORE_MISSING:' + route + ':runtimeError=' + runtimeCode);
        return 1;
      }
      const score = Math.round(rawScore * 100);
      if (score < FLOOR) {
        belowFloor += 1;
        const lcp = report.audits['largest-contentful-paint'];
        const lcpMs = lcp && typeof lcp.numericValue === 'number' ? Math.round(lcp.numericValue) : 0;
        console.log('LIGHTHOUSE_FLOOR:' + route + ':score=' + score + ':lcp_ms=' + lcpMs);
        const blocking = report.audits['render-blocking-resources'];
        const items = blocking && blocking.details && Array.isArray(blocking.details.items)
          ? blocking.details.items
          : [];
        for (const item of items) {
          if (item && typeof item.url === 'string') {
            console.log('LIGHTHOUSE_FLOOR_BLOCKING:' + route + ':' + item.url);
          }
        }
      }
    }
  } finally {
    fs.rmSync(reportDir, { recursive: true, force: true });
    await new Promise((resolve) => server.close(resolve));
  }

  if (belowFloor > 0) {
    return 1;
  }
  console.log('lighthouse-floor: ok (' + selected.length + ' pages)');
  return 0;
}

main()
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error(error instanceof Error ? error.stack || error.message : String(error));
    process.exit(1);
  });
