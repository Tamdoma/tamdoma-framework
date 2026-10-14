/**
 * playback-probe.mjs — deterministic rendered video playback probe
 * (mockup-video-delivery plan D5). The reviewing agent authors a
 * playback-probe-map-v1 JSON per artifact; this runner drives blepsis ops
 * only (open_tab/navigate/eval/click_xy/emulate_media/stop via
 * page-measure.mjs) and produces a playback-probe-v1 record. No verdicts;
 * statuses are measured facts only.
 *
 * Map items:
 *   {id, use_id, role:'background'|'content', selector}
 * or {id, use_id, unmapped:true, next_action} — unmapped records
 * status 'unknown' + next_action verbatim and never counts as pass evidence.
 * A selector that resolves to no <video> element also records 'unknown'.
 *
 * Record: every mapped item carries status 'measured' plus per-check fields
 * that are boolean | 'unknown' (pass/fail/unknown states). Role-scoped:
 *   background — attrs, autoplayed_on_screen, paused_persists,
 *     reduced_motion: {video_requests, page_video_requests, poster_visible},
 *     autoplay_denied / decode_failure split by play() rejection name
 *     (NotAllowedError) vs video.error/MediaError/'error' event.
 *   content — attrs, no_autoplay, controls_present, plays, paused_after_start, muted_false,
 *     seeked, caption_cues: {tracks, cue_count, active_cue_seen}, plus the
 *     same autoplay_denied / decode_failure split.
 * reduced_motion.video_requests counts serveStatic log hits for this item's
 * resolved video URL (data-src or src) during a reduced-motion pass;
 * page_video_requests counts all .mp4/.webm hits in the same pass.
 *
 * Item records carry wait_ms (sum of the item's bounded waits) and a
 * <field>_reason sibling naming the measuring branch for fields that can be
 * 'unknown'.
 * Library: runPlaybackProbe(browser, url, map, requests) -> record object.
 *   requests is the serveStatic .requests log the page is served through;
 *   omit it and video_requests/page_video_requests record 'unknown'.
 * CLI:     playback-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>
 *          serves <dir> raw via serveStatic, launches one isolated browser,
 *          writes the record, prints it with the launched browser binary,
 *          exit 0. Exit 2 usage / invalid input; exit 1 on
 *          probe failure; non-zero exit on BROWSER_UNAVAILABLE.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveStatic } from '../../../../_shared/libraries/static-http.mjs';
import {
  activateTab, bcOk, closeBrowser, closePage, evalOnPage, launchIsolatedBrowser,
  navigateTab, openBlankTab, preferRealChrome, setViewport,
} from '../../../../_shared/libraries/page-measure.mjs';
import { assertMapBinding, POLL_HELPER, WAIT_DEADLINE_MS } from './motion-probe.mjs';

const MAP_SCHEMA = 'playback-probe-map-v1';
const RECORD_SCHEMA = 'playback-probe-v1';
const PROBE_WIDTH = 360;
const ROLES = new Set(['background', 'content']);
const VIDEO_EXT = /\.(mp4|webm|mov|m4v|ogv)$/i;

// ---------------------------------------------------------------------------
// In-page eval source. Each expression returns a JSON string.
// ---------------------------------------------------------------------------

// Element snapshot: identity, contract attributes, live state, visibility.
// Visibility = checkVisibility + positive rect intersecting the viewport.
const SNAP_OBJ = (sel) => '(() => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v) return { found: false };'
  + ' const r = v.getBoundingClientRect();'
  + ' const isVideo = v instanceof HTMLVideoElement;'
  + ' const videoUrl = isVideo'
  + '   ? (v.getAttribute("data-src") || v.getAttribute("src"))'
  + '   : null;'
  + ' return {'
  + '   found: true,'
  + '   is_video: isVideo,'
  + '   tag: v.tagName.toLowerCase(),'
  + '   muted: isVideo ? v.muted : null,'
  + '   playsinline: v.hasAttribute("playsinline"),'
  + '   loop: isVideo ? v.loop : null,'
  + '   preload: isVideo ? v.preload : null,'
  + '   autoplay_attr: v.hasAttribute("autoplay"),'
  + '   controls: isVideo ? v.controls : null,'
  + '   poster: v.getAttribute("poster"),'
  + '   src: isVideo ? v.getAttribute("src") : null,'
  + '   data_src: isVideo ? v.getAttribute("data-src") : null,'
  + '   video_url_path: videoUrl ? decodeURIComponent(new URL(videoUrl, location.href).pathname) : null,'
  + '   paused: isVideo ? v.paused : null,'
  + '   current_time: isVideo ? v.currentTime : null,'
  + '   ready_state: isVideo ? v.readyState : null,'
  + '   error_code: isVideo && v.error ? v.error.code : null,'
  + '   video_width: isVideo ? v.videoWidth : null,'
  + '   rect_positive: r.width > 0 && r.height > 0,'
  + '   in_viewport: r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0'
  + '     && r.top < window.innerHeight && r.left < window.innerWidth,'
  + '   visible: v.checkVisibility({ checkVisibilityCSS: true })'
  + '     && r.width > 0 && r.height > 0,'
  + ' };'
  + '})()';

const SNAP_EXPR = (sel) => 'JSON.stringify(' + SNAP_OBJ(sel) + ')';

// Scroll the element into view, then a bounded play-settle poll: hit only on
// playing (paused false with advanced time). A page can surface manual
// playback off a transient AbortError while a retry still lands playback, so
// controls-set / toggle-reveal are tracked as signals across polls, not as
// early exits — only the deadline resolves them.
const SCROLLED_SNAP_EXPR = (sel, toggleSel) => '(async () => {'
  + POLL_HELPER
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (v) v.scrollIntoView({ block: "center" });'
  + ' const t0 = document.querySelector(' + JSON.stringify(toggleSel) + ');'
  + ' const wasHidden = t0 === null || t0.hidden === true;'
  + ' let sawManual = false;'
  + ' const p = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => {'
  + '   const snap = ' + SNAP_OBJ(sel) + ';'
  + '   const t = document.querySelector(' + JSON.stringify(toggleSel) + ');'
  + '   if (snap.controls === true || (t !== null && wasHidden && t.hidden === false)) sawManual = true;'
  + '   return { hit: snap.paused === false && snap.current_time > 0, snap };'
  + ' });'
  + ' const snap = p.state.snap;'
  + ' const resolution = snap.paused === false && snap.current_time > 0 ? "playing"'
  + '   : sawManual ? "play_rejected" : "deadline";'
  + ' return JSON.stringify({ snap, resolution, wait_ms: p.wait_ms });'
  + '})()';

// Explicit play() while paused, capturing the rejection name plus whether an
// 'error' event/MediaError accompanies it. Records controls as seen after
// the rejection so the denial path (poster + controls) is observable.
const PLAY_PROBE_EXPR = (sel) => '(async () => {'
  + POLL_HELPER
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v || !(v instanceof HTMLVideoElement)) return JSON.stringify({ ran: false });'
  + ' let errorEvent = false;'
  + ' const onErr = () => { errorEvent = true; };'
  + ' v.addEventListener("error", onErr);'
  + ' let rejectedName = null;'
  + ' let playPending = false;'
  + ' let playOutcome = null;'
  + ' if (v.paused) {'
  // A stalled decode can leave play() pending past the eval deadline; race it.
  + '   const res = await Promise.race(['
  + '     v.play().then(() => "resolved").catch((e) => "rejected:" + (e && e.name ? e.name : "unknown")),'
  + '     new Promise((r) => setTimeout(() => r("pending"), 3000)),'
  + '   ]);'
  + '   if (res === "pending") playPending = true;'
  + '   else if (res.indexOf("rejected:") === 0) rejectedName = res.slice(9);'
  + '   playOutcome = res;'
  + ' }'
  // Post-play bounded waits: resolved polls for playing (or a surfacing
  // MediaError) up to the deadline; rejected/pending runs a 500 ms bounded
  // observation window for MediaError/'error' signals (exits early on error).
  + ' const post = playOutcome === "resolved"'
  + '   ? await __ppPoll(' + WAIT_DEADLINE_MS + ', () => ({ hit: (v.paused === false && v.currentTime > 0) || v.error !== null }))'
  + '   : await __ppPoll(500, () => ({ hit: v.error !== null }));'
  + ' v.removeEventListener("error", onErr);'
  + ' return JSON.stringify({'
  + '   ran: true,'
  + '   rejected_name: rejectedName,'
  + '   play_pending: playPending,'
  + '   error_code: v.error ? v.error.code : null,'
  + '   error_event: errorEvent,'
  + '   paused: v.paused,'
  + '   current_time: v.currentTime,'
  + '   controls: v.controls,'
  + '   wait_ms: post.wait_ms,'
  + ' });'
  + '})()';

export const TOGGLE_POINT_EXPR = (sel) => 'JSON.stringify((() => {'
  + ' const t = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!t) return { state: "missing" };'
  + ' t.scrollIntoView({ block: "center", behavior: "instant" });'
  + ' const r = t.getBoundingClientRect();'
  + ' const left = Math.max(0, r.left), right = Math.min(innerWidth, r.right);'
  + ' const top = Math.max(0, r.top), bottom = Math.min(innerHeight, r.bottom);'
  + ' if (!t.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true })'
  + '   || t.disabled || left >= right || top >= bottom) return { state: "blocked" };'
  + ' const x = (left + right) / 2, y = (top + bottom) / 2;'
  + ' if (!t.contains(document.elementFromPoint(x, y))) return { state: "blocked" };'
  + ' return { state: "reachable", x, y };'
  + '})())';

// Scroll to the farther document edge and confirm actual viewport exit.
// Split from PAUSE_BACK_EXPR: a hidden headless tab suspends frames, so
// IntersectionObserver delivery between the two scrolls needs the tab
// re-activated by the Node caller — no in-page wait can produce it.
export const PAUSE_AWAY_EXPR = (sel) => '(async () => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v || !(v instanceof HTMLVideoElement)) return JSON.stringify({ ran: false, wait_ms: 0 });'
  + ' const rect = v.getBoundingClientRect();'
  + ' const height = document.documentElement.scrollHeight;'
  + ' const middle = rect.top + scrollY + rect.height / 2;'
  + ' window.scrollTo({ top: middle < height / 2 ? height : 0, behavior: "instant" });'
  + ' await new Promise((r) => setTimeout(r, 600));'
  + ' const away = v.getBoundingClientRect();'
  + ' if (away.bottom > 0 && away.top < innerHeight) return JSON.stringify({ ran: false, wait_ms: 0 });'
  + ' return JSON.stringify({ ran: true });'
  + '})()';

// Re-enter, then return the re-entry observation: callers loop this under
// tab re-activation so a hidden document still delivers the page's
// IntersectionObserver handlers inside the window.
export const PAUSE_BACK_EXPR = (sel) => 'JSON.stringify((() => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' v.scrollIntoView({ block: "center", behavior: "instant" });'
  + ' const back = v.getBoundingClientRect();'
  + ' return { reentered: back.bottom > 0 && back.top < innerHeight, paused: v.paused };'
  + '})())';

// A daemon/browser death or dropped transport mid-measure leaves dispatch
// state unknown, but the page's paused state survives on the tab: the
// whole measure (scrolls are idempotent) restarts once instead of
// retrying an op.
export async function measurePausePersist(browser, target, sel) {
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const away = await evalOnPage(browser, target, PAUSE_AWAY_EXPR(sel));
      if (away.ran !== true) return { ran: false, wait_ms: 0 };
      const t0 = Date.now();
      let reentered = false;
      let resumed = null;
      while (Date.now() - t0 < WAIT_DEADLINE_MS) {
        // A hidden document gets no IO delivery; re-activate each round so the
        // page's own scroll-exit/re-entry callbacks land inside the window.
        await activateTab(browser.port, target);
        const back = await evalOnPage(browser, target, PAUSE_BACK_EXPR(sel));
        if (back.reentered === true) reentered = true;
        if (back.paused === false) { resumed = Date.now(); break; }
        await sleep(100);
      }
      return { ran: reentered, paused: resumed === null, resumed: resumed !== null, wait_ms: Date.now() - t0 };
    } catch (e) {
      if (attempt >= 2 || !TRANSPORT_LOST.test(String(e && e.message || e))) throw e;
      process.stderr.write('playback-probe: persist measure lost transport; restarting measurement\n');
    }
  }
}

const CONTENT_PAUSE_POINT_EXPR = (sel) => 'JSON.stringify((() => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v || !(v instanceof HTMLVideoElement) || v.paused || v.ended) return null;'
  + ' v.scrollIntoView({ block: "center" });'
  + ' const r = v.getBoundingClientRect();'
  + ' return { x: r.left + 30, y: r.bottom - 30 };'
  + '})())';

const CONTENT_PAUSED_EXPR = (sel) => '(async () => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' const time = v.currentTime;'
  + ' await new Promise((r) => setTimeout(r, 500));'
  + ' return JSON.stringify(v.paused && !v.ended && Math.abs(v.currentTime - time) < 0.05);'
  + '})()';

// Poster visibility under reduced motion: element visible + poster attr +
// the poster image decodes.
const POSTER_EXPR = (sel) => '(async () => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v) return JSON.stringify({ found: false });'
  + ' const posterUrl = v.getAttribute("poster");'
  + ' let decoded = null;'
  + ' if (posterUrl) {'
  + '   const img = new Image();'
  + '   img.src = posterUrl;'
  + '   try {'
  + '     await Promise.race([img.decode(), new Promise((r) => setTimeout(r, 2000))]);'
  + '     decoded = img.naturalWidth > 0;'
  + '   }'
  + '   catch (e) { decoded = false; }'
  + ' }'
  + ' const r = v.getBoundingClientRect();'
  + ' return JSON.stringify({'
  + '   found: true,'
  + '   visible: v.checkVisibility({ checkVisibilityCSS: true }) && r.width > 0 && r.height > 0,'
  + '   poster_url: posterUrl,'
  + '   poster_decoded: decoded,'
  + '   src_bound: (v instanceof HTMLVideoElement) ? (v.getAttribute("src") !== null || v.currentSrc !== "") : null,'
  + '   paused: (v instanceof HTMLVideoElement) ? v.paused : null,'
  + ' });'
  + '})()';

// Seek to the midpoint and verify it sticks (currentTime near target, not
// seeking afterwards).
const SEEK_EXPR = (sel) => '(async () => {'
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v || !(v instanceof HTMLVideoElement)) return JSON.stringify({ ran: false });'
  + ' if (!isFinite(v.duration) || v.duration <= 0) return JSON.stringify({ ran: false, reason: "no_duration", duration: String(v.duration) });'
  + ' const mid = v.duration / 2;'
  + ' const done = new Promise((res) => {'
  + '   const h = () => { v.removeEventListener("seeked", h); res(true); };'
  + '   v.addEventListener("seeked", h);'
  + '   setTimeout(() => res(false), 2500);'
  + ' });'
  + ' v.currentTime = mid;'
  + ' const evt = await done;'
  + ' await new Promise((r) => setTimeout(r, 200));'
  + ' return JSON.stringify({'
  + '   ran: true,'
  + '   target: mid,'
  + '   current_time: v.currentTime,'
  + '   seeked_event: evt,'
  + '   stuck: evt === true && v.seeking === false && Math.abs(v.currentTime - mid) <= 0.75,'
  + ' });'
  + '})()';

// Caption cues: textTracks[0] -> mode 'showing', count loaded cues, then an
// active cue while playing (seek into the first cue, ensure playing).
const CUES_EXPR = (sel) => '(async () => {'
  + POLL_HELPER
  + ' const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (!v || !(v instanceof HTMLVideoElement)) return JSON.stringify({ ran: false });'
  + ' const tracks = v.textTracks.length;'
  + ' const tr = v.textTracks[0];'
  + ' if (!tr) return JSON.stringify({ ran: true, tracks: 0, cue_count: 0, active_cue_seen: false, wait_ms: 0 });'
  + ' tr.mode = "showing";'
  + ' const cp = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => ({ hit: tr.cues !== null && tr.cues.length > 0 }));'
  + ' const cueCount = tr.cues ? tr.cues.length : 0;'
  + ' let activeSeen = false;'
  + ' if (cueCount > 0) {'
  + '   try { v.currentTime = tr.cues[0].startTime + 0.05; } catch (e) {}'
  + '   if (v.paused) {'
  + '     await Promise.race(['
  + '       v.play().then(() => "ok").catch(() => "rej"),'
  + '       new Promise((r) => setTimeout(() => r("pending"), 2000)),'
  + '     ]);'
  + '   }'
  + '   const t0 = Date.now();'
  + '   while (Date.now() - t0 < 3000) {'
  + '     if (tr.activeCues && tr.activeCues.length > 0) { activeSeen = true; break; }'
  + '     await new Promise((r) => setTimeout(r, 150));'
  + '   }'
  + ' }'
  + ' return JSON.stringify({ ran: true, tracks, cue_count: cueCount, active_cue_seen: activeSeen, wait_ms: cp.wait_ms });'
  + '})()';

// Reduced-motion page state after a scrolled settle: did matchMedia apply,
// did the source stay unbound, is the element still paused.
const RM_STATE_EXPR = (sel) => '(async () => {'
  + POLL_HELPER
  + ' const v0 = document.querySelector(' + JSON.stringify(sel) + ');'
  + ' if (v0) v0.scrollIntoView({ block: "center" });'
  + ' const p = await __ppPoll(' + WAIT_DEADLINE_MS + ', () => {'
  + '   const snap = ' + SNAP_OBJ(sel) + ';'
  + '   const v = document.querySelector(' + JSON.stringify(sel) + ');'
  + '   const bound = v !== null && v instanceof HTMLVideoElement'
  + '     && (v.getAttribute("src") !== null || v.currentSrc !== "");'
  + '   return { hit: snap.paused === false || bound === false, snap };'
  + ' });'
  + ' const snap = p.state.snap;'
  + ' if (snap.found === true) {'
  + '   snap.reduced_motion_matches = window.matchMedia("(prefers-reduced-motion: reduce)").matches;'
  + ' }'
  + ' return JSON.stringify({ snap, wait_ms: p.wait_ms });'
  + '})()';

// ---------------------------------------------------------------------------
// Map validation and artifact binding (fail closed: throws, never coerces)
// ---------------------------------------------------------------------------

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isStr = (v) => typeof v === 'string' && v.length > 0;

export function validatePlaybackMap(map) {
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
    const tag = 'items[]'.replace(']', i + ']') + (isObj(item) && isStr(item.id) ? ' (' + item.id + ')': '');
    if (!isObj(item)) { errs.push(tag + ': not an object'); return; }
    if (!isStr(item.id)) errs.push(tag + ': id must be a non-empty string');
    if (!isStr(item.use_id)) errs.push(tag + ': use_id must be a non-empty string');
    if (item.unmapped === true) {
      if (!isStr(item.next_action)) errs.push(tag + ': unmapped item requires next_action');
      return;
    }
    if (!ROLES.has(item.role)) errs.push(tag + ": role must be 'background'|'content'");
    if (!isStr(item.selector)) errs.push(tag + ': selector must be a non-empty string');
  });
  return errs;
}

// ---------------------------------------------------------------------------
// Probe mechanics
// ---------------------------------------------------------------------------

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Node-side bounded wait: polls SNAP_EXPR(sel) until pred(snap) or the
// deadline (100 ms interval, last snap kept). Returns { snap, hit, wait_ms }.
async function waitForState(browser, target, sel, pred, deadlineMs = WAIT_DEADLINE_MS) {
  const t0 = Date.now();
  let snap = await evalOnPage(browser, target, SNAP_EXPR(sel));
  let hit = pred(snap);
  while (!hit && Date.now() - t0 < deadlineMs) {
    await sleep(100);
    snap = await evalOnPage(browser, target, SNAP_EXPR(sel));
    hit = pred(snap);
  }
  return { snap, hit: hit === true, wait_ms: Date.now() - t0 };
}

function countVideoRequests(requests, urlPath) {
  if (!Array.isArray(requests)) return 'unknown';
  return requests.filter((r) => r.path === urlPath).length;
}

function countPageVideoRequests(requests) {
  if (!Array.isArray(requests)) return 'unknown';
  return requests.filter((r) => VIDEO_EXT.test(r.path)).length;
}

// Autoplay denial vs decode failure split (D5): a play() rejection named
// NotAllowedError means policy denial; a MediaError or 'error' event means
// decode failure. Decode failure wins when both signals appear.
function denialSplit({ rejectedName, errorCode, errorEvent }) {
  const decodeFailure = (errorCode !== null && errorCode !== undefined) || errorEvent === true;
  return {
    autoplay_denied: rejectedName === 'NotAllowedError' && !decodeFailure,
    decode_failure: decodeFailure,
  };
}

async function clickCenter(browser, target, sel) {
  const rect = await evalOnPage(browser, target,
    'JSON.stringify((() => { const el = document.querySelector(' + JSON.stringify(sel) + ');'
    + ' if (!el) return null; el.scrollIntoView({ block: "center" });'
    + ' const r = el.getBoundingClientRect();'
    + ' return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })())');
  if (!rect) return false;
  await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(rect.x)), String(Math.round(rect.y))]);
  return true;
}

// Reduced-motion pass on a fresh tab: emulate before navigation so the page
// never binds the video source; count this item's video URL plus all video
// hits from the server request log slice covering the pass.
async function reducedMotionPass(browser, url, item, requests) {
  const out = {
    video_requests: 'unknown',
    page_video_requests: 'unknown',
    poster_visible: 'unknown',
    src_bound: 'unknown',
    reduced_motion_matches: null,
  };
  let waitMs = 0;
  const target = await openBlankTab(browser);
  try {
    await setViewport(browser, target, PROBE_WIDTH);
    await bcOk(browser.runtimeDir, ['emulate_media', target, 'reduced-motion']);
    const base = Array.isArray(requests) ? requests.length : -1;
    await navigateTab(browser, target, url);
    const rm = await evalOnPage(browser, target, RM_STATE_EXPR(item.selector));
    waitMs += rm.wait_ms;
    const state = rm.snap;
    const poster = await evalOnPage(browser, target, POSTER_EXPR(item.selector));
    if (base >= 0) {
      const slice = requests.slice(base);
      out.page_video_requests = countPageVideoRequests(slice);
      out.video_requests = state.video_url_path ? countVideoRequests(slice, state.video_url_path) : 'unknown';
    } else {
      out.video_requests_reason = 'no_request_log';
      out.page_video_requests_reason = 'no_request_log';
    }
    if (out.video_requests === 'unknown' && out.video_requests_reason === undefined) {
      out.video_requests_reason = state.found === true ? 'no_video_url' : 'no_video_element';
    }
    if (poster.found === true) {
      out.src_bound = poster.src_bound;
      out.poster_visible = poster.poster_url !== null
        ? poster.visible === true && poster.poster_decoded === true
        : false;
    } else {
      out.poster_visible_reason = 'no_video_element';
      out.src_bound_reason = 'no_video_element';
    }
    out.reduced_motion_matches = state.reduced_motion_matches ?? null;
  } finally {
    try { await bcOk(browser.runtimeDir, ['emulate_media', target, 'none']); } catch (e) { /* closing anyway */ }
    await closePage(browser, target);
  }
  return { rm: out, waitMs };
}

