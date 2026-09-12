#!/usr/bin/env node
/**
 * browser-core: internal CDP render path.
 *
 * Synthetic HTML/CSS rendering at exact viewport dimensions, plus creative/
 * asset capture. Kept internal to browser-core: the framework sees one
 * capability with operations like `render_html` and `capture_creative`, not
 * a second browser product.
 */

import {
  watch,
  writeFileSync,
  readFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
} from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { resolve, win32 } from 'node:path';
import { pathToFileURL } from 'node:url';

import {
  BROWSER_CORE_VERSION,
  RenderFailedError,
  BrowserCoreError,
  CDP,
  RUNTIME_DIR,
  logObservable,
  sleep,
} from './cdp-core.mjs';

/** @type {'A' | 'B' | 'C' | 'D' | 'E'} */
export const PHASE = 'D';

const DEFAULT_TIMEOUT = 30000;
const DEFAULT_WIDTH = 1200;
const DEFAULT_HEIGHT = 800;
const DEFAULT_CHANNEL = 'chrome';
const DEVTOOLS_PORT_TIMEOUT_MS = 5000;
const NETWORK_IDLE_WINDOW_MS = 500;
const WATCH_POLL_MS = 50;
const PROCESS_EXIT_WAIT_MS = 1500;
const TARGET_CLOSE_TIMEOUT_MS = 500;

