import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeRenderOptions,
  normalizeTextStyleOptions,
  normalizePdfOptions,
  detectSourceKind,
  renderHtml,
  captureCreative,
  PHASE,
} from '../../scripts/render.mjs';
import { RenderFailedError, BrowserCoreError } from '../../scripts/cdp-core.mjs';

test('PHASE matches the shipped skill phase', () => {
  assert.ok(['C', 'D', 'E'].includes(PHASE), `unexpected PHASE=${PHASE}`);
});

test('normalizeRenderOptions defaults', () => {
  const n = normalizeRenderOptions();
  assert.equal(n.width, 1200);
  assert.equal(n.height, 800);
  assert.equal(n.deviceScaleFactor, 1);
  assert.equal(n.format, 'png');
  assert.equal(n.quality, undefined);
  assert.equal(n.waitForNetworkIdle, true);
  assert.equal(n.waitForFonts, true);
  assert.equal(n.channel, 'chrome');
  assert.equal(n.fullPage, false);
});

test('normalizeTextStyleOptions defaults and validates color scheme', () => {
  assert.equal(normalizeTextStyleOptions().colorScheme, undefined);
  assert.equal(normalizeTextStyleOptions({ colorScheme: 'dark' }).colorScheme, 'dark');
  assert.throws(
    () => normalizeTextStyleOptions({ colorScheme: /** @type {any} */ ('sepia') }),
    (e) => e instanceof RenderFailedError && e.code === 'invalid_options'
  );
});

test('normalizeRenderOptions honors explicit overrides', () => {
  const n = normalizeRenderOptions({
    width: 1080,
    height: 1920,
    deviceScaleFactor: 2,
    format: 'jpeg',
    quality: 75,
    waitForNetworkIdle: false,
    waitForFonts: false,
    timeout: 5000,
    channel: 'msedge',
    fullPage: true,
  });
  assert.equal(n.width, 1080);
  assert.equal(n.height, 1920);
  assert.equal(n.deviceScaleFactor, 2);
  assert.equal(n.format, 'jpeg');
  assert.equal(n.quality, 75);
  assert.equal(n.waitForNetworkIdle, false);
  assert.equal(n.waitForFonts, false);
  assert.equal(n.timeout, 5000);
  assert.equal(n.channel, 'msedge');
  assert.equal(n.fullPage, true);
});

test('normalizeRenderOptions clamps JPEG quality into 0..100', () => {
  const hi = normalizeRenderOptions({ format: 'jpeg', quality: 999 });
  assert.equal(hi.quality, 100);
  const lo = normalizeRenderOptions({ format: 'jpeg', quality: -5 });
  assert.equal(lo.quality, 0);
});

test('normalizeRenderOptions ignores quality when format is png', () => {
  const n = normalizeRenderOptions({ format: 'png', quality: 80 });
  assert.equal(n.quality, undefined);
});