async function probeBackground(browser, url, item, requests) {
  const rec = {
    attrs: {},
    autoplayed_on_screen: 'unknown',
    paused_persists: 'unknown',
    reduced_motion: null,
    play_rejected_name: null,
    media_error_code: null,
    autoplay_denied: false,
    decode_failure: false,
  };
  let waitMs = 0;
  const target = await openBlankTab(browser);
  try {
    await setViewport(browser, target, PROBE_WIDTH);
    await navigateTab(browser, target, url);
    const initWait = await waitForState(browser, target, item.selector, (s) => s.found === true);
    waitMs += initWait.wait_ms;
    const initial = initWait.snap;
    if (!initial.found) return { rec, found: false, missReason: 'no_video_element', waitMs };
    if (initial.is_video !== true) return { rec, found: false, missReason: 'not_a_video', waitMs };
    rec.attrs = {
      muted: initial.muted,
      playsinline: initial.playsinline,
      loop: initial.loop,
      preload: initial.preload,
      autoplay_attr: initial.autoplay_attr,
      controls: initial.controls,
      poster: initial.poster,
      src: initial.src,
      data_src: initial.data_src,
    };

    const toggleSel = '[data-video-toggle="' + item.use_id + '"]';
    // Headless re-hides the tab between ops and a hidden document stops
    // IntersectionObserver delivery (same note as motion-probe scrolled
    // states): activate right before the scroll+poll so the page's autoplay
    // or play-rejection handlers can run inside the bounded window.
    await activateTab(browser.port, target);
    const scrolled = await evalOnPage(browser, target, SCROLLED_SNAP_EXPR(item.selector, toggleSel));
    waitMs += scrolled.wait_ms;
    const sSnap = scrolled.snap;
    rec.autoplayed_on_screen = sSnap.paused === false && sSnap.current_time > 0;
    rec.autoplayed_on_screen_reason = scrolled.resolution === 'playing' ? 'playing'
      : scrolled.resolution === 'deadline' ? 'deadline' : 'play_rejected';

    const play = await evalOnPage(browser, target, PLAY_PROBE_EXPR(item.selector));
    if (play.ran === true) {
      waitMs += play.wait_ms;
      rec.play_rejected_name = play.rejected_name;
      rec.media_error_code = play.error_code ?? sSnap.error_code;
      Object.assign(rec, denialSplit({
        rejectedName: play.rejected_name,
        errorCode: play.error_code ?? sSnap.error_code,
        errorEvent: play.error_event,
      }));
      rec.controls_after_denial = play.rejected_name === 'NotAllowedError' ? play.controls : null;
    } else {
      Object.assign(rec, denialSplit({
        rejectedName: null,
        errorCode: sSnap.error_code,
        errorEvent: false,
      }));
    }

    const point = await evalOnPage(browser, target, TOGGLE_POINT_EXPR(toggleSel));
    if (point.state === 'missing') rec.paused_persists_reason = 'toggle_missing';
    if (point.state === 'blocked') {
      rec.paused_persists = false;
      rec.paused_persists_reason = 'toggle_blocked';
    }
    if (point.state === 'reachable') {
      // TOGGLE_POINT's scrollIntoView can trigger the page's own IO
      // pause/play churn: a transiently-paused snapshot after the settle
      // resolved 'playing' is not a never-playing video. Bound the check.
      const beforeWait = await waitForState(browser, target, item.selector, (s) => s.paused === false);
      waitMs += beforeWait.wait_ms;
      if (beforeWait.snap.paused === false) {
        // One click does not prove a pause: coords resolved before scroll
        // churn can miss the toggle and leave the video playing, which the
        // old flow recorded as pause_not_persisted. Verify the pause and
        // re-click with a freshly resolved point, bounded at two retries;
        // an observed pause (or a toggle no longer reachable) ends it.
        await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(point.x)), String(Math.round(point.y))]);
        let pausedWait = await waitForState(browser, target, item.selector, (s) => s.paused === true);
        waitMs += pausedWait.wait_ms;
        for (let retry = 0; retry < 2 && !pausedWait.hit; retry++) {
          const p = await evalOnPage(browser, target, TOGGLE_POINT_EXPR(toggleSel));
          if (p.state !== 'reachable') break;
          await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(p.x)), String(Math.round(p.y))]);
          pausedWait = await waitForState(browser, target, item.selector, (s) => s.paused === true);
          waitMs += pausedWait.wait_ms;
        }
        rec.paused_persists = false;
        rec.paused_persists_reason = 'pause_not_persisted';
        if (pausedWait.snap.paused === true) {
          const persist = await measurePausePersist(browser, target, item.selector);
          waitMs += persist.wait_ms ?? 0;
          rec.paused_persists = persist.ran === true ? persist.paused === true : 'unknown';
          rec.paused_persists_reason = persist.ran === true
            ? (persist.paused === true ? 'pause_persisted' : 'pause_not_persisted')
            : 'persist_measure_aborted';
        }
      } else {
        rec.paused_persists = false;
        rec.paused_persists_reason = 'video_never_playing';
      }
    }
  } finally {
    await closePage(browser, target);
  }
  const rm = await reducedMotionPass(browser, url, item, requests);
  waitMs += rm.waitMs;
  rec.reduced_motion = rm.rm;
  return { rec, found: true, waitMs };
}

