#!/usr/bin/env node
/**
 * browser-core: CDP-first control path.
 *
 * Raw Chrome DevTools Protocol over WebSocket. No Puppeteer, no Playwright,
 * no external npm deps at runtime. Requires Node 22+ (built-in WebSocket).
 *
 * Architecture (ported from ~/.claude/skills/chrome-cdp/scripts/cdp.mjs):
 *   - Discovery: locate DevToolsActivePort across mac/linux/win/flatpak layouts
 *   - Attach: CDP WebSocket + Target.attachToTarget per page
 *   - Per-tab daemon: one long-lived Node process per attached tab, holding
 *     the CDP session open for reuse across commands. No approval dialog
 *     exists on this path. Daemon auto-exits after 20min idle
 *     or when the tab closes.
 *   - IPC: Unix socket (POSIX) / named pipe (Windows), NDJSON protocol
 *
 * browser-core additions over chrome-cdp:
 *   - Typed error classes (`BrowserCoreError` + subclasses) with stable `code`,
 *     `retryable`, and `toJSON()` for clean tool-call serialization
 *   - Observable attach log (structured NDJSON on stderr) on daemon start;
 *     silenceable via `BROWSER_CORE_QUIET=1`
 *   - Runtime dir at `~/.tamdoma/browser-core/runtime/` (operator-visible,
 *     separate from chrome-cdp's `~/.cache/cdp/` so both skills can coexist)
 *   - Exports all helpers for unit testing; CLI main runs only when executed
 *     directly
 */

import { readFileSync, writeFileSync, unlinkSync, existsSync, mkdirSync, accessSync, constants } from 'node:fs';
import { homedir } from 'node:os';
import { resolve, isAbsolute, sep } from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { pathToFileURL, fileURLToPath } from 'node:url';
import net from 'node:net';

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const BROWSER_CORE_VERSION = '0.4.0-phase-d';
/** @type {'A' | 'B' | 'C' | 'D' | 'E'} */
export const PHASE = 'D';

const TIMEOUT = 15000;
const NAVIGATION_TIMEOUT = 30000;
const IDLE_TIMEOUT = 20 * 60 * 1000;
const STOP_DRAIN_TIMEOUT = 2000;
const DAEMON_CONNECT_RETRIES = 20;
const DAEMON_CONNECT_DELAY = 300;
const MIN_TARGET_PREFIX_LEN = 8;
/** @type {Record<string, number>} */
const MODIFIER_BITS = { alt: 1, ctrl: 2, meta: 4, shift: 8 };
const USER_AGENT_METADATA_HINTS = [
  'architecture',
  'bitness',
  'brands',
  'fullVersionList',
  'mobile',
  'model',
  'platform',
  'platformVersion',
  'wow64',
];

const IS_WINDOWS = process.platform === 'win32';
if (!IS_WINDOWS) process.umask(0o077);

const envRuntimeDir = (process.env.BROWSER_CORE_RUNTIME_DIR || '').trim();
export const RUNTIME_DIR = envRuntimeDir
  ? resolve(envRuntimeDir)
  : resolve(homedir(), '.tamdoma', 'browser-core', 'runtime');
try { mkdirSync(RUNTIME_DIR, { recursive: true, mode: 0o700 }); } catch {}
const PAGES_CACHE = resolve(RUNTIME_DIR, 'pages.json');
const ADAPTER_PATH = fileURLToPath(import.meta.url);

/**
 * @typedef {{ brand: string, version: string }} UserAgentBrandVersion
 * @typedef {{
 *   architecture: string,
 *   bitness: string,
 *   brands: UserAgentBrandVersion[],
 *   fullVersionList: UserAgentBrandVersion[],
 *   mobile: boolean,
 *   model: string,
 *   platform: string,
 *   platformVersion: string,
 *   wow64: boolean,
 * }} UserAgentMetadata
 * @typedef {{ userAgent: string, userAgentMetadata: UserAgentMetadata }} UserAgentBaseline
 * @typedef {{ source_action: string, cleanup: () => Promise<void> }} CleanupEntry
 * @typedef {{ surface: string, source_action: string, error: string }} CleanupFailure
 * @typedef {{ surface: string, source_action: string, underlying: string }} StopCleanupFailure
 */

/** @param {string} targetId */
function ownerPath(targetId) {
  return resolve(RUNTIME_DIR, 'browser-core-' + targetId + '.owner.json');
}

/** @param {string} targetId */
function readOwnerAdapterPath(targetId) {
  try {
    const rec = JSON.parse(readFileSync(ownerPath(targetId), 'utf8'));
    if (rec && typeof rec === 'object' && typeof rec.adapter_path === 'string' && rec.adapter_path.length > 0) {
      return rec.adapter_path;
    }
  } catch {}
  return null;
}

/** @param {string} targetId */
export function daemonOwnership(targetId) {
  const owner = readOwnerAdapterPath(targetId);
  if (owner === null) return 'unowned';
  return owner === ADAPTER_PATH ? 'owned' : 'foreign';
}

/** @param {string} targetId */
export function sockPath(targetId) {
  return IS_WINDOWS
    ? `\\\\.\\pipe\\browser-core-${targetId}`
    : resolve(RUNTIME_DIR, `browser-core-${targetId}.sock`);
}

// ---------------------------------------------------------------------------
// Typed errors
// ---------------------------------------------------------------------------

export class BrowserCoreError extends Error {
  /**
   * @param {string} message
   * @param {{ code: string, retryable?: boolean, context?: Record<string, unknown> }} opts
   */
  constructor(message, { code, retryable = false, context = {} }) {
    super(message);
    this.name = 'BrowserCoreError';
    this.code = code;
    this.retryable = retryable;
    this.context = context;
  }

  toJSON() {
    return {
      name: this.name,
      code: this.code,
      retryable: this.retryable,
      message: this.message,
      context: this.context,
    };
  }
}

export class ChromeNotFoundError extends BrowserCoreError {
  /** @param {{ searched_paths: string[], dead_candidates?: { path: string, port: number | null, reason: string }[] }} context */
  constructor(context) {
    super(
      'No DevToolsActivePort found. Start Chrome with --remote-debugging-port or enable remote debugging at chrome://inspect/#remote-debugging',
      { code: 'chrome_not_found', retryable: false, context }
    );
    this.name = 'ChromeNotFoundError';
  }
}

export class ConnectionRefusedError extends BrowserCoreError {
  /** @param {{ endpoint: string, reason: string }} context */
  constructor(context) {
    super(`CDP connection refused: ${context.endpoint} (${context.reason})`, {
      code: 'connection_refused',
      retryable: true,
      context,
    });
    this.name = 'ConnectionRefusedError';
  }
}

export class WebSocketDroppedError extends BrowserCoreError {
  /** @param {{ method: string }} context */
  constructor(context) {
    super(`CDP WebSocket dropped during ${context.method}`, {
      code: 'websocket_dropped',
      retryable: true,
      context,
    });
    this.name = 'WebSocketDroppedError';
  }
}

export class CDPProtocolError extends BrowserCoreError {
  /** @param {{ method: string, chrome_error: string }} context */
  constructor(context) {
    super(`CDP ${context.method} failed: ${context.chrome_error}`, {
      code: 'cdp_protocol_error',
      retryable: false,
      context,
    });
    this.name = 'CDPProtocolError';
  }
}

export class ActionFailedError extends BrowserCoreError {
  /** @param {{ action: string, underlying: string, selector?: string, retryable?: boolean }} context */
  constructor(context) {
    const selPart = context.selector ? ` (selector=${context.selector})` : '';
    super(`action ${context.action} failed${selPart}: ${context.underlying}`, {
      code: 'action_failed',
      retryable: context.retryable ?? false,
      context,
    });
    this.name = 'ActionFailedError';
  }
}

export class RenderFailedError extends BrowserCoreError {
  /** @param {string} message @param {{ code?: string, retryable?: boolean, context?: Record<string, unknown> }} [opts] */
  constructor(message, opts = {}) {
    super(message, {
      code: opts.code ?? 'render_failed',
      retryable: opts.retryable ?? false,
      context: opts.context ?? {},
    });
    this.name = 'RenderFailedError';
  }
}

export class BrowserNotInstalledError extends BrowserCoreError {
  /** @param {{ searched: string[], override?: string }} context */
  constructor(context) {
    super(
      `No Chrome-family browser binary found. Searched PATH for: ${context.searched.join(', ')}. Set CDP_BROWSER_BINARY to an explicit binary.`,
      { code: 'browser_not_installed', retryable: false, context }
    );
    this.name = 'BrowserNotInstalledError';
  }
}

export class ProfileUnusableError extends BrowserCoreError {
  /** @param {{ dir: string, reason: string }} context */
  constructor(context) {
    super(
      `Browser profile directory unusable: ${context.dir} (${context.reason})`,
      { code: 'profile-unusable', retryable: false, context }
    );
    this.name = 'ProfileUnusableError';
  }
}

export function resolveProfileDir(env = process.env) {
  return env.CDP_PROFILE_DIR?.trim() || resolve(RUNTIME_DIR, 'browser-profile');
}

// ---------------------------------------------------------------------------
// Observable attach log
// ---------------------------------------------------------------------------

/**
 * Emit a structured attach/detach log line to stderr. Per the plan, CDP
 * attaches must be observable rather than silent. Default on; suppressable
 * via `BROWSER_CORE_QUIET=1` for noisy test runs.
 * @param {string} event
 * @param {Record<string, unknown>} fields
 */
export function logObservable(event, fields) {
  if (process.env.BROWSER_CORE_QUIET === '1') return;
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    skill: 'browser-core',
    event,
    ...fields,
  });
  process.stderr.write(line + '\n');
}

// ---------------------------------------------------------------------------
// DevToolsActivePort discovery
// ---------------------------------------------------------------------------

/** @returns {string[]} */
export function devToolsCandidatePaths() {
  /** @type {(string | undefined)[]} */
  const raw = [
    process.env.CDP_PORT_FILE,
    resolve(RUNTIME_DIR, 'DevToolsActivePort'),
  ];
  return raw.filter(/** @type {(p: string | undefined) => p is string} */ ((p) => typeof p === 'string' && p.length > 0));
}

/**
 * Probe a candidate CDP port: GET http://{host}:{port}/json/version and return
 * the parsed body. Throws BrowserCoreError port_unreachable (retryable) on
 * fetch failure or non-2xx, invalid_version_response on JSON parse failure.
 * @param {string} host
 * @param {number} port
 * @param {number} timeoutMs
 * @returns {Promise<unknown>}
 */
export async function probeCdpVersion(host, port, timeoutMs) {
  const url = `http://${host}:${port}/json/version`;
  /** @type {Response} */
  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
  } catch (e) {
    throw new BrowserCoreError(`Cannot reach CDP endpoint at ${url}`, {
      code: 'port_unreachable',
      retryable: true,
      context: { host, port, reason: e instanceof Error ? e.message : String(e) },
    });
  }
  if (!res.ok) {
    throw new BrowserCoreError(`CDP endpoint at ${url} returned HTTP ${res.status}`, {
      code: 'port_unreachable',
      retryable: true,
      context: { host, port, reason: `http_status_${res.status}` },
    });
  }
  /** @type {unknown} */
  let body;
  try {
    body = await res.json();
  } catch (e) {
    throw new BrowserCoreError(`Invalid /json/version response from ${url}`, {
      code: 'invalid_version_response',
      retryable: false,
      context: { host, port, reason: e instanceof Error ? e.message : String(e) },
    });
  }
  return body;
}

