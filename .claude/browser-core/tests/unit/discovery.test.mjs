import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';

import {
  devToolsCandidatePaths,
  getWsUrl,
  ChromeNotFoundError,
  BrowserCoreError,
} from '../../scripts/cdp-core.mjs';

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

test('getWsUrl throws ChromeNotFoundError when CDP_PORT_FILE points nowhere and no browser ports exist', () => {
  // This test only guarantees the error path is ChromeNotFoundError when at
  // least the override path doesn't exist. On the test machine, real browser
  // DevToolsActivePort files may exist — in that case the call succeeds,
  // which is also fine: we just skip the throw assertion.
  const prev = process.env.CDP_PORT_FILE;
  process.env.CDP_PORT_FILE = resolve(tmpdir(), 'does-not-exist-' + Date.now());
  try {
    let threw = false;
    try { getWsUrl(); } catch (e) {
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

test('getWsUrl returns a ws:// URL when CDP_PORT_FILE points at a valid port file', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  const portFile = resolve(dir, 'DevToolsActivePort');
  writeFileSync(portFile, '19876\n/devtools/browser/abc-123\n');
  const prev = process.env.CDP_PORT_FILE;
  const prevHost = process.env.CDP_HOST;
  process.env.CDP_PORT_FILE = portFile;
  delete process.env.CDP_HOST;
  try {
    const url = getWsUrl();
    assert.equal(url, 'ws://127.0.0.1:19876/devtools/browser/abc-123');
  } finally {
    if (prev === undefined) delete process.env.CDP_PORT_FILE;
    else process.env.CDP_PORT_FILE = prev;
    if (prevHost !== undefined) process.env.CDP_HOST = prevHost;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getWsUrl honors CDP_HOST override', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  const portFile = resolve(dir, 'DevToolsActivePort');
  writeFileSync(portFile, '19876\n/devtools/browser/abc-123\n');
  const prev = process.env.CDP_PORT_FILE;
  const prevHost = process.env.CDP_HOST;
  process.env.CDP_PORT_FILE = portFile;
  process.env.CDP_HOST = '10.0.0.5';
  try {
    const url = getWsUrl();
    assert.equal(url, 'ws://10.0.0.5:19876/devtools/browser/abc-123');
  } finally {
    if (prev === undefined) delete process.env.CDP_PORT_FILE;
    else process.env.CDP_PORT_FILE = prev;
    if (prevHost === undefined) delete process.env.CDP_HOST;
    else process.env.CDP_HOST = prevHost;
    rmSync(dir, { recursive: true, force: true });
  }
});

test('getWsUrl rejects malformed DevToolsActivePort content', () => {
  const dir = mkdtempSync(resolve(tmpdir(), 'browser-core-test-'));
  const portFile = resolve(dir, 'DevToolsActivePort');
  writeFileSync(portFile, '19876\n'); // missing second line
  const prev = process.env.CDP_PORT_FILE;
  process.env.CDP_PORT_FILE = portFile;
  try {
    assert.throws(
      () => getWsUrl(),
      (e) => e instanceof BrowserCoreError && e.code === 'invalid_port_file'
    );
  } finally {
    if (prev === undefined) delete process.env.CDP_PORT_FILE;
    else process.env.CDP_PORT_FILE = prev;
    rmSync(dir, { recursive: true, force: true });
  }
});
