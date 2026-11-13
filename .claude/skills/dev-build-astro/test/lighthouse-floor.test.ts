// lighthouse-floor gate tests (leaf lighthouse-proof-shrink done-criteria).
// Page selection and the floor verdict are proven below the runner on the
// gate's exported selectPages/evaluatePage (fixture dists + committed real
// Lighthouse reports). Real pinned Lighthouse 12.8.2 runs exactly twice:
// one passing page and one runner failure. The registry entry is read from
// verification-gates.json. Launch budget is asserted by `realLaunches`.

import { expect, test } from 'bun:test';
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
  selectPages: (distRoot: string) => string[] | null;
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

function makeProject(name: string, pages: Record<string, string>): { project: string; dist: string } {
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

test('registry lists lighthouse-floor blocking on the first-paint routes', () => {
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
});

test('selection: index first, 404 excluded at any depth, five-page limit, first-sorted when no index', () => {
  // Seven pages plus 404s at root and depth: selection must return exactly
  // index.html plus the four first sorted others; gamma/zeta sort last and
  // are skipped; no 404 anywhere.
  const dist = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-sel-'));
  for (const rel of ['index.html', 'alpha/index.html', 'beta/index.html', 'delta/index.html',
    'epsilon/index.html', 'gamma/index.html', 'zeta/index.html', '404.html', 'x/404.html']) {
    const file = path.join(dist, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, TINY_PAGE);
  }
  const selected = gate.selectPages(dist);
  expect(selected).toEqual(['index.html', 'alpha/index.html', 'beta/index.html', 'delta/index.html', 'epsilon/index.html']);
  expect(selected!.map((rel) => gate.routeFor(rel))).toEqual(['/', '/alpha/', '/beta/', '/delta/', '/epsilon/']);

  // No index.html: the first sorted path takes the measured-first slot.
  const dist2 = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-sel-noidx-'));
  for (const rel of ['b/index.html', 'a/index.html', '404.html']) {
    const file = path.join(dist2, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, TINY_PAGE);
  }
  expect(gate.selectPages(dist2)).toEqual(['a/index.html', 'b/index.html']);

  // Empty dist: null, which main() reports as LIGHTHOUSE_NO_ROUTES.
  const dist3 = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-sel-empty-'));
  expect(gate.selectPages(dist3)).toBeNull();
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
  expect(out).toMatch(/lighthouse-floor: ok/);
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