export async function getWsUrl(deps = {}) {
  const launchImpl = deps.launchImpl ?? launchBrowser;
  const portFileEnv = process.env.CDP_PORT_FILE;
  const expectedPortFile = resolve(RUNTIME_DIR, 'DevToolsActivePort');
  if (typeof portFileEnv === 'string' && portFileEnv.length > 0 && portFileEnv !== expectedPortFile) {
    throw new BrowserCoreError(`CDP_PORT_FILE points outside the dedicated runtime: ${portFileEnv}`, {
      code: 'incompatible_override',
      retryable: false,
      context: { CDP_PORT_FILE: portFileEnv, expected: expectedPortFile },
    });
  }
  const hostEnv = process.env.CDP_HOST;
  if (hostEnv && hostEnv !== '127.0.0.1' && hostEnv !== 'localhost') {
    throw new BrowserCoreError(`CDP_HOST must be loopback for the dedicated browser: ${hostEnv}`, {
      code: 'incompatible_override',
      retryable: false,
      context: { CDP_HOST: hostEnv },
    });
  }
  const host = process.env.CDP_HOST || '127.0.0.1';
  const pinFile = resolve(RUNTIME_DIR, 'browser-pin.json');
  /** @type {{ profile_dir?: unknown, port?: unknown, host?: unknown, adapter_path?: unknown, ws_path?: unknown } | null} */
  let pin = null;
  try {
    pin = JSON.parse(readFileSync(pinFile, 'utf8'));
  } catch {
    pin = null;
  }
  /** @type {string | undefined} */
  let liveWsUrl;
  const needsLaunch = await (async () => {
    if (!pin || typeof pin !== 'object') return true;
    if (pin.profile_dir !== resolveProfileDir()) return true;
    if (pin.adapter_path !== fileURLToPath(import.meta.url)) return true;
    if (typeof pin.port !== 'number' || typeof pin.host !== 'string' || typeof pin.ws_path !== 'string') return true;
    try {
      const profileLines = readFileSync(resolve(/** @type {string} */ (pin.profile_dir), 'DevToolsActivePort'), 'utf8').trim().split('\n');
      if (profileLines[0].trim() !== String(pin.port)) return true;
    } catch {
      return true;
    }
    let body;
    try {
      body = await probeCdpVersion(/** @type {string} */ (pin.host), /** @type {number} */ (pin.port), 1000);
    } catch {
      return true;
    }
    const wsUrl = /** @type {Record<string, unknown>} */ (body)?.webSocketDebuggerUrl;
    if (typeof wsUrl !== 'string' || wsUrl === '') return true;
    try {
      const parsed = new URL(wsUrl);
      if (parsed.protocol !== 'ws:' && parsed.protocol !== 'wss:') return true;
    } catch {
      return true;
    }
    liveWsUrl = wsUrl;
    return false;
  })();
  if (!needsLaunch) {
    return /** @type {string} */ (liveWsUrl);
  }
  const launched = await launchImpl();
  const launchedPortFile = launched.portFile || expectedPortFile;
  const launchedLines = readFileSync(launchedPortFile, 'utf8').trim().split('\n');
  return `ws://${host}:${launched.port}${launchedLines[1]}`;
}

/**
 * Pin discovery to an explicit CDP port. Fetches /json/version from the
 * browser, writes RUNTIME_DIR/DevToolsActivePort (mode 0o600) so every later
 * discovery pass finds it, writes RUNTIME_DIR/browser-pin.json (mode 0o600),
 * and sets CDP_PORT_FILE so spawned engines and daemons inherit the pin.
 * Without profileDir (--port path) the port must match the dedicated
 * profile browser or the call fails with incompatible_override.
 * @param {number} port
 * @param {string} [profileDir]
 * @returns {Promise<string>} path of the written port file
 */
export async function applyPortOverride(port, profileDir) {
  const host = process.env.CDP_HOST || '127.0.0.1';
  const url = `http://${host}:${port}/json/version`;
  const body = await probeCdpVersion(host, port, 5000);
  const wsUrl = /** @type {Record<string, unknown>} */ (body)?.webSocketDebuggerUrl;
  if (typeof wsUrl !== 'string' || wsUrl === '') {
    throw new BrowserCoreError(`Invalid /json/version response from ${url}: missing webSocketDebuggerUrl`, {
      code: 'invalid_version_response',
      retryable: false,
      context: { host, port, reason: 'missing webSocketDebuggerUrl' },
    });
  }
  /** @type {URL} */
  let parsed;
  try {
    parsed = new URL(wsUrl);
  } catch {
    throw new BrowserCoreError(`Invalid /json/version response from ${url}: malformed webSocketDebuggerUrl`, {
      code: 'invalid_version_response',
      retryable: false,
      context: { host, port, reason: 'malformed webSocketDebuggerUrl' },
    });
  }
  const wsPath = parsed.pathname + parsed.search;
  const effectiveProfileDir = profileDir ?? resolveProfileDir();
  if (profileDir == null) {
    const profilePortFile = resolve(effectiveProfileDir, 'DevToolsActivePort');
    /** @type {string} */
    let firstLine;
    try {
      firstLine = readFileSync(profilePortFile, 'utf8').trim().split('\n')[0].trim();
    } catch (e) {
      throw new BrowserCoreError(`Port ${port} cannot be pinned: no DevToolsActivePort for the dedicated profile at ${profilePortFile}`, {
        code: 'incompatible_override',
        retryable: false,
        context: { port, profile_dir: effectiveProfileDir, reason: e instanceof Error ? e.message : String(e) },
      });
    }
    if (firstLine !== String(port)) {
      throw new BrowserCoreError(`Port ${port} does not match the dedicated profile browser (profile port ${firstLine} at ${profilePortFile})`, {
        code: 'incompatible_override',
        retryable: false,
        context: { port, profile_dir: effectiveProfileDir, profile_port: firstLine },
      });
    }
  }
  const portFile = resolve(RUNTIME_DIR, 'DevToolsActivePort');
  writeFileSync(portFile, `${port}\n${wsPath}\n`, { mode: 0o600 });
  writeFileSync(resolve(RUNTIME_DIR, 'browser-pin.json'), JSON.stringify({
    profile_dir: effectiveProfileDir,
    port,
    host,
    adapter_path: fileURLToPath(import.meta.url),
    ws_path: wsPath,
  }), { mode: 0o600 });
  process.env.CDP_PORT_FILE = portFile;
  return portFile;
}

// ---------------------------------------------------------------------------
// Browser launch
// ---------------------------------------------------------------------------

/** Chrome-family binary names probed on PATH, in precedence order. */
export const LAUNCH_BINARY_NAMES = [
  'google-chrome-stable',
  'google-chrome',
  'chromium',
  'chromium-browser',
  'brave-browser',
  'microsoft-edge',
];

const LAUNCH_TIMEOUT = 15000;

/**
 * Local copy of render.mjs's PATH probe. Not imported from render.mjs because
 * render.mjs imports this module — importing back would create a cycle.
 * @param {string} name
 * @param {NodeJS.Platform} [platform]
 * @returns {string | undefined}
 */
function probeExecutableOnPath(name, platform = process.platform) {
  const result = spawnSync(platform === 'win32' ? 'where' : 'which', [name], {
    encoding: 'utf8',
  });
  if (result.status !== 0) return undefined;
  const first = result.stdout
    .split(/\r?\n/)
    .map((line) => line.trim())
    .find(Boolean);
  return first || undefined;
}

/**
 * Launch a Chrome-family browser with CDP bound to loopback on an ephemeral
 * port, then pin discovery to the announced port via applyPortOverride.
 *
 * Binary resolution: non-empty CDP_BROWSER_BINARY wins unconditionally,
 * otherwise LAUNCH_BINARY_NAMES are probed on PATH in order. Profile is
 * CDP_PROFILE_DIR or <runtime>/browser-profile.
 *
 * @param {{
 *   env?: NodeJS.ProcessEnv,
 *   platform?: NodeJS.Platform,
 *   pathProbe?: (name: string) => string | undefined,
 *   spawnImpl?: typeof spawn,
 *   pinPort?: (port: number, profileDir: string) => Promise<string>,
 * }} [deps]
 * @returns {Promise<{ binary: string, pid: number, port: number, profile: string, portFile: string }>}
 */
export async function launchBrowser(deps = {}) {
  const env = deps.env ?? process.env;
  const platform = deps.platform ?? process.platform;
  const pathProbe = deps.pathProbe ?? ((name) => probeExecutableOnPath(name, platform));
  const spawnImpl = deps.spawnImpl ?? spawn;
  const pinPort = deps.pinPort ?? applyPortOverride;

  const override = env.CDP_BROWSER_BINARY?.trim();
  let binary = override;
  if (!binary) {
    for (const name of LAUNCH_BINARY_NAMES) {
      const found = pathProbe(name);
      if (found) {
        binary = found;
        break;
      }
    }
  }
  if (!binary) {
    throw new BrowserNotInstalledError({
      searched: [...LAUNCH_BINARY_NAMES],
      override: override || undefined,
    });
  }

  const profile = resolveProfileDir(env);
  try {
    mkdirSync(profile, { recursive: true, mode: 0o700 });
    accessSync(profile, constants.R_OK | constants.W_OK | constants.X_OK);
  } catch (e) {
    throw new ProfileUnusableError({ dir: profile, reason: e instanceof Error ? e.message : String(e) });
  }

  const args = [
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    '--new-window',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--no-default-browser-check',
    'about:blank',
  ];
  const child = spawnImpl(binary, args, { detached: true, stdio: ['ignore', 'ignore', 'pipe'] });
  child.unref();

  return new Promise((resolvePromise, rejectPromise) => {
    let stderrBuf = '';
    let settled = false;

    /** @param {string} reason */
    const fail = (reason) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try { child.kill(); } catch {}
      rejectPromise(new BrowserCoreError(`Browser launch failed: ${reason}`, {
        code: 'browser_launch_failed',
        retryable: true,
        context: { binary, profile, reason },
      }));
    };

    const timer = setTimeout(() => {
      fail(`no DevTools announcement on stderr within ${LAUNCH_TIMEOUT / 1000}s`);
    }, LAUNCH_TIMEOUT);

    child.on?.('error', (err) => fail(`spawn error: ${err.message}`));
    child.on?.('exit', (code, signal) => {
      fail(`process exited before announcing DevTools (code=${code}, signal=${signal})`);
    });

    child.stderr.on('data', (chunk) => {
      if (settled) return;
      stderrBuf += chunk;
      const match = stderrBuf.match(/DevTools listening on (ws:\/\/\S+)/);
      if (!match) return;
      settled = true;
      clearTimeout(timer);
      const port = Number(new URL(match[1]).port);
      pinPort(port, profile)
        .then((portFile) => {
          child.stderr.destroy();
          resolvePromise({ binary, pid: /** @type {number} */ (child.pid), port, profile, portFile });
        })
        .catch((err) => {
          try { child.kill(); } catch {}
          rejectPromise(err);
        });
    });
  });
}

// ---------------------------------------------------------------------------
// Prefix resolution helpers
// ---------------------------------------------------------------------------

export const sleep = (/** @type {number} */ ms) => new Promise(r => setTimeout(r, ms));

/**
 * @param {string} prefix
 * @param {string[]} candidates
 * @param {string} [noun]
 * @param {string} [missingHint]
 */
export function resolvePrefix(prefix, candidates, noun = 'target', missingHint = '') {
  const upper = prefix.toUpperCase();
  const matches = candidates.filter(c => c.toUpperCase().startsWith(upper));
  if (matches.length === 0) {
    const hint = missingHint ? ` ${missingHint}` : '';
    throw new BrowserCoreError(`No ${noun} matching prefix "${prefix}".${hint}`, {
      code: 'prefix_not_found',
      retryable: false,
      context: { prefix, candidates },
    });
  }
  if (matches.length > 1) {
    throw new BrowserCoreError(`Ambiguous prefix "${prefix}" — matches ${matches.length} ${noun}s. Use more characters.`, {
      code: 'prefix_ambiguous',
      retryable: false,
      context: { prefix, matchCount: matches.length },
    });
  }
  return matches[0];
}

/** @param {string[]} targetIds */
export function getDisplayPrefixLength(targetIds) {
  if (targetIds.length === 0) return MIN_TARGET_PREFIX_LEN;
  const maxLen = Math.max(...targetIds.map(id => id.length));
  for (let len = MIN_TARGET_PREFIX_LEN; len <= maxLen; len++) {
    const prefixes = new Set(targetIds.map(id => id.slice(0, len).toUpperCase()));
    if (prefixes.size === targetIds.length) return len;
  }
  return maxLen;
}

// ---------------------------------------------------------------------------
// CDP WebSocket client
// ---------------------------------------------------------------------------

export class CDP {
  /** @type {WebSocket | undefined} */
  #ws;
  #id = 0;
  #pending = new Map();
  #eventHandlers = new Map();
  /** @type {Array<() => void>} */
  #closeHandlers = [];

