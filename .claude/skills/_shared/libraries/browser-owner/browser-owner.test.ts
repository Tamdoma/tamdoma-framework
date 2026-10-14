import { expect, test, afterEach } from 'bun:test';
import { spawn, spawnSync, type Subprocess } from 'node:child_process';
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

// Browser pids by their stable identity: the --user-data-dir argument, which
// every chromium descendant keeps verbatim after environ is wiped.
// Chromium rewrites its cmdline space-separated, so --user-data-dir is
// matched as a token, not a NUL-separated argv entry.
const cmdTokens = (raw: string): string[] => raw.split(/[\0 ]+/).filter(Boolean);

async function browserPidsByDir(udd: string): Promise<number[]> {
  const needle: string = '--user-data-dir=' + udd;
  const hits: number[] = [];
  for (const entry of await readdir('/proc')) {
    const pid: number = Number(entry);
    if (!Number.isInteger(pid) || pid === process.pid) continue;
    try {
      const cmd: string = await readFile(`/proc/${entry}/cmdline`, 'utf8');
      if (cmdTokens(cmd).includes(needle)) hits.push(pid);
    } catch { /* gone */ }
  }
  return hits;
}

async function browserUdd(pid: number): Promise<string | null> {
  try {
    const arg: string | undefined = cmdTokens(readFileSync(`/proc/${pid}/cmdline`, 'utf8'))
      .find((a) => a.startsWith('--user-data-dir='));
    return arg === undefined ? null : arg.slice('--user-data-dir='.length);
  } catch {
    return null;
  }
}

async function waitForBrowserDead(udd: string, timeoutMs = 10000): Promise<void> {
  const deadline: number = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if ((await browserPidsByDir(udd)).length === 0) return;
    await Bun.sleep(150);
  }
  throw new Error(`browser tree under ${udd} still alive after ${timeoutMs}ms`);
}

// The reaper removes recorded dirs only after the kill sweeps, inside its
// own retry window; on a contended host its /proc scans alone can outlast
// its 8 s deadline, so dir absence is a poll with real headroom.
async function waitForDirGone(dir: string, timeoutMs = 120000): Promise<void> {
  const deadline: number = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (!existsSync(dir)) return;
    await Bun.sleep(250);
  }
  const liveReapers: string[] = [];
  for (const entry of await readdir('/proc')) {
    try {
      const cmd: string = await readFile(`/proc/${entry}/cmdline`, 'utf8');
      if (cmd.includes('reaper.mjs')) liveReapers.push(entry);
    } catch { /* gone */ }
  }
  throw new Error(`runtime dir ${dir} still present after ${timeoutMs}ms; live reapers: ${liveReapers.length}`);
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

