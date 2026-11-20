#!/usr/bin/env node

// Lighthouse performance-floor gate: serves the built dist over loopback HTTP
// and runs the framework-installed Lighthouse CLI once per selected page under
// the default mobile preset (simulated throttling). Exits non-zero when any
// measured page scores below the floor. Lighthouse resolves from the framework
// install via createRequire (never PATH); Chrome comes from @playwright/test
// and is passed as CHROME_PATH.
//
// Page selection: every built route except 404.html at any depth is a
// candidate. The home route ('/' else the first candidate) is sampled first,
// then one route per multi-route page file resolved through the project's
// .page-map.json, then single-route pages as needed to reach five. A missing or
// malformed .page-map.json fails the gate before any Lighthouse work;
// candidates that resolve to no single src/pages source join the single-route
// pool. Fail-closed codes: PAGE_MAP_MISSING, PAGE_MAP_SHAPE_MISMATCH,
// LIGHTHOUSE_NO_ROUTES, LIGHTHOUSE_PLAYWRIGHT_MISSING,
// LIGHTHOUSE_CHROME_MISSING, LIGHTHOUSE_RUN_FAILED, LIGHTHOUSE_REPORT_MISSING,
// LIGHTHOUSE_SCORE_MISSING.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn, execFileSync } = require('node:child_process');
const { createRequire } = require('node:module');
const { pathToFileURL } = require('node:url');
const { parseDistRoot, assertDistRoot } = require('./lib/dist-dir.js');
const {
  normalizeRoute,
  validateEntries,
  entryForRoute,
  routeFileFor,
} = require('./lib/architecture/composition-page-map-resolver.js');

const FLOOR = 85;
const PAGE_LIMIT = 5;
const MAX_PAGE_RUNS = 3;
const ENVIRONMENT_BENCHMARK_MAX = 1000;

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

// Candidates are every built route except 404.html (any depth), ordered with
// single-pool routes sorted first, then one block per multi-route page file
// in the order its first route appears in .page-map.json. The sample is home
// ('/' when a candidate, else the first candidate), then each multi-route
// page file's first candidate, then single-pool routes until PAGE_LIMIT
// is reached. Rows resolving to zero or several src/pages
// sources and routes with no map entry sit in the single-route pool. Returns
// {pages, candidates, pageFiles}; null when no candidates exist; {error} when
// the page map is missing or malformed.
function selectPages(projectPath, distRoot) {
  const mapPath = path.resolve(projectPath, '.page-map.json');
  if (!fs.existsSync(mapPath)) {
    return { error: { code: 'PAGE_MAP_MISSING', detail: mapPath } };
  }
  let map;
  try {
    map = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
  } catch (error) {
    return { error: { code: 'PAGE_MAP_SHAPE_MISMATCH', detail: mapPath + ': ' + error.message } };
  }
  const findings = validateEntries(map);
  if (findings.length > 0) {
    return { error: { code: 'PAGE_MAP_SHAPE_MISMATCH', detail: findings.join('; ') } };
  }

  const resolved = listHtmlFiles(distRoot)
    .map((file) => path.relative(distRoot, file).split(path.sep).join('/'))
    .filter((rel) => path.posix.basename(rel) !== '404.html')
    .map((rel) => routeFor(rel))
    .sort()
    .map((route) => {
      const entry = entryForRoute(map, route);
      const resolvedFile = entry === null ? { finding: 'no page-map entry' } : routeFileFor(entry);
      return { route, entryIndex: map.indexOf(entry), file: resolvedFile.file };
    });
  if (resolved.length === 0) return null;

  const familyBlocks = new Map();
  for (const item of resolved) {
    if (!item.file) continue;
    if (!familyBlocks.has(item.file)) {
      familyBlocks.set(item.file, { entryIndex: item.entryIndex, items: [] });
    }
    familyBlocks.get(item.file).items.push(item);
  }
  const families = Array.from(familyBlocks.values())
    .map((block) => ({ ...block, routes: new Set(block.items.map((item) => normalizeRoute(item.route))) }))
    .filter((block) => block.routes.size >= 2)
    .sort((a, b) => a.entryIndex - b.entryIndex);
  const familyRoutes = new Set(families.flatMap((block) => block.items.map((item) => item.route)));

  const candidates = [
    ...resolved.filter((item) => !familyRoutes.has(item.route)).map((item) => item.route),
    ...families.flatMap((block) => block.items.map((item) => item.route)),
  ];

  const home = candidates.includes('/') ? '/' : candidates[0];
  const pages = new Set([home, ...families.map((block) => block.items[0].route)]);
  for (const route of candidates) {
    if (pages.size >= PAGE_LIMIT) break;
    if (!familyRoutes.has(route)) pages.add(route);
  }

  const pageFiles = new Set(
    resolved.filter((item) => pages.has(item.route) && item.file).map((item) => item.file)
  );
  return { pages: [...pages], candidates, pageFiles: pageFiles.size };
}