const WINDOWS_CHROME_CANDIDATES = (env) => [
  env.ProgramFiles ? win32.join(env.ProgramFiles, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
  env['ProgramFiles(x86)'] ? win32.join(env['ProgramFiles(x86)'], 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
  env.LOCALAPPDATA ? win32.join(env.LOCALAPPDATA, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
].filter(Boolean);

const MACOS_CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
];

const LINUX_CHROME_NAMES = [
  'google-chrome-stable',
  'google-chrome',
  'chromium-browser',
  'chromium',
];

/**
 * @typedef {Object} RenderOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [deviceScaleFactor]
 * @property {'png'|'jpeg'} [format]
 * @property {number} [quality]
 * @property {boolean} [waitForNetworkIdle]
 * @property {boolean} [waitForFonts]
 * @property {number} [timeout]
 * @property {string} [channel]
 * @property {boolean} [fullPage]
 * @property {'html'|'url'} [sourceKind]
 */

/**
 * @typedef {Object} TextStyleEvidenceRecord
 * @property {string} selector
 * @property {string} excerpt
 * @property {string} foreground
 * @property {number} fontSizePx
 * @property {number} fontWeight
 * @property {number} opacity
 * @property {Array<{ selector: string, color: string, image: string, opacity: number }>} backgrounds
 * @property {string} [unresolvedReason]
 */

/**
 * @typedef {Object} TextStyleOptions
 * @property {number} [width]
 * @property {number} [height]
 * @property {number} [deviceScaleFactor]
 * @property {boolean} [waitForNetworkIdle]
 * @property {boolean} [waitForFonts]
 * @property {number} [timeout]
 * @property {string} [channel]
 * @property {'light'|'dark'} [colorScheme]
 * @property {'html'|'url'} [sourceKind]
 */

/**
 * @typedef {Object} PdfOptions
 * @property {number} [paperWidth]
 * @property {number} [paperHeight]
 * @property {number} [marginTop]
 * @property {number} [marginBottom]
 * @property {number} [marginLeft]
 * @property {number} [marginRight]
 * @property {boolean} [printBackground]
 * @property {boolean} [preferCSSPageSize]
 * @property {number} [scale]
 * @property {boolean} [waitForNetworkIdle]
 * @property {boolean} [waitForFonts]
 * @property {number} [timeout]
 * @property {string} [channel]
 * @property {'html'|'url'} [sourceKind]
 */

/**
 * Normalize + validate render options. Pure.
 * @param {RenderOptions} [options]
 * @returns {Required<Pick<RenderOptions,'width'|'height'|'deviceScaleFactor'|'format'|'waitForNetworkIdle'|'waitForFonts'|'timeout'|'channel'|'fullPage'>> & { quality: number | undefined }}
 */
export function normalizeRenderOptions(options = {}) {
  const width = Number.isFinite(options.width) ? Math.round(/** @type {number} */ (options.width)) : DEFAULT_WIDTH;
  const height = Number.isFinite(options.height) ? Math.round(/** @type {number} */ (options.height)) : DEFAULT_HEIGHT;
  if (width <= 0 || height <= 0) {
    throw new RenderFailedError(`Invalid viewport: width=${width} height=${height}`, {
      code: 'invalid_options',
      context: { width, height },
    });
  }
  const deviceScaleFactor = Number.isFinite(options.deviceScaleFactor)
    ? /** @type {number} */ (options.deviceScaleFactor)
    : 1;
  if (deviceScaleFactor <= 0) {
    throw new RenderFailedError(`Invalid deviceScaleFactor: ${deviceScaleFactor}`, {
      code: 'invalid_options',
      context: { deviceScaleFactor },
    });
  }
  const format = options.format === 'jpeg' ? 'jpeg' : 'png';
  const quality = format === 'jpeg'
    ? (Number.isFinite(options.quality) ? Math.min(100, Math.max(0, Math.round(/** @type {number} */ (options.quality)))) : 90)
    : undefined;
  return {
    width,
    height,
    deviceScaleFactor,
    format,
    quality,
    waitForNetworkIdle: options.waitForNetworkIdle !== false,
    waitForFonts: options.waitForFonts !== false,
    timeout: Number.isFinite(options.timeout) ? /** @type {number} */ (options.timeout) : DEFAULT_TIMEOUT,
    channel: typeof options.channel === 'string' && options.channel ? options.channel : DEFAULT_CHANNEL,
    fullPage: options.fullPage === true,
  };
}

/**
 * @param {TextStyleOptions} [options]
 * @returns {{ width: number, height: number, deviceScaleFactor: number, waitForNetworkIdle: boolean, waitForFonts: boolean, timeout: number, channel: string, colorScheme?: 'light'|'dark' }}
 */
export function normalizeTextStyleOptions(options = {}) {
  if (options.colorScheme !== undefined && options.colorScheme !== 'light' && options.colorScheme !== 'dark') {
    throw new RenderFailedError(`Invalid color scheme: ${options.colorScheme}`, {
      code: 'invalid_options',
      context: { colorScheme: options.colorScheme },
    });
  }
  const render = normalizeRenderOptions(options);
  return {
    width: render.width,
    height: render.height,
    deviceScaleFactor: render.deviceScaleFactor,
    waitForNetworkIdle: render.waitForNetworkIdle,
    waitForFonts: render.waitForFonts,
    timeout: render.timeout,
    channel: render.channel,
    colorScheme: options.colorScheme,
  };
}

/**
 * Normalize + validate PDF print options. Paper and margins are inches,
 * matching CDP Page.printToPDF.
 * @param {PdfOptions} [options]
 * @returns {Required<Pick<PdfOptions,'paperWidth'|'paperHeight'|'marginTop'|'marginBottom'|'marginLeft'|'marginRight'|'printBackground'|'preferCSSPageSize'|'scale'|'waitForNetworkIdle'|'waitForFonts'|'timeout'|'channel'>>}
 */
export function normalizePdfOptions(options = {}) {
  const paperWidth = Number.isFinite(options.paperWidth) ? /** @type {number} */ (options.paperWidth) : 8.5;
  const paperHeight = Number.isFinite(options.paperHeight) ? /** @type {number} */ (options.paperHeight) : 11;
  if (paperWidth <= 0 || paperHeight <= 0) {
    throw new RenderFailedError(`Invalid paper size: paperWidth=${paperWidth} paperHeight=${paperHeight}`, {
      code: 'invalid_options',
      context: { paperWidth, paperHeight },
    });
  }

  const marginTop = Number.isFinite(options.marginTop) ? /** @type {number} */ (options.marginTop) : 0.5;
  const marginBottom = Number.isFinite(options.marginBottom) ? /** @type {number} */ (options.marginBottom) : 0.5;
  const marginLeft = Number.isFinite(options.marginLeft) ? /** @type {number} */ (options.marginLeft) : 0.5;
  const marginRight = Number.isFinite(options.marginRight) ? /** @type {number} */ (options.marginRight) : 0.5;
  if (marginTop < 0 || marginBottom < 0 || marginLeft < 0 || marginRight < 0) {
    throw new RenderFailedError('Invalid PDF margins: margins must be non-negative', {
      code: 'invalid_options',
      context: { marginTop, marginBottom, marginLeft, marginRight },
    });
  }

  const scale = Number.isFinite(options.scale) ? /** @type {number} */ (options.scale) : 1;
  if (scale < 0.1 || scale > 2) {
    throw new RenderFailedError(`Invalid PDF scale: ${scale}`, {
      code: 'invalid_options',
      context: { scale },
    });
  }

  return {
    paperWidth,
    paperHeight,
    marginTop,
    marginBottom,
    marginLeft,
    marginRight,
    printBackground: options.printBackground !== false,
    preferCSSPageSize: options.preferCSSPageSize === true,
    scale,
    waitForNetworkIdle: options.waitForNetworkIdle !== false,
    waitForFonts: options.waitForFonts !== false,
    timeout: Number.isFinite(options.timeout) ? /** @type {number} */ (options.timeout) : DEFAULT_TIMEOUT,
    channel: typeof options.channel === 'string' && options.channel ? options.channel : DEFAULT_CHANNEL,
  };
}

/**
 * @param {string} s
 * @returns {'html'|'url'}
 */
export function detectSourceKind(s) {
  const trimmed = s.trimStart();
  if (/^https?:\/\//i.test(trimmed)) return 'url';
  if (/^file:\/\//i.test(trimmed)) return 'url';
  if (/^data:/i.test(trimmed)) return 'url';
  if (/^about:/i.test(trimmed)) return 'url';
  return 'html';
}

/**
 * @param {{
 *   env?: NodeJS.ProcessEnv,
 *   platform?: NodeJS.Platform,
 *   fsExists?: (path: string) => boolean,
 *   pathProbe?: (name: string) => string | undefined,
 * }} [deps]
 * @returns {string}
 */
export function resolveChromeBinary(deps = {}) {
  const env = deps.env ?? process.env;
  const platform = deps.platform ?? process.platform;
  const fsExists = deps.fsExists ?? existsSync;
  const pathProbe = deps.pathProbe ?? probeExecutableOnPath;

  const chromeOverride = env.CHROME_PATH;
  if (typeof chromeOverride === 'string' && chromeOverride.length > 0 && fsExists(chromeOverride)) {
    return chromeOverride;
  }

  if (platform === 'darwin') {
    for (const candidate of MACOS_CHROME_CANDIDATES) {
      if (fsExists(candidate)) return candidate;
    }
  } else if (platform === 'win32') {
    for (const candidate of WINDOWS_CHROME_CANDIDATES(env)) {
      if (fsExists(candidate)) return candidate;
    }
  } else {
    for (const name of LINUX_CHROME_NAMES) {
      const discovered = pathProbe(name);
      if (discovered) return discovered;
    }
  }

  throw new RenderFailedError('Chrome binary not found for render path', {
    code: 'chrome_binary_not_found',
    retryable: false,
    context: {
      hint: 'set CHROME_PATH',
      platform,
      override: chromeOverride || undefined,
    },
  });
}

function probeExecutableOnPath(name) {
  const result = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], {
    encoding: 'utf8',
  });
  if (result.status !== 0) return undefined;
  const first = result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return first || undefined;
}

function serializeUnderlying(err) {
  if (!err) return undefined;
  if (err instanceof BrowserCoreError || err instanceof Error) {
    return {
      class: err.constructor.name,
      message: err.message,
      code: /** @type {BrowserCoreError & { code?: string }} */ (err).code,
    };
  }
  return {
    class: typeof err,
    message: String(err),
  };
}

function wrapRenderFailure(message, { code, retryable, context = {}, err }) {
  return new RenderFailedError(message, {
    code,
    retryable,
    context: {
      ...context,
      underlying: serializeUnderlying(err),
    },
  });
}

function createRenderUserDataDir() {
  return mkdtempSync(resolve(RUNTIME_DIR, `render-${process.pid}-${Date.now()}-`));
}

function buildChromeLaunchArgs(userDataDir) {
  return [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${userDataDir}`,
    '--hide-scrollbars',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-gpu',
  ];
}

async function waitForDevToolsActivePort(userDataDir, timeoutMs = DEVTOOLS_PORT_TIMEOUT_MS) {
  const portFile = resolve(userDataDir, 'DevToolsActivePort');
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolvePromise, rejectPromise) => {
    let settled = false;
    const watcher = watch(userDataDir, { persistent: false }, tryResolve);
    const poller = setInterval(tryResolve, WATCH_POLL_MS);
    const timer = setTimeout(() => {
      finish(() => rejectPromise(new Error(`Timed out waiting for ${portFile}`)));
    }, timeoutMs);

    function finish(callback) {
      if (settled) return;
      settled = true;
      watcher.close();
      clearInterval(poller);
      clearTimeout(timer);
      callback();
    }

    function tryResolve() {
      if (!existsSync(portFile)) {
        if (Date.now() >= deadline) {
          finish(() => rejectPromise(new Error(`Timed out waiting for ${portFile}`)));
        }
        return;
      }
      try {
        const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
        if (!lines[0] || !lines[1]) return;
        const port = Number(lines[0]);
        if (!Number.isFinite(port) || port <= 0) {
          throw new Error(`Invalid port in ${portFile}: ${lines[0]}`);
        }
        const wsUrl = `ws://127.0.0.1:${port}${lines[1]}`;
        finish(() => resolvePromise({ port, wsUrl }));
      } catch (error) {
        if (Date.now() >= deadline) {
          finish(() => rejectPromise(/** @type {Error} */ (error)));
        }
      }
    }

    tryResolve();
  });
}

