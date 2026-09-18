import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CDP_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');

const LAUNCH_BINARY_NAMES = [
  'google-chrome-stable',
  'google-chrome',
  'chromium',
  'chromium-browser',
  'brave-browser',
  'microsoft-edge',
];

/** @returns {string | undefined} */
function findBrowserBinary() {
  if (process.env.CDP_BROWSER_BINARY?.trim()) return process.env.CDP_BROWSER_BINARY.trim();
  for (const name of LAUNCH_BINARY_NAMES) {
    const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8' });
    if (r.status === 0) {
      const first = r.stdout.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
      if (first) return first;
    }
  }
  return undefined;
}

test('launch starts a real browser, pins its port, and list attaches', (t) => {
  if (!findBrowserBinary()) {
    t.skip('no Chrome-family binary on PATH and CDP_BROWSER_BINARY unset');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'bc-launch-it-'));
  const runtimeDir = resolve(tempDir, 'runtime');
  const profileDir = resolve(tempDir, 'profile');
  const env = {
    ...process.env,
    BROWSER_CORE_QUIET: '1',
    BROWSER_CORE_RUNTIME_DIR: runtimeDir,
    CDP_PROFILE_DIR: profileDir,
  };
  delete env.CDP_PORT_FILE;

  /** @type {number | undefined} */
  let browserPid;
  try {
    const launch = spawnSync(process.execPath, [CDP_SCRIPT, 'launch'], {
      encoding: 'utf8',
      env,
      timeout: 60000,
    });
    assert.equal(launch.status, 0, `stdout: ${launch.stdout}\nstderr: ${launch.stderr}`);
    assert.match(launch.stdout, /DevTools port: \d+/);
    assert.ok(launch.stdout.includes(`Profile: ${profileDir}`), launch.stdout);

    const pidMatch = launch.stdout.match(/\(pid (\d+)\)/);
    assert.ok(pidMatch, `pid missing from stdout: ${launch.stdout}`);
    browserPid = Number(pidMatch[1]);

    const portFile = resolve(runtimeDir, 'DevToolsActivePort');
    assert.ok(existsSync(portFile), 'runtime DevToolsActivePort not written');
    const lines = readFileSync(portFile, 'utf8').trim().split('\n');
    assert.match(lines[0], /^\d+$/);
    assert.match(lines[1], /^\/devtools\/browser\//);

    const pinFile = resolve(runtimeDir, 'browser-pin.json');
    assert.ok(existsSync(pinFile), 'browser-pin.json not written');
    const pin = JSON.parse(readFileSync(pinFile, 'utf8'));
    assert.equal(pin.profile_dir, profileDir);

    if (process.platform === 'linux') {
      const cmdline = readFileSync(`/proc/${browserPid}/cmdline`, 'utf8').replace(/\0/g, ' ');
      assert.ok(
        cmdline.includes('--remote-debugging-address=127.0.0.1'),
        `cmdline missing loopback flag: ${cmdline}`
      );
      assert.ok(
        cmdline.includes(`--user-data-dir=${profileDir}`),
        `cmdline missing profile flag: ${cmdline}`
      );
    }

    const list = spawnSync(process.execPath, [CDP_SCRIPT, 'list'], {
      encoding: 'utf8',
      env,
      timeout: 30000,
    });
    assert.equal(list.status, 0, `stdout: ${list.stdout}\nstderr: ${list.stderr}`);
    assert.match(list.stdout, /about:blank/);
  } finally {
    if (browserPid) {
      // detached:true made the browser a process-group leader; kill the group
      // so renderer children die too, then fall back to the single pid.
      try { process.kill(-browserPid); } catch {
        try { process.kill(browserPid); } catch {}
      }
    }
    rmSync(tempDir, { recursive: true, force: true });
  }
});

/** Kill auto-launched browsers by profile dir (list prints no pid). */
function killBrowsersForProfile(profileDir) {
  try {
    const found = spawnSync('pgrep', ['-f', profileDir], { encoding: 'utf8' });
    const pids = found.stdout.split(/\s+/).map(Number).filter((n) => Number.isInteger(n) && n > 0);
    for (const pid of pids) {
      if (pid === process.pid) continue;
      try { process.kill(-pid); } catch {
        try { process.kill(pid); } catch {}
      }
    }
    if (pids.length === 0) spawnSync('pkill', ['-f', profileDir]);
  } catch {
    try { spawnSync('pkill', ['-f', profileDir]); } catch {}
  }
}

test('list with no prior launch auto-starts the dedicated browser', (t) => {
  if (!findBrowserBinary()) {
    t.skip('no Chrome-family binary on PATH and CDP_BROWSER_BINARY unset');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'bc-autolaunch-it-'));
  const runtimeDir = resolve(tempDir, 'runtime');
  const profileDir = resolve(tempDir, 'profile');
  const env = {
    ...process.env,
    BROWSER_CORE_QUIET: '1',
    BROWSER_CORE_RUNTIME_DIR: runtimeDir,
    CDP_PROFILE_DIR: profileDir,
  };
  delete env.CDP_PORT_FILE;

  try {
    const list = spawnSync(process.execPath, [CDP_SCRIPT, 'list'], {
      encoding: 'utf8',
      env,
      timeout: 60000,
    });
    assert.equal(list.status, 0, `stdout: ${list.stdout}\nstderr: ${list.stderr}`);
    assert.match(list.stdout, /about:blank/);

    const pinFile = resolve(runtimeDir, 'browser-pin.json');
    assert.ok(existsSync(pinFile), 'browser-pin.json not written on auto-launch');
    const pin = JSON.parse(readFileSync(pinFile, 'utf8'));
    assert.equal(pin.profile_dir, profileDir);
  } finally {
    killBrowsersForProfile(profileDir);
    rmSync(tempDir, { recursive: true, force: true });
  }
});
