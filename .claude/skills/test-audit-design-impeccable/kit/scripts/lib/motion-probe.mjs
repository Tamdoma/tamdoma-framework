/**
 * motion-probe.mjs — deterministic rendered-motion probe (motion-coverage
 * plan D4-D6). The reviewing agent authors a motion-probe-map-v1 JSON per
 * artifact; this runner drives blepsis ops only (open_tab/navigate/click/
 * eval/press_key/emulate_media/set_script_enabled/reload/stop via
 * page-measure.mjs) for the states the map declares and produces a
 * motion-probe-v1 record. No verdicts; statuses are measured facts.
 *
 * Map items:
 *   {id, source, target, state:'initial'|'scrolled'|'controlled',
 *    controls:[{selector, kind:'toggle'|'modal', close?:selector}]}
 * or {id, source, unmapped:true, next_action} — unmapped records
 * status 'unknown' + next_action verbatim and never counts as pass evidence.
 *
 * Visibility: checkVisibility({checkVisibilityCSS:true}) AND computed
 * opacity !== '0' AND no hidden display/visibility ancestor AND a positive
 * bounding rect intersecting the viewport (zero-geometry covers zero-scale
 * transforms). Modal controls additionally record focus-in-on-open and
 * focus-return after the close selector (or Escape fallback). The probe
 * re-activates the tab and verifies document.visibilityState after every
 * click and before each load snapshot; a document still hidden records
 * 'unknown' + status_reason 'document_hidden' (loads get a sibling
 * <state>_reason), never 'not_visible' — a harness coverage gap.
 *
 * Library: runMotionProbe(browser, url, map) -> record object.
 * CLI:     motion-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>
 *          serves <dir> raw via serveStatic, launches one isolated browser,
 *          writes the record, exit 0. Exit 2 usage / invalid input; exit 1 on
 *          probe failure; non-zero exit on BROWSER_UNAVAILABLE.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveStatic } from '../../../../_shared/libraries/static-http.mjs';
import {
  activateTab, bcOk, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  navigateTab, openBlankTab, setViewport,
} from '../../../../_shared/libraries/page-measure.mjs';

const MAP_SCHEMA = 'motion-probe-map-v1';
const RECORD_SCHEMA = 'motion-probe-v1';
const PROBE_WIDTH = 360;
const STATES = new Set(['initial', 'scrolled', 'controlled']);
const KINDS = new Set(['toggle', 'modal']);
// Scrolled states wait for post-scroll visibility with a bounded poll: a
// fixed settle races IntersectionObserver callbacks that land a frame after
// the scroll, reading pre-class state under load (motion-probe reveal
// mismatch). The poll ends early once the target reads visible.
const SCROLL_SETTLE_MS = 3000;
// Bounded waits: every replaced sleep polls the state the next read
// consumes (100 ms interval, one total deadline, last observed state kept
// on expiry). Exported for playback-probe.mjs (wave 2).
export const WAIT_DEADLINE_MS = 5000;
// Yield via a MessageChannel task, not setTimeout: a hidden tab throttles
// timers to once per second (Chrome can pause them entirely), so a
// timer-driven poll can sit inside one Runtime.evaluate past the CDP
// timeout. Task-queue messages are not timer-throttled.
export const POLL_HELPER = 'function __ppPoll(d, f) {'
  + ' const t0 = Date.now();'
  + ' const mc = new MessageChannel();'
  + ' const yieldTask = () => new Promise((r) => {'
  + '   mc.port1.onmessage = () => r();'
  + '   mc.port2.postMessage(0);'
  + ' });'
  + ' return (async () => {'
  + '   let s = f();'
  + '   while (!s.hit && Date.now() - t0 < d) {'
  + '     await yieldTask();'
  + '     s = f();'
  + '   }'
  + '   mc.port1.close();'
  + '   mc.port2.close();'
  + '   return { hit: s.hit === true, wait_ms: Date.now() - t0, state: s };'
  + ' })();'
  + '}';

// ---------------------------------------------------------------------------
// In-page eval source. Each expression returns a JSON string.
// ---------------------------------------------------------------------------

const DESCRIBE_FN = 'function __mpDescribe(el) {'
  + ' if (!el) return null;'
  + ' return el.tagName.toLowerCase()'
  + ' + (el.id ? "#" + el.id : "")'
  + ' + (typeof el.className === "string" && el.className.trim()'
  + '   ? "." + el.className.trim().split(/\\s+/).join(".") : "");'
  + '}';

const HIDDEN_ANCESTOR_FN = 'function __mpHiddenAncestor(el) {'
  + ' for (let n = el.parentElement; n && n !== document.documentElement; n = n.parentElement) {'
  + '   const cs = getComputedStyle(n);'
  + '   if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") {'
  + '     return __mpDescribe(n) + "[" + (cs.display === "none" ? "display:none" : "visibility:" + cs.visibility) + "]";'
  + '   }'
  + ' }'
  + ' return null;'
  + '}';

const ZERO_SCALE_FN = 'function __mpZeroScale(el) {'
  + ' const t = getComputedStyle(el).transform;'
  + ' if (!t || t === "none") return false;'
  + ' try {'
  + '   const m = new DOMMatrixReadOnly(t);'
  + '   return m.m11 === 0 || m.m22 === 0;'
  + ' } catch (e) { return false; }'
  + '}';

const SNAP_FN = 'function __mpSnap(sel) {'
  + ' const el = document.querySelector(sel);'
  + ' if (!el) return { found: false, visible: false };'
  + ' const cs = getComputedStyle(el);'
  + ' const r = el.getBoundingClientRect();'
  + ' const cv = el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true });'
  + ' const rectPositive = r.width > 0 && r.height > 0;'
  + ' const inViewport = rectPositive && r.bottom > 0 && r.right > 0'
  + '   && r.top < window.innerHeight && r.left < window.innerWidth;'
  + ' const opacity = cs.opacity;'
  + ' const transform = cs.transform || "none";'
  + ' const hiddenAncestor = __mpHiddenAncestor(el);'
  + ' const zeroScale = __mpZeroScale(el);'
  + ' return {'
  + '   found: true,'
  + '   check_visibility: cv,'
  + '   opacity: opacity,'
  + '   opacity_ok: opacity !== "0",'
  + '   transform: transform === "none" ? null : transform,'
  + '   zero_scale: zeroScale,'
  + '   hidden_ancestor: hiddenAncestor,'
  + '   rect: { w: r.width, h: r.height, top: r.top, left: r.left },'
  + '   in_viewport: inViewport,'
  + '   scroll_y: window.scrollY,'
  + '   visible: cv && opacity !== "0" && !zeroScale && hiddenAncestor === null && inViewport,'
  + ' };'
  + '}';

// Finite-activity check for the after-click poll: a running or pending
// animation with finite iterations on the target or one of its ancestors
// means a measured fade/transition is still in flight, so stable geometry
// must not end the poll early. Infinite animations (spinners) never hold
// the poll to the deadline.
const ANIMATING_FN = 'function __mpAnimating(sel) {'
  + ' let el = document.querySelector(sel);'
  + ' for (let n = el; n; n = n.parentElement) {'
  + '   for (const a of n.getAnimations()) {'
  + '     const t = a.effect ? a.effect.getTiming() : null;'
  + '     if (t !== null && t.iterations !== Infinity'
  + '       && (a.playState === "running" || a.playState === "pending")) return true;'
  + '   }'
  + ' }'
  + ' return false;'
  + '}';

// Effect snapshot: only fields that prove a control did something. Focus and
// rect are excluded from the equality check (clicking always moves focus).
const EFFECT_FN = 'function __mpEffect(sel, ctrlSel) {'
  + ' const el = document.querySelector(sel);'
  + ' const ctrl = ctrlSel ? document.querySelector(ctrlSel) : null;'
  + ' return {'
  + '   found: !!el,'
  + '   visible: el ? __mpSnap(sel).visible : false,'
  + '   class: el ? String(el.className) : null,'
  + '   hidden_attr: el ? el.hasAttribute("hidden") : null,'
  + '   aria_expanded: ctrl ? ctrl.getAttribute("aria-expanded") : null,'
  + '   focus: __mpDescribe(document.activeElement),'
  + ' };'
  + '}';

/** Visible-state snapshot expression for one selector (JSON string result). */
export function itemVisibilityExpr(selector) {
  return 'JSON.stringify((() => {'
    + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN
    + ' return __mpSnap(' + JSON.stringify(selector) + '); })())';
}

