import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

function startFakeStopDaemon(runtimeDir, targetId, response) {
  writeOwnerRecord(runtimeDir, targetId);
  const requests = [];
  const server = net.createServer((conn) => {
    let buf = '';
    conn.on('data', (chunk) => {
      buf += chunk.toString();
      const idx = buf.indexOf('\n');
      if (idx === -1) return;
      const request = JSON.parse(buf.slice(0, idx));
      requests.push(request);
      conn.write(JSON.stringify({ ...response, id: request.id }) + '\n');
      conn.end();
    });
  });
  return new Promise((resolvePromise, reject) => {
    server.on('error', reject);
    server.listen(socketPath(runtimeDir, targetId), () => resolvePromise({ server, requests }));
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

test('stop exits cleanly when the daemon reports success', async () => {
  const homeDir = mkdtempSync(resolve(tmpdir(), 'browser-core-stop-'));
  const runtimeDir = makeRuntimeDir();
  const targetId = 'STOP1234ABCDEF90';
  writePagesCache(runtimeDir, targetId);
  const { server, requests } = await startFakeStopDaemon(runtimeDir, targetId, {
    ok: true,
    result: '',
    stopAfter: true,
  });
  try {
    const result = await runCli(['stop'], childEnv(homeDir, runtimeDir));
    assert.equal(result.code, 0);
    assert.equal(requests.length, 1);
    assert.equal(requests[0].cmd, 'stop');
    assert.equal(result.stderr, '');
  } finally {
    server.close();
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('stop surfaces the documented aggregated failure envelope from the daemon', async () => {
  const homeDir = mkdtempSync(resolve(tmpdir(), 'browser-core-stop-'));
  const runtimeDir = makeRuntimeDir();
  const targetId = 'STOPFAILABCDEF12';
  writePagesCache(runtimeDir, targetId);
  const errorJson = {
    failures: [
      { surface: 'geolocation', source_action: 'set_geolocation', underlying: 'geo cleanup failed' },
      { surface: 'user_agent', source_action: 'set_user_agent', underlying: 'ua cleanup failed' },
    ],
  };
  const { server } = await startFakeStopDaemon(runtimeDir, targetId, {
    ok: false,
    error: 'cleanup failed for geolocation (set_geolocation): geo cleanup failed; cleanup failed for user_agent (set_user_agent): ua cleanup failed',
    errorJson,
    stopAfter: true,
  });
  try {
    const result = await runCli(['stop'], childEnv(homeDir, runtimeDir));
    assert.equal(result.code, 1);
    assert.match(result.stderr, /Error: cleanup failed for geolocation \(set_geolocation\): geo cleanup failed; cleanup failed for user_agent \(set_user_agent\): ua cleanup failed/);
    assert.match(result.stderr, /"surface":"geolocation"/);
    assert.match(result.stderr, /"surface":"user_agent"/);
  } finally {
    server.close();
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});

test('stop preserves timeout failure entries surfaced by the daemon', async () => {
  const homeDir = mkdtempSync(resolve(tmpdir(), 'browser-core-stop-'));
  const runtimeDir = makeRuntimeDir();
  const targetId = 'STOPTIMEABCDEF34';
  writePagesCache(runtimeDir, targetId);
  const { server } = await startFakeStopDaemon(runtimeDir, targetId, {
    ok: false,
    error: 'cleanup failed for <timeout> (stop): drain exceeded 2s timeout',
    errorJson: {
      failures: [
        {
          surface: '<timeout>',
          source_action: 'stop',
          underlying: 'drain exceeded 2s timeout',
        },
      ],
    },
    stopAfter: true,
  });
  try {
    const result = await runCli(['stop'], childEnv(homeDir, runtimeDir));
    assert.equal(result.code, 1);
    assert.match(result.stderr, /cleanup failed for <timeout> \(stop\): drain exceeded 2s timeout/);
    assert.match(result.stderr, /"surface":"<timeout>"/);
    assert.match(result.stderr, /"source_action":"stop"/);
  } finally {
    server.close();
    rmSync(homeDir, { recursive: true, force: true });
    rmSync(runtimeDir, { recursive: true, force: true });
  }
});
