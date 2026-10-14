import { expect, test, afterEach } from 'bun:test';
import { spawn, type Subprocess } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

// browser-dies-with-run plan (D1-D8): every browser a test run launches is
// env-tagged with its owner and watched by a detached reaper; killing the
// owner (SIGKILL/SIGTERM/plain exit) kills the browser tree and removes the
// runtime dir, while a browser of an unrelated concurrent run survives.

const LIB_DIR: string = dirname(fileURLToPath(import.meta.url));
const HELPER: string = join(LIB_DIR, 'index.mjs');
const HELPER_URL: string = pathToFileURL(HELPER).href;
const PAGE_MEASURE_URL: string = pathToFileURL(join(LIB_DIR, '..', 'page-measure.mjs')).href;
const RUN_CHANGED_URL: string = pathToFileURL(join(LIB_DIR, '..', '..', '..', '..', 'workflow', 'scripts', 'run-test-changed.ts')).href;
const REPO_ROOT: string = join(LIB_DIR, '..', '..', '..', '..', '..');
// /tmp lanes must import the repo's own @playwright/test copy — a bare
// specifier resolves a different (global) playwright with no matching browser.
const PW_URL: string = pathToFileURL(createRequire(join(REPO_ROOT, 'package.json')).resolve('@playwright/test')).href;

const spawned: Subprocess[] = [];
const tmpDirs: string[] = [];
// Browser pids/dirs the case observed, cleaned even while assertions above are
// still red so a failing proof never leaks a browser itself.
const cleanup: { pid: number; dir: string }[] = [];

function mkTmp(prefix: string): string {
  const dir: string = mkdtempSync(join(tmpdir(), prefix));
  tmpDirs.push(dir);
  return dir;
}

afterEach((): void => {
  for (const child of spawned.splice(0)) {
    try { child.kill('SIGKILL'); } catch { /* already gone */ }
  }
  for (const { pid, dir } of cleanup.splice(0)) {
    try { process.kill(pid, 'SIGKILL'); } catch { /* gone */ }
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
  for (const dir of tmpDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

// Pids whose env contains `${name}=${value}`. Tagged browser descendants
// inherit the tag, so this returns the whole browser tree.
async function envMatch(name: string, value: string): Promise<number[]> {
  const needle: string = name + '=' + value;
  const hits: number[] = [];
  for (const entry of await readdir('/proc')) {
    const pid: number = Number(entry);
    if (!Number.isInteger(pid) || pid === process.pid) continue;
    try {
      const env: Buffer = await readFile(`/proc/${entry}/environ`);
      if (env.includes(needle)) hits.push(pid);
    } catch { /* exited or unreadable */ }
  }
  return hits;
}

// Owner/run/dir tags carried on one browser process's own environ.
async function browserTags(pid: number): Promise<{ owner: string; run: string | null; dir: string | null }> {
  const env: Buffer = await readFile(`/proc/${pid}/environ`);
  const pick = (name: string): string | null => {
    const idx: number = env.indexOf(name + '=');
    if (idx < 0) return null;
    const start: number = idx + name.length + 1;
    return env.subarray(start, env.indexOf(0, start)).toString();
  };
  const owner: string | null = pick('TAMDOMA_BROWSER_OWNER');
  expect(owner, `browser pid ${pid} carries TAMDOMA_BROWSER_OWNER`).toBeTruthy();
  return { owner: owner!, run: pick('TAMDOMA_BROWSER_RUN'), dir: pick('TAMDOMA_BROWSER_DIR') };
}

async function waitForFile(path: string, timeoutMs = 30000, child?: Subprocess): Promise<string> {
  const deadline: number = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (existsSync(path)) return readFileSync(path, 'utf8');
    if (child && child.exitCode !== null) {
      throw new Error(`lane exited ${child.exitCode} before writing ${path}: ${(childErr.get(child) ?? '').trim().slice(-500)}`);
    }
    await Bun.sleep(100);
  }
  throw new Error('timed out waiting for ' + path);
}

async function waitForGone(name: string, value: string, timeoutMs = 10000): Promise<void> {
  const deadline: number = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await envMatch(name, value)).length === 0) return;
    await Bun.sleep(150);
  }
  throw new Error(`processes still carry ${name}=${value} after ${timeoutMs}ms`);
}

function pidAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch { return false; }
}

const childErr: Map<Subprocess, string> = new Map();

// A browser launch can lose a timeout race on a heavily contended host; the
// lane respawn here is test resilience, not product behavior (flaky-test-fixes
// owns page-measure launch retry).
async function spawnUntilReady(source: string, stateDir: string, env: Record<string, string> = {}): Promise<{ child: Subprocess; state: any }> {
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const child: Subprocess = spawnScript(source, stateDir, env);
    try {
      const state = JSON.parse(await waitForFile(join(stateDir, 'ready.json'), 60000, child));
      return { child, state };
    } catch (e) {
      lastError = e;
      rmSync(join(stateDir, 'ready.json'), { force: true });
      try { child.kill('SIGKILL'); } catch { /* gone */ }
    }
  }
  throw lastError;
}

function spawnScript(source: string, stateDir: string, env: Record<string, string> = {}): Subprocess {
  const script: string = join(stateDir, 'lane.mjs');
  writeFileSync(script, source);
  const child: Subprocess = spawn(process.execPath, [script], {
    env: { ...process.env, ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stderr.on('data', (d) => { childErr.set(child, (childErr.get(child) ?? '') + d.toString()); });
  spawned.push(child);
  return child;
}

const pageMeasureLane = (dir: string): string => `
import { writeFileSync } from 'node:fs';
const pm = await import(${JSON.stringify(PAGE_MEASURE_URL)});
const b = await pm.launchIsolatedBrowser();
writeFileSync(${JSON.stringify(join(dir, 'ready.json'))}, JSON.stringify({
  selfPid: process.pid,
  browserPid: b.child.pid,
  runtimeDir: b.runtimeDir,
}));
setInterval(() => {}, 60000);
`;

const playwrightLaunchLane = (dir: string): string => `
import { writeFileSync } from 'node:fs';
const { launchTestBrowser } = await import(${JSON.stringify(HELPER_URL)});
const { chromium } = await import(${JSON.stringify(PW_URL)});
await launchTestBrowser(chromium, { channel: 'chromium', headless: true });
writeFileSync(${JSON.stringify(join(dir, 'ready.json'))}, JSON.stringify({
  selfPid: process.pid,
  owner: process.env.TAMDOMA_BROWSER_OWNER,
}));
setInterval(() => {}, 60000);
`;

test('SIGKILL of the direct browser owner kills its page-measure browser and a concurrent run survives', async () => {
  const dirA: string = mkTmp('owner-a-');
  const dirB: string = mkTmp('owner-b-');
  const { child: a, state: stateA } = await spawnUntilReady(pageMeasureLane(dirA), dirA);
  const { child: b, state: stateB } = await spawnUntilReady(pageMeasureLane(dirB), dirB);
  cleanup.push({ pid: stateA.browserPid, dir: stateA.runtimeDir }, { pid: stateB.browserPid, dir: stateB.runtimeDir });

  const tagsA = await browserTags(stateA.browserPid);
  const tagsB = await browserTags(stateB.browserPid);
  expect(tagsA.owner).not.toBe(tagsB.owner);
  a.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_OWNER', tagsA.owner);
  expect(await envMatch('TAMDOMA_BROWSER_OWNER', tagsB.owner)).not.toEqual([]);
  expect(existsSync(stateA.runtimeDir)).toBe(false);
  b.kill('SIGKILL');
}, 120000);

test('SIGKILL of the run owner kills the lane browser while the lane child stays alive', async () => {
  const runnerDir: string = mkTmp('run-owner-');
  const laneDir: string = join(runnerDir, 'lane');
  mkdirSync(laneDir);
  writeFileSync(join(laneDir, 'lane.mjs'), pageMeasureLane(laneDir));
  // The runner calls ensureRunOwner() beside the same run-test-changed import
  // the real check runner uses, then spawns the lane so the lane inherits
  // TAMDOMA_RUN_ID exactly like a leaf lane under test:changed.
  const runnerScript: string = join(runnerDir, 'runner.mjs');
  writeFileSync(runnerScript, `
import { spawn } from 'node:child_process';
const { ensureRunOwner } = await import(${JSON.stringify(HELPER_URL)});
await import(${JSON.stringify(RUN_CHANGED_URL)});
ensureRunOwner();
spawn(process.execPath, [${JSON.stringify(join(laneDir, 'lane.mjs'))}], {
  env: process.env, stdio: 'inherit',
});
setInterval(() => {}, 60000);
`);
  const runner: Subprocess = spawn(process.execPath, [runnerScript], { env: { ...process.env }, stdio: ['ignore', 'pipe', 'pipe'] });
  spawned.push(runner);

  const laneErr: Subprocess = spawned[spawned.length - 1];
  void laneErr;
  const state = JSON.parse(await waitForFile(join(laneDir, 'ready.json'), 90000));
  cleanup.push({ pid: state.browserPid, dir: state.runtimeDir }, { pid: state.selfPid, dir: '' });
  const tags = await browserTags(state.browserPid);
  expect(tags.run, 'lane browser carries the run tag the runner propagated').toBeTruthy();
  runner.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_RUN', tags.run!);
  // The lane child is still alive after its browsers are reaped.
  expect(pidAlive(state.selfPid)).toBe(true);
}, 120000);

const playwrightCloseLane = (dir: string): string => `
import { writeFileSync } from 'node:fs';
const { launchTestBrowser } = await import(${JSON.stringify(HELPER_URL)});
const { chromium } = await import(${JSON.stringify(PW_URL)});
const b = await launchTestBrowser(chromium, { channel: 'chromium', headless: true });
writeFileSync(${JSON.stringify(join(dir, 'ready.json'))}, JSON.stringify({
  selfPid: process.pid,
  owner: process.env.TAMDOMA_BROWSER_OWNER,
}));
await b.close();
process.exit(0);
`;

test('a playwright lane that closes normally leaves no browser process and no runtime dir', async () => {
  const dir: string = mkTmp('pw-close-');
  const child: Subprocess = spawnScript(playwrightCloseLane(dir), dir);
  const state = JSON.parse(await waitForFile(join(dir, 'ready.json'), 60000, child));
  const deadline: number = Date.now() + 90000;
  let udd: string | null = null;
  while (child.exitCode === null && Date.now() < deadline) await Bun.sleep(100);
  expect(child.exitCode, childErr.get(child)).toBe(0);
  for (const pid of await envMatch('TAMDOMA_BROWSER_OWNER', state.owner)) {
    try {
      udd = readFileSync(`/proc/${pid}/cmdline`, 'utf8')
        .split('\0').find((a) => a.startsWith('--user-data-dir='))?.slice('--user-data-dir='.length) ?? udd;
    } catch { /* gone */ }
  }
  await waitForGone('TAMDOMA_BROWSER_OWNER', state.owner);
  if (udd !== null) expect(existsSync(udd)).toBe(false);
}, 120000);

test('SIGKILL owner kills a launchTestBrowser browser; playwright-test lane browsers die with their runner', async () => {
  // Direct chromium.launch lane through the wrapper.
  const dirP: string = mkTmp('pw-launch-');
  const p: Subprocess = spawnScript(playwrightLaunchLane(dirP), dirP);
  const stateP = JSON.parse(await waitForFile(join(dirP, 'ready.json'), 60000, p));
  expect(stateP.owner).toBeTruthy();
  const pidsP: number[] = await envMatch('TAMDOMA_BROWSER_OWNER', stateP.owner);
  expect(pidsP.length).toBeGreaterThan(0);
  let uddP: string | null = null;
  for (const pid of pidsP) {
    try {
      const arg: string | undefined = readFileSync(`/proc/${pid}/cmdline`, 'utf8')
        .split('\0').find((a) => a.startsWith('--user-data-dir='));
      if (arg !== undefined) uddP = arg.slice('--user-data-dir='.length);
    } catch { /* gone */ }
  }
  expect(uddP, 'a tagged browser carries --user-data-dir').toBeTruthy();
  cleanup.push({ pid: pidsP[0], dir: uddP! });
  p.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_OWNER', stateP.owner);
  expect(uddP!.startsWith(tmpdir())).toBe(true);
  const dirGoneDeadline: number = Date.now() + 10000;
  while (existsSync(uddP!) && Date.now() < dirGoneDeadline) await Bun.sleep(150);
  expect(existsSync(uddP!)).toBe(false);

  // playwright-test lane: a real `playwright test` process whose config tags
  // launchOptions.env; the spec holds the browser open while we kill the runner.
  const laneDir: string = mkTmp('pw-test-');
  // The lane dir is CommonJS, so the config uses the same direct-reaper
  // preamble as the repo's CJS playwright configs (TLA/import.meta cannot
  // load under Playwright's require hook).
  writeFileSync(join(laneDir, 'playwright.config.ts'), [
    "import { defineConfig } from '@playwright/test';",
    "import { spawn } from 'node:child_process';",
    "import { randomUUID } from 'node:crypto';",
    "import { readFileSync } from 'node:fs';",
    "const ownerKey = process.pid + '.' + randomUUID();",
    "const stat = readFileSync('/proc/' + process.pid + '/stat', 'utf8');",
    "const starttime = stat.slice(stat.lastIndexOf(')') + 2).split(' ')[19];",
    "spawn(process.execPath, [process.env.TAMDOMA_BROWSER_REAPER, String(process.pid), starttime, 'TAMDOMA_BROWSER_OWNER', ownerKey], { detached: true, stdio: 'ignore' }).unref();",
    "process.env.TAMDOMA_BROWSER_OWNER = ownerKey;",
    "if (process.env.TAMDOMA_RUN_ID) process.env.TAMDOMA_BROWSER_RUN = process.env.TAMDOMA_RUN_ID;",
    'export default defineConfig({',
    "  testDir: '.',",
    "  testMatch: 'hold.spec.ts',",
    '  workers: 1,',
    // playwright launches the browser with this env object as its whole
    // environ, so the spread of process.env is required, not additive.
    '  use: { launchOptions: { env: { ...process.env } } },',
    "  projects: [{ name: 'chromium' }],",
    '  timeout: 60000,',
    '});',
    '',
  ].join('\n'));
  writeFileSync(join(laneDir, 'hold.spec.ts'), `
import { test } from '@playwright/test';
test('hold the browser', async ({ page }) => {
  await page.goto('about:blank');
  await new Promise((r) => setTimeout(r, 30000));
});
`);
  // Same resolution contract as the fixture lanes: the copied test dir
  // resolves @playwright/test through its own node_modules (bun install
  // there in production; a symlink is enough for this lane), and the runner
  // is the repo's own playwright CLI (a bare `bunx` resolves a global copy
  // that never loads this config).
  mkdirSync(join(laneDir, 'node_modules', '@playwright'), { recursive: true });
  symlinkSync(join(REPO_ROOT, 'node_modules', '@playwright', 'test'), join(laneDir, 'node_modules', '@playwright', 'test'));
  const runner: Subprocess = spawn('node', [join(REPO_ROOT, 'node_modules', 'playwright', 'cli.js'), 'test', '--config', join(laneDir, 'playwright.config.ts'), '--project=chromium'], {
    cwd: laneDir,
    env: { ...process.env, TAMDOMA_BROWSER_HELPER: HELPER, TAMDOMA_BROWSER_REAPER: join(REPO_ROOT, '.claude/skills/_shared/libraries/browser-owner/reaper.mjs') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  spawned.push(runner);

  // The owner key is <runner pid>.<uuid>; wait for a tagged browser to exist,
  // falling back to any tagged process so a bunx shim pid cannot hide it.
  let owner: string | null = null;
  const deadline: number = Date.now() + 90000;
  while (Date.now() < deadline && owner === null) {
    for (const entry of await readdir('/proc')) {
      const pid: number = Number(entry);
      if (!Number.isInteger(pid)) continue;
      try {
        const env: Buffer = await readFile(`/proc/${entry}/environ`);
        const idx: number = env.indexOf('TAMDOMA_BROWSER_OWNER=');
        if (idx < 0) continue;
        const start: number = idx + 'TAMDOMA_BROWSER_OWNER='.length;
        const key: string = env.subarray(start, env.indexOf(0, start)).toString();
        if (key.startsWith(String(runner.pid) + '.') || owner === null) {
          owner = key;
          cleanup.push({ pid, dir: '' });
        }
      } catch { /* gone */ }
      if (owner !== null && owner.startsWith(String(runner.pid) + '.')) break;
    }
    if (owner === null) await Bun.sleep(150);
  }
  expect(owner, 'a tagged browser exists under the playwright runner').toBeTruthy();
  runner.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_OWNER', owner!);
}, 240000);

test('SIGTERM and a normal exit that skipped closeBrowser leave no browser and no runtime dir', async () => {
  for (const [label, signal] of [['sigterm', 'SIGTERM'], ['exit', null]] as const) {
    const dir: string = mkTmp(`${label}-`);
    const source: string = signal === null
      ? pageMeasureLane(dir).replace('setInterval(() => {}, 60000);', 'process.exit(0); // never calls closeBrowser')
      : pageMeasureLane(dir);
    const { child, state } = await spawnUntilReady(source, dir);
    cleanup.push({ pid: state.browserPid, dir: state.runtimeDir });
    const tags = await browserTags(state.browserPid);
    if (signal !== null) child.kill(signal);
    await waitForGone('TAMDOMA_BROWSER_OWNER', tags.owner);
    expect(existsSync(state.runtimeDir)).toBe(false);
  }
}, 240000);

test('adoption: every .claude chromium.launch is wrapped, every playwright config tags launchOptions, the leaf is wired', { timeout: 120000 }, () => {
  const offenders: string[] = [];
  const stack: string[] = [join(REPO_ROOT, '.claude')];
  while (stack.length > 0) {
    const dir: string = stack.pop()!;
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full: string = join(dir, entry.name);
      if (entry.isDirectory()) { stack.push(full); continue; }
      if (!/\.(ts|mts|js|mjs|cjs)$/.test(entry.name)) continue;
      if (full.includes('/fixtures/') || full.includes('/kit/pattern-') || full.includes('/browser-owner/')) continue;
      const src: string = readFileSync(full, 'utf8');
      if (/chromium\.launch\(/.test(src) && !src.includes('launchTestBrowser')) offenders.push(full);
    }
  }
  expect(offenders).toEqual([]);

  const configDirs: string[] = [
    '.claude/skills/_shared/subroutines/validation/fixtures/formspark',
    '.claude/skills/dev-build-astro/test/action-activation',
    '.claude/skills/dev-build-astro/test/declared-surfaces',
    '.claude/skills/dev-build-astro/test/emdash-kit',
    '.claude/skills/dev-build-astro/test/hero-small-h1',
    '.claude/skills/dev-build-astro/test/lead-trigger',
    '.claude/skills/dev-build-astro/test/mpa-navigation',
    '.claude/skills/dev-build-emdash/test',
    '.claude/skills/test-audit-design-impeccable/test/motion-probe',
    '.claude/workflow/scripts/e2e',
  ];
  const badConfigs: string[] = configDirs
    .map((d) => join(REPO_ROOT, d, 'playwright.config.ts'))
    .filter((p) => !existsSync(p) || !readFileSync(p, 'utf8').includes('launchOptionsEnv'));
  expect(badConfigs).toEqual([]);

  const runChanged: string = readFileSync(join(REPO_ROOT, '.claude/workflow/scripts/run-test-changed.ts'), 'utf8');
  expect(runChanged).toContain('ensureRunOwner');

  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  expect(pkg.scripts['test:browser-owner']).toContain('browser-owner.test.ts');
  expect(pkg.scripts['framework:verify:cheap']).toContain('test:browser-owner');
  const ownership = JSON.parse(readFileSync(join(REPO_ROOT, '.claude/workflow/scripts/test-changed-ownership.json'), 'utf8')) as Record<string, unknown>;
  expect(ownership['test:browser-owner']).toBeTruthy();
});