async function waitForProcessExit(child, timeoutMs) {
  if (child.exitCode !== null) return true;
  return new Promise((resolvePromise) => {
    const timer = setTimeout(() => {
      cleanup();
      resolvePromise(false);
    }, timeoutMs);
    const onExit = () => {
      cleanup();
      resolvePromise(true);
    };
    const cleanup = () => {
      clearTimeout(timer);
      child.off('exit', onExit);
      child.off('error', onExit);
    };
    child.once('exit', onExit);
    child.once('error', onExit);
  });
}

async function closeTargetBestEffort(cdp, targetId) {
  if (!cdp || !targetId) return;
  await Promise.race([
    cdp.send('Target.closeTarget', { targetId }).catch(() => undefined),
    sleep(TARGET_CLOSE_TIMEOUT_MS),
  ]);
}

async function teardownRenderSession({ cdp, targetId, child, userDataDir }) {
  try {
    await closeTargetBestEffort(cdp, targetId);
  } finally {
    try {
      cdp?.close();
    } catch {}
    try {
      if (child?.exitCode === null) {
        child.kill('SIGTERM');
        const exited = await waitForProcessExit(child, PROCESS_EXIT_WAIT_MS);
        if (!exited && child.exitCode === null) {
          child.kill('SIGKILL');
          await waitForProcessExit(child, PROCESS_EXIT_WAIT_MS);
        }
      }
    } catch {}
    if (userDataDir) {
      try {
        rmSync(userDataDir, { recursive: true, force: true });
      } catch {}
    }
  }
}

async function launchChromeSession(binary) {
  const userDataDir = createRenderUserDataDir();
  const child = spawn(binary, buildChromeLaunchArgs(userDataDir), {
    stdio: ['ignore', 'ignore', 'pipe'],
  });

  let stderr = '';
  child.stderr?.setEncoding('utf8');
  child.stderr?.on('data', (chunk) => {
    stderr += chunk;
  });

  try {
    const { wsUrl } = await waitForDevToolsActivePort(userDataDir);
    return { child, userDataDir, wsUrl, stderr };
  } catch (err) {
    throw wrapRenderFailure('Failed to launch Chrome for rendering', {
      code: 'chrome_launch_failed',
      retryable: true,
      context: {
        chromePath: binary,
        stderr: stderr.trim() || undefined,
      },
      err,
    });
  }
}

function waitForSessionEvent(cdp, sessionId, method, timeoutMs) {
  let settled = false;
  let timer;
  let off = () => {};
  const promise = new Promise((resolvePromise, rejectPromise) => {
    off = cdp.onEvent(method, (params, msg) => {
      if (settled || msg.sessionId !== sessionId) return;
      settled = true;
      clearTimeout(timer);
      off();
      resolvePromise(params);
    });
    timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      off();
      rejectPromise(new Error(`Timed out waiting for ${method}`));
    }, timeoutMs);
  });
  return {
    promise,
    cancel() {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      off();
    },
  };
}

