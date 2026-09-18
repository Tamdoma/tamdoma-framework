import { test, mock, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { existsSync, mkdtempSync, rmSync, statSync, writeFileSync, chmodSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CDP_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');
const ADAPTER_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'browser-core.mjs');

const ENV_KEYS = ['BROWSER_CORE_RUNTIME_DIR', 'CDP_PORT_FILE', 'CDP_HOST', 'CDP_BROWSER_BINARY', 'CDP_PROFILE_DIR'];
const SIX_NAMES = [
  'google-chrome-stable',
  'google-chrome',
  'chromium',
  'chromium-browser',
  'brave-browser',
  'microsoft-edge',
];

const TMP_DIRS = [];
after(() => {
  for (const dir of TMP_DIRS) rmSync(dir, { recursive: true, force: true });
});

function tmpDir(prefix) {
  const dir = mkdtempSync(resolve(tmpdir(), prefix));
  TMP_DIRS.push(dir);
  return dir;
}

function saveEnv() {
  /** @type {Record<string, { present: boolean, value: string | undefined }>} */
  const saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = { present: key in process.env, value: process.env[key] };
  }
  return saved;
}

/** @param {Record<string, { present: boolean, value: string | undefined }>} saved */
function restoreEnv(saved) {
  for (const key of ENV_KEYS) {
    if (saved[key].present) process.env[key] = saved[key].value;
    else delete process.env[key];
  }
}

/**
 * Import cdp-core with RUNTIME_DIR pinned to a fresh temp dir. The cache-busting
 * query makes each runtime dir get its own module instance.
 * @param {string} runtimeDir
 */
async function loadCore(runtimeDir) {
  process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
  return import('../../scripts/cdp-core.mjs?t=' + runtimeDir);
}

/**
 * Fake ChildProcess: EventEmitter so error/exit paths are exercisable, plus a
 * PassThrough stderr the test can write the DevTools announcement into.
 * @param {number} [pid]
 */
function fakeChild(pid = 4321) {
  const child = new EventEmitter();
  child.pid = pid;
  child.stderr = new PassThrough();
  child.unrefCalled = false;
  child.killed = false;
  child.unref = () => { child.unrefCalled = true; };
  child.kill = () => { child.killed = true; };
  return child;
}

// ---------------------------------------------------------------------------
// Binary resolution
// ---------------------------------------------------------------------------

test('LAUNCH_BINARY_NAMES lists the six searched binaries in order', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    assert.deepEqual(core.LAUNCH_BINARY_NAMES, SIX_NAMES);
  } finally {
    restoreEnv(saved);
  }
});

test('PATH search probes names in order and stops at the first hit', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    /** @type {string[]} */
    const probed = [];
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: {},
      pathProbe: (name) => {
        probed.push(name);
        return name === 'chromium' ? '/usr/bin/chromium' : undefined;
      },
      spawnImpl: () => child,
      pinPort: async () => '/pinned/port',
    });
    child.stderr.write('DevTools listening on ws://127.0.0.1:51234/devtools/browser/abc\n');
    const result = await resultPromise;
    assert.deepEqual(probed, ['google-chrome-stable', 'google-chrome', 'chromium']);
    assert.equal(result.binary, '/usr/bin/chromium');
  } finally {
    restoreEnv(saved);
  }
});

test('CDP_BROWSER_BINARY wins over PATH probing', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: { CDP_BROWSER_BINARY: ' /custom/chrome ' },
      pathProbe: () => {
        assert.fail('pathProbe must not run when CDP_BROWSER_BINARY is set');
      },
      spawnImpl: (binary) => {
        assert.equal(binary, '/custom/chrome');
        return child;
      },
      pinPort: async () => '/pinned/port',
    });
    child.stderr.write('DevTools listening on ws://127.0.0.1:51234/devtools/browser/abc\n');
    const result = await resultPromise;
    assert.equal(result.binary, '/custom/chrome');
  } finally {
    restoreEnv(saved);
  }
});