  /** @param {string} wsUrl */
  async connect(wsUrl) {
    return new Promise((res, rej) => {
      this.#ws = new WebSocket(wsUrl);
      this.#ws.onopen = () => res(undefined);
      this.#ws.onerror = (e) => {
        const errorEvent = /** @type {{ message?: string, type?: string }} */ (e);
        rej(new ConnectionRefusedError({
          endpoint: wsUrl,
          reason: errorEvent.message || errorEvent.type || 'unknown',
        }));
      };
      this.#ws.onclose = () => this.#closeHandlers.forEach(h => h());
      this.#ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && this.#pending.has(msg.id)) {
          const { resolve: r, reject: j, method } = this.#pending.get(msg.id);
          this.#pending.delete(msg.id);
          if (msg.error) {
            j(new CDPProtocolError({ method, chrome_error: msg.error.message }));
          } else {
            r(msg.result);
          }
        } else if (msg.method && this.#eventHandlers.has(msg.method)) {
          for (const handler of [...this.#eventHandlers.get(msg.method)]) {
            handler(msg.params || {}, msg);
          }
        }
      };
    });
  }

  /**
   * @param {string} method
   * @param {Record<string, unknown>} [params]
   * @param {string} [sessionId]
   */
  send(method, params = {}, sessionId) {
    const id = ++this.#id;
    return new Promise((resolve, reject) => {
      this.#pending.set(id, { resolve, reject, method });
      /** @type {Record<string, unknown>} */
      const msg = { id, method, params };
      if (sessionId) msg.sessionId = sessionId;
      /** @type {WebSocket} */ (this.#ws).send(JSON.stringify(msg));
      setTimeout(() => {
        if (this.#pending.has(id)) {
          this.#pending.delete(id);
          reject(new BrowserCoreError(`Timeout: ${method}`, {
            code: 'cdp_timeout',
            retryable: true,
            context: { method, timeoutMs: TIMEOUT },
          }));
        }
      }, TIMEOUT);
    });
  }

  /**
   * @param {string} method
   * @param {(params: any, msg: any) => void} handler
   */
  onEvent(method, handler) {
    if (!this.#eventHandlers.has(method)) this.#eventHandlers.set(method, new Set());
    const handlers = this.#eventHandlers.get(method);
    handlers.add(handler);
    return () => {
      handlers.delete(handler);
      if (handlers.size === 0) this.#eventHandlers.delete(method);
    };
  }

  /**
   * @param {string} method
   * @param {number} [timeout]
   */
  waitForEvent(method, timeout = TIMEOUT) {
    let settled = false;
    /** @type {(() => void) | undefined} */
    let off;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    let timer;
    const promise = new Promise((res, rej) => {
      off = this.onEvent(method, (params) => {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        off?.();
        res(params);
      });
      timer = setTimeout(() => {
        if (settled) return;
        settled = true;
        off?.();
        rej(new BrowserCoreError(`Timeout waiting for event: ${method}`, {
          code: 'event_timeout',
          retryable: true,
          context: { method, timeoutMs: timeout },
        }));
      }, timeout);
    });
    return {
      promise,
      cancel() {
        if (settled) return;
        settled = true;
        if (timer) clearTimeout(timer);
        off?.();
      },
    };
  }

  /** @param {() => void} handler */
  onClose(handler) { this.#closeHandlers.push(handler); }
  close() { this.#ws?.close(); }
}

// ---------------------------------------------------------------------------
// Command implementations
// ---------------------------------------------------------------------------

/** @param {CDP} cdp */
async function getPages(cdp) {
  const { targetInfos } = /** @type {{ targetInfos: Array<{ targetId: string, type?: string, title: string, url: string }> }} */ (
    await cdp.send('Target.getTargets')
  );
  return targetInfos.filter((t) => t.type === 'page' && !t.url.startsWith('chrome://'));
}

/** @param {Array<{targetId: string, title: string, url: string}>} pages */
export function formatPageList(pages) {
  const prefixLen = getDisplayPrefixLength(pages.map(p => p.targetId));
  return pages.map(p => {
    const id = p.targetId.slice(0, prefixLen).padEnd(prefixLen);
    const title = p.title.substring(0, 54).padEnd(54);
    return `${id}  ${title}  ${p.url}`;
  }).join('\n');
}

/**
 * @typedef {object} AxNode
 * @property {string} nodeId
 * @property {string} [parentId]
 * @property {string[]} [childIds]
 * @property {{ value?: string }} [role]
 * @property {{ value?: string }} [name]
 * @property {{ value?: unknown }} [value]
 */

/** @param {AxNode} node @param {boolean} [compact] */
function shouldShowAxNode(node, compact = false) {
  const role = node.role?.value || '';
  const name = node.name?.value ?? '';
  const value = node.value?.value;
  if (compact && role === 'InlineTextBox') return false;
  return role !== 'none' && role !== 'generic' && !(name === '' && (value === '' || value == null));
}

/** @param {AxNode} node @param {number} depth */
function formatAxNode(node, depth) {
  const role = node.role?.value || '';
  const name = node.name?.value ?? '';
  const value = node.value?.value;
  const indent = '  '.repeat(Math.min(depth, 10));
  let line = `${indent}[${role}]`;
  if (name !== '') line += ` ${name}`;
  if (!(value === '' || value == null)) line += ` = ${JSON.stringify(value)}`;
  return line;
}

/** @param {AxNode} node @param {Map<string, AxNode>} nodesById @param {Map<string, AxNode[]>} childrenByParent */
function orderedAxChildren(node, nodesById, childrenByParent) {
  /** @type {AxNode[]} */
  const children = [];
  const seen = new Set();
  for (const childId of node.childIds || []) {
    const child = nodesById.get(childId);
    if (child && !seen.has(child.nodeId)) {
      seen.add(child.nodeId);
      children.push(child);
    }
  }
  for (const child of childrenByParent.get(node.nodeId) || []) {
    if (!seen.has(child.nodeId)) {
      seen.add(child.nodeId);
      children.push(child);
    }
  }
  return children;
}

/** @param {CDP} cdp @param {string} sid @param {boolean} [compact] */
async function snapshotStr(cdp, sid, compact = false) {
  const { nodes } = /** @type {{ nodes: AxNode[] }} */ (await cdp.send('Accessibility.getFullAXTree', {}, sid));
  /** @type {Map<string, AxNode>} */
  const nodesById = new Map(nodes.map((n) => [n.nodeId, n]));
  /** @type {Map<string, AxNode[]>} */
  const childrenByParent = new Map();
  for (const node of nodes) {
    if (!node.parentId) continue;
    const siblings = childrenByParent.get(node.parentId);
    if (siblings) siblings.push(node);
    else childrenByParent.set(node.parentId, [node]);
  }

  /** @type {string[]} */
  const lines = [];
  const visited = new Set();
  /** @param {AxNode} node @param {number} depth */
  function visit(node, depth) {
    if (!node || visited.has(node.nodeId)) return;
    visited.add(node.nodeId);
    if (shouldShowAxNode(node, compact)) lines.push(formatAxNode(node, depth));
    for (const child of orderedAxChildren(node, nodesById, childrenByParent)) {
      visit(child, depth + 1);
    }
  }

  const roots = nodes.filter((n) => !n.parentId || !nodesById.has(n.parentId));
  for (const root of roots) visit(root, 0);
  for (const node of nodes) visit(node, 0);

  return lines.join('\n');
}

/** @param {CDP} cdp @param {string} sid @param {string} expression */
async function evalStr(cdp, sid, expression) {
  await cdp.send('Runtime.enable', {}, sid);
  const result = await cdp.send('Runtime.evaluate', {
    expression, returnByValue: true, awaitPromise: true,
  }, sid);
  if (result.exceptionDetails) {
    throw new ActionFailedError({
      action: 'eval',
      underlying: result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'unknown',
    });
  }
  const val = result.result.value;
  return typeof val === 'object' ? JSON.stringify(val, null, 2) : String(val ?? '');
}

/** @param {CDP} cdp @param {string} sid @param {string} [filePath] @param {string} [targetId] */
async function shotStr(cdp, sid, filePath, targetId) {
  let dpr = 1;
  try {
    const { deviceScaleFactor } = await cdp.send('Emulation.getDeviceMetricsOverride', {}, sid).catch(() => ({}));
    if (deviceScaleFactor) dpr = deviceScaleFactor;
  } catch {}
  if (dpr === 1) {
    try {
      const raw = await evalStr(cdp, sid, 'window.devicePixelRatio');
      const parsed = parseFloat(raw);
      if (parsed > 0) dpr = parsed;
    } catch {}
  }

  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' }, sid);
  const out = filePath || resolve(RUNTIME_DIR, `screenshot-${(targetId || 'unknown').slice(0, 8)}.png`);
  writeFileSync(out, Buffer.from(data, 'base64'));

  const lines = [out];
  lines.push(`Screenshot saved. Device pixel ratio (DPR): ${dpr}`);
  lines.push(`Coordinate mapping:`);
  lines.push(`  Screenshot pixels → CSS pixels (for CDP Input events): divide by ${dpr}`);
  lines.push(`  e.g. screenshot point (${Math.round(100 * dpr)}, ${Math.round(200 * dpr)}) → CSS (100, 200) → use clickxy <target> 100 200`);
  if (dpr !== 1) {
    lines.push(`  On this ${dpr}x display: CSS px = screenshot px / ${dpr} ≈ screenshot px × ${Math.round(100/dpr)/100}`);
  }
  return lines.join('\n');
}

/** @param {CDP} cdp @param {string} sid @param {string} [selector] */
async function htmlStr(cdp, sid, selector) {
  const expr = selector
    ? `document.querySelector(${JSON.stringify(selector)})?.outerHTML || 'Element not found'`
    : `document.documentElement.outerHTML`;
  return evalStr(cdp, sid, expr);
}

/** @param {CDP} cdp @param {string} sid @param {number} [timeoutMs] */
async function waitForDocumentReady(cdp, sid, timeoutMs = NAVIGATION_TIMEOUT) {
  const deadline = Date.now() + timeoutMs;
  let lastState = '';
  /** @type {Error | undefined} */
  let lastError;
  while (Date.now() < deadline) {
    try {
      const state = await evalStr(cdp, sid, 'document.readyState');
      lastState = state;
      if (state === 'complete') return;
    } catch (e) {
      lastError = /** @type {Error} */ (e);
    }
    await sleep(200);
  }
  throw new ActionFailedError({
    action: 'navigate.waitForReady',
    underlying: lastState
      ? `timed out (last readyState: ${lastState})`
      : lastError?.message || 'timed out waiting for navigation',
    retryable: true,
  });
}

/**
 * @param {unknown} raw
 * @param {string} action
 * @returns {Record<string, unknown>}
 */
function commandRecord(raw, action) {
  if (raw === undefined) return {};
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new ActionFailedError({ action, underlying: 'arguments must be an object' });
  }
  return /** @type {Record<string, unknown>} */ (raw);
}

/**
 * @param {Record<string, unknown>} raw
 * @param {string} key
 * @param {string} action
 * @param {string} [label]
 * @returns {string}
 */
function requiredString(raw, key, action, label = key) {
  const value = raw[key];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new ActionFailedError({ action, underlying: `${label} required` });
  }
  return value;
}

/**
 * @param {unknown} value
 * @param {string} action
 * @param {string} label
 * @returns {boolean}
 */
function parseBooleanLike(value, action, label) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  throw new ActionFailedError({ action, underlying: `${label} must be true or false` });
}

/**
 * @param {unknown} value
 * @param {string} action
 * @param {string} label
 * @returns {number}
 */
function parsePositiveIntegerLike(value, action, label) {
  const numeric = typeof value === 'number'
    ? value
    : typeof value === 'string' && /^\d+$/.test(value.trim())
      ? Number(value.trim())
      : Number.NaN;
  if (!Number.isInteger(numeric) || numeric <= 0) {
    throw new ActionFailedError({ action, underlying: `${label} must be a positive integer` });
  }
  return numeric;
}

/**
 * @param {unknown} value
 * @param {string} action
 * @param {string} label
 * @returns {number}
 */
function parsePositiveNumberLike(value, action, label) {
  const numeric = typeof value === 'number'
    ? value
    : typeof value === 'string'
      ? Number(value.trim())
      : Number.NaN;
  if (!Number.isFinite(numeric) || numeric <= 0) {
    throw new ActionFailedError({ action, underlying: `${label} must be a positive number` });
  }
  return numeric;
}

/**
 * @param {unknown} value
 * @param {string} action
 * @param {string} label
 * @returns {UserAgentBrandVersion[]}
 */
function normalizeUserAgentBrandVersionList(value, action, label) {
  if (!Array.isArray(value)) {
    throw new ActionFailedError({ action, underlying: `${label} must be an array` });
  }
  return value.map((entry, index) => {
    if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) {
      throw new ActionFailedError({
        action,
        underlying: `${label}[${index}] must be an object`,
      });
    }
    const record = /** @type {Record<string, unknown>} */ (entry);
    const brand = requiredString(record, 'brand', action, `${label}[${index}].brand`);
    const version = requiredString(record, 'version', action, `${label}[${index}].version`);
    return { brand, version };
  });
}

/**
 * @param {unknown} value
 * @param {string} action
 * @returns {UserAgentMetadata}
 */
