#!/usr/bin/env node
/**
 * review-variants.mjs — measure rendered HTML variants through browser-core.
 *
 * Usage:
 *   review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir>
 *   review-variants.mjs --self-test
 *
 * Per top-level variant-*.html in --variants-dir (assets/ skipped) writes
 * variant-NN.json plus variant-NN-360.png and variant-NN-1440.png into --out.
 * JSON holds measured fields only; no verdicts.
 *
 * Pages are served over loopback HTTP (browser-core navigate is http-only);
 * the server injects a first-party probe script into served HTML so console
 * errors and failed subresource loads are observable without a CDP event op.
 * On-disk files are never modified; files[] sha256 hashes the on-disk bytes.
 *
 * Browser: one headless Chrome-family launch per run, pinned into an isolated
 * BROWSER_CORE_RUNTIME_DIR via browser-core --port, one tab per variant.
 * Binary resolution: CDP_BROWSER_BINARY, then CHROME_PATH, then PATH probe.
 * No usable browser -> "BROWSER_UNAVAILABLE" on stderr, non-zero exit, and
 * nothing written to --out.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { basename, dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { load as loadYaml } from 'js-yaml';
import { EXPR_CONVERSION_ACTIONS, EXPR_FIRST_SCREEN } from './lib/landing-measures.mjs';

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, '..', '..', '..', '..', '..');
const BROWSER_CORE = join(REPO_ROOT, '.claude', 'browser-core', 'scripts', 'browser-core.mjs');
const FIXTURES_DIR = join(REPO_ROOT, '.claude', 'skills', 'test-audit-design-impeccable', 'test', 'variant-review-fixtures');
const LANDING_PLAN = join(FIXTURES_DIR, '_variant-assignments-landing.yaml');
const SELF_TEST_OUT = join(REPO_ROOT, '.temp', 'homepage-variant-process', 'rendered-variant-review');
const VIEWPORTS = [360, 1440];
const DISALLOWED_ASSET_EXT = new Set(['.otf', '.ttf', '.eot']);
const OP_TIMEOUT_MS = 30000;
const LAUNCH_TIMEOUT_MS = 15000;

const PROBE_SNIPPET = '<script>(function(){var P={errors:[],failed:[]};window.__rv=P;'
  + 'var ce=console.error.bind(console);console.error=function(){P.errors.push([].map.call(arguments,String).join(\' \').slice(0,300));return ce.apply(null,arguments);};'
  + 'window.addEventListener(\'error\',function(e){if(e&&e.target&&e.target!==window&&(e.target.src||e.target.href)){P.failed.push(String(e.target.src||e.target.href));}else if(e&&e.message){P.errors.push(String(e.message).slice(0,300));}},true);'
  + 'window.addEventListener(\'unhandledrejection\',function(e){P.errors.push(\'unhandledrejection: \'+String(e.reason).slice(0,300));});})();</script>';

const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.ico': 'image/x-icon',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.otf': 'font/otf', '.ttf': 'font/ttf',
  '.json': 'application/json', '.mp4': 'video/mp4', '.webm': 'video/webm',
};

// ---------------------------------------------------------------------------
// In-page eval expressions (each returns a JSON string)
// ---------------------------------------------------------------------------

const EXPR_OVERFLOW = 'JSON.stringify(document.documentElement.scrollWidth - document.documentElement.clientWidth)';

const EXPR_PAGE_DATA = `JSON.stringify((() => {
  const hosts = new Set([location.host]);
  const failed = [];
  for (const e of performance.getEntriesByType('resource')) {
    try { hosts.add(new URL(e.name).host); } catch {}
    if (typeof e.responseStatus === 'number' && e.responseStatus >= 400 && !e.name.endsWith('/favicon.ico')) failed.push(e.name);
  }
  const probe = window.__rv || {};
  return { hosts: [...hosts], failed, probe_failed: probe.failed || [], console_errors: probe.errors || [] };
})())`;

const EXPR_FONTS = `document.fonts.ready.then(() => JSON.stringify({
  status: document.fonts.status,
  fonts: [...document.fonts].map(f => ({ family: f.family, status: f.status, weight: f.weight, style: f.style })),
}))`;

const EXPR_FOCUS_DESC = `JSON.stringify((() => {
  const e = document.activeElement;
  if (!e || e === document.documentElement) return null;
  return { tag: e.tagName.toLowerCase(), id: e.id || null,
    text: (e.innerText || e.value || e.getAttribute('href') || '').trim().slice(0, 60) };
})())`;

const EXPR_CONTRAST = `JSON.stringify((() => {
  const parse = (c) => { const m = /rgba?\\(([^)]+)\\)/.exec(c); if (!m) return null;
    const p = m[1].split(',').map((x) => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p[3] === undefined ? 1 : p[3] }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const bgOf = (el) => { let n = el;
    while (n && n !== document.documentElement) { const c = parse(getComputedStyle(n).backgroundColor); if (c && c.a > 0) return c; n = n.parentElement; }
    return { r: 255, g: 255, b: 255, a: 1 }; };
  const css = (c) => 'rgba(' + c.r + ',' + c.g + ',' + c.b + ',' + c.a + ')';
  const els = [...document.querySelectorAll('body *')].filter((e) => {
    if (e.childElementCount !== 0) return false;
    if (!(e.textContent || '').trim()) return false;
    const cs = getComputedStyle(e);
    const r = e.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  }).slice(0, 60);
  return els.map((e) => {
    const cs = getComputedStyle(e);
    const fg = parse(cs.color); const bg = bgOf(e);
    const ratio = fg && bg
      ? Math.round(((Math.max(lum(fg), lum(bg)) + 0.05) / (Math.min(lum(fg), lum(bg)) + 0.05)) * 100) / 100
      : null;
    return { text: (e.textContent || '').trim().slice(0, 40), fg: fg ? css(fg) : cs.color, bg: css(bg), ratio };
  });
})())`;

const EXPR_HIDDEN = `JSON.stringify([...document.querySelectorAll('body *')].filter((e) => {
  const cs = getComputedStyle(e);
  return cs.display === 'none' || cs.visibility === 'hidden';
}).map((e) => e.tagName.toLowerCase()
  + (e.id ? '#' + e.id : '')
  + (typeof e.className === 'string' && e.className.trim() ? '.' + e.className.trim().split(/\\s+/).join('.') : '')).slice(0, 100))`;

const EXPR_TEXT_CHARS = `JSON.stringify(document.body ? document.body.innerText.replace(/\\s+/g, ' ').trim().length : 0)`;

const EXPR_MOTION = `JSON.stringify((() => {
  const names = new Set();
  for (const a of document.getAnimations()) {
    if (a.animationName) names.add('animation:' + a.animationName);
    else if (a.transitionProperty) names.add('transition:' + a.transitionProperty);
  }
  for (const el of document.querySelectorAll('*')) {
    const cs = getComputedStyle(el);
    if (cs.animationName && cs.animationName !== 'none') {
      for (const n of cs.animationName.split(',')) names.add('animation:' + n.trim());
    }
    if (cs.transitionDuration && cs.transitionDuration !== '0s' && cs.transitionProperty && cs.transitionProperty !== 'none') {
      for (const p of cs.transitionProperty.split(',')) names.add('transition:' + p.trim());
    }
  }
  return [...names];
})())`;

const EXPR_ROOT_ABS = `JSON.stringify((() => {
  const out = [];
  for (const el of document.querySelectorAll('[href],[src],[poster],[action]')) {
    for (const attr of ['href', 'src', 'poster', 'action']) {
      const v = el.getAttribute(attr);
      if (v && v.startsWith('/')) out.push({ tag: el.tagName.toLowerCase(), attr, value: v.slice(0, 200) });
    }
  }
  for (const el of document.querySelectorAll('[srcset]')) {
    for (const part of el.getAttribute('srcset').split(',')) {
      const u = part.trim().split(/\\s+/)[0];
      if (u && u.startsWith('/')) out.push({ tag: el.tagName.toLowerCase(), attr: 'srcset', value: u.slice(0, 200) });
    }
  }
  return out;
})())`;

const EXPR_STRUCTURE = `JSON.stringify((() => {
  const secs = [...document.querySelectorAll('[data-section]')];
  const shape = (el) => { const cs = getComputedStyle(el);
    if (cs.display === 'grid') {
      const n = cs.gridTemplateColumns === 'none' ? 1 : cs.gridTemplateColumns.split(' ').filter(Boolean).length;
      return 'grid-' + n;
    }
    if (cs.display.startsWith('flex')) return cs.flexDirection.startsWith('row') ? 'flex-row' : 'flex-col';
    return 'block'; };
  return {
    section_order: secs.map((s) => s.getAttribute('data-section')),
    sections: secs.map((s) => ({ section: s.getAttribute('data-section'), layout_shape: shape(s) })),
  };
})())`;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fail(message, code = 1) {
  process.stderr.write(message + '\n');
  process.exit(code);
}

function parseArgs(argv) {
  const args = { selfTest: false };
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--self-test') args.selfTest = true;
    else if (a === '--variants-dir') args.variantsDir = argv[++i];
    else if (a === '--plan') args.plan = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else fail('Unknown argument: ' + a, 2);
  }
  return args;
}

function sha256(path) {
  return createHash('sha256').update(readFileSync(path)).digest('hex');
}

function probePath(name) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8' });
  if (r.status !== 0) return undefined;
  return r.stdout.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
}

function resolveBrowserBinary(env) {
  const override = env.CDP_BROWSER_BINARY?.trim() || env.CHROME_PATH?.trim();
  if (override) return existsSync(override) ? override : null;
  for (const name of ['google-chrome-stable', 'google-chrome', 'chromium', 'chromium-browser', 'brave-browser', 'microsoft-edge']) {
    const found = probePath(name);
    if (found) return found;
  }
  return null;
}

/** Spawn headless Chromium, wait for its DevToolsActivePort, pin via --port. */
async function launchBrowser(binary, runtimeDir) {
  const profileDir = join(runtimeDir, 'browser-profile');
  mkdirSync(profileDir, { recursive: true });
  const child = spawn(binary, [
    '--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
    '--user-data-dir=' + profileDir, '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    'about:blank',
  ], { stdio: 'ignore' });
  const portFile = join(profileDir, 'DevToolsActivePort');
  const deadline = Date.now() + LAUNCH_TIMEOUT_MS;
  let exited = false;
  child.on('exit', () => { exited = true; });
  while (Date.now() < deadline) {
    if (exited) break;
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (lines[0] && lines[1]) {
        const port = Number(lines[0]);
        const pin = await bc(runtimeDir, ['--port', String(port), 'list_tabs']);
        if (pin.status === 0) return { child, port };
        break;
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  try { child.kill('SIGKILL'); } catch {}
  return null;
}

// Async spawn: the in-process HTTP server must stay responsive while
// browser-core ops (navigate waits for load) run as subprocesses.
function bc(runtimeDir, args) {
  return new Promise((resolvePromise) => {
    const child = spawn(process.execPath, [BROWSER_CORE, ...args], {
      env: { ...process.env, BROWSER_CORE_RUNTIME_DIR: runtimeDir, BROWSER_CORE_QUIET: '1' },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, OP_TIMEOUT_MS);
    child.on('error', (e) => { clearTimeout(timer); resolvePromise({ status: 1, stdout, stderr: stderr + String(e) }); });
    child.on('close', (code) => { clearTimeout(timer); resolvePromise({ status: code ?? 1, stdout, stderr }); });
  });
}

function bcSync(runtimeDir, args) {
  return spawnSync(process.execPath, [BROWSER_CORE, ...args], {
    encoding: 'utf8',
    timeout: OP_TIMEOUT_MS,
    env: { ...process.env, BROWSER_CORE_RUNTIME_DIR: runtimeDir, BROWSER_CORE_QUIET: '1' },
  });
}

async function bcOk(runtimeDir, args) {
  const r = await bc(runtimeDir, args);
  if (r.status !== 0) {
    throw new Error('browser-core ' + args[0] + ' failed: ' + (r.stderr || r.stdout || 'exit ' + r.status).trim());
  }
  return r.stdout.trim();
}

async function evalJson(runtimeDir, target, expr) {
  const out = await bcOk(runtimeDir, ['eval', target, expr]);
  return JSON.parse(out);
}

/** Bring a backgrounded tab to the front so Page.captureScreenshot produces frames. */
async function activateTab(port, targetPrefix) {
  try {
    const res = await fetch('http://127.0.0.1:' + port + '/json/list');
    const pages = await res.json();
    const page = pages.find((p) => p.type === 'page' && p.id.toUpperCase().startsWith(targetPrefix.toUpperCase()));
    if (!page) return;
    let r = await fetch('http://127.0.0.1:' + port + '/json/activate/' + page.id, { method: 'PUT' });
    if (!r.ok) r = await fetch('http://127.0.0.1:' + port + '/json/activate/' + page.id);
  } catch {}
}

/** Serve variantsDir over loopback HTTP; injects the probe into HTML; logs non-2xx. */
function startServer(variantsDir) {
  const root = resolve(variantsDir);
  const requests = [];
  const server = createServer((req, res) => {
    let pathname;
    try { pathname = decodeURIComponent(new URL(req.url, 'http://x').pathname); }
    catch { res.writeHead(400); res.end(); return; }
    const filePath = resolve(root, '.' + pathname);
    const inside = filePath === root || filePath.startsWith(root + sep);
    const file = inside && existsSync(filePath) && statSync(filePath).isFile() ? filePath : null;
    if (!file) {
      // favicon is a browser-chrome request, not page-authored; keep it out of failed_requests
      if (pathname !== '/favicon.ico') requests.push({ path: pathname, status: 404 });
      res.writeHead(404); res.end('not found'); return;
    }
    const ext = extname(file).toLowerCase();
    requests.push({ path: pathname, status: 200 });
    res.writeHead(200, { 'content-type': MIME[ext] || 'application/octet-stream' });
    if (ext === '.html') {
      let html = readFileSync(file, 'utf8');
      if (/<head[^>]*>/i.test(html)) html = html.replace(/<head[^>]*>/i, (m) => m + PROBE_SNIPPET);
      else if (/<html[^>]*>/i.test(html)) html = html.replace(/<html[^>]*>/i, (m) => m + PROBE_SNIPPET);
      else html = PROBE_SNIPPET + html;
      res.end(html);
    } else {
      res.end(readFileSync(file));
    }
  });
  return new Promise((resolvePromise, rejectPromise) => {
    server.once('error', rejectPromise);
    server.listen(0, '127.0.0.1', () => resolvePromise({ server, requests, port: server.address().port }));
  });
}

/** Local referenced files (relative or root-absolute) that exist under variantsDir. */
function localFiles(variantsDir, htmlPath) {
  const root = resolve(variantsDir);
  const html = readFileSync(htmlPath, 'utf8');
  const refs = new Set();
  for (const m of html.matchAll(/(?:src|href|poster|action)\s*=\s*["']([^"']+)["']/gi)) refs.add(m[1]);
  for (const m of html.matchAll(/srcset\s*=\s*["']([^"']+)["']/gi)) {
    for (const part of m[1].split(',')) refs.add(part.trim().split(/\s+/)[0]);
  }
  for (const m of html.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/gi)) refs.add(m[1]);
  const files = [];
  const seen = new Set();
  for (const ref of refs) {
    if (!ref || /^(https?:|data:|mailto:|tel:|#|\/\/)/i.test(ref)) continue;
    const clean = ref.split(/[?#]/)[0];
    if (!clean) continue;
    const abs = clean.startsWith('/') ? resolve(root, '.' + clean) : resolve(dirname(htmlPath), clean);
    if (!(abs === root || abs.startsWith(root + sep))) continue;
    if (!existsSync(abs) || !statSync(abs).isFile() || seen.has(abs)) continue;
    seen.add(abs);
    files.push({ path: abs.slice(root.length + 1), sha256: sha256(abs) });
  }
  files.sort((a, b) => a.path.localeCompare(b.path));
  return files;
}

function disallowedFiles(variantsDir) {
  const assetsDir = join(variantsDir, 'assets');
  const out = [];
  const walk = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const p = join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (DISALLOWED_ASSET_EXT.has(extname(entry.name).toLowerCase())) {
        out.push(p.slice(resolve(variantsDir).length + 1));
      }
    }
  };
  if (existsSync(assetsDir)) walk(assetsDir);
  return out.sort();
}

function planFields(plan, variantNum) {
  const variants = Array.isArray(plan?.variants) ? plan.variants : [];
  const nn = String(variantNum).padStart(2, '0');
  const entry = variants.find((v) => v && (
    v.variant_number === variantNum || v.unit_id === 'variant-' + nn || v.id === 'variant-' + nn));
  return {
    section_ids: entry?.section_ids ?? plan?.section_ids ?? [],
    hard_requirements: plan?.hard_requirements ?? [],
    industry_frame: plan?.industry_frame ?? null,
  };
}

async function measureFocusOrder(runtimeDir, target) {
  const order = [];
  const seen = new Set();
  for (let i = 0; i < 20; i += 1) {
    await bcOk(runtimeDir, ['press_key', target, 'Tab']);
    const desc = await evalJson(runtimeDir, target, EXPR_FOCUS_DESC);
    const key = desc ? desc.tag + '|' + desc.id + '|' + desc.text : 'null';
    if (desc === null || seen.has(key)) break;
    seen.add(key);
    order.push(desc);
  }
  return order;
}

async function reviewVariant(runtimeDir, cdpPort, serverPort, requests, variantsDir, file, outDir, plan) {
  const num = file.match(/^variant-(\d+)/)[1];
  const stem = 'variant-' + num;
  const url = 'http://127.0.0.1:' + serverPort + '/' + encodeURIComponent(file);
  const opened = await bcOk(runtimeDir, ['open_tab', 'about:blank']);
  const target = opened.match(/Opened new tab: (\S+)/)[1];
  await activateTab(cdpPort, target);
  try {
    const requestBase = requests.length;
    await bcOk(runtimeDir, ['navigate', target, url]);
    const landing = plan?.meta?.landing === true;
    const viewports = {};
    const firstScreen = {};
    for (const width of VIEWPORTS) {
      await bcOk(runtimeDir, ['set_viewport', target, String(width), '800']);
      const screenshot = stem + '-' + width + '.png';
      await bcOk(runtimeDir, ['screenshot', target, join(outDir, screenshot)]);
      viewports[String(width)] = {
        overflow_x_px: await evalJson(runtimeDir, target, EXPR_OVERFLOW),
        screenshot,
      };
      if (landing) firstScreen[String(width)] = await evalJson(runtimeDir, target, EXPR_FIRST_SCREEN);
    }
    const conversionActions = landing ? await evalJson(runtimeDir, target, EXPR_CONVERSION_ACTIONS) : null;
    const pageData = await evalJson(runtimeDir, target, EXPR_PAGE_DATA);
    const fonts = await evalJson(runtimeDir, target, EXPR_FONTS);
    const focusOrder = await measureFocusOrder(runtimeDir, target);
    const contrastPairs = await evalJson(runtimeDir, target, EXPR_CONTRAST);
    const motionObserved = await evalJson(runtimeDir, target, EXPR_MOTION);
    const rootAbsRefs = await evalJson(runtimeDir, target, EXPR_ROOT_ABS);
    const structure = await evalJson(runtimeDir, target, EXPR_STRUCTURE);
    const charsBefore = await evalJson(runtimeDir, target, EXPR_TEXT_CHARS);
    const hiddenBefore = await evalJson(runtimeDir, target, EXPR_HIDDEN);

    await bcOk(runtimeDir, ['emulate_media', target, 'reduced-motion']);
    const hiddenReduced = await evalJson(runtimeDir, target, EXPR_HIDDEN);
    await bcOk(runtimeDir, ['emulate_media', target, 'none']);
    const newlyHidden = hiddenReduced.filter((d) => !hiddenBefore.includes(d));

    await bcOk(runtimeDir, ['set_script_enabled', target, 'false']);
    await bcOk(runtimeDir, ['reload', target]);
    const charsJsOff = await evalJson(runtimeDir, target, EXPR_TEXT_CHARS);
    await bcOk(runtimeDir, ['set_script_enabled', target, 'true']);

    const serverFailed = requests
      .slice(requestBase)
      .filter((r) => r.status >= 400 && r.path !== '/')
      .map((r) => 'http://127.0.0.1:' + serverPort + r.path);
    const failedRequests = [...new Set([...pageData.failed, ...pageData.probe_failed, ...serverFailed])];

    const htmlPath = join(variantsDir, file);
    const files = [{ path: file, sha256: sha256(htmlPath) }, ...localFiles(variantsDir, htmlPath)];

    return {
      file,
      files,
      browser: basename(resolveBrowserBinary(process.env) || 'unknown'),
      viewports,
      console_errors: pageData.console_errors,
      request_hosts: pageData.hosts.sort(),
      failed_requests: failedRequests,
      fonts_rendered: fonts,
      focus_order: focusOrder,
      contrast_pairs: contrastPairs,
      reduced_motion_visibility: { hidden_count: hiddenReduced.length, newly_hidden: newlyHidden },
      js_off_visibility: { text_chars: charsJsOff, text_chars_delta: charsBefore - charsJsOff },
      motion_observed: motionObserved,
      root_absolute_refs: rootAbsRefs,
      disallowed_files: disallowedFiles(variantsDir),
      structure_signature: structure,
      ...(landing ? { first_screen: firstScreen, conversion_actions: conversionActions } : {}),
      ...planFields(plan, Number(num)),
    };
  } finally {
    await bc(runtimeDir, ['stop', target]);
  }
}

async function run(variantsDir, planPath, outDir) {
  if (!existsSync(variantsDir)) fail('MISSING_INPUT: --variants-dir ' + variantsDir, 2);
  if (!existsSync(planPath)) fail('MISSING_INPUT: --plan ' + planPath, 2);
  const plan = loadYaml(readFileSync(planPath, 'utf8')) || {};

  const runtimeDir = mkdtempSync(join(tmpdir(), 'review-variants-'));
  let browser = null;
  let server = null;
  try {
    const binary = resolveBrowserBinary(process.env);
    if (binary) browser = await launchBrowser(binary, runtimeDir);
    if (!browser) fail('BROWSER_UNAVAILABLE', 3);

    mkdirSync(outDir, { recursive: true });
    const started = await startServer(variantsDir);
    server = started.server;

    const files = readdirSync(variantsDir)
      .filter((f) => /^variant-\d+.*\.html$/i.test(f) && statSync(join(variantsDir, f)).isFile())
      .sort();
    for (const file of files) {
      const result = await reviewVariant(
        runtimeDir, browser.port, started.port, started.requests, variantsDir, file, outDir, plan);
      const stem = file.match(/^variant-(\d+)/)[0];
      writeFileSync(join(outDir, stem + '.json'), JSON.stringify(result, null, 2) + '\n');
    }
    process.stdout.write('reviewed ' + files.length + ' variant(s) -> ' + outDir + '\n');
  } finally {
    if (server) server.close();
    await bc(runtimeDir, ['stop']);
    if (browser) { try { browser.child.kill('SIGKILL'); } catch {} }
    rmSync(runtimeDir, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------------------
// Self-test
// ---------------------------------------------------------------------------

const SELF_TEST_CASES = [
  {
    name: 'pass',
    check(json, outDir) {
      const errs = [];
      if (!existsSync(join(outDir, 'variant-01-360.png'))) errs.push('missing 360 png');
      if (!existsSync(join(outDir, 'variant-01-1440.png'))) errs.push('missing 1440 png');
      if (existsSync(join(outDir, 'variant-02.json'))) errs.push('assets/ decoy was reviewed');
      if (json.viewports['360'].overflow_x_px !== 0) errs.push('unexpected 360 overflow');
      if (json.viewports['1440'].overflow_x_px !== 0) errs.push('unexpected 1440 overflow');
      if (json.console_errors.length !== 0) errs.push('unexpected console errors');
      if (!json.files.some((f) => f.path === 'variant-01-pass.html' && f.sha256.length === 64)) errs.push('html missing from files[]');
      if (!json.files.some((f) => f.path === 'assets/icon.svg')) errs.push('asset missing from files[]');
      if (JSON.stringify(json.section_ids) !== JSON.stringify(['hero', 'services', 'contact'])) errs.push('section_ids not copied');
      if (JSON.stringify(json.hard_requirements) !== JSON.stringify(['hero section present', 'contact info visible'])) errs.push('hard_requirements not copied');
      if (json.industry_frame !== 'local-business') errs.push('industry_frame not copied');
      if (JSON.stringify(json.structure_signature.section_order) !== JSON.stringify(['hero', 'services', 'contact'])) errs.push('section_order wrong');
      if (json.focus_order.length < 2) errs.push('focus_order too short');
      return errs;
    },
  },
  { name: 'overflow-360', check: (j) => (j.viewports['360'].overflow_x_px > 0 && j.viewports['1440'].overflow_x_px === 0 ? [] : ['overflow_x_px not tripped at 360']) },
  { name: 'js-off-hidden', check: (j) => (j.js_off_visibility.text_chars_delta > 100 ? [] : ['js_off_visibility.text_chars_delta=' + j.js_off_visibility.text_chars_delta]) },
  { name: 'reduced-motion-hidden', check: (j) => (j.reduced_motion_visibility.newly_hidden.some((d) => d.includes('motion-panel')) ? [] : ['newly_hidden missing motion-panel']) },
  { name: 'console-error', check: (j) => (j.console_errors.some((e) => e.includes('console-error-fixture')) ? [] : ['console_errors empty']) },
  { name: 'root-absolute', check: (j) => (j.root_absolute_refs.some((r) => r.value === '/missing-root.png') ? [] : ['root_absolute_refs missing /missing-root.png']) },
  { name: 'otf-asset', check: (j) => (j.disallowed_files.some((f) => f.endsWith('font.otf')) ? [] : ['disallowed_files missing font.otf']) },
  { name: 'low-contrast', check: (j) => (j.contrast_pairs.some((p) => typeof p.ratio === 'number' && p.ratio < 3) ? [] : ['no low-ratio contrast pair']) },
  { name: 'no-motion', check: (j) => (Array.isArray(j.motion_observed) && j.motion_observed.length === 0 ? [] : ['motion_observed not empty']) },
  {
    name: 'approved-nav',
    plan: LANDING_PLAN,
    check(json) {
      const errs = [];
      if (!Array.isArray(json.conversion_actions) || json.conversion_actions.length !== 1) {
        errs.push('conversion_actions length=' + (json.conversion_actions ? json.conversion_actions.length : 'missing'));
      } else if (json.conversion_actions[0].destination !== '#signup') {
        errs.push('destination=' + json.conversion_actions[0].destination);
      }
      if (!json.first_screen || !json.first_screen['360'] || !json.first_screen['1440']) errs.push('first_screen missing a viewport');
      return errs;
    },
  },
  {
    name: 'two-actions',
    plan: LANDING_PLAN,
    check: (j) => (Array.isArray(j.conversion_actions) && j.conversion_actions.length === 2
      ? [] : ['conversion_actions length=' + (j.conversion_actions ? j.conversion_actions.length : 'missing')]),
  },
  {
    name: 'two-variants',
    setup() {
      const dir = mkdtempSync(join(tmpdir(), 'rv-two-variants-'));
      writeFileSync(join(dir, 'variant-01.html'),
        '<!doctype html><html><head><title>v1</title></head><body><img src="missing-asset.png"><p>variant one</p></body></html>');
      writeFileSync(join(dir, 'variant-02.html'),
        '<!doctype html><html><head><title>v2</title></head><body><p>variant two clean</p></body></html>');
      return dir;
    },
    check(json, outDir) {
      const errs = [];
      if (!json.failed_requests.some((u) => u.endsWith('/missing-asset.png'))) errs.push('variant-01 failed_requests missing the 404');
      const second = JSON.parse(readFileSync(join(outDir, 'variant-02.json'), 'utf8'));
      if (second.failed_requests.length !== 0) errs.push('variant-02 failed_requests not empty: ' + JSON.stringify(second.failed_requests));
      return errs;
    },
  },
];

async function selfTest() {
  const plan = join(FIXTURES_DIR, '_variant-assignments.yaml');
  const log = [];
  const results = [];
  mkdirSync(SELF_TEST_OUT, { recursive: true });

  for (const c of SELF_TEST_CASES) {
    const caseDir = c.setup ? c.setup() : join(FIXTURES_DIR, c.name);
    const outDir = join(SELF_TEST_OUT, c.name);
    rmSync(outDir, { recursive: true, force: true });
    try {
      const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url),
        '--variants-dir', caseDir, '--plan', c.plan ?? plan, '--out', outDir], { encoding: 'utf8', timeout: 120000 });
      const errs = [];
      if (r.status !== 0) errs.push('exit ' + r.status + ': ' + (r.stderr || '').trim().slice(0, 200));
      const jsonPath = join(outDir, 'variant-01.json');
      if (errs.length === 0 && !existsSync(jsonPath)) errs.push('variant-01.json missing');
      if (errs.length === 0) {
        const json = JSON.parse(readFileSync(jsonPath, 'utf8'));
        errs.push(...c.check(json, outDir));
      }
      results.push({ name: c.name, errs });
      log.push('=== ' + c.name + ' ===\n' + (r.stderr || '').trim() + '\n' + errs.join('\n'));
    } finally {
      if (c.setup) rmSync(caseDir, { recursive: true, force: true });
    }
  }

  // Missing-browser case: explicit nonexistent binary must yield BROWSER_UNAVAILABLE and no files.
  const mbOut = join(SELF_TEST_OUT, 'missing-browser');
  rmSync(mbOut, { recursive: true, force: true });
  const mb = spawnSync(process.execPath, [fileURLToPath(import.meta.url),
    '--variants-dir', join(FIXTURES_DIR, 'pass'), '--plan', plan, '--out', mbOut], {
    encoding: 'utf8', timeout: 60000,
    env: { ...process.env, CDP_BROWSER_BINARY: '/nonexistent/browser/binary' },
  });
  const mbErrs = [];
  if (mb.status === 0) mbErrs.push('exit 0, expected non-zero');
  if (!(mb.stderr || '').includes('BROWSER_UNAVAILABLE')) mbErrs.push('stderr missing BROWSER_UNAVAILABLE');
  if (existsSync(mbOut) && readdirSync(mbOut).length > 0) mbErrs.push('files written to out dir');
  results.push({ name: 'missing-browser', errs: mbErrs });
  log.push('=== missing-browser ===\n' + (mb.stderr || '').trim() + '\n' + mbErrs.join('\n'));

  writeFileSync(join(SELF_TEST_OUT, 'self-test.log'), log.join('\n') + '\n');
  let failed = 0;
  for (const r of results) {
    if (r.errs.length === 0) process.stdout.write('PASS ' + r.name + '\n');
    else { failed += 1; process.stdout.write('FAIL ' + r.name + ': ' + r.errs.join('; ') + '\n'); }
  }
  if (failed > 0) fail('self-test failures: ' + failed, 1);
  process.stdout.write('self-test ok: ' + results.length + ' cases, artifacts in ' + SELF_TEST_OUT + '\n');
}

// ---------------------------------------------------------------------------

const args = parseArgs(process.argv.slice(2));
if (args.selfTest) {
  await selfTest();
} else {
  if (!args.variantsDir || !args.plan || !args.out) {
    fail('Usage: review-variants.mjs --variants-dir <dir> --plan <_variant-assignments.yaml> --out <dir> | --self-test', 2);
  }
  await run(args.variantsDir, args.plan, args.out);
}
