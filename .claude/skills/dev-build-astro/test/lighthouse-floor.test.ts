// lighthouse-floor gate tests (leaf lighthouse-floor-gate done-criteria).
// Real invocations of the gate script through the same spawn shape
// runVerificationGates uses (process.execPath, script, args, cwd at checkout
// root), against scratch projects whose .build-published.json and
// dist/.build-origin.json share one build_id. Real Lighthouse 12.8.2 and the
// Playwright Chromium run for criteria 1, 2, 3, 5; a stub binary records the
// measured URLs for criterion 4's selection-determinism proof.

import { expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import sharp from 'sharp';

const SKILL_DIR = path.join(import.meta.dir, '..');
const GATE = path.join(SKILL_DIR, 'scripts', 'verify-lighthouse-floor.js');
const STUB = path.join(import.meta.dir, 'lighthouse-floor', 'stub-lighthouse.js');
const GATES_JSON = path.join(SKILL_DIR, 'verification-gates.json');
const CHECKOUT = path.resolve(SKILL_DIR, '..', '..');
const BUILD_ID = 'lighthouse-floor-fixture';

interface GateResult {
  status: number;
  stdout: string;
  stderr: string;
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
  return { status: result.status ?? 1, stdout: String(result.stdout), stderr: String(result.stderr) };
}

const TINY_PAGE = '<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>t</title>'
  + '<style>body{margin:0;font-family:sans-serif}h1{color:#333}</style></head>'
  + '<body><h1>hello</h1><p>text</p></body></html>';

test('criterion 6: registry lists lighthouse-floor blocking on the first-paint routes', () => {
  const gates = JSON.parse(fs.readFileSync(GATES_JSON, 'utf8')).gates as Array<Record<string, unknown>>;
  const firstPaint = gates.find((gate) => gate.id === 'first-paint');
  const gate = gates.find((entry) => entry.id === 'lighthouse-floor');
  expect(gate, 'no lighthouse-floor entry in verification-gates.json').toBeDefined();
  expect(gate!.blocking).toBe(true);
  expect(gate!.routes).toEqual(firstPaint!.routes);
  expect(gate!.routes as string[]).toContain('default');
  expect(gate!.routes as string[]).toContain('build-verify');
  expect(gate!.routes as string[]).toContain('page-assembly-finalize');
  expect(gate!.script).toBe('scripts/verify-lighthouse-floor.js');
});

test(
  'criteria 1 and 5: slow dist fails with page, score, LCP and render-blocking URLs; run prints version, chrome, throttling',
  { timeout: 240000 },
  async () => {
    const { project, dist } = makeProject('slow', { '/': TINY_PAGE });
    // #377 mechanism: render-blocking stylesheet, main-thread-blocking script
    // (early analytics shape), heavy raster background.
    const bg = await sharp({
      create: { width: 2400, height: 1600, channels: 3, noise: { type: 'gaussian', mean: 128, sigma: 60 } },
    }).png().toBuffer();
    fs.writeFileSync(path.join(dist, 'bg.png'), bg);
    fs.writeFileSync(path.join(dist, 'big.css'), 'body{background:url(/bg.png) no-repeat 0 0/cover;min-height:100vh;margin:0}h1{color:#fff}' + '/*' + 'x'.repeat(200000) + '*/');
    fs.writeFileSync(path.join(dist, 'blocking.js'), 'var t=Date.now(),x=0;while(Date.now()-t<3500){x+=Math.random();}document.title=String(x).slice(0,3);');
    fs.writeFileSync(
      path.join(dist, 'index.html'),
      '<!doctype html><html><head><meta name="viewport" content="width=device-width"><title>t</title>'
      + '<link rel="stylesheet" href="/big.css"><script src="/blocking.js"></script></head>'
      + '<body><h1>hi</h1></body></html>',
    );

    const result = runGate(project, dist);
    const out = result.stdout + result.stderr;
    expect(result.status).toBe(1);
    expect(out).toMatch(/LIGHTHOUSE_FLOOR:\/:score=\d+/);
    const score = Number(out.match(/LIGHTHOUSE_FLOOR:\/:score=(\d+)/)![1]);
    expect(score).toBeLessThan(85);
    expect(out).toMatch(/LIGHTHOUSE_FLOOR:\/:.*lcp_ms=\d+/);
    expect(out).toMatch(/LIGHTHOUSE_FLOOR_BLOCKING:\/:.*big\.css/);
    expect(out).toMatch(/LIGHTHOUSE_FLOOR_BLOCKING:\/:.*blocking\.js/);
    // criterion 5: every measured run prints version, chrome UA, throttling
    expect(out).toMatch(/version=12\.8\.2/);
    expect(out).toMatch(/chrome="[^"]*HeadlessChrome\//);
    expect(out).toMatch(/throttling=simulate/);
  },
);

test(
  'criteria 2 and 5: small dist exits zero and prints version, chrome, throttling',
  { timeout: 180000 },
  () => {
    const { project, dist } = makeProject('small', {
      '/': TINY_PAGE,
      '/about': TINY_PAGE,
    });
    const result = runGate(project, dist);
    const out = result.stdout + result.stderr;
    expect(result.status).toBe(0);
    expect(out).toMatch(/lighthouse-floor: ok/);
    expect(out).toMatch(/version=12\.8\.2/);
    expect(out).toMatch(/chrome="[^"]*HeadlessChrome\//);
    expect(out).toMatch(/throttling=simulate/);
    // lighthouse must resolve from the framework install, never PATH:
    const resolveLine = out.match(/lighthouse=(\S+)/);
    expect(resolveLine, 'gate should print the resolved lighthouse CLI').not.toBeNull();
    expect(resolveLine![1]).toContain('node_modules');
  },
);

test(
  'criterion 3: a page that never paints makes the gate exit non-zero with Lighthouse exit code and stderr',
  { timeout: 180000 },
  () => {
    const { project, dist } = makeProject('nopaint', {
      '/': '<!doctype html><html><head><title>t</title><style>body{display:none!important}</style></head><body><h1>hi</h1></body></html>',
    });
    const result = runGate(project, dist);
    expect(result.status).not.toBe(0);
    expect(result.stderr).toMatch(/LIGHTHOUSE_RUN_FAILED/);
    expect(result.stderr).toMatch(/NO_FCP|did not paint any content/);
    expect(result.stdout).toMatch(/version=12\.8\.2/);
    expect(result.stdout).toMatch(/chrome="[^"]*\d+\.\d+\.\d+\.\d+/);
    expect(result.stdout).toMatch(/throttling=simulate/);
  },
);