function normalizeUserAgentMetadata(value, action) {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new ActionFailedError({ action, underlying: 'userAgentMetadata must be an object' });
  }
  const record = /** @type {Record<string, unknown>} */ (value);
  const architecture = requiredString(record, 'architecture', action, 'userAgentMetadata.architecture');
  const bitness = requiredString(record, 'bitness', action, 'userAgentMetadata.bitness');
  const platform = requiredString(record, 'platform', action, 'userAgentMetadata.platform');
  const platformVersion = requiredString(record, 'platformVersion', action, 'userAgentMetadata.platformVersion');
  const model = typeof record.model === 'string' ? record.model : '';
  return {
    architecture,
    bitness,
    brands: normalizeUserAgentBrandVersionList(record.brands, action, 'userAgentMetadata.brands'),
    fullVersionList: normalizeUserAgentBrandVersionList(
      record.fullVersionList,
      action,
      'userAgentMetadata.fullVersionList'
    ),
    mobile: parseBooleanLike(record.mobile, action, 'userAgentMetadata.mobile'),
    model,
    platform,
    platformVersion,
    wow64: parseBooleanLike(record.wow64, action, 'userAgentMetadata.wow64'),
  };
}

/**
 * @param {CDP} cdp
 * @param {string} sid
 * @param {string} expression
 * @param {string} action
 * @param {boolean} [awaitPromise]
 * @returns {Promise<unknown>}
 */
async function runtimeEvaluateValue(cdp, sid, expression, action, awaitPromise = false) {
  const response = await cdp.send('Runtime.evaluate', {
    expression,
    awaitPromise,
    returnByValue: true,
  }, sid);
  if (response.exceptionDetails) {
    throw new ActionFailedError({
      action,
      underlying: response.exceptionDetails.text || 'Runtime.evaluate raised an exception',
    });
  }
  return response.result?.value;
}

/**
 * @param {CDP} cdp
 * @param {string} sid
 * @returns {Promise<UserAgentBaseline>}
 */
async function captureUserAgentBaseline(cdp, sid) {
  const userAgentValue = await runtimeEvaluateValue(cdp, sid, 'navigator.userAgent', 'set_user_agent');
  if (typeof userAgentValue !== 'string' || userAgentValue.trim() === '') {
    throw new ActionFailedError({
      action: 'set_user_agent',
      underlying: 'navigator.userAgent did not return a non-empty string',
    });
  }
  const metadataExpression = `(() => {
    if (!navigator.userAgentData || typeof navigator.userAgentData.getHighEntropyValues !== 'function') {
      throw new Error('navigator.userAgentData.getHighEntropyValues unavailable');
    }
    return navigator.userAgentData.getHighEntropyValues(${JSON.stringify(USER_AGENT_METADATA_HINTS)});
  })()`;
  const metadataValue = await runtimeEvaluateValue(cdp, sid, metadataExpression, 'set_user_agent', true);
  return {
    userAgent: userAgentValue,
    userAgentMetadata: normalizeUserAgentMetadata(metadataValue, 'set_user_agent'),
  };
}

/**
 * @param {unknown} error
 * @returns {string}
 */
function errorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

/**
 * @param {StopCleanupFailure[]} failures
 * @returns {{ ok: true, result: '', stopAfter: true } | { ok: false, error: string, errorJson: { failures: StopCleanupFailure[] }, stopAfter: true }}
 */
function buildStopCleanupResult(failures) {
  if (failures.length === 0) {
    return { ok: true, result: '', stopAfter: true };
  }
  return {
    ok: false,
    error: failures
      .map((failure) => `cleanup failed for ${failure.surface} (${failure.source_action}): ${failure.underlying}`)
      .join('; '),
    errorJson: { failures },
    stopAfter: true,
  };
}

/**
 * @param {Array<[string, string, () => Promise<void>] >} entries
 * @returns {Promise<CleanupFailure[]>}
 */
export async function drainEntries(entries) {
  /** @type {CleanupFailure[]} */
  const failures = [];
  for (let index = entries.length - 1; index >= 0; index -= 1) {
    const [surface, source_action, cleanup] = entries[index];
    try {
      await Promise.resolve().then(() => cleanup());
    } catch (error) {
      failures.push({
        surface,
        source_action,
        error: errorMessage(error),
      });
    }
  }
  return failures;
}

/**
 * @param {() => Promise<CleanupFailure[]>} runDrain
 * @param {number} [timeoutMs]
 * @returns {Promise<{ ok: true, result: '', stopAfter: true } | { ok: false, error: string, errorJson: { failures: StopCleanupFailure[] }, stopAfter: true }>}
 */
async function drainForStop(runDrain, timeoutMs = STOP_DRAIN_TIMEOUT) {
  let timer = /** @type {NodeJS.Timeout | undefined} */ (undefined);
  const timedOut = /** @type {const} */ ({ timedOut: true });
  try {
    const outcome = await Promise.race([
      Promise.resolve().then(() => runDrain()),
      new Promise((resolve) => {
        timer = setTimeout(() => resolve(timedOut), timeoutMs);
      }),
    ]);
    if (outcome === timedOut) {
      return buildStopCleanupResult([{
        surface: '<timeout>',
        source_action: 'stop',
        underlying: `drain exceeded ${timeoutMs / 1000}s timeout`,
      }]);
    }
    const failures = /** @type {CleanupFailure[]} */ (outcome);
    return buildStopCleanupResult(failures.map((failure) => ({
      surface: failure.surface,
      source_action: failure.source_action,
      underlying: failure.error,
    })));
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * @param {unknown} raw
 * @returns {{ selector: string, state: 'present' | 'absent', timeoutMs: number }}
 */
export function normalizeWaitForSelector(raw) {
  const record = commandRecord(raw, 'wait_for_selector');
  const selector = requiredString(record, 'selector', 'wait_for_selector', 'selector');
  const stateRaw = record.state;
  const state = stateRaw === undefined ? 'present' : stateRaw;
  if (state !== 'present' && state !== 'absent') {
    throw new ActionFailedError({
      action: 'wait_for_selector',
      underlying: 'state must be "present" or "absent"',
    });
  }
  const timeoutRaw = record.timeout_ms;
  if (timeoutRaw === undefined) {
    return { selector, state, timeoutMs: 10000 };
  }
  const timeoutMs = typeof timeoutRaw === 'number' ? timeoutRaw : Number(timeoutRaw);
  if (!Number.isFinite(timeoutMs)) {
    throw new ActionFailedError({
      action: 'wait_for_selector',
      underlying: 'timeout_ms must be a finite number',
    });
  }
  return {
    selector,
    state,
    timeoutMs: Math.min(Math.max(Math.trunc(timeoutMs), 0), NAVIGATION_TIMEOUT),
  };
}

/** @param {CDP} cdp @param {string} sid @param {{ selector: string, state: 'present' | 'absent', timeoutMs: number }} waitArgs */
async function waitForSelectorStr(cdp, sid, waitArgs) {
  const deadline = Date.now() + waitArgs.timeoutMs;
  while (Date.now() < deadline) {
    const raw = await evalStr(cdp, sid, `!!document.querySelector(${JSON.stringify(waitArgs.selector)})`);
    const found = raw === 'true';
    if (waitArgs.state === 'present' ? found : !found) {
      return `Selector ${waitArgs.selector} is ${waitArgs.state}`;
    }
    await sleep(150);
  }
  throw new ActionFailedError({
    action: 'wait_for_selector',
    selector: waitArgs.selector,
    underlying: `timed out waiting for ${waitArgs.selector} to be ${waitArgs.state}`,
    retryable: true,
  });
}

/** @param {CDP} cdp @param {string} sid @param {string} url */
async function navStr(cdp, sid, url) {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      throw new ActionFailedError({
        action: 'navigate',
        underlying: `Only http/https URLs allowed, got: ${url}`,
      });
    }
  } catch (e) {
    if (e instanceof ActionFailedError) throw e;
    throw new ActionFailedError({
      action: 'navigate',
      underlying: `Invalid URL: ${url}`,
    });
  }
  await cdp.send('Page.enable', {}, sid);
  const loadEvent = cdp.waitForEvent('Page.loadEventFired', NAVIGATION_TIMEOUT);
  const result = await cdp.send('Page.navigate', { url }, sid);
  if (result.errorText) {
    loadEvent.cancel();
    throw new ActionFailedError({
      action: 'navigate',
      underlying: result.errorText,
      retryable: true,
    });
  }
  if (result.loaderId) {
    await loadEvent.promise;
  } else {
    loadEvent.cancel();
  }
  await waitForDocumentReady(cdp, sid, 5000);
  return `Navigated to ${url}`;
}

/**
 * @param {unknown} raw
 * @returns {{ steps: number }}
 */
export function normalizeBack(raw) {
  const record = commandRecord(raw, 'back');
  if (record.steps === undefined) return { steps: 1 };
  const steps = typeof record.steps === 'number' ? record.steps : Number(record.steps);
  if (!Number.isFinite(steps) || !Number.isInteger(steps)) {
    throw new ActionFailedError({ action: 'back', underlying: 'steps must be an integer' });
  }
  return { steps: Math.max(steps, 1) };
}

/** @param {CDP} cdp @param {string} sid @param {{ steps: number }} backArgs */
async function backStr(cdp, sid, backArgs) {
  await cdp.send('Page.enable', {}, sid);
  const { entries, currentIndex } = await cdp.send('Page.getNavigationHistory', {}, sid);
  const targetIndex = currentIndex - backArgs.steps;
  if (targetIndex < 0 || !entries[targetIndex]) {
    throw new ActionFailedError({
      action: 'back',
      underlying: `no history entry ${backArgs.steps} back`,
    });
  }
  const loadEvent = cdp.waitForEvent('Page.loadEventFired', NAVIGATION_TIMEOUT);
  await cdp.send('Page.navigateToHistoryEntry', { entryId: entries[targetIndex].id }, sid);
  await loadEvent.promise;
  await waitForDocumentReady(cdp, sid, 5000);
  return entries[targetIndex].url;
}

/**
 * @param {unknown} raw
 * @returns {{ ignoreCache: boolean }}
 */
export function normalizeReload(raw) {
  const record = commandRecord(raw, 'reload');
  if (record.ignore_cache === undefined) return { ignoreCache: false };
  if (typeof record.ignore_cache !== 'boolean') {
    throw new ActionFailedError({
      action: 'reload',
      underlying: 'ignore_cache must be true or false',
    });
  }
  return { ignoreCache: record.ignore_cache };
}

/** @param {CDP} cdp @param {string} sid @param {{ ignoreCache: boolean }} reloadArgs */
async function reloadStr(cdp, sid, reloadArgs) {
  await cdp.send('Page.enable', {}, sid);
  const loadEvent = cdp.waitForEvent('Page.loadEventFired', NAVIGATION_TIMEOUT);
  await cdp.send('Page.reload', { ignoreCache: reloadArgs.ignoreCache }, sid);
  await loadEvent.promise;
  await waitForDocumentReady(cdp, sid, 5000);
  return 'Reloaded current page';
}

/** @param {CDP} cdp @param {string} sid */
async function netStr(cdp, sid) {
  const raw = await evalStr(cdp, sid, `JSON.stringify(performance.getEntriesByType('resource').map(e => ({
    name: e.name.substring(0, 120), type: e.initiatorType,
    duration: Math.round(e.duration), size: e.transferSize
  })))`);
  return JSON.parse(raw).map((/** @type {{ name: string, type: string, duration: number, size?: number }} */ e) =>
    `${String(e.duration).padStart(5)}ms  ${String(e.size || '?').padStart(8)}B  ${e.type.padEnd(8)}  ${e.name}`
  ).join('\n');
}

/** @param {CDP} cdp @param {string} sid @param {string} selector */
async function clickStr(cdp, sid, selector) {
  if (!selector) throw new ActionFailedError({ action: 'click', underlying: 'CSS selector required' });
  const expr = `
    (function() {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return { ok: false, error: 'Element not found: ' + ${JSON.stringify(selector)} };
      el.scrollIntoView({ block: 'center' });
      el.click();
      return { ok: true, tag: el.tagName, text: el.textContent.trim().substring(0, 80) };
    })()
  `;
  const result = await evalStr(cdp, sid, expr);
  const r = JSON.parse(result);
  if (!r.ok) throw new ActionFailedError({ action: 'click', selector, underlying: r.error, retryable: true });
  return `Clicked <${r.tag}> "${r.text}"`;
}

/**
 * @param {unknown} raw
 * @returns {{ kind: 'selector', selector: string } | { kind: 'delta', x: number, y: number | null }}
 */