// Floor verdict for one parsed Lighthouse report: the exact lines main()
// prints. scoreMissing carries the fail code when the report has no score.
function evaluatePage(route, report) {
  const rawScore = report.categories.performance.score;
  const benchmarkIndex = typeof report.environment.benchmarkIndex === 'number'
    ? report.environment.benchmarkIndex
    : 'missing';
  const routeLine = 'lighthouse-floor: route=' + route
    + ' version=' + report.lighthouseVersion
    + ' chrome="' + report.environment.hostUserAgent + '"'
    + ' throttling=' + report.configSettings.throttlingMethod
    + ' score=' + (typeof rawScore === 'number' ? Math.round(rawScore * 100) : 'missing')
    + ' benchmarkIndex=' + benchmarkIndex
    + ' load1=' + os.loadavg()[0];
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

// Best-of-three run policy for one page, fed the parsed reports accumulated
// so far. Checked on the newest run first: a missing score or a passing run
// ends the page, a below-floor run on a slow host (benchmarkIndex at or under
// ENVIRONMENT_BENCHMARK_MAX) condemns the environment before the run count
// does. Three below-floor runs print the best (highest-scoring) one.
function decidePageRun(route, reports) {
  const newest = evaluatePage(route, reports[reports.length - 1]);
  if (newest.scoreMissing) return { kind: 'scoreMissing', line: newest.scoreMissing };
  if (newest.floorLine === null) return { kind: 'pass' };
  const newestReport = reports[reports.length - 1];
  const benchmarkIndex = newestReport.environment.benchmarkIndex;
  if (typeof benchmarkIndex === 'number' && benchmarkIndex <= ENVIRONMENT_BENCHMARK_MAX) {
    return { kind: 'environment', line: 'LIGHTHOUSE_ENVIRONMENT:' + route };
  }
  if (reports.length < MAX_PAGE_RUNS) return { kind: 'rerun' };
  let best = newest;
  let bestScore = -1;
  for (const report of reports) {
    const verdict = evaluatePage(route, report);
    if (verdict.floorLine === null) continue;
    const score = report.categories.performance.score;
    if (score > bestScore) {
      bestScore = score;
      best = verdict;
    }
  }
  return { kind: 'floor', floorLine: best.floorLine, blockingLines: best.blockingLines };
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

  const selected = selectPages(projectPath, distRoot);
  if (selected !== null && selected.error) {
    fail(selected.error.code, selected.error.detail.replace(/[\r\n\u2028\u2029]+/g, ' '));
    return 1;
  }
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
    for (const [index, route] of selected.pages.entries()) {
      const url = origin + route;
      const reportPath = path.join(reportDir, index + '.json');
      const reports = [];
      while (true) {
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
        reports.push(JSON.parse(fs.readFileSync(reportPath, 'utf8')));
        console.log(evaluatePage(route, reports[reports.length - 1]).routeLine);
        const decision = decidePageRun(route, reports);
        if (decision.kind === 'rerun') continue;
        if (decision.kind === 'scoreMissing') {
          fail(decision.line);
          return 1;
        }
        if (decision.kind === 'environment') {
          console.log(decision.line);
          return 1;
        }
        if (decision.kind === 'floor') {
          belowFloor += 1;
          console.log(decision.floorLine);
          for (const line of decision.blockingLines) console.log(line);
        }
        break;
      }
    }
  } finally {
    fs.rmSync(reportDir, { recursive: true, force: true });
    await server.close();
  }

  if (belowFloor > 0) {
    return 1;
  }
  console.log('lighthouse-floor: ok (' + selected.pages.length + ' pages, '
    + selected.candidates.length + ' routes, ' + selected.pageFiles + ' page files)');
  return 0;
}

module.exports = {
  FLOOR,
  PAGE_LIMIT,
  MAX_PAGE_RUNS,
  ENVIRONMENT_BENCHMARK_MAX,
  routeFor,
  selectPages,
  evaluatePage,
  decidePageRun,
};

if (require.main === module) {
  main()
    .then((code) => process.exit(code))
    .catch((error) => {
      console.error(error instanceof Error ? error.stack || error.message : String(error));
      process.exit(1);
    });
}
