// Rendered capture for the finished-site review (finished-site-review plan
// D2/D3). Every route in <dist_root>/.build-origin.json's routes[] is served
// as-is (transform: null; the probe fields are the script's own evals) and
// captured at SITE_REVIEW_WIDTHS: <slug>-<width>.png plus a measured JSON that
// adds storefront evidence, action_inventory and section_surfaces in the
// screenshot visit's scroll-0 evidence (single-visit).
// The caller decides the browser: a live IsolatedBrowser from page-measure, or
// null under SITE_REVIEW_CAPTURE_STUB for deterministic test captures.
// assertSiteDistRoot is a verbatim TS port of
// dev-build-astro/scripts/lib/dist-dir.js assertDistRoot; do not drift.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { copyFile, mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { writeJsonAtomic } from "../atomic-write";
import {
  bcOk,
  capturePage,
  evalOnPage,
  readBrowserVersion,
  type IsolatedBrowser,
} from "../page-measure.mjs";
import { resolveStaticFile, serveStatic } from "../static-http.mjs";

const require = createRequire(import.meta.url);
const { openRouteVerdicts } = require("../route-verdicts/index.cjs") as typeof import("../route-verdicts/index.cjs");

export const SITE_REVIEW_WIDTHS: readonly number[] = [360, 1440];
const CAPTURE_SCHEMA_VERSION = "1.0.0";

export const DIST_ROOT_CODES = Object.freeze([
  "DIST_ROOT_MISSING",
  "DIST_ROOT_LEGACY_FLAG",
  "DIST_ROOT_NOT_FOUND",
  "DIST_ROOT_NOT_DIRECTORY",
  "DIST_ROOT_EMPTY",
  "DIST_ROOT_FOREIGN_BUILD",
]);

const BUILD_ORIGIN_FILE = ".build-origin.json";
const BUILD_PUBLISHED_FILE = ".build-published.json";

export class SiteCaptureHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "SiteCaptureHalt";
  }
}

export interface RouteCapture {
  url_path: string;
  png: string;
  measured_json: string;
  png_sha256: string;
  width: number;
}

// The prior review's verdict on a route whose captures were carried forward.
export interface PriorRouteReview {
  route: string;
  result: "pass";
  judgments: string[];
}

export type ManifestRoute =
  | { url_path: string; captures: RouteCapture[]; reused: false }
  | { url_path: string; captures: RouteCapture[]; reused: true; prior_review: PriorRouteReview };

export interface CaptureManifest {
  _schema_version: "1.0.0";
  dist_root: string;
  build_id: string;
  // sha256 over the build id, every route's route-verdicts key and every
  // capture's bytes; site-review.json copies it so a later capture can tell
  // which captures that review judged.
  capture_id: string;
  routes: ManifestRoute[];
}

// What the route-verdicts store keeps per captured route.
interface StoredCapture {
  // The capture runs holding these exact bytes: the one whose review passed
  // them and the one that last captured or carried them.
  capture_ids: string[];
  dir: string;
  captures: (RouteCapture & { json_sha256: string })[];
}

interface BuildRecord {
  build_id?: unknown;
  routes?: unknown;
}

const fail = (code: string, message: string): { error: { code: string; message: string } } => ({
  error: { code, message },
});

const readJson = (filePath: string): unknown => {
  try {
    return JSON.parse(readFileSync(filePath, "utf8"));
  } catch {
    return null;
  }
};

const readPublishedBuild = (projectPath: string): BuildRecord | null =>
  readJson(path.join(path.resolve(projectPath), BUILD_PUBLISHED_FILE)) as BuildRecord | null;

const hasAnyFile = (dir: string): boolean => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isFile()) return true;
    if (entry.isDirectory() && hasAnyFile(path.join(dir, entry.name))) return true;
  }
  return false;
};

// Verbatim port of dist-dir.js assertDistRoot: same check order, same codes,
// same message contents (received path plus expected identity).
export function assertSiteDistRoot(
  projectPath: string,
  distRoot: string,
): { distRoot: string } | { error: { code: string; message: string } } {
  const resolved = path.resolve(distRoot);
  if (!existsSync(resolved)) {
    return fail("DIST_ROOT_NOT_FOUND", resolved + " does not exist");
  }
  if (!statSync(resolved).isDirectory()) {
    return fail("DIST_ROOT_NOT_DIRECTORY", resolved + " is not a directory");
  }
  if (!hasAnyFile(resolved)) {
    return fail("DIST_ROOT_EMPTY", resolved + " contains no files");
  }

  const origin = readJson(path.join(resolved, BUILD_ORIGIN_FILE)) as BuildRecord | null;
  const published = readPublishedBuild(projectPath);
  const expected: unknown = published === null ? "no published build" : published.build_id;
  const actual: unknown = origin === null ? "no build record" : origin.build_id;
  if (expected === "no published build" || actual === "no build record" || expected !== actual) {
    return fail("DIST_ROOT_FOREIGN_BUILD", resolved + " expected build_id " + String(expected) + ", found " + String(actual));
  }
  return { distRoot: resolved };
}