// Combined evals: bounded-poll until the target exists, scroll it into view
// (eval-borne per the D5 note: blepsis scroll <sel> is not relied on for
// into-view), bounded-poll the visible state, snapshot. Returns
// {snap, wait_ms}. clickSnapExpr additionally returns {effect}; its first
// poll exits early once the post-click effect differs from the passed-in
// pre-click effect, its post-scroll poll exits once the target reads
// visible or its rect is stable across two consecutive polls.
export function reachSnapExpr(selector, withScroll) {
  return '(async () => {'
    + POLL_HELPER
    + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN
    + 'const sel = ' + JSON.stringify(selector) + ';'
    + 'let w = 0;'
    + 'let p = await __ppPoll(' + WAIT_DEADLINE_MS + ','
    + ' () => { const snap = __mpSnap(sel); return { hit: snap.found === true, snap }; });'
    + 'w += p.wait_ms;'
    + 'const el = document.querySelector(sel);'
    + (withScroll ? 'if (el) el.scrollIntoView({block: "center", behavior: "instant"});' : '')
    + 'p = await __ppPoll(' + (withScroll ? SCROLL_SETTLE_MS : WAIT_DEADLINE_MS) + ','
    + ' () => { const snap = __mpSnap(sel); return { hit: snap.visible === true, snap }; });'
    + 'w += p.wait_ms;'
    + 'return JSON.stringify({ snap: p.state.snap, wait_ms: w });'
    + '})()';
}