async function probeContent(browser, url, item) {
  const rec = {
    attrs: {},
    no_autoplay: 'unknown',
    controls_present: 'unknown',
    plays: 'unknown',
    paused_after_start: 'unknown',
    muted_false: 'unknown',
    seeked: 'unknown',
    caption_cues: null,
    play_rejected_name: null,
    media_error_code: null,
    autoplay_denied: false,
    decode_failure: false,
  };
  let waitMs = 0;
  const target = await openBlankTab(browser);
  try {
    await setViewport(browser, target, PROBE_WIDTH);
    await navigateTab(browser, target, url);
    const initWait = await waitForState(browser, target, item.selector, (s) => s.found === true);
    waitMs += initWait.wait_ms;
    const initial = initWait.snap;
    if (!initial.found) return { rec, found: false, missReason: 'no_video_element', waitMs };
    if (initial.is_video !== true) return { rec, found: false, missReason: 'not_a_video', waitMs };
    rec.attrs = {
      muted: initial.muted,
      playsinline: initial.playsinline,
      loop: initial.loop,
      preload: initial.preload,
      autoplay_attr: initial.autoplay_attr,
      controls: initial.controls,
      poster: initial.poster,
      src: initial.src,
      data_src: initial.data_src,
    };
    rec.no_autoplay = initial.paused === true && initial.current_time < 0.1;
    rec.controls_present = initial.controls === true;
    rec.muted_false = initial.muted === false;

    // Real input: click_xy grants the user activation the contract's
    // user-started playback relies on.
    await clickCenter(browser, target, item.selector);
    const postClick = await waitForState(browser, target, item.selector,
      (s) => s.paused === false && s.current_time > 0);
    waitMs += postClick.wait_ms;
    const snap = postClick.snap;
    rec.plays = snap.paused === false && snap.current_time > 0;
    if (snap.found && snap.paused === true) {
      const play = await evalOnPage(browser, target, PLAY_PROBE_EXPR(item.selector));
      if (play.ran === true) {
        waitMs += play.wait_ms;
        rec.play_rejected_name = play.rejected_name;
        rec.media_error_code = play.error_code;
        rec.plays = play.paused === false && play.current_time > 0;
      }
    }
    if (rec.media_error_code === null && snap.error_code !== null) rec.media_error_code = snap.error_code;
    Object.assign(rec, denialSplit({
      rejectedName: rec.play_rejected_name,
      errorCode: rec.media_error_code,
      errorEvent: false,
    }));

    if (rec.plays === true) {
      const point = await evalOnPage(browser, target, CONTENT_PAUSE_POINT_EXPR(item.selector));
      if (point !== null) {
        // ponytail: targets Chromium's native button geometry; use a native-control locator if that layout changes.
        await bcOk(browser.runtimeDir, ['click_xy', target, String(Math.round(point.x)), String(Math.round(point.y))]);
        rec.paused_after_start = await evalOnPage(browser, target, CONTENT_PAUSED_EXPR(item.selector));
      } else {
        rec.paused_after_start_reason = 'pause_point_unavailable';
      }
    } else {
      rec.paused_after_start_reason = 'video_never_playing';
    }

    const seek = await evalOnPage(browser, target, SEEK_EXPR(item.selector));
    rec.seeked = seek.ran === true ? seek.stuck === true : 'unknown';
    if (seek.ran !== true) rec.seeked_reason = seek.reason ?? 'no_video_element';

    const cues = await evalOnPage(browser, target, CUES_EXPR(item.selector));
    if (cues.ran === true) {
      waitMs += cues.wait_ms;
      rec.caption_cues = { tracks: cues.tracks, cue_count: cues.cue_count, active_cue_seen: cues.active_cue_seen };
    } else {
      rec.caption_cues = 'unknown';
      rec.caption_cues_reason = 'no_video_element';
    }
  } finally {
    await closePage(browser, target);
  }
  return { rec, found: true, waitMs };
}