// Route normalization: every published route becomes "/path" without a
// trailing slash ("/" itself keeps it), first occurrence wins.
export function readBuildOriginRoutes(distRoot: string): string[] {
  const recordPath = path.join(path.resolve(distRoot), BUILD_ORIGIN_FILE);
  const origin = readJson(recordPath) as BuildRecord | null;
  if (origin === null || !Array.isArray(origin.routes)) {
    throw new SiteCaptureHalt(
      "BUILD_ORIGIN_ROUTES_MISSING",
      `path=${recordPath}: routes not an array`,
    );
  }
  const routes: string[] = [];
  const seen = new Set<string>();
  for (const entry of origin.routes) {
    if (typeof entry !== "string") {
      throw new SiteCaptureHalt(
        "BUILD_ORIGIN_ROUTES_MISSING",
        `path=${recordPath}: route entries must be strings`,
      );
    }
    let route = entry.startsWith("/") ? entry : `/${entry}`;
    if (route.length > 1 && route.endsWith("/")) route = route.slice(0, -1);
    if (!seen.has(route)) {
      seen.add(route);
      routes.push(route);
    }
  }
  return routes;
}

// The route's stored captures, still on disk byte for byte, whose review
// (site-review.json beside the capture dir, bound by capture_id) passed it
// with no finding on the route, operator findings included.
const priorPass = (
  stored: StoredCapture,
  urlPath: string,
): { captures: StoredCapture["captures"]; review: PriorRouteReview; captureId: string } | null => {
  const review = readJson(path.join(path.dirname(stored.dir), "site-review.json"));
  if (review === null || typeof review !== "object" || Array.isArray(review)) return null;
  const record = review as { capture_id?: unknown; routes?: unknown; findings?: unknown };
  if (typeof record.capture_id !== "string" || !stored.capture_ids.includes(record.capture_id)) return null;
  if (!Array.isArray(record.routes) || !Array.isArray(record.findings)) return null;
  if ((record.findings as unknown[]).some(
    (finding): boolean => typeof finding !== "object" || finding === null || (finding as { route?: unknown }).route === urlPath,
  )) return null;
  const captureId: string = record.capture_id;
  const entry = (record.routes as unknown[]).find(
    (item): boolean => typeof item === "object" && item !== null && (item as { route?: unknown }).route === urlPath,
  ) as { result?: unknown; judgments?: unknown } | undefined;
  if (entry === undefined || entry.result !== "pass" || !Array.isArray(entry.judgments)) return null;
  const intact = stored.captures.every(
    (capture): boolean =>
      existsSync(path.join(stored.dir, capture.png))
      && existsSync(path.join(stored.dir, capture.measured_json))
      && sha256Bytes(readFileSync(path.join(stored.dir, capture.png))) === capture.png_sha256
      && sha256Bytes(readFileSync(path.join(stored.dir, capture.measured_json))) === capture.json_sha256,
  );
  return intact
    ? { captures: stored.captures, review: { route: urlPath, result: "pass", judgments: entry.judgments.map(String) }, captureId }
    : null;
};

const captureSlug = (urlPath: string): string =>
  urlPath === "/"
    ? "home"
    : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");