function createNetworkIdleTracker(cdp, sessionId) {
  const pending = new Set();
  let lastActivityAt = Date.now();

  const onRequest = cdp.onEvent('Network.requestWillBeSent', (params, msg) => {
    if (msg.sessionId !== sessionId || !params.requestId) return;
    pending.add(params.requestId);
    lastActivityAt = Date.now();
  });
  const onFinish = cdp.onEvent('Network.loadingFinished', (params, msg) => {
    if (msg.sessionId !== sessionId || !params.requestId) return;
    pending.delete(params.requestId);
    lastActivityAt = Date.now();
  });
  const onFail = cdp.onEvent('Network.loadingFailed', (params, msg) => {
    if (msg.sessionId !== sessionId || !params.requestId) return;
    pending.delete(params.requestId);
    lastActivityAt = Date.now();
  });

  return {
    async waitForIdle(timeoutMs, idleMs = NETWORK_IDLE_WINDOW_MS) {
      const deadline = Date.now() + timeoutMs;
      while (Date.now() < deadline) {
        if (pending.size === 0 && Date.now() - lastActivityAt >= idleMs) {
          return;
        }
        await sleep(WATCH_POLL_MS);
      }
      throw new Error(`Timed out waiting for network idle with ${pending.size} pending requests`);
    },
    close() {
      onRequest();
      onFinish();
      onFail();
    },
  };
}

async function evaluateValue(cdp, sessionId, expression, { awaitPromise = true, returnByValue = true } = {}) {
  const result = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue,
  }, sessionId);
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Runtime.evaluate failed');
  }
  return result.result?.value;
}

async function waitForDocumentReady(cdp, sessionId, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  let lastState = '';
  /** @type {Error | undefined} */
  let lastError;
  while (Date.now() < deadline) {
    try {
      const readyState = await evaluateValue(cdp, sessionId, 'document.readyState');
      lastState = String(readyState || '');
      if (lastState === 'complete') return;
    } catch (err) {
      lastError = /** @type {Error} */ (err);
    }
    await sleep(50);
  }
  throw new Error(
    lastState
      ? `Timed out waiting for document.readyState=complete (last state: ${lastState})`
      : (lastError?.message || 'Timed out waiting for document.readyState=complete')
  );
}

function createLoadWaiters(cdp, sessionId, timeoutMs) {
  return {
    loadEvent: waitForSessionEvent(cdp, sessionId, 'Page.loadEventFired', timeoutMs),
    stoppedLoading: waitForSessionEvent(cdp, sessionId, 'Page.frameStoppedLoading', timeoutMs),
  };
}

async function waitForLoadComplete(cdp, sessionId, waiters, timeoutMs) {
  try {
    await Promise.race([
      waiters.loadEvent.promise,
      waiters.stoppedLoading.promise,
    ]);
  } finally {
    waiters.loadEvent.cancel();
    waiters.stoppedLoading.cancel();
  }
  await waitForDocumentReady(cdp, sessionId, timeoutMs);
}

async function waitForFontsReady(cdp, sessionId) {
  await evaluateValue(
    cdp,
    sessionId,
    'document.fonts ? document.fonts.ready.then(() => true) : Promise.resolve(true)'
  );
}

async function computeCaptureClip(cdp, sessionId, viewportWidth, viewportHeight, fullPage) {
  if (!fullPage) {
    return {
      x: 0,
      y: 0,
      width: viewportWidth,
      height: viewportHeight,
      scale: 1,
    };
  }
  const contentSize = await evaluateValue(
    cdp,
    sessionId,
    `(() => ({
      width: Math.max(
        document.documentElement ? document.documentElement.scrollWidth : 0,
        document.body ? document.body.scrollWidth : 0,
        window.innerWidth
      ),
      height: Math.max(
        document.documentElement ? document.documentElement.scrollHeight : 0,
        document.body ? document.body.scrollHeight : 0,
        window.innerHeight
      )
    }))()`
  );
  return {
    x: 0,
    y: 0,
    width: Math.max(viewportWidth, Math.ceil(Number(contentSize.width) || viewportWidth)),
    height: Math.max(viewportHeight, Math.ceil(Number(contentSize.height) || viewportHeight)),
    scale: 1,
  };
}

async function navigateRenderSource(cdp, sessionId, source, sourceKind, timeoutMs) {
  if (sourceKind === 'url') {
    const result = await cdp.send('Page.navigate', { url: source }, sessionId);
    if (result.errorText) {
      throw new Error(result.errorText);
    }
    return;
  }
  const { frameTree } = await cdp.send('Page.getFrameTree', {}, sessionId);
  const frameId = frameTree?.frame?.id;
  if (!frameId) {
    throw new Error('Missing root frameId for Page.setDocumentContent');
  }
  await cdp.send('Page.setDocumentContent', { frameId, html: source }, sessionId);
}

/**
 * @param {string} source
 * @param {{ waitForNetworkIdle: boolean, waitForFonts: boolean, timeout: number, channel: string, sourceKind?: 'html'|'url', logContext: Record<string, unknown> }} options
 * @param {(session: { cdp: CDP, sessionId: string }) => Promise<void>} prepare
 * @param {(session: { cdp: CDP, sessionId: string, sourceKind: 'html'|'url', chromePath: string, started: number }) => Promise<{ buffer: Buffer, durationMs: number, logContext?: Record<string, unknown> }>} capture
 * @returns {Promise<{ buffer: Buffer, durationMs: number, logContext?: Record<string, unknown> }>}
 */