export function normalizeScroll(raw) {
  const record = commandRecord(raw, 'scroll');
  const hasSelector = record.selector !== undefined;
  const hasX = record.x !== undefined;
  const hasY = record.y !== undefined;
  if (hasSelector && (hasX || hasY)) {
    throw new ActionFailedError({
      action: 'scroll',
      underlying: 'selector cannot be combined with x or y',
    });
  }
  if (hasSelector) {
    return { kind: 'selector', selector: requiredString(record, 'selector', 'scroll', 'selector') };
  }
  const x = record.x === undefined ? 0 : (typeof record.x === 'number' ? record.x : Number(record.x));
  if (!Number.isFinite(x)) {
    throw new ActionFailedError({ action: 'scroll', underlying: 'x must be a finite number' });
  }
  const y = record.y === undefined ? null : (typeof record.y === 'number' ? record.y : Number(record.y));
  if (y !== null && !Number.isFinite(y)) {
    throw new ActionFailedError({ action: 'scroll', underlying: 'y must be a finite number' });
  }
  return { kind: 'delta', x, y };
}

/** @param {CDP} cdp @param {string} sid @param {{ kind: 'selector', selector: string } | { kind: 'delta', x: number, y: number | null }} scrollArgs */
async function scrollStr(cdp, sid, scrollArgs) {
  const expr = scrollArgs.kind === 'selector'
    ? `
      (function() {
        const el = document.querySelector(${JSON.stringify(scrollArgs.selector)});
        if (!el) return { ok: false, error: 'Element not found: ' + ${JSON.stringify(scrollArgs.selector)} };
        el.scrollIntoView({ block: 'center', inline: 'nearest' });
        return { ok: true };
      })()
    `
    : `
      (function() {
        const deltaX = ${JSON.stringify(scrollArgs.x)};
        const deltaY = ${JSON.stringify(scrollArgs.y)};
        window.scrollBy({
          left: deltaX,
          top: deltaY === null ? window.innerHeight : deltaY,
          behavior: 'auto'
        });
        return { ok: true };
      })()
    `;
  const raw = await evalStr(cdp, sid, expr);
  const result = JSON.parse(raw);
  if (!result.ok) {
    throw new ActionFailedError({
      action: 'scroll',
      selector: scrollArgs.kind === 'selector' ? scrollArgs.selector : undefined,
      underlying: result.error,
      retryable: scrollArgs.kind === 'selector',
    });
  }
  return scrollArgs.kind === 'selector'
    ? `Scrolled ${scrollArgs.selector} into view`
    : `Scrolled by (${scrollArgs.x}, ${scrollArgs.y === null ? 'window.innerHeight' : scrollArgs.y})`;
}

/**
 * @param {unknown} raw
 * @returns {{ dx: number, dy: number }}
 */
export function normalizeWheel(raw) {
  const record = commandRecord(raw, 'wheel');
  const dx = typeof record.dx === 'number' ? record.dx : Number(record.dx);
  if (!Number.isFinite(dx)) {
    throw new ActionFailedError({ action: 'wheel', underlying: 'dx must be a finite number' });
  }
  const dy = typeof record.dy === 'number' ? record.dy : Number(record.dy);
  if (!Number.isFinite(dy)) {
    throw new ActionFailedError({ action: 'wheel', underlying: 'dy must be a finite number' });
  }
  return { dx, dy };
}

/** @param {CDP} cdp @param {string} sid @param {{ dx: number, dy: number }} wheelArgs */
async function wheelStr(cdp, sid, wheelArgs) {
  // Input.dispatchMouseEvent type=mouseWheel never resolves in headless
  // Chromium 153 (cdp_timeout); synthesizeScrollGesture is the working sender.
  // CDP distance signs are gesture-relative: positive yDistance scrolls up,
  // so wheel-positive deltas (down/right) negate.
  await cdp.send('Input.synthesizeScrollGesture', {
    x: 0,
    y: 0,
    xDistance: -wheelArgs.dx,
    yDistance: -wheelArgs.dy,
  }, sid);
  return `Wheel scrolled by (${wheelArgs.dx}, ${wheelArgs.dy})`;
}

/**
 * @param {unknown} raw
 * @returns {{ selector: string, matchBy: 'value' | 'label', needle: string }}
 */
export function normalizeSelectOption(raw) {
  const record = commandRecord(raw, 'select_option');
  const selector = requiredString(record, 'selector', 'select_option', 'selector');
  const hasValue = record.value !== undefined;
  const hasLabel = record.label !== undefined;
  if (hasValue === hasLabel) {
    throw new ActionFailedError({
      action: 'select_option',
      underlying: 'exactly one of value or label is required',
    });
  }
  if (hasValue) {
    return {
      selector,
      matchBy: 'value',
      needle: requiredString(record, 'value', 'select_option', 'value'),
    };
  }
  return {
    selector,
    matchBy: 'label',
    needle: requiredString(record, 'label', 'select_option', 'label'),
  };
}

/** @param {CDP} cdp @param {string} sid @param {{ selector: string, matchBy: 'value' | 'label', needle: string }} selectArgs */
async function selectOptionStr(cdp, sid, selectArgs) {
  const expr = `
    (function() {
      const selector = ${JSON.stringify(selectArgs.selector)};
      const matchBy = ${JSON.stringify(selectArgs.matchBy)};
      const needle = ${JSON.stringify(selectArgs.needle)};
      const el = document.querySelector(selector);
      if (!el) return { ok: false, error: 'Element not found: ' + selector };
      if (el.tagName !== 'SELECT') return { ok: false, error: 'Element is not a <select>: ' + selector };
      const options = Array.from(el.options);
      const chosen = options.find((option) =>
        matchBy === 'value'
          ? option.value === needle
          : (option.label || option.text) === needle
      );
      if (!chosen) {
        return {
          ok: false,
          error: matchBy === 'value'
            ? 'Option value not found: ' + needle
            : 'Option label not found: ' + needle
        };
      }
      el.value = chosen.value;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
      return { ok: true, chosen: chosen.value, label: chosen.label || chosen.text };
    })()
  `;
  const raw = await evalStr(cdp, sid, expr);
  const result = JSON.parse(raw);
  if (!result.ok) {
    throw new ActionFailedError({
      action: 'select_option',
      selector: selectArgs.selector,
      underlying: result.error,
      retryable: true,
    });
  }
  return `Selected ${result.label} (${result.chosen})`;
}

/** @param {CDP} cdp @param {string} sid @param {string|number} x @param {string|number} y */
async function clickXyStr(cdp, sid, x, y) {
  const cx = typeof x === 'number' ? x : parseFloat(x);
  const cy = typeof y === 'number' ? y : parseFloat(y);
  if (isNaN(cx) || isNaN(cy)) {
    throw new ActionFailedError({ action: 'clickxy', underlying: 'x and y must be numbers (CSS pixels)' });
  }
  const base = { x: cx, y: cy, button: 'left', clickCount: 1, modifiers: 0 };
  await cdp.send('Input.dispatchMouseEvent', { ...base, type: 'mouseMoved' }, sid);
  await cdp.send('Input.dispatchMouseEvent', { ...base, type: 'mousePressed' }, sid);
  await sleep(50);
  await cdp.send('Input.dispatchMouseEvent', { ...base, type: 'mouseReleased' }, sid);
  return `Clicked at CSS (${cx}, ${cy})`;
}

/** @param {CDP} cdp @param {string} sid @param {string} text */
async function typeStr(cdp, sid, text) {
  if (text == null || text === '') {
    throw new ActionFailedError({ action: 'type', underlying: 'text required' });
  }
  await cdp.send('Input.insertText', { text }, sid);
  return `Typed ${text.length} characters`;
}

/**
 * @param {unknown} raw
 * @returns {{ key: string, modifiers: number }}
 */
export function normalizePressKey(raw) {
  const record = commandRecord(raw, 'press_key');
  const key = requiredString(record, 'key', 'press_key', 'key');
  const modifiers = record.modifiers;
  if (modifiers === undefined) {
    return { key, modifiers: 0 };
  }
  const list = Array.isArray(modifiers)
    ? modifiers
    : typeof modifiers === 'string'
      ? modifiers.split(',').map((entry) => entry.trim()).filter(Boolean)
      : null;
  if (!list || !list.every((entry) => typeof entry === 'string')) {
    throw new ActionFailedError({
      action: 'press_key',
      underlying: 'modifiers must be an array of strings',
    });
  }
  let bitmask = 0;
  for (const entry of list) {
    const normalized = entry.trim().toLowerCase();
    const bit = MODIFIER_BITS[normalized];
    if (!bit) {
      throw new ActionFailedError({
        action: 'press_key',
        underlying: `unknown modifier: ${entry}`,
      });
    }
    bitmask |= bit;
  }
  return { key, modifiers: bitmask };
}

/** @param {CDP} cdp @param {string} sid @param {{ key: string, modifiers: number }} pressArgs */
async function pressKeyStr(cdp, sid, pressArgs) {
  const base = { key: pressArgs.key, modifiers: pressArgs.modifiers };
  await cdp.send('Input.dispatchKeyEvent', { ...base, type: 'keyDown' }, sid);
  await cdp.send('Input.dispatchKeyEvent', { ...base, type: 'keyUp' }, sid);
  return `Pressed ${pressArgs.key}`;
}

/**
 * @param {unknown} raw
 * @param {string} workspaceRoot
 * @returns {{ selector: string, absolutePath: string }}
 */
export function normalizeUploadFile(raw, workspaceRoot) {
  const record = commandRecord(raw, 'upload_file');
  const selector = requiredString(record, 'selector', 'upload_file', 'selector');
  const filePath = requiredString(record, 'path', 'upload_file', 'path');
  if (isAbsolute(filePath)) {
    throw new ActionFailedError({
      action: 'upload_file',
      underlying: 'path must be workspace-relative',
    });
  }
  const root = resolve(workspaceRoot);
  const absolutePath = resolve(root, filePath);
  const rootWithSep = root.endsWith(sep) ? root : root + sep;
  if (absolutePath !== root && !absolutePath.startsWith(rootWithSep)) {
    throw new ActionFailedError({
      action: 'upload_file',
      underlying: 'path escapes workspace root',
    });
  }
  if (!existsSync(absolutePath)) {
    throw new ActionFailedError({
      action: 'upload_file',
      underlying: `path does not exist: ${filePath}`,
    });
  }
  return { selector, absolutePath };
}

/** @param {CDP} cdp @param {string} sid @param {{ selector: string, absolutePath: string }} uploadArgs */
async function uploadFileStr(cdp, sid, uploadArgs) {
  await cdp.send('DOM.enable', {}, sid);
  const { root } = await cdp.send('DOM.getDocument', {}, sid);
  const { nodeId } = await cdp.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector: uploadArgs.selector,
  }, sid);
  if (!nodeId) {
    throw new ActionFailedError({
      action: 'upload_file',
      selector: uploadArgs.selector,
      underlying: `Element not found: ${uploadArgs.selector}`,
      retryable: true,
    });
  }
  await cdp.send('DOM.setFileInputFiles', {
    nodeId,
    files: [uploadArgs.absolutePath],
  }, sid);
  return `Uploaded ${uploadArgs.absolutePath}`;
}

/**
 * @param {string|number|undefined} value
 * @param {'latitude'|'longitude'} field
 */
function parseCoordinate(value, field) {
  const numeric = typeof value === 'number'
    ? value
    : parseStrictCoordinateString(value, field);
  if (!Number.isFinite(numeric)) {
    throw new ActionFailedError({
      action: 'set_geolocation',
      underlying: `${field} must be a finite number`,
    });
  }
  return numeric;
}

/**
 * @param {string|number|undefined} value
 * @returns {number}
 */
function parseAccuracy(value) {
  if (value === undefined) return 100;
  const numeric = typeof value === 'number'
    ? value
    : parseStrictAccuracyString(value);
  if (!Number.isInteger(numeric) || numeric <= 0) {
    throw new ActionFailedError({
      action: 'set_geolocation',
      underlying: 'accuracy must be a positive integer',
    });
  }
  return numeric;
}

/**
 * @param {string|number|undefined} value
 * @param {'latitude'|'longitude'} field
 * @returns {number}
 */
function parseStrictCoordinateString(value, field) {
  const raw = String(value ?? '').trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
    throw new ActionFailedError({
      action: 'set_geolocation',
      underlying: `${field} must be a finite number`,
    });
  }
  return Number(raw);
}

/**
 * @param {string|number|undefined} value
 * @returns {number}
 */
function parseStrictAccuracyString(value) {
  const raw = String(value ?? '').trim();
  if (!/^\d+$/.test(raw)) {
    throw new ActionFailedError({
      action: 'set_geolocation',
      underlying: 'accuracy must be a positive integer',
    });
  }
  return Number(raw);
}

