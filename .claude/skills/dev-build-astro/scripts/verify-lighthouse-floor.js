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
// the next four sorted paths. Fail-closed codes: LIGHTHOUSE_NO_ROUTES,
// LIGHTHOUSE_PLAYWRIGHT_MISSING, LIGHTHOUSE_CHROME_MISSING,
// LIGHTHOUSE_RUN_FAILED, LIGHTHOUSE_REPORT_MISSING, LIGHTHOUSE_SCORE_MISSING.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir.js');

const FLOOR = 85;
const PAGE_LIMIT = 5;

const STATIC_HTTP = pathToFileURL(
  path.resolve(__dirname, '..', '..', '_shared', 'libraries', 'static-http.mjs')
).href;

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

// Eligible pages (every **/*.html except 404.html at any depth, sorted by
// POSIX relative path): index.html first when present else the first sorted
// path, plus the next four sorted paths. Returns null when none exist.
function selectPages(distRoot) {
  const pages = listHtmlFiles(distRoot)
    .map((file) => path.relative(distRoot, file).split(path.sep).join('/'))
    .filter((rel) => path.posix.basename(rel) !== '404.html')
    .sort();
  if (pages.length === 0) return null;
  const first = pages.includes('index.html') ? 'index.html' : pages[0];
  return [first, ...pages.filter((rel) => rel !== first).slice(0, PAGE_LIMIT - 1)];
}

// Floor verdict for one parsed Lighthouse report: the exact lines main()
// prints. scoreMissing carries the fail code when the report has no score.
function evaluatePage(route, report) {
  const routeLine = 'lighthouse-floor: route=' + route
    + ' version=' + report.lighthouseVersion
    + ' chrome="' + report.environment.hostUserAgent + '"'
    + ' throttling=' + report.configSettings.throttlingMethod;
  const rawScore = report.categories.performance.score;
  if (typeof rawScore !== 'number') {
    const runtimeCode = report.runtimeError && typeof report.runtimeError.code === 'string'
      ? report.runtimeError.code
      : 'UNKNOWN';
    return {
      routeLine,
      floorLine: null,
      blockingLines: [],
      scoreMissing: 'LIGHTHOUSE_SCORE_MISSING:' + route + ':runtimeError=' + runtimeCode,
    };
  }
  if (rawScore * 100 < FLOOR) {
    const lcp = report.audits['largest-contentful-paint'];
    const lcpMs = lcp && typeof lcp.numericValue === 'number' ? Math.round(lcp.numericValue) : 0;
    const blocking = report.audits['render-blocking-resources'];
    const items = blocking && blocking.details && Array.isArray(blocking.details.items)
      ? blocking.details.items
      : [];
    const blockingLines = [];
    for (const item of items) {
      if (item && typeof item.url === 'string') {
        blockingLines.push('LIGHTHOUSE_FLOOR_BLOCKING:' + route + ':' + item.url);
      }
    }
    return {
      routeLine,
      floorLine: 'LIGHTHOUSE_FLOOR:' + route + ':score=' + Math.round(rawScore * 100) + ':lcp_ms=' + lcpMs,
      blockingLines,
      scoreMissing: null,
    };
  }
  return { routeLine, floorLine: null, blockingLines: [], scoreMissing: null };
}

function resolveLighthouseCli() {
  const pkgPath = frameworkRequire.resolve('lighthouse/package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
  return path.join(path.dirname(pkgPath), pkg.bin.lighthouse);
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

  const selected = selectPages(distRoot);
  if (selected === null) {
    fail('LIGHTHOUSE_NO_ROUTES', distRoot + ' contains no eligible .html pages');
    return 1;
  }

  const cliPath = resolveLighthouseCli();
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

  const lighthouseVersion = frameworkRequire('lighthouse/package.json').version;
  const chromeVersion = execFileSync(chromePath, ['--version'], { encoding: 'utf8' }).trim();
  console.log('lighthouse-floor: version=' + lighthouseVersion
    + ' chrome="' + chromeVersion + '" throttling=simulate');

  const { serveStatic } = await import(STATIC_HTTP);
  const server = await serveStatic(distRoot, null);
  const origin = server.origin;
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
      const verdict = evaluatePage(route, report);
      console.log(verdict.routeLine);
      if (verdict.scoreMissing) {
        fail(verdict.scoreMissing);
        return 1;
      }
      if (verdict.floorLine) {
        belowFloor += 1;
        console.log(verdict.floorLine);
        for (const line of verdict.blockingLines) console.log(line);
      }
    }
  } finally {
    fs.rmSync(reportDir, { recursive: true, force: true });
    await server.close();
  }

  if (belowFloor > 0) {
    return 1;
  }
  console.log('lighthouse-floor: ok (' + selected.length + ' pages)');
  return 0;
}

module.exports = { FLOOR, PAGE_LIMIT, routeFor, selectPages, evaluatePage };

if (require.main === module) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
}
