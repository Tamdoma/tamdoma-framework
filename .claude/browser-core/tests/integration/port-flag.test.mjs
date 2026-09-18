import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveChromeBinary } from '../../scripts/render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const BROWSER_CORE = resolve(HERE, '..', '..', 'scripts', 'browser-core.mjs');
const CDP_CORE = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');
const CLI_TIMEOUT_MS = 30000;
const PORT_FILE_TIMEOUT_MS = 10000;

function freePort() {
  return new Promise((resolvePromise, reject) => {
    const server = net.createServer();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = /** @type {net.AddressInfo} */ (server.address());
      server.close(() => resolvePromise(port));
    });
  });
}

/**
 * @param {string} chromeBin
 * @param {number} port
 * @param {string} userDataDir
 * @param {string} homeDir
 */
function launchChrome(chromeBin, port, userDataDir, homeDir) {
  return spawn(chromeBin, [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
  ], { env: { ...process.env, HOME: homeDir }, stdio: 'ignore' });
}

/**
 * @param {string} portFile
 * @param {number} [timeoutMs]
 */
async function waitForPortFile(portFile, timeoutMs = PORT_FILE_TIMEOUT_MS) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (lines[0] && lines[1]) return { port: Number(lines[0]), wsPath: lines[1] };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for ${portFile}`);
}

/**
 * @param {number} port
 * @param {number} [timeoutMs]
 */
async function waitForEndpoint(port, timeoutMs = PORT_FILE_TIMEOUT_MS) {
  const url = `http://127.0.0.1:${port}/json/version`;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

/**
 * @param {string} homeDir
 * @param {string} runtimeDir
 */
function childEnv(homeDir, runtimeDir) {
  /** @type {Record<string, string>} */
  const env = {
    ...process.env,
    HOME: homeDir,
    USERPROFILE: homeDir,
    BROWSER_CORE_RUNTIME_DIR: runtimeDir,
    BROWSER_CORE_QUIET: '1',
  };
  delete env.CDP_PORT_FILE;
  delete env.CDP_PROFILE_DIR;
  return env;
}

test('browser-core --port <N> rejects a foreign browser with incompatible_override', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-port-'));
  const homeDir = resolve(tempDir, 'home');
  const foreignProfileDir = resolve(tempDir, 'foreign-profile');
  const runtimeDir = resolve(tempDir, 'runtime');
  const port = await freePort();
  const chrome = launchChrome(chromeBin, port, foreignProfileDir, homeDir);
  try {
    await waitForEndpoint(port);

    const env = childEnv(homeDir, runtimeDir);
    const run = spawnSync(
      process.execPath,
      [BROWSER_CORE, '--port', String(port), 'list_tabs'],
      { encoding: 'utf8', env, timeout: CLI_TIMEOUT_MS }
    );
    assert.notEqual(run.status, 0, run.stderr);
    assert.match(run.stderr, /incompatible_override/);

    assert.ok(!existsSync(resolve(runtimeDir, 'DevToolsActivePort')), 'foreign port must not write runtime DevToolsActivePort');
    assert.ok(!existsSync(resolve(runtimeDir, 'browser-pin.json')), 'foreign port must not write browser-pin.json');

    // rejection has no followup
  } finally {
    chrome.kill('SIGKILL');
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('browser-core --port pins the dedicated-profile browser', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }
  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-port-'));
  const homeDir = resolve(tempDir, 'home');
  const runtimeDir = resolve(tempDir, 'runtime');
  const dedicatedProfileDir = resolve(runtimeDir, 'browser-profile');
  mkdirSync(dedicatedProfileDir, { recursive: true });
  const chrome = launchChrome(chromeBin, 0, dedicatedProfileDir, homeDir);
  const dedicatedPortFile = resolve(dedicatedProfileDir, 'DevToolsActivePort');
  try {
    const { port } = await waitForPortFile(dedicatedPortFile);
    await waitForEndpoint(port);
    const env = childEnv(homeDir, runtimeDir);
    const run = spawnSync(process.execPath, [BROWSER_CORE, '--port', String(port), 'list_tabs'], { encoding: 'utf8', env, timeout: CLI_TIMEOUT_MS });
    assert.equal(run.status, 0, run.stderr);
    const runtimePortFile = resolve(runtimeDir, 'DevToolsActivePort');
    assert.ok(existsSync(runtimePortFile), 'runtime port missing');
    const portLines = readFileSync(runtimePortFile, 'utf8').trim().split('\n');
    assert.equal(portLines[0], String(port));
    assert.ok(portLines[1].startsWith('/devtools/browser/'));
    const pinFile = resolve(runtimeDir, 'browser-pin.json');
    assert.ok(existsSync(pinFile), 'pin missing');
    const pin = JSON.parse(readFileSync(pinFile, 'utf8'));
    assert.equal(pin.profile_dir, dedicatedProfileDir);
    const followup = spawnSync(process.execPath, [CDP_CORE, 'list'], { encoding: 'utf8', env, timeout: CLI_TIMEOUT_MS });
    assert.equal(followup.status, 0, followup.stderr);
  } finally {
    chrome.kill('SIGKILL');
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('cdp-core list rejects CDP_PORT_FILE pointing at a foreign browser', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-portfile-'));
  const homeDir = resolve(tempDir, 'home');
  const foreignProfileDir = resolve(tempDir, 'foreign-profile');
  const runtimeDir = resolve(tempDir, 'runtime');
  const chrome = launchChrome(chromeBin, 0, foreignProfileDir, homeDir);
  try {
    const portFile = resolve(foreignProfileDir, 'DevToolsActivePort');
    await waitForPortFile(portFile);

    const run = spawnSync(
      process.execPath,
      [CDP_CORE, 'list'],
      {
        encoding: 'utf8',
        env: { ...childEnv(homeDir, runtimeDir), CDP_PORT_FILE: portFile },
        timeout: CLI_TIMEOUT_MS,
      }
    );
    assert.notEqual(run.status, 0, run.stderr);
    assert.match(run.stderr, /incompatible_override/);
    assert.ok(!existsSync(resolve(runtimeDir, 'DevToolsActivePort')), 'foreign CDP_PORT_FILE must not write runtime DevToolsActivePort');
    assert.ok(!existsSync(resolve(runtimeDir, 'browser-pin.json')), 'foreign CDP_PORT_FILE must not write browser-pin.json');
  } finally {
    chrome.kill('SIGKILL');
    rmSync(tempDir, { recursive: true, force: true });
  }
});