async function probeItem(browser, url, item, requests) {
  if (item.unmapped === true) {
    return {
      id: item.id,
      use_id: item.use_id,
      status: 'unknown',
      status_reason: 'unmapped',
      wait_ms: 0,
      next_action: item.next_action,
    };
  }
  const base = {
    id: item.id,
    use_id: item.use_id,
    role: item.role,
    selector: item.selector,
    status: 'unknown',
  };
  const { rec, found, missReason, waitMs } = item.role === 'background'
    ? await probeBackground(browser, url, item, requests)
    : await probeContent(browser, url, item);
  if (!found) {
    return {
      ...base,
      status_reason: missReason,
      wait_ms: waitMs ?? 0,
      reason: missReason === 'not_a_video'
        ? 'selector matched an element that is not a video element'
        : 'no video element matched the selector',
    };
  }
  return { ...base, ...rec, status: 'measured', wait_ms: waitMs };
}

/**
 * Run the probe map against one served artifact URL in an already-launched
 * browser. The requests argument is the serving server's request log
 * (serveStatic .requests) so reduced_motion video_requests are counted from
 * real traffic; pass null/undefined to record those counts as 'unknown'.
 * Returns the playback-probe-v1 record (artifact identity copied from the
 * map; the caller verifies binding via assertMapBinding first).
 */
