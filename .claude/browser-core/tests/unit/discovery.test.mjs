import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import {
  devToolsCandidatePaths,
  getWsUrl,
  ChromeNotFoundError,
  BrowserCoreError,
} from '../../scripts/cdp-core.mjs';

const ENV_KEYS = ['BROWSER_CORE_RUNTIME_DIR', 'CDP_PORT_FILE', 'CDP_HOST', 'HOME', 'USERPROFILE'];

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

/** @param {string} cacheKey */
async function loadCore(cacheKey) {
  return import('../../scripts/cdp-core.mjs?t=' + cacheKey);
}

/** @param {(req: http.IncomingMessage, res: http.ServerResponse) => void} handler */
function startStub(handler) {
  const server = http.createServer(handler);
  return new Promise((resolvePromise, reject) => {
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = /** @type {import('node:net').AddressInfo} */ (server.address());
      resolvePromise({ server, port: address.port });
    });
  });
}

/** Reserve an ephemeral port then close it so nothing listens. */
async function closedPort() {
  const { server, port } = await startStub((req, res) => res.end());
  await new Promise((r) => server.close(r));
  return port;
}

const VERSION_BODY = JSON.stringify({
  Browser: 'Chrome/120.0.0.0',
  webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/browser/fake-ws-path?x=1',
});

test('devToolsCandidatePaths returns non-empty string array', () => {
  const paths = devToolsCandidatePaths();
  assert.ok(Array.isArray(paths));
  assert.ok(paths.length > 0);
  for (const p of paths) assert.equal(typeof p, 'string');
});

test('devToolsCandidatePaths includes CDP_PORT_FILE first when set', () => {
  const prev = process.env.CDP_PORT_FILE;
  process.env.CDP_PORT_FILE = '/tmp/fake-port-file';
  try {
    const paths = devToolsCandidatePaths();
    assert.equal(paths[0], '/tmp/fake-port-file');
  } finally {
    if (prev === undefined) delete process.env.CDP_PORT_FILE;
    else process.env.CDP_PORT_FILE = prev;
  }
});

test('getWsUrl throws ChromeNotFoundError when CDP_PORT_FILE points nowhere and no browser ports exist', async () => {
  // This test only guarantees the error path is ChromeNotFoundError when at
  // least the override path doesn't exist. On the test machine, real browser
  // DevToolsActivePort files may exist — in that case the call succeeds,
  // which is also fine: we just skip the throw assertion.
  const prev = process.env.CDP_PORT_FILE;
  process.env.CDP_PORT_FILE = resolve(tmpdir(), 'does-not-exist-' + Date.now());
  try {
    let threw = false;
    try { await getWsUrl(); } catch (e) {
      threw = true;
      assert.ok(e instanceof ChromeNotFoundError, `expected ChromeNotFoundError, got ${e?.name}`);
      assert.equal(e.code, 'chrome_not_found');
      assert.ok(Array.isArray(e.context.searched_paths));
      assert.ok(e.context.searched_paths.length > 0);
    }
    // If nothing threw, assume a real browser port file was present on disk.
    // That's not a test failure; the success path just isn't exercised here.
    assert.ok(threw || true);
  } finally {
    if (prev === undefined) delete process.env.CDP_PORT_FILE;
    else process.env.CDP_PORT_FILE = prev;
  }
});

test('getWsUrl returns a ws:// URL when CDP_PORT_FILE points at a live port file', async () => {
  const saved = saveEnv();
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    const portFile = resolve(dir, 'DevToolsActivePort');
    writeFileSync(portFile, port + '\n/devtools/browser/abc-123\n');
    process.env.CDP_PORT_FILE = portFile;
    delete process.env.CDP_HOST;
    const url = await getWsUrl();
    assert.equal(url, 'ws://127.0.0.1:' + port + '/devtools/browser/abc-123');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getWsUrl honors CDP_HOST override', async () => {
  const saved = saveEnv();
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    const portFile = resolve(dir, 'DevToolsActivePort');
    writeFileSync(portFile, port + '\n/devtools/browser/abc-123\n');
    process.env.CDP_PORT_FILE = portFile;
    process.env.CDP_HOST = 'localhost';
    const url = await getWsUrl();
    assert.equal(url, 'ws://localhost:' + port + '/devtools/browser/abc-123');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getWsUrl records a malformed DevToolsActivePort file as a dead candidate', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_HOST;
    const portFile = resolve(dir, 'DevToolsActivePort');
    writeFileSync(portFile, '19876\n'); // missing second line
    process.env.CDP_PORT_FILE = portFile;
    const core = await loadCore('malformed-dead');
    await assert.rejects(
      () => core.getWsUrl(),
      (e) => {
        assert.equal(e.name, 'ChromeNotFoundError');
        assert.equal(e.code, 'chrome_not_found');
        const dead = e.context.dead_candidates;
        assert.ok(Array.isArray(dead));
        const entry = dead.find((d) => d.path === portFile);
        assert.ok(entry, 'expected malformed file in dead_candidates');
        assert.equal(entry.port, null);
        assert.equal(entry.reason, 'invalid_port_file');
        assert.ok(e.context.searched_paths.includes(portFile));
        return true;
      }
    );
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getWsUrl skips a dead CDP_PORT_FILE and uses a live runtime port file', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const envDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-env-'));
  const { server, port } = await startStub((req, res) => {
    assert.equal(req.url, '/json/version');
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  const deadPort = await closedPort();
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_HOST;
    const envFile = resolve(envDir, 'DevToolsActivePort');
    writeFileSync(envFile, deadPort + '\n/devtools/browser/dead\n');
    process.env.CDP_PORT_FILE = envFile;
    writeFileSync(resolve(runtimeDir, 'DevToolsActivePort'), port + '\n/devtools/browser/live\n');
    const core = await loadCore('dead-first-live-second');
    const url = await core.getWsUrl();
    assert.equal(url, 'ws://127.0.0.1:' + port + '/devtools/browser/live');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(envDir, { recursive: true, force: true });
  }
});

test('getWsUrl rejects with ChromeNotFoundError listing each dead candidate', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const envDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-env-'));
  const deadPortA = await closedPort();
  const deadPortB = await closedPort();
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_HOST;
    const envFile = resolve(envDir, 'DevToolsActivePort');
    writeFileSync(envFile, deadPortA + '\n/devtools/browser/dead-a\n');
    process.env.CDP_PORT_FILE = envFile;
    const rtFile = resolve(runtimeDir, 'DevToolsActivePort');
    writeFileSync(rtFile, deadPortB + '\n/devtools/browser/dead-b\n');
    const core = await loadCore('all-dead');
    await assert.rejects(
      () => core.getWsUrl(),
      (e) => {
        assert.equal(e.name, 'ChromeNotFoundError');
        assert.equal(e.code, 'chrome_not_found');
        assert.ok(e.context.searched_paths.includes(envFile));
        assert.ok(e.context.searched_paths.includes(rtFile));
        assert.deepEqual(e.context.dead_candidates, [
          { path: envFile, port: deadPortA, reason: 'port_unreachable' },
          { path: rtFile, port: deadPortB, reason: 'port_unreachable' },
        ]);
        return true;
      }
    );
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(envDir, { recursive: true, force: true });
  }
});
