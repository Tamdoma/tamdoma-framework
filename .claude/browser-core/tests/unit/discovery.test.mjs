import { test } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ADAPTER_PATH = fileURLToPath(new URL('../../scripts/cdp-core.mjs', import.meta.url));

const ENV_KEYS = ['BROWSER_CORE_RUNTIME_DIR', 'CDP_PORT_FILE', 'CDP_HOST', 'CDP_PROFILE_DIR', 'HOME', 'USERPROFILE'];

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

test('devToolsCandidatePaths returns only runtime file when CDP_PORT_FILE unset', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('candidates-only-runtime');
    const paths = core.devToolsCandidatePaths();
    assert.deepEqual(paths, [resolve(runtimeDir, 'DevToolsActivePort')]);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('devToolsCandidatePaths returns override plus runtime when set', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const envDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-env-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const foreign = resolve(envDir, 'DevToolsActivePort');
    process.env.CDP_PORT_FILE = foreign;
    const core = await loadCore('candidates-override-plus-runtime');
    const paths = core.devToolsCandidatePaths();
    assert.deepEqual(paths, [foreign, resolve(runtimeDir, 'DevToolsActivePort')]);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(envDir, { recursive: true, force: true });
  }
});

test('devToolsCandidatePaths contains no personal-profile paths', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('candidates-no-personal');
    const paths = core.devToolsCandidatePaths();
    for (const p of paths) {
      assert.ok(!p.startsWith(homeDir + '/'), 'must not be HOME-rooted: ' + p);
      assert.ok(!p.includes('.config'), p);
      assert.ok(!p.includes('Application Support'), p);
      assert.ok(!p.includes('.var/app'), p);
    }
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl attaches via valid pin without launching', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({
      Browser: 'Chrome/120.0.0.0',
      webSocketDebuggerUrl: `ws://127.0.0.1:${port}/devtools/browser/live-ws`,
    }));
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('attach-via-pin');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    const wsPath = '/devtools/browser/abc-123';
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), port + '\n' + wsPath + '\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: wsPath,
    }));
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => { launched = true; throw new Error('must not launch'); } });
    assert.equal(url, 'ws://127.0.0.1:' + port + '/devtools/browser/live-ws');
    assert.equal(launched, false);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with absent pin calls launchImpl and returns launch ws url', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('absent-pin-launch');
    const launchPort = 51991;
    const launchWs = '/devtools/browser/launched-1';
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, launchPort + '\n' + launchWs + '\n');
      return { binary: '/fake/chrome', pid: 9999, port: launchPort, profile: resolve(runtimeDir, 'browser-profile'), portFile };
    }});
    assert.equal(launched, true);
    assert.equal(url, 'ws://127.0.0.1:' + launchPort + launchWs);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with malformed pin JSON calls launchImpl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('malformed-pin-launch');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), '{not-json');
    const launchPort = 51992;
    const launchWs = '/devtools/browser/launched-2';
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, launchPort + '\n' + launchWs + '\n');
      return { binary: '/fake/chrome', pid: 9999, port: launchPort, profile: resolve(runtimeDir, 'browser-profile'), portFile };
    }});
    assert.equal(launched, true);
    assert.equal(url, 'ws://127.0.0.1:' + launchPort + launchWs);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with stale pin calls launchImpl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const deadPort = await closedPort();
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('stale-pin-launch');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), deadPort + '\n/devtools/browser/stale\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port: deadPort,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: '/devtools/browser/stale',
    }));
    const launchPort = 51993;
    const launchWs = '/devtools/browser/launched-3';
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, launchPort + '\n' + launchWs + '\n');
      return { binary: '/fake/chrome', pid: 9999, port: launchPort, profile: profileDir, portFile };
    }});
    assert.equal(launched, true);
    assert.equal(url, 'ws://127.0.0.1:' + launchPort + launchWs);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with profile port mismatch calls launchImpl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('profile-mismatch-launch');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), '11111\n/devtools/browser/other\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: '/devtools/browser/abc',
    }));
    const launchPort = 51994;
    const launchWs = '/devtools/browser/launched-4';
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, launchPort + '\n' + launchWs + '\n');
      return { binary: '/fake/chrome', pid: 9999, port: launchPort, profile: profileDir, portFile };
    }});
    assert.equal(launched, true);
    assert.equal(url, 'ws://127.0.0.1:' + launchPort + launchWs);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with foreign profile_dir calls launchImpl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('foreign-profile-launch');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), port + '\n/devtools/browser/abc\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: resolve(tmpdir(), 'foreign-profile-' + Date.now()),
      port,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: '/devtools/browser/abc',
    }));
    let launched = false;
    await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, port + '\n/devtools/browser/relaunch\n');
      return { binary: '/fake/chrome', pid: 1, port, profile: profileDir, portFile };
    }});
    assert.equal(launched, true);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl with foreign adapter_path calls launchImpl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('foreign-adapter-launch');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), port + '\n/devtools/browser/abc\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port,
      host: '127.0.0.1',
      adapter_path: '/tmp/other-adapter.mjs',
      ws_path: '/devtools/browser/abc',
    }));
    let launched = false;
    await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, port + '\n/devtools/browser/relaunch\n');
      return { binary: '/fake/chrome', pid: 1, port, profile: profileDir, portFile };
    }});
    assert.equal(launched, true);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl rejects foreign CDP_PORT_FILE with incompatible_override', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const envDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-env-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const foreign = resolve(envDir, 'DevToolsActivePort');
    process.env.CDP_PORT_FILE = foreign;
    const core = await loadCore('foreign-portfile-reject');
    let launched = false;
    await assert.rejects(
      () => core.getWsUrl({ launchImpl: async () => { launched = true; throw new Error('must not launch'); } }),
      (e) => {
        assert.equal(e.code, 'incompatible_override');
        assert.ok(e.message.includes(foreign), 'message must name the path: ' + e.message);
        return true;
      }
    );
    assert.equal(launched, false);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(envDir, { recursive: true, force: true });
  }
});