export function clickSnapExpr(selector, controlSelector, beforeEffectJson) {
  return '(async () => {'
    + POLL_HELPER
    + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN + EFFECT_FN
    + ANIMATING_FN
    + 'const sel = ' + JSON.stringify(selector) + ';'
    + 'const ctrlSel = ' + JSON.stringify(controlSelector) + ';'
    + 'const beforeEff = ' + JSON.stringify(beforeEffectJson) + ';'
    + 'let w = 0;'
    + 'let p = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => {'
    + ' const snap = __mpSnap(sel);'
    + ' const eff = { ...__mpEffect(sel, ctrlSel) };'
    + ' delete eff.focus;'
    + ' return { hit: snap.found === true || JSON.stringify(eff) !== beforeEff }; });'
    + 'w += p.wait_ms;'
    + 'const el = document.querySelector(sel);'
    + 'if (el) el.scrollIntoView({block: "center", behavior: "instant"});'
    + 'let prevRect = null;'
    + 'p = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => {'
    + ' const snap = __mpSnap(sel);'
    + ' const r = snap.rect || null;'
    + ' const stable = prevRect !== null && r !== null'
    + '   && prevRect.top === r.top && prevRect.left === r.left'
    + '   && prevRect.w === r.w && prevRect.h === r.h;'
    + ' prevRect = r;'
    + ' return { hit: snap.visible === true || (stable && !__mpAnimating(sel)), snap }; });'
    + 'w += p.wait_ms;'
    + 'return JSON.stringify({ snap: p.state.snap, wait_ms: w,'
    + ' effect: __mpEffect(sel, ctrlSel) });'
    + '})()';
}

// Sync variant for loads under set_script_enabled:false: promise-based
// evals time out there (page timers never fire), so scroll+snap runs in one
// synchronous eval — no settle wait is meaningful without page JS anyway.
export function reachSnapExprSync(selector, withScroll) {
  return 'JSON.stringify((() => {'
    + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN
    + 'const el = document.querySelector(' + JSON.stringify(selector) + ');'
    + (withScroll ? 'if (el) el.scrollIntoView({block: "center", behavior: "instant"});' : '')
    + 'return __mpSnap(' + JSON.stringify(selector) + ');'
    + '})())';
}