test(
  'criterion 4: more than 5 pages measures home plus exactly 4 others, deterministic across runs',
  { timeout: 120000 },
  () => {
    const pages: Record<string, string> = { '/': TINY_PAGE };
    for (const name of ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta']) {
      pages['/' + name] = TINY_PAGE;
    }
    const { project, dist } = makeProject('many', pages);
    // 404 is built by every astro site and must not consume a measured slot.
    fs.writeFileSync(path.join(dist, '404.html'), TINY_PAGE);

    const log1 = path.join(project, 'urls-1.txt');
    const log2 = path.join(project, 'urls-2.txt');
    const env = { LIGHTHOUSE_FLOOR_BIN: STUB, LIGHTHOUSE_STUB_LOG: log1 };
    const first = runGate(project, dist, env);
    const second = runGate(project, dist, { LIGHTHOUSE_FLOOR_BIN: STUB, LIGHTHOUSE_STUB_LOG: log2 });
    expect(first.status).toBe(0);
    expect(second.status).toBe(0);

    // The serving port is ephemeral per run; determinism covers which pages
    // get measured, so compare pathnames rather than whole URLs.
    const urls1 = fs.readFileSync(log1, 'utf8').trim().split('\n').map((u) => new URL(u).pathname).sort();
    const urls2 = fs.readFileSync(log2, 'utf8').trim().split('\n').map((u) => new URL(u).pathname).sort();
    expect(urls1.length).toBe(5);
    expect(urls1).toEqual(urls2);
    expect(urls1).toContain('/');
    expect(urls1.every((u) => !u.includes('404'))).toBe(true);
    expect((first.stdout + first.stderr)).toMatch(/version=12\.8\.2/);
  },
);