// A daemon-side browser respawn drops every open tab: any target-bound op
// inside one item then fails target_not_found. The item's measurement is
// invalid at that point, so the whole item re-runs once on a fresh tab
// rather than surviving as a wrong record.
const TRANSPORT_LOST = /target_not_found|No open page with target ID|websocket_dropped|port_unreachable|connection_refused|cdp_timeout|event_timeout|action_failed|daemon_start_failed|browser_launch_failed|failed: exit 1/;

export async function runPlaybackProbe(browser, url, map, requests = null) {
  const errs = validatePlaybackMap(map);
  if (errs.length > 0) throw new Error('INVALID_PROBE_MAP: ' + errs.join('; '));
  const items = [];
  for (const item of map.items) {
    let attempts = 3;
    for (;;) {
      try {
        items.push(await probeItem(browser, url, item, requests));
        break;
      } catch (e) {
        if (--attempts <= 0 || !TRANSPORT_LOST.test(String(e && e.message || e))) throw e;
        process.stderr.write('playback-probe: ' + item.id + ' lost its tab to a browser respawn; re-running the item\n');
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
    fail('Usage: playback-probe.mjs --serve <dir> --map <map.json> --url-path <page> --out <record.json>', 2);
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
    // The codec lane pins real Chrome (playability proof needs its codecs).
    // With no override (CDP_BROWSER_BINARY or CHROME_PATH) and no Chrome
    // resolvable it pins the nonexistent sentinel so launchIsolatedBrowser
    // halts BROWSER_UNAVAILABLE naming google-chrome instead of recording
    // codec results on managed Chromium.
    if (preferRealChrome() === null && !process.env.CHROME_PATH?.trim()) {
      process.env.CDP_BROWSER_BINARY = 'google-chrome-stable';
    }
    browser = await launchIsolatedBrowser();
    const url = server.origin + '/' + urlPath.split('/').map(encodeURIComponent).join('/');
    const record = await runPlaybackProbe(browser, url, map, server.requests);
    mkdirSync(dirname(resolve(args.out)), { recursive: true });
    writeFileSync(args.out, JSON.stringify(record, null, 2) + '\n');
    process.stdout.write('probed ' + urlPath + ' -> ' + args.out + ' on ' + browser.binaryPath + '\n');
  } finally {
    if (browser) await closeBrowser(browser);
    await server.close();
  }
}

if (process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await cli(process.argv.slice(2));
}