/**
 * @param {{ latitude: string|number|undefined, longitude: string|number|undefined, accuracy?: string|number|undefined }} params
 */
export function normalizeGeolocationOverride(params) {
  return {
    latitude: parseCoordinate(params.latitude, 'latitude'),
    longitude: parseCoordinate(params.longitude, 'longitude'),
    accuracy: parseAccuracy(params.accuracy),
  };
}

/** @param {CDP} cdp @param {string} sid @param {string|number} latitude @param {string|number} longitude @param {string|number|undefined} accuracy */
async function setGeolocationStr(cdp, sid, latitude, longitude, accuracy) {
  const override = normalizeGeolocationOverride({ latitude, longitude, accuracy });
  await cdp.send('Emulation.setGeolocationOverride', override, sid);
  return `Geolocation override set to ${override.latitude}, ${override.longitude} (${override.accuracy}m)`;
}

/**
 * @param {string|undefined} locale
 * @param {string|undefined} acceptLanguage
 * @returns {{ locale: string, acceptLanguage: string }}
 */
export function normalizeSetLocale(locale, acceptLanguage) {
  const trimmed = String(locale ?? '').trim();
  if (!/^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/.test(trimmed)) {
    throw new ActionFailedError({
      action: 'set_locale',
      underlying: 'locale must be a BCP 47 tag such as de-DE',
    });
  }
  const language = trimmed.split('-')[0].toLowerCase();
  const resolvedAcceptLanguage = acceptLanguage === undefined
    ? (language === trimmed.toLowerCase() ? trimmed : `${trimmed},${language};q=0.9`)
    : String(acceptLanguage).trim();
  if (!resolvedAcceptLanguage) {
    throw new ActionFailedError({
      action: 'set_locale',
      underlying: 'accept-language must be non-empty when provided',
    });
  }
  return { locale: trimmed, acceptLanguage: resolvedAcceptLanguage };
}

/** @param {CDP} cdp @param {string} sid @param {{ locale: string, acceptLanguage: string }} localeArgs */
async function setLocaleStr(cdp, sid, localeArgs) {
  await cdp.send('Emulation.setLocaleOverride', { locale: localeArgs.locale }, sid);
  await cdp.send('Network.enable', {}, sid);
  await cdp.send('Network.setExtraHTTPHeaders', {
    headers: { 'Accept-Language': localeArgs.acceptLanguage },
  }, sid);
  return `Locale override set to ${localeArgs.locale} (Accept-Language: ${localeArgs.acceptLanguage})`;
}

/**
 * @param {string|undefined} timezoneId
 * @returns {{ timezoneId: string }}
 */
export function normalizeSetTimezone(timezoneId) {
  const trimmed = String(timezoneId ?? '').trim();
  if (!/^[A-Za-z_]+(\/[A-Za-z0-9_+\-]+)+$|^UTC$/.test(trimmed)) {
    throw new ActionFailedError({
      action: 'set_timezone',
      underlying: 'timezone must be an IANA id such as Europe/Zagreb',
    });
  }
  return { timezoneId: trimmed };
}

/** @param {CDP} cdp @param {string} sid @param {{ timezoneId: string }} timezoneArgs */
async function setTimezoneStr(cdp, sid, timezoneArgs) {
  await cdp.send('Emulation.setTimezoneOverride', { timezoneId: timezoneArgs.timezoneId }, sid);
  return `Timezone override set to ${timezoneArgs.timezoneId}`;
}

/**
 * @param {unknown} raw
 * @returns {{ width: number, height: number, deviceScaleFactor: number, mobile: boolean }}
 */
export function normalizeSetViewport(raw) {
  const record = commandRecord(raw, 'set_viewport');
  return {
    width: parsePositiveIntegerLike(record.width, 'set_viewport', 'width'),
    height: parsePositiveIntegerLike(record.height, 'set_viewport', 'height'),
    deviceScaleFactor: record.deviceScaleFactor === undefined
      ? 1
      : parsePositiveNumberLike(record.deviceScaleFactor, 'set_viewport', 'deviceScaleFactor'),
    mobile: record.mobile === undefined
      ? false
      : parseBooleanLike(record.mobile, 'set_viewport', 'mobile'),
  };
}

/** @param {CDP} cdp @param {string} sid @param {{ width: number, height: number, deviceScaleFactor: number, mobile: boolean }} viewportArgs */
async function setViewportStr(cdp, sid, viewportArgs) {
  await cdp.send('Emulation.setDeviceMetricsOverride', viewportArgs, sid);
  return `Viewport set to ${viewportArgs.width}x${viewportArgs.height} @ ${viewportArgs.deviceScaleFactor}x (mobile=${viewportArgs.mobile})`;
}

/**
 * @param {unknown} raw
 * @returns {{ value: 'reduced-motion' | 'none' }}
 */
export function normalizeEmulateMedia(raw) {
  const record = commandRecord(raw, 'emulate_media');
  const value = requiredString(record, 'value', 'emulate_media', 'value');
  if (value !== 'reduced-motion' && value !== 'none') {
    throw new ActionFailedError({
      action: 'emulate_media',
      underlying: 'value must be reduced-motion or none',
    });
  }
  return { value };
}

/** @param {CDP} cdp @param {string} sid @param {{ value: 'reduced-motion' | 'none' }} mediaArgs */
async function emulateMediaStr(cdp, sid, mediaArgs) {
  const features = mediaArgs.value === 'reduced-motion'
    ? [{ name: 'prefers-reduced-motion', value: 'reduce' }]
    : [];
  await cdp.send('Emulation.setEmulatedMedia', { features }, sid);
  return mediaArgs.value === 'reduced-motion'
    ? 'Emulated prefers-reduced-motion: reduce'
    : 'Cleared emulated media features';
}

/**
 * @param {unknown} raw
 * @returns {{ enabled: boolean }}
 */
export function normalizeSetScriptEnabled(raw) {
  const record = commandRecord(raw, 'set_script_enabled');
  return { enabled: parseBooleanLike(record.enabled, 'set_script_enabled', 'enabled') };
}

/** @param {CDP} cdp @param {string} sid @param {{ enabled: boolean }} scriptArgs */
async function setScriptEnabledStr(cdp, sid, scriptArgs) {
  await cdp.send('Emulation.setScriptExecutionDisabled', { value: !scriptArgs.enabled }, sid);
  return scriptArgs.enabled
    ? 'Script execution enabled'
    : 'Script execution disabled';
}

/**
 * @param {unknown} raw
 * @returns {{ userAgent: string, userAgentMetadata?: UserAgentMetadata }}
 */
export function normalizeSetUserAgent(raw) {
  if (typeof raw === 'string') {
    const userAgent = raw.trim();
    if (!userAgent) {
      throw new ActionFailedError({ action: 'set_user_agent', underlying: 'userAgent required' });
    }
    return { userAgent };
  }
  const record = commandRecord(raw, 'set_user_agent');
  return {
    userAgent: requiredString(record, 'userAgent', 'set_user_agent', 'userAgent'),
    userAgentMetadata: record.userAgentMetadata === undefined
      ? undefined
      : normalizeUserAgentMetadata(record.userAgentMetadata, 'set_user_agent'),
  };
}

/** @param {CDP} cdp @param {string} sid @param {{ userAgent: string, userAgentMetadata: UserAgentMetadata }} userAgentArgs */
async function setUserAgentStr(cdp, sid, userAgentArgs) {
  await cdp.send('Network.setUserAgentOverride', userAgentArgs, sid);
  return `User agent override set to ${userAgentArgs.userAgent}`;
}

/**
 * @param {unknown} raw
 * @returns {{ width: number, height: number, deviceScaleFactor: number, mobile: boolean, userAgent: string, userAgentMetadata?: UserAgentMetadata, touch: boolean, maxTouchPoints: number }}
 */
export function normalizeEmulateDevice(raw) {
  const action = 'emulate_device';
  const parsed = typeof raw === 'string'
    ? (() => {
        try {
          return JSON.parse(raw);
        } catch {
          throw new ActionFailedError({
            action,
            underlying: 'device spec must be valid JSON',
          });
        }
      })()
    : raw;
  const record = commandRecord(parsed, action);
  return {
    width: parsePositiveIntegerLike(record.width, action, 'width'),
    height: parsePositiveIntegerLike(record.height, action, 'height'),
    deviceScaleFactor: record.deviceScaleFactor === undefined
      ? 1
      : parsePositiveNumberLike(record.deviceScaleFactor, action, 'deviceScaleFactor'),
    mobile: record.mobile === undefined
      ? false
      : parseBooleanLike(record.mobile, action, 'mobile'),
    userAgent: requiredString(record, 'userAgent', action, 'userAgent'),
    userAgentMetadata: record.userAgentMetadata === undefined
      ? undefined
      : normalizeUserAgentMetadata(record.userAgentMetadata, action),
    touch: record.touch === undefined
      ? false
      : parseBooleanLike(record.touch, action, 'touch'),
    maxTouchPoints: record.maxTouchPoints === undefined
      ? 1
      : parsePositiveIntegerLike(record.maxTouchPoints, action, 'maxTouchPoints'),
  };
}

/**
 * @param {CDP} cdp
 * @param {string} sid
 * @param {{ width: number, height: number, deviceScaleFactor: number, mobile: boolean, userAgent: string, userAgentMetadata?: UserAgentMetadata, touch: boolean, maxTouchPoints: number }} emulateArgs
 * @param {{
 *   getUserAgentBaseline: () => Promise<UserAgentBaseline>,
 *   registerCleanup: (surface: string, source_action: string, cleanup: () => Promise<void>) => void,
 *   unregisterCleanup: (surface: string) => void,
 * }} deps
 * @returns {Promise<string>}
 */
async function emulateDeviceStr(cdp, sid, emulateArgs, deps) {
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: emulateArgs.width,
    height: emulateArgs.height,
    deviceScaleFactor: emulateArgs.deviceScaleFactor,
    mobile: emulateArgs.mobile,
  }, sid);
  deps.registerCleanup(
    'device_metrics',
    'emulate_device',
    () => cdp.send('Emulation.clearDeviceMetricsOverride', {}, sid)
  );

  const uaBaseline = await deps.getUserAgentBaseline();
  await cdp.send('Network.setUserAgentOverride', {
    userAgent: emulateArgs.userAgent,
    userAgentMetadata: emulateArgs.userAgentMetadata ?? uaBaseline.userAgentMetadata,
  }, sid);
  deps.registerCleanup(
    'user_agent',
    'emulate_device',
    () => cdp.send('Network.setUserAgentOverride', {
      userAgent: uaBaseline.userAgent,
      userAgentMetadata: uaBaseline.userAgentMetadata,
    }, sid)
  );

  await cdp.send('Emulation.setTouchEmulationEnabled', emulateArgs.touch
    ? { enabled: true, maxTouchPoints: emulateArgs.maxTouchPoints }
    : { enabled: false }, sid);
  if (emulateArgs.touch) {
    deps.registerCleanup(
      'touch',
      'emulate_device',
      async () => {
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: false }, sid);
      }
    );
  } else {
    deps.unregisterCleanup('touch');
  }

  return `Device emulation set to ${emulateArgs.width}x${emulateArgs.height} @ ${emulateArgs.deviceScaleFactor}x (mobile=${emulateArgs.mobile}, touch=${emulateArgs.touch})`;
}

// ---------------------------------------------------------------------------
// Per-tab daemon
// ---------------------------------------------------------------------------