test('no binary found rejects with browser_not_installed naming all six', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    await assert.rejects(
      () => core.launchBrowser({ env: {}, pathProbe: () => undefined }),
      (e) => {
        assert.equal(e.name, 'BrowserNotInstalledError');
        assert.equal(e.code, 'browser_not_installed');
        assert.equal(e.retryable, false);
        assert.deepEqual(e.context.searched, SIX_NAMES);
        for (const name of SIX_NAMES) assert.ok(e.message.includes(name), name);
        return true;
      }
    );
  } finally {
    restoreEnv(saved);
  }
});

// ---------------------------------------------------------------------------
// Spawn shape and port pinning
// ---------------------------------------------------------------------------

test('spawn args carry loopback CDP flags, profile dir, and about:blank', async () => {
  const saved = saveEnv();
  const runtimeDir = tmpDir('bc-launch-rt-');
  const profileDir = resolve(tmpDir('bc-launch-prof-'), 'prof');
  try {
    const core = await loadCore(runtimeDir);
    /** @type {unknown} */
    let seenBinary;
    /** @type {string[] | undefined} */
    let seenArgs;
    /** @type {unknown} */
    let seenOptions;
    const child = fakeChild(7777);
    /** @type {number[]} */
    const pinned = [];
    const resultPromise = core.launchBrowser({
      env: { CDP_PROFILE_DIR: profileDir },
      pathProbe: () => '/usr/bin/google-chrome-stable',
      spawnImpl: (binary, args, options) => {
        seenBinary = binary;
        seenArgs = args;
        seenOptions = options;
        return child;
      },
      pinPort: async (port) => {
        pinned.push(port);
        return '/pinned/DevToolsActivePort';
      },
    });
    child.stderr.write('noise\nDevTools listening on ws://127.0.0.1:51234/devtools/browser/abc\n');
    const result = await resultPromise;

    assert.equal(seenBinary, '/usr/bin/google-chrome-stable');
    assert.ok(seenArgs);
    for (const flag of [
      '--remote-debugging-port=0',
      '--remote-debugging-address=127.0.0.1',
      '--new-window',
      '--no-first-run',
      '--no-default-browser-check',
    ]) {
      assert.ok(seenArgs.includes(flag), `missing flag ${flag}`);
    }
    assert.ok(seenArgs.includes(`--user-data-dir=${profileDir}`));
    assert.equal(seenArgs.at(-1), 'about:blank');
    assert.deepEqual(seenOptions, { detached: true, stdio: ['ignore', 'ignore', 'pipe'] });
    assert.equal(child.unrefCalled, true);

    assert.deepEqual(pinned, [51234]);
    assert.equal(child.stderr.destroyed, true);
    assert.deepEqual(result, {
      binary: '/usr/bin/google-chrome-stable',
      pid: 7777,
      port: 51234,
      profile: profileDir,
      portFile: '/pinned/DevToolsActivePort',
    });
    assert.ok(existsSync(profileDir));
  } finally {
    restoreEnv(saved);
  }
});

test('default profile is <runtime>/browser-profile created mode 0700', async () => {
  const saved = saveEnv();
  const runtimeDir = tmpDir('bc-launch-rt-');
  try {
    const core = await loadCore(runtimeDir);
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: {},
      pathProbe: () => '/usr/bin/chromium',
      spawnImpl: () => child,
      pinPort: async () => '/pinned/port',
    });
    child.stderr.write('DevTools listening on ws://127.0.0.1:50000/devtools/browser/x\n');
    const result = await resultPromise;
    const expected = resolve(runtimeDir, 'browser-profile');
    assert.equal(result.profile, expected);
    assert.ok(existsSync(expected));
    if (process.platform !== 'win32') {
      assert.equal(statSync(expected).mode & 0o777, 0o700);
    }
  } finally {
    restoreEnv(saved);
  }
});

// ---------------------------------------------------------------------------
// Failure paths
// ---------------------------------------------------------------------------

test('exit before the DevTools line rejects with browser_launch_failed and kills the child', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: {},
      pathProbe: () => '/usr/bin/chromium',
      spawnImpl: () => child,
      pinPort: async () => '/pinned/port',
    });
    child.emit('exit', 1, null);
    await assert.rejects(resultPromise, (e) => {
      assert.equal(e.code, 'browser_launch_failed');
      assert.equal(e.retryable, true);
      assert.equal(e.context.binary, '/usr/bin/chromium');
      assert.equal(typeof e.context.profile, 'string');
      assert.equal(typeof e.context.reason, 'string');
      return true;
    });
    assert.equal(child.killed, true);
  } finally {
    restoreEnv(saved);
  }
});