async function withRenderSession(source, options, prepare, capture) {
  if (typeof source !== 'string' || source.length === 0) {
    throw new RenderFailedError('render source must be a non-empty string (raw HTML or URL)', {
      code: 'invalid_options',
    });
  }

  const sourceKind = options.sourceKind ?? detectSourceKind(source);
  const started = Date.now();

  let chromePath;
  let child;
  let userDataDir;
  /** @type {CDP | undefined} */
  let cdp;
  /** @type {string | undefined} */
  let targetId;

  try {
    chromePath = resolveChromeBinary();
    const launch = await launchChromeSession(chromePath);
    child = launch.child;
    userDataDir = launch.userDataDir;

    cdp = new CDP();
    try {
      let sessionId;
      try {
        await cdp.connect(launch.wsUrl);
        ({ targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' }));
        const attach = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
        sessionId = attach.sessionId;

        await cdp.send('Page.enable', {}, sessionId);
        await cdp.send('Runtime.enable', {}, sessionId);
        await cdp.send('Network.enable', {}, sessionId);
      } catch (err) {
        throw wrapRenderFailure('Failed to attach to launched Chrome for rendering', {
          code: 'chrome_launch_failed',
          retryable: true,
          context: {
            chromePath,
          },
          err,
        });
      }

      logObservable('render.start', {
        sourceKind,
        channel: options.channel,
        ...options.logContext,
      });

      const networkTracker = createNetworkIdleTracker(cdp, sessionId);
      try {
        try {
          await prepare({ cdp, sessionId });
          const loadWaiters = createLoadWaiters(cdp, sessionId, options.timeout);
          await navigateRenderSource(cdp, sessionId, source, sourceKind, options.timeout);
          await waitForLoadComplete(cdp, sessionId, loadWaiters, options.timeout);
          if (options.waitForNetworkIdle) {
            await networkTracker.waitForIdle(options.timeout);
          }
          if (options.waitForFonts) {
            await waitForFontsReady(cdp, sessionId);
          }
        } catch (err) {
          throw wrapRenderFailure('Render navigation failed', {
            code: 'navigation_failed',
            retryable: false,
            context: {
              sourceKind,
              chromePath,
              timeout: options.timeout,
            },
            err,
          });
        }

        const result = await capture({ cdp, sessionId, sourceKind, chromePath, started });
        logObservable('render.ok', {
          durationMs: result.durationMs,
          bytes: result.buffer.length,
          ...result.logContext,
        });
        return result;
      } finally {
        networkTracker.close();
      }
    } catch (err) {
      if (err instanceof RenderFailedError) throw err;
      throw wrapRenderFailure('Render pipeline failed', {
        code: 'render_failed',
        retryable: false,
        context: {
          sourceKind,
          chromePath,
        },
        err,
      });
    }
  } finally {
    await teardownRenderSession({ cdp, targetId, child, userDataDir });
  }
}

/**
 * Render HTML or a URL at an exact viewport and return a screenshot buffer.
 *
 * @param {string} source
 * @param {RenderOptions} [options]
 * @returns {Promise<{ buffer: Buffer, width: number, height: number, deviceScaleFactor: number, format: 'png'|'jpeg', durationMs: number }>}
 */
export async function renderHtml(source, options = {}) {
  const opts = normalizeRenderOptions(options);
  const result = await withRenderSession(
    source,
    {
      ...opts,
      sourceKind: options.sourceKind,
      logContext: {
        width: opts.width,
        height: opts.height,
        deviceScaleFactor: opts.deviceScaleFactor,
        format: opts.format,
      },
    },
    async ({ cdp, sessionId }) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: opts.width,
        height: opts.height,
        deviceScaleFactor: opts.deviceScaleFactor,
        mobile: false,
      }, sessionId);
    },
    async ({ cdp, sessionId, sourceKind, chromePath, started }) => {
      try {
        const clip = await computeCaptureClip(cdp, sessionId, opts.width, opts.height, opts.fullPage);
        const { data } = await cdp.send('Page.captureScreenshot', {
          format: opts.format,
          quality: opts.format === 'jpeg' ? opts.quality : undefined,
          clip,
          captureBeyondViewport: opts.fullPage,
          fromSurface: true,
        }, sessionId);
        const buffer = Buffer.from(data, 'base64');
        return {
          buffer,
          width: opts.width,
          height: opts.height,
          deviceScaleFactor: opts.deviceScaleFactor,
          format: opts.format,
          durationMs: Date.now() - started,
          logContext: {
            width: opts.width,
            height: opts.height,
          },
        };
      } catch (err) {
        throw wrapRenderFailure('Screenshot capture failed', {
          code: 'screenshot_failed',
          retryable: false,
          context: {
            sourceKind,
            chromePath,
            fullPage: opts.fullPage,
            format: opts.format,
          },
          err,
        });
      }
    }
  );
  return /** @type {{ buffer: Buffer, width: number, height: number, deviceScaleFactor: number, format: 'png'|'jpeg', durationMs: number }} */ (result);
}

const TEXT_STYLE_EXPRESSION = `(() => {
  const selectorFor = (element) => {
    if (element.id) return '#' + CSS.escape(element.id);
    const parts = [];
    let current = element;
    while (current && current.nodeType === Node.ELEMENT_NODE && current !== document.documentElement) {
      const tag = current.tagName.toLowerCase();
      const siblings = current.parentElement
        ? Array.from(current.parentElement.children).filter((candidate) => candidate.tagName === current.tagName)
        : [];
      const suffix = siblings.length > 1 ? ':nth-of-type(' + (siblings.indexOf(current) + 1) + ')' : '';
      parts.unshift(tag + suffix);
      current = current.parentElement;
    }
    return 'html > ' + parts.join(' > ');
  };
  const visible = (element, style) => {
    const rect = element.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return false;
    let current = element;
    let currentStyle = style;
    while (current) {
      if (currentStyle.display === 'none'
        || currentStyle.visibility === 'hidden'
        || Number(currentStyle.opacity) <= 0) return false;
      current = current.parentElement;
      if (current) currentStyle = getComputedStyle(current);
    }
    return true;
  };
  const backgroundChain = (element) => {
    const chain = [];
    let current = element;
    while (current) {
      const style = getComputedStyle(current);
      chain.push({
        selector: selectorFor(current),
        color: style.backgroundColor,
        image: style.backgroundImage,
        opacity: Number(style.opacity),
      });
      current = current.parentElement;
    }
    return chain;
  };
  const unresolvedCompositing = (element) => {
    let current = element;
    while (current) {
      const style = getComputedStyle(current);
      const unsupported = [
        ['mix-blend-mode', style.mixBlendMode, 'normal'],
        ['filter', style.filter, 'none'],
        ['backdrop-filter', style.backdropFilter, 'none'],
      ].find(([, value, neutral]) => value !== neutral);
      if (unsupported) {
        const [property, value] = unsupported;
        return 'unsupported compositing ' + property + ': ' + value + ' at ' + selectorFor(current);
      }
      current = current.parentElement;
    }
    return undefined;
  };
  const walker = document.createTreeWalker(document.body || document.documentElement, NodeFilter.SHOW_TEXT);
  const elements = [];
  const seen = new Set();
  while (walker.nextNode()) {
    const text = walker.currentNode.textContent.trim().replace(/\\s+/g, ' ');
    const element = walker.currentNode.parentElement;
    if (!text || !element || seen.has(element)) continue;
    const style = getComputedStyle(element);
    if (!visible(element, style)) continue;
    seen.add(element);
    elements.push({
      selector: selectorFor(element),
      excerpt: text.slice(0, 120),
      foreground: style.color,
      fontSizePx: Number.parseFloat(style.fontSize),
      fontWeight: Number.parseInt(style.fontWeight, 10) || (style.fontWeight === 'bold' ? 700 : 400),
      opacity: Number(style.opacity),
      backgrounds: backgroundChain(element),
      unresolvedReason: unresolvedCompositing(element),
    });
  }
  return { schemaVersion: '1.0.0', records: elements };
})()`;