const sha256Bytes = (bytes: Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

// ---------------------------------------------------------------------------
// Review-evidence evals (same style as page-measure.mjs in-page expressions:
// each returns a JSON string parsed by evalOnPage). Action inventory and
// section surfaces run in the scroll-0 afterScreenshot evidence before the
// consent click (single-visit), through evalOnPage so a throw halts the
// capture exactly as the removed second visit's evals did.
// ---------------------------------------------------------------------------

// Every rendered a[href]/button with its visible label and resolved href.
const EXPR_ACTION_INVENTORY = `JSON.stringify((() => {
  const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '')
    .replace(/\\s+/g, ' ').trim().slice(0, 120);
  const items = [];
  for (const el of document.querySelectorAll('a[href], button')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') continue;
    items.push({
      tag: el.tagName.toLowerCase(),
      label: label(el),
      href: el.tagName === 'A' ? el.href : null,
      type: el.tagName === 'BUTTON' ? (el.getAttribute('type') || 'submit') : null,
    });
  }
  return items;
})())`;

// Per section[data-section]: id, computed background-color, computed color,
// bounding rect top/height (top in document coordinates, scroll-independent).
const EXPR_SECTION_SURFACES = `JSON.stringify((() => {
  return [...document.querySelectorAll('section[data-section]')].map((s) => {
    const cs = getComputedStyle(s);
    const r = s.getBoundingClientRect();
    return {
      id: s.getAttribute('data-section'),
      background_color: cs.backgroundColor,
      color: cs.color,
      top: Math.round(r.top + window.scrollY),
      height: Math.round(r.height),
    };
  });
})())`;

// ---------------------------------------------------------------------------
// Storefront evidence evals (storefront-capture leaf). Same in-page style as
// the EXPRs above. Every group reports {status: complete|incomplete, ...};
// a throw inside the page is caught by tryEval and recorded with its error.
// ---------------------------------------------------------------------------

// Scroll-0 first screen: every rendered link/button's document-coordinate
// bounds, its effective positioning (nearest fixed/sticky ancestor marks the
// action fixed/sticky), and every visible price candidate. Candidates come
// from Product/Offer JSON-LD `price` values matched numerically against a
// currency-shaped text run (source: structured-data) or the currency run
// itself (source: currency-text). None is chosen as the price.
const EXPR_FIRST_SCREEN = `JSON.stringify((() => {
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
  const actions = [];
  for (const el of document.querySelectorAll('a[href], button')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (!el.checkVisibility({ checkVisibilityCSS: true })) continue;
    const href = el.tagName === 'A' ? (() => {
      try { const u = new URL(el.href); return u.host === location.host ? u.pathname : el.href; }
      catch { return el.getAttribute('href'); } })() : null;
    actions.push({ tag: el.tagName.toLowerCase(), label: label(el),
      href,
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

// Consent/coverage state: which rendered actions have a foreign element as
// the topmost hit at their centre, plus the covering overlay's bounds and
// controls. Runs before dismissal (first_visit) and after (dismissed).
const JS_CONSENT_HELPERS = `
  const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '')
    .replace(/\\s+/g, ' ').trim().slice(0, 120);
  const coveringHit = (el) => {
    const r = el.getBoundingClientRect();
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
    const hit = document.elementFromPoint(cx, cy);
    if (hit === null || hit === el || el.contains(hit)) return null;
    return hit;
  };
  const overlayOf = (hit) => {
    let n = hit, top = hit;
    while (n && n !== document.body && n !== document.documentElement) {
      const p = getComputedStyle(n).position;
      if (p === 'fixed' || p === 'absolute') top = n;
      n = n.parentElement; }
    return top;
  };`;

const EXPR_CONSENT_STATE = `JSON.stringify((() => {
  try {
  ${JS_CONSENT_HELPERS}
  const covered = [];
  let firstHit = null;
  for (const el of document.querySelectorAll('a[href], button')) {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    const hit = coveringHit(el);
    if (hit === null) continue;
    covered.push({ tag: el.tagName.toLowerCase(), label: label(el) });
    if (firstHit === null) firstHit = hit;
  }
  const overlay = firstHit === null ? { found: false } : (() => {
    const top = overlayOf(firstHit);
    const r = top.getBoundingClientRect();
    const controls = [...top.querySelectorAll('button, a[href], [role="button"]')]
      .map((c) => ({ tag: c.tagName.toLowerCase(), label: label(c),
        marked: c.hasAttribute('data-consent-accept') }));
    return { found: true,
      bounds: { top: Math.round(r.top + window.scrollY), left: Math.round(r.left),
        width: Math.round(r.width), height: Math.round(r.height) },
      controls,
      identified: top.querySelector('[data-consent-accept]') !== null };
  })();
  return { status: 'complete', covered_actions: covered, overlay };
  } catch (measureError) {
    return { status: 'incomplete', error: String((measureError && measureError.message) || measureError) };
  }
})())`;

// Per-image evidence plus remote flags. A flag is a remote URL used by an
// img/source candidate without a bounded size: a foreign http(s) URL with
// neither a width descriptor nor a Shopify width request. A width-srcset
// image's fallback src is not requested by this browser.
const EXPR_IMAGES = `JSON.stringify((() => {
  try {
  const isUnboundedRemote = (u) => { try {
    const p = new URL(u, location.href);
    const shopify = p.hostname === 'cdn.shopify.com' || p.pathname.startsWith('/cdn/shop/');
    const bounded = shopify && /^[1-9]\\d*$/.test(p.searchParams.get('width') || '');
    return (p.protocol === 'http:' || p.protocol === 'https:') && p.host !== location.host && !bounded;
  } catch { return false; } };
  const flags = [];
  const pushFlag = (url, el, attr) => {
    if (!isUnboundedRemote(url) || flags.some((f) => f.url === url)) return;
    flags.push({ url, element: el.tagName.toLowerCase(), attr, reason: 'no-size-bound' }); };
  for (const el of document.querySelectorAll('img, source')) {
    const ss = el.getAttribute('srcset');
    const candidates = ss === null ? [] : ss.split(',').map((part) => part.trim().split(/\\s+/));
    const widthDescriptor = (descriptor) => /^[1-9]\\d*w$/.test(descriptor || '');
    for (const [url, descriptor] of candidates) {
      if (url && !widthDescriptor(descriptor)) pushFlag(url, el, 'srcset');
    }
    if (el.tagName === 'IMG' && !candidates.some(([, descriptor]) => widthDescriptor(descriptor))) {
      const src = el.getAttribute('src');
      if (src) pushFlag(src, el, 'src');
    }
  }
  const perf = new Map();
  for (const e of performance.getEntriesByType('resource')) {
    if (e.initiatorType === 'img') {
      perf.set(e.name, e.transferSize || e.encodedBodySize || 0);
    }
  }
  const dpr = window.devicePixelRatio;
  const toLocal = (u) => { try {
    const p = new URL(u, location.href);
    return p.host === location.host ? p.pathname : u;
  } catch { return u; } };
  const items = [...document.querySelectorAll('img')].map((img) => {
    const r = img.getBoundingClientRect();
    const renderedW = Math.round(r.width);
    const natW = img.naturalWidth;
    const loaded = img.complete && natW > 0;
    const cur = toLocal(img.currentSrc || '');
    const entry = perf.get(img.currentSrc || '');
    return {
      src: img.getAttribute('src'),
      current_src: cur,
      natural_width: natW, natural_height: img.naturalHeight,
      rendered_width: renderedW, rendered_height: Math.round(r.height),
      srcset: img.getAttribute('srcset'), sizes: img.getAttribute('sizes'),
      loading: img.getAttribute('loading'), fetchpriority: img.getAttribute('fetchpriority'),
      dpr, loaded,
      state: loaded ? 'loaded' : 'unobserved',
      bytes: entry !== undefined && entry > 0 ? entry : 'unavailable',
      oversized_pointer: loaded && renderedW > 0 && natW > 2 * renderedW,
      pointer_dimensions: { natural_width: natW, rendered_width: renderedW },
    };
  });
  return { status: 'complete', items, flags };
  } catch (measureError) {
    return { status: 'incomplete', error: String((measureError && measureError.message) || measureError) };
  }
})())`;

// Card evidence: one representative per structural signature (ordered child
// tags + link topology + interactive-descendant count; no class names).
// Candidates are the innermost card-shapes (img + heading/text + interactive),
// grown outward while the parent is a single-candidate card shape (keeps a
// sibling control inside the card) and never past main/body. One eval does
// the whole pass: scrollIntoView per representative, elementFromPoint at
// photo and title centres, owning-anchor via closest('a[href]'), no clicks.
const EXPR_CARDS = `JSON.stringify((() => {
  try {
  const textHash = (s) => { let h = 5381;
    for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'h' + (h >>> 0).toString(16); };
  const pageState = () => ({ location_href: location.href, scroll_y: Math.round(window.scrollY),
    body_child_count: document.body.children.length,
    body_text_hash: textHash(document.body ? document.body.innerText : '') });
  const label = (el) => (el.innerText || el.value || el.getAttribute('aria-label') || '')
    .replace(/\\s+/g, ' ').trim().slice(0, 120);
  const hasText = (el) => [...el.querySelectorAll('h1,h2,h3,h4,h5,h6,p,figcaption,span,li,td')]
    .some((t) => (t.textContent || '').trim().length > 0);
  const isCard = (el) => el.querySelector('img') !== null && hasText(el)
    && (el.tagName === 'A'
      || el.querySelector('a[href], button, input, select, [role="button"]') !== null);
  const inner = [...document.body.querySelectorAll('*')].filter((el) =>
    isCard(el) && ![...el.querySelectorAll('*')].some(isCard));
  const candidates = inner.map((el) => {
    let card = el;
    let p = el.parentElement;
    while (p && !['MAIN', 'BODY', 'HTML'].includes(p.tagName) && isCard(p)
        && inner.filter((o) => p.contains(o)).length === 1) {
      card = p;
      p = p.parentElement;
    }
    return card;
  });
  const covers = (a, card) => {
    if (a === card) return true;
    const ar = a.getBoundingClientRect(); const cr = card.getBoundingClientRect();
    if (ar.width >= cr.width * 0.9 && ar.height >= cr.height * 0.9) return true;
    const after = getComputedStyle(a, '::after');
    return after.position === 'absolute' && after.content !== 'none'
      && after.top === '0px' && after.right === '0px' && after.bottom === '0px' && after.left === '0px';
  };
  const linkOf = (card) => {
    if (card.tagName === 'A') return card;
    const anchors = [...card.querySelectorAll('a[href]')];
    return anchors.find((a) => a.querySelector('img') || a.querySelector('h1,h2,h3,h4,h5,h6'))
      || anchors.find((a) => covers(a, card)) || anchors[0] || null;
  };
  const sig = (card) => {
    const parts = [card.tagName.toLowerCase()];
    for (const c of card.children) parts.push(c.tagName.toLowerCase());
    const anchors = card.tagName === 'A' ? [card]
      : [...card.querySelectorAll('a[href]')];
    const topo = anchors.map((a) => {
      if (a === card) return 'root';
      if (a.querySelector('img')) return 'wrap-img';
      return covers(a, card) ? 'covers' : 'inner';
    }).sort().join(',');
    const btns = card.querySelectorAll('button,[role="button"],input,select,textarea').length;
    return parts.join('>') + '|links:' + (topo || 'none') + '|btns:' + btns;
  };
  const owningAnchor = (hit) => {
    const a = hit && hit.closest ? hit.closest('a[href]') : null;
    if (!a) return null;
    try { const u = new URL(a.href); return u.host === location.host ? u.pathname : a.href; }
    catch { return a.getAttribute('href'); }
  };
  const hitAt = (r) => {
    const cx = Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1);
    const cy = Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1);
    if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return { point: null, hit: null };
    return { point: { x: Math.round(cx), y: Math.round(cy) }, hit: document.elementFromPoint(cx, cy) };
  };
  const seenSig = new Set();
  const candidateSet = new Set(candidates);
  const items = [];
  const before = pageState();
  for (const card of candidates) {
    const signature = sig(card);
    if (seenSig.has(signature)) continue;
    seenSig.add(signature);
    const beforeRect = card.getBoundingClientRect();
    const wasVisible = beforeRect.top >= 0 && beforeRect.bottom <= window.innerHeight
      && beforeRect.left >= 0 && beforeRect.right <= window.innerWidth;
    card.scrollIntoView({ block: 'center' });
    const rect = card.getBoundingClientRect();
    const img = card.querySelector('img');
    const title = card.querySelector('h1,h2,h3,h4,h5,h6,figcaption');
    const linkEl = linkOf(card);
    const link = linkEl ? owningAnchor(linkEl) : null;
    const obstructionOf = (hit) => {
      let n = hit;
      while (n && n !== card) {
        const p = getComputedStyle(n).position;
        if ((p === 'fixed' || p === 'sticky') && !card.contains(n)) {
          return { tag: n.tagName.toLowerCase(), position: p };
        }
        n = n.parentElement;
      }
      return null;
    };
    const pointOf = (el) => {
      if (!el) return { point: null, hit: null, owning_anchor: null, obstruction: null, pointer: false };
      const { point, hit } = hitAt(el.getBoundingClientRect());
      if (!hit) return { point, hit: null, owning_anchor: null, obstruction: null, pointer: false };
      const obstruction = obstructionOf(hit);
      let nearest = null; let n = hit;
      while (n) { if (candidateSet.has(n)) { nearest = n; break; } n = n.parentElement; }
      return { point, hit: hit.tagName.toLowerCase(), owning_anchor: owningAnchor(hit),
        obstruction, pointer: nearest !== card };
    };
    const interactive = 'button,[role="button"],input,select,textarea,a[href]';
    const other = [...card.querySelectorAll('button,[role="button"],input,select,textarea')]
      .filter((c) => c !== linkEl)
      .map((c) => ({ tag: c.tagName.toLowerCase(), label: label(c), ...pointOf(c) }));
    const anchorsNested = (card.tagName === 'A' ? [] : [...card.querySelectorAll('a[href]')])
      .filter((a) => a.querySelector('a[href],button,input,select,textarea,[role="button"]'))
      .map((a) => ({ href: owningAnchor(a), interactive_descendants: a.querySelectorAll('a[href],button,input,select,textarea,[role="button"]').length }));
    items.push({ signature, link,
      bounds: { top: Math.round(rect.top + window.scrollY), left: Math.round(rect.left + window.scrollX),
        width: Math.round(rect.width), height: Math.round(rect.height) },
      scrolled_into_view: !wasVisible,
      photo_point: pointOf(img),
      title_point: pointOf(title),
      other_controls: other,
      anchors_with_interactive_descendants: anchorsNested,
      states_not_exercised: ['hover', 'focus', 'active', 'click'],
    });
  }
  return { status: 'complete', clicks_sent: [],
    page_state_before: before, page_state_after: pageState(), items };
  } catch (measureError) {
    return { status: 'incomplete', error: String((measureError && measureError.message) || measureError) };
  }
})())`;

interface EvidenceGroup {
  status: string;
  error?: string;
  [key: string]: unknown;
}

// evalOnPage for evidence groups: transport or in-page failures land as
// incomplete evidence with the error, never as empty evidence.
const tryEval = async (
  browser: IsolatedBrowser,
  target: string,
  expr: string,
): Promise<EvidenceGroup> => {
  try {
    const value = (await evalOnPage(browser, target, expr)) as EvidenceGroup;
    return typeof value === "object" && value !== null ? value : { status: "incomplete", error: "eval returned non-object" };
  } catch (error) {
    return { status: "incomplete", error: error instanceof Error ? error.message : String(error) };
  }
};

const stubMeasuredJson = (
  urlPath: string,
  width: number,
): Record<string, unknown> => ({
  url_path: urlPath,
  width,
  overflow_x_px: 0,
  console_errors: [],
  request_hosts: ["127.0.0.1"],
  failed_requests: [],
  fonts_rendered: { status: "loaded", fonts: [] },
  focus_order: [],
  contrast_pairs: [],
  reduced_motion_visibility: { hidden_count: 0, newly_hidden: [] },
  js_off_visibility: { text_chars: 0, text_chars_delta: 0 },
  motion_observed: [],
  root_absolute_refs: [],
  structure_signature: { section_order: [], sections: [] },
  action_inventory: [],
  section_surfaces: [],
  first_screen: { status: "stub", scroll_y: 0, actions: [], price_candidates: [] },
  consent: { status: "stub", overlay: { found: false }, measurements: { first_visit: null, dismissed: null }, clicked: null, hidden_by_capture: false },
  images: { status: "stub", items: [] },
  image_flags: [],
  cards: { status: "stub", clicks_sent: [], items: [] },
  timings: { core_ms: 0, evidence_ms: 0 },
  stub: true,
});

// One opaque 1x1 PNG so hash bindings behave identically to real captures.
const STUB_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

// Scroll-0 evidence for capturePage's afterScreenshot hook: action inventory
// and section surfaces (evalOnPage, a throw halts the capture), then
// first-screen positions, consent state (with the single permitted click on
// a positively identified data-consent-accept control when an overlay covers
// an action), and per-image evidence, all before the focus-order Tab-walk
// can scroll.
const routeScrollEvidence = async (
  browser: IsolatedBrowser,
  target: string,
): Promise<Record<string, unknown>> => {
  const actionInventory = await evalOnPage(browser, target, EXPR_ACTION_INVENTORY);
  const sectionSurfaces = await evalOnPage(browser, target, EXPR_SECTION_SURFACES);
  const firstScreen = await tryEval(browser, target, EXPR_FIRST_SCREEN);
  const firstVisit = await tryEval(browser, target, EXPR_CONSENT_STATE);
  const overlay =
    typeof firstVisit.overlay === "object" && firstVisit.overlay !== null
      ? (firstVisit.overlay as Record<string, unknown>)
      : { found: false };
  let clicked: string | null = null;
  let dismissed: EvidenceGroup | null = null;
  let clickError: string | null = null;
  if (overlay.found === true && overlay.identified === true) {
    clicked = "[data-consent-accept]";
    try {
      await bcOk(browser.runtimeDir, ["click", target, clicked]);
    } catch (error) {
      clickError = error instanceof Error ? error.message : String(error);
    }
    if (clickError === null) dismissed = await tryEval(browser, target, EXPR_CONSENT_STATE);
  }
  const imageResult = await tryEval(browser, target, EXPR_IMAGES);
  const { flags, ...images } = imageResult;
  return {
    action_inventory: actionInventory,
    section_surfaces: sectionSurfaces,
    first_screen: firstScreen,
    consent: {
      status: clickError === null && firstVisit.status === "complete" && (dismissed === null || dismissed.status === "complete")
        ? "complete"
        : "incomplete",
      ...(clickError === null ? {} : { error: clickError }),
      overlay,
      covered_actions: firstVisit.covered_actions ?? [],
      measurements: { first_visit: firstVisit, dismissed },
      clicked,
      // The banner is never hidden by the capture; dismissal goes through the
      // page's own accept control only.
      hidden_by_capture: false,
    },
    images,
    image_flags: Array.isArray(flags) ? flags : [],
  };
};

// Card evidence for capturePage's beforeScriptOff hook: scrollIntoView per
// representative card and elementFromPoint hit tests only; no op sends a
// click, so nothing navigates and no cart or purchase control is exercised.
const routeCardEvidence = async (
  browser: IsolatedBrowser,
  target: string,
): Promise<Record<string, unknown>> => ({
  cards: await tryEval(browser, target, EXPR_CARDS),
});

/**
 * Serve distRoot (final built bytes, transform null), capture every published
 * route at SITE_REVIEW_WIDTHS, write capture-manifest.json into outDir and
 * return it. browser === null selects the deterministic stub path.
 * A route whose HTML, shared dist outputs, capture code and dependsOn (the
 * design inputs it is judged against) are unchanged since a review passed it
 * keeps those captures (reused: true, with that review's verdict).
 */
export const captureFinishedSite = async (opts: {
  distRoot: string;
  projectPath: string;
  outDir: string;
  browser: IsolatedBrowser | null;
  dependsOn: string[];
  measureCards?: boolean;
}): Promise<CaptureManifest> => {
  const check = assertSiteDistRoot(opts.projectPath, opts.distRoot);
  if ("error" in check) {
    throw new SiteCaptureHalt(check.error.code, check.error.message);
  }
  const distRoot = check.distRoot;
  const origin = readJson(path.join(distRoot, BUILD_ORIGIN_FILE)) as BuildRecord;
  const buildId = String(origin.build_id);
  const routes = readBuildOriginRoutes(distRoot);

  await mkdir(opts.outDir, { recursive: true });
  for (const urlPath of routes) {
    const file: string | null = resolveStaticFile(distRoot, urlPath);
    if (file === null) {
      throw new SiteCaptureHalt(
        "ROUTE_FILE_MISSING",
        `url_path=${urlPath} dist_root=${distRoot}`,
      );
    }
  }

  const measureCards = opts.measureCards !== false;
  const outDir = path.resolve(opts.outDir);
  // A route keeps its stored captures while its served HTML file, the shared
  // dist outputs, the capture code and the design inputs it is judged
  // against are unchanged since a review passed it. The key names the served
  // file, so /404 and /404.html both bind 404.html.
  const htmlRel = (urlPath: string): string =>
    path.relative(distRoot, resolveStaticFile(distRoot, urlPath) as string).split(path.sep).join("/");
  const verdicts = openRouteVerdicts<StoredCapture>({
    checker: "site-capture",
    projectPath: opts.projectPath,
    distRoot,
    dependsOn: [
      import.meta.path,
      require.resolve("../page-measure.mjs"),
      require.resolve("../static-http.mjs"),
      require.resolve("../browser-owner/index.mjs"),
      require.resolve("../browser-owner/reaper.mjs"),
      path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "integrations", "lens", "mockup-types.ts"),
      ...opts.dependsOn,
    ],
    settings: {
      widths: SITE_REVIEW_WIDTHS,
      measureCards,
      browser: opts.browser === null ? "stub" : {
        launcher: await realpath(opts.browser.binaryPath),
        version: await readBrowserVersion(opts.browser),
      },
    },
  });
  const carried = new Map<string, { captures: StoredCapture["captures"]; review: PriorRouteReview; captureId: string }>();
  for (const urlPath of routes) {
    const stored = verdicts.reused(htmlRel(urlPath));
    const prior = stored === undefined || stored === null ? null : priorPass(stored, urlPath);
    if (prior === null) continue;
    for (const capture of prior.captures) {
      for (const name of [capture.png, capture.measured_json]) {
        const from = path.join(stored!.dir, name);
        const to = path.join(outDir, name);
        if (from !== to) await copyFile(from, to);
      }
    }
    carried.set(urlPath, prior);
  }
  const toCapture = routes.filter((urlPath) => !carried.has(urlPath));
  const captured = new Map<string, RouteCapture[]>();

  if (opts.browser === null) {
    // SITE_REVIEW_CAPTURE_STUB: deterministic captures, no browser.
    for (const urlPath of toCapture) {
      const slug = captureSlug(urlPath);
      const captures: RouteCapture[] = [];
      for (const width of SITE_REVIEW_WIDTHS) {
        const png = `${slug}-${width}.png`;
        const measuredJson = `${slug}-${width}.json`;
        await writeFile(path.join(opts.outDir, png), STUB_PNG);
        await writeFile(
          path.join(opts.outDir, measuredJson),
          `${JSON.stringify(stubMeasuredJson(urlPath, width), null, 2)}\n`,
        );
        captures.push({
          url_path: urlPath,
          png,
          measured_json: measuredJson,
          png_sha256: sha256Bytes(STUB_PNG),
          width,
        });
      }
      captured.set(urlPath, captures);
    }
  } else {
    const browser = opts.browser;
    const server = await serveStatic(distRoot, null);
    try {
      for (const urlPath of toCapture) {
        const slug = captureSlug(urlPath);
        const captures: RouteCapture[] = [];
        for (const width of SITE_REVIEW_WIDTHS) {
          const png = `${slug}-${width}.png`;
          const measuredJson = `${slug}-${width}.json`;
          const pngPath = path.join(opts.outDir, png);
          const url = `${server.origin}${urlPath}`;
          // server.requests accumulates across the run: this capture's
          // failures are the delta since it started, minus the route itself
          // (a captured 404 page is not a failed subresource).
          const requestsBefore = server.requests.length;
          const serverFailed = (): string[] =>
            server.requests
              .slice(requestsBefore)
              .filter(
                (request) => request.status >= 400 && request.path !== urlPath,
              )
              .map((request) => request.path)
              .sort();
          const measured = await capturePage(browser, url, width, pngPath, {
            afterScreenshot: routeScrollEvidence,
            ...(measureCards === false
              ? {}
              : { beforeScriptOff: routeCardEvidence }),
          });
          const merged = {
            ...measured,
            ...(measureCards === false ? { cards: { status: "skipped", clicks_sent: [], items: [] } } : {}),
            url_path: urlPath,
            width,
            failed_requests: [
              ...new Set([...measured.failed_requests, ...serverFailed()]),
            ].sort(),
          };
          await writeFile(
            path.join(opts.outDir, measuredJson),
            `${JSON.stringify(merged, null, 2)}\n`,
          );
          captures.push({
            url_path: urlPath,
            png,
            measured_json: measuredJson,
            png_sha256: sha256Bytes(await readFile(pngPath)),
            width,
          });
        }
        captured.set(urlPath, captures);
      }
    } finally {
      await server.close();
    }
  }

  const manifestRoutes: ManifestRoute[] = routes.map((urlPath): ManifestRoute => {
    const prior = carried.get(urlPath);
    return prior === undefined
      ? { url_path: urlPath, captures: captured.get(urlPath) as RouteCapture[], reused: false }
      : {
        url_path: urlPath,
        captures: prior.captures.map(({ json_sha256: _json, ...capture }) => capture),
        reused: true,
        prior_review: prior.review,
      };
  });
  const withJsonHashes = async (captures: RouteCapture[]): Promise<StoredCapture["captures"]> =>
    Promise.all(captures.map(async (capture) => ({
      ...capture,
      json_sha256: sha256Bytes(await readFile(path.join(outDir, capture.measured_json))),
    })));
  const stored = new Map<string, StoredCapture["captures"]>();
  for (const route of manifestRoutes) stored.set(route.url_path, await withJsonHashes(route.captures));
  // Every route's pre-measurement key is hashed so a checklist, design input,
  // checker code or settings change mints a new id and no earlier review
  // binds (C2).
  const captureId = createHash("sha256")
    .update(buildId + "\n" + routes.map((urlPath) => htmlRel(urlPath) + "=" + verdicts.key(htmlRel(urlPath))).join("\n")
      + "\n" + [...stored.values()].flat()
      .map((capture) => capture.png + ":" + capture.png_sha256 + ":" + capture.json_sha256).join("\n"))
    .digest("hex");
  for (const [urlPath, captures] of stored) {
    const reviewed = carried.get(urlPath)?.captureId;
    verdicts.pass(htmlRel(urlPath), {
      capture_ids: reviewed === undefined ? [captureId] : [reviewed, captureId],
      dir: outDir,
      captures,
    });
  }
  verdicts.save();

  const manifest: CaptureManifest = {
    _schema_version: CAPTURE_SCHEMA_VERSION,
    dist_root: distRoot,
    build_id: buildId,
    capture_id: captureId,
    routes: manifestRoutes,
  };
  await writeJsonAtomic(
    path.join(outDir, "capture-manifest.json"),
    manifest,
    {
      type: "object",
      required: ["_schema_version", "dist_root", "build_id", "capture_id", "routes"],
      properties: {
        _schema_version: { const: CAPTURE_SCHEMA_VERSION },
        dist_root: { type: "string", minLength: 1 },
        build_id: { type: "string", minLength: 1 },
        capture_id: { type: "string", minLength: 64 },
        routes: { type: "array" },
      },
    },
  );
  return manifest;
};