export function effectExpr(selector, controlSelector) {
  return 'JSON.stringify((() => {'
    + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN + EFFECT_FN
    + ' return __mpEffect(' + JSON.stringify(selector) + ', ' + JSON.stringify(controlSelector) + ');'
    + '})())';
}

function focusInExpr(selector) {
  return 'JSON.stringify((() => {'
    + 'const el = document.querySelector(' + JSON.stringify(selector) + ');'
    + 'return { focus_inside: !!(el && document.activeElement'
    + ' && (el === document.activeElement || el.contains(document.activeElement))) };'
    + '})())';
}

function describeExpr(selector) {
  return 'JSON.stringify((() => {'
    + DESCRIBE_FN
    + 'const el = document.querySelector(' + JSON.stringify(selector) + ');'
    + 'return { trigger: __mpDescribe(el) };'
    + '})())';
}

// ---------------------------------------------------------------------------
// Map validation and artifact binding (fail closed: throws, never coerces)
// ---------------------------------------------------------------------------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;

export function validateProbeMap(map) {
  const errs = [];
  if (!isObj(map)) return ['probe map is not an object'];
  if (map.schema !== MAP_SCHEMA) errs.push('schema must be ' + MAP_SCHEMA);
  if (!isObj(map.artifact) || !isStr(map.artifact.path) || !/^[0-9a-f]{64}$/.test(map.artifact.sha256 ?? '')) {
    errs.push('artifact must be {path, sha256(64-hex)}');
  }
  if (!Array.isArray(map.items) || map.items.length === 0) {
    errs.push('items must be a non-empty array');
    return errs;
  }
  map.items.forEach((item, i) => {
    const tag = 'items[]'.replace(']', i + ']') + (isObj(item) && isStr(item.id) ? ' (' + item.id + ')' : '');
    if (!isObj(item)) { errs.push(tag + ': not an object'); return; }
    if (!isStr(item.id)) errs.push(tag + ': id must be a non-empty string');
    if (!isStr(item.source)) errs.push(tag + ': source must be a non-empty string');
    if (item.unmapped === true) {
      if (!isStr(item.next_action)) errs.push(tag + ': unmapped item requires next_action');
      return;
    }
    if (!isStr(item.target)) errs.push(tag + ': target selector required');
    if (!STATES.has(item.state)) errs.push(tag + ': state must be initial|scrolled|controlled');
    if (item.controls !== undefined) {
      if (!Array.isArray(item.controls) || item.controls.length === 0) {
        errs.push(tag + ': controls must be a non-empty array when present');
      } else {
        item.controls.forEach((c, j) => {
          const ctag = tag + '.controls[' + j + ']';
          if (!isObj(c) || !isStr(c.selector)) errs.push(ctag + ': selector required');
          else if (!KINDS.has(c.kind)) errs.push(ctag + ': kind must be toggle|modal');
          else if (c.kind === 'modal' && c.close !== undefined && !isStr(c.close)) {
            errs.push(ctag + ': close must be a selector string');
          }
        });
      }
    }
    if (item.state === 'controlled' && item.controls === undefined) {
      errs.push(tag + ': controlled state requires controls');
    }
    if (item.controls !== undefined && item.state !== 'controlled') {
      errs.push(tag + ': controls only valid on controlled items');
    }
  });
  return errs;
}

/** Throw unless the map's declared artifact identity matches the file bytes. */
export function assertMapBinding(map, artifactPath, filePath) {
  const sha = createHash('sha256').update(readFileSync(filePath)).digest('hex');
  if (map.artifact.path !== artifactPath) {
    throw new Error('PROBE_MAP_ARTIFACT_MISMATCH: map artifact.path '
      + map.artifact.path + ' != ' + artifactPath);
  }
  if (map.artifact.sha256 !== sha) {
    throw new Error('PROBE_MAP_ARTIFACT_MISMATCH: map artifact.sha256 '
      + map.artifact.sha256 + ' != ' + artifactPath + ' sha256 ' + sha);
  }
  return sha;
}

// ---------------------------------------------------------------------------
// Probe mechanics
// ---------------------------------------------------------------------------

async function measureTarget(browser, target, selector, scroll) {
  const out = await evalOnPage(browser, target, reachSnapExpr(selector, scroll));
  return out;
}

