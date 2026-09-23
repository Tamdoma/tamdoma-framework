#!/usr/bin/env node
/**
 * browser-core: unified adapter entrypoint.
 *
 * One canonical operation surface used by both Claude Code and Codex. Both
 * runtimes load this skill the same way (SKILL.md + scripts/) and invoke it
 * via the same shell mechanism, so the "adapter" collapses to a single file
 * rather than per-runtime schema translators. Engine routing (CDP control vs
 * managed-CDP render) stays inside the core.
 *
 * Operations map 1:1 to the framework contract in the plan:
 *
 *   Control (CDP)                  → scripts/cdp-core.mjs
 *     list_tabs, open_tab, navigate, click, click_xy, type, eval,
 *     snapshot, screenshot, html, network, stop, set_geolocation,
 *     set_locale, set_timezone, set_viewport, set_user_agent,
 *     emulate_device, emulate_media, set_script_enabled, press_key,
 *     scroll, wheel, select_option, wait_for_selector, upload_file,
 *     back, reload
 *
 *   Render (managed CDP)           → scripts/render.mjs
 *     render_html, extract_text_style_evidence, capture_creative, render_pdf
 *
 * Positional and flag arguments pass through unchanged — the canonical name
 * is translated to the engine's internal name and the rest of argv is handed
 * over. This keeps the adapter trivially auditable.
 */

import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

import {
  BROWSER_CORE_VERSION,
  PHASE,
  BrowserCoreError,
  applyPortOverride,
} from './cdp-core.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

// ---------------------------------------------------------------------------
// Canonical command → engine dispatch map
// ---------------------------------------------------------------------------

/**
 * @typedef {Object} CommandBinding
 * @property {'cdp'|'render'}       engine     internal path
 * @property {string}               internal   sub-command the engine CLI expects
 * @property {string}               signature  short argument signature (for help)
 * @property {string}               summary    one-line description
 */