test('getWsUrl rejects non-loopback CDP_HOST with incompatible_override', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_PROFILE_DIR;
    process.env.CDP_HOST = '192.168.1.1';
    const core = await loadCore('foreign-host-reject');
    let launched = false;
    await assert.rejects(
      () => core.getWsUrl({ launchImpl: async () => { launched = true; throw new Error('must not launch'); } }),
      (e) => {
        assert.equal(e.code, 'incompatible_override');
        return true;
      }
    );
    assert.equal(launched, false);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl returns live webSocketDebuggerUrl, never stale pin ws_path', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const liveWsUrl = 'ws://127.0.0.1:9222/devtools/browser/LIVE-UUID';
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ Browser: 'Chrome/120.0.0.0', webSocketDebuggerUrl: liveWsUrl }));
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('live-ws-over-stale-pin');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), port + '\n/devtools/browser/STALE-UUID\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: '/devtools/browser/STALE-UUID',
    }));
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => { launched = true; throw new Error('must not launch'); } });
    assert.equal(url, liveWsUrl);
    assert.ok(url.includes('LIVE-UUID'));
    assert.ok(!url.includes('STALE-UUID'));
    assert.equal(launched, false);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('getWsUrl relaunches when the probe response lacks webSocketDebuggerUrl', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-disc-home-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ Browser: 'Chrome/120.0.0.0' }));
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.HOME = homeDir;
    process.env.USERPROFILE = homeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    delete process.env.CDP_PROFILE_DIR;
    const core = await loadCore('missing-ws-url-relaunch');
    const profileDir = resolve(runtimeDir, 'browser-profile');
    mkdirSync(profileDir, { recursive: true });
    writeFileSync(resolve(profileDir, 'DevToolsActivePort'), port + '\n/devtools/browser/abc\n');
    writeFileSync(resolve(runtimeDir, 'browser-pin.json'), JSON.stringify({
      profile_dir: profileDir,
      port,
      host: '127.0.0.1',
      adapter_path: ADAPTER_PATH,
      ws_path: '/devtools/browser/abc',
    }));
    const launchPort = 51995;
    const launchWs = '/devtools/browser/launched-5';
    let launched = false;
    const url = await core.getWsUrl({ launchImpl: async () => {
      launched = true;
      const portFile = resolve(runtimeDir, 'DevToolsActivePort');
      writeFileSync(portFile, launchPort + '\n' + launchWs + '\n');
      return { binary: '/fake/chrome', pid: 9999, port: launchPort, profile: profileDir, portFile };
    }});
    assert.equal(launched, true);
    assert.equal(url, 'ws://127.0.0.1:' + launchPort + launchWs);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});