// process.env minus the ownership vars the runner under test must mint
// itself; copying them would hand it a live parent's run id.
function withoutOwnerEnv(env: NodeJS.ProcessEnv): NodeJS.ProcessEnv {
  const { TAMDOMA_RUN_ID: _r, TAMDOMA_BROWSER_OWNER: _o, TAMDOMA_BROWSER_RUN: _t, TAMDOMA_BROWSER_DIR: _d, ...rest } = env;
  return rest;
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
    env: { ...withoutOwnerEnv(process.env), ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stderr.on('data', (d) => { childErr.set(child, (childErr.get(child) ?? '') + d.toString()); });
  spawned.push(child);
  return child;
}

const pageMeasureLane = (dir: string): string => `
import { readFileSync, writeFileSync } from 'node:fs';
const pm = await import(${JSON.stringify(PAGE_MEASURE_URL)});
const b = await pm.launchIsolatedBrowser();
// The browser wipes its own environ ~300 ms after start; snapshot the tags
// from inside this lane, at launch, before the window closes.
const pick = (name) => {
  const env = readFileSync('/proc/' + b.child.pid + '/environ');
  const idx = env.indexOf(name + '=');
  return idx < 0 ? null : env.subarray(idx + name.length + 1, env.indexOf(0, idx + name.length + 1)).toString();
};
writeFileSync(${JSON.stringify(join(dir, 'ready.json'))}, JSON.stringify({
  selfPid: process.pid,
  browserPid: b.child.pid,
  runtimeDir: b.runtimeDir,
  tags: {
    owner: pick('TAMDOMA_BROWSER_OWNER'),
    run: pick('TAMDOMA_BROWSER_RUN'),
    dir: pick('TAMDOMA_BROWSER_DIR'),
  },
}));
setInterval(() => {}, 60000);
`;

const playwrightLaunchLane = (dir: string): string => `
import { readFileSync, writeFileSync } from 'node:fs';
const { launchTestBrowser } = await import(${JSON.stringify(HELPER_URL)});
const { chromium } = await import(${JSON.stringify(PW_URL)});
const browser = await launchTestBrowser(chromium, { channel: 'chromium', headless: true });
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

  // The lane snapshots the browser's env tags at launch, inside the ~300 ms
  // window before chromium wipes its own environ. Waiting past that window
  // matters: only then does the kill have to come from the reaper's recorded
  // --user-data-dir instead of a lucky post-death tag read.
  expect(stateA.tags.owner, 'browser A carries its owner tag').toBeTruthy();
  expect(stateB.tags.owner, 'browser B carries its owner tag').toBeTruthy();
  const tagsA = stateA.tags;
  const tagsB = stateB.tags;
  expect(tagsA.owner).not.toBe(tagsB.owner);
  const uddA: string | null = await browserUdd(stateA.browserPid);
  expect(uddA, 'browser A carries --user-data-dir').toBeTruthy();
  await Bun.sleep(1500);
  a.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_OWNER', tagsA.owner);
  await waitForBrowserDead(uddA!);
  expect(await envMatch('TAMDOMA_BROWSER_OWNER', tagsB.owner)).not.toEqual([]);
  await waitForDirGone(stateA.runtimeDir);
  b.kill('SIGKILL');
}, 120000);

test('SIGKILL of the run owner kills the lane browser while the lane child stays alive', async () => {
  // The real check-runner CLI, not a simulation: run-test-changed.ts is
  // spawned as its own process against a fixture repo whose single leaf
  // script launches a page-measure browser lane, so TAMDOMA_RUN_ID
  // propagates runner -> bun run -> lane -> browser through runCli itself.
  const runnerDir: string = mkTmp('run-owner-');
  const laneDir: string = join(runnerDir, 'lane');
  mkdirSync(laneDir);
  writeFileSync(join(laneDir, 'lane.mjs'), pageMeasureLane(laneDir));
  // `test:lane` must be reachable from framework:verify to count as a leaf;
  // its ownership entry is 'always' so it is selected with no changed files.
  writeFileSync(join(runnerDir, 'package.json'), JSON.stringify({ scripts: {
    'framework:verify': 'bun run framework:verify:core',
    'framework:verify:core': 'bun run test:lane',
    'test:lane': `bun ${join(laneDir, 'lane.mjs')}`,
  } }));
  writeFileSync(join(runnerDir, 'paths.json'), JSON.stringify({ skip: [], map: {} }));
  writeFileSync(join(runnerDir, 'ownership.json'), JSON.stringify({ 'test:lane': 'always' }));
  spawnSync('git', ['init', '-q'], { cwd: runnerDir });
  spawnSync('git', ['-C', runnerDir, 'add', '-A']);
  spawnSync('git', ['-C', runnerDir, '-c', 'user.email=lane@example.test', '-c', 'user.name=lane', 'commit', '-qm', 'init']);
  // git diff HEAD must see one accounted change or selection short-circuits
  // to nothing; the paths file inside the repo is accounted automatically.
  writeFileSync(join(runnerDir, 'paths.json'), JSON.stringify({ skip: [], map: {} }, null, 1) + '\n');

  const runnerArgs: string[] = [
    fileURLToPath(RUN_CHANGED_URL),
    '--repo', runnerDir,
    '--paths', join(runnerDir, 'paths.json'),
    '--ownership', join(runnerDir, 'ownership.json'),
  ];
  let runner: Subprocess | null = null;
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt += 1) {
    runner = spawn(process.execPath, runnerArgs, {
      // Strip any inherited run ownership so the fixture runner mints its
      // own: a live parent run id would be preserved by ensureRunOwner and
      // the browser would carry a tag owned by that still-live parent,
      // making waitForGone hang (observed as N3).
      env: { ...withoutOwnerEnv(process.env), AKROGON_BASE: 'HEAD' },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    runner.stderr.on('data', (d) => { childErr.set(runner!, (childErr.get(runner!) ?? '') + d.toString()); });
    spawned.push(runner);
    try {
      await waitForFile(join(laneDir, 'ready.json'), 90000, runner);
      lastError = null;
      break;
    } catch (e) {
      lastError = e;
      rmSync(join(laneDir, 'ready.json'), { force: true });
      try { runner.kill('SIGKILL'); } catch { /* gone */ }
      runner = null;
    }
  }
  if (lastError !== null) throw lastError;

  const state = JSON.parse(readFileSync(join(laneDir, 'ready.json'), 'utf8'));
  cleanup.push({ pid: state.browserPid, dir: state.runtimeDir }, { pid: state.selfPid, dir: '' });
  expect(state.tags.owner, 'lane browser carries an owner tag').toBeTruthy();
  const tags = state.tags;
  expect(tags.run, 'lane browser carries the run tag the runner propagated').toBeTruthy();
  const uddLane: string | null = await browserUdd(state.browserPid);
  expect(uddLane, 'lane browser carries --user-data-dir').toBeTruthy();
  // Past the environ wipe so the recorded-dir kill is what must deliver.
  await Bun.sleep(1500);
  runner.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_RUN', tags.run!);
  await waitForBrowserDead(uddLane!);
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
    udd = (await browserUdd(pid)) ?? udd;
  }
  await waitForGone('TAMDOMA_BROWSER_OWNER', state.owner);
  if (udd !== null) {
    await waitForBrowserDead(udd);
    await waitForDirGone(udd);
  }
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
    uddP = (await browserUdd(pid)) ?? uddP;
  }
  expect(uddP, 'a tagged browser carries --user-data-dir').toBeTruthy();
  cleanup.push({ pid: pidsP[0], dir: uddP! });
  await Bun.sleep(1500);
  p.kill('SIGKILL');
  await waitForGone('TAMDOMA_BROWSER_OWNER', stateP.owner);
  await waitForBrowserDead(uddP!);
  expect(uddP!.startsWith(tmpdir())).toBe(true);
  await waitForDirGone(uddP!);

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
    env: { ...withoutOwnerEnv(process.env), TAMDOMA_BROWSER_HELPER: HELPER, TAMDOMA_BROWSER_REAPER: join(REPO_ROOT, '.claude/skills/_shared/libraries/browser-owner/reaper.mjs') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  spawned.push(runner);
  runner.stdout.on('data', (d) => { childErr.set(runner, (childErr.get(runner) ?? '') + d.toString()); });
  runner.stderr.on('data', (d) => { childErr.set(runner, (childErr.get(runner) ?? '') + d.toString()); });

  // Attribution by ancestry, not environ: a chromium's ppid chain climbs
  // browser -> driver -> runner, and env tags are wiped within ~300 ms, so
  // only the ppid walk + --user-data-dir arg identify this lane's browser on
  // a host running foreign browser tests concurrently.
  const ancestors = async (pid: number): Promise<number[]> => {
    const chain: number[] = [];
    let cur: number = pid;
    for (let i = 0; i < 6 && cur > 1; i += 1) {
      try {
        const stat: string = readFileSync(`/proc/${cur}/stat`, 'utf8');
        cur = Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[1]);
      } catch { break; }
      chain.push(cur);
    }
    return chain;
  };
  let udd: string | null = null;
  const deadline: number = Date.now() + 90000;
  while (Date.now() < deadline && udd === null) {
    for (const entry of await readdir('/proc')) {
      const pid: number = Number(entry);
      if (!Number.isInteger(pid)) continue;
      const dir: string | null = await browserUdd(pid);
      if (dir === null || !dir.startsWith(tmpdir())) continue;
      if (!(await ancestors(pid)).includes(runner.pid!)) continue;
      udd = dir;
      cleanup.push({ pid, dir: '' });
      break;
    }
    if (udd === null) await Bun.sleep(150);
  }
  expect(udd, `a browser rooted under the playwright runner pid=${runner.pid} exists (runner output: ${(childErr.get(runner) ?? '').trim().slice(-400)})`).toBeTruthy();
  await Bun.sleep(1500);
  runner.kill('SIGKILL');
  await waitForBrowserDead(udd!);
}, 240000);

test('SIGTERM and a normal exit that skipped closeBrowser leave no browser and no runtime dir', async () => {
  for (const [label, signal] of [['sigterm', 'SIGTERM'], ['exit', null]] as const) {
    const dir: string = mkTmp(`${label}-`);
    const source: string = signal === null
      ? pageMeasureLane(dir).replace('setInterval(() => {}, 60000);', 'process.exit(0); // never calls closeBrowser')
      : pageMeasureLane(dir);
    const { child, state } = await spawnUntilReady(source, dir);
    cleanup.push({ pid: state.browserPid, dir: state.runtimeDir });
    expect(state.tags.owner, 'browser carries its owner tag').toBeTruthy();
    const tags = state.tags;
    const udd: string | null = await browserUdd(state.browserPid);
    expect(udd, 'browser carries --user-data-dir').toBeTruthy();
    await Bun.sleep(1500);
    if (signal !== null) child.kill(signal);
    await waitForGone('TAMDOMA_BROWSER_OWNER', tags.owner);
    await waitForBrowserDead(udd!);
    await waitForDirGone(state.runtimeDir);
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
      if (full.includes('/kit/pattern-') || full.includes('/browser-owner/')) continue;
      const src: string = readFileSync(full, 'utf8');
      // playwright.config.ts files count even under /fixtures/: the formspark
      // fixture config is a real lane when run in-repo and must stay tagged.
      if (entry.name === 'playwright.config.ts' && !src.includes('launchOptionsEnv')) offenders.push(full);
      if (full.includes('/fixtures/')) continue;
      if (/chromium\.launch\(/.test(src) && !src.includes('launchTestBrowser')) offenders.push(full);
      // A `playwright test` spawn without `--config` or the helper env runs
      // its page-fixture browsers untagged (record-mockup-bundle was the
      // shipped miss); both markers signal a lane under the owner contract.
      if (/['"`]playwright['"`]\s*,\s*['"`]test['"`]|\bplaywright test\b/.test(src)
        && !src.includes('--config')
        && !src.includes('TAMDOMA_BROWSER_HELPER')) offenders.push(full);
    }
  }
  expect(offenders).toEqual([]);

  const runChanged: string = readFileSync(join(REPO_ROOT, '.claude/workflow/scripts/run-test-changed.ts'), 'utf8');
  expect(runChanged).toContain('ensureRunOwner');

  const pkg = JSON.parse(readFileSync(join(REPO_ROOT, 'package.json'), 'utf8')) as { scripts: Record<string, string> };
  expect(pkg.scripts['test:browser-owner']).toContain('browser-owner.test.ts');
  expect(pkg.scripts['framework:verify:cheap']).toContain('test:browser-owner');
  const ownership = JSON.parse(readFileSync(join(REPO_ROOT, '.claude/workflow/scripts/test-changed-ownership.json'), 'utf8')) as Record<string, unknown>;
  expect(ownership['test:browser-owner']).toBeTruthy();
});