/** @param {string} targetId */
async function runDaemon(targetId) {
  const sp = sockPath(targetId);
  const op = ownerPath(targetId);

  const cdp = new CDP();
  try {
    await cdp.connect(await getWsUrl());
  } catch (e) {
    const msg = e instanceof BrowserCoreError ? JSON.stringify(e.toJSON()) : String(e);
    process.stderr.write(`Daemon: cannot connect to Chrome: ${msg}\n`);
    process.exit(1);
  }

  /** @type {string | undefined} */
  let sessionId;
  try {
    const res = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    sessionId = res.sessionId;
  } catch (e) {
    const msg = e instanceof BrowserCoreError ? JSON.stringify(e.toJSON()) : String(e);
    process.stderr.write(`Daemon: attach failed: ${msg}\n`);
    cdp.close();
    process.exit(1);
  }

  logObservable('cdp.attach', { targetId, sessionId, pid: process.pid });

  /** @type {Map<string, CleanupEntry>} */
  const cleanups = new Map();
  /** @type {UserAgentBaseline | null} */
  let uaBaseline = null;

  /**
   * @param {string} surface
   * @param {string} source_action
   * @param {() => Promise<void>} cleanup
   */
  function registerCleanup(surface, source_action, cleanup) {
    cleanups.delete(surface);
    cleanups.set(surface, { source_action, cleanup });
  }

  /** @param {string} surface */
  function unregisterCleanup(surface) {
    cleanups.delete(surface);
  }

  /** @returns {Promise<CleanupFailure[]>} */
  async function drainCleanups() {
    const entries = /** @type {Array<[string, string, () => Promise<void>]>} */ (Array.from(cleanups.entries()).map(([surface, entry]) => [
      surface,
      entry.source_action,
      entry.cleanup,
    ]));
    cleanups.clear();
    return drainEntries(entries);
  }

  /** @returns {Promise<UserAgentBaseline>} */
  async function getUserAgentBaseline() {
    if (!uaBaseline) {
      uaBaseline = await captureUserAgentBaseline(cdp, /** @type {string} */ (sessionId));
    }
    return uaBaseline;
  }

  let alive = true;
  function shutdown() {
    if (!alive) return;
    alive = false;
    Promise.resolve()
      .then(() => drainCleanups())
      .then((failures) => {
        for (const failure of failures) {
          logObservable('cdp.cleanup_failed', {
            targetId,
            sessionId,
            surface: failure.surface,
            source_action: failure.source_action,
            error: failure.error,
          });
          process.stderr.write(`Daemon: cleanup '${failure.surface}' failed: ${failure.error}\n`);
        }
        if (sessionId) {
          return cdp.send('Target.detachFromTarget', { sessionId })
            .catch(() => undefined)
            .then(() => failures);
        }
        return failures;
      })
      .finally(() => {
        logObservable('cdp.detach', { targetId, sessionId, pid: process.pid });
        server.close();
        if (!IS_WINDOWS) try { unlinkSync(sp); } catch {}
        try { unlinkSync(op); } catch {}
        cdp.close();
        process.exit(0);
      });
  }

  cdp.onEvent('Target.targetDestroyed', (params) => {
    if (params.targetId === targetId) shutdown();
  });
  cdp.onEvent('Target.detachedFromTarget', (params) => {
    if (params.sessionId === sessionId) shutdown();
  });
  cdp.onClose(() => shutdown());
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  let idleTimer = setTimeout(shutdown, IDLE_TIMEOUT);
  function resetIdle() {
    clearTimeout(idleTimer);
    idleTimer = setTimeout(shutdown, IDLE_TIMEOUT);
  }

  /** @param {{ cmd: string, args: any[] }} req */
  async function handleCommand({ cmd, args }) {
    resetIdle();
    try {
      let result;
      switch (cmd) {
        case 'list': {
          const pages = await getPages(cdp);
          result = formatPageList(pages);
          break;
        }
        case 'list_raw': {
          const pages = await getPages(cdp);
          result = JSON.stringify(pages);
          break;
        }
        case 'snap': case 'snapshot':
          result = await snapshotStr(cdp, /** @type {string} */ (sessionId), true); break;
        case 'eval':
          result = await evalStr(cdp, /** @type {string} */ (sessionId), args[0]); break;
        case 'shot': case 'screenshot':
          result = await shotStr(cdp, /** @type {string} */ (sessionId), args[0], targetId); break;
        case 'html':
          result = await htmlStr(cdp, /** @type {string} */ (sessionId), args[0]); break;
        case 'nav': case 'navigate':
          result = await navStr(cdp, /** @type {string} */ (sessionId), args[0]); break;
        case 'net': case 'network':
          result = await netStr(cdp, /** @type {string} */ (sessionId)); break;
        case 'click':
          result = await clickStr(cdp, /** @type {string} */ (sessionId), args[0]); break;
        case 'clickxy':
          result = await clickXyStr(cdp, /** @type {string} */ (sessionId), args[0], args[1]); break;
        case 'type':
          result = await typeStr(cdp, /** @type {string} */ (sessionId), args[0]); break;
        case 'key': case 'press_key': {
          const pressArgs = normalizePressKey(args[0]);
          result = await pressKeyStr(cdp, /** @type {string} */ (sessionId), pressArgs);
          break;
        }
        case 'scroll': {
          const scrollArgs = normalizeScroll(args[0]);
          result = await scrollStr(cdp, /** @type {string} */ (sessionId), scrollArgs);
          break;
        }
        case 'wheel': {
          const wheelArgs = normalizeWheel({ dx: args[0], dy: args[1] });
          result = await wheelStr(cdp, /** @type {string} */ (sessionId), wheelArgs);
          break;
        }
        case 'select': case 'select_option': {
          const selectArgs = normalizeSelectOption(args[0]);
          result = await selectOptionStr(cdp, /** @type {string} */ (sessionId), selectArgs);
          break;
        }
        case 'wait': case 'wait_for_selector': {
          const waitArgs = normalizeWaitForSelector(args[0]);
          result = await waitForSelectorStr(cdp, /** @type {string} */ (sessionId), waitArgs);
          break;
        }
        case 'upload': case 'upload_file': {
          const uploadArgs = normalizeUploadFile(args[0], process.cwd());
          result = await uploadFileStr(cdp, /** @type {string} */ (sessionId), uploadArgs);
          break;
        }
        case 'back': {
          const backArgs = normalizeBack(args[0]);
          result = await backStr(cdp, /** @type {string} */ (sessionId), backArgs);
          break;
        }
        case 'reload': {
          const reloadArgs = normalizeReload(args[0]);
          result = await reloadStr(cdp, /** @type {string} */ (sessionId), reloadArgs);
          break;
        }
        case 'stop':
          return await drainForStop(() => drainCleanups());
        case 'set_geolocation':
          result = await setGeolocationStr(cdp, /** @type {string} */ (sessionId), args[0], args[1], args[2]);
          registerCleanup(
            'geolocation',
            'set_geolocation',
            () => cdp.send('Emulation.clearGeolocationOverride', {}, /** @type {string} */ (sessionId))
          );
          break;
        case 'set_locale': {
          const localeArgs = normalizeSetLocale(args[0], args[1]);
          result = await setLocaleStr(cdp, /** @type {string} */ (sessionId), localeArgs);
          registerCleanup(
            'locale',
            'set_locale',
            async () => {
              await cdp.send('Emulation.setLocaleOverride', {}, /** @type {string} */ (sessionId));
              await cdp.send('Network.setExtraHTTPHeaders', { headers: {} }, /** @type {string} */ (sessionId));
            }
          );
          break;
        }
        case 'set_timezone': {
          const timezoneArgs = normalizeSetTimezone(args[0]);
          result = await setTimezoneStr(cdp, /** @type {string} */ (sessionId), timezoneArgs);
          registerCleanup(
            'timezone',
            'set_timezone',
            () => cdp.send('Emulation.setTimezoneOverride', { timezoneId: '' }, /** @type {string} */ (sessionId))
          );
          break;
        }
        case 'set_viewport': {
          const viewportArgs = normalizeSetViewport({
            width: args[0],
            height: args[1],
            deviceScaleFactor: args[2],
            mobile: args[3],
          });
          result = await setViewportStr(cdp, /** @type {string} */ (sessionId), viewportArgs);
          registerCleanup(
            'device_metrics',
            'set_viewport',
            () => cdp.send('Emulation.clearDeviceMetricsOverride', {}, /** @type {string} */ (sessionId))
          );
          break;
        }
        case 'emulate_media': {
          const mediaArgs = normalizeEmulateMedia({ value: args[0] });
          result = await emulateMediaStr(cdp, /** @type {string} */ (sessionId), mediaArgs);
          registerCleanup(
            'emulated_media',
            'emulate_media',
            () => cdp.send('Emulation.setEmulatedMedia', { features: [] }, /** @type {string} */ (sessionId))
          );
          break;
        }
        case 'set_script_enabled': {
          const scriptArgs = normalizeSetScriptEnabled({ enabled: args[0] });
          result = await setScriptEnabledStr(cdp, /** @type {string} */ (sessionId), scriptArgs);
          registerCleanup(
            'script_execution',
            'set_script_enabled',
            () => cdp.send('Emulation.setScriptExecutionDisabled', { value: false }, /** @type {string} */ (sessionId))
          );
          break;
        }
        case 'set_user_agent': {
          const baseline = await getUserAgentBaseline();
          const userAgentArgs = normalizeSetUserAgent(args[0]);
          result = await setUserAgentStr(cdp, /** @type {string} */ (sessionId), {
            userAgent: userAgentArgs.userAgent,
            userAgentMetadata: userAgentArgs.userAgentMetadata ?? baseline.userAgentMetadata,
          });
          registerCleanup(
            'user_agent',
            'set_user_agent',
            () => cdp.send('Network.setUserAgentOverride', {
              userAgent: baseline.userAgent,
              userAgentMetadata: baseline.userAgentMetadata,
            }, /** @type {string} */ (sessionId))
          );
          break;
        }
        case 'emulate_device': {
          const emulateArgs = normalizeEmulateDevice(args[0]);
          result = await emulateDeviceStr(cdp, /** @type {string} */ (sessionId), emulateArgs, {
            getUserAgentBaseline,
            registerCleanup,
            unregisterCleanup,
          });
          break;
        }
        default:
          return { ok: false, error: `Unknown command: ${cmd}` };
      }
      return { ok: true, result: result ?? '' };
    } catch (e) {
      if (e instanceof BrowserCoreError) {
        return { ok: false, error: e.message, errorJson: e.toJSON() };
      }
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  }

  const server = net.createServer((conn) => {
    let buf = '';
    conn.on('data', (chunk) => {
      buf += chunk.toString();
      const lines = buf.split('\n');
      buf = /** @type {string} */ (lines.pop());
      for (const line of lines) {
        if (!line.trim()) continue;
        /** @type {{ id?: unknown, cmd: string, args: any[] }} */
        let req;
        try {
          req = JSON.parse(line);
        } catch {
          conn.write(JSON.stringify({ ok: false, error: 'Invalid JSON request', id: null }) + '\n');
          continue;
        }
        handleCommand(req).then((res) => {
          const payload = JSON.stringify({ ...res, id: req.id }) + '\n';
          if ('stopAfter' in res && res.stopAfter) conn.end(payload, shutdown);
          else conn.write(payload);
        });
      }
    });
  });

  server.on('error', (e) => {
    process.stderr.write(`Daemon server listen failed: ${e.message}\n`);
    process.exit(1);
  });

  if (!IS_WINDOWS) try { unlinkSync(sp); } catch {}
  server.listen(sp, () => {
    writeFileSync(op, JSON.stringify({ adapter_path: ADAPTER_PATH, pid: process.pid, started_at: new Date().toISOString() }), { mode: 0o600 });
  });
}

// ---------------------------------------------------------------------------
// CLI ↔ daemon IPC
// ---------------------------------------------------------------------------

/** @param {string} sp */
function connectToSocket(sp) {
  /** @type {Promise<net.Socket>} */
  return new Promise((resolve, reject) => {
    const conn = net.connect(sp);
    conn.on('connect', () => resolve(conn));
    conn.on('error', reject);
  });
}

/** @param {string} targetId */
export async function getOrStartTabDaemon(targetId) {
  const sp = sockPath(targetId);
  const op = ownerPath(targetId);
  try {
    const conn = await connectToSocket(sp);
    const ownership = daemonOwnership(targetId);
    if (ownership !== 'owned') {
      conn.destroy();
      const owner = readOwnerAdapterPath(targetId);
      throw new BrowserCoreError('Daemon for ' + targetId + ' is not owned by this adapter (' + ownership + ')', {
        code: 'daemon_foreign',
        retryable: false,
        context: { targetId, owner },
      });
    }
    return conn;
  } catch (e) {
    if (e instanceof BrowserCoreError && e.code === 'daemon_foreign') throw e;
  }
  if (!IS_WINDOWS) try { unlinkSync(sp); } catch {}
  try { unlinkSync(op); } catch {}

  const child = spawn(process.execPath, [process.argv[1], '_daemon', targetId], {
    detached: true,
    stdio: 'ignore',
  });
  child.unref();

  for (let i = 0; i < DAEMON_CONNECT_RETRIES; i++) {
    await sleep(DAEMON_CONNECT_DELAY);
    try { return await connectToSocket(sp); } catch {}
  }
  throw new BrowserCoreError('Daemon failed to start — the daemon holds the session for reuse; no approval dialog exists on this path', {
    code: 'daemon_start_failed',
    retryable: true,
    context: { targetId, sp },
  });
}

/**
 * @param {net.Socket} conn
 * @param {{ cmd: string, args?: any[] }} req
 */
function sendCommand(conn, req) {
  return new Promise((resolve, reject) => {
    let buf = '';
    let settled = false;

    const cleanup = () => {
      conn.off('data', onData);
      conn.off('error', onError);
      conn.off('end', onEnd);
      conn.off('close', onClose);
    };
    const onData = (/** @type {Buffer} */ chunk) => {
      buf += chunk.toString();
      const idx = buf.indexOf('\n');
      if (idx === -1) return;
      settled = true;
      cleanup();
      resolve(JSON.parse(buf.slice(0, idx)));
      conn.end();
    };
    const onError = (/** @type {Error} */ error) => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(error);
    };
    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new WebSocketDroppedError({ method: req.cmd }));
    };
    const onClose = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new WebSocketDroppedError({ method: req.cmd }));
    };
    conn.on('data', onData);
    conn.on('error', onError);
    conn.on('end', onEnd);
    conn.on('close', onClose);
    const msg = { id: 1, cmd: req.cmd, args: req.args ?? [] };
    conn.write(JSON.stringify(msg) + '\n');
  });
}

