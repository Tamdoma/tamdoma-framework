#!/usr/bin/env bun
/**
 * verify-variant-parity.ts — Playwright parity check: variant HTML vs built dist (plan D10).
 *
 * Usage:
 *   bun verify-variant-parity.ts --variant <html> --library <component library folder or file> --dist <dir> --out <dir>
 *   bun verify-variant-parity.ts --self-test [--fixtures <dir>]
 *
 * Parity checks what the mockup owns: carried code, horizontal layout of
 * shared sections, motion and visibility. It does not check what later approved
 * steps own: section order, the section set and section height (compositions
 * and content).
 *
 * Every check runs twice: native, and with CSS.supports forced false for
 * animation-timeline / view-timeline (the Firefox fallback path). Every context
 * resets html scrollbar-gutter to auto on both pages before first layout, so a
 * gutter the kit adds to dist does not shift the measured layout.
 *
 * Checks per run:
 *   layout-<w>      at 360px and 1440px wide, every [data-section] name in the
 *                   variant exists in dist, and its x and width match within 1px.
 *   layout-<w>-notes  note only: y and height differences, and names only in dist.
 *   code-selectors  every manifest selector that matches on the variant after
 *                   load also matches in dist after load, in the same mode;
 *                   selectors matching nothing on the variant are listed in a note.
 *   scenario:<s>/<id>  automated scenarios run their actions, then each observed
 *                   property must match the recorded start/end within tolerance.
 *   reduced-motion-visibility / js-off-visibility
 *                   every [data-section] and [data-animate] element is visible.
 *
 * reviewer-approved scenarios count as pass with a note; untested scenarios are
 * listed as untested and never counted as passed.
 * Writes parity-report.json, parity.log and one Playwright trace per context
 * under --out. Headless Chromium, trace on, no video. Exit 1 on any failure.
 *
 * Shared-browser contract: runParity(opts, { browser }) runs every context on
 * the injected browser and never closes it; without one it launches its own
 * via deps.launch and closes it in finally.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LENS_MOCKUP_CONTENT_TYPES as MIME } from '../../../../integrations/lens/mockup-types';
const { chromium, errors } = await import('@playwright/test');
const { launchTestBrowser } = await import('../../_shared/libraries/browser-owner/index.mjs');
type Browser = Awaited<ReturnType<typeof chromium.launch>>;
type Page = Awaited<ReturnType<Browser['newPage']>>;
const REPO_ROOT = path.resolve(import.meta.dir, '..', '..', '..', '..');

// Every browser this module launches goes through here, counted on entry;
// selfTest reads the count to fail a per-fixture relaunch. Exported so an
// importer can prove a bare import launched nothing.
export const launchStats = { attempts: 0 };
const launchParityBrowser = (): Promise<Browser> => {
  launchStats.attempts += 1;
  return launchTestBrowser(chromium, { channel: 'chromium', headless: true } as Record<string, unknown>);
};

const WIDTHS = [360, 1440];
const BOX_TOLERANCE_PX = 1;
const VIEWPORT = { width: 1440, height: 900 };

interface Options { variant: string; dist: string; code: string; record: string; out: string; }
interface Manifest { styles?: { selectors?: string[] }[]; scripts?: { selectors?: string[] }[]; }
interface Scenario {
  id: string; target: string; status: string; tolerance: string;
  viewport?: { width: number; height: number };
  actions: { type: string; args: Record<string, unknown> }[];
  observe: { property: string; start: string; end: string }[];
}
interface MotionRecord { sections: Record<string, { scenarios: Scenario[] }>; }
interface Check { name: string; status: 'pass' | 'fail' | 'note'; detail: string; }
interface Report {
  variant: string; dist: string; status: 'pass' | 'fail';
  runs: Record<string, { checks: Check[] }>;
  untested: { section: string; scenario: string }[];
  failures: string[];
}
interface Box { name: string; x: number; y: number; width: number; height: number; }

function serve(rootDir: string): Promise<{ server: http.Server; url: string }> {
  const root = path.resolve(rootDir);
  const server = http.createServer((req, res) => {
    let pathname = decodeURIComponent(new URL(req.url || '/', 'http://127.0.0.1').pathname);
    if (pathname === '/') pathname = '/index.html';
    else if (!path.extname(pathname)) pathname += '.html';
    const file = path.join(root, pathname.replace(/^\/+/, ''));
    if (!file.startsWith(root + path.sep) || !existsSync(file)) {
      res.writeHead(404).end('Not found');
      return;
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream' })
      .end(readFileSync(file));
  });
  return new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: 'http://127.0.0.1:' + (typeof addr === 'object' && addr ? addr.port : 0) });
    });
  });
}

// Forces the M4-A fallback path: variant code must behave as if scroll-timeline
// support were absent (Firefox stable lacks animation-timeline).
function forceNoTimeline(): void {
  const orig = CSS.supports.bind(CSS);
  const blocked = (prop: string) => /^(animation|view)-timeline$/.test(prop.trim());
  CSS.supports = (a: string, b?: string) => {
    if (b !== undefined) return blocked(a) ? false : orig(a, b);
    const m = /^([^:]+):/.exec(a);
    return (blocked(a) || (m ? blocked(m[1]) : false)) ? false : orig(a);
  };
}

// Runs as an init script in every context, JS off included (Playwright injects
// init scripts even when page scripts are disabled). The adopted sheet exists
// before the document parses, so it applies before first layout.
function resetScrollbarGutter(): void {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync('html { scrollbar-gutter: auto !important; }');
  document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
}

async function sectionBoxes(page: Page, url: string, width: number): Promise<Box[]> {
  await page.setViewportSize({ width, height: VIEWPORT.height });
  await page.goto(url, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  return page.$$eval('[data-section]', (els) => els.map((el) => {
    const r = el.getBoundingClientRect();
    return { name: el.getAttribute('data-section') || '?', x: r.x, y: r.y, width: r.width, height: r.height };
  }));
}

function diffBoxes(variant: Box[], dist: Box[]): { fails: string[]; notes: string[] } {
  const fails: string[] = [];
  const notes: string[] = [];
  const byName = new Map(dist.map((b) => [b.name, b]));
  for (const v of variant) {
    const d = byName.get(v.name);
    if (!d) { fails.push('missing [data-section="' + v.name + '"] in dist'); continue; }
    for (const k of ['x', 'y', 'width', 'height'] as const) {
      if (Math.abs(v[k] - d[k]) > BOX_TOLERANCE_PX) {
        (k === 'x' || k === 'width' ? fails : notes).push(v.name + '.' + k + ': variant=' + v[k] + ' dist=' + d[k]);
      }
    }
  }
  for (const d of dist) if (!variant.some((v) => v.name === d.name)) notes.push('[data-section="' + d.name + '"] only in dist');
  return { fails, notes };
}

function within(observed: string, expected: string, tol: number): boolean {
  const o = Number.parseFloat(observed);
  const e = Number.parseFloat(expected);
  if (Number.isNaN(o) || Number.isNaN(e)) return observed.trim() === expected.trim();
  return Math.abs(o - e) <= tol;
}

// One synchronous snapshot of every observed property (Q1's single-snapshot
// rule): the evaluate runs all computed-style reads in one browser task.
async function readProps(page: Page, target: string, props: string[]): Promise<string[]> {
  return page.locator(target).first().evaluate((el, ps) => ps.map((p) => getComputedStyle(el).getPropertyValue(p)), props);
}

// Bounded wait on a declared state: snapshot first, judge the shared scenario
// deadline after the read, poll every 100 ms (capped by remaining time).
// When the deadline has passed the call still returns one snapshot's verdict.
async function pollProps(page: Page, sc: Scenario, phase: 'start' | 'end', expected: string[], tol: number, deadlineAt: number, startedAt: number): Promise<string[]> {
  const props = sc.observe.map((o) => o.property);
  for (;;) {
    const observed = await readProps(page, sc.target, props);
    const bad: string[] = [];
    for (let i = 0; i < sc.observe.length; i += 1) {
      if (!within(observed[i], expected[i], tol)) {
        bad.push(sc.observe[i].property + ' ' + phase + ': expected ' + expected[i] + ', got ' + observed[i] + ', elapsed ' + Math.round(performance.now() - startedAt) + 'ms');
      }
    }
    if (!bad.length || performance.now() >= deadlineAt) return bad;
    await page.waitForTimeout(Math.min(100, Math.max(0, deadlineAt - performance.now())));
  }
}

// The args each action type reads; any other key is a record error, named.
const ACTION_ARGS: Record<string, string[]> = {
  scroll: ['selector', 'y'], hover: ['selector'], click: ['selector'], focus: ['selector'], touch: ['selector'], wait: ['ms'],
};

function recordError(sc: Scenario): string | null {
  for (const a of sc.actions) {
    const allowed = ACTION_ARGS[a.type];
    if (allowed === undefined) return 'unknown action type "' + a.type + '"';
    const extra = Object.keys(a.args).filter((k) => !allowed.includes(k));
    if (extra.length) return a.type + ' action has unknown args ' + extra.map((k) => '"' + k + '"').join(', ');
  }
  return null;
}

async function runScenario(page: Page, sc: Scenario): Promise<string | null> {
  const invalid = recordError(sc);
  if (invalid) return invalid;
  if ((await page.locator(sc.target).count()) === 0) return 'target "' + sc.target + '" not found';
  const startedAt = performance.now();
  const waitMs = sc.actions.reduce((ms, a) => ms + (a.type === 'wait' ? Number(a.args.ms ?? 0) : 0), 0);
  const deadlineAt = startedAt + 5000 + waitMs;
  const tol = Number.parseFloat(sc.tolerance);
  const bad = await pollProps(page, sc, 'start', sc.observe.map((o) => o.start), tol, deadlineAt, startedAt);
  for (const a of sc.actions) {
    const sel = typeof a.args.selector === 'string' ? a.args.selector : sc.target;
    const loc = page.locator(sel).first();
    const timeout = Math.max(500, Math.round(deadlineAt - performance.now()));
    try {
      if (a.type === 'scroll') {
        if (typeof a.args.y === 'number') await page.evaluate((y) => window.scrollTo(0, y), a.args.y);
        else await loc.scrollIntoViewIfNeeded({ timeout });
      } else if (a.type === 'hover') await loc.hover({ timeout });
      else if (a.type === 'click') await loc.click({ timeout });
      else if (a.type === 'focus') await loc.focus({ timeout });
      else if (a.type === 'touch') await loc.tap({ timeout });
      else await page.waitForTimeout(Number(a.args.ms ?? 0));
    } catch (error) {
      if (!(error instanceof errors.TimeoutError)) throw error;
      return a.type + ' on "' + sel + '" failed: ' + error.message.split('\n')[0];
    }
  }
  bad.push(...await pollProps(page, sc, 'end', sc.observe.map((o) => o.end), tol, deadlineAt, startedAt));
  return bad.length ? bad.join('; ') : null;
}

async function hiddenContent(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const bad: string[] = [];
    document.querySelectorAll('[data-section], [data-animate]').forEach((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0' || r.width === 0 || r.height === 0) {
        bad.push(el.getAttribute('data-section') || el.getAttribute('data-animate') || el.tagName);
      }
    });
    return bad;
  });
}

interface ParityDeps { browser?: Browser; launch?: () => Promise<Browser>; }

export async function runParity(opts: Options, deps: ParityDeps = {}): Promise<{ code: number; report: Report }> {
  mkdirSync(opts.out, { recursive: true });
  const logPath = path.join(opts.out, 'parity.log');
  writeFileSync(logPath, '');
  const log = (line: string): void => { console.log(line); appendFileSync(logPath, line + '\n'); };

  const manifest = JSON.parse(readFileSync(opts.code, 'utf8')) as Manifest;
  const record = JSON.parse(readFileSync(opts.record, 'utf8')) as MotionRecord;
  const selectors = [...(manifest.styles ?? []), ...(manifest.scripts ?? [])].flatMap((e) => e.selectors ?? []);

  const variantServer = await serve(path.dirname(path.resolve(opts.variant)));
  const distServer = await serve(opts.dist);
  const variantUrl = variantServer.url + '/' + path.basename(opts.variant);
  const distUrl = distServer.url + '/';

  const report: Report = { variant: opts.variant, dist: opts.dist, status: 'pass', runs: {}, untested: [], failures: [] };
  for (const [section, entry] of Object.entries(record.sections)) {
    for (const sc of entry.scenarios) if (sc.status === 'untested') report.untested.push({ section, scenario: sc.id });
  }

  const own = deps.browser === undefined;
  const browser: Browser = deps.browser ?? await (deps.launch ?? launchParityBrowser)();
  try {
    for (const mode of ['native', 'forced-fallback'] as const) {
      const checks: Check[] = [];
      const push = (name: string, bad: string[], okDetail: string): void => {
        checks.push(bad.length ? { name, status: 'fail', detail: bad.join('; ') } : { name, status: 'pass', detail: okDetail });
        log('[' + (bad.length ? 'FAIL' : 'PASS') + '] ' + mode + ':' + name + (bad.length ? ' — ' + bad.join('; ') : ''));
      };
      const note = (name: string, detail: string): void => {
        checks.push({ name, status: 'note', detail });
        log('[NOTE] ' + mode + ':' + name + ' — ' + detail);
      };

      const ctx = await browser.newContext({ viewport: VIEWPORT, hasTouch: true });
      await ctx.addInitScript(resetScrollbarGutter);
      if (mode === 'forced-fallback') await ctx.addInitScript(forceNoTimeline);
      await ctx.tracing.start({ screenshots: true, snapshots: true });
      const page = await ctx.newPage();
      for (const w of WIDTHS) {
        const v = await sectionBoxes(page, variantUrl, w);
        const d = await sectionBoxes(page, distUrl, w);
        const { fails, notes } = diffBoxes(v, d);
        push('layout-' + w, fails, v.length + ' variant sections match x and width within ' + BOX_TOLERANCE_PX + 'px');
        if (notes.length) note('layout-' + w + '-notes', notes.join('; '));
      }
      await page.goto(variantUrl, { waitUntil: 'load' });
      const required: string[] = [];
      for (const sel of selectors) if ((await page.locator(sel).count()) > 0) required.push(sel);
      await page.goto(distUrl, { waitUntil: 'load' });
      const missing: string[] = [];
      for (const sel of required) if ((await page.locator(sel).count()) === 0) missing.push(sel);
      push('code-selectors', missing.map((s) => 'selector "' + s + '" matches on the variant and resolves to nothing in dist' + ': either the build dropped it (dev-build-astro), or the site changed after the carry (design-create-components owns _variant-code/)'), required.length + ' selectors resolve');
      const skipped = selectors.filter((s) => !required.includes(s));
      if (skipped.length) note('code-selectors-skipped', 'match nothing on the variant after load: ' + skipped.join(', '));

      for (const [section, entry] of Object.entries(record.sections)) {
        for (const sc of entry.scenarios) {
          const name = 'scenario:' + section + '/' + sc.id;
          if (sc.status === 'untested' || sc.status === 'reviewer-approved') {
            note(name, sc.status);
            continue;
          }
          if (sc.status !== 'automated') {
            push(name, ['unknown status "' + sc.status + '"'], '');
            continue;
          }
          await page.setViewportSize(sc.viewport ?? VIEWPORT);
          await page.goto(distUrl, { waitUntil: 'load' });
          const err = await runScenario(page, sc);
          push(name, err ? [err] : [], 'start/end within tolerance ' + sc.tolerance);
        }
      }
      await ctx.tracing.stop({ path: path.join(opts.out, mode + '-main-trace.zip') });
      await ctx.close();

      const ctxVariants: [string, { reducedMotion: "reduce" } | { javaScriptEnabled: false }][] = [
        ['reduced-motion', { reducedMotion: 'reduce' as const }],
        ['js-off', { javaScriptEnabled: false }],
      ];
      for (const [kind, ctxOpts] of ctxVariants) {
        const c = await browser.newContext({ viewport: VIEWPORT, ...ctxOpts });
        await c.addInitScript(resetScrollbarGutter);
        if (mode === 'forced-fallback' && kind === 'reduced-motion') await c.addInitScript(forceNoTimeline);
        await c.tracing.start({ screenshots: true, snapshots: true });
        const p = await c.newPage();
        await p.goto(distUrl, { waitUntil: 'load' });
        await p.waitForTimeout(200);
        const hidden = await hiddenContent(p);
        push(kind + '-visibility', hidden.map((h) => '"' + h + '" not visible'), 'all content visible');
        await c.tracing.stop({ path: path.join(opts.out, mode + '-' + kind + '-trace.zip') });
        await c.close();
      }
      report.runs[mode] = { checks };
      for (const c of checks) if (c.status === 'fail') report.failures.push(mode + ':' + c.name);
    }
  } finally {
    if (own) await browser.close();
    variantServer.server.close();
    distServer.server.close();
  }

  if (report.failures.length) {
    report.status = 'fail';
    log('variant: ' + opts.variant);
  }
  for (const u of report.untested) log('[UNTESTED] ' + u.section + '/' + u.scenario);
  log('parity: ' + report.status.toUpperCase() + ' — report: ' + path.join(opts.out, 'parity-report.json'));
  writeFileSync(path.join(opts.out, 'parity-report.json'), JSON.stringify(report, null, 2));
  return { code: report.failures.length ? 1 : 0, report };
}

export async function selfTest(fixturesDir: string): Promise<number> {
  // Scratch root must live under os.tmpdir(): the checkout-guard treats a
  // repo .temp/ write as checkout drift and it races parallel selftest cases.
  const { mkdtempSync } = await import('node:fs');
  const os = await import('node:os');
  const outRoot = mkdtempSync(path.join(os.tmpdir(), 'variant-parity-selftest-'));
  // Scratch goes on every exit path: return, process.exit and a throw.
  process.on('exit', () => rmSync(outRoot, { recursive: true, force: true }));
  if (!path.relative(REPO_ROOT, outRoot).startsWith('..')) {
    console.error('self-test scratch ' + outRoot + ' is inside the checkout ' + REPO_ROOT);
    return 1;
  }
  const names = readdirSync(fixturesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort();
  if (!names.length) { console.error('no fixtures under ' + fixturesDir); return 1; }
  const browser: Browser = await launchParityBrowser();
  let failures = 0;
  try {
    for (const name of names) {
      const dir = path.join(fixturesDir, name);
      const expectFile = path.join(dir, 'expect.json');
      const exp = (existsSync(expectFile) ? JSON.parse(readFileSync(expectFile, 'utf8')) : { expect: 'pass' }) as { expect: string; field?: string; message?: string[] };
      // noop fixtures (no variant code carried) are CLI-spawn cases covered
      // in the matrix below, never runParity cases.
      if (exp.expect === 'noop') continue;
      const { code, report } = await runParity({
        variant: path.join(dir, 'variant.html'), dist: path.join(dir, 'dist'),
        code: path.join(dir, '_variant-code', 'manifest.json'), record: path.join(dir, '_motion-record.json'),
        out: path.join(outRoot, name),
      }, {
        browser,
        // The injected browser is authoritative: a runParity that falls back
        // to deps.launch must throw, not silently relaunch.
        launch: () => Promise.reject(new Error('launch must not be called: browser is injected')),
      });
      if (exp.expect === 'pass') {
        if (code === 0) console.log('[PASS] fixture ' + name);
        else { console.error('[FAIL] fixture ' + name + ': expected pass, failures: ' + report.failures.join(', ')); failures += 1; }
      } else if (code === 0) {
        console.error('[FAIL] fixture ' + name + ': expected failure, got pass'); failures += 1;
      } else if (exp.field && !report.failures.every((f) => f.includes(exp.field as string))) {
        console.error('[FAIL] fixture ' + name + ': expected failure on "' + exp.field + '", got: ' + report.failures.join(', ')); failures += 1;
      } else console.log('[PASS] fixture ' + name + ' (expected failure' + (exp.field ? ' on ' + exp.field : '') + ')');
      if (Array.isArray(exp.message)) {
        const fixtureLog = existsSync(path.join(outRoot, name, 'parity.log')) ? readFileSync(path.join(outRoot, name, 'parity.log'), 'utf8') : '';
        for (const needle of exp.message) {
          if (!fixtureLog.includes(needle)) {
            console.error('[FAIL] fixture ' + name + ': parity.log is missing "' + needle + '"');
            failures += 1;
          }
        }
      }
    }
    // clock-step: the scenario deadline must ride a monotonic clock, not the
    // adjustable system realtime clock (systemd-timesyncd steps). Every
    // Date.now() jumps +60 s, so a realtime-based deadline expires on its
    // first post-start read while a monotonic one is unaffected.
    {
      const realNow = Date.now;
      let stepped = realNow();
      Date.now = (): number => { stepped += 60_000; return stepped; };
      try {
        const dir = path.join(fixturesDir, 'late-reveal');
        const { code, report } = await runParity({
          variant: path.join(dir, 'variant.html'), dist: path.join(dir, 'dist'),
          code: path.join(dir, '_variant-code', 'manifest.json'), record: path.join(dir, '_motion-record.json'),
          out: path.join(outRoot, 'clock-step'),
        }, {
          browser,
          launch: () => Promise.reject(new Error('launch must not be called: browser is injected')),
        });
        if (code === 0 && report.failures.length === 0) console.log('[PASS] fixture late-reveal under stepped realtime clock');
        else { console.error('[FAIL] clock-step: deadline not monotonic, failures: ' + report.failures.join(', ')); failures += 1; }
      } finally {
        Date.now = realNow;
      }
    }
  } finally {
    await browser.close();
  }
  if (launchStats.attempts !== 1) {
    console.error('[FAIL] launch budget: ' + launchStats.attempts + ' browser launch attempts, expected 1 shared'); failures += 1;
  }

  // Import safety: importing the module runs no browser launch; the imported
  // counter must read 0 after import. Exits 9 when the counter is missing.
  {
    const res = spawnSync(process.execPath, [
      '-e',
      'const mod = await import(' + JSON.stringify(import.meta.url) + ');' +
      'if (!mod.launchStats || mod.launchStats.attempts !== 0) process.exit(9);',
    ], { encoding: 'utf8', timeout: 60_000 });
    if (res.status === 0) console.log('[PASS] import launches no browser');
    else { console.error('[FAIL] import launches no browser (exit ' + res.status + ') ' + (res.stderr || '').trim().slice(-500)); failures += 1; }
  }

  // CLI matrix: the final CLI takes --library, no-ops a library with no
  // _variant-code/, names the report folder on failure, and refuses the
  // removed --code/--record flags by name. Each spawn counts into failures.
  {
    const cli = (library: string, extra: string[] = [], fixture = 'empty-record'): { status: number; out: string; outDir: string } => {
      const dir = path.join(fixturesDir, fixture);
      const outDir = mkdtempSync(path.join(os.tmpdir(), 'variant-parity-cli-'));
      const res = spawnSync(process.execPath, [
        fileURLToPath(import.meta.url),
        '--variant', path.join(dir, 'variant.html'),
        '--library', library,
        '--dist', path.join(dir, 'dist'),
        '--out', outDir,
        ...extra,
      ], { encoding: 'utf8', timeout: 180_000 });
      const out = (res.stdout || '') + (res.stderr || '');
      return { status: res.status ?? -1, out, outDir };
    };
    const matrixCheck = (label: string, ok: boolean, evidence: string): void => {
      if (ok) console.log('[PASS] ' + label);
      else { console.error('[FAIL] ' + label + ': ' + evidence); failures += 1; }
    };
    // (a) folder-form library on a passing fixture exits 0.
    {
      const r = cli(path.join(fixturesDir, 'empty-record'));
      matrixCheck('cli pass case exits 0', r.status === 0, 'exit ' + r.status + ' ' + r.out.trim().slice(-300));
      rmSync(r.outDir, { recursive: true, force: true });
    }
    // (b) file-form library on a fixture carrying no _variant-code/ no-ops:
    // exit 0, the no-op line, and nothing written under --out. The library
    // path need not exist — resolution only needs its dirname.
    {
      const r = cli(path.join(fixturesDir, 'no-variant-code', 'placeholder.txt'), [], 'no-variant-code');
      const nothingWritten = !existsSync(r.outDir) || readdirSync(r.outDir).length === 0;
      matrixCheck('cli no-op case', r.status === 0 && r.out.includes('no _variant-code/') && nothingWritten,
        'exit ' + r.status + ' noopLine=' + r.out.includes('no _variant-code/') + ' nothingWritten=' + nothingWritten + ' ' + r.out.trim().slice(-300));
      rmSync(r.outDir, { recursive: true, force: true });
    }
    // (c) failure visibility: a real parity failure through the CLI exits 1
    // naming the variant, the differing values and the --out report path.
    {
      const r = cli(path.join(fixturesDir, 'fail-layout-box'), [], 'fail-layout-box');
      const namesVariant = r.out.includes('fail-layout-box/variant.html');
      const namesValues = r.out.includes('variant=') && r.out.includes('dist=');
      const namesOut = r.out.includes(r.outDir);
      matrixCheck('cli fail case prints variant, values and report path', r.status === 1 && namesVariant && namesValues && namesOut,
        'exit ' + r.status + ' namesVariant=' + namesVariant + ' namesValues=' + namesValues + ' namesOut=' + namesOut);
      rmSync(r.outDir, { recursive: true, force: true });
    }
    // (d) and (e): the removed flags are refused by name, even with a garbage
    // value, before any existence scan can complain about it.
    for (const flag of ['--code', '--record']) {
      const r = cli(path.join(fixturesDir, 'empty-record'), [flag, 'x']);
      matrixCheck('cli refuses removed ' + flag + ' flag', r.status !== 0 && r.out.includes(flag),
        'exit ' + r.status + ' namesFlag=' + r.out.includes(flag) + ' ' + r.out.trim().slice(-300));
      rmSync(r.outDir, { recursive: true, force: true });
    }
  }

  console.log('self-test artifacts (removed at exit): ' + outRoot);
  return failures ? 1 : 0;
}

function usage(): never {
  console.error('usage: verify-variant-parity.ts --variant <html> --library <component library folder or file> --dist <dir> --out <dir>');
  console.error('       verify-variant-parity.ts --self-test [--fixtures <dir>]');
  process.exit(2);
}

async function main(): Promise<void> {
  const argv = process.argv.slice(2);
  const checkMimeIndex = argv.indexOf('--check-mime');
  if (checkMimeIndex !== -1) {
    for (const ext of argv.slice(checkMimeIndex + 1)) {
      console.log(`${ext}=${MIME[ext.toLowerCase()] || 'application/octet-stream'}`);
    }
    return;
  }
  const opts: Record<string, string> = {};
  let self = false;
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--self-test') self = true;
    else if (argv[i] === '--help' || argv[i] === '-h') usage();
    else if (argv[i].startsWith('--')) { opts[argv[i].slice(2)] = argv[i + 1] ?? ''; i += 1; }
    else usage();
  }
  if (self) {
    const fixtures = opts.fixtures || path.join(import.meta.dir, '..', 'test', 'variant-parity-fixtures');
    process.exit(await selfTest(fixtures));
  }
  // Removed flags refuse before the required-flag and existence scans, so a
  // garbage value never masquerades as a missing file: the operator learns
  // the flag is gone, not that x is missing.
  for (const k of ['code', 'record']) {
    if (opts[k] !== undefined) {
      console.error('--' + k + ' is removed: pass --library <component library folder or file>');
      process.exit(2);
    }
  }
  for (const k of ['variant', 'library', 'dist', 'out']) if (!opts[k]) usage();
  // A library argument may be the component library folder or any file inside
  // it; a file resolves to its dirname. A nonexistent path is judged by its
  // extension (the no-op probe only needs the dirname).
  const root = existsSync(opts.library)
    ? (statSync(opts.library).isFile() ? path.dirname(opts.library) : opts.library)
    : (path.extname(opts.library) ? path.dirname(opts.library) : opts.library);
  const code = path.join(root, '_variant-code', 'manifest.json');
  if (!existsSync(code)) {
    console.log('parity: NO-OP — ' + root + ' carries no _variant-code/');
    process.exit(0);
  }
  const record = path.join(root, '_motion-record.json');
  if (!existsSync(record)) { console.error('--motion-record not found: ' + record); process.exit(2); }
  if (!existsSync(opts.variant)) { console.error('--variant not found: ' + opts.variant); process.exit(2); }
  if (!existsSync(opts.dist)) { console.error('--dist not found: ' + opts.dist); process.exit(2); }
  const { code: result } = await runParity({ variant: opts.variant, dist: opts.dist, code, record, out: opts.out });
  process.exit(result);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
