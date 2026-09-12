import { test } from 'node:test';
import assert from 'node:assert/strict';

import { renderHtml, captureCreative, resolveChromeBinary } from '../../scripts/render.mjs';

let harness = null;
try {
  harness = await import('../helpers/render-harness.mjs');
} catch (err) {
  if (!(err instanceof Error && err.message.includes('Unable to locate parity fixtures'))) {
    throw err;
  }
  test('render pipeline fixtures', (t) => {
    t.skip('parity fixtures not present in this checkout');
  });
}
const it = harness === null ? () => {} : test;
const {
  withParityServer,
  loadParityFixture,
  readImageSize,
} = harness ?? {};

test('harness import failure is only the fixture-resolution error', async () => {
  // The skip above is gated on this exact message; any other import failure
  // (missing pixelmatch/pngjs, syntax error) must propagate and fail the file.
  if (harness !== null) return;
  await assert.rejects(
    () => import('../helpers/render-harness.mjs'),
    /Unable to locate parity fixtures/
  );
});

it('renderHtml preserves PNG viewport dimensions for html input', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const { buffer } = await renderHtml('<!doctype html><html><body style="margin:0;background:#0af"></body></html>', {
    width: 640,
    height: 360,
    deviceScaleFactor: 1,
    format: 'png',
    waitForFonts: false,
    waitForNetworkIdle: false,
  });
  const size = readImageSize(buffer, 'png');
  assert.deepEqual(size, { width: 640, height: 360 });
});

it('renderHtml supports URL fixtures through the local parity server', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  await withParityServer(async (baseUrl) => {
    const fixture = loadParityFixture('url-static', baseUrl);
    const result = await renderHtml(fixture.source, {
      ...fixture.options,
      sourceKind: fixture.sourceKind,
    });
    const size = readImageSize(result.buffer, fixture.options.format);
    assert.equal(size.width, 1440);
    assert.equal(size.height, 900);
  });
});

it('full-page capture produces content-height output beyond the viewport', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  process.env.BROWSER_CORE_QUIET = '1';
  const fixture = loadParityFixture('fullpage-long', 'http://127.0.0.1');
  const result = await renderHtml(fixture.source, {
    ...fixture.options,
    sourceKind: fixture.sourceKind,
  });
  const size = readImageSize(result.buffer, 'png');
  assert.equal(size.width, 1440);
  assert.ok(size.height > 3000, `expected full-page height > 3000, got ${size.height}`);
});

it('captureCreative writes to disk and reports exact dimensions', async (t) => {
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const { mkdtempSync, readFileSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { resolve: pathResolve } = await import('node:path');

  process.env.BROWSER_CORE_QUIET = '1';
  const dir = mkdtempSync(pathResolve(tmpdir(), 'browser-core-render-'));
  const output = pathResolve(dir, 'creative.png');
  try {
    const result = await captureCreative({
      html: '<!doctype html><html><body style="margin:0;background:#1b9aaa"></body></html>',
      output,
      width: 1080,
      height: 1080,
      format: 'png',
      waitForFonts: false,
      waitForNetworkIdle: false,
    });
    assert.equal(result.output, output);
    assert.equal(result.width, 1080);
    assert.equal(result.height, 1080);
    const onDisk = readFileSync(output);
    const size = readImageSize(onDisk, 'png');
    assert.deepEqual(size, { width: 1080, height: 1080 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