/** @param {string} [targetPrefix] */
export async function stopDaemons(targetPrefix) {
  if (!existsSync(PAGES_CACHE)) return;
  /** @type {Array<{targetId: string}>} */
  const pages = JSON.parse(readFileSync(PAGES_CACHE, 'utf8'));
  const targets = targetPrefix
    ? [resolvePrefix(targetPrefix, pages.map(p => p.targetId), 'target')]
    : pages.map(p => p.targetId);
  let hadFailure = false;

  for (const targetId of targets) {
    const sp = sockPath(targetId);
    const op = ownerPath(targetId);
    try {
      const conn = await connectToSocket(sp);
      const ownership = daemonOwnership(targetId);
      if (ownership !== 'owned') {
        conn.destroy();
        hadFailure = true;
        const owner = readOwnerAdapterPath(targetId);
        process.stderr.write('Error: Daemon for ' + targetId + ' is not owned by this adapter (' + ownership + (owner ? ', owner: ' + owner : '') + '), refusing to stop\n');
        continue;
      }
      const response = await sendCommand(conn, { cmd: 'stop' });
      if (!response.ok) {
        hadFailure = true;
        process.stderr.write(`Error: ${response.error}\n`);
        if (response.errorJson) process.stderr.write(JSON.stringify(response.errorJson) + '\n');
      } else {
        try { unlinkSync(op); } catch {}
      }
    } catch (error) {
      hadFailure = true;
      process.stderr.write(`Error: ${errorMessage(error)}\n`);
      if (!IS_WINDOWS) try { unlinkSync(sp); } catch {}
      try { unlinkSync(op); } catch {}
    }
  }
  if (hadFailure) process.exitCode = 1;
}

/**
 * @param {string} cmd
 * @param {string[]} args
 * @returns {any[]}
 */
function buildCommandArgs(cmd, args) {
  switch (cmd) {
    case 'key':
    case 'press_key':
      return [{
        key: args[0],
        modifiers: args[1] ? args[1].split(',').map((entry) => entry.trim()).filter(Boolean) : undefined,
      }];
    case 'scroll':
      return args.length >= 2
        ? [{ x: args[0], y: args[1] }]
        : [{ selector: args[0] }];
    case 'select':
    case 'select_option':
      if (args[1] === '--label') return [{ selector: args[0], label: args[2] }];
      if (args[1] === '--value') return [{ selector: args[0], value: args[2] }];
      return [{ selector: args[0], value: args[1] }];
    case 'wait':
    case 'wait_for_selector':
      return [{ selector: args[0], state: args[1], timeout_ms: args[2] }];
    case 'upload':
    case 'upload_file':
      return [{ selector: args[0], path: args[1] }];
    case 'back':
      return [{ steps: args[0] }];
    case 'reload':
      return [{ ignore_cache: args.includes('--ignore-cache') }];
    case 'emulate_device':
      return [args.join(' ')];
    default:
      return args;
  }
}

// ---------------------------------------------------------------------------
// CLI main
// ---------------------------------------------------------------------------

const USAGE = `browser-core cdp-core — CDP-first browser control (Phase B)

Usage: cdp-core <command> [args]
       cdp-core --port <N> <command> [args]

  --port <N>                        Pin discovery to CDP port N: fetch /json/version,
                                     write runtime DevToolsActivePort, then run command
  --version                         Print version and exit
  --self-check                      Print JSON health payload and exit
  launch                            Launch a Chrome-family browser with loopback-only CDP
                                     and pin its port (binary: CDP_BROWSER_BINARY or PATH search;
                                     profile: CDP_PROFILE_DIR or <runtime>/browser-profile)
  list                              List open pages (shows unique target prefixes)
  open  [url]                       Open a new tab (default: about:blank)
  snap  <target>                    Accessibility tree snapshot
  eval  <target> <expr>             Evaluate JS expression
  shot  <target> [file]             Screenshot; prints DPR and coordinate mapping
  html  <target> [selector]         Get HTML (full page or CSS selector)
  nav   <target> <url>              Navigate to URL and wait for load
  net   <target>                    Network performance entries
  click   <target> <selector>       Click an element by CSS selector
  clickxy <target> <x> <y>          Click at CSS pixel coordinates
  type    <target> <text>           Type text via Input.insertText
  key     <target> <key> [mods]     Press key; mods are comma-separated alt,ctrl,meta,shift
  scroll  <target> <selector>       Scroll element into view
  scroll  <target> <x> <y>          Scroll by CSS-pixel delta
  wheel   <target> <dx> <dy>        Dispatch a mouse wheel event with the given deltas
  select  <target> <selector> <value>
                                     Select option by value (or use --label <label>)
  wait    <target> <selector> [state] [timeout_ms]
                                     Wait for selector to become present/absent
  upload  <target> <selector> <path>
                                     Set a file input from a workspace-relative path
  back    <target> [steps]          Navigate backward in history
  reload  <target> [--ignore-cache] Reload current page and wait for load
  set_geolocation <target> <latitude> <longitude> [accuracy]
                                     Override target geolocation (meters; default 100)
  set_locale <target> <locale> [accept-language]
                                     Override JS locale and Accept-Language header until teardown
  set_timezone <target> <timezone-id>
                                     Override IANA timezone until teardown
  set_viewport <target> <width> <height> [dpr] [mobile]
                                     Override viewport/device metrics until teardown
  set_user_agent <target> <user-agent-string>
                                     Override navigator.userAgent and client hints until teardown
  emulate_device <target> <device-spec>
                                     Apply JSON device spec (width/height/dpr/mobile/userAgent/touch)
  emulate_media <target> <reduced-motion|none>
                                     Override prefers-reduced-motion until teardown (none clears)
  set_script_enabled <target> <true|false>
                                     Toggle script execution until teardown
  stop  [target]                    Stop daemon(s)

<target> is a unique targetId prefix from "list". If ambiguous, use more chars.

Runtime state: ~/.tamdoma/browser-core/runtime/
Quiet observability: BROWSER_CORE_QUIET=1
`;

const NEEDS_TARGET = new Set([
  'snap','snapshot','eval','shot','screenshot','html','nav','navigate',
  'net','network','click','clickxy','type','key','press_key','scroll',
  'select','select_option','wait','wait_for_selector','upload','upload_file',
  'back','reload','set_geolocation','set_locale','set_timezone','set_viewport',
  'set_user_agent','emulate_device','emulate_media','set_script_enabled','wheel',
]);

// Commands that may run under --port: every target-bound command plus the
// target-less list/open entry points. Anything else is rejected before the
// /json/version fetch so no port file is written for invalid invocations.
const PORT_COMMANDS = new Set([...NEEDS_TARGET, 'list', 'ls', 'open']);

export async function main() {
  let argv = process.argv.slice(2);

  if (argv[0] === '--port') {
    const port = Number(argv[1]);
    if (argv.length < 3 || !Number.isInteger(port) || port < 1 || port > 65535) {
      console.error('Error: --port requires an integer port (1-65535) followed by a command');
      process.exit(1);
    }
    if (!PORT_COMMANDS.has(argv[2])) {
      console.error(`Error: --port cannot be used with ${argv[2]}`);
      process.exit(1);
    }
    await applyPortOverride(port);
    argv = argv.slice(2);
  }

  const [cmd, ...args] = argv;

  if (cmd === '_daemon') { await runDaemon(args[0]); return; }

  if (cmd === '--version') { console.log(BROWSER_CORE_VERSION); return; }
  if (cmd === '--self-check') {
    console.log(JSON.stringify({
      ok: true, skill: 'browser-core', phase: PHASE, version: BROWSER_CORE_VERSION,
      node: process.version, platform: process.platform,
    }));
    return;
  }

  if (!cmd || cmd === 'help' || cmd === '--help' || cmd === '-h') {
    console.log(USAGE); return;
  }

  if (cmd === 'list' || cmd === 'ls') {
    const cdp = new CDP();
    await cdp.connect(await getWsUrl());
    logObservable('cdp.list', { pid: process.pid });
    const pages = await getPages(cdp);
    cdp.close();
    writeFileSync(PAGES_CACHE, JSON.stringify(pages), { mode: 0o600 });
    console.log(formatPageList(pages));
    setTimeout(() => process.exit(0), 100);
    return;
  }

  if (cmd === 'open') {
    const url = args[0] || 'about:blank';
    const cdp = new CDP();
    await cdp.connect(await getWsUrl());
    logObservable('cdp.open', { url, pid: process.pid });
    const { targetId } = await cdp.send('Target.createTarget', { url, background: true });
    const pages = await getPages(cdp);
    if (!pages.some((p) => p.targetId === targetId)) {
      pages.push({ targetId, title: url, url });
    }
    cdp.close();
    writeFileSync(PAGES_CACHE, JSON.stringify(pages), { mode: 0o600 });
    console.log(`Opened new tab: ${targetId.slice(0, 8)}  ${url}`);
    console.log('Note: the daemon holds the session for reuse; no approval dialog exists on this path.');
    return;
  }

  if (cmd === 'stop') { await stopDaemons(args[0]); return; }

  if (cmd === 'launch') {
    const result = await launchBrowser();
    logObservable('cdp.launch', {
      binary: result.binary,
      pid: result.pid,
      port: result.port,
      profile: result.profile,
    });
    console.log(`Launched ${result.binary} (pid ${result.pid})`);
    console.log(`DevTools port: ${result.port}`);
    console.log(`Profile: ${result.profile}`);
    setTimeout(() => process.exit(0), 100);
    return;
  }

  if (!NEEDS_TARGET.has(cmd)) {
    console.error(`Unknown command: ${cmd}\n`);
    console.log(USAGE);
    process.exit(1);
  }

  const targetPrefix = args[0];
  if (!targetPrefix) {
    console.error('Error: target ID required. Run "cdp-core list" first.');
    process.exit(1);
  }
  if (!existsSync(PAGES_CACHE)) {
    console.error('No page list cached. Run "cdp-core list" first.');
    process.exit(1);
  }
  /** @type {Array<{targetId: string}>} */
  const pages = JSON.parse(readFileSync(PAGES_CACHE, 'utf8'));
  const targetId = resolvePrefix(targetPrefix, pages.map(p => p.targetId), 'target', 'Run "cdp-core list".');

  const conn = await getOrStartTabDaemon(targetId);
  const cmdArgs = args.slice(1);

  if (cmd === 'eval') {
    const expr = cmdArgs.join(' ');
    if (!expr) { console.error('Error: expression required'); process.exit(1); }
    cmdArgs[0] = expr;
  } else if (cmd === 'type' || cmd === 'set_user_agent') {
    const text = cmdArgs.join(' ');
    if (!text) {
      console.error(cmd === 'type' ? 'Error: text required' : 'Error: user-agent string required');
      process.exit(1);
    }
    cmdArgs[0] = text;
  }

  if ((cmd === 'nav' || cmd === 'navigate') && !cmdArgs[0]) {
    console.error('Error: URL required');
    process.exit(1);
  }

  const response = await sendCommand(conn, { cmd, args: buildCommandArgs(cmd, cmdArgs) });

  if (response.ok) {
    if (response.result) console.log(response.result);
  } else {
    console.error('Error:', response.error);
    if (response.errorJson) console.error(JSON.stringify(response.errorJson));
    process.exitCode = 1;
  }
}

// Only run main when executed directly (not when imported for tests).
const invokedDirectly = process.argv[1] && (
  import.meta.url === pathToFileURL(process.argv[1]).href ||
  process.argv[1].endsWith('cdp-core.mjs')
);
if (invokedDirectly) {
  main().catch((e) => {
    if (e instanceof BrowserCoreError) {
      console.error('Error:', e.message);
      console.error(JSON.stringify(e.toJSON()));
    } else {
      console.error(e instanceof Error ? e.message : String(e));
    }
    process.exit(1);
  });
}