// Probe-local activate-and-verify step (controlled-probe-visibility):
// headless Chrome re-hides the tab between ops, so after every
// state-changing click and before each load-state snapshot the probe
// brings the tab forward and reads document.visibilityState. activateTab
// swallows errors, so only the measured state counts — a document still
// hidden is unmeasurable and callers record 'unknown' +
// 'document_hidden', never 'not_visible'. read_state is the probe's own
// visibility read; tests may supply a seam (e.g. a forced 'hidden').
export async function ensureDocVisible(browser, target, read_state) {
  const read = read_state ?? ((b, t) => evalOnPage(b, t, 'JSON.stringify(document.visibilityState)'));
  await activateTab(browser.port, target);
  return await read(browser, target);
}

// Click each mapped control; modal controls get the focus-in/focus-return
// pass. Returns record-level controls[] plus 'after' (last control's
// post-click target snapshot) and 'closed' when a modal ran.
async function probeControls(browser, target, selector, controls, read_state) {
  const recorded = [];
  let after = null;
  let closed = null;
  let waitMs = 0;
  let hidden = false;
  for (const control of controls) {
    const before = await evalOnPage(browser, target, effectExpr(selector, control.selector));
    const effBefore = { ...before };
    delete effBefore.focus;
    await bcOk(browser.runtimeDir, ['click', target, control.selector]);
    if (await ensureDocVisible(browser, target, read_state) === 'hidden') {
      recorded.push({
        selector: control.selector,
        kind: control.kind,
        clicked: true,
        effect: false,
        document_hidden: true,
      });
      hidden = true;
      break;
    }
    const opened = await evalOnPage(browser, target,
      clickSnapExpr(selector, control.selector, JSON.stringify(effBefore)));
    waitMs += opened.wait_ms;
    const effAfter = { ...opened.effect };
    delete effAfter.focus;
    const effect = JSON.stringify(effAfter) !== JSON.stringify(effBefore);
    const entry = {
      selector: control.selector,
      kind: control.kind,
      clicked: true,
      effect,
      aria_expanded_before: before.aria_expanded,
      aria_expanded_after: opened.effect.aria_expanded,
    };
    if (control.kind === 'modal') {
      entry.focus_inside_on_open = (await evalOnPage(browser, target, focusInExpr(selector))).focus_inside;
      const triggerDesc = (await evalOnPage(browser, target, describeExpr(control.selector))).trigger;
      if (control.close !== undefined) {
        await bcOk(browser.runtimeDir, ['click', target, control.close]);
      } else {
        await bcOk(browser.runtimeDir, ['press_key', target, 'Escape']);
      }
      if (await ensureDocVisible(browser, target, read_state) === 'hidden') {
        entry.document_hidden = true;
        hidden = true;
        recorded.push(entry);
        after = opened.snap;
        break;
      }
      const post = await evalOnPage(browser, target,
        clickSnapExpr(selector, control.selector, JSON.stringify(effAfter)));
      waitMs += post.wait_ms;
      closed = post.snap;
      entry.focus_returned = post.effect.focus === triggerDesc;
    }
    recorded.push(entry);
    after = opened.snap;
  }
  return { recorded, after, closed, waitMs, hidden };
}