/**
 * Extract computed text and background-chain evidence without applying a
 * contrast policy in browser-core.
 *
 * @param {string} source
 * @param {TextStyleOptions} [options]
 * @returns {Promise<{ schemaVersion: '1.0.0', colorScheme?: 'light'|'dark', records: TextStyleEvidenceRecord[], durationMs: number }>}
 */
export async function extractTextStyleEvidence(source, options = {}) {
  const opts = normalizeTextStyleOptions(options);
  const result = await withRenderSession(
    source,
    {
      ...opts,
      sourceKind: options.sourceKind,
      logContext: {
        width: opts.width,
        height: opts.height,
        deviceScaleFactor: opts.deviceScaleFactor,
        colorScheme: opts.colorScheme,
      },
    },
    async ({ cdp, sessionId }) => {
      await cdp.send('Emulation.setDeviceMetricsOverride', {
        width: opts.width,
        height: opts.height,
        deviceScaleFactor: opts.deviceScaleFactor,
        mobile: false,
      }, sessionId);
      if (opts.colorScheme !== undefined) {
        await cdp.send('Emulation.setEmulatedMedia', {
          features: [{ name: 'prefers-color-scheme', value: opts.colorScheme }],
        }, sessionId);
      }
    },
    async ({ cdp, sessionId, sourceKind, chromePath, started }) => {
      try {
        const evidence = await evaluateValue(cdp, sessionId, TEXT_STYLE_EXPRESSION);
        const buffer = Buffer.from(JSON.stringify(evidence));
        return {
          buffer,
          durationMs: Date.now() - started,
          logContext: { colorScheme: opts.colorScheme },
        };
      } catch (err) {
        throw wrapRenderFailure('Text style evidence extraction failed', {
          code: 'render_failed',
          retryable: false,
          context: { sourceKind, chromePath, colorScheme: opts.colorScheme },
          err,
        });
      }
    }
  );
  const evidence = /** @type {{ schemaVersion: '1.0.0', records: TextStyleEvidenceRecord[] }} */ (JSON.parse(result.buffer.toString('utf8')));
  return { ...evidence, colorScheme: opts.colorScheme, durationMs: result.durationMs };
}

/**
 * Render HTML or a URL through CDP Page.printToPDF and return a PDF buffer.
 *
 * @param {string} source
 * @param {PdfOptions} [options]
 * @returns {Promise<{ buffer: Buffer, paperWidth: number, paperHeight: number, bytes: number, durationMs: number }>}
 */
export async function renderPdf(source, options = {}) {
  const opts = normalizePdfOptions(options);
  const result = await withRenderSession(
    source,
    {
      ...opts,
      sourceKind: options.sourceKind,
      logContext: {
        paperWidth: opts.paperWidth,
        paperHeight: opts.paperHeight,
        printBackground: opts.printBackground,
        preferCSSPageSize: opts.preferCSSPageSize,
        scale: opts.scale,
        format: 'pdf',
      },
    },
    async () => {},
    async ({ cdp, sessionId, sourceKind, chromePath, started }) => {
      try {
        const { data } = await cdp.send('Page.printToPDF', {
          paperWidth: opts.paperWidth,
          paperHeight: opts.paperHeight,
          marginTop: opts.marginTop,
          marginBottom: opts.marginBottom,
          marginLeft: opts.marginLeft,
          marginRight: opts.marginRight,
          printBackground: opts.printBackground,
          preferCSSPageSize: opts.preferCSSPageSize,
          scale: opts.scale,
        }, sessionId);
        const buffer = Buffer.from(data, 'base64');
        return {
          buffer,
          paperWidth: opts.paperWidth,
          paperHeight: opts.paperHeight,
          bytes: buffer.length,
          durationMs: Date.now() - started,
          logContext: {
            paperWidth: opts.paperWidth,
            paperHeight: opts.paperHeight,
          },
        };
      } catch (err) {
        throw wrapRenderFailure('PDF capture failed', {
          code: 'pdf_failed',
          retryable: false,
          context: {
            sourceKind,
            chromePath,
            paperWidth: opts.paperWidth,
            paperHeight: opts.paperHeight,
          },
          err,
        });
      }
    }
  );
  return /** @type {{ buffer: Buffer, paperWidth: number, paperHeight: number, bytes: number, durationMs: number }} */ (result);
}

/**
 * @param {{ html?: string, url?: string, output?: string } & RenderOptions} options
 * @returns {Promise<{ output?: string, width: number, height: number, deviceScaleFactor: number, format: 'png'|'jpeg', bytes: number, durationMs: number }>}
 */