/** @type {Record<string, CommandBinding>} */
export const COMMAND_MAP = {
  // ---- CDP control path ----------------------------------------------------
  launch: {
    engine: 'cdp',
    internal: 'launch',
    signature: '',
    summary: 'Launch a Chrome-family browser with loopback-only CDP and pin its port',
  },
  list_tabs: {
    engine: 'cdp',
    internal: 'list',
    signature: '',
    summary: 'List open browser tabs with unique targetId prefixes',
  },
  open_tab: {
    engine: 'cdp',
    internal: 'open',
    signature: '[url]',
    summary: 'Open a new tab (defaults to about:blank)',
  },
  navigate: {
    engine: 'cdp',
    internal: 'nav',
    signature: '<target> <url>',
    summary: 'Navigate a tab to a URL and wait for load',
  },
  click: {
    engine: 'cdp',
    internal: 'click',
    signature: '<target> <selector>',
    summary: 'Click the first element matching a CSS selector',
  },
  click_xy: {
    engine: 'cdp',
    internal: 'clickxy',
    signature: '<target> <x> <y>',
    summary: 'Click at CSS pixel coordinates',
  },
  type: {
    engine: 'cdp',
    internal: 'type',
    signature: '<target> <text>',
    summary: 'Insert text at the currently focused element',
  },
  eval: {
    engine: 'cdp',
    internal: 'eval',
    signature: '<target> <expr>',
    summary: 'Evaluate JavaScript in page context',
  },
  snapshot: {
    engine: 'cdp',
    internal: 'snap',
    signature: '<target>',
    summary: 'Return an ARIA accessibility tree snapshot',
  },
  screenshot: {
    engine: 'cdp',
    internal: 'shot',
    signature: '<target> [file]',
    summary: 'Capture the current viewport (prints DPR + coordinate mapping)',
  },
  html: {
    engine: 'cdp',
    internal: 'html',
    signature: '<target> [selector]',
    summary: 'Full-page or element outerHTML',
  },
  network: {
    engine: 'cdp',
    internal: 'net',
    signature: '<target>',
    summary: 'Recent network performance entries',
  },
  stop: {
    engine: 'cdp',
    internal: 'stop',
    signature: '[target]',
    summary: 'Stop one or all per-tab daemons',
  },
  set_geolocation: {
    engine: 'cdp',
    internal: 'set_geolocation',
    signature: '<target> <latitude> <longitude> [accuracy]',
    summary: 'Override geolocation for the active target (clears on stop/teardown)',
  },
  set_locale: {
    engine: 'cdp',
    internal: 'set_locale',
    signature: '<target> <locale> [accept-language]',
    summary: 'Override JS-visible locale and the Accept-Language header (clears on stop/teardown)',
  },
  set_timezone: {
    engine: 'cdp',
    internal: 'set_timezone',
    signature: '<target> <timezone-id>',
    summary: 'Override the IANA timezone (clears on stop/teardown)',
  },
  set_viewport: {
    engine: 'cdp',
    internal: 'set_viewport',
    signature: '<target> <width> <height> [dpr] [mobile]',
    summary: 'Override viewport/device metrics until stop or daemon teardown',
  },
  set_user_agent: {
    engine: 'cdp',
    internal: 'set_user_agent',
    signature: '<target> <user-agent-string>',
    summary: 'Override navigator.userAgent and client hints until stop or teardown',
  },
  emulate_device: {
    engine: 'cdp',
    internal: 'emulate_device',
    signature: '<target> <device-spec>',
    summary: 'Apply a JSON device spec across metrics, user agent, and touch surfaces',
  },
  emulate_media: {
    engine: 'cdp',
    internal: 'emulate_media',
    signature: '<target> <reduced-motion|none>',
    summary: 'Override prefers-reduced-motion until stop or daemon teardown (none clears)',
  },
  set_script_enabled: {
    engine: 'cdp',
    internal: 'set_script_enabled',
    signature: '<target> <true|false>',
    summary: 'Toggle script execution until stop or daemon teardown',
  },
  press_key: {
    engine: 'cdp',
    internal: 'key',
    signature: '<target> <key> [modifiers]',
    summary: 'Press a key on the currently focused element',
  },
  scroll: {
    engine: 'cdp',
    internal: 'scroll',
    signature: '<target> <selector|x,y>',
    summary: 'Scroll an element into view or scroll the page by delta',
  },
  wheel: {
    engine: 'cdp',
    internal: 'wheel',
    signature: '<target> <dx> <dy>',
    summary: 'Dispatch a mouse wheel event with the given deltas',
  },
  select_option: {
    engine: 'cdp',
    internal: 'select',
    signature: '<target> <selector> <value|label>',
    summary: 'Choose an option in a select element by value or visible label',
  },
  wait_for_selector: {
    engine: 'cdp',
    internal: 'wait',
    signature: '<target> <selector> [state] [timeout_ms]',
    summary: 'Wait for a selector to become present or absent',
  },
  upload_file: {
    engine: 'cdp',
    internal: 'upload',
    signature: '<target> <selector> <path>',
    summary: 'Set a file input from a workspace-relative path',
  },
  back: {
    engine: 'cdp',
    internal: 'back',
    signature: '<target> [steps]',
    summary: 'Navigate backward in history and wait for load',
  },
  reload: {
    engine: 'cdp',
    internal: 'reload',
    signature: '<target> [--ignore-cache]',
    summary: 'Reload the current page and wait for load',
  },

  // ---- Managed render path ------------------------------------------------
  render_html: {
    engine: 'render',
    internal: 'render_html',
    signature: '<html-file|url|-> [--output path] [--width N] [--height N] [--dpr N] [--format png|jpeg] [--quality N] [--full-page]',
    summary: 'Render HTML/URL at exact viewport dimensions (managed CDP, internal)',
  },
  extract_text_style_evidence: {
    engine: 'render',
    internal: 'extract_text_style_evidence',
    signature: '<html-file|url|-> [--output path] [--color-scheme light|dark] [--width N] [--height N] [--dpr N]',
    summary: 'Extract computed text styles and background-chain evidence (managed CDP, internal)',
  },
  capture_creative: {
    engine: 'render',
    internal: 'capture_creative',
    signature: '<html-file|url|-> --output <path> --width N --height N [--dpr N] [--format png|jpeg] [--quality N]',
    summary: 'Exact-size creative screenshot written to disk (managed CDP, internal)',
  },
  render_pdf: {
    engine: 'render',
    internal: 'render_pdf',
    signature: '<html-file|url|-> --output <path> [--paper-width N] [--paper-height N] [--margin-* N] [--prefer-css-page-size]',
    summary: 'Print HTML/URL to PDF through managed CDP Page.printToPDF',
  },
};

