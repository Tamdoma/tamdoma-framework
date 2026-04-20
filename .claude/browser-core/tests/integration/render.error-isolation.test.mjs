import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { renderHtml } from '../../scripts/render.mjs';
import {
  ActionFailedError,
  CDP,
  CDPProtocolError,
  ChromeNotFoundError,
  ConnectionRefusedError,
  RenderFailedError,
  WebSocketDroppedError,
} from '../../scripts/cdp-core.mjs';

function resolveInvalidChromeBinary() {
  if (process.platform !== 'win32') return '/bin/false';
  const fallback = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe');
  const candidate = process.env.ComSpec ?? fallback;
  if (!existsSync(candidate)) {
    throw new Error(`Unable to resolve invalid Windows Chrome override: ${candidate}`);
  }
  return candidate;
}

function assertWrappedRenderFailure(err, expectedCode, expectedUnderlyingClass) {
  assert.ok(err instanceof RenderFailedError);
  assert.equal(err.name, 'RenderFailedError');
  assert.equal(err.code, expectedCode);
  assert.ok(!(err instanceof CDPProtocolError));
  assert.ok(!(err instanceof WebSocketDroppedError));
  assert.ok(!(err instanceof ConnectionRefusedError));
  assert.ok(!(err instanceof ActionFailedError));
  assert.ok(!(err instanceof ChromeNotFoundError));
  assert.ok(err.context.underlying);
  assert.equal(err.context.underlying.class, expectedUnderlyingClass);
  return true;
}

test('renderHtml rewraps launch failures as RenderFailedError', async () => {
  const invalidChrome = resolveInvalidChromeBinary();
  const previousChromePath = process.env.CHROME_PATH;
  process.env.CHROME_PATH = invalidChrome;
  const previousQuiet = process.env.BROWSER_CORE_QUIET;
  process.env.BROWSER_CORE_QUIET = '1';
  try {
    await assert.rejects(
      () => renderHtml('<!doctype html><html><body>boom</body></html>', {
        waitForFonts: false,
        waitForNetworkIdle: false,
      }),
      (err) => assertWrappedRenderFailure(err, 'chrome_launch_failed', 'Error')
    );
  } finally {
    if (previousChromePath === undefined) delete process.env.CHROME_PATH;
    else process.env.CHROME_PATH = previousChromePath;
    if (previousQuiet === undefined) delete process.env.BROWSER_CORE_QUIET;
    else process.env.BROWSER_CORE_QUIET = previousQuiet;
  }
});

test('renderHtml rewraps post-attach CDP failures as RenderFailedError', async (t) => {
  try {
    resolveInvalidChromeBinary();
  } catch (err) {
    t.skip(/** @type {Error} */ (err).message);
    return;
  }

  const { resolveChromeBinary } = await import('../../scripts/render.mjs');
  try {
    resolveChromeBinary();
  } catch {
    t.skip('Chrome binary not available on this host');
    return;
  }

  const originalSend = CDP.prototype.send;
  const previousQuiet = process.env.BROWSER_CORE_QUIET;
  process.env.BROWSER_CORE_QUIET = '1';
  CDP.prototype.send = function patchedSend(method, params = {}, sessionId) {
    if (method === 'Page.captureScreenshot') {
      return Promise.reject(new CDPProtocolError({
        method,
        chrome_error: 'injected post-attach failure',
      }));
    }
    return originalSend.call(this, method, params, sessionId);
  };
  try {
    await assert.rejects(
      () => renderHtml('<!doctype html><html><body>boom</body></html>', {
        waitForFonts: false,
        waitForNetworkIdle: false,
      }),
      (err) => assertWrappedRenderFailure(err, 'screenshot_failed', 'CDPProtocolError')
    );
  } finally {
    CDP.prototype.send = originalSend;
    if (previousQuiet === undefined) delete process.env.BROWSER_CORE_QUIET;
    else process.env.BROWSER_CORE_QUIET = previousQuiet;
  }
});
