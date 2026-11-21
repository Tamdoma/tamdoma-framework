// lighthouse-floor gate tests (leaf lighthouse-proof-shrink done-criteria).
// Page selection and the floor verdict are proven below the runner on the
// gate's exported selectPages/evaluatePage (fixture dists + committed real
// Lighthouse reports). Real pinned Lighthouse 12.8.2 runs exactly twice:
// one passing page and one runner failure. The registry entry is read from
// verification-gates.json. Launch budget is asserted by `realLaunches`.

import { expect, spyOn, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';

const SKILL_DIR = path.join(import.meta.dir, '..');
const GATE = path.join(SKILL_DIR, 'scripts', 'verify-lighthouse-floor.js');
const GATES_JSON = path.join(SKILL_DIR, 'verification-gates.json');
const CHECKOUT = path.resolve(SKILL_DIR, '..', '..');
const FIXTURE_DIR = path.join(SKILL_DIR, 'test', 'lighthouse-floor');
const BUILD_ID = 'lighthouse-floor-fixture';

const require2 = createRequire(import.meta.url);
const gate = require2(GATE) as {
  FLOOR: number;
  PAGE_LIMIT: number;
  MAX_PAGE_RUNS: number;
  ENVIRONMENT_BENCHMARK_MAX: number;
  routeFor: (rel: string) => string;
  selectPages: (projectPath: string, distRoot: string) =>
    | { pages: string[]; candidates: string[]; pageFiles: number; pageRels: string[] }
    | { error: { code: string; detail?: string } }
    | null;
  evaluatePage: (route: string, report: unknown) => {
    routeLine: string | null;
    floorLine: string | null;
    blockingLines: string[];
    scoreMissing: string | null;
  };
  decidePageRun: (route: string, reports: unknown[]) =>
    | { kind: 'rerun' }
    | { kind: 'pass' }
    | { kind: 'floor'; floorLine: string; blockingLines: string[] }
    | { kind: 'environment'; line: string }
    | { kind: 'scoreMissing'; line: string };
  runSampledPages: (opts: {
    projectPath: string;
    distRoot: string;
    selected: string[];
    runPage: (args: { url: string }) => Promise<{
      error: unknown;
      status: number;
      stdout: string;
      stderr: string;
      report: unknown;
    }>;
    lighthouseVersion: string;
    chromeVersion: string;
  }) => Promise<{ code: number; ran: number; reused: number }>;
};

interface GateResult {
  status: number;
  stdout: string;
  stderr: string;
}

// Every real Lighthouse spawn exits through exactly one of these lines;
// summing matches across all gate invocations counts real launches.
let realLaunches = 0;
function countLaunches(out: string): number {
  return (out.match(/lighthouse-floor: route=|LIGHTHOUSE_RUN_FAILED|LIGHTHOUSE_REPORT_MISSING|LIGHTHOUSE_SCORE_MISSING/g) || []).length;
}

function writePage(dist: string, route: string, html: string): void {
  const rel = route === '/' ? 'index.html' : route.replace(/^\//, '').replace(/\/$/, '') + '/index.html';
  const file = path.join(dist, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
}

interface PageMapEntry {
  route: string;
  unit_id: string | null;
  data_file: string | null;
  template: string | null;
  sources: string[];
}

function writePageMap(project: string, entries: unknown[]): void {
  fs.writeFileSync(path.join(project, '.page-map.json'), JSON.stringify(entries));
}

// Default map: one page file per route so every built page sits in the
// single-route pool. 404 rows are never written; 404.html stays excluded.
function defaultMapEntries(pages: Record<string, string>): PageMapEntry[] {
  return Object.keys(pages)
    .filter((route) => route !== '/404')
    .map((route) => ({
      route,
      unit_id: null,
      data_file: null,
      template: null,
      sources: ['src/pages/' + (route === '/' ? 'index' : route.replace(/\//g, '-').replace(/^-|-$/g, '')) + '.astro'],
    }));
}

function makeProject(name: string, pages: Record<string, string>, mapEntries?: unknown[]): { project: string; dist: string } {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), `lh-${name}-`));
  const dist = path.join(project, 'dist');
  fs.mkdirSync(dist, { recursive: true });
  for (const [route, html] of Object.entries(pages)) writePage(dist, route, html);
  const record = JSON.stringify({
    site: 'http://localhost',
    base: '/',
    built_root: dist,
    build_id: BUILD_ID,
    built_at: '2026-01-01T00:00:00.000Z',
    routes: Object.keys(pages),
  });
  fs.writeFileSync(path.join(dist, '.build-origin.json'), record);
  fs.writeFileSync(path.join(project, '.build-published.json'), record);
  writePageMap(project, mapEntries === undefined ? defaultMapEntries(pages) : mapEntries);
  return { project, dist };
}

function runGate(project: string, dist: string, extraEnv: Record<string, string> = {}): GateResult {
  const result = spawnSync(process.execPath, [GATE, project, '--dist-root', dist], {
    cwd: CHECKOUT,
    env: { ...process.env, ...extraEnv },
    timeout: 180000,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  if (result.error) throw result.error;
  const out = { status: result.status ?? 1, stdout: String(result.stdout), stderr: String(result.stderr) };
  realLaunches += countLaunches(out.stdout + out.stderr);
  return out;
}

const TINY_PAGE = '<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>t</title>'
  + '<style>body{margin:0;font-family:sans-serif}h1{color:#333}</style></head>'
  + '<body><h1>hello</h1><p>text</p></body></html>';

interface Fixture {
  captured: { page: string; distRecipe: string; lighthouseVersion: string; date: string; command: string };
  report: Record<string, unknown>;
}
function readFixture(name: string): Fixture {
  return JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, name), 'utf8')) as Fixture;
}

test('registry lists lighthouse-floor blocking on the first-paint routes and binds the page map', () => {
  const gates = JSON.parse(fs.readFileSync(GATES_JSON, 'utf8')).gates as Array<Record<string, unknown>>;
  const firstPaint = gates.find((entry) => entry.id === 'first-paint');
  const gateEntry = gates.find((entry) => entry.id === 'lighthouse-floor');
  expect(gateEntry, 'no lighthouse-floor entry in verification-gates.json').toBeDefined();
  expect(gateEntry!.blocking).toBe(true);
  expect(gateEntry!.routes).toEqual(firstPaint!.routes);
  expect(gateEntry!.routes as string[]).toContain('default');
  expect(gateEntry!.routes as string[]).toContain('build-verify');
  expect(gateEntry!.routes as string[]).toContain('page-assembly-finalize');
  expect(gateEntry!.script).toBe('scripts/verify-lighthouse-floor.js');
  // Bound artifact: a map-only change must invalidate the receipt (runner rule
  // in gate-input-scope criterion 2), and the timeout names the Bash maximum.
  expect(gateEntry!.artifacts).toEqual(['${project_path}/.page-map.json']);
  expect(gateEntry!.timeout_ms).toBe(600000);
  expect(String(gateEntry!.description)).toMatch(/Bash/);
});

const mapRow = (route: string, sources: string[]): PageMapEntry => ({
  route, unit_id: null, data_file: null, template: null, sources,
});

// distPageFiles: every built page carries the map row for its own page file
// unless cases or familyRows override it.
function selectionProject(name: string, routes: string[], mapRows: unknown[]): { project: string; dist: string } {
  const pages: Record<string, string> = {};
  for (const route of routes) pages[route] = TINY_PAGE;
  return makeProject(name, pages, mapRows);
}

test('selection: keeps every multi-route page file when home and its representatives exceed five', () => {
  const families: string[] = ['blog', 'brands', 'categories', 'locations', 'products'];
  const rows: PageMapEntry[] = [
    mapRow('/', ['src/pages/index.astro']),
    mapRow('/about/', ['src/pages/about.astro']),
    ...families.flatMap((family) => ['a', 'b'].map((slug) =>
      mapRow('/' + family + '/' + slug + '/', ['src/pages/' + family + '/[slug].astro']))),
  ];
  const { project, dist } = selectionProject('over-five', rows.map((row) => row.route), rows);

  expect(gate.selectPages(project, dist)).toMatchObject({
    pages: ['/', '/blog/a/', '/brands/a/', '/categories/a/', '/locations/a/', '/products/a/'],
    pageFiles: 6,
  });
});

test('selection: home first, one route per multi-route page file, then single-route pool to five', () => {
  // product/category/brand/blog page files each render several routes sorted
  // after the single pages; the sample must hold home plus one route of each
  // multi-route page file (criterion 1).
  const routes = ['/', '/about/', '/legal/', '/products/a/', '/products/b/', '/products/c/',
    '/categories/a/', '/categories/b/', '/brands/a/', '/brands/b/', '/blog/one/', '/blog/two/'];
  const rows = [
    mapRow('/', ['src/pages/index.astro']),
    mapRow('/about/', ['src/pages/about.astro']),
    mapRow('/legal/', ['src/pages/legal.astro']),
    mapRow('/products/a/', ['src/pages/product.astro']),
    mapRow('/products/b/', ['src/pages/product.astro']),
    mapRow('/products/c/', ['src/pages/product.astro']),
    mapRow('/categories/a/', ['src/pages/category.astro']),
    mapRow('/categories/b/', ['src/pages/category.astro']),
    mapRow('/brands/a/', ['src/pages/brand.astro']),
    mapRow('/brands/b/', ['src/pages/brand.astro']),
    mapRow('/blog/one/', ['src/pages/blog.astro']),
    mapRow('/blog/two/', ['src/pages/blog.astro']),
  ];
  const { project, dist } = selectionProject('families', routes, rows);
  // Root and nested 404.html files are excluded as error documents.
  fs.writeFileSync(path.join(dist, '404.html'), TINY_PAGE);
  fs.mkdirSync(path.join(dist, 'x'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'x', '404.html'), TINY_PAGE);
  const selected = gate.selectPages(project, dist);
  if (selected === null || 'error' in selected) throw new Error('expected selection, got ' + JSON.stringify(selected));
  // Candidates keep built-path order; family representatives follow it too,
  // and every multi-route page file is sampled even past five (criterion 1).
  expect(selected.candidates).toEqual(['/', '/about/', '/blog/one/', '/blog/two/', '/brands/a/', '/brands/b/',
    '/categories/a/', '/categories/b/', '/legal/', '/products/a/', '/products/b/', '/products/c/']);
  expect(selected.pages).toEqual(['/', '/blog/one/', '/brands/a/', '/categories/a/', '/products/a/']);
  expect(selected.pageFiles).toBe(5);

  // Home counts once: when index.html shares a page file with other routes it
  // is still sampled a single time as '/'.
  const { project: p2, dist: d2 } = selectionProject('homefam', ['/', '/alt/', '/z/'], [
    mapRow('/', ['src/pages/home.astro']),
    mapRow('/alt/', ['src/pages/home.astro']),
    mapRow('/z/', ['src/pages/z.astro']),
  ]);
  const sel2 = gate.selectPages(p2, d2);
  if (sel2 === null || 'error' in sel2) throw new Error('expected selection, got ' + JSON.stringify(sel2));
  expect(sel2.pages).toEqual(['/', '/z/']);

  // No index.html: the first candidate takes the home slot (criterion 1, D4).
  const { project: p3, dist: d3 } = selectionProject('noidx', ['/b/', '/a/'], [
    mapRow('/b/', ['src/pages/b.astro']),
    mapRow('/a/', ['src/pages/a.astro']),
  ]);
  fs.writeFileSync(path.join(d3, '404.html'), TINY_PAGE);
  const sel3 = gate.selectPages(p3, d3);
  if (sel3 === null || 'error' in sel3) throw new Error('expected selection, got ' + JSON.stringify(sel3));
  expect(sel3.pages).toEqual(['/a/', '/b/']);

  // Empty dist: null, which main() reports as LIGHTHOUSE_NO_ROUTES.
  const { project: p4, dist: d4 } = selectionProject('empty', [], []);
  expect(gate.selectPages(p4, d4)).toBeNull();
});

test('selection: chooses the first built path as home when a family sorts before a single route', () => {
  const rows: PageMapEntry[] = [
    mapRow('/a/first/', ['src/pages/a/[id].astro']),
    mapRow('/a/second/', ['src/pages/a/[id].astro']),
    mapRow('/z/', ['src/pages/z.astro']),
  ];
  const { project, dist } = selectionProject('no-home-family', rows.map((row) => row.route), rows);

  expect(gate.selectPages(project, dist)).toMatchObject({
    candidates: ['/a/first/', '/a/second/', '/z/'],
    pages: ['/a/first/', '/z/'],
  });
});

test('selection: preserves a built product route whose ID is 404', () => {
  const { project, dist } = selectionProject('product-404', ['/', '/products/404/'], [
    mapRow('/', ['src/pages/index.astro']),
    mapRow('/products/404/', ['src/pages/products/[id].astro']),
  ]);
  fs.writeFileSync(path.join(dist, '404.html'), TINY_PAGE);
  fs.writeFileSync(path.join(dist, 'products', '404.html'), TINY_PAGE);

  expect(gate.selectPages(project, dist)).toMatchObject({ candidates: ['/', '/products/404/'] });
});

test('selection: ambiguous sources join the single-route pool and no built route outside 404 is dropped', () => {
  // Rows naming zero, layout-only, or two page files are valid map rows but
  // resolve to no single page file: they are candidates in the single-route
  // pool, never family members and never an invalid map (criterion 2).
  const routes = ['/', '/empty/', '/layout/', '/pair/', '/orphan/'];
  const rows = [
    mapRow('/', ['src/pages/index.astro']),
    mapRow('/empty/', []),
    mapRow('/layout/', ['src/layouts/BaseLayout.astro']),
    mapRow('/pair/', ['src/pages/a.astro', 'src/pages/b.astro']),
    // /orphan/ deliberately has no map row.
  ];
  const { project, dist } = selectionProject('pool', routes, rows);
  // Root and nested 404.html error documents are the only exclusions.
  fs.writeFileSync(path.join(dist, '404.html'), TINY_PAGE);
  fs.mkdirSync(path.join(dist, 'deep'), { recursive: true });
  fs.writeFileSync(path.join(dist, 'deep', '404.html'), TINY_PAGE);
  const selected = gate.selectPages(project, dist);
  if (selected === null || 'error' in selected) throw new Error('expected selection, got ' + JSON.stringify(selected));
  expect(selected.candidates).toEqual(['/', '/empty/', '/layout/', '/orphan/', '/pair/']);
  expect(selected.pages).toEqual(['/', '/empty/', '/layout/', '/orphan/', '/pair/']);
  expect(selected.pageFiles).toBe(1);

  // A multi-source row must not turn its other routes into family members:
  // only the route the row names is sampled from it.
  const { project: p2, dist: d2 } = selectionProject('pair-nofamily', ['/', '/pair/', '/other/'], [
    mapRow('/', ['src/pages/index.astro']),
    mapRow('/pair/', ['src/pages/a.astro', 'src/pages/b.astro']),
    mapRow('/other/', ['src/pages/a.astro', 'src/pages/b.astro']),
  ]);
  const sel2 = gate.selectPages(p2, d2);
  if (sel2 === null || 'error' in sel2) throw new Error('expected selection, got ' + JSON.stringify(sel2));
  expect(sel2.pages).toEqual(['/', '/other/', '/pair/']);
});

test('map failure: missing, unparseable, or wrong-shape page map is a named PAGE_MAP error', () => {
  // Criterion 3: all three map failures surface as a single {error} naming
  // the page-map gate, never a selection and never an invalid-map crash.
  const { project: missingP, dist: missingD } = makeProject('nomap', { '/': TINY_PAGE }, []);
  fs.rmSync(path.join(missingP, '.page-map.json'));
  const missing = gate.selectPages(missingP, missingD);
  if (missing === null || !('error' in missing)) throw new Error('expected error, got ' + JSON.stringify(missing));
  expect(missing.error.code).toBe('PAGE_MAP_MISSING');

  const { project: badP, dist: badD } = makeProject('badmap', { '/': TINY_PAGE }, []);
  fs.writeFileSync(path.join(badP, '.page-map.json'), 'not json');
  const bad = gate.selectPages(badP, badD);
  if (bad === null || !('error' in bad)) throw new Error('expected error, got ' + JSON.stringify(bad));
  expect(bad.error.code).toBe('PAGE_MAP_SHAPE_MISMATCH');

  // Parseable but failing the page-map shape validation (route not a string).
  const { project: shapeP, dist: shapeD } = makeProject('shapemap', { '/': TINY_PAGE }, [
    { route: 5, unit_id: null, data_file: null, template: null, sources: [] },
  ]);
  const shape = gate.selectPages(shapeP, shapeD);
  if (shape === null || !('error' in shape)) throw new Error('expected error, got ' + JSON.stringify(shape));
  expect(shape.error.code).toBe('PAGE_MAP_SHAPE_MISMATCH');
  expect(shape.error.detail).toMatch(/entry\[0\]\.route/);
});

test('map failure: the spawned gate prints exactly one PAGE_MAP line and no Lighthouse run', () => {
  // Criterion 3 boundary: one stderr line names the page-map gate and the
  // failure precedes any Lighthouse launch.
  const { project, dist } = makeProject('nomap-cli', { '/': TINY_PAGE }, []);
  fs.rmSync(path.join(project, '.page-map.json'));
  const result = runGate(project, dist);
  expect(result.status).toBe(1);
  expect(result.stderr.split('\n').filter(Boolean)).toHaveLength(1);
  expect(result.stderr).toMatch(/^PAGE_MAP_MISSING:/);
  expect(result.stdout).not.toMatch(/lighthouse-floor: route=/);

  // A shape-failing row (two findings) is the same one-line contract at the
  // CLI boundary, with no Lighthouse output.
  const { project: shapeP, dist: shapeD } = makeProject('shapemap-cli', { '/': TINY_PAGE }, [
    { route: 5, unit_id: null, data_file: null, template: null, sources: 5 },
  ]);
  const shape = runGate(shapeP, shapeD);
  expect(shape.status).toBe(1);
  expect(shape.stderr.split('\n').filter(Boolean)).toHaveLength(1);
  expect(shape.stderr).toMatch(/^PAGE_MAP_SHAPE_MISMATCH:/);
  expect(shape.stdout).not.toMatch(/lighthouse-floor: route=/);
});

test('map failure: a Node parser message containing line breaks produces one diagnostic', () => {
  const { project, dist } = makeProject('multiline-map', { '/': TINY_PAGE }, []);
  fs.writeFileSync(path.join(project, '.page-map.json'), '[\n{\n"route": /\n}\n]\n');
  const result = spawnSync('node', [GATE, project, '--dist-root', dist], {
    encoding: 'utf8',
    timeout: 180000,
  });
  if (result.error) throw result.error;

  expect(result.status).toBe(1);
  expect(result.stderr).toMatch(/^PAGE_MAP_SHAPE_MISMATCH:/);
  expect(result.stderr.trimEnd().split('\n')).toHaveLength(1);
  expect(result.stdout).toBe('');
});

test('floor verdict on captured real Lighthouse output: below floor names page, score, LCP, blocking URLs; at floor passes', () => {
  const below = readFixture('below-floor-index.json');
  const lcpAudit = (below.report as { audits: Record<string, { numericValue?: number }> }).audits['largest-contentful-paint'];
  const expectedLcpMs = Math.round(lcpAudit.numericValue!);
  const verdict = gate.evaluatePage('/', below.report);
  expect(verdict.scoreMissing).toBeNull();
  expect(verdict.floorLine).toMatch(/^LIGHTHOUSE_FLOOR:\/:score=\d+:lcp_ms=\d+$/);
  const score = Number(verdict.floorLine!.match(/score=(\d+)/)![1]);
  expect(score).toBeLessThan(gate.FLOOR);
  expect(verdict.floorLine).toContain('lcp_ms=' + expectedLcpMs);
  const blocking = verdict.blockingLines.join('\n');
  expect(blocking).toMatch(/LIGHTHOUSE_FLOOR_BLOCKING:\/:.*big\.css/);
  expect(blocking).toMatch(/LIGHTHOUSE_FLOOR_BLOCKING:\/:.*blocking\.js/);
  // Every run line carries score, benchmarkIndex and the 1-minute load average.
  const belowEnv = (below.report as { environment: { benchmarkIndex: number } }).environment;
  expect(verdict.routeLine).toMatch(new RegExp(
    '^lighthouse-floor: route=/ version=12\\.8\\.2 chrome="[^"]*" throttling=simulate'
    + ' score=' + score + ' benchmarkIndex=' + belowEnv.benchmarkIndex + ' load1=\\d+(\\.\\d+)?$'
  ));

  const pass = readFixture('pass-index.json');
  const passVerdict = gate.evaluatePage('/', pass.report);
  expect(passVerdict.scoreMissing).toBeNull();
  expect(passVerdict.floorLine).toBeNull();
  expect(passVerdict.blockingLines).toEqual([]);
  expect(passVerdict.routeLine).toMatch(/^lighthouse-floor: route=\/ version=.* score=100 benchmarkIndex=\d+(\.\d+)? load1=\d+(\.\d+)?$/);

  // Synthetic negative (allowed below the runner): performance score absent
  // surfaces the runtimeError code as LIGHTHOUSE_SCORE_MISSING.
  const missing = gate.evaluatePage('/x/', {
    lighthouseVersion: '12.8.2',
    environment: { hostUserAgent: 'UA' },
    configSettings: { throttlingMethod: 'simulate' },
    categories: { performance: {} },
    runtimeError: { code: 'NO_LCP' },
    audits: {},
  });
  expect(missing.scoreMissing).toBe('LIGHTHOUSE_SCORE_MISSING:/x/:runtimeError=NO_LCP');
  expect(missing.floorLine).toBeNull();
  expect(missing.routeLine).toMatch(/ score=missing benchmarkIndex=missing load1=\d+(\.\d+)?$/);

  // The sampled product representative fails evaluatePage under the same
  // committed LHR (criterion 1's below-floor product representative).
  const product = gate.evaluatePage('/products/a/', below.report);
  expect(product.scoreMissing).toBeNull();
  expect(product.floorLine).toMatch(/^LIGHTHOUSE_FLOOR:\/products\/a\/:score=\d+:lcp_ms=\d+$/);
  expect(product.blockingLines.join('\n')).toContain('LIGHTHOUSE_FLOOR_BLOCKING:/products/a/:');
  expect(product.routeLine).toMatch(/^lighthouse-floor: route=\/products\/a\//);
});

// Run-policy sequences feed decidePageRun the committed real reports with
// score or environment.benchmarkIndex edited in-test, as hand-written edge
// input on top of real captures.
const belowReport = (score: number, benchmarkIndex?: number): Record<string, unknown> => {
  const report = JSON.parse(JSON.stringify(readFixture('below-floor-index.json').report)) as {
    categories: { performance: { score: number } };
    environment: { benchmarkIndex?: number };
  };
  report.categories.performance.score = score;
  if (benchmarkIndex === undefined) delete report.environment.benchmarkIndex;
  else report.environment.benchmarkIndex = benchmarkIndex;
  return report as Record<string, unknown>;
};
const passReport = (): Record<string, unknown> =>
  JSON.parse(JSON.stringify(readFixture('pass-index.json').report)) as Record<string, unknown>;
const missingScoreReport = (): Record<string, unknown> => {
  const report = JSON.parse(JSON.stringify(readFixture('pass-index.json').report)) as {
    categories: { performance: Record<string, unknown> };
  };
  delete report.categories.performance.score;
  return report as Record<string, unknown>;
};

test('run policy: pass once, retry to pass, three below floor all above 1000 is LIGHTHOUSE_FLOOR with the best run', () => {
  expect(gate.MAX_PAGE_RUNS).toBe(3);
  expect(gate.ENVIRONMENT_BENCHMARK_MAX).toBe(1000);
  expect(gate.decidePageRun('/', [passReport()])).toEqual({ kind: 'pass' });

  const retry = gate.decidePageRun('/a/', [belowReport(0.56, 4000)]);
  expect(retry).toEqual({ kind: 'rerun' });
  const retried = gate.decidePageRun('/a/', [belowReport(0.56, 4000), passReport()]);
  expect(retried).toEqual({ kind: 'pass' });

  const three = gate.decidePageRun('/', [belowReport(0.50, 4000), belowReport(0.56, 4000), belowReport(0.52, 4000)]);
  if (three.kind !== 'floor') throw new Error('expected floor, got ' + three.kind);
  expect(three.floorLine).toBe('LIGHTHOUSE_FLOOR:/:score=56:lcp_ms=' + Math.round(
    ((readFixture('below-floor-index.json').report as { audits: Record<string, { numericValue: number }> })
      .audits['largest-contentful-paint'].numericValue)
  ));
  expect(three.blockingLines.join('\n')).toContain('LIGHTHOUSE_FLOOR_BLOCKING:/:');
});

test('run policy: a below-floor run at or under benchmarkIndex 1000 ends the page as LIGHTHOUSE_ENVIRONMENT at once', () => {
  const env = gate.decidePageRun('/a/', [belowReport(0.56, 4000), belowReport(0.60, 1000)]);
  expect(env).toEqual({ kind: 'environment', line: 'LIGHTHOUSE_ENVIRONMENT:/a/' });

  // Precedence over the run-count rule: environment on the third run cannot
  // be reported as LIGHTHOUSE_FLOOR.
  const envThird = gate.decidePageRun('/a/', [belowReport(0.56, 4000), belowReport(0.60, 4000), belowReport(0.55, 900)]);
  expect(envThird).toEqual({ kind: 'environment', line: 'LIGHTHOUSE_ENVIRONMENT:/a/' });

  // A missing benchmarkIndex is not a slow host: the page keeps retrying.
  expect(gate.decidePageRun('/a/', [belowReport(0.56)])).toEqual({ kind: 'rerun' });
  const noBenchThree = gate.decidePageRun('/a/', [belowReport(0.56), belowReport(0.56), belowReport(0.56)]);
  expect(noBenchThree.kind).toBe('floor');
});

test('run policy: a missing score keeps LIGHTHOUSE_SCORE_MISSING on run one and inside a retry', () => {
  const first = gate.decidePageRun('/x/', [missingScoreReport()]);
  if (first.kind !== 'scoreMissing') throw new Error('expected scoreMissing, got ' + first.kind);
  expect(first.line).toMatch(/^LIGHTHOUSE_SCORE_MISSING:\/x\//);
  const inside = gate.decidePageRun('/x/', [belowReport(0.56, 4000), missingScoreReport()]);
  expect(inside.kind).toBe('scoreMissing');
});

// Reuse (leaf lighthouse-reuse). The exported sampled-page loop runs each
// case with a fake page runner returning committed LHRs and counting calls;
// the verdicts store lives under <project>/node_modules/.cache/route-verdicts
// so a fresh mkdtemp project is always cold. Seven pages are built so two
// stay unsampled (selectPages measures at most five).

type RunPage = (args: { url: string }) => Promise<{
  error: unknown;
  status: number;
  stdout: string;
  stderr: string;
  report: unknown;
}>;

const makeRunPage = (reportFor: (url: string) => Record<string, unknown>, calls: string[]): RunPage =>
  async ({ url }) => {
    calls.push(url);
    return { error: null, status: 0, stdout: '', stderr: '', report: reportFor(url) };
  };

function sampledRels(project: string, dist: string): string[] {
  const selected = gate.selectPages(project, dist);
  if (selected === null || 'error' in selected) throw new Error('expected selection, got ' + JSON.stringify(selected));
  return selected.pageRels;
}

function reuseProject(name: string): { project: string; dist: string; storeFile: string; sampled: string[] } {
  const page = (text: string) => TINY_PAGE.replace('</body>', `<p>${text}</p></body>`);
  const pages: Record<string, string> = { '/': page('home') };
  for (const rel of ['alpha', 'beta', 'delta', 'epsilon', 'gamma', 'zeta']) {
    pages['/' + rel + '/'] = page(rel);
  }
  const { project, dist } = makeProject('reuse-' + name, pages);
  fs.writeFileSync(path.join(dist, 'shared.css'), 'body { color: #111; }');
  return {
    project,
    dist,
    storeFile: path.join(project, 'node_modules', '.cache', 'route-verdicts', 'v1', 'lighthouse-floor.json'),
    sampled: sampledRels(project, dist),
  };
}

const runOpts = (project: string, dist: string, runPage: RunPage) => ({
  projectPath: project,
  distRoot: dist,
  selected: sampledRels(project, dist),
  runPage,
  lighthouseVersion: '12.8.2',
  chromeVersion: 'test',
});

test('reuse: an unchanged rebuild runs 0 sampled routes and reuses all stored passes', async () => {
  const { project, dist, sampled } = reuseProject('unchanged');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  const cold = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(cold).toEqual({ code: 0, ran: 5, reused: 0 });
  expect(sampled).toHaveLength(5);
  expect(calls).toHaveLength(5);
  calls.length = 0;
  // A rebuild rewrites .build-origin.json's built_at; only that changes.
  const origin = JSON.parse(fs.readFileSync(path.join(dist, '.build-origin.json'), 'utf8')) as Record<string, unknown>;
  fs.writeFileSync(path.join(dist, '.build-origin.json'), JSON.stringify({ ...origin, built_at: 'rebuilt' }));
  const warm = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(warm).toEqual({ code: 0, ran: 0, reused: 5 });
  expect(calls).toEqual([]);
});

test('reuse: an HTML-only change runs that page when sampled and 0 when unsampled', async () => {
  const { project, dist } = reuseProject('onepage');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  await gate.runSampledPages(runOpts(project, dist, runPage));
  calls.length = 0;
  // gamma/zeta sort after epsilon and stay outside the five-page sample.
  fs.appendFileSync(path.join(dist, 'gamma', 'index.html'), '<!-- changed -->');
  const unsampled = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(unsampled).toEqual({ code: 0, ran: 0, reused: 5 });
  expect(calls).toEqual([]);
  fs.appendFileSync(path.join(dist, 'beta', 'index.html'), '<!-- changed -->');
  const one = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(one).toEqual({ code: 0, ran: 1, reused: 4 });
  expect(calls.map((u) => new URL(u).pathname)).toEqual(['/beta/']);
});

test('reuse: a non-HTML dist change reruns every sampled page', async () => {
  const { project, dist } = reuseProject('shared');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  await gate.runSampledPages(runOpts(project, dist, runPage));
  calls.length = 0;
  fs.appendFileSync(path.join(dist, 'shared.css'), '/* changed */');
  const res = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(res).toEqual({ code: 0, ran: 5, reused: 0 });
  expect(calls).toHaveLength(5);
});

test('reuse: a deleted sampled page leaves the store and is measured when it returns', async () => {
  const { project, dist, storeFile } = reuseProject('deleted');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  await gate.runSampledPages(runOpts(project, dist, runPage));
  calls.length = 0;
  const storedRels = () =>
    Object.keys((JSON.parse(fs.readFileSync(storeFile, 'utf8')) as { routes: Record<string, unknown> }).routes).sort();
  const epsilonBytes = fs.readFileSync(path.join(dist, 'epsilon', 'index.html'));
  fs.rmSync(path.join(dist, 'epsilon', 'index.html'));
  // The early exit still saves, dropping the absent page. Deleting epsilon
  // promotes unsampled gamma into the five-page sample; it has no stored
  // pass, so it is the one page measured.
  const gone = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(gone).toEqual({ code: 0, ran: 1, reused: 4 });
  expect(calls.map((u) => new URL(u).pathname)).toEqual(['/gamma/']);
  expect(storedRels()).not.toContain('epsilon/index.html');
  calls.length = 0;
  fs.writeFileSync(path.join(dist, 'epsilon', 'index.html'), epsilonBytes);
  const back = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(back).toEqual({ code: 0, ran: 1, reused: 4 });
  expect(calls.map((u) => new URL(u).pathname)).toEqual(['/epsilon/']);
});

test('reuse: a deleted sampled page with no unsampled replacement leaves the store on the all-reused save and is measured when it returns', async () => {
  const { project, dist, storeFile } = reuseProject('nospare');
  // Five pages total: every page is sampled, so deletion has no unsampled
  // replacement and the post-delete run takes the all-reused early exit.
  fs.rmSync(path.join(dist, 'gamma', 'index.html'));
  fs.rmSync(path.join(dist, 'zeta', 'index.html'));
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  await gate.runSampledPages(runOpts(project, dist, runPage));
  calls.length = 0;
  const storedRels = () =>
    Object.keys((JSON.parse(fs.readFileSync(storeFile, 'utf8')) as { routes: Record<string, unknown> }).routes).sort();
  const epsilonBytes = fs.readFileSync(path.join(dist, 'epsilon', 'index.html'));
  fs.rmSync(path.join(dist, 'epsilon', 'index.html'));
  const gone = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(gone).toEqual({ code: 0, ran: 0, reused: 4 });
  expect(calls).toEqual([]);
  expect(storedRels()).not.toContain('epsilon/index.html');
  fs.writeFileSync(path.join(dist, 'epsilon', 'index.html'), epsilonBytes);
  const back = await gate.runSampledPages(runOpts(project, dist, runPage));
  expect(back).toEqual({ code: 0, ran: 1, reused: 4 });
  expect(calls.map((u) => new URL(u).pathname)).toEqual(['/epsilon/']);
});

test('reuse: a resolved Lighthouse or Chrome version change reruns every sampled page', async () => {
  const { project, dist, sampled } = reuseProject('versions');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  const opts = (lighthouseVersion: string, chromeVersion: string) => ({
    projectPath: project,
    distRoot: dist,
    selected: sampled,
    runPage,
    lighthouseVersion,
    chromeVersion,
  });
  await gate.runSampledPages(opts('12.8.2', 'chrome-a'));
  calls.length = 0;
  const lighthouseBump = await gate.runSampledPages(opts('12.9.0', 'chrome-a'));
  expect(lighthouseBump).toEqual({ code: 0, ran: 5, reused: 0 });
  expect(calls).toHaveLength(5);
  calls.length = 0;
  const chromeBump = await gate.runSampledPages(opts('12.9.0', 'chrome-b'));
  expect(chromeBump).toEqual({ code: 0, ran: 5, reused: 0 });
  expect(calls).toHaveLength(5);
  calls.length = 0;
  const warm = await gate.runSampledPages(opts('12.9.0', 'chrome-b'));
  expect(warm).toEqual({ code: 0, ran: 0, reused: 5 });
  expect(calls).toEqual([]);
});

test('reuse: checker, helper, static server or mockup-types code changes rerun every sampled page', async () => {
  const { project, dist, sampled } = reuseProject('deps');
  const calls: string[] = [];
  const runPage = makeRunPage(() => passReport(), calls);
  // Mirror the gate and every dependsOn member outside the repo so editing
  // checker inputs leaves the checkout untouched. The repo-relative layout
  // keeps the gate's ../../ requires and static-http's mockup-types import
  // resolving inside the mirror.
  const files = [
    GATE,
    path.join(SKILL_DIR, 'scripts', 'lib', 'dist-dir.js'),
    path.join(SKILL_DIR, '..', '_shared', 'libraries', 'route-verdicts', 'index.cjs'),
    path.join(SKILL_DIR, '..', '_shared', 'libraries', 'static-http.mjs'),
    path.join(path.resolve(CHECKOUT, '..'), 'integrations', 'lens', 'mockup-types.ts'),
    path.join(SKILL_DIR, 'scripts', 'lib', 'architecture', 'composition-page-map-resolver.js'),
  ];
  const mirror = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-reuse-mirror-'));
  fs.writeFileSync(path.join(mirror, 'package.json'), '{"type":"commonjs"}');
  const repoRoot = path.resolve(CHECKOUT, '..');
  const mirrored = (src: string) => path.join(mirror, path.relative(repoRoot, src));
  for (const src of files) {
    fs.mkdirSync(path.dirname(mirrored(src)), { recursive: true });
    fs.copyFileSync(src, mirrored(src));
  }
  const mirrorGate = require2(mirrored(GATE)) as typeof gate;
  const opts = { projectPath: project, distRoot: dist, selected: sampled, runPage, lighthouseVersion: '12.8.2', chromeVersion: 'test' };
  const cold = await mirrorGate.runSampledPages(opts);
  expect(cold.ran).toBe(5);
  calls.length = 0;
  const warm = await mirrorGate.runSampledPages(opts);
  expect(warm).toEqual({ code: 0, ran: 0, reused: 5 });
  expect(calls).toEqual([]);
  const members: Array<[string, string]> = [
    [mirrored(GATE), 'checker'],
    [mirrored(files[1]), 'dist-dir'],
    [mirrored(files[2]), 'helper'],
    [mirrored(files[3]), 'static-http'],
    [mirrored(files[4]), 'mockup-types'],
    [mirrored(files[5]), 'composition-page-map-resolver'],
  ];
  for (const [file, name] of members) {
    fs.appendFileSync(file, '\n// ' + name + ' changed\n');
    const res = await mirrorGate.runSampledPages(opts);
    expect(res.ran, name).toBe(5);
    expect(calls.map((u) => new URL(u).pathname), name).toEqual(
      ['/', '/alpha/', '/beta/', '/delta/', '/epsilon/'],
    );
    calls.length = 0;
  }
});

test('reuse: a below-floor page is not stored, is measured again and keeps exit code and finding lines', async () => {
  const { project, dist, storeFile } = reuseProject('failed');
  const calls: string[] = [];
  const failBeta = makeRunPage(
    (url) => (url.endsWith('/beta/') ? belowReport(0.56, 4000) : passReport()),
    calls,
  );
  const expectedLcp = Math.round(
    (readFixture('below-floor-index.json').report as { audits: Record<string, { numericValue: number }> })
      .audits['largest-contentful-paint'].numericValue,
  );
  const logSpy = spyOn(console, 'log').mockImplementation(() => {});
  try {
    const failed = await gate.runSampledPages(runOpts(project, dist, failBeta));
    expect(failed.code).toBe(1);
    expect(calls).toHaveLength(7);
    expect(calls.filter((u) => u.endsWith('/beta/'))).toHaveLength(3);
    const stored = Object.keys(
      (JSON.parse(fs.readFileSync(storeFile, 'utf8')) as { routes: Record<string, unknown> }).routes,
    );
    expect(stored).not.toContain('beta/index.html');
    expect(stored).toContain('index.html');
    const lines = logSpy.mock.calls.map((c) => String(c[0]));
    expect(lines).toContain('LIGHTHOUSE_FLOOR:/beta/:score=56:lcp_ms=' + expectedLcp);
    expect(lines.some((l) => l.startsWith('LIGHTHOUSE_FLOOR_BLOCKING:/beta/:'))).toBe(true);
    calls.length = 0;
    // Unchanged bytes below the floor are measured again on the next run.
    const retry = await gate.runSampledPages(runOpts(project, dist, failBeta));
    expect(retry.code).toBe(1);
    expect(calls).toHaveLength(3);
    calls.length = 0;
    // Repaired bytes pass while the stored siblings reuse.
    const healed = await gate.runSampledPages(runOpts(project, dist, makeRunPage(() => passReport(), calls)));
    expect(healed).toEqual({ code: 0, ran: 1, reused: 4 });
    expect(calls).toHaveLength(1);
  } finally {
    logSpy.mockRestore();
  }
});

test('fixture: captured reports name page, version, date and capture command; version matches installed Lighthouse', () => {
  const lighthouseRequire = createRequire(path.join(CHECKOUT, 'package.json'));
  const installed = lighthouseRequire('lighthouse/package.json').version as string;
  for (const name of ['pass-index.json', 'below-floor-index.json']) {
    const fixture = readFixture(name);
    expect(fixture.captured.page.length).toBeGreaterThan(0);
    expect(fixture.captured.distRecipe.length).toBeGreaterThan(0);
    expect(fixture.captured.lighthouseVersion).toBe(installed);
    expect(fixture.captured.date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(fixture.captured.command).toContain('capture-fixture.mjs');
    expect((fixture.report as { lighthouseVersion: string }).lighthouseVersion).toBe(installed);
  }
});

test('real run: a passing page exits zero and prints version, chrome, throttling and the resolved CLI path', { timeout: 180000 }, () => {
  const { project, dist } = makeProject('small', { '/': TINY_PAGE });
  const result = runGate(project, dist);
  const out = result.stdout + result.stderr;
  expect(result.status).toBe(0);
  expect(out).toMatch(/lighthouse-floor: ok \(1 pages, 1 routes, 1 page files; ran 1, reused 0\)/);
  expect(out).toMatch(/version=12\.8\.2/);
  expect(out).toMatch(/chrome="[^"]*HeadlessChrome\//);
  expect(out).toMatch(/throttling=simulate/);
  const resolveLine = out.match(/lighthouse=(.+)$/m);
  expect(resolveLine, 'gate should print the resolved lighthouse CLI').not.toBeNull();
  const lighthousePath = resolveLine![1].replace(/\r$/, '');
  expect(lighthousePath).toContain('node_modules');
  expect(lighthousePath).not.toMatch(/\r$/);
  expect(fs.existsSync(lighthousePath), `printed lighthouse path should exist: ${lighthousePath}`).toBe(true);
});

test('real runner failure: a page that never paints makes the gate exit non-zero with the runner error shown', { timeout: 180000 }, () => {
  const { project, dist } = makeProject('nopaint', {
    '/': '<!doctype html><html><head><title>t</title><style>body{display:none!important}</style></head><body><h1>hi</h1></body></html>',
  });
  const result = runGate(project, dist);
  expect(result.status).not.toBe(0);
  expect(result.stderr).toMatch(/LIGHTHOUSE_RUN_FAILED/);
  expect(result.stderr).toMatch(/NO_FCP|did not paint any content/);
  expect(result.stdout).toMatch(/version=12\.8\.2/);
  expect(result.stdout).toMatch(/throttling=simulate/);
});

test('launches exactly two real Lighthouse runs across the suite (budget criterion)', () => {
  expect(realLaunches).toBe(2);
});