test('spawn error event rejects with browser_launch_failed', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: {},
      pathProbe: () => '/usr/bin/chromium',
      spawnImpl: () => child,
      pinPort: async () => '/pinned/port',
    });
    child.emit('error', new Error('spawn ENOENT'));
    await assert.rejects(resultPromise, (e) => e.code === 'browser_launch_failed' && e.retryable === true);
    assert.equal(child.killed, true);
  } finally {
    restoreEnv(saved);
  }
});

test('no DevTools line within the timeout rejects with browser_launch_failed', async () => {
  const saved = saveEnv();
  mock.timers.enable({ apis: ['setTimeout'] });
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    const child = fakeChild();
    const resultPromise = core.launchBrowser({
      env: {},
      pathProbe: () => '/usr/bin/chromium',
      spawnImpl: () => child,
      pinPort: async () => '/pinned/port',
    });
    const assertion = assert.rejects(resultPromise, (e) => {
      assert.equal(e.code, 'browser_launch_failed');
      assert.equal(e.retryable, true);
      return true;
    });
    mock.timers.tick(15000);
    await assertion;
    assert.equal(child.killed, true);
  } finally {
    mock.timers.reset();
    restoreEnv(saved);
  }
});

// ---------------------------------------------------------------------------
// CLI surface
// ---------------------------------------------------------------------------

function cliEnv(extra = {}) {
  const env = {
    ...process.env,
    BROWSER_CORE_QUIET: '1',
    BROWSER_CORE_RUNTIME_DIR: tmpDir('bc-launch-cli-rt-'),
    ...extra,
  };
  delete env.CDP_BROWSER_BINARY;
  delete env.CDP_PROFILE_DIR;
  delete env.CDP_PORT_FILE;
  return env;
}

test('CLI launch with an empty PATH exits non-zero with browser_not_installed envelope', () => {
  const emptyBin = tmpDir('bc-launch-empty-bin-');
  const r = spawnSync(process.execPath, [CDP_SCRIPT, 'launch'], {
    encoding: 'utf8',
    env: cliEnv({ PATH: emptyBin }),
  });
  assert.notEqual(r.status, 0, `stdout: ${r.stdout}`);
  const envelope = r.stderr
    .trim()
    .split('\n')
    .map((line) => {
      try { return JSON.parse(line); } catch { return null; }
    })
    .find((entry) => entry !== null && entry.code === 'browser_not_installed');
  assert.ok(envelope, `expected browser_not_installed envelope, got stderr: ${r.stderr}`);
  assert.equal(envelope.name, 'BrowserNotInstalledError');
  assert.equal(envelope.retryable, false);
  assert.deepEqual(envelope.context.searched, SIX_NAMES);
});