// Reach-path under a load mode: controls click without effect bookkeeping,
// scrolled scrolls, initial measures as loaded. Binary visibility status.
async function loadState(browser, target, item, sync, read_state) {
  let waitMs = 0;
  if (item.state === 'controlled') {
    for (const control of item.controls) {
      const beforeAria = sync ? null : (await evalOnPage(browser, target,
        'JSON.stringify(((el) => (el ? el.getAttribute("aria-expanded") : null))'
        + '(document.querySelector(' + JSON.stringify(control.selector) + ')))'));
      await bcOk(browser.runtimeDir, ['click', target, control.selector]);
      if (await ensureDocVisible(browser, target, read_state) === 'hidden') {
        return { status: 'unknown', reason: 'document_hidden', wait_ms: waitMs };
      }
      if (!sync) {
        const settle = await evalOnPage(browser, target,
          '(async () => {' + POLL_HELPER
          + DESCRIBE_FN + HIDDEN_ANCESTOR_FN + ZERO_SCALE_FN + SNAP_FN
          + 'const p = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => {'
          + ' const snap = __mpSnap(' + JSON.stringify(item.target) + ');'
          + ' const ctrl = document.querySelector(' + JSON.stringify(control.selector) + ');'
          + ' const aria = ctrl ? ctrl.getAttribute("aria-expanded") : null;'
          + ' return { hit: snap.found === true || aria !== ' + JSON.stringify(beforeAria) + ' }; });'
          + 'return JSON.stringify(p); })()');
        waitMs += settle.wait_ms;
      }
    }
  }
  if (await ensureDocVisible(browser, target, read_state) === 'hidden') {
    return { status: 'unknown', reason: 'document_hidden', wait_ms: waitMs };
  }
  const snapRes = sync
    ? { snap: await evalOnPage(browser, target, reachSnapExprSync(item.target, item.state !== 'initial')), wait_ms: 0 }
    : await measureTarget(browser, target, item.target, item.state !== 'initial');
  waitMs += snapRes.wait_ms;
  return { status: snapRes.snap.visible === true ? 'visible' : 'not_visible', wait_ms: waitMs };
}

async function measureLoads(browser, url, item, read_state) {
  const loads = {};
  let waitMs = 0;
  const modes = [
    ['reduced_motion', 'emulate_media', 'reduced-motion', 'emulate_media', 'none', false],
    ['js_off', 'set_script_enabled', 'false', 'set_script_enabled', 'true', true],
  ];
  for (const [key, op, arg, restoreOp, restoreArg, sync] of modes) {
    const target = await openBlankTab(browser);
    try {
      await setViewport(browser, target, PROBE_WIDTH);
      await bcOk(browser.runtimeDir, [op, target, arg]);
      await navigateTab(browser, target, url);
      const state = await loadState(browser, target, item, sync, read_state);
      loads[key] = state.status;
      if (state.reason !== undefined) loads[key + '_reason'] = state.reason;
      waitMs += state.wait_ms;
    } finally {
      try { await bcOk(browser.runtimeDir, [restoreOp, target, restoreArg]); } catch (e) { /* closing anyway */ }
      await closePage(browser, target);
    }
  }
  return { loads, wait_ms: waitMs };
}

async function probeItem(browser, url, item, read_state) {
  if (item.unmapped === true) {
    return {
      id: item.id,
      source: item.source,
      status: 'unknown',
      status_reason: 'unmapped',
      wait_ms: 0,
      checks: {},
      controls: [],
      loads: {
        initial: 'unknown', initial_reason: 'unmapped',
        reduced_motion: 'unknown', reduced_motion_reason: 'unmapped',
        js_off: 'unknown', js_off_reason: 'unmapped',
      },
      next_action: item.next_action,
    };
  }

  const target = await openBlankTab(browser);
  const itemRecord = {
    id: item.id,
    source: item.source,
    status: 'unknown',
    wait_ms: 0,
    checks: {},
    controls: [],
    loads: {},
  };
  try {
    await setViewport(browser, target, PROBE_WIDTH);
    await navigateTab(browser, target, url);
    const beforeRes = await measureTarget(browser, target, item.target, false);
    itemRecord.wait_ms += beforeRes.wait_ms;
    const before = beforeRes.snap;
    itemRecord.checks.before = before;

    let after = before;
    let docHidden = false;
    if (item.state === 'scrolled') {
      // Headless Chrome re-hides the tab between ops; a hidden document stops
      // IntersectionObserver delivery, so re-activate right before the
      // scroll+snap eval closes the window where the class can never land.
      await activateTab(browser.port, target);
      const afterRes = await measureTarget(browser, target, item.target, true);
      itemRecord.wait_ms += afterRes.wait_ms;
      after = afterRes.snap;
    } else if (item.state === 'controlled') {
      const res = await probeControls(browser, target, item.target, item.controls ?? [], read_state);
      itemRecord.wait_ms += res.waitMs;
      itemRecord.controls = res.recorded;
      after = res.after ?? before;
      if (res.closed !== null) itemRecord.checks.closed = res.closed;
      docHidden = res.hidden;
    }
    itemRecord.checks.after = after;

    if (docHidden) {
      // A document still hidden after activation is unmeasurable: the
      // review judges it a harness coverage gap, never not_visible.
      itemRecord.status = 'unknown';
      itemRecord.status_reason = 'document_hidden';
    } else if (!after.found) itemRecord.status = 'not_visible';
    else if (item.state === 'controlled'
        && itemRecord.controls.length > 0
        && itemRecord.controls.every((c) => c.effect === false)) {
      itemRecord.status = 'control_no_effect';
    } else itemRecord.status = after.visible ? 'visible' : 'not_visible';

    itemRecord.loads.initial = before.found === true && before.visible === true ? 'visible' : 'not_visible';
  } finally {
    await closePage(browser, target);
  }

  const loadsRes = await measureLoads(browser, url, item, read_state);
  Object.assign(itemRecord.loads, loadsRes.loads);
  itemRecord.wait_ms += loadsRes.wait_ms;
  return itemRecord;
}

