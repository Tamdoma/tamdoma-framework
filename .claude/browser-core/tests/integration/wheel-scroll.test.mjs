import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { resolveChromeBinary } from '../../scripts/render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const BROWSER_CORE = resolve(HERE, '..', '..', 'scripts', 'browser-core.mjs');
const CLI_TIMEOUT_MS = 30000;
const PORT_FILE_TIMEOUT_MS = 10000;

/**
 * @param {string} chromeBin
 * @param {string} userDataDir
 * @param {string} homeDir
 */
function launchChrome(chromeBin, userDataDir, homeDir) {
  return spawn(chromeBin, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    '--user-data-dir=' + userDataDir,
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
    'about:blank',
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
      if (lines[0] && lines[1]) return { port: Number(lines[0]) };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error('Timed out waiting for ' + portFile);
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

// Async spawn: the in-process HTTP server must stay responsive while
// browser-core ops (navigate waits for load) run as subprocesses.
/**
 * @param {Record<string, string>} env
 * @param {string[]} args
 */
function bc(env, args) {
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [BROWSER_CORE, ...args], { env });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, CLI_TIMEOUT_MS);
    child.on('error', (e) => { clearTimeout(timer); resolvePromise({ status: 1, stdout, stderr: stderr + String(e) }); });
    child.on('close', (code) => { clearTimeout(timer); resolvePromise({ status: code ?? 1, stdout, stderr }); });
  });
}

/**
 * @param {Record<string, string>} env
 * @param {string[]} args
 */
async function bcOk(env, args) {
  const r = await bc(env, args);
  assert.equal(r.status, 0, 'browser-core ' + args.join(' ') + ' failed: ' + (r.stderr || r.stdout).trim());
  return r.stdout.trim();
}

test('wheel scrolls a tall page in headless Chromium (scrollY changes)', async (t) => {
  let chromeBin;
  try {
    chromeBin = resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-wheel-'));
  const homeDir = resolve(tempDir, 'home');
  // The daemon socket lives under runtimeDir; a TMPDIR-rooted runtime dir can
  // exceed the 107-char sun_path limit, so it roots at a short fixed base.
  const runtimeDir = mkdtempSync(resolve(process.platform === 'win32' ? tmpdir() : '/tmp', 'bc-rt-'));
  const profileDir = resolve(runtimeDir, 'browser-profile');
  mkdirSync(profileDir, { recursive: true });

  const tallPage = '<!doctype html><html><body style="height:5000px"><h1>tall</h1></body></html>';
  const server = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/html' });
    res.end(tallPage);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const url = 'http://127.0.0.1:' + server.address().port + '/';

  const chrome = launchChrome(chromeBin, profileDir, homeDir);
  try {
    const { port } = await waitForPortFile(resolve(profileDir, 'DevToolsActivePort'));
    const env = childEnv(homeDir, runtimeDir);
    const pinned = ['--port', String(port)];

    // The launch tab is foreground; input synthesis requires a foreground tab.
    const list = await bcOk(env, [...pinned, 'list_tabs']);
    const target = list.trim().split(/\s+/)[0];
    await bcOk(env, [...pinned, 'navigate', target, url]);

    const before = await bcOk(env, [...pinned, 'eval', target, 'window.scrollY']);
    assert.equal(Number(before), 0);

    const started = Date.now();
    const wheel = await bc(env, [...pinned, 'wheel', target, '0', '600']);
    const elapsed = Date.now() - started;
    assert.equal(wheel.status, 0, 'wheel failed: ' + (wheel.stderr || wheel.stdout).trim());
    assert.match(wheel.stdout, /Wheel scrolled by \(0, 600\)/);
    assert.ok(elapsed < CLI_TIMEOUT_MS, 'wheel took ' + elapsed + 'ms');

    const after = await bcOk(env, [...pinned, 'eval', target, 'window.scrollY']);
    assert.ok(Number(after) > 0, 'scrollY did not change (got ' + after + ')');

    await bc(env, [...pinned, 'stop']);
  } finally {
    chrome.kill('SIGKILL');
    server.close();
    rmSync(tempDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});
