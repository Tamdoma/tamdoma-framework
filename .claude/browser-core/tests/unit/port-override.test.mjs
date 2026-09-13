import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import http from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync, statSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const CDP_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');
const ADAPTER_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'browser-core.mjs');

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

const VERSION_BODY = JSON.stringify({
  Browser: 'Chrome/120.0.0.0',
  webSocketDebuggerUrl: 'ws://127.0.0.1:9222/devtools/browser/fake-ws-path?x=1',
});

// ---------------------------------------------------------------------------
// Discovery order
// ---------------------------------------------------------------------------

test('runtime DevToolsActivePort is discovered when CDP_PORT_FILE is unset', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-home-'));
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
    const core = await loadCore('rt-discovery');
    writeFileSync(resolve(runtimeDir, 'DevToolsActivePort'), port + '\n/devtools/browser/rt-1\n');
    assert.equal(await core.getWsUrl(), 'ws://127.0.0.1:' + port + '/devtools/browser/rt-1');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

test('CDP_PORT_FILE env wins over runtime DevToolsActivePort', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const envDir = mkdtempSync(resolve(tmpdir(), 'bc-port-env-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    delete process.env.CDP_HOST;
    const core = await loadCore('env-wins');
    writeFileSync(resolve(runtimeDir, 'DevToolsActivePort'), '11111\n/devtools/browser/rt\n');
    const envFile = resolve(envDir, 'DevToolsActivePort');
    writeFileSync(envFile, port + '\n/devtools/browser/env\n');
    process.env.CDP_PORT_FILE = envFile;
    assert.equal(await core.getWsUrl(), 'ws://127.0.0.1:' + port + '/devtools/browser/env');
    const paths = core.devToolsCandidatePaths();
    assert.equal(paths[0], envFile);
    assert.equal(paths[1], resolve(runtimeDir, 'DevToolsActivePort'));
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(envDir, { recursive: true, force: true });
  }
});

test('runtime DevToolsActivePort precedes profile paths in candidates', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const homeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-home-'));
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
    const core = await loadCore('rt-before-profile');
    // A fake profile port file that would win if the runtime entry were absent.
    const profileFile = resolve(homeDir, '.config', 'google-chrome', 'DevToolsActivePort');
    writeFileSync(resolve(runtimeDir, 'DevToolsActivePort'), port + '\n/devtools/browser/rt\n');
    mkdirSync(dirname(profileFile), { recursive: true });
    writeFileSync(profileFile, '44444\n/devtools/browser/profile\n');
    assert.equal(await core.getWsUrl(), 'ws://127.0.0.1:' + port + '/devtools/browser/rt');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
    rmSync(homeDir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// applyPortOverride
// ---------------------------------------------------------------------------

test('applyPortOverride writes runtime port file and pins CDP_PORT_FILE', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const { server, port } = await startStub((req, res) => {
    assert.equal(req.url, '/json/version');
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    delete process.env.CDP_PORT_FILE;
    delete process.env.CDP_HOST;
    const core = await loadCore('apply-ok');
    const portFile = await core.applyPortOverride(port);
    const expected = resolve(runtimeDir, 'DevToolsActivePort');
    assert.equal(portFile, expected);
    assert.equal(process.env.CDP_PORT_FILE, expected);
    assert.equal(
      readFileSync(expected, 'utf8'),
      port + '\n/devtools/browser/fake-ws-path?x=1\n'
    );
    if (process.platform !== 'win32') {
      assert.equal(statSync(expected).mode & 0o777, 0o600);
    }
    // getWsUrl now resolves through the written file.
    assert.equal(await core.getWsUrl(), 'ws://127.0.0.1:' + port + '/devtools/browser/fake-ws-path?x=1');
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('applyPortOverride honors CDP_HOST for the version fetch', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(VERSION_BODY);
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    process.env.CDP_HOST = 'localhost';
    const core = await loadCore('apply-host');
    const portFile = await core.applyPortOverride(port);
    assert.equal(portFile, resolve(runtimeDir, 'DevToolsActivePort'));
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('applyPortOverride rejects with port_unreachable on a closed port', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  // Grab an ephemeral port then close it so nothing listens.
  const { server, port } = await startStub((req, res) => res.end());
  await new Promise((r) => server.close(r));
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    delete process.env.CDP_PORT_FILE;
    const core = await loadCore('apply-closed');
    await assert.rejects(
      () => core.applyPortOverride(port),
      /** @param {import('../../scripts/cdp-core.mjs').BrowserCoreError} e */ (e) => {
        assert.equal(e.name, 'BrowserCoreError');
        assert.equal(e.code, 'port_unreachable');
        assert.equal(e.retryable, true);
        assert.equal(e.context.port, port);
        assert.equal(typeof e.context.host, 'string');
        assert.equal(typeof e.context.reason, 'string');
        return true;
      }
    );
    assert.equal(existsSync(resolve(runtimeDir, 'DevToolsActivePort')), false);
  } finally {
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('applyPortOverride rejects with port_unreachable on non-2xx', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(500);
    res.end('nope');
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    const core = await loadCore('apply-500');
    await assert.rejects(
      () => core.applyPortOverride(port),
      /** @param {import('../../scripts/cdp-core.mjs').BrowserCoreError} e */ (e) => e.code === 'port_unreachable' && e.retryable === true
    );
    assert.equal(existsSync(resolve(runtimeDir, 'DevToolsActivePort')), false);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('applyPortOverride rejects with invalid_version_response when webSocketDebuggerUrl is missing', async () => {
  const saved = saveEnv();
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-rt-'));
  const { server, port } = await startStub((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json' });
    res.end('{}');
  });
  try {
    process.env.BROWSER_CORE_RUNTIME_DIR = runtimeDir;
    const core = await loadCore('apply-badjson');
    await assert.rejects(
      () => core.applyPortOverride(port),
      /** @param {import('../../scripts/cdp-core.mjs').BrowserCoreError} e */ (e) => e.code === 'invalid_version_response' && e.retryable === false
    );
    assert.equal(existsSync(resolve(runtimeDir, 'DevToolsActivePort')), false);
  } finally {
    server.close();
    restoreEnv(saved);
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

// ---------------------------------------------------------------------------
// CLI rejections
// ---------------------------------------------------------------------------

const CLI_RUNTIME_DIR = mkdtempSync(resolve(tmpdir(), 'bc-port-cli-'));
after(() => rmSync(CLI_RUNTIME_DIR, { recursive: true, force: true }));

function cliEnv() {
  return {
    ...process.env,
    BROWSER_CORE_QUIET: '1',
    BROWSER_CORE_RUNTIME_DIR: CLI_RUNTIME_DIR,
  };
}

test('cdp-core rejects invalid --port values without fetching', () => {
  for (const args of [['--port', 'abc', 'list'], ['--port', '99999', 'list'], ['--port', '0', 'list'], ['--port']]) {
    const r = spawnSync(process.execPath, [CDP_SCRIPT, ...args], { encoding: 'utf8', env: cliEnv() });
    assert.equal(r.status, 1, JSON.stringify(args));
    assert.match(r.stderr, /--port requires an integer port/, JSON.stringify(args));
  }
});

test('cdp-core rejects --port on stop and meta commands', () => {
  for (const cmd of ['stop', '--self-check', '--help', '--version', 'help']) {
    const r = spawnSync(process.execPath, [CDP_SCRIPT, '--port', '9222', cmd], { encoding: 'utf8', env: cliEnv() });
    assert.equal(r.status, 1, cmd);
    assert.match(r.stderr, /--port cannot be used with/, cmd);
  }
});

test('cdp-core rejects --port on unknown commands before fetching', () => {
  const runtimeDir = mkdtempSync(resolve(tmpdir(), 'bc-port-bogus-'));
  try {
    const r = spawnSync(process.execPath, [CDP_SCRIPT, '--port', '1', 'bogus_cmd'], {
      encoding: 'utf8',
      env: { ...cliEnv(), BROWSER_CORE_RUNTIME_DIR: runtimeDir },
    });
    assert.equal(r.status, 1);
    assert.match(r.stderr, /--port cannot be used with bogus_cmd/);
    assert.equal(existsSync(resolve(runtimeDir, 'DevToolsActivePort')), false);
  } finally {
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('adapter prints the BrowserCoreError JSON envelope on --port failure', () => {
  const r = spawnSync(process.execPath, [ADAPTER_SCRIPT, '--port', '1', 'list_tabs'], {
    encoding: 'utf8',
    env: cliEnv(),
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Error: /);
  const envelope = r.stderr
    .trim()
    .split('\n')
    .map((line) => {
      try { return JSON.parse(line); } catch { return null; }
    })
    .find((entry) => entry !== null && entry.code === 'port_unreachable');
  assert.ok(envelope, `expected JSON error envelope on stderr, got: ${r.stderr}`);
  assert.equal(envelope.name, 'BrowserCoreError');
  assert.equal(envelope.retryable, true);
});

test('adapter rejects --port on render bindings, stop, and meta commands', () => {
  for (const cmd of ['render_html', 'capture_creative', 'render_pdf', 'extract_text_style_evidence', 'stop', '--self-check', '--help', '--version']) {
    const r = spawnSync(process.execPath, [ADAPTER_SCRIPT, '--port', '9222', cmd], { encoding: 'utf8', env: cliEnv() });
    assert.equal(r.status, 2, cmd);
    assert.match(r.stderr, /--port cannot be used with/, cmd);
  }
});

test('adapter rejects invalid --port values', () => {
  for (const args of [['--port', 'abc', 'list_tabs'], ['--port', '99999', 'list_tabs'], ['--port']]) {
    const r = spawnSync(process.execPath, [ADAPTER_SCRIPT, ...args], { encoding: 'utf8', env: cliEnv() });
    assert.equal(r.status, 2, JSON.stringify(args));
    assert.match(r.stderr, /--port requires an integer port/, JSON.stringify(args));
  }
});