test('cdp-core rejects --port launch with exit 1', () => {
  const r = spawnSync(process.execPath, [CDP_SCRIPT, '--port', '9222', 'launch'], {
    encoding: 'utf8',
    env: cliEnv(),
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /--port cannot be used with launch/);
});

test('adapter rejects --port launch with exit 2', () => {
  const r = spawnSync(process.execPath, [ADAPTER_SCRIPT, '--port', '9222', 'launch'], {
    encoding: 'utf8',
    env: cliEnv(),
  });
  assert.equal(r.status, 2);
  assert.match(r.stderr, /--port cannot be used with launch/);
});

// ---------------------------------------------------------------------------
// Dedicated-profile gate
// ---------------------------------------------------------------------------

test('spawn args exactly match the locked flag set and never include --enable-automation', async () => {
  const saved = saveEnv();
  const runtimeDir = tmpDir('bc-launch-rt-');
  const profileDir = resolve(tmpDir('bc-launch-prof-'), 'prof-exact');
  try {
    const core = await loadCore(runtimeDir);
    /** @type {string[] | undefined} */
    let seenArgs;
    const child = fakeChild(8888);
    const resultPromise = core.launchBrowser({
      env: { CDP_PROFILE_DIR: profileDir },
      pathProbe: () => '/usr/bin/google-chrome-stable',
      spawnImpl: (binary, args) => {
        seenArgs = args;
        return child;
      },
      pinPort: async () => '/pinned/DevToolsActivePort',
    });
    child.stderr.write('DevTools listening on ws://127.0.0.1:51235/devtools/browser/abc\n');
    await resultPromise;
    assert.deepEqual(seenArgs, [
      '--remote-debugging-port=0',
      '--remote-debugging-address=127.0.0.1',
      '--new-window',
      `--user-data-dir=${profileDir}`,
      '--no-first-run',
      '--no-default-browser-check',
      'about:blank',
    ]);
    assert.ok(!seenArgs.includes('--enable-automation'));
  } finally {
    restoreEnv(saved);
  }
});

test('CDP_PROFILE_DIR pointing at a regular file rejects with ProfileUnusableError', async () => {
  const saved = saveEnv();
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    const filePath = resolve(tmpDir('bc-launch-prof-'), 'not-a-dir');
    writeFileSync(filePath, 'x');
    let spawned = false;
    await assert.rejects(
      () => core.launchBrowser({
        env: { CDP_PROFILE_DIR: filePath },
        pathProbe: () => '/usr/bin/chromium',
        spawnImpl: () => { spawned = true; return fakeChild(); },
        pinPort: async () => '/pinned/port',
      }),
      (e) => {
        assert.equal(e.name, 'ProfileUnusableError');
        assert.equal(e.code, 'profile-unusable');
        assert.equal(e.retryable, false);
        assert.equal(e.context.dir, filePath);
        assert.ok(e.message.includes(filePath));
        assert.equal(typeof e.context.reason, 'string');
        return true;
      }
    );
    assert.equal(spawned, false);
  } finally {
    restoreEnv(saved);
  }
});

test('CDP_PROFILE_DIR pointing at a 0o000 dir rejects with ProfileUnusableError', async () => {
  const saved = saveEnv();
  const dir = resolve(tmpDir('bc-launch-prof-'), 'locked-' + Date.now());
  const { mkdirSync } = await import('node:fs');
  mkdirSync(dir, { recursive: true });
  chmodSync(dir, 0o000);
  try {
    const core = await loadCore(tmpDir('bc-launch-rt-'));
    let spawned = false;
    await assert.rejects(
      () => core.launchBrowser({
        env: { CDP_PROFILE_DIR: dir },
        pathProbe: () => '/usr/bin/chromium',
        spawnImpl: () => { spawned = true; return fakeChild(); },
        pinPort: async () => '/pinned/port',
      }),
      (e) => {
        assert.equal(e.name, 'ProfileUnusableError');
        assert.equal(e.code, 'profile-unusable');
        assert.equal(e.retryable, false);
        assert.equal(e.context.dir, dir);
        assert.ok(e.message.includes(dir));
        return true;
      }
    );
    assert.equal(spawned, false);
  } finally {
    try { chmodSync(dir, 0o700); } catch {}
    restoreEnv(saved);
  }
});

test('launchBrowser passes profile to pinPort', async () => {
  const saved = saveEnv();
  const runtimeDir = tmpDir('bc-launch-rt-');
  const profileDir = resolve(tmpDir('bc-launch-prof-'), 'prof-pinarg');
  try {
    const core = await loadCore(runtimeDir);
    const child = fakeChild();
    /** @type {unknown[]} */
    let seenPinArgs;
    const resultPromise = core.launchBrowser({
      env: { CDP_PROFILE_DIR: profileDir },
      pathProbe: () => '/usr/bin/chromium',
      spawnImpl: () => child,
      pinPort: async (...args) => {
        seenPinArgs = args;
        return '/pinned/DevToolsActivePort';
      },
    });
    child.stderr.write('DevTools listening on ws://127.0.0.1:50001/devtools/browser/x\n');
    await resultPromise;
    assert.deepEqual(seenPinArgs, [50001, profileDir]);
  } finally {
    restoreEnv(saved);
  }
});
