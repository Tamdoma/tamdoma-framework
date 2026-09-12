import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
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
  return env;
}

test('browser-core --port <N> list_tabs writes runtime DevToolsActivePort', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-port-'));
  const homeDir = resolve(tempDir, 'home');
  const userDataDir = resolve(tempDir, 'profile');
  const runtimeDir = resolve(tempDir, 'runtime');
  const port = await freePort();
  const chrome = launchChrome(chromeBin, port, userDataDir, homeDir);
  try {
    await waitForEndpoint(port);

    const env = childEnv(homeDir, runtimeDir);
    const run = spawnSync(
      process.execPath,
      [BROWSER_CORE, '--port', String(port), 'list_tabs'],
      { encoding: 'utf8', env, timeout: CLI_TIMEOUT_MS }
    );
    assert.equal(run.status, 0, run.stderr);

    const runtimePortFile = resolve(runtimeDir, 'DevToolsActivePort');
    assert.ok(existsSync(runtimePortFile), 'runtime DevToolsActivePort missing');
    const lines = readFileSync(runtimePortFile, 'utf8').trim().split(/\r?\n/);
    assert.equal(lines[0], String(port));
    assert.match(lines[1], /^\/devtools\/browser\//);

    const followup = spawnSync(
      process.execPath,
      [CDP_CORE, 'list'],
      { encoding: 'utf8', env, timeout: CLI_TIMEOUT_MS }
    );
    assert.equal(followup.status, 0, followup.stderr);
  } finally {
    chrome.kill('SIGKILL');
    rmSync(tempDir, { recursive: true, force: true });
  }
});

test('cdp-core list connects via CDP_PORT_FILE when Chrome picks the port', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-portfile-'));
  const homeDir = resolve(tempDir, 'home');
  const userDataDir = resolve(tempDir, 'profile');
  const runtimeDir = resolve(tempDir, 'runtime');
  const chrome = launchChrome(chromeBin, 0, userDataDir, homeDir);
  try {
    const portFile = resolve(userDataDir, 'DevToolsActivePort');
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
    assert.equal(run.status, 0, run.stderr);
  } finally {
    chrome.kill('SIGKILL');
    rmSync(tempDir, { recursive: true, force: true });
  }
});