/** @type {Record<'cdp'|'render', string>} */
const ENGINE_SCRIPT = {
  cdp: resolve(SCRIPT_DIR, 'cdp-core.mjs'),
  render: resolve(SCRIPT_DIR, 'render.mjs'),
};

/**
 * Pure lookup for a canonical command name. Returns null for unknown input.
 * @param {string} cmd
 * @returns {CommandBinding | null}
 */
export function resolveCommand(cmd) {
  if (typeof cmd !== 'string' || !cmd) return null;
  return COMMAND_MAP[cmd] ?? null;
}

/**
 * Compile the help text once from COMMAND_MAP so adding an operation needs
 * exactly one entry.
 * @returns {string}
 */
export function buildUsage() {
  const lines = [];
  lines.push(`browser-core v${BROWSER_CORE_VERSION} (phase ${PHASE})`);
  lines.push('');
  lines.push('Usage:');
  lines.push('  browser-core.mjs <command> [args...]');
  lines.push('  browser-core.mjs --port <N> <command> [args...]');
  lines.push('  browser-core.mjs --self-check');
  lines.push('  browser-core.mjs --version');
  lines.push('  browser-core.mjs --help');
  lines.push('');
  lines.push('Control (CDP):');
  for (const [name, bind] of Object.entries(COMMAND_MAP)) {
    if (bind.engine !== 'cdp') continue;
    lines.push(`  ${name.padEnd(18)} ${bind.signature}`.trimEnd());
    lines.push(`    ${bind.summary}`);
  }
  lines.push('');
  lines.push('Render (managed CDP, internal):');
  for (const [name, bind] of Object.entries(COMMAND_MAP)) {
    if (bind.engine !== 'render') continue;
    lines.push(`  ${name.padEnd(18)} ${bind.signature}`.trimEnd());
    lines.push(`    ${bind.summary}`);
  }
  lines.push('');
  lines.push('Environment:');
  lines.push('  BROWSER_CORE_QUIET=1  suppress observable attach/render NDJSON on stderr');
  lines.push('  CDP_PORT_FILE=<path>  DevToolsActivePort override (control path)');
  lines.push('  --port <N>            pin discovery to CDP port N (control path; writes runtime DevToolsActivePort)');
  lines.push('  CDP_HOST=<host>       CDP host override (default 127.0.0.1)');
  lines.push('  CHROME_PATH=<path>    Chrome binary override for the render path');
  lines.push('');
  return lines.join('\n') + '\n';
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

/**
 * Run a sub-engine script with the given sub-command + argv tail. Uses
 * spawnSync with inherited stdio so engine output surfaces the same
 * way as a direct invocation.
 *
 * @param {'cdp'|'render'} engine
 * @param {string} internal
 * @param {string[]} tail
 * @returns {number}
 */
function runEngine(engine, internal, tail) {
  const script = ENGINE_SCRIPT[engine];
  const result = spawnSync(process.execPath, [script, internal, ...tail], {
    stdio: 'inherit',
  });
  if (result.error) {
    const err = /** @type {NodeJS.ErrnoException} */ (result.error);
    const failure = new BrowserCoreError(`Failed to spawn ${engine} engine: ${err.message}`, {
      code: 'engine_spawn_failed',
      retryable: false,
      context: { engine, script, syscallError: err.code ?? null },
    });
    process.stderr.write(JSON.stringify(failure.toJSON()) + '\n');
    return 1;
  }
  return typeof result.status === 'number' ? result.status : 1;
}

async function runSelfCheck() {
  const cdpProbe = spawnSync(process.execPath, [ENGINE_SCRIPT.cdp, '--self-check'], {
    encoding: 'utf8',
  });
  const renderProbe = spawnSync(process.execPath, [ENGINE_SCRIPT.render, '--self-check'], {
    encoding: 'utf8',
  });
  /** @param {{ status: number | null, stdout: string, stderr: string }} r */
  const parse = (r) => {
    try {
      return { ok: r.status === 0, data: JSON.parse(r.stdout.trim()) };
    } catch {
      return {
        ok: false,
        stdout: r.stdout.trim(),
        stderr: r.stderr.trim(),
        status: r.status,
      };
    }
  };
  const out = {
    ok: cdpProbe.status === 0 && renderProbe.status === 0,
    skill: 'browser-core',
    adapter: 'unified',
    phase: PHASE,
    version: BROWSER_CORE_VERSION,
    commands: Object.keys(COMMAND_MAP),
    engines: {
      cdp: parse(cdpProbe),
      render: parse(renderProbe),
    },
  };
  process.stdout.write(JSON.stringify(out) + '\n');
  return out.ok ? 0 : 1;
}

async function main() {
  let argv = process.argv.slice(2);
  let portOverride = 0;

  if (argv[0] === '--port') {
    const port = Number(argv[1]);
    if (argv.length < 3 || !Number.isInteger(port) || port < 1 || port > 65535) {
      process.stderr.write('--port requires an integer port (1-65535) followed by a command\n');
      process.exit(2);
    }
    portOverride = port;
    argv = argv.slice(2);
  }

  const cmd = argv[0];

  if (portOverride && ['--help', '-h', '--version', '--self-check'].includes(cmd)) {
    process.stderr.write(`--port cannot be used with ${cmd}\n`);
    process.exit(2);
  }

  if (!cmd || cmd === '--help' || cmd === '-h') {
    process.stdout.write(buildUsage());
    process.exit(0);
  }

  if (cmd === '--version') {
    process.stdout.write(`${BROWSER_CORE_VERSION}\n`);
    process.exit(0);
  }

  if (cmd === '--self-check') {
    const status = await runSelfCheck();
    process.exit(status);
  }

  const binding = resolveCommand(cmd);
  if (!binding) {
    process.stderr.write(`unknown command: ${cmd}\n\n${buildUsage()}`);
    process.exit(2);
  }

  if (portOverride) {
    if (binding.engine !== 'cdp' || cmd === 'stop' || cmd === 'launch') {
      process.stderr.write(`--port cannot be used with ${cmd}\n`);
      process.exit(2);
    }
    await applyPortOverride(portOverride);
  }

  const status = runEngine(binding.engine, binding.internal, argv.slice(1));
  process.exit(status);
}

const isDirectRun =
  import.meta.url === pathToFileURL(process.argv[1] ?? '').href ||
  (process.argv[1] ?? '').endsWith('browser-core.mjs');

if (isDirectRun) {
  main().catch((e) => {
    if (e instanceof BrowserCoreError) {
      process.stderr.write('Error: ' + e.message + '\n');
      process.stderr.write(JSON.stringify(e.toJSON()) + '\n');
    } else {
      process.stderr.write(String(e instanceof Error ? e.stack || e.message : e) + '\n');
    }
    process.exit(1);
  });
}