/**
 * Run the probe map against one served artifact URL in an already-launched
 * browser. Returns the motion-probe-v1 record (artifact identity copied
 * from the map; the caller verifies binding via assertMapBinding first).
 */
// Same respawn class as playback-probe: a dropped tab fails every
// target-bound op with target_not_found, so the item re-runs once.
const TRANSPORT_LOST = /target_not_found|No open page with target ID|websocket_dropped|port_unreachable|connection_refused|cdp_timeout|event_timeout|action_failed|daemon_start_failed|browser_launch_failed|failed: exit 1/;

export async function runMotionProbe(browser, url, map, read_state) {
  const errs = validateProbeMap(map);
  if (errs.length > 0) throw new Error('INVALID_PROBE_MAP: ' + errs.join('; '));
  const items = [];
  for (const item of map.items) {
    let attempts = 3;
    for (;;) {
      try {
        items.push(await probeItem(browser, url, item, read_state));
        break;
      } catch (e) {
        if (--attempts <= 0 || !TRANSPORT_LOST.test(String(e && e.message || e))) throw e;
        process.stderr.write('motion-probe: ' + item.id + ' lost its tab to a browser respawn; re-running the item\n');
      }
    }
  }
  return {
    schema: RECORD_SCHEMA,
    artifact: { path: map.artifact.path, sha256: map.artifact.sha256 },
    items,
  };
}

// ---------------------------------------------------------------------------
// CLI
// ---------------------------------------------------------------------------

function fail(message, code) {
  process.stderr.write(message + '\n');
  process.exit(code);
}

async function cli(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i];
    if (a === '--serve') args.serve = argv[++i];
    else if (a === '--map') args.map = argv[++i];
    else if (a === '--url-path') args.urlPath = argv[++i];
    else if (a === '--out') args.out = argv[++i];
    else fail('Unknown argument: ' + a, 2);
  }
  if (!args.serve || !args.map || !args.urlPath || !args.out) {
    fail('Usage: motion-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>', 2);
  }
  const map = JSON.parse(readFileSync(args.map, 'utf8'));
  const urlPath = args.urlPath.replace(/^\/+/, '');
  const serveRoot = resolve(args.serve);
  const filePath = resolve(serveRoot, '.' + sep + urlPath);
  if (filePath !== serveRoot && !filePath.startsWith(serveRoot + sep)) {
    fail('INVALID_INPUT: --url-path escapes --serve root: ' + args.urlPath, 2);
  }
  assertMapBinding(map, urlPath, filePath);

  const server = await serveStatic(args.serve, null);
  let browser = null;
  try {
    browser = await launchIsolatedBrowser();
    const url = server.origin + '/' + urlPath.split('/').map(encodeURIComponent).join('/');
    const record = await runMotionProbe(browser, url, map);
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(args.out, JSON.stringify(record, null, 2) + '\n');
    process.stdout.write('probed ' + urlPath + ' -> ' + args.out + '\n');
  } finally {
    if (browser) await closeBrowser(browser);
    await server.close();
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await cli(process.argv.slice(2));
}
