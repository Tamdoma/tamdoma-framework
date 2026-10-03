import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
import net from 'node:net';
import { tmpdir } from 'node:os';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SCRIPT = resolve(HERE, '..', '..', 'scripts', 'cdp-core.mjs');

// Socket paths must stay well under the 107-char sun_path limit even when
// TMPDIR is long, so the runtime dir roots at a short fixed base.
function makeRuntimeDir() {
  const base = process.platform === 'win32' ? tmpdir() : '/tmp';
  return mkdtempSync(resolve(base, 'bc-rt-'));
}

function socketPath(runtimeDir, targetId) {
  return process.platform === 'win32'
    ? `\\\\.\\pipe\\browser-core-${targetId}`
    : resolve(runtimeDir, `browser-core-${targetId}.sock`);
}

function writePagesCache(runtimeDir, targetId) {
  mkdirSync(runtimeDir, { recursive: true });
  writeFileSync(resolve(runtimeDir, 'pages.json'), JSON.stringify([{ targetId }]));
}

function writeOwnerRecord(runtimeDir, targetId) {
  mkdirSync(runtimeDir, { recursive: true });
  writeFileSync(
    resolve(runtimeDir, `browser-core-${targetId}.owner.json`),
    JSON.stringify({ adapter_path: SCRIPT, pid: process.pid, started_at: new Date().toISOString() })
  );
}

function childEnv(homeDir, runtimeDir) {
  return {
    ...process.env,
    HOME: homeDir,
    USERPROFILE: homeDir,
    BROWSER_CORE_RUNTIME_DIR: runtimeDir,
    BROWSER_CORE_QUIET: '1',
  };
}

function startFakeDaemon(runtimeDir, targetId, handler) {
  writeOwnerRecord(runtimeDir, targetId);
  const server = net.createServer((conn) => {
    let buf = '';
    conn.on('data', (chunk) => {
      buf += chunk.toString();
      const idx = buf.indexOf('\n');
      if (idx === -1) return;
      const request = JSON.parse(buf.slice(0, idx));
      Promise.resolve(handler(request))
        .then((response) => {
          conn.write(JSON.stringify({ ...response, id: request.id }) + '\n');
          conn.end();
        });
    });
  });
  return new Promise((resolvePromise, reject) => {
    server.on('error', reject);
    server.listen(socketPath(runtimeDir, targetId), () => resolvePromise(server));
  });
}

function runCli(args, env) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], {
      env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      resolvePromise({ code, stdout, stderr });
    });
  });
}

test('cdp-core --help lists the new override commands', () => {
  const result = spawnSync(process.execPath, [SCRIPT, '--help'], { encoding: 'utf8' });
  assert.equal(result.status, 0);
  assert.match(result.stdout, /set_viewport <target> <width> <height> \[dpr] \[mobile]/);
  assert.match(result.stdout, /set_user_agent <target> <user-agent-string>/);
  assert.match(result.stdout, /emulate_device <target> <device-spec>/);
});

test('new override commands are treated as target-scoped commands', () => {
  for (const cmd of ['set_viewport', 'set_user_agent', 'emulate_device']) {
    const result = spawnSync(process.execPath, [SCRIPT, cmd], { encoding: 'utf8' });
    assert.notEqual(result.status, 0, cmd);
    assert.match(result.stderr, /target ID required/, cmd);
    assert.doesNotMatch(result.stderr, /Unknown command/, cmd);
  }
});

test('set_user_agent dispatches the joined user-agent string to the daemon', async () => {
  const homeDir = mkdtempSync(resolve(tmpdir(), 'browser-core-cli-'));
  const runtimeDir = makeRuntimeDir();
  const targetId = 'ABCDEF1234567890';
  /** @type {Array<{ id: number, cmd: string, args: unknown[] }>} */
  const requests = [];
  writePagesCache(runtimeDir, targetId);
  const server = await startFakeDaemon(runtimeDir, targetId, (request) => {
    requests.push(request);
    return { ok: true, result: 'ok' };
  });
  try {
    const result = await runCli(
      ['set_user_agent', targetId.slice(0, 8), 'Mozilla/5.0 Example UA'],
      childEnv(homeDir, runtimeDir)
    );
    assert.equal(result.code, 0);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].cmd, 'set_user_agent');
    assert.deepEqual(requests[0].args, ['Mozilla/5.0 Example UA']);
  } finally {
    server.close();
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('cdp-core.mjs contains no stale Allow approval strings', () => {
  const src = readFileSync(SCRIPT, 'utf8');
  assert.ok(!src.includes('Allow debugging'), 'stale Allow debugging literal remains');
  assert.ok(!src.includes('click Allow'), 'stale click Allow literal remains');
});

test('emulate_device dispatches the raw device JSON string to the daemon', async () => {
  const homeDir = mkdtempSync(resolve(tmpdir(), 'browser-core-cli-'));
  const runtimeDir = makeRuntimeDir();
  const targetId = '12345678ABCDEF90';
  const deviceSpec = JSON.stringify({
    width: 390,
    height: 844,
    deviceScaleFactor: 3,
    mobile: true,
    userAgent: 'Mozilla/5.0 Mobile Example',
    touch: true,
    maxTouchPoints: 5,
  });
  /** @type {Array<{ id: number, cmd: string, args: unknown[] }>} */
  const requests = [];
  writePagesCache(runtimeDir, targetId);
  const server = await startFakeDaemon(runtimeDir, targetId, (request) => {
    requests.push(request);
    return { ok: true, result: 'ok' };
  });
  try {
    const result = await runCli(
      ['emulate_device', targetId.slice(0, 8), deviceSpec],
      childEnv(homeDir, runtimeDir)
    );
    assert.equal(result.code, 0);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].cmd, 'emulate_device');
    assert.deepEqual(requests[0].args, [deviceSpec]);
  } finally {
    server.close();
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});
