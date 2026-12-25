// Shared headless-browser page measurement (satellite-review design.md, D3).
// Callers: launchIsolatedBrowser() once per run, then capturePage() or
// measurePage() per served URL per width, then closeBrowser().
// openCaseBrowser()/closeCaseBrowser() give each case an isolated CDP
// browser context on one shared launch (shared-test-browser). Page tiles,
// scrolled shots and anchor shots wait for fonts, then two animation frames
// for scroll-triggered reveals to start, then finish running finite
// document-timeline animations (capture-settle).
// Probe contract: callers serving HTML must pass probeTransform to serveStatic;
// callers serving final bytes pass null and probe fields come back empty.
// Accepted page ops ride one `blepsis serve` NDJSON session per runtime dir
// (session-transport); ops serve refuses (the launch pin, bare stop,
// list_tabs) still spawn `blepsis` from PATH per call, always with
// BLEPSIS_RUNTIME_DIR pinning the daemon's runtime dir. Binary resolution:
// CDP_BROWSER_BINARY, then CHROME_PATH, then the Playwright-managed Chromium
// of the installed @playwright/test — never a desktop browser found on PATH.
// Requires blepsis >= 8f3ec8e (full 32-hex target ids) with `serve`
// (op-session/serve-session).
// No usable browser -> throws BrowserUnavailableError; uncaught it
// prints "BROWSER_UNAVAILABLE" on stderr and the process exits non-zero.
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { once } from 'node:events';
import { existsSync, mkdirSync, readFileSync, readlinkSync, realpathSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { browserEnvTags, ensureBrowserOwner, mintBrowserRuntime, removeBrowserRuntime } from './browser-owner/index.mjs';

const BLEPSIS_INSTALL = 'Install blepsis: `git clone https://github.com/Tamdoma/blepsis && cd blepsis && ./blepsis install` (Node 22+, Chrome-family browser).';
// Exported so tests can assert the real defaults while injecting a short
// bound through the optional per-op/per-launch parameter
// (satellite-test-waits).
export const OP_TIMEOUT_MS = 30000;
export const LAUNCH_TIMEOUT_MS = 15000;
// Only google-chrome names probe PATH: the codec lane pins real Chrome, and
// every other lane resolves the Playwright-managed Chromium so no desktop
// binary or its extensions ever enter a test profile.
const CHROME_NAMES = ['google-chrome-stable', 'google-chrome'];
const STDERR_TAIL_BYTES = 8192;

// launches: successful launchIsolatedBrowser launches; attempts: calls,
// counted on entry. Callers sharing one launch read these to detect a hidden
// per-caller relaunch.
export const launchStats = { launches: 0, attempts: 0 };

export class BrowserUnavailableError extends Error {
  constructor(binary, diagnostic) {
    super('BROWSER_UNAVAILABLE: ' + diagnostic);
    this.name = 'BrowserUnavailableError';
    this.binary = binary;
    this.diagnostic = diagnostic;
  }
}

export const VIEWPORTS = [360, 1440];

export const PROBE_SNIPPET = '<script>(function(){var P={errors:[],failed:[]};window.__rv=P;'
  + 'var ce=console.error.bind(console);console.error=function(){P.errors.push([].map.call(arguments,String).join(\' \').slice(0,300));return ce.apply(null,arguments);};'
  + 'window.addEventListener(\'error\',function(e){if(e&&e.target&&e.target!==window&&(e.target.src||e.target.href)){P.failed.push(String(e.target.src||e.target.href));}else if(e&&e.message){P.errors.push(String(e.message).slice(0,300));}},true);'
  + 'window.addEventListener(\'unhandledrejection\',function(e){P.errors.push(\'unhandledrejection: \'+String(e.reason).slice(0,300));});})();</script>';

// ---------------------------------------------------------------------------
// In-page eval expressions (each returns a JSON string)
// ---------------------------------------------------------------------------

const EXPR_OVERFLOW = 'JSON.stringify(document.documentElement.scrollWidth - document.documentElement.clientWidth)';

// review-capture-by-unit: request_hosts is a host list (no port ever enters
// a capture), and same-origin failed/probe-failed URLs record origin-relative.
const EXPR_PAGE_DATA = `JSON.stringify((() => {
  const hosts = new Set([location.hostname]);
  const toPath = (u) => { try { const p = new URL(u);
    return p.host === location.host ? p.pathname : u; } catch { return u; } };
  const failed = [];
  for (const e of performance.getEntriesByType('resource')) {
    try { hosts.add(new URL(e.name).hostname); } catch {}
    if (typeof e.responseStatus === 'number' && e.responseStatus >= 400 && !e.name.endsWith('/favicon.ico')) failed.push(toPath(e.name));
  }
  const probe = window.__rv || {};
  return { hosts: [...hosts], failed, probe_failed: (probe.failed || []).map(toPath), console_errors: probe.errors || [] };
})())`;

// Scroll-0 first screen (review-capture-by-unit light pass + the
// finished-site capture's scroll-0 evidence): every rendered link/button's
// document-coordinate bounds, its effective positioning (nearest fixed/sticky
// ancestor marks the action fixed/sticky), and every visible price
// candidate. Moved verbatim from finished-site-review/site-capture.ts.
export const EXPR_FIRST_SCREEN = `JSON.stringify((() => {
  try {
  const scrollY = window.scrollY;
  const scrollX = window.scrollX;
  const vw = window.innerWidth, vh = window.innerHeight;
  const docRect = (el) => { const r = el.getBoundingClientRect();
    return { top: Math.round(r.top + scrollY), left: Math.round(r.left + scrollX),
      right: Math.round(r.right + scrollX), bottom: Math.round(r.bottom + scrollY),
      width: Math.round(r.width), height: Math.round(r.height) }; };
  const positioningOf = (el) => { let n = el;
    while (n && n !== document.body && n !== document.documentElement) {
      const p = getComputedStyle(n).position;
      if (p === 'fixed' || p === 'sticky') return p;
      n = n.parentElement; }
    return 'static'; };
  const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '')
    .replace(/\\s+/g, ' ').trim().slice(0, 120);
  // The element's own style clips it away to nothing: clip-path inset()
  // whose opposite sides take the whole pre-transform size (offsetWidth /
  // offsetHeight, never the scaled rect), or a clip rect with no area on
  // an absolute or fixed element (clip counts nowhere else).
  const clippedAway = (el) => {
    const cs = getComputedStyle(el);
    const w = el.offsetWidth, h = el.offsetHeight;
    const inset = /^inset\\((.*)\\)/.exec(cs.clipPath);
    if (inset && w > 0 && h > 0) {
      // Let CSS expand the four sides without splitting spaces inside calc().
      const sides = document.createElement('div').style;
      sides.inset = inset[1].split(' round ')[0];
      const cut = (value, basis) => {
        if (value.endsWith('%')) return parseFloat(value) / 100 * basis;
        if (/^calc\\([^()]+\\)$/.test(value)) {
          const [px, percent] = CSSNumericValue.parse(value).toSum('px', 'percent').values;
          return px.value + percent.value / 100 * basis;
        }
        return parseFloat(value);
      };
      if (cut(sides.left, w) + cut(sides.right, w) >= w || cut(sides.top, h) + cut(sides.bottom, h) >= h) return true;
    }
    if ((cs.position === 'absolute' || cs.position === 'fixed') && cs.clip && cs.clip !== 'auto') {
      const m = /^rect\\(([^)]+)\\)/.exec(cs.clip.trim());
      if (m) {
        const byComma = m[1].split(',').map((s) => s.trim()).filter(Boolean);
        const flat = byComma.length === 1 ? byComma[0].split(/\\s+/).filter(Boolean) : byComma;
        if (flat.length === 4) {
          const side = (v, basis, fallback) => v === 'auto' ? fallback : v.endsWith('%') ? parseFloat(v) / 100 * basis : parseFloat(v);
          const top = side(flat[0], h, 0), right = side(flat[1], w, w);
          const bottom = side(flat[2], h, h), left = side(flat[3], w, 0);
          if (right <= left || bottom <= top) return true;
        }
      }
    }
    return false;
  };
  const actions = [];
  for (const el of document.querySelectorAll('a[href], button')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
    const href = el.tagName === 'A' ? (() => {
      try { const u = new URL(el.href); return u.host === location.host ? u.pathname : el.href; }
      catch { return el.getAttribute('href'); } })() : null;
    actions.push({ tag: el.tagName.toLowerCase(), label: label(el),
      href, clipped_away: clippedAway(el),
      bounds: docRect(el), positioning: positioningOf(el) });
  }
  const sdPrices = new Set();
  const walk = (node) => {
    if (!node || typeof node !== 'object') return;
    if (typeof node.price === 'string' || typeof node.price === 'number') sdPrices.add(String(node.price));
    for (const v of Object.values(node)) {
      if (Array.isArray(v)) v.forEach(walk);
      else if (v && typeof v === 'object') walk(v); } };
  for (const s of document.querySelectorAll('script[type="application/ld+json"]')) {
    try { walk(JSON.parse(s.textContent)); } catch {} }
  const norm = (t) => { const m = /\\d[\\d,]*(?:\\.\\d{1,2})?/.exec(t); return m ? m[0].replace(/,/g, '') : null; };
  const sdNums = new Set([...sdPrices].map(norm).filter(Boolean));
  const CUR = /([\\u00a3$\\u20ac\\u00a5]\\s?\\d[\\d,]*(?:\\.\\d{1,2})?|\\d[\\d,]*(?:\\.\\d{1,2})\\s?(?:USD|EUR|GBP|JPY))/g;
  const candidates = [];
  const seen = new Set();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = tw.nextNode())) {
    const t = node.nodeValue || '';
    const el = node.parentElement;
    if (!el) continue;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    for (const m of t.matchAll(CUR)) {
    const num = norm(m[1]);
    if (!num) continue;
    const key = el.tagName + '|' + num + '|' + Math.round(r.top) + '|' + Math.round(r.left);
    if (seen.has(key)) continue;
    seen.add(key);
    candidates.push({ text: m[1].trim().slice(0, 40), bounds: docRect(el),
      visible_first_screen: r.bottom > 0 && r.top < vh && r.right > 0 && r.left < vw,
      source: sdNums.has(num) ? 'structured-data' : 'currency-text' });
    }
  }
  return { status: 'complete', scroll_y: Math.round(scrollY), vw, vh,
    actions, price_candidates: candidates };
  } catch (measureError) {
    return { status: 'incomplete', error: String((measureError && measureError.message) || measureError) };
  }
})())`;

// review-capture-by-unit animation hold: pause every looping (infinite
// end-time) document-timeline animation at one stated time so two captures
// of the same page render equal frames. Finite animations finish through
// settle before this hold.
const EXPR_HOLD_ANIMS = (ms) => `(async () => {
  for (const a of document.getAnimations()) {
    if (a.playState === 'running' && a.timeline === document.timeline && a.effect !== null
      && !Number.isFinite(a.effect.getComputedTiming().endTime)) { a.pause(); a.currentTime = ${JSON.stringify(ms)}; }
  }
  return JSON.stringify(null);
})()`;

const EXPR_FONTS = `document.fonts.ready.then(() => JSON.stringify({
  status: document.fonts.status,
  fonts: [...document.fonts].map(f => ({ family: f.family, status: f.status, weight: f.weight, style: f.style })),
}))`;

// Finish only running, finite document-timeline animations at a nonzero
// playback rate. Paused, looping, scroll-driven and zero-rate animations
// keep their current frame.
export const JS_FINISH_ANIMATIONS = `for (const a of document.getAnimations()) {
    if (a.playState === 'running' && a.timeline === document.timeline && a.effect !== null
      && Number.isFinite(a.effect.getComputedTiming().endTime) && a.playbackRate !== 0) a.finish();
  }`;

const JS_SETTLE_BODY = `await document.fonts.ready;
  ${JS_FINISH_ANIMATIONS}`;

const EXPR_SETTLE = `(async () => {
  ${JS_SETTLE_BODY}
  return JSON.stringify(null);
})()`;

const EXPR_SETTLE_CAPTURE = `(async () => {
  await document.fonts.ready;
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  ${JS_FINISH_ANIMATIONS}
  return JSON.stringify(null);
})()`;

// Focus-walk state lives page-side under a namespaced Symbol.for key: a
// WeakSet of recorded elements plus the previous press's element, so two
// controls sharing tag, id and text stay distinct (issue #355). Setup and
// cleanup evals run through evalVoid; each per-Tab eval returns the
// descriptor plus a verdict decided page-side by reference equality.
const FOCUS_WALK_KEY = "Symbol.for('tamdoma.pageMeasure.focusWalk')";

const EXPR_FOCUS_SETUP = `window[${FOCUS_WALK_KEY}] = { seen: new WeakSet(), prev: null }`;

const EXPR_FOCUS_CLEANUP = `delete window[${FOCUS_WALK_KEY}]`;

const EXPR_FOCUS_CHECK = `JSON.stringify((() => {
  const e = document.activeElement;
  const desc = !e || e === document.documentElement ? null : {
    tag: e.tagName.toLowerCase(), id: e.id || null,
    text: (e.innerText || e.value || e.getAttribute('href') || '').trim().slice(0, 60) };
  const st = window[${FOCUS_WALK_KEY}];
  let verdict = 'new';
  if (st && st.seen instanceof WeakSet && 'prev' in st) {
    if (e === st.prev) verdict = 'same';
    else if (st.seen.has(e)) verdict = 'return';
    else { st.seen.add(e); st.prev = e; }
  }
  return { desc, verdict };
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

// Design-profile axes as the page computed them (review-profile-teeth):
// heading family from the content surface's first heading else the surface,
// body family from the dominant text font inside that surface (the surface's
// own stack when it carries no text), spacing/radius from the :root profile
// vars the renderer declares. The content surface is <main>: chrome on
// <body> keeps the profile font, so document.body misreads designed pages
// (homepage-chain-recording G9). All four empty reads as null: an
// unprofiled page carries no expectation.
const EXPR_DESIGN_PROFILE = `JSON.stringify((() => {
  const surface = document.querySelector('main') || document.body;
  const hidden = (e) => {
    for (let n = e; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden') return true;
      if (n === surface) break;
    }
    return false;
  };
  const heading = (surface ? surface.querySelector('h1, h2, h3') : null)
    || (document.body ? document.body.querySelector('h1, h2, h3') : null);
  const counts = new Map();
  if (surface) {
    const walker = document.createTreeWalker(surface, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const text = (n.textContent || '').trim();
      if (!text) continue;
      const el = n.parentElement;
      if (!el || hidden(el)) continue;
      const tag = el.tagName;
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT') continue;
      const family = getComputedStyle(el).fontFamily;
      counts.set(family, (counts.get(family) || 0) + text.length);
    }
  }
  let dominant = '';
  let best = -1;
  for (const [family, chars] of counts) {
    if (chars > best) { best = chars; dominant = family; }
  }
  const vars = getComputedStyle(document.documentElement);
  const profile = {
    heading_family: (heading || surface) ? getComputedStyle(heading || surface).fontFamily : '',
    body_family: dominant || (surface ? getComputedStyle(surface).fontFamily : ''),
    spacing: vars.getPropertyValue('--profile-spacing').trim(),
    radius: vars.getPropertyValue('--profile-radius').trim(),
  };
  return profile.heading_family === '' && profile.body_family === ''
    && profile.spacing === '' && profile.radius === '' ? null : profile;
})())`;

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

// Chrome root lookup shared by the phone-header, pinned-cover and
// header-fit evals (package-chrome-measure D1): the shipped topbar or header
// first, then the header element owning the site menu. No match means
// unidentified chrome, which reports failure fields, never a guessed root.
const JS_CHROME_ROOT = `document.querySelector('.site-topbar') ?? document.querySelector('.site-header') ?? document.querySelector('details.site-menu')?.closest('header') ?? null`;

// Pinned-surface cover check shared by the scrolled and anchor evals (the
// scrolled eval uses only the pinned lookup): an
// element counts as covered when its in-viewport centre is hit-tested to the
// pinned surface itself (rect intersection alone flags transit under a sticky
// header, which the no-cover rule does not forbid).
const JS_PINNED_COVER = `const chromeRoot = ${JS_CHROME_ROOT};
  const pinned = chromeRoot !== null && /^(sticky|fixed)$/.test(getComputedStyle(chromeRoot).position) ? chromeRoot : null;
  const covered = (el) => {
    if (!pinned) return false;
    const r = el.getBoundingClientRect();
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return false;
    const hit = document.elementFromPoint(cx, cy);
    return hit !== null && (hit === pinned || pinned.contains(hit));
  };`;

// Visibility means checkVisibility(checkVisibilityCSS): closed-details
// content keeps real geometry (content-visibility:hidden still measures), so
// getBoundingClientRect alone cannot tell hidden menu panels from shown ones.
const EXPR_MENU_STATE = `JSON.stringify((() => {
  const menu = document.querySelector('details.site-menu');
  if (!menu) return { open: false, controls: 0 };
  const controls = [...menu.querySelectorAll('summary, a[href], button, input, select, textarea, [tabindex]')]
    .filter((el) => el.tabIndex >= 0 && el.checkVisibility({ checkVisibilityCSS: true })).length;
  return { open: menu.open === true, controls };
})())`;

const EXPR_LAST_LINK_FOCUSED = `JSON.stringify((() => {
  const links = document.querySelectorAll('details.site-menu a[href]');
  const last = links[links.length - 1];
  return !!last && document.activeElement === last;
})())`;

const EXPR_LAST_LINK_VISIBLE = `JSON.stringify((() => {
  const links = document.querySelectorAll('details.site-menu a[href]');
  const last = links[links.length - 1];
  if (!last) return false;
  const r = last.getBoundingClientRect();
  return last.checkVisibility({ checkVisibilityCSS: true })
    && r.bottom > 0 && r.top < window.innerHeight;
})())`;

// Header lists shared by the header-fit and phone-header evals
// (label-lines): pooled .site-header/.site-topbar nav ul, nav.site-nav ul and
// details.site-menu ul at document scope, deduped by element, top-level only
// (grouped-site-nav D4), visible = non-empty rect under checkVisibilityCSS.
// listItems pairs each visible list with its visible top-level items, the
// group's summary or the li's anchor, each element once.
const JS_HEADER_LISTS = `const shown = (el) => {
    if (!el.checkVisibility({ checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const visibleUls = [...new Set([
    ...document.querySelectorAll('.site-header nav ul, .site-topbar nav ul'),
    ...document.querySelectorAll('nav.site-nav ul'),
    ...document.querySelectorAll('details.site-menu ul'),
  ])].filter((u) => !u.parentElement?.closest('ul')).filter(shown);
  const listItems = [];
  for (const u of visibleUls) {
    for (const li of u.querySelectorAll(':scope > li')) {
      const a = li.querySelector(':scope > details.site-nav-group > summary') ?? li.querySelector(':scope > a');
      if (a === null || !a.checkVisibility({ checkVisibilityCSS: true }) || listItems.some((e) => e.item === a)) continue;
      listItems.push({ ul: u, item: a });
    }
  }`;

// Label line walk shared by both header evals (label-lines): one Range walk
// over a control's visible text descendants (parent visible under
// checkVisibilityCSS and wider and taller than 1px, so the visually-hidden
// label pattern drops out), each text node's non-empty client rects as
// fragments. Fragments share a line when their vertical centres lie within
// half the smaller fragment's height (mixed font sizes on one baseline stay
// one line; the next line box never does). labelLines(el) returns
// { text, lines, words } where words lists each word's fragments for the
// broken_labels check. labelLineList(chromeRoot, items) reports every visible
// a[href]/button/summary with text inside the chrome root plus the visible
// top-level list items, deduped, minus the brand: an anchor holding
// img.site-logo, or a same-origin anchor to / with no query and no hash that
// is not a top-level list item. Words are built by one event walk shared by
// labelLines and wordRectsOfNodes (word-split-judged F1): a word is a maximal
// run of non-whitespace characters continuous across inline element
// boundaries (computed display inline or inline-*, so a <wbr> joins its two
// sides into one word measured as one cross-node Range), while whitespace,
// <br> and every other element boundary split words exactly like whitespace.
const JS_LABEL_LINES = `const lineCount = (rects) => {
    const lines = [];
    for (const r of rects) {
      const mid = (r.top + r.bottom) / 2;
      const line = lines.find((l) => Math.abs(l.mid - mid) < Math.min(l.h, r.height) / 2);
      if (line === undefined) lines.push({ mid, h: r.height });
    }
    return lines.length;
  };
  const displayCache = new Map();
  const displayOf = (el) => {
    if (!displayCache.has(el)) displayCache.set(el, getComputedStyle(el).display);
    return displayCache.get(el);
  };
  const breaksWords = (el) => el.tagName === 'BR' || !displayOf(el).startsWith('inline');
  const gapContinuous = (a, b) => {
    if (a === b) return true;
    let host = a.parentNode;
    while (host !== null && !host.contains(b)) host = host.parentNode;
    if (host === null) return false;
    let inGap = false;
    let done = false;
    let continuous = true;
    const scan = (node) => {
      if (done || !continuous) return;
      if (node === b) { done = true; return; }
      if (node.nodeType === Node.TEXT_NODE) {
        if (inGap && node.textContent.trim() !== '') continuous = false;
        if (node === a) inGap = true;
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (node === a) { inGap = true; return; }
      if (inGap && breaksWords(node)) { continuous = false; return; }
      for (const child of node.childNodes) {
        scan(child);
        if (done || !continuous) return;
      }
      if (inGap && breaksWords(node)) continuous = false;
    };
    for (const child of host.childNodes) {
      scan(child);
      if (done || !continuous) break;
    }
    return continuous;
  };
  const streamEvents = (roots, includeText) => {
    const events = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent.trim() === '') events.push({ boundary: true });
        else if (includeText(node)) events.push({ textNode: node });
        return;
      }
      if (node.nodeType !== Node.ELEMENT_NODE) return;
      if (!breaksWords(node)) {
        for (const child of node.childNodes) walk(child);
        return;
      }
      events.push({ boundary: true });
      for (const child of node.childNodes) walk(child);
      events.push({ boundary: true });
    };
    let prev = null;
    for (const root of roots) {
      if (prev !== null && !gapContinuous(prev, root)) events.push({ boundary: true });
      walk(root);
      prev = root;
    }
    return events;
  };
  const wordsOfEvents = (events) => {
    const words = [];
    let cur = null;
    const flush = () => {
      if (cur !== null) words.push(cur);
      cur = null;
    };
    for (const e of events) {
      if (e.boundary === true) { flush(); continue; }
      const node = e.textNode;
      const str = node.textContent;
      for (let i = 0; i < str.length; i += 1) {
        if (/\\s/.test(str[i])) {
          flush();
        } else {
          if (cur === null) cur = { str: '', firstNode: node, firstOff: i, lastNode: node, lastOff: i + 1 };
          cur.str += str[i];
          cur.lastNode = node;
          cur.lastOff = i + 1;
        }
      }
    }
    flush();
    return words;
  };
  const measureWord = (range, w) => {
    range.setStart(w.firstNode, w.firstOff);
    range.setEnd(w.lastNode, w.lastOff);
    return [...range.getClientRects()].filter((r) => r.width > 0 && r.height > 0);
  };
  const includeControlText = (node) => {
    const p = node.parentElement;
    if (p.closest('script, style, template, noscript') !== null) return false;
    if (!p.checkVisibility({ checkVisibilityCSS: true })) return false;
    const pr = p.getBoundingClientRect();
    return pr.width > 1 && pr.height > 1;
  };
  const labelLines = (el) => {
    const range = document.createRange();
    const rects = [];
    const events = streamEvents([el], includeControlText);
    for (const e of events) {
      if (e.textNode === undefined) continue;
      range.selectNodeContents(e.textNode);
      for (const r of range.getClientRects()) if (r.width > 0 && r.height > 0) rects.push(r);
    }
    const built = wordsOfEvents(events);
    const words = built.map((w) => measureWord(range, w));
    const text = built.map((w) => w.str).join(' ');
    return { text: text.replace(/\\u00ad/g, '').replace(/\\s+/g, ' ').trim(), lines: rects.length === 0 ? 0 : lineCount(rects), words };
  };
  const isBrand = (a, items) => {
    if (a.tagName !== 'A') return false;
    if (a.querySelector('img.site-logo') !== null) return true;
    return a.origin === location.origin && a.pathname === '/' && a.search === '' && a.hash === '' && !items.includes(a);
  };
  const controlElements = (chromeRoot, items) => {
    const controls = [...new Set([...(chromeRoot === null ? [] : chromeRoot.querySelectorAll('a[href], button, summary')), ...items])];
    return controls.filter((el) => shown(el) && !isBrand(el, items));
  };
  const labelLineList = (chromeRoot, items) => {
    const out = [];
    for (const el of controlElements(chromeRoot, items)) {
      const { text, lines } = labelLines(el);
      if (text !== '' && lines > 1) out.push({ text, lines });
    }
    return out;
  };
  const includeBrandText = (node) => node.parentElement.closest('script, style, template, noscript') === null;
  const wordRectsOfNodes = (nodes) => {
    const range = document.createRange();
    return wordsOfEvents(streamEvents(nodes, includeBrandText)).map((w) => measureWord(range, w));
  };
  const wordsBroken = (words) => words.some((rects) =>
    rects.some((r) => r.left < window.innerWidth && r.right > window.innerWidth) || lineCount(rects) > 1);
  const flattenTextNodes = (nodes) => {
    const out = [];
    const walk = (node) => {
      if (node.nodeType === Node.TEXT_NODE) { out.push(node); return; }
      for (const child of node.childNodes) walk(child);
    };
    for (const node of nodes) walk(node);
    return out;
  };
  const brokenCount = (brandNodes, chromeRoot, items) => {
    const brandSet = new Set(flattenTextNodes(brandNodes));
    const controlIsBrandHost = (el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let saw = false;
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        if (n.textContent.trim() === '') continue;
        saw = true;
        if (!brandSet.has(n)) return false;
      }
      return saw;
    };
    let count = wordsBroken(wordRectsOfNodes(brandNodes)) ? 1 : 0;
    for (const el of controlElements(chromeRoot, items)) {
      if (brandSet.size > 0 && controlIsBrandHost(el)) continue;
      if (wordsBroken(labelLines(el).words)) count += 1;
    }
    return count;
  };`;

// Phone header fit on the chrome root (shipped topbar/header, else the
// header element owning the site menu): the brand's rects against every
// clipping ancestor up to the chrome root, page-level horizontal overflow,
// and whether the menu toggle is the topmost paint at its own centre
// (phone-chrome-fit D4, package-chrome-measure D1/D5).
const EXPR_PHONE_HEADER = `JSON.stringify((() => {
  const chrome = ${JS_CHROME_ROOT};
  ${JS_HEADER_LISTS}
  ${JS_LABEL_LINES}
  const label_lines = labelLineList(chrome, listItems.map((e) => e.item));
  const overflowX = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
  if (chrome === null) return { brand_clipped: false, brand_text: '', broken_labels: brokenCount([], chrome, listItems.map((e) => e.item)), clip_ancestors: [], label_lines, overflow_x_px: overflowX, toggle_visible: false };
  const clip_ancestors = [];
  let clipped = false;
  const clipName = (node) => node.tagName.toLowerCase() + (node.className ? '.' + String(node.className).replace(/\\s+/g, '.') : '');
  const unionOf = (rects) => ({
    top: Math.min(...rects.map((r) => r.top)),
    bottom: Math.max(...rects.map((r) => r.bottom)),
    left: Math.min(...rects.map((r) => r.left)),
    right: Math.max(...rects.map((r) => r.right))
  });
  // Clipping walks each measured node's ancestor chain up to the chrome
  // root's parent; the brand union crossing a non-visible-overflow ancestor
  // box by more than a pixel counts as clipped.
  const clipWalk = (nodes, union) => {
    for (const start of nodes) {
      for (let node = start; node && node !== chrome.parentElement; node = node.parentElement) {
        const cs = getComputedStyle(node);
        if (cs.overflowX === 'visible' && cs.overflowY === 'visible') continue;
        const r = node.getBoundingClientRect();
        if (union.bottom > r.bottom + 1 || union.right > r.right + 1 || union.left < r.left - 1) {
          clipped = true;
          const name = clipName(node);
          if (!clip_ancestors.includes(name)) clip_ancestors.push(name);
        }
      }
    }
  };
  let brand_text = '';
  const brandNodes = [];
  if (chrome.matches('.site-topbar, .site-header')) {
    // Pooled brand rule: the first anchor's own content is the brand.
    const anchor = chrome.querySelector('a');
    const textNodes = anchor ? [...anchor.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !n.matches('img'))) : [];
    brandNodes.push(...textNodes);
    const range = document.createRange();
    const rects = [];
    for (const node of textNodes) {
      range.selectNodeContents(node);
      rects.push(...[...range.getClientRects()]);
    }
    if (anchor && rects.length > 0) clipWalk([anchor], unionOf(rects));
    brand_text = anchor ? anchor.textContent.trim() : '';
  } else {
    // Package brand rule (renderer-owned chrome): the site logo plus every
    // rendered text node in the header outside the site menu; script, style,
    // template and noscript text never counts as brand.
    const menu = chrome.querySelector('details.site-menu');
    const hiddenText = (n) => {
      const holder = n.parentElement.closest('script, style, template, noscript');
      return holder !== null && chrome.contains(holder);
    };
    const logo = chrome.querySelector('img.site-logo');
    const rects = logo && logo.checkVisibility({ checkVisibilityCSS: true }) ? [logo.getBoundingClientRect()] : [];
    const measured = logo !== null && logo.parentElement !== null ? [logo.parentElement] : [];
    const texts = [];
    const range = document.createRange();
    const walker = document.createTreeWalker(chrome, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (menu !== null && menu.contains(n)) continue;
      if (!n.parentElement.checkVisibility({ checkVisibilityCSS: true })) continue;
      if (hiddenText(n)) continue;
      brandNodes.push(n);
      if (n.textContent.trim() === '') continue;
      texts.push(n.textContent.trim());
      range.selectNodeContents(n);
      rects.push(...[...range.getClientRects()]);
      measured.push(n.parentElement);
    }
    if (rects.length > 0) clipWalk(measured, unionOf(rects));
    brand_text = texts.join(' ');
  }
  const summary = document.querySelector('details.site-menu > summary');
  let toggle_visible = false;
  if (summary && summary.checkVisibility({ checkVisibilityCSS: true })) {
    const r = summary.getBoundingClientRect();
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    const hit = document.elementFromPoint(cx, cy);
    toggle_visible = hit === summary || summary.contains(hit);
  }
  return {
    brand_clipped: clipped,
    brand_text,
    broken_labels: brokenCount(brandNodes, chrome, listItems.map((e) => e.item)),
    clip_ancestors,
    label_lines,
    overflow_x_px: overflowX,
    toggle_visible
  };
})())`;

const EXPR_MENU_CLOSED_FOCUS = `JSON.stringify((() => {
  const menu = document.querySelector('details.site-menu');
  const summary = menu && menu.querySelector('summary');
  return { open: menu ? menu.open === true : false, focus_on_toggle: !!summary && document.activeElement === summary };
})())`;

const EXPR_SUMMARY_CENTER = `JSON.stringify((() => {
  const summary = document.querySelector('details.site-menu > summary');
  if (!summary) return null;
  const r = summary.getBoundingClientRect();
  return { x: Math.round(Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1)), y: Math.round(Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1)) };
})())`;

// header-in-view D7/D8: when the pinned header visibly holds a menu item
// contained in it or a visible closed-menu summary contained in it, those
// held elements decide pinned_visible (any part on screen counts); a pinned
// header holding no menu falls back to its own box, as before. Items come
// from JS_HEADER_LISTS (document-wide), so containment in the pinned header
// is what excludes a nav outside it.
const EXPR_SCROLLED_STATE = `JSON.stringify((() => {
  ${JS_PINNED_COVER}
  ${JS_HEADER_LISTS}
  const pr = pinned ? pinned.getBoundingClientRect() : null;
  const onScreen = (el) => {
    if (!el.checkVisibility({ checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth;
  };
  const held = pinned ? [
    ...listItems.map((e) => e.item).filter((el) => pinned.contains(el)),
    ...[...document.querySelectorAll('details.site-menu > summary')].filter((el) => pinned.contains(el) && !el.closest('details.site-menu')?.open && el.checkVisibility({ checkVisibilityCSS: true })),
  ] : [];
  const pinnedVisible = held.length > 0
    ? held.some(onScreen)
    : !!pr && pr.bottom > 0 && pr.top < window.innerHeight && pr.width > 0;
  return {
    scroll_y: window.scrollY,
    pinned_visible: pinnedVisible,
  };
})())`;

const EXPR_ANCHOR_STATE = `JSON.stringify((() => {
  ${JS_PINNED_COVER}
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  if (!target) return { target_visible: false, covered_by_pinned: false };
  const r = target.getBoundingClientRect();
  return {
    target_visible: target.checkVisibility({ checkVisibilityCSS: true })
      && r.bottom > 0 && r.top < window.innerHeight,
    covered_by_pinned: covered(target),
  };
})())`;

// anchor-visible-target: the fragment target is the first h2[id] the browser
// renders visible under the same rule the anchor state applies
// (checkVisibilityCSS), evaluated at the final viewport. Null when every
// h2 id is hidden: the caller falls back to the job's planned id, which then
// fails truthfully through the same measurement.
const EXPR_FIRST_VISIBLE_H2_ID = `JSON.stringify((() => {
  const h2 = [...document.querySelectorAll('h2[id]')]
    .find((el) => el.checkVisibility({ checkVisibilityCSS: true }));
  return h2 ? h2.id : null;
})())`;

// Desktop nav form (package-desktop-nav P-D5): lists and their top-level
// items come from JS_HEADER_LISTS, so a nav.site-nav inside the menu counts
// once and an open details.site-nav-group panel's links never become extra
// items, a second row, or a 'both' form (grouped-site-nav D4). A visible
// details.site-menu > summary is the toggle. Two distinct lists, or a toggle
// beside a list outside its disclosure, report both; one list reports
// inline, a lone toggle collapsed, neither none. links/rows/wrapped and
// overflow_px measure only those top-level items. rows groups
// link rects by top within 4px; wrapped needs a row holding >=2 links so a
// single-column rail never wraps. broken_labels counts shown header texts —
// the brand plus the chrome controls — carrying a word whose fragments,
// read through the shared JS_LABEL_LINES walk (nested text included), either
// form >1 line (a word split across lines) or straddle the right viewport
// edge (a word clipped mid-word). label_lines lists every
// measured control whose label takes >1 line (label-lines). overflow_px
// compares link extents against both navBound and viewport edges, navBound
// resolved ul.closest('nav.site-nav') ?? ul.closest('.container') ?? (pooled
// ? ul : (headerRoot ?? ul)), and also against the viewport top and bottom
// with 1px of slack on those two edges only (header-in-view D5), so a menu
// off the first screen counts; a visible menu summary contributes the same
// vertical edges plus exact horizontal viewport edges (D6).
const EXPR_HEADER_FIT = `JSON.stringify((() => {
  const headerRoot = ${JS_CHROME_ROOT};
  const pooled = headerRoot !== null && headerRoot.matches('.site-topbar, .site-header');
  ${JS_HEADER_LISTS}
  ${JS_LABEL_LINES}
  const summary = document.querySelector('details.site-menu > summary');
  const toggleVisible = summary !== null && summary.checkVisibility({ checkVisibilityCSS: true });
  const links = listItems.map((e) => e.item);
  let overflow = 0;
  const rowReps = [];
  const rowFor = (top) => {
    for (let i = 0; i < rowReps.length; i += 1) {
      if (Math.abs(top - rowReps[i]) <= 4) return i;
    }
    rowReps.push(top);
    return rowReps.length - 1;
  };
  const rowCounts = [];
  for (const { ul: u, item: a } of listItems) {
    const bound = u.closest('nav.site-nav') ?? u.closest('.container') ?? (pooled ? u : (headerRoot ?? u));
    const bounds = bound.getBoundingClientRect();
    const boundLeft = Math.max(bounds.left, 0);
    const boundRight = Math.min(bounds.right, window.innerWidth);
    const r = a.getBoundingClientRect();
    const i = rowFor(r.top);
    rowCounts[i] = (rowCounts[i] ?? 0) + 1;
    overflow = Math.max(overflow, boundLeft - r.left, r.right - boundRight, -r.top - 1, r.bottom - window.innerHeight - 1);
  }
  if (summary !== null && toggleVisible) {
    const sr = summary.getBoundingClientRect();
    overflow = Math.max(overflow, -sr.left, sr.right - window.innerWidth, -sr.top - 1, sr.bottom - window.innerHeight - 1);
  }
  const rows = rowReps.length;
  const wrapped = rows > 1 && rowCounts.some((c) => c >= 2);
  const brandNodes = [];
  if (headerRoot !== null && pooled) {
    const anchor = headerRoot.querySelector('a');
    if (anchor !== null) brandNodes.push(...[...anchor.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE || (n.nodeType === Node.ELEMENT_NODE && !n.matches('img'))));
  } else if (headerRoot !== null) {
    const menu = headerRoot.querySelector('details.site-menu');
    const walker = document.createTreeWalker(headerRoot, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (menu !== null && menu.contains(n)) continue;
      if (!n.parentElement.checkVisibility({ checkVisibilityCSS: true })) continue;
      if (n.parentElement.closest('script, style, template, noscript') !== null) continue;
      brandNodes.push(n);
    }
  }
  let broken = brokenCount(brandNodes, headerRoot, links);
  const both = visibleUls.length > 1 || (toggleVisible && visibleUls.some((u) => !summary.parentElement.contains(u)));
  const form = both ? 'both' : visibleUls.length > 0 ? 'inline' : toggleVisible ? 'collapsed' : 'none';
  return { form, wrapped, broken_labels: broken, label_lines: labelLineList(headerRoot, links), overflow_px: Math.round(Math.max(0, overflow)), links: links.length, rows };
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
    sections: secs.map((s) => ({ section: s.getAttribute('data-section'), layout_shape: shape(s), ...(s.getAttribute('data-state') ? { state: s.getAttribute('data-state') } : {}) })),
  };
})())`;

// ---------------------------------------------------------------------------
// Browser lifecycle
// ---------------------------------------------------------------------------

function probePath(name) {
  const r = spawnSync(process.platform === 'win32' ? 'where' : 'which', [name], { encoding: 'utf8' });
  if (r.status !== 0) return undefined;
  return r.stdout.split(/\r?\n/).map((l) => l.trim()).find(Boolean);
}

const require = createRequire(import.meta.url);

// The Playwright-managed Chromium of the installed @playwright/test: path
// comes from its own API so no test names a user cache path. Null when the
// dependency or its browser registry is absent; existence is the caller's
// check so the path itself can be named in failure output.
export function managedChromiumPath() {
  try {
    return require('@playwright/test').chromium.executablePath();
  } catch {
    return null;
  }
}

// Real Chrome on PATH for the codec lane; null when only Chromium builds or
// no Chrome-family binary exists. Never used as a default-lane fallback.
export function realChromeBinary() {
  for (const name of CHROME_NAMES) {
    const found = probePath(name);
    if (found) return found;
  }
  return null;
}

// Pin CDP_BROWSER_BINARY to a real Chrome when no override is set. Returns
// the binary it pinned or an existing override, null when neither exists.
export function preferRealChrome(env = process.env) {
  const existing = env.CDP_BROWSER_BINARY?.trim();
  if (existing) return existing;
  const binary = realChromeBinary();
  if (binary) {
    env.CDP_BROWSER_BINARY = binary;
    return binary;
  }
  return null;
}

export function resolveBrowserBinary(env) {
  const override = env.CDP_BROWSER_BINARY?.trim() || env.CHROME_PATH?.trim();
  if (override) return existsSync(override) ? override : null;
  const managed = managedChromiumPath();
  return managed !== null && existsSync(managed) ? managed : null;
}

// Async spawn: the in-process HTTP server must stay responsive while
// blepsis ops (navigate waits for load) run as subprocesses.
function bc(runtimeDir, args, opts) {
  return new Promise((resolvePromise) => {
    // Ops run through the pm- link but blepsis must pin the real profile the
    // browser was launched with. A dead link means the runtime is gone:
    // resolve non-zero naming the missing target instead of spawning blepsis,
    // which would recreate <runtime>/browser-profile outside the run root.
    let realDir;
    let profileDir;
    try {
      realDir = realpathSync(runtimeDir);
      profileDir = join(realDir, 'browser-profile');
    } catch (e) {
      // Name the missing target, not the link: realpathSync's error only
      // carries the path it was given.
      let missing = runtimeDir;
      try { missing = readlinkSync(runtimeDir); } catch { /* not a dangling link */ }
      resolvePromise({ status: 1, stdout: '', stderr: 'runtime dir missing: ' + missing + ' (' + String(e && e.message ? e.message : e) + ')' });
      return;
    }
    // One routing rule covers every argument list: an accepted op (or `stop`
    // with exactly one target) travels through the runtime's serve session;
    // everything else keeps the per-call spawn below.
    if (onSession(args)) {
      bcSession(runtimeDir, realDir, profileDir, args, resolvePromise, opts);
      return;
    }
    const child = spawn('blepsis', args, {
      env: { ...process.env, BLEPSIS_RUNTIME_DIR: runtimeDir, BLEPSIS_QUIET: '1', CDP_PROFILE_DIR: profileDir },
    });
    let stdout = '';
    let stderr = '';
    child.stdout.on('data', (d) => { stdout += d; });
    child.stderr.on('data', (d) => { stderr += d; });
    const timer = setTimeout(() => { try { child.kill('SIGKILL'); } catch {} }, opts?.opTimeoutMs ?? OP_TIMEOUT_MS);
    child.on('error', (e) => {
      clearTimeout(timer);
      resolvePromise({ status: 1, stdout, stderr: stderr + String(e) + '\n' + BLEPSIS_INSTALL, spawnError: true });
    });
    child.on('close', (code) => { clearTimeout(timer); resolvePromise({ status: code ?? 1, stdout, stderr }); });
  });
}

// ---------------------------------------------------------------------------
// blepsis serve sessions (session-transport): one long-lived child per real
// runtime dir replaces one spawn per accepted op. Requests carry ids and
// dispatch concurrently; each pending request keeps today's 30 s bound. A
// request that times out, or any pending request when the session dies or
// goes silent, fails once as ambiguous and is never replayed: a lost answer
// cannot prove the op never ran (brief criteria 4, 5; design 1a).
// ---------------------------------------------------------------------------

// Ops blepsis serve accepts in-process (serve-session contract). Everything
// else stays one-shot: the launch pin, bare/multi-target stop, list_tabs,
// new_tab, install/migrate/render/meta commands.
const SERVE_OPS = new Set(['open_tab', 'navigate', 'eval', 'press_key', 'click', 'scroll', 'screenshot', 'reload', 'set_viewport', 'emulate_media', 'set_script_enabled', 'click_xy']);

// `stop` goes to the session only with exactly one non-empty target; serve
// gates its arity so one-shot stop keeps every arity.
function onSession(args) {
  return SERVE_OPS.has(args[0]) || (args[0] === 'stop' && args.length === 2 && args[1] !== '');
}

// Sessions keyed by the canonical runtime dir so link aliases share one
// child. Grace after stdin end lets a draining serve exit on its own before
// teardown kills it.
const sessions = new Map();
const SERVE_CLOSE_GRACE_MS = 5000;

// The silence window spans a session's unanswered stretch while work is
// pending: anchored at the last answer or at the moment an idle session
// gained pending work, never re-anchored by new submissions (a silent child
// must die even under a steady stream of new requests).
function sessionSilentFor(session) {
  return Date.now() - Math.max(session.lastAnswer, session.pendingSince);
}

// Fail every pending request once and drop the session: on exit with no
// answer ever received and an `unknown command` tail the failure names an
// old blepsis (serve unsupported, never ambiguous — the op provably never
// ran); a spawn error keeps today's install-message shape; every other
// retirement is ambiguous and never replayed. Retired while a replacement
// already took the key? The registry delete is identity-checked so an old
// child's callbacks cannot evict a fresh session.
function retireSession(session, reason) {
  if (session.dead) return;
  session.dead = true;
  clearInterval(session.watchdog);
  if (sessions.get(session.key) === session) sessions.delete(session.key);
  try { session.child.kill('SIGKILL'); } catch {}
  const tail = session.stderrTail.trim();
  const unsupported = reason === 'exited' && !session.answeredAny && /unknown command/.test(tail);
  for (const [, p] of session.pending) {
    clearTimeout(p.timer);
    if (session.spawnError !== null) {
      p.resolve({ status: 1, stdout: '', stderr: String(session.spawnError) + '\n' + BLEPSIS_INSTALL, spawnError: true, viaSession: true });
    } else if (unsupported) {
      p.resolve({ status: 1, stdout: '', stderr: 'blepsis serve unsupported: ' + tail + ' ' + BLEPSIS_INSTALL, viaSession: true });
    } else {
      p.resolve({ status: 1, stdout: '', stderr: 'blepsis serve process ' + reason + ' with requests pending' + (tail !== '' ? ': ' + tail : ''), viaSession: true, ambiguous: true });
    }
  }
  session.pending.clear();
}

// One stdout line: a response whose id is still pending settles it (and
// counts as an answer); a valid response for a settled or unknown id is a
// late or foreign reply — discarded. Anything unparseable or misshapen is
// protocol drift: logged, never treated as an answer, and the affected
// request's own deadline fails it.
function handleServeLine(session, line) {
  if (line === '') return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    process.stderr.write('page-measure: blepsis serve protocol violation: ' + line.slice(0, 200) + '\n');
    return;
  }
  const valid = msg !== null && typeof msg === 'object'
    && (typeof msg.id === 'string' || (typeof msg.id === 'number' && Number.isFinite(msg.id)))
    && typeof msg.status === 'number'
    && typeof msg.stdout === 'string'
    && typeof msg.stderr === 'string';
  if (!valid) {
    process.stderr.write('page-measure: blepsis serve protocol violation: ' + line.slice(0, 200) + '\n');
    return;
  }
  const p = session.pending.get(msg.id);
  if (p === undefined) return;
  session.pending.delete(msg.id);
  clearTimeout(p.timer);
  session.lastAnswer = Date.now();
  session.answeredAny = true;
  p.resolve({ status: msg.status, stdout: msg.stdout, stderr: msg.stderr, viaSession: true });
}

function bcSession(runtimeDir, realDir, profileDir, args, resolvePromise, opts) {
  let session = sessions.get(realDir);
  if (session === undefined || session.dead) {
    let child;
    try {
      child = spawn('blepsis', ['serve'], {
        // Same per-op environment as the one-shot path, plus the browser
        // ownership tags so a dead owner's reaper sweeps the session too.
        env: { ...process.env, BLEPSIS_RUNTIME_DIR: runtimeDir, BLEPSIS_QUIET: '1', CDP_PROFILE_DIR: profileDir, ...browserEnvTags(realDir) },
      });
    } catch (e) {
      resolvePromise({ status: 1, stdout: '', stderr: String(e) + '\n' + BLEPSIS_INSTALL, spawnError: true });
      return;
    }
    session = {
      key: realDir,
      child,
      pending: new Map(),
      nextId: 1,
      buf: '',
      stderrTail: '',
      lastAnswer: Date.now(),
      pendingSince: Date.now(),
      answeredAny: false,
      spawnError: null,
      exited: false,
      closing: false,
      dead: false,
      // Sessions pin the bound their first call carried; later calls on the
      // same session use their own bound for their request timer only.
      opTimeoutMs: opts?.opTimeoutMs ?? OP_TIMEOUT_MS,
      watchdog: null,
    };
    sessions.set(realDir, session);
    child.on('error', (e) => { session.spawnError = e; });
    child.stderr.on('data', (d) => {
      session.stderrTail = Buffer.concat([Buffer.from(session.stderrTail), d]).subarray(-STDERR_TAIL_BYTES).toString('utf8');
    });
    child.stdout.on('data', (chunk) => {
      session.buf += chunk;
      let i;
      while ((i = session.buf.indexOf('\n')) !== -1) {
        const line = session.buf.slice(0, i);
        session.buf = session.buf.slice(i + 1);
        handleServeLine(session, line);
      }
    });
    child.on('close', () => {
      session.exited = true;
      if (!session.dead) retireSession(session, 'exited');
    });
    child.stdin.on('error', () => { if (!session.dead) retireSession(session, 'stdin'); });
    session.watchdog = setInterval(() => {
      if (session.pending.size > 0 && sessionSilentFor(session) >= session.opTimeoutMs) retireSession(session, 'silent');
    }, 1000);
    // An open session never keeps its owning process alive; a pending
    // request's own timer stays referenced so an awaited op holds the loop.
    // Node's stdio pipes are Sockets with unref(); Bun's are streams without
    // it, where child.unref() already covers the pipes — unref what exists.
    session.watchdog.unref();
    child.unref();
    for (const stream of [child.stdin, child.stdout, child.stderr]) {
      if (typeof stream?.unref === 'function') stream.unref();
    }
  }
  if (session.closing || session.dead) {
    resolvePromise({ status: 1, stdout: '', stderr: 'blepsis serve session closing', viaSession: true, ambiguous: true });
    return;
  }
  if (session.pending.size === 0) session.pendingSince = Date.now();
  const id = session.nextId;
  session.nextId += 1;
  const requestTimeoutMs = opts?.opTimeoutMs ?? session.opTimeoutMs;
  session.pending.set(id, {
    args,
    resolve: resolvePromise,
    timer: setTimeout(() => {
      session.pending.delete(id);
      // A request reaching its deadline while the session has answered
      // nothing for the full bound retires the whole session in the same
      // tick — a wholly silent child must not survive by dropping its last
      // pending entry first.
      if (!session.dead && sessionSilentFor(session) >= requestTimeoutMs) retireSession(session, 'silent');
      resolvePromise({ status: 1, stdout: '', stderr: 'blepsis serve: no response within ' + requestTimeoutMs + ' ms for ' + args[0], viaSession: true, ambiguous: true });
    }, requestTimeoutMs),
  });
  try {
    session.child.stdin.write(JSON.stringify({ id, args }) + '\n');
  } catch {
    if (!session.dead) retireSession(session, 'stdin');
  }
}

// Remove the registry entry first so no new request joins a closing session,
// then end stdin: serve drains and answers in-flight requests, exits 0, and
// leaves the browser and pages running. A serve still alive after the grace
// bound (a hung op outliving its 30 s deadline) is killed; either way every
// still-pending request settles once as ambiguous.
async function closeSession(runtimeDir) {
  let realDir;
  try {
    realDir = realpathSync(runtimeDir);
  } catch {
    return;
  }
  const session = sessions.get(realDir);
  if (session === undefined) return;
  sessions.delete(realDir);
  session.closing = true;
  clearInterval(session.watchdog);
  try { session.child.stdin.end(); } catch {}
  if (!session.exited) {
    let timer;
    try {
      await Promise.race([
        once(session.child, 'close').then(() => { session.exited = true; }),
        new Promise((res) => { timer = setTimeout(res, (session.opTimeoutMs ?? OP_TIMEOUT_MS) + SERVE_CLOSE_GRACE_MS); }),
      ]);
    } finally {
      clearTimeout(timer);
    }
    if (!session.exited) {
      try { session.child.kill('SIGKILL'); } catch {}
      try { await once(session.child, 'close'); } catch {}
      session.exited = true;
    }
  }
  retireSession(session, 'closed');
}

// blepsis marks its transient class retryable in the error envelope:
// launch/connect/daemon-start failures and mid-session transport drops
// (port_unreachable, websocket_dropped, cdp_timeout, event_timeout,
// action_failed). Any op can hit them under parallel lane load, so one
// bounded retry applies the daemon's own classification.
function bcRetryable(result) {
  if (result.status === 0 || result.spawnError === true) return false;
  // A nonzero one-shot exit with no output at all is the engine dying
  // silently under load (signal kill, OOM): nothing classifiable, the op
  // never ran, retry once. Session results never take this branch: a
  // returned response proves the op was answered, so empty output is an
  // answered failure, not a silent death.
  if (result.viaSession !== true && String(result.stderr).trim() === '' && String(result.stdout).trim() === '') return true;
  for (const line of String(result.stderr).split('\n')) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{')) continue;
    try {
      const parsed = JSON.parse(trimmed);
      if (parsed && parsed.retryable === true) return true;
    } catch {
      // not an envelope line
    }
  }
  return false;
}

async function bcTransient(runtimeDir, args, opts) {
  let r = await bc(runtimeDir, args, opts);
  // Under load a daemon respawn storm can eat consecutive attempts; two
  // retries with a short settle absorb the burst while staying bounded.
  for (let attempt = 1; attempt <= 2 && bcRetryable(r); attempt += 1) {
    process.stderr.write('page-measure: retryable blepsis ' + args[0] + ' failure (exit ' + r.status + '); retry ' + attempt + '/2\n');
    await new Promise((res) => setTimeout(res, 2000));
    r = await bc(runtimeDir, args, opts);
  }
  return r;
}

// Setup/read ops whose dispatch has no page effect may retry a blepsis
// retryable failure. Mutating ops (eval, click, click_xy, press_key,
// scroll, reload, emulate_media, set_script_enabled) never retry: a lost
// response does not prove the command never ran, so a retry could apply
// it twice. Their ambiguous completions are handled by the caller's
// measurement-boundary restart (runPlaybackProbe/runMotionProbe).
const TRANSIENT_RETRY_OPS = new Set(['open_tab', 'navigate', 'list_tabs', 'new_tab']);

export async function bcOk(runtimeDir, args, opts) {
  const r = TRANSIENT_RETRY_OPS.has(args[0])
    ? await bcTransient(runtimeDir, args, opts)
    : await bc(runtimeDir, args, opts);
  if (r.status !== 0) {
    throw new Error('blepsis ' + args[0] + ' failed: ' + (r.stderr || r.stdout || 'exit ' + r.status).trim());
  }
  return r.stdout.trim();
}

async function stopBrowser(child) {
  if (child.exitCode === null && child.signalCode === null) {
    const closed = once(child, 'close');
    child.kill('SIGTERM');
    await closed;
  }
}

/**
 * Spawn headless Chromium, wait for its DevToolsActivePort, pin via --port.
 * Success: { child, port, blepsisMissing: false }. Failure: { diagnostic };
 * blepsis itself failing to spawn returns { blepsisMissing: true } so the
 * caller can carry the install message. The child's stderr is captured in a
 * bounded tail so launch failures name what the browser printed.
 */
async function launchBrowser(binary, runtime, launchTimeoutMs) {
  const profileDir = join(runtime.dir, 'browser-profile');
  mkdirSync(profileDir, { recursive: true });
  // The google-chrome wrapper sets CHROME_WRAPPER, which makes chrome
  // re-exec itself when a session dbus address is present; the re-exec
  // rebuilds environ from the command line and drops the injected
  // TAMDOMA_BROWSER_* tags. Strip it so /proc environ keeps the tags.
  const env = { ...process.env, TMPDIR: runtime.link, ...browserEnvTags(runtime.dir) };
  delete env.DBUS_SESSION_BUS_ADDRESS;
  const child = spawn(binary, [
    '--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1',
    '--user-data-dir=' + profileDir, '--no-first-run', '--no-default-browser-check', '--disable-gpu',
    '--disable-extensions',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'], env });
  const portFile = join(profileDir, 'DevToolsActivePort');
  const deadline = Date.now() + launchTimeoutMs;
  let stderrTail = '';
  let settled = false;
  let spawnError = null;
  let exitCode = null;
  child.stderr.on('data', (d) => {
    stderrTail = Buffer.concat([Buffer.from(stderrTail), d]).subarray(-STDERR_TAIL_BYTES).toString('utf8');
  });
  child.on('error', (e) => { settled = true; spawnError = e; });
  child.on('exit', (code) => { settled = true; exitCode = code; });
  child.on('close', (code) => { settled = true; exitCode = exitCode ?? code; });
  const tail = () => (stderrTail.trim() ? ': ' + stderrTail.trim() : '');
  while (Date.now() < deadline) {
    if (settled) break;
    if (existsSync(portFile)) {
      const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (lines[0] && lines[1]) {
        const port = Number(lines[0]);
        const pin = await bcTransient(runtime.link, ['--port', String(port), 'list_tabs']);
        if (pin.status === 0) return { child, port, blepsisMissing: false };
        if (pin.spawnError === true) {
          await stopBrowser(child);
          return { blepsisMissing: true };
        }
        await stopBrowser(child);
        const pinErr = (pin.stderr || pin.stdout || '').trim();
        return { diagnostic: 'blepsis list_tabs failed (exit ' + pin.status + ')' + (pinErr ? ': ' + pinErr : tail()) };
      }
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  if (!settled) await stopBrowser(child);
  if (spawnError) return { diagnostic: 'launch error: ' + spawnError.message };
  if (exitCode !== null) return { diagnostic: 'exited ' + exitCode + ' during launch' + tail() };
  return { diagnostic: 'timeout after ' + launchTimeoutMs + ' ms waiting for DevToolsActivePort' + tail() };
}

/**
 * One headless Chrome launch per run with an isolated BLEPSIS_RUNTIME_DIR.
 * On no usable browser this removes the runtime pair and throws
 * BrowserUnavailableError ("BROWSER_UNAVAILABLE: <diagnostic>"); when blepsis
 * itself cannot be spawned the diagnostic carries the install message.
 * Callers write nothing before this call.
 */
// The blepsis daemon binds a unix socket at <runtime>/browser-core-<id>.sock
// and the kernel limit is ~107 bytes, so ops and the browser's TMPDIR go
// through the mint's short pm- link while the profile and registration stay
// on the real dir under TMPDIR (browser-socket-runtime D3).
async function attemptLaunch(runtime, launchTimeoutMs) {
  const requestedVar = process.env.CDP_BROWSER_BINARY?.trim() ? 'CDP_BROWSER_BINARY' : 'CHROME_PATH';
  const requested = process.env.CDP_BROWSER_BINARY?.trim() || process.env.CHROME_PATH?.trim() || null;
  const binary = resolveBrowserBinary(process.env);
  if (!binary) {
    if (requested) {
      throw new BrowserUnavailableError(requested, requestedVar + '=' + requested + ' does not exist');
    }
    const managed = managedChromiumPath();
    throw new BrowserUnavailableError(null, 'Playwright-managed Chromium not installed (' + (managed ?? 'no @playwright/test resolved') + '); run `bun playwright install chromium` or set CHROME_PATH to a Chrome binary path');
  }
  // Transient launch failures (the browser exits mid-start, never writes
  // DevToolsActivePort before the timeout, or blepsis reports its own
  // retryable browser_launch_failed envelope pinning a port) get one retry
  // with a fresh profile dir; a persistent failure reports the second
  // attempt's diagnostics unchanged.
  const transient = (d) => /exited -?\d+ during launch/.test(d)
    || /timeout after \d+ ms waiting for DevToolsActivePort/.test(d)
    || /browser_launch_failed/.test(d);
  let launched = await launchBrowser(binary, runtime, launchTimeoutMs);
  for (let attempt = 1; attempt <= 2 && launched.diagnostic !== undefined && transient(launched.diagnostic); attempt += 1) {
    process.stderr.write('page-measure: transient launch failure (' + launched.diagnostic + '); retry ' + attempt + '/2\n');
    rmSync(join(runtime.dir, 'browser-profile'), { recursive: true, force: true });
    await new Promise((res) => setTimeout(res, 2000));
    launched = await launchBrowser(binary, runtime, launchTimeoutMs);
  }
  if (launched.blepsisMissing === true) {
    throw new BrowserUnavailableError(binary, 'blepsis could not be spawned. ' + BLEPSIS_INSTALL);
  }
  if (launched.diagnostic !== undefined) {
    throw new BrowserUnavailableError(binary, binary + ' ' + launched.diagnostic);
  }
  return { binary, launched };
}

export async function launchIsolatedBrowser(opts) {
  launchStats.attempts += 1;
  ensureBrowserOwner();
  const runtime = mintBrowserRuntime('page-measure-');
  process.stderr.write('page-measure: runtime ' + runtime.link + '\n');
  let attempted = null;
  try {
    attempted = await attemptLaunch(runtime, opts?.launchTimeoutMs ?? LAUNCH_TIMEOUT_MS);
    // Chrome opens a startup about:blank page for the spawn-time URL arg;
    // close it so a launch leaves zero page targets behind.
    const startup = (await pageList(attempted.launched.port)).find((p) => p.type === 'page');
    if (startup) await closePageTarget(attempted.launched.port, startup.id);
  } catch (error) {
    if (attempted !== null) await stopBrowser(attempted.launched.child);
    await closeSession(runtime.link);
    removeBrowserRuntime(runtime);
    process.stderr.write('page-measure: runtime removed ' + runtime.link + '\n');
    throw error;
  }
  launchStats.launches += 1;
  return { runtimeDir: runtime.link, realDir: runtime.dir, binaryPath: attempted.binary, port: attempted.launched.port, child: attempted.launched.child };
}

export async function closeBrowser(browser) {
  try {
    // End the serve session first so no pending request outlives the
    // runtime; the bare `stop` stays a one-shot (serve refuses it).
    await closeSession(browser.runtimeDir);
    await bc(browser.runtimeDir, ['stop']);
    await stopBrowser(browser.child);
  } finally {
    removeBrowserRuntime({ link: browser.runtimeDir, dir: browser.realDir });
    process.stderr.write('page-measure: runtime removed ' + browser.runtimeDir + '\n');
  }
}

// ---------------------------------------------------------------------------
// Browser-level CDP + case browsers
// ---------------------------------------------------------------------------

// Minimal browser-level CDP client: lazy GET /json/version for the browser
// websocket, one socket per call (case ops are rare), JSON-RPC by id.
async function cdpBrowser(port, method, params = {}) {
  const res = await fetch('http://127.0.0.1:' + port + '/json/version');
  if (!res.ok) throw new Error('CDP /json/version failed: HTTP ' + res.status);
  const { webSocketDebuggerUrl } = await res.json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  try {
    await once(ws, 'open');
    return await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('CDP ' + method + ' timed out')), OP_TIMEOUT_MS);
      ws.onmessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id !== 1) return;
        clearTimeout(timer);
        if (msg.error) reject(new Error('CDP ' + method + ': ' + msg.error.message));
        else resolve(msg.result);
      };
      ws.send(JSON.stringify({ id: 1, method, params }));
    });
  } finally {
    ws.close();
  }
}

export function readBrowserVersion(browser) {
  return cdpBrowser(browser.port, 'Browser.getVersion');
}

async function pageList(port) {
  const res = await fetch('http://127.0.0.1:' + port + '/json/list');
  if (!res.ok) throw new Error('CDP /json/list failed: HTTP ' + res.status);
  return res.json();
}

// Raw CDP close: blepsis `stop <target>` detaches the daemon but the tab
// stays open, so closing a tab target goes through the browser endpoint.
async function closePageTarget(port, targetId) {
  await cdpBrowser(port, 'Target.closeTarget', { targetId });
}

// One session-scoped CDP call: attach flat, send, detach. Used for emulation
// state that is set per target and persists after the session detaches.
async function cdpBrowserSession(port, targetId, method, params = {}) {
  const res = await fetch('http://127.0.0.1:' + port + '/json/version');
  if (!res.ok) throw new Error('CDP /json/version failed: HTTP ' + res.status);
  const { webSocketDebuggerUrl } = await res.json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  try {
    await once(ws, 'open');
    const call = (id, methodName, methodParams, sessionId) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('CDP ' + methodName + ' timed out')), OP_TIMEOUT_MS);
      const onMessage = (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id !== id) return;
        ws.removeEventListener('message', onMessage);
        clearTimeout(timer);
        if (msg.error) reject(new Error('CDP ' + methodName + ': ' + msg.error.message));
        else resolve(msg.result);
      };
      ws.addEventListener('message', onMessage);
      const packet = { id, method: methodName, params: methodParams };
      if (sessionId) packet.sessionId = sessionId;
      ws.send(JSON.stringify(packet));
    });
    const { sessionId } = await call(1, 'Target.attachToTarget', { targetId, flatten: true });
    try {
      return await call(2, method, params, sessionId);
    } finally {
      await call(3, 'Target.detachFromTarget', { sessionId }).catch(() => undefined);
    }
  } finally {
    ws.close();
  }
}

// link-states-stay-readable D4: one session held on a target for many
// calls. Emulation.setEmulatedMedia does not survive cdpBrowserSession's
// attach-send-detach, so a measure that depends on it holds this session
// for its whole run and closes it at the end.
async function holdTargetSession(port, targetId) {
  const res = await fetch('http://127.0.0.1:' + port + '/json/version');
  if (!res.ok) throw new Error('CDP /json/version failed: HTTP ' + res.status);
  const { webSocketDebuggerUrl } = await res.json();
  const ws = new WebSocket(webSocketDebuggerUrl);
  await once(ws, 'open');
  const pending = new Map();
  let nextId = 0;
  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    const call = pending.get(msg.id);
    if (call === undefined) return;
    pending.delete(msg.id);
    clearTimeout(call.timer);
    if (msg.error) call.reject(new Error('CDP ' + call.method + ': ' + msg.error.message));
    else call.resolve(msg.result);
  });
  const call = (method, params, sessionId) => new Promise((resolve, reject) => {
    nextId += 1;
    const id = nextId;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('CDP ' + method + ' timed out'));
    }, OP_TIMEOUT_MS);
    pending.set(id, { method, resolve, reject, timer });
    ws.send(JSON.stringify(sessionId === undefined ? { id, method, params } : { id, method, params, sessionId }));
  });
  let sessionId;
  try {
    ({ sessionId } = await call('Target.attachToTarget', { targetId, flatten: true }));
  } catch (e) {
    ws.close();
    throw e;
  }
  return {
    send: (method, params = {}) => call(method, params, sessionId),
    close: async () => {
      try {
        await call('Target.detachFromTarget', { sessionId });
      } finally {
        ws.close();
      }
    },
  };
}

/** Treat the hidden tab as a focused window: headless targets are never OS-focused, so without this synthesized input never moves document.activeElement (Playwright sets the same flag on attach). Set once per target; persists after detach. */
async function enableFocusEmulation(port, targetId) {
  await cdpBrowserSession(port, targetId, 'Emulation.setFocusEmulationEnabled', { enabled: true });
}

/**
 * One isolated CDP browser context per case on a shared launchIsolatedBrowser:
 * cookies, storage and service workers are invisible across cases even on the
 * same origin (the mechanism Playwright newContext uses). Returns a handle
 * with the IsolatedBrowser fields plus browserContextId; every tab op accepts
 * either handle.
 */
export async function openCaseBrowser(browser) {
  const { browserContextId } = await cdpBrowser(browser.port, 'Target.createBrowserContext');
  return { ...browser, browserContextId };
}

/** Dispose a case context; an already-disposed context is tolerated. */
export async function closeCaseBrowser(caseBrowser) {
  try {
    await cdpBrowser(caseBrowser.port, 'Target.disposeBrowserContext', { browserContextId: caseBrowser.browserContextId });
  } catch (e) {
    // CDP phrases a missing context several ways ("Failed to find browser
    // context with id ..."), so any find/context phrasing counts as gone.
    if (!(e instanceof Error && /not found|context with id|find browser context/i.test(e.message))) throw e;
  }
}

// ---------------------------------------------------------------------------
// Page ops
// ---------------------------------------------------------------------------

/** Bring a backgrounded tab to the front so Page.captureScreenshot produces frames and page-visible work (IntersectionObserver delivery) runs. Headless Chrome re-hides the tab between ops, so callers re-activate close to the observation. */
export async function activateTab(port, targetPrefix) {
  try {
    const res = await fetch('http://127.0.0.1:' + port + '/json/list');
    const pages = await res.json();
    const page = pages.find((p) => p.type === 'page' && p.id.toUpperCase().startsWith(targetPrefix.toUpperCase()));
    if (!page) return;
    let r = await fetch('http://127.0.0.1:' + port + '/json/activate/' + page.id, { method: 'PUT' });
    if (!r.ok) r = await fetch('http://127.0.0.1:' + port + '/json/activate/' + page.id);
  } catch {}
}

/** Open a blank tab and bring it to the front. Returns the target id. */
export async function openBlankTab(browser) {
  // blepsis cannot address a non-default browser context, so case tabs are
  // created over raw CDP and blepsis attaches by the returned target id.
  if (browser.browserContextId) {
    const { targetId } = await cdpBrowser(browser.port, 'Target.createTarget', { url: 'about:blank', browserContextId: browser.browserContextId, background: false });
    await activateTab(browser.port, targetId);
    await enableFocusEmulation(browser.port, targetId);
    return targetId;
  }
  const opened = await bcOk(browser.runtimeDir, ['open_tab', 'about:blank']);
  const target = opened.match(/Opened new tab: (\S+)/)[1];
  if (!/^[0-9A-F]{32}$/i.test(target)) {
    throw new Error('blepsis open_tab returned a short target id "' + target + '"; page-measure requires blepsis >= 8f3ec8e (full target ids). ' + BLEPSIS_INSTALL);
  }
  await activateTab(browser.port, target);
  await enableFocusEmulation(browser.port, target);
  return target;
}

/** Navigate an open tab. Split from openPage so callers can set viewport first. */
export async function navigateTab(browser, target, url) {
  await bcOk(browser.runtimeDir, ['navigate', target, url]);
}

/** Open a tab on url and bring it to the front. Returns the target id. */
export async function openPage(browser, url) {
  const target = await openBlankTab(browser);
  await navigateTab(browser, target, url);
  return target;
}

export async function closePage(browser, target) {
  await bc(browser.runtimeDir, ['stop', target]);
  try {
    await closePageTarget(browser.port, target);
  } catch (e) {
    // A target already gone needs no close ("No target with given id"
    // included: a disposed case context takes its tabs with it); other
    // failures propagate or the caller's tab stays open unaccounted.
    if (!(e instanceof Error && /not found|no target with given id/i.test(e.message))) throw e;
  }
}

export async function setViewport(browser, target, width, height = 800) {
  await bcOk(browser.runtimeDir, ['set_viewport', target, String(width), String(height)]);
}

// viewport-first capture: the page loads at its capture viewport, so no
// post-navigation resize can reflow content under a settled layout.
async function openViewport(browser, target, width, height, url) {
  await setViewport(browser, target, width, height);
  await navigateTab(browser, target, url);
}

// CSS pseudo-elements have no getBoundingClientRect. Match their layout boxes
// to the host's document.querySelectorAll('*') index, excluding shadow trees.
export async function readPseudoElementRects(browser, target) {
  const { documents, strings } = await cdpBrowserSession(browser.port, target, 'DOMSnapshot.captureSnapshot', { computedStyles: [] });
  const { nodes, layout } = documents[0];
  const pseudo = new Map(nodes.pseudoType.index.map((node, i) => [node, strings[nodes.pseudoType.value[i]]]));
  const shadow = new Set(nodes.shadowRootType.index);
  const elements = new Map();
  nodes.nodeType.forEach((type, node) => {
    if (type === 1 && !pseudo.has(node) && !shadow.has(node)) elements.set(node, elements.size);
  });
  const boxes = new Map();
  layout.nodeIndex.forEach((node, i) => {
    const kind = pseudo.get(node);
    if (kind !== 'before' && kind !== 'after') return;
    const host = elements.get(nodes.parentIndex[node]);
    if (host === undefined) return;
    // The generated box precedes its text runs, which share the same node.
    const key = host + '::' + kind;
    if (boxes.has(key)) return;
    const [left, top, width, height] = layout.bounds[i];
    boxes.set(key, { left, top, width, height, right: left + width, bottom: top + height });
  });
  return boxes;
}

export async function evalOnPage(browser, target, expr) {
  const out = await bcOk(browser.runtimeDir, ['eval', target, expr]);
  return JSON.parse(out);
}

// Layout reads settle existing animations without waiting for reveal frames.
function settlePage(browser, target) {
  return evalOnPage(browser, target, EXPR_SETTLE);
}

async function measureFocusOrder(browser, target) {
  const order = [];
  await evalVoid(browser, target, EXPR_FOCUS_SETUP);
  try {
    for (let i = 0; i < 20; i += 1) {
      await bcOk(browser.runtimeDir, ['press_key', target, 'Tab']);
      const { desc, verdict } = await evalOnPage(browser, target, EXPR_FOCUS_CHECK);
      if (desc === null || verdict === 'return') break;
      if (verdict === 'new') order.push(desc);
    }
  } finally {
    await evalVoid(browser, target, EXPR_FOCUS_CLEANUP);
  }
  return order;
}

/**
 * One navigation at one viewport width: the same probe/eval sequence
 * review-variants ran once per variant. failed_requests is the page-observed
 * union (perf entries >=400 plus probe-captured failed subresources); callers
 * merge server-side request logs for the reported set.
 * evidence.afterScreenshot runs right after the PNG while the page is still
 * at scroll 0 (before the focus-order Tab-walk can move it);
 * evidence.beforeScriptOff runs after all scroll-independent evals and
 * before the JavaScript-disabled reload. Each probe returns an object merged
 * into the measured fields; supplying either hook also records timings
 * (core_ms for the pre-existing block, evidence_ms for the probes).
 * review-capture-by-unit: evidence.holdAnimationsMs > 0 pauses looping
 * document-timeline animations at that time before each screenshot;
 * evidence.tiles(i) returns the path for the screenshot at scrollY i*800
 * (called after the scroll-0 evidence probes; loop stops at the document end,
 * on null, on no scroll progress, or after 50 tiles). Recorded as
 * scrolled_tiles [{png, scroll_y}].
 */
async function measureOnce(browser, url, width, pngPath, evidence) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, 800, url);
    const coreStart = Date.now();
    let evidenceMs = 0;
    const probe = async (hook) => {
      const start = Date.now();
      const fields = await hook(browser, target);
      evidenceMs += Date.now() - start;
      return fields;
    };
    const evidenceFields = {};
    const holdMs = evidence && typeof evidence.holdAnimationsMs === 'number' && evidence.holdAnimationsMs > 0
      ? evidence.holdAnimationsMs : 0;
    const hold = () => evalOnPage(browser, target, EXPR_HOLD_ANIMS(holdMs));
    // motion_observed records natural motion, so it is read before the
    // first settle; every screenshot and layout read after it sees the page
    // at rest.
    const motionObserved = await evalOnPage(browser, target, EXPR_MOTION);
    await evalOnPage(browser, target, EXPR_SETTLE_CAPTURE);
    if (pngPath && holdMs > 0) await hold();
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    if (evidence && evidence.afterScreenshot) {
      Object.assign(evidenceFields, await probe(evidence.afterScreenshot));
    }
    // Scrolled tiles: one more shot per viewport scroll, held and settled,
    // until the document end. Tile files go where the caller said.
    const scrolledTiles = [];
    if (evidence && typeof evidence.tiles === 'function') {
      let lastScroll = 0;
      for (let i = 1; i <= 50; i += 1) {
        await evalVoid(browser, target, `window.scrollTo({ top: ${i * 800}, behavior: "instant" })`);
        await evalOnPage(browser, target, EXPR_SETTLE_CAPTURE);
        if (holdMs > 0) await hold();
        const scrollY = await evalOnPage(browser, target, 'JSON.stringify(Math.round(window.scrollY))');
        if (!(scrollY > lastScroll)) break;
        const tilePath = evidence.tiles(i);
        if (typeof tilePath !== 'string') break;
        await bcOk(browser.runtimeDir, ['screenshot', target, tilePath]);
        scrolledTiles.push({ png: tilePath, scroll_y: scrollY });
        lastScroll = scrollY;
        const atBottom = await evalOnPage(browser, target, 'JSON.stringify(Math.round(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight)');
        if (atBottom === true) break;
      }
    }
    const overflowX = await evalOnPage(browser, target, EXPR_OVERFLOW);
    const pageData = await evalOnPage(browser, target, EXPR_PAGE_DATA);
    const fonts = await evalOnPage(browser, target, EXPR_FONTS);
    const focusOrder = await measureFocusOrder(browser, target);
    const contrastPairs = await evalOnPage(browser, target, EXPR_CONTRAST);
    const rootAbsRefs = await evalOnPage(browser, target, EXPR_ROOT_ABS);
    const structure = await evalOnPage(browser, target, EXPR_STRUCTURE);
    const charsBefore = await evalOnPage(browser, target, EXPR_TEXT_CHARS);
    const hiddenBefore = await evalOnPage(browser, target, EXPR_HIDDEN);
    const designProfile = await evalOnPage(browser, target, EXPR_DESIGN_PROFILE);

    await bcOk(browser.runtimeDir, ['emulate_media', target, 'reduced-motion']);
    // newly_hidden is a judged visibility read: a reduced-motion rule that
    // starts an animation must reach its end state first.
    await settlePage(browser, target);
    const hiddenReduced = await evalOnPage(browser, target, EXPR_HIDDEN);
    await bcOk(browser.runtimeDir, ['emulate_media', target, 'none']);
    // The flip back can restart an animation the reduced-motion rule
    // swapped; beforeScriptOff reads layout, so it sees the page at rest.
    await settlePage(browser, target);
    const newlyHidden = hiddenReduced.filter((d) => !hiddenBefore.includes(d));

    if (evidence && evidence.beforeScriptOff) {
      Object.assign(evidenceFields, await probe(evidence.beforeScriptOff));
    }
    const coreMs = Date.now() - coreStart - evidenceMs;

    await bcOk(browser.runtimeDir, ['set_script_enabled', target, 'false']);
    await bcOk(browser.runtimeDir, ['reload', target]);
    const charsJsOff = await evalOnPage(browser, target, EXPR_TEXT_CHARS);
    await bcOk(browser.runtimeDir, ['set_script_enabled', target, 'true']);

    return {
      overflow_x_px: overflowX,
      console_errors: pageData.console_errors,
      request_hosts: pageData.hosts.sort(),
      failed_requests: [...new Set([...pageData.failed, ...pageData.probe_failed])],
      fonts_rendered: fonts,
      focus_order: focusOrder,
      contrast_pairs: contrastPairs,
      reduced_motion_visibility: { hidden_count: hiddenReduced.length, newly_hidden: newlyHidden },
      js_off_visibility: { text_chars: charsJsOff, text_chars_delta: charsBefore - charsJsOff },
      motion_observed: motionObserved,
      root_absolute_refs: rootAbsRefs,
      structure_signature: structure,
      design_profile: designProfile,
      ...evidenceFields,
      ...(evidence && typeof evidence.tiles === 'function' ? { scrolled_tiles: scrolledTiles } : {}),
      ...(evidence ? { timings: { core_ms: coreMs, evidence_ms: evidenceMs } } : {}),
    };
  } finally {
    await closePage(browser, target);
  }
}

/** Measure a served page at width; returns the measured fields only. */
export function measurePage(browser, url, width, evidence) {
  return measureOnce(browser, url, width, null, evidence);
}

/** Measure a served page at width and write its PNG to pngPath. */
export function capturePage(browser, url, width, pngPath, evidence) {
  return measureOnce(browser, url, width, pngPath, evidence);
}

// review-capture-by-unit: the light structural pass the selection engine
// reads per route. One tab at the given width: settle, hold looping
// animations at holdAnimationsMs (0 = no hold), then the three structural
// evals. No screenshot, focus walk, reduced-motion pass or JS-off reload.
export async function measurePageLight(browser, url, width, holdAnimationsMs = 0) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, 800, url);
    await settlePage(browser, target);
    if (holdAnimationsMs > 0) {
      await evalOnPage(browser, target, EXPR_HOLD_ANIMS(holdAnimationsMs));
    }
    const structure = await evalOnPage(browser, target, EXPR_STRUCTURE);
    const overflowX = await evalOnPage(browser, target, EXPR_OVERFLOW);
    const firstScreen = await evalOnPage(browser, target, EXPR_FIRST_SCREEN);
    return {
      structure_signature: structure,
      overflow_x_px: overflowX,
      first_screen: firstScreen,
    };
  } finally {
    await closePage(browser, target);
  }
}

// ---------------------------------------------------------------------------
// Nav-chrome capture ops (site-nav plan D8). Each is one more
// open-measure-close tab sequence like measureOnce, returning only its
// measured_json field; pngPath === null skips the screenshot.
// ---------------------------------------------------------------------------

/** Evaluate for side effect only; evalOnPage needs JSON stdout. */
function evalVoid(browser, target, expr) {
  return evalOnPage(browser, target, 'JSON.stringify((' + expr + ') ?? null)');
}

/**
 * Open the details menu at the given viewport and prove the last nav link is
 * reachable by a Tab-walk from the focused summary, then prove the toggle
 * closes the open menu: a real input tap at the summary centre (click_xy
 * also proves the summary is the topmost paint there) with focus landing on
 * it. One more tab runs the same tap open and tap close with JavaScript
 * disabled (phone-chrome-fit D6). Returns menu_open fields.
 */
export async function captureMenuOpen(browser, url, width, height, pngPath) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, height, url);
    // Unidentified or inert chrome is a measured failure, never a thrown
    // error (package-chrome-measure D6): no summary, a menu that stays
    // closed after the toggle click, or one rendering no controls returns
    // the all-false shape with the measured open/controls fields.
    const failure = (state) => ({
      open: state.open,
      controls: state.controls,
      last_link_visible: false,
      closes: { tap: { closed: false, focus_on_toggle: false } },
      js_off: { opens: false, closes: false },
    });
    const summaryPoint = await evalOnPage(browser, target, EXPR_SUMMARY_CENTER);
    if (summaryPoint !== null) await bcOk(browser.runtimeDir, ['click', target, 'details.site-menu > summary']);
    await settlePage(browser, target);
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    const menuOpen = await evalOnPage(browser, target, EXPR_MENU_STATE);
    if (summaryPoint === null) return failure({ open: false, controls: menuOpen.controls });
    if (menuOpen.open !== true || menuOpen.controls === 0) return failure(menuOpen);
    await evalVoid(browser, target, "document.querySelector('details.site-menu > summary').focus()");
    let reached = false;
    for (let i = 0; i < 40 && !reached; i += 1) {
      await bcOk(browser.runtimeDir, ['press_key', target, 'Tab']);
      reached = await evalOnPage(browser, target, EXPR_LAST_LINK_FOCUSED);
    }
    const lastLinkVisible = reached && (await evalOnPage(browser, target, EXPR_LAST_LINK_VISIBLE));
    const tapPoint = await evalOnPage(browser, target, EXPR_SUMMARY_CENTER);
    await bcOk(browser.runtimeDir, ['click_xy', target, String(tapPoint.x), String(tapPoint.y)]);
    const afterTap = await evalOnPage(browser, target, EXPR_MENU_CLOSED_FOCUS);
    const closes = { tap: { closed: menuOpen.open === true && !afterTap.open, focus_on_toggle: afterTap.focus_on_toggle } };

    let js_off = { opens: false, closes: false };
    const offTab = await openPage(browser, url);
    try {
      await setViewport(browser, offTab, width, height);
      await bcOk(browser.runtimeDir, ['set_script_enabled', offTab, 'false']);
      await bcOk(browser.runtimeDir, ['reload', offTab]);
      const point = await evalOnPage(browser, offTab, EXPR_SUMMARY_CENTER);
      if (point) {
        await bcOk(browser.runtimeDir, ['click_xy', offTab, String(point.x), String(point.y)]);
        const opened = await evalOnPage(browser, offTab, EXPR_MENU_STATE);
        const pointOpen = await evalOnPage(browser, offTab, EXPR_SUMMARY_CENTER);
        await bcOk(browser.runtimeDir, ['click_xy', offTab, String(pointOpen.x), String(pointOpen.y)]);
        const closed = await evalOnPage(browser, offTab, EXPR_MENU_STATE);
        js_off = { opens: opened.open === true, closes: closed.open === false };
      }
    } finally {
      await closePage(browser, offTab);
    }
    return { open: menuOpen.open, controls: menuOpen.controls, last_link_visible: lastLinkVisible, closes, js_off };
  } finally {
    await closePage(browser, target);
  }
}

// grouped-site-nav D5: the nav-groups measure. The zero shape returns
// when no details.site-nav-group renders; otherwise every group is opened
// and each panel (the ul inside the details) is measured against the
// viewport on all four edges and its a[href] links probed for hidden
// (checkVisibilityCSS or a zero-size rect) entries.
const EXPR_NAV_GROUP_COUNT = `JSON.stringify(document.querySelectorAll('details.site-nav-group').length)`;
const EXPR_NAV_GROUP_STATE = (i) => `(async () => {
  for (const other of document.querySelectorAll('details.site-nav-group[open]')) other.open = false;
  const group = document.querySelectorAll('details.site-nav-group')[${i}];
  group.open = true;
  // The open starts the panel's animation; the settle between the open and
  // the measure brings it to rest (capture-settle).
  ${JS_SETTLE_BODY}
  let overflow = 0;
  let hidden = 0;
  const panel = group.querySelector('ul');
  if (panel !== null) {
    const r = panel.getBoundingClientRect();
    overflow = Math.max(overflow, 0 - r.top, r.bottom - window.innerHeight, 0 - r.left, r.right - window.innerWidth);
    for (const a of panel.querySelectorAll('a[href]')) {
      const ar = a.getBoundingClientRect();
      if (!a.checkVisibility({ checkVisibilityCSS: true }) || ar.width === 0 || ar.height === 0) hidden += 1;
    }
  }
  // One-pixel allowance, same as the phone-header clipping rule: a panel
  // edge crossing the viewport by a subpixel or border sliver is not
  // "extending past the viewport".
  return JSON.stringify({ overflow_px: Math.round(Math.max(0, overflow - 1)), hidden_links: hidden });
})()`;

/**
 * Open every details.site-nav-group at the given viewport and report panel
 * overflow and hidden links. Returns nav_groups fields.
 */
export async function captureNavGroupsOpen(browser, url, width, height, pngPath) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, height, url);
    const count = await evalOnPage(browser, target, EXPR_NAV_GROUP_COUNT);
    let overflow = 0;
    let hidden = 0;
    for (let i = 0; i < count; i += 1) {
      const measured = await evalOnPage(browser, target, EXPR_NAV_GROUP_STATE(i));
      overflow = Math.max(overflow, measured.overflow_px);
      hidden += measured.hidden_links;
    }
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    return { groups: count, overflow_px: overflow, hidden_links: hidden };
  } finally {
    await closePage(browser, target);
  }
}

/**
 * Scroll 1.5 viewports down at width and check the pinned surface still
 * shows. Returns scrolled fields.
 */
export async function captureScrolled(browser, url, width, height, pngPath) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, height, url);
    // instant-capture-scroll: an in-page instant scrollBy ignores CSS
    // scroll-behavior where the blepsis scroll op honoured it, so the state
    // read below sees the destination on smooth pages too.
    await evalVoid(browser, target, 'window.scrollBy({ top: Math.round(window.innerHeight * 1.5), behavior: "instant" })');
    await evalOnPage(browser, target, EXPR_SETTLE_CAPTURE);
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    return await evalOnPage(browser, target, EXPR_SCROLLED_STATE);
  } finally {
    await closePage(browser, target);
  }
}

/**
 * Navigate a fresh tab to url plus the anchorId fragment (a real anchor
 * arrival, not scrollIntoView). Returns anchor fields.
 */
export async function captureAnchor(browser, url, anchorId, width, height, pngPath) {
  // Viewport BEFORE fragment navigation: the anchor scroll (and its
  // scroll-margin) must resolve at final layout. Navigating first and
  // resizing after reflows content under a settled scroll position and
  // misplaces the target under the sticky header (live-replay #18). The
  // visibility pick runs at this same viewport; the fragment-only second
  // navigation is a same-document anchor arrival with no load wait
  // (anchor-visible-target).
  const target = await openBlankTab(browser);
  try {
    await setViewport(browser, target, width, height);
    await navigateTab(browser, target, url);
    // instant-capture-scroll: kill CSS smooth scrolling in the capture tab
    // (the tab opened on about:blank, so the override waits for the first
    // navigation) so the fragment navigation lands synchronously instead of
    // being read mid-animation on html{scroll-behavior:smooth} pages.
    await evalVoid(browser, target, '(() => { document.documentElement.style.setProperty("scroll-behavior", "auto", "important"); document.body?.style.setProperty("scroll-behavior", "auto", "important"); })()');
    const visibleId = await evalOnPage(browser, target, EXPR_FIRST_VISIBLE_H2_ID);
    await navigateTab(browser, target, url + '#' + (visibleId ?? anchorId));
    await evalOnPage(browser, target, EXPR_SETTLE_CAPTURE);
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    return await evalOnPage(browser, target, EXPR_ANCHOR_STATE);
  } finally {
    await closePage(browser, target);
  }
}

/** Measure the desktop nav row at width. Returns header_fit fields. */
export async function measureHeaderFit(browser, url, width, height, pngPath) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, height, url);
    await settlePage(browser, target);
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    return await evalOnPage(browser, target, EXPR_HEADER_FIT);
  } finally {
    await closePage(browser, target);
  }
}

/**
 * Measure the phone header at width on the visible chrome: clipped brand
 * text with its clipping ancestors, page overflow and toggle visibility
 * (phone-chrome-fit D4). Returns header_fit fields for widths under 70rem.
 */
export async function measurePhoneHeader(browser, url, width, height, pngPath) {
  const target = await openBlankTab(browser);
  try {
    await openViewport(browser, target, width, height, url);
    await settlePage(browser, target);
    if (pngPath) await bcOk(browser.runtimeDir, ['screenshot', target, pngPath]);
    return await evalOnPage(browser, target, EXPR_PHONE_HEADER);
  } finally {
    await closePage(browser, target);
  }
}

// link-states-stay-readable D9: a kept copy of blepsis TEXT_STYLE_EXPRESSION
// (scripts/render.mjs). page-measure-text-style.test.ts proves both readers
// return the same records; change them together.
const JS_TEXT_STYLE_HELPERS = `const selectorFor = (element) => {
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
  };`;

/** JS expression evaluating to JSON.stringify(TextStyleEvidence[]) for every visible element in rootExpr's subtree (root included) that owns a non-blank direct text node. */
export function textStyleEvidenceExpression(rootExpr) {
  return `(() => {
  ${JS_TEXT_STYLE_HELPERS}
  const walker = document.createTreeWalker(${rootExpr}, NodeFilter.SHOW_TEXT);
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
  return JSON.stringify(elements);
})()`;
}

// State-contrast walk state lives page-side under one Symbol.for key: the
// state's scope element, its hover targets and the focus walk's seen set.
const STATE_CONTRAST_KEY = "Symbol.for('tamdoma.pageMeasure.stateContrast')";

// D6: closed (every details closed) is index -1; index i opens the i-th
// details.site-menu or details.site-nav-group in document order with its
// ancestor details. Targets are the visible a[href], button and summary in
// scope: the whole page when closed, the opened details otherwise. Targets
// inside a closed details fail checkVisibility and wait for their open state.
const EXPR_STATE_CONTRAST_MENUS = `JSON.stringify(document.querySelectorAll('details.site-menu, details.site-nav-group').length)`;
const EXPR_STATE_CONTRAST_OPEN = (index) => `(async () => {
  ${JS_TEXT_STYLE_HELPERS}
  for (const d of document.querySelectorAll('details')) d.open = false;
  const menu = ${index} < 0 ? null : document.querySelectorAll('details.site-menu, details.site-nav-group')[${index}];
  for (let d = menu; d !== null; d = d.parentElement === null ? null : d.parentElement.closest('details')) d.open = true;
  ${JS_SETTLE_BODY}
  const scope = menu === null ? document.documentElement : menu;
  const targets = [...scope.querySelectorAll('a[href], button, summary')].filter((e) => e.checkVisibility({ checkVisibilityCSS: true }) && visible(e, getComputedStyle(e)));
  window[${STATE_CONTRAST_KEY}] = { scope, targets, seen: new WeakSet() };
  return JSON.stringify({ menu: menu === null ? 'closed' : selectorFor(menu), targets: targets.length });
})()`;

// D7: instant scroll to the target's centre, then hit-test the centre of
// each line box in order and aim at the first that hits the target, so a
// link wrapped over several lines is aimed at one of its own fragments.
// When none hits, the first line box's hit names the topmost element.
const EXPR_STATE_CONTRAST_AIM = (i) => `JSON.stringify((() => {
  ${JS_TEXT_STYLE_HELPERS}
  const target = window[${STATE_CONTRAST_KEY}].targets[${i}];
  target.scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' });
  const aims = [...target.getClientRects()].filter((r) => r.width > 0 && r.height > 0).map((r) => {
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const hit = document.elementFromPoint(x, y);
    return { x, y, hit, hits: hit !== null && target.contains(hit) };
  });
  const aim = aims.find((a) => a.hits) ?? aims[0];
  return { selector: selectorFor(target), x: aim.x, y: aim.y, hits: aim.hits, topmost: aim.hit === null ? 'none' : selectorFor(aim.hit) };
})())`;

const EXPR_STATE_CONTRAST_READ_HOVER = (i) => `(async () => {
  ${JS_SETTLE_BODY}
  return ${textStyleEvidenceExpression(`window[${STATE_CONTRAST_KEY}].targets[${i}]`)};
})()`;

// D8: blur, then move the sequential focus starting point to the document
// start (a focus and blur on a briefly focusable body), so the Tab walk
// begins at the first focusable element.
const EXPR_STATE_CONTRAST_FOCUS_RESET = `JSON.stringify((() => {
  if (document.activeElement !== null && document.activeElement !== document.body) document.activeElement.blur();
  const body = document.body;
  const tabindex = body.getAttribute('tabindex');
  body.setAttribute('tabindex', '-1');
  body.focus();
  body.blur();
  if (tabindex === null) body.removeAttribute('tabindex');
  else body.setAttribute('tabindex', tabindex);
  return null;
})())`;

// One Tab press's verdict: stop on body, no focus or a repeat; otherwise
// the newly focused element's records when it is in scope, null when not.
const EXPR_STATE_CONTRAST_READ_FOCUS = `(async () => {
  const st = window[${STATE_CONTRAST_KEY}];
  const e = document.activeElement;
  if (e === null || e === document.body || e === document.documentElement || st.seen.has(e)) return JSON.stringify({ stop: true, records: null });
  st.seen.add(e);
  if (!st.scope.contains(e)) return JSON.stringify({ stop: false, records: null });
  ${JS_SETTLE_BODY}
  return JSON.stringify({ stop: false, records: JSON.parse(${textStyleEvidenceExpression('document.activeElement')}) });
})()`;

async function sessionEval(session, expression) {
  const { result, exceptionDetails } = await session.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (exceptionDetails) {
    throw new Error('page eval failed: ' + (exceptionDetails.exception ? exceptionDetails.exception.description : exceptionDetails.text));
  }
  return JSON.parse(result.value);
}

async function pressTab(session) {
  const key = { key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 };
  await session.send('Input.dispatchKeyEvent', { ...key, type: 'keyDown' });
  await session.send('Input.dispatchKeyEvent', { ...key, type: 'keyUp' });
}

/**
 * link-states-stay-readable D4-D8: hover every in-scope link, button and
 * summary with a real pointer and Tab-focus every focusable element, per
 * width and menu state, in one emulated color scheme held for the whole
 * call. Returns the reader's records per hovered or focused target, and the
 * hover targets that do not hit-test. Throws when the page does not match
 * the emulated scheme.
 */
export async function measureStateContrast(caseBrowser, url, { widths, height = 800, scheme }) {
  const measured = [];
  const unmeasured = [];
  const target = await openBlankTab(caseBrowser);
  try {
    const session = await holdTargetSession(caseBrowser.port, target);
    try {
      await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: scheme }] });
      for (const width of widths) {
        await openViewport(caseBrowser, target, width, height, url);
        await sessionEval(session, EXPR_SETTLE);
        const matches = await sessionEval(session, `JSON.stringify(matchMedia('(prefers-color-scheme: ${scheme})').matches)`);
        if (matches !== true) throw new Error('page does not match prefers-color-scheme: ' + scheme + ' at width ' + width);
        const menus = await sessionEval(session, EXPR_STATE_CONTRAST_MENUS);
        for (let index = -1; index < menus; index += 1) {
          const { menu, targets } = await sessionEval(session, EXPR_STATE_CONTRAST_OPEN(index));
          for (let i = 0; i < targets; i += 1) {
            const aim = await sessionEval(session, EXPR_STATE_CONTRAST_AIM(i));
            if (!aim.hits) {
              unmeasured.push({ width, scheme, state: 'hover', selector: aim.selector, reason: 'hover target does not hit-test (topmost ' + aim.topmost + ')' });
              continue;
            }
            await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: aim.x, y: aim.y });
            measured.push({ width, scheme, state: 'hover', menu, records: await sessionEval(session, EXPR_STATE_CONTRAST_READ_HOVER(i)) });
          }
          await session.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: -1, y: -1 });
          await sessionEval(session, EXPR_STATE_CONTRAST_FOCUS_RESET);
          for (let press = 0; press < 200; press += 1) {
            await pressTab(session);
            const { stop, records } = await sessionEval(session, EXPR_STATE_CONTRAST_READ_FOCUS);
            if (stop) break;
            if (records !== null) measured.push({ width, scheme, state: 'focus', menu, records });
          }
        }
      }
    } finally {
      await session.close();
    }
  } finally {
    await closePage(caseBrowser, target);
  }
  return { measured, unmeasured };
}

/** Inject the console/error probe into served HTML. */
export function probeTransform(html) {
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => m + PROBE_SNIPPET);
  if (/<html[^>]*>/i.test(html)) return html.replace(/<html[^>]*>/i, (m) => m + PROBE_SNIPPET);
  return PROBE_SNIPPET + html;
}
