import { test, mock } from 'node:test';
import assert from 'node:assert/strict';
import childProcess from 'node:child_process';
import { syncBuiltinESMExports } from 'node:module';
import net from 'node:net';
import { mkdtempSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ENV_KEYS = ['BROWSER_CORE_RUNTIME_DIR', 'CDP_PORT_FILE', 'CDP_HOST', 'HOME', 'USERPROFILE'];

function saveEnv() {
  const saved = {};
  for (const key of ENV_KEYS) {
    saved[key] = { present: key in process.env, value: process.env[key] };
  }
  return saved;
}

function restoreEnv(saved) {
  for (const key of ENV_KEYS) {
    if (saved[key].present) process.env[key] = saved[key].value;
    else delete process.env[key];
  }
}

async function loadCore(cacheKey) {
  return import('../../scripts/cdp-core.mjs?t=' + cacheKey);
}

function thisAdapterPath() {
  return fileURLToPath(new URL('../../scripts/cdp-core.mjs', import.meta.url));
}
function ownerFileFor(core, targetId) {
  return resolve(core.RUNTIME_DIR, 'browser-core-' + targetId + '.owner.json');
}

function writeOwnerFile(path, adapterPath) {
  writeFileSync(path, JSON.stringify({
    adapter_path: adapterPath,
    pid: process.pid,
    started_at: new Date().toISOString(),
  }));
}

function canConnect(sp) {
  return new Promise((resolvePromise) => {
    const s = net.connect(sp);
    s.on('connect', () => { s.end(); s.destroy(); resolvePromise(true); });
    s.on('error', () => resolvePromise(false));
  });
}

function listenFake(sp, hooks) {
  hooks = hooks || {};
  const state = { connections: 0, received: '' };
  const server = net.createServer((conn) => {
    state.connections++;
    let buf = '';
    conn.on('data', (chunk) => {
      const text = chunk.toString();
      state.received += text;
      if (hooks.onData) hooks.onData(text);
      if (hooks.onRequest) {
        buf += text;
        const idx = buf.indexOf('\n');
        if (idx !== -1) {
          try { hooks.onRequest(JSON.parse(buf.slice(0, idx))); } catch {}
        }
      }
    });
  });
  return new Promise((resolvePromise, reject) => {
    server.on('error', reject);
    server.listen(sp, () => resolvePromise({ server, state }));
  });
}

function closeServer(server) {
  return new Promise((r) => server.close(r));
}

function captureStderr() {
  const orig = process.stderr.write.bind(process.stderr);
  let out = '';
  process.stderr.write = (chunk) => {
    out += chunk.toString();
    return true;
  };
  return { get: () => out, restore: () => { process.stderr.write = orig; } };
}

test('daemonOwnership classifies owned, foreign, and unowned records', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-classify');
    const tOwned = 'OWNED1234567890AB';
    const tForeign = 'FOREIGN123456789A';
    const tMissing = 'MISSING123456789A';
    const tBadJson = 'BADJSON123456789A';
    const tNoPath = 'NOPATH1234567890A';
    writeOwnerFile(ownerFileFor(core, tOwned), thisAdapterPath());
    assert.equal(core.daemonOwnership(tOwned), 'owned');
    writeOwnerFile(ownerFileFor(core, tForeign), '/tmp/fake-other-adapter/cdp-core.mjs');
    assert.equal(core.daemonOwnership(tForeign), 'foreign');
    assert.equal(core.daemonOwnership(tMissing), 'unowned');
    writeFileSync(ownerFileFor(core, tBadJson), 'not-json{');
    assert.equal(core.daemonOwnership(tBadJson), 'unowned');
    writeFileSync(ownerFileFor(core, tNoPath), JSON.stringify({ pid: 123, started_at: 'x' }));
    assert.equal(core.daemonOwnership(tNoPath), 'unowned');
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getOrStartTabDaemon refuses unowned live socket without killing it', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  let server;
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-unowned-get');
    const targetId = 'UNOWNEDLIVE123456';
    const sp = core.sockPath(targetId);
    const started = await listenFake(sp);
    server = started.server;
    const state = started.state;
    await assert.rejects(() => core.getOrStartTabDaemon(targetId), (e) => {
      assert.equal(e.code, 'daemon_foreign');
      assert.equal(e.retryable, false);
      assert.equal(e.context.targetId, targetId);
      assert.equal(e.context.owner, null);
      return true;
    });
    assert.equal(state.received, '');
    assert.ok(state.connections >= 1);
    assert.equal(await canConnect(sp), true);
  } finally {
    if (server) await closeServer(server);
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getOrStartTabDaemon refuses foreign record with owner context and leaves it alive', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  let server;
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-foreign-get');
    const targetId = 'FOREIGNLIVE1234567';
    const foreignPath = '/tmp/fake-other-adapter/cdp-core.mjs';
    writeOwnerFile(ownerFileFor(core, targetId), foreignPath);
    const sp = core.sockPath(targetId);
    const started = await listenFake(sp);
    server = started.server;
    const state = started.state;
    await assert.rejects(() => core.getOrStartTabDaemon(targetId), (e) => {
      assert.equal(e.code, 'daemon_foreign');
      assert.equal(e.retryable, false);
      assert.equal(e.context.targetId, targetId);
      assert.equal(e.context.owner, foreignPath);
      return true;
    });
    assert.equal(state.received, '');
    assert.equal(await canConnect(sp), true);
    assert.equal(existsSync(ownerFileFor(core, targetId)), true);
  } finally {
    if (server) await closeServer(server);
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getOrStartTabDaemon connects when owned', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  let server;
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-owned-get');
    const targetId = 'OWNEDLIVE12345678';
    writeOwnerFile(ownerFileFor(core, targetId), thisAdapterPath());
    const sp = core.sockPath(targetId);
    const started = await listenFake(sp);
    server = started.server;
    const state = started.state;
    const conn = await core.getOrStartTabDaemon(targetId);
    assert.ok(conn);
    conn.destroy();
    assert.ok(state.connections >= 1);
  } finally {
    if (server) await closeServer(server);
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getOrStartTabDaemon starts the CDP engine when invoked through the canonical adapter', async () => {
  const saved = saveEnv();
  const callerPath = process.argv[1];
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const spawnStopped = new Error('captured daemon spawn');
  const spawn = mock.method(childProcess, 'spawn', () => { throw spawnStopped; });
  syncBuiltinESMExports();
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    const core = await loadCore('canonical-daemon-start');
    process.argv[1] = fileURLToPath(new URL('../../scripts/browser-core.mjs', import.meta.url));
    const targetId = 'CANONICAL12345678';
    await assert.rejects(() => core.getOrStartTabDaemon(targetId), spawnStopped);
    assert.deepEqual(spawn.mock.calls[0].arguments, [
      process.execPath,
      [thisAdapterPath(), '_daemon', targetId],
      { detached: true, stdio: 'ignore' },
    ]);
  } finally {
    spawn.mock.restore();
    syncBuiltinESMExports();
    process.argv[1] = callerPath;
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('stopDaemons refuses foreign daemon without sending stop', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  let server;
  const cap = captureStderr();
  const origExit = process.exitCode;
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-stop-foreign');
    const targetId = 'STOPFOREIGN123456';
    writeFileSync(resolve(core.RUNTIME_DIR, 'pages.json'), JSON.stringify([{ targetId }]));
    const foreignPath = '/tmp/fake-other-adapter/cdp-core.mjs';
    const op = ownerFileFor(core, targetId);
    writeOwnerFile(op, foreignPath);
    const requests = [];
    const sp = core.sockPath(targetId);
    const started = await listenFake(sp, { onRequest: (o) => requests.push(o) });
    server = started.server;
    process.exitCode = 0;
    await core.stopDaemons();
    assert.equal(requests.length, 0);
    assert.equal(process.exitCode, 1);
    assert.match(cap.get(), /Error:/);
    assert.equal(await canConnect(sp), true);
    assert.equal(existsSync(op), true);
  } finally {
    cap.restore();
    if (server) await closeServer(server);
    process.exitCode = origExit;
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('stopDaemons refuses unowned daemon without sending stop', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-own-home-'));
  let server;
  const cap = captureStderr();
  const origExit = process.exitCode;
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('ownership-stop-unowned');
    const targetId = 'STOPUNOWNED123456';
    writeFileSync(resolve(core.RUNTIME_DIR, 'pages.json'), JSON.stringify([{ targetId }]));
    const requests = [];
    const sp = core.sockPath(targetId);
    const started = await listenFake(sp, { onRequest: (o) => requests.push(o) });
    server = started.server;
    process.exitCode = 0;
    await core.stopDaemons();
    assert.equal(requests.length, 0);
    assert.equal(process.exitCode, 1);
    assert.match(cap.get(), /Error:/);
    assert.equal(await canConnect(sp), true);
  } finally {
    cap.restore();
    if (server) await closeServer(server);
    process.exitCode = origExit;
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});