export async function captureCreative(options) {
  if (!options || typeof options !== 'object') {
    throw new RenderFailedError('captureCreative requires an options object', { code: 'invalid_options' });
  }
  const hasHtml = typeof options.html === 'string' && options.html.length > 0;
  const hasUrl = typeof options.url === 'string' && options.url.length > 0;
  if (hasHtml === hasUrl) {
    throw new RenderFailedError('captureCreative requires exactly one of { html, url }', {
      code: 'invalid_options',
      context: { hasHtml, hasUrl },
    });
  }

  const source = hasHtml ? /** @type {string} */ (options.html) : /** @type {string} */ (options.url);
  const sourceKind = hasHtml ? 'html' : 'url';
  const result = await renderHtml(source, { ...options, sourceKind });
  const output = {
    width: result.width,
    height: result.height,
    deviceScaleFactor: result.deviceScaleFactor,
    format: result.format,
    bytes: result.buffer.length,
    durationMs: result.durationMs,
  };
  if (!options.output) return output;

  try {
    const abs = resolve(options.output);
    writeFileSync(abs, result.buffer);
    return { ...output, output: abs };
  } catch (err) {
    throw wrapRenderFailure('Failed to write creative output', {
      code: 'render_failed',
      retryable: false,
      context: {
        output: options.output,
      },
      err,
    });
  }
}

const USAGE = `browser-core/render.mjs v${BROWSER_CORE_VERSION}

Usage:
  render.mjs --self-check
  render.mjs render_html  <html-file|url|-> --output <path> [--width N] [--height N] [--dpr N] [--format png|jpeg] [--quality N] [--full-page] [--channel chrome]
  render.mjs extract_text_style_evidence <html-file|url|-> [--output <path>] [--color-scheme light|dark] [--width N] [--height N] [--dpr N] [--channel chrome]
  render.mjs capture_creative <html-file|url|-> --output <path> --width N --height N [--dpr N] [--format png|jpeg] [--quality N] [--channel chrome]
  render.mjs render_pdf <html-file|url|-> --output <path> [--paper-width N] [--paper-height N] [--margin-top N] [--margin-bottom N] [--margin-left N] [--margin-right N] [--scale N] [--prefer-css-page-size] [--no-print-background] [--channel chrome]

Input forms for the source argument:
  path/to/file.html        - read file, treat contents as raw HTML
  https://example.com      - navigate Chrome to the URL
  -                        - read raw HTML from stdin

Environment:
  BROWSER_CORE_QUIET=1     suppress observable NDJSON render.start/render.ok log lines on stderr
  CHROME_PATH=<path>       override Chrome binary discovery for the render path

Notes:
  --channel is deprecated under CDP. It is accepted for backward compatibility and has no effect.
`;

/** @param {string[]} argv */
function parseFlags(argv) {
  /** @type {Record<string, string|boolean>} */
  const flags = {};
  /** @type {string[]} */
  const positional = [];
  for (let i = 0; i < argv.length; i++) {
    const tok = argv[i];
    if (!tok.startsWith('--')) {
      positional.push(tok);
      continue;
    }
    const key = tok.slice(2);
    const next = argv[i + 1];
    if (next === undefined || next.startsWith('--')) {
      flags[key] = true;
    } else {
      flags[key] = next;
      i++;
    }
  }
  return { flags, positional };
}

/**
 * @param {string} arg
 * @returns {Promise<{ source: string, kind: 'html'|'url' }>}
 */
async function resolveSource(arg) {
  if (arg === '-') {
    /** @type {Buffer[]} */
    const chunks = [];
    for await (const chunk of process.stdin) chunks.push(/** @type {Buffer} */ (chunk));
    return { source: Buffer.concat(chunks).toString('utf8'), kind: 'html' };
  }
  if (detectSourceKind(arg) === 'url') {
    return { source: arg, kind: 'url' };
  }
  if (existsSync(arg)) {
    return { source: readFileSync(arg, 'utf8'), kind: 'html' };
  }
  return { source: arg, kind: 'html' };
}

/** @param {Record<string, string|boolean>} flags */
function flagsToOptions(flags) {
  /** @type {RenderOptions & { output?: string }} */
  const out = {};
  if (typeof flags.width === 'string') out.width = Number(flags.width);
  if (typeof flags.height === 'string') out.height = Number(flags.height);
  if (typeof flags.dpr === 'string') out.deviceScaleFactor = Number(flags.dpr);
  if (flags.format === 'png' || flags.format === 'jpeg') out.format = flags.format;
  if (typeof flags.quality === 'string') out.quality = Number(flags.quality);
  if (flags['full-page'] === true) out.fullPage = true;
  if (typeof flags.channel === 'string') out.channel = flags.channel;
  if (typeof flags.output === 'string') /** @type {any} */ (out).output = flags.output;
  return out;
}

/** @param {Record<string, string|boolean>} flags */
function flagsToTextStyleOptions(flags) {
  const render = flagsToOptions(flags);
  /** @type {TextStyleOptions & { output?: string }} */
  const out = {
    width: render.width,
    height: render.height,
    deviceScaleFactor: render.deviceScaleFactor,
    channel: render.channel,
  };
  if (flags['color-scheme'] !== undefined) {
    out.colorScheme = /** @type {'light'|'dark'} */ (flags['color-scheme']);
  }
  if (typeof flags.output === 'string') out.output = flags.output;
  return out;
}

/** @param {Record<string, string|boolean>} flags */
function flagsToPdfOptions(flags) {
  /** @type {PdfOptions & { output?: string }} */
  const out = {};
  if (typeof flags['paper-width'] === 'string') out.paperWidth = Number(flags['paper-width']);
  if (typeof flags['paper-height'] === 'string') out.paperHeight = Number(flags['paper-height']);
  if (typeof flags['margin-top'] === 'string') out.marginTop = Number(flags['margin-top']);
  if (typeof flags['margin-bottom'] === 'string') out.marginBottom = Number(flags['margin-bottom']);
  if (typeof flags['margin-left'] === 'string') out.marginLeft = Number(flags['margin-left']);
  if (typeof flags['margin-right'] === 'string') out.marginRight = Number(flags['margin-right']);
  if (typeof flags.scale === 'string') out.scale = Number(flags.scale);
  if (flags['prefer-css-page-size'] === true) out.preferCSSPageSize = true;
  if (flags['no-print-background'] === true) out.printBackground = false;
  if (typeof flags.channel === 'string') out.channel = flags.channel;
  if (typeof flags.output === 'string') out.output = flags.output;
  return out;
}

