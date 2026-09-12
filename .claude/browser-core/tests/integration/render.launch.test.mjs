import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { renderHtml, resolveChromeBinary } from '../../scripts/render.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const RENDER_SCRIPT = resolve(HERE, '..', '..', 'scripts', 'render.mjs');

test('renderHtml launches Chrome and renders a tiny smoke page', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const result = await renderHtml('<!doctype html><html><body style="margin:0;background:#0af"></body></html>', {
    width: 160,
    height: 90,
    waitForFonts: false,
    waitForNetworkIdle: false,
  });
  assert.equal(result.width, 160);
  assert.equal(result.height, 90);
  assert.ok(result.buffer.length > 100);
});

test('render CLI preserves observable NDJSON field names', (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const tempDir = mkdtempSync(resolve(tmpdir(), 'browser-core-observable-'));
  const outputPath = resolve(tempDir, 'render-observable.png');
  const run = spawnSync(
    process.execPath,
    [RENDER_SCRIPT, 'render_html', '-', '--width', '64', '--height', '64', '--output', outputPath],
    {
      input: '<!doctype html><html><body style="margin:0;background:#0af"></body></html>',
      encoding: 'utf8',
      env: { ...process.env, BROWSER_CORE_QUIET: '0' },
    }
  );
  try {
    assert.equal(run.status, 0);
    const lines = run.stderr
      .trim()
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => JSON.parse(line));
    assert.equal(lines.length, 2);
    assert.deepEqual(Object.keys(lines[0]), [
      'ts',
      'skill',
      'event',
      'sourceKind',
      'channel',
      'width',
      'height',
      'deviceScaleFactor',
      'format',
    ]);
    assert.deepEqual(Object.keys(lines[1]), [
      'ts',
      'skill',
      'event',
      'durationMs',
      'bytes',
      'width',
      'height',
    ]);
  } finally {
    rmSync(tempDir, { recursive: true, force: true });
  }
});