test('normalizeRenderOptions rejects nonpositive viewport', () => {
  assert.throws(() => normalizeRenderOptions({ width: 0, height: 600 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
  assert.throws(() => normalizeRenderOptions({ width: 600, height: -1 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
});

test('normalizeRenderOptions rejects nonpositive deviceScaleFactor', () => {
  assert.throws(() => normalizeRenderOptions({ deviceScaleFactor: 0 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
});

test('normalizePdfOptions defaults', () => {
  const n = normalizePdfOptions();
  assert.equal(n.paperWidth, 8.5);
  assert.equal(n.paperHeight, 11);
  assert.equal(n.marginTop, 0.5);
  assert.equal(n.marginBottom, 0.5);
  assert.equal(n.marginLeft, 0.5);
  assert.equal(n.marginRight, 0.5);
  assert.equal(n.printBackground, true);
  assert.equal(n.preferCSSPageSize, false);
  assert.equal(n.scale, 1);
  assert.equal(n.waitForNetworkIdle, true);
  assert.equal(n.waitForFonts, true);
  assert.equal(n.channel, 'chrome');
});

test('normalizePdfOptions honors explicit overrides', () => {
  const n = normalizePdfOptions({
    paperWidth: 8.27,
    paperHeight: 11.69,
    marginTop: 0.25,
    marginBottom: 0.3,
    marginLeft: 0.35,
    marginRight: 0.4,
    printBackground: false,
    preferCSSPageSize: true,
    scale: 0.85,
    waitForNetworkIdle: false,
    waitForFonts: false,
    timeout: 5000,
    channel: 'msedge',
  });
  assert.equal(n.paperWidth, 8.27);
  assert.equal(n.paperHeight, 11.69);
  assert.equal(n.marginTop, 0.25);
  assert.equal(n.marginBottom, 0.3);
  assert.equal(n.marginLeft, 0.35);
  assert.equal(n.marginRight, 0.4);
  assert.equal(n.printBackground, false);
  assert.equal(n.preferCSSPageSize, true);
  assert.equal(n.scale, 0.85);
  assert.equal(n.waitForNetworkIdle, false);
  assert.equal(n.waitForFonts, false);
  assert.equal(n.timeout, 5000);
  assert.equal(n.channel, 'msedge');
});

test('normalizePdfOptions rejects invalid paper, margins, and scale', () => {
  assert.throws(() => normalizePdfOptions({ paperWidth: 0 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
  assert.throws(() => normalizePdfOptions({ marginTop: -1 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
  assert.throws(() => normalizePdfOptions({ scale: 3 }), (e) =>
    e instanceof RenderFailedError && e.code === 'invalid_options');
});

test('detectSourceKind classifies common source forms', () => {
  assert.equal(detectSourceKind('<html><body></body></html>'), 'html');
  assert.equal(detectSourceKind('https://example.com'), 'url');
  assert.equal(detectSourceKind('HTTP://example.com'), 'url');
  assert.equal(detectSourceKind('file:///tmp/page.html'), 'url');
  assert.equal(detectSourceKind('data:text/html,<p>hi</p>'), 'url');
  assert.equal(detectSourceKind('about:blank'), 'url');
  assert.equal(detectSourceKind('   <div>leading space</div>'), 'html');
});

test('renderHtml rejects empty source without touching Playwright', async () => {
  await assert.rejects(
    () => renderHtml(''),
    (e) => e instanceof RenderFailedError && e.code === 'invalid_options'
  );
  await assert.rejects(
    () => renderHtml(/** @type {any} */ (null)),
    (e) => e instanceof RenderFailedError && e.code === 'invalid_options'
  );
});

test('captureCreative requires exactly one of html|url', async () => {
  await assert.rejects(
    () => captureCreative(/** @type {any} */ ({})),
    (e) => e instanceof RenderFailedError && e.code === 'invalid_options'
  );
  await assert.rejects(
    () => captureCreative(/** @type {any} */ ({ html: '<p>a</p>', url: 'https://x' })),
    (e) => e instanceof RenderFailedError && e.code === 'invalid_options'
  );
});

test('RenderFailedError serializes via toJSON', () => {
  const e = new RenderFailedError('boom', { code: 'chrome_launch_failed', retryable: true, context: { channel: 'chrome' } });
  assert.ok(e instanceof BrowserCoreError);
  const j = e.toJSON();
  assert.equal(j.name, 'RenderFailedError');
  assert.equal(j.code, 'chrome_launch_failed');
  assert.equal(j.retryable, true);
  assert.equal(j.message, 'boom');
  assert.deepEqual(j.context, { channel: 'chrome' });
});

test('render self-check reports chrome discovery status with no playwright field', async () => {
  const { spawnSync } = await import('node:child_process');
  const result = spawnSync(process.execPath, ['../../scripts/render.mjs', '--self-check'], {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8',
  });
  assert.equal(result.status, 0);
  const payload = JSON.parse(result.stdout.trim());
  assert.equal(payload.module, 'render');
  assert.ok(['found', 'not_found'].includes(payload.chrome));
  assert.ok('chromePath' in payload);
  assert.ok(payload.commands.includes('render_pdf'));
  assert.ok(payload.commands.includes('extract_text_style_evidence'));
  assert.ok(!('playwright' in payload));
});

test('extract text style CLI rejects an invalid color scheme before launch', async () => {
  const { spawnSync } = await import('node:child_process');
  const result = spawnSync(process.execPath, [
    '../../scripts/render.mjs',
    'extract_text_style_evidence',
    '<p>text</p>',
    '--color-scheme',
    'sepia',
  ], {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8',
  });
  assert.equal(result.status, 1);
  assert.equal(JSON.parse(result.stderr).code, 'invalid_options');
});

test('render CLI rejects inherited object prototype names as unknown commands', async () => {
  const { spawnSync } = await import('node:child_process');
  for (const command of ['toString', 'constructor']) {
    const result = spawnSync(process.execPath, ['../../scripts/render.mjs', command], {
      cwd: new URL('.', import.meta.url),
      encoding: 'utf8',
    });
    assert.equal(result.status, 2, `${command} should exit with usage status`);
    assert.match(result.stderr, new RegExp(`^unknown command: ${command}\\n`));
    assert.match(result.stderr, /\nUsage:\n/);
  }
});