function buildSelfCheckPayload() {
  try {
    const chromePath = resolveChromeBinary();
    return {
      ok: true,
      module: 'render',
      version: BROWSER_CORE_VERSION,
      phase: PHASE,
      commands: ['render_html', 'extract_text_style_evidence', 'capture_creative', 'render_pdf'],
      chrome: 'found',
      chromePath,
    };
  } catch (err) {
    if (err instanceof RenderFailedError && err.code === 'chrome_binary_not_found') {
      return {
        ok: true,
        module: 'render',
        version: BROWSER_CORE_VERSION,
        phase: PHASE,
        commands: ['render_html', 'extract_text_style_evidence', 'capture_creative', 'render_pdf'],
        chrome: 'not_found',
        chromePath: null,
      };
    }
    throw err;
  }
}

/** @typedef {(source: string, kind: 'html'|'url', flags: Record<string, string|boolean>) => Promise<void>} SourceCommandHandler */

/**
 * @param {string} command
 * @param {string | undefined} output
 * @returns {string}
 */
function requiredOutput(command, output) {
  if (output) return output;
  process.stderr.write(`${command}: --output <path> is required\n`);
  process.exit(2);
}

/** @type {SourceCommandHandler} */
async function runTextStyleCommand(source, kind, flags) {
  const { output, ...options } = flagsToTextStyleOptions(flags);
  const result = await extractTextStyleEvidence(source, { ...options, sourceKind: kind });
  const json = JSON.stringify(result) + '\n';
  if (output) writeFileSync(resolve(output), json);
  else process.stdout.write(json);
}

/** @type {SourceCommandHandler} */
async function runCreativeCommand(source, kind, flags) {
  const { output: candidate, ...options } = flagsToOptions(flags);
  const output = requiredOutput('capture_creative', candidate);
  const result = kind === 'url'
    ? await captureCreative({ ...options, url: source, output })
    : await captureCreative({ ...options, html: source, output });
  console.log(JSON.stringify(result));
}

/** @type {SourceCommandHandler} */
async function runPdfCommand(source, kind, flags) {
  const { output: candidate, ...options } = flagsToPdfOptions(flags);
  const output = requiredOutput('render_pdf', candidate);
  const result = await renderPdf(source, { ...options, sourceKind: kind });
  writeFileSync(resolve(output), result.buffer);
  console.log(JSON.stringify({
    output: resolve(output),
    paperWidth: result.paperWidth,
    paperHeight: result.paperHeight,
    bytes: result.buffer.length,
    durationMs: result.durationMs,
  }));
}

/** @type {SourceCommandHandler} */
async function runHtmlCommand(source, kind, flags) {
  const { output, ...options } = flagsToOptions(flags);
  const result = await renderHtml(source, { ...options, sourceKind: kind });
  if (!output) {
    process.stdout.write(result.buffer);
    return;
  }
  writeFileSync(resolve(output), result.buffer);
  console.log(JSON.stringify({
    output: resolve(output),
    width: result.width,
    height: result.height,
    deviceScaleFactor: result.deviceScaleFactor,
    format: result.format,
    bytes: result.buffer.length,
    durationMs: result.durationMs,
  }));
}

const sourceCommandHandlers = /** @type {ReadonlyMap<string, SourceCommandHandler>} */ (new Map([
  ['render_html', runHtmlCommand],
  ['extract_text_style_evidence', runTextStyleCommand],
  ['capture_creative', runCreativeCommand],
  ['render_pdf', runPdfCommand],
]));

/**
 * @param {string} command
 * @param {string[]} args
 * @param {SourceCommandHandler} handler
 */
async function runSourceCommand(command, args, handler) {
  const { flags, positional } = parseFlags(args);
  const sourceArg = positional[0];
  if (!sourceArg) {
    process.stderr.write(`${command}: missing source argument\n\n${USAGE}`);
    process.exit(2);
  }
  const { source, kind } = await resolveSource(sourceArg);
  await handler(source, kind, flags);
}

/** @param {unknown} error */
function writeCommandError(error) {
  const message = error instanceof BrowserCoreError
    ? JSON.stringify(error.toJSON())
    : String(error instanceof Error ? error.stack || error.message : error);
  process.stderr.write(message + '\n');
}

async function main() {
  const argv = process.argv.slice(2);
  const cmd = argv[0];

  if (!cmd || cmd === '--help' || cmd === '-h') {
    process.stdout.write(USAGE);
    process.exit(0);
  }

  if (cmd === '--self-check') {
    console.log(JSON.stringify(buildSelfCheckPayload()));
    process.exit(0);
  }

  const handler = sourceCommandHandlers.get(cmd);
  if (handler === undefined) {
    process.stderr.write(`unknown command: ${cmd}\n\n${USAGE}`);
    process.exit(2);
  }

  try {
    await runSourceCommand(cmd, argv.slice(1), handler);
    process.exit(0);
  } catch (e) {
    writeCommandError(e);
    process.exit(1);
  }
}

const isDirectRun =
  import.meta.url === pathToFileURL(process.argv[1] ?? '').href ||
  (process.argv[1] ?? '').endsWith('render.mjs');

if (isDirectRun) {
  main().catch((e) => {
    process.stderr.write(String(e instanceof Error ? e.stack || e.message : e) + '\n');
    process.exit(1);
  });
}
