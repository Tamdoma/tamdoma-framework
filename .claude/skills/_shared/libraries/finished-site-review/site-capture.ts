// Rendered capture for the finished-site review (finished-site-review plan
// D2/D3; review-capture-by-unit). Every route in
// <dist_root>/.build-origin.json's routes[] gets a light 360 structural
// measurement; a script picks the looked-at pages (per page file with 2+
// routes and per (page file, composition template) pair the smallest member
// set showing every (section, declared state) pair in structure_signature,
// every custom and status page, every member whose first_screen.actions
// bounds leave the 360 viewport), and only those capture fully at 360 and
// 1440 as full-page
// scrolled tiles <slug>-<w>-tile-NN.png plus a measured JSON that adds
// storefront evidence, action_inventory and section_surfaces in the
// screenshot visit's scroll-0 evidence (single-visit). Looping
// document-timeline animations are held at SITE_REVIEW_ANIM_HOLD_MS before
// each screenshot; same-origin URLs record origin-relative.
// A looked-at page carries (reused: true, prior_review + prior_findings)
// when its render key — tile hashes plus the REVIEW_EVIDENCE_FIELDS pick of
// both measured JSONs plus the judging inputs — matches the previous run's
// bound manifest/review pair found beside outDir's parent.
// The caller decides the browser: a live IsolatedBrowser from page-measure, or
// null under SITE_REVIEW_CAPTURE_STUB for deterministic test captures.
// assertSiteDistRoot is a verbatim TS port of
// dev-build-astro/scripts/lib/dist-dir.js assertDistRoot; do not drift.

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { mkdir, readFile, realpath, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { writeJsonAtomic } from "../atomic-write";
import {
  bcOk,
  capturePage,
  closeCaseBrowser,
  evalOnPage,
  EXPR_FIRST_SCREEN,
  measurePageLight,
  openCaseBrowser,
  readBrowserVersion,
  type IsolatedBrowser,
  type LightAction,
  type LightMeasurement,
} from "../page-measure.mjs";
import { resolveStaticFile, serveStatic } from "../static-http.mjs";
import { normalizeRoute, readPageMap, type PageMapEntry } from "../page-map/index.js";

const require = createRequire(import.meta.url);
const { dependsOnHash } = require("../route-verdicts/index.cjs") as typeof import("../route-verdicts/index.cjs");
const resolver = require("../../../dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js") as {
  routeFileFor(entry: PageMapEntry): { file?: string; finding?: string };
  routeFamilies(entries: PageMapEntry[], templateCompositions: unknown[]): Map<string, unknown[]>;
  templateEntries(entries: PageMapEntry[], composition: { pages?: string[] }): PageMapEntry[];
  loadCompositions(compositionMapsPath: string): {
    custom: { name: string; composition?: { page?: string; sections?: unknown[] }; finding?: string }[];
    templates: { name: string; composition?: { templateType?: string; pages?: string[] }; finding?: string }[];
  };
};

export const SITE_REVIEW_WIDTHS: readonly number[] = [360, 1440];
// The one stated time at which a looping document-timeline animation is held
// for screenshots and the light pass: mid-cycle for any standard period, the
// element visible.
export const SITE_REVIEW_ANIM_HOLD_MS = 500;
const CAPTURE_SCHEMA_VERSION = "1.1.0";

// The measured-JSON fields Step 2's judgment table names as evidence; the
// render key hashes exactly this pick of both width JSONs. review-findings-
// by-cause reads this export; finished-site-review.md Step 1 cites it.
export const REVIEW_EVIDENCE_FIELDS: readonly string[] = [
  "structure_signature",
  "action_inventory",
  "section_surfaces",
  "first_screen",
  "consent",
  "images",
  "image_flags",
  "cards",
];

export { type LightMeasurement };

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
const PAGE_MAP_FILE = ".page-map.json";
const CAPTURE_MANIFEST_FILE = "capture-manifest.json";
const SITE_REVIEW_FILE = "site-review.json";
const MAX_TILES = 50;

export class SiteCaptureHalt extends Error {
  constructor(
    public readonly code: string,
    detail: string,
  ) {
    super(`HALT: ${code}: ${detail}`);
    this.name = "SiteCaptureHalt";
  }
}

export interface RouteTile {
  png: string;
  png_sha256: string;
  scroll_y: number;
}

export interface RouteCapture {
  url_path: string;
  png: string;
  measured_json: string;
  png_sha256: string;
  width: number;
  tiles: RouteTile[];
}

// The prior review's verdict on a carried route plus every prior finding
// naming it (route or routes[]), copied verbatim.
export interface PriorRouteReview {
  route: string;
  result: string;
  judgments: string[];
}

export interface ManifestRoute {
  url_path: string;
  selection: string[];
  render_key: string;
  captures: RouteCapture[];
  reused: boolean;
  prior_review?: PriorRouteReview;
  prior_findings?: unknown[];
}

export interface CaptureManifest {
  _schema_version: "1.1.0";
  dist_root: string;
  build_id: string;
  // sha256 over the build id and every looked-at route's render key; the
  // judging inputs ride inside each render key.
  capture_id: string;
  // Published route count including unselected (light-only) routes.
  total_routes: number;
  // The looked-at routes only.
  routes: ManifestRoute[];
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

const captureSlug = (urlPath: string): string =>
  urlPath === "/"
    ? "home"
    : urlPath.slice(1).replace(/\.html$/, "").replace(/\//g, "-");

const sha256Bytes = (bytes: Buffer): string =>
  createHash("sha256").update(bytes).digest("hex");

const tileName = (slug: string, width: number, index: number): string =>
  `${slug}-${width}-tile-${String(index).padStart(2, "0")}.png`;

// ---------------------------------------------------------------------------
// Review-evidence evals (same style as page-measure.mjs in-page expressions:
// each returns a JSON string parsed by evalOnPage). Action inventory and
// section surfaces run in the scroll-0 afterScreenshot evidence before the
// consent click (single-visit), through evalOnPage so a throw halts the
// capture exactly as the removed second visit's evals did.
// ---------------------------------------------------------------------------

// Every rendered a[href]/button with its visible label and resolved href.
// review-capture-by-unit: same-origin hrefs record origin-relative so the
// served host's port never enters a capture.
const EXPR_ACTION_INVENTORY = `JSON.stringify((() => {
  const toLocal = (u) => { try {
    const p = new URL(u, location.href);
    return p.origin === location.origin ? p.pathname + p.search + p.hash : u;
  } catch { return u; } };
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
      href: el.tagName === 'A' ? toLocal(el.href) : null,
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
  const acceptVisible = [...document.querySelectorAll('[data-consent-accept]')]
    .some((el) => el.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }));
  return { status: 'complete', covered_actions: covered, overlay, accept_visible: acceptVisible };
  } catch (measureError) {
    return { status: 'incomplete', error: String((measureError && measureError.message) || measureError) };
  }
})())`;

// Centre of the first visible marked accept control, for a click_xy tap:
// blepsis `click` takes the first selector match, which may be the hidden
// duplicate this capture must pass over.
const EXPR_CONSENT_ACCEPT_POINT = `JSON.stringify((() => {
  const el = [...document.querySelectorAll('[data-consent-accept]')]
    .find((c) => c.checkVisibility({ checkVisibilityCSS: true, checkOpacity: true }));
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { x: Math.round(Math.min(Math.max(r.left + r.width / 2, 0), window.innerWidth - 1)),
    y: Math.round(Math.min(Math.max(r.top + r.height / 2, 0), window.innerHeight - 1)) };
})())`;

// Per-image evidence plus remote flags. A flag is a remote URL used by an
// img/source candidate without a bounded size: a foreign http(s) URL with
// neither a width descriptor nor a Shopify width request. A width-srcset
// image's fallback src is not requested by this browser. review-capture-by-
// unit: src/srcset record origin-relative through the same toLocal.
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
    const srcAttr = img.getAttribute('src');
    const ssAttr = img.getAttribute('srcset');
    return {
      src: srcAttr === null ? null : toLocal(srcAttr),
      current_src: cur,
      natural_width: natW, natural_height: img.naturalHeight,
      rendered_width: renderedW, rendered_height: Math.round(r.height),
      srcset: ssAttr === null ? null : ssAttr.split(',').map((part) => {
        const bits = part.trim().split(/\\s+/);
        return bits.length > 1 ? toLocal(bits[0]) + ' ' + bits.slice(1).join(' ') : toLocal(bits[0]);
      }).join(', '),
      sizes: img.getAttribute('sizes'),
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
// review-capture-by-unit: location_href records origin-relative.
const EXPR_CARDS = `JSON.stringify((() => {
  try {
  const textHash = (s) => { let h = 5381;
    for (let i = 0; i < s.length; i += 1) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return 'h' + (h >>> 0).toString(16); };
  const pageState = () => ({ location_href: location.pathname + location.search, scroll_y: Math.round(window.scrollY),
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

// ---------------------------------------------------------------------------
// Selection: the light pass, page-file grouping and the per-unit cover.
// ---------------------------------------------------------------------------

interface RouteInfo {
  urlPath: string;
  entry: PageMapEntry | null;
  file: string | null; // the entry's single src/pages source, null when unresolvable
  unitMember: boolean; // belongs to at least one (file, template) unit
  light: LightMeasurement;
}

// The deterministic light answer for the stub path; injected light feeds its
// structure_signature/first_screen so a prior run's recorded JSON can be
// compared against the same values.
const stubLight = (): LightMeasurement => ({
  structure_signature: { section_order: [], sections: [] },
  overflow_x_px: 0,
  first_screen: { status: "stub", scroll_y: 0, vw: 360, vh: 800, actions: [] },
});

// The part of first_screen the tie-break compares (status and price
// candidates are judgment evidence, not selection evidence).
const lightKey = (light: LightMeasurement): string =>
  JSON.stringify({
    structure_signature: light.structure_signature ?? null,
    overflow_x_px: light.overflow_x_px ?? null,
    first_screen: light.first_screen === null || typeof light.first_screen !== "object"
      ? null
      : {
          scroll_y: light.first_screen.scroll_y ?? null,
          vw: light.first_screen.vw ?? null,
          vh: light.first_screen.vh ?? null,
          actions: light.first_screen.actions ?? [],
        },
  });

// The prior run's recorded light for a route: its <slug>-360.json inside the
// prior capture dir, reduced to the light key. Stale or missing fields read
// as a changed measurement.
const priorLightKey = (priorDir: string, urlPath: string): string | null => {
  const measured = readJson(path.join(priorDir, `${captureSlug(urlPath)}-360.json`)) as
    | { structure_signature?: unknown; overflow_x_px?: unknown; first_screen?: { scroll_y?: unknown; vw?: unknown; vh?: unknown; actions?: unknown } }
    | null;
  if (measured === null || measured.structure_signature === undefined) return null;
  const fs = measured.first_screen;
  return JSON.stringify({
    structure_signature: measured.structure_signature,
    overflow_x_px: measured.overflow_x_px ?? null,
    first_screen: fs === null || typeof fs !== "object"
      ? null
      : { scroll_y: fs.scroll_y ?? null, vw: fs.vw ?? null, vh: fs.vh ?? null, actions: fs.actions ?? [] },
  });
};

interface PriorRun {
  dir: string;
  manifest: {
    capture_id?: string;
    routes?: { url_path?: string; render_key?: string }[];
  };
  review: {
    capture_id?: string;
    routes?: { route?: string; result?: string; judgments?: unknown }[];
    findings?: unknown[];
  };
  mtime: number;
}

// The previous run's bound manifest+review pair. Candidates: outDir's parent
// dir and each of its siblings, checked at both R/capture-manifest.json +
// R/site-review.json (a run whose outDir is R) and R/capture/capture-
// manifest.json + R/site-review.json (the gate's site-review layout). The
// newest manifest whose bound review's capture_id matches wins; unbound or
// unreadable candidates skip.
const findPriorRun = (outDir: string): PriorRun | null => {
  const resolvedOut = path.resolve(outDir);
  const parent = path.dirname(resolvedOut);
  const grandparent = path.dirname(parent);
  const candidates: { manifestPath: string; reviewPath: string; dir: string }[] = [];
  for (const runDir of [parent, ...readdirSync(grandparent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(grandparent, entry.name))]) {
    candidates.push(
      { manifestPath: path.join(runDir, CAPTURE_MANIFEST_FILE), reviewPath: path.join(runDir, SITE_REVIEW_FILE), dir: runDir },
      { manifestPath: path.join(runDir, "capture", CAPTURE_MANIFEST_FILE), reviewPath: path.join(runDir, SITE_REVIEW_FILE), dir: path.join(runDir, "capture") },
    );
  }
  let best: PriorRun | null = null;
  for (const candidate of candidates) {
    const manifest = readJson(candidate.manifestPath) as PriorRun["manifest"] | null;
    const review = readJson(candidate.reviewPath) as PriorRun["review"] | null;
    if (manifest === null || review === null) continue;
    if (typeof manifest.capture_id !== "string" || manifest.capture_id !== review.capture_id) continue;
    let mtime = 0;
    try {
      mtime = statSync(candidate.manifestPath).mtimeMs;
    } catch {
      continue;
    }
    if (best === null || mtime > best.mtime) {
      best = { dir: candidate.dir, manifest, review, mtime };
    }
  }
  return best;
};

// Minimal cover of a unit's members by (section, declared state) pair:
// k <= 2 by exhaustive subset enumeration, k >= 3 greedy max-gain (ponytail:
// every Buffalo pair needs at most 2; greedy still returns a member on an
// empty union so a >=2-route file always gets a look). Ordering: members the
// prior run looked at with an unchanged light first, then route path.
const minimalCover = (
  members: RouteInfo[],
  preferred: Set<string>,
): RouteInfo[] => {
  const ordered = [...members].sort((a, b) => {
    const pa = preferred.has(a.urlPath) ? 0 : 1;
    const pb = preferred.has(b.urlPath) ? 0 : 1;
    return pa - pb || a.urlPath.localeCompare(b.urlPath);
  });
  const namesOf = (route: RouteInfo): Set<string> =>
    new Set(
      (route.light.structure_signature?.sections ?? [])
        .map((section: { section: string | null; state?: string } | null): string | null =>
          typeof section?.section !== "string"
            ? null
            : typeof section.state === "string" && section.state !== ""
              ? section.section + "\n" + section.state
              : section.section,
        )
        .filter((name): name is string => name !== null),
    );
  const union = new Set<string>();
  for (const member of ordered) for (const name of namesOf(member)) union.add(name);
  if (ordered.length === 0) return [];
  const undominated = ordered.filter(
    (member) =>
      !ordered.some((other) => {
        if (other === member) return false;
        const mine = namesOf(member);
        const theirs = namesOf(other);
        if (theirs.size <= mine.size) return false;
        return [...mine].every((name) => theirs.has(name));
      }),
  );
  const covers = (subset: RouteInfo[]): boolean => {
    const seen = new Set<string>();
    for (const member of subset) for (const name of namesOf(member)) seen.add(name);
    return seen.size === union.size;
  };
  for (let k = 1; k <= Math.min(2, undominated.length); k += 1) {
    const combo: RouteInfo[] = [];
    let found: RouteInfo[] | null = null;
    const walk = (start: number): void => {
      if (found !== null) return;
      if (combo.length === k) {
        if (covers(combo)) found = [...combo];
        return;
      }
      for (let i = start; i < undominated.length; i += 1) {
        combo.push(undominated[i]);
        walk(i + 1);
        combo.pop();
      }
    };
    walk(0);
    if (found !== null) return found;
  }
  // Greedy max-gain with the same ordering for k >= 3.
  const picked: RouteInfo[] = [];
  const covered = new Set<string>();
  while (covered.size < union.size || picked.length === 0) {
    let bestMember: RouteInfo | null = null;
    let bestGain = -1;
    for (const member of undominated) {
      if (picked.includes(member)) continue;
      const gain = [...namesOf(member)].filter((name) => !covered.has(name)).length;
      if (gain > bestGain) {
        bestGain = gain;
        bestMember = member;
      }
    }
    if (bestMember === null) break;
    picked.push(bestMember);
    for (const name of namesOf(bestMember)) covered.add(name);
  }
  return picked;
};

// first_screen.actions bounds outside the light viewport (D3): left below 0
// or right above the recorded viewport width.
const actionOutOfBounds = (light: LightMeasurement): boolean => {
  const fs = light.first_screen;
  if (fs === null || typeof fs !== "object" || !Array.isArray(fs.actions)) return false;
  const vw = typeof fs.vw === "number" ? fs.vw : 360;
  return fs.actions.some(
    (action: LightAction) =>
      action.bounds !== null &&
      typeof action.bounds === "object" &&
      (action.bounds.left < 0 || action.bounds.right > vw),
  );
};

// The capture-code list the judging-inputs hash binds: a change to any file
// here or to the handoff's design inputs, the checklist or the settings
// re-renders every looked-at page.
const CAPTURE_DEPENDS_ON = [
  import.meta.path,
  require.resolve("../page-measure.mjs"),
  require.resolve("../static-http.mjs"),
  require.resolve("../browser-owner/index.mjs"),
  require.resolve("../browser-owner/reaper.mjs"),
  require.resolve("../page-map/index.ts"),
  require.resolve("../route-verdicts/index.cjs"),
  require.resolve("../../../dev-build-astro/scripts/lib/architecture/composition-page-map-resolver.js"),
  require.resolve("../../../dev-build-astro/scripts/lib/walk-files.js"),
  path.resolve(import.meta.dir, "..", "..", "..", "..", "..", "integrations", "lens", "mockup-types.ts"),
];

const pickEvidence = (measured: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(REVIEW_EVIDENCE_FIELDS.map((field) => [field, measured[field]]));

const stubMeasuredJson = (
  urlPath: string,
  width: number,
  light: LightMeasurement,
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
  structure_signature: light.structure_signature,
  action_inventory: [],
  section_surfaces: [],
  first_screen: light.first_screen,
  consent: { status: "stub", overlay: { found: false }, measurements: { first_visit: null, dismissed: null, after_click_first_screen: null }, clicked: null, hidden_by_capture: false },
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
// the first visible data-consent-accept control, covering or in-flow, and a
// second first-screen read after it), and per-image evidence, all before the
// focus-order Tab-walk can scroll.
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
  let afterClickFirstScreen: EvidenceGroup | null = null;
  let clickError: string | null = null;
  if (firstVisit.accept_visible === true) {
    clicked = "[data-consent-accept]";
    try {
      const point = (await evalOnPage(browser, target, EXPR_CONSENT_ACCEPT_POINT)) as { x: number; y: number } | null;
      if (point === null) throw new Error("no visible [data-consent-accept] at click time");
      await bcOk(browser.runtimeDir, ["click_xy", target, String(point.x), String(point.y)]);
    } catch (error) {
      clickError = error instanceof Error ? error.message : String(error);
    }
    if (clickError === null) {
      dismissed = await tryEval(browser, target, EXPR_CONSENT_STATE);
      afterClickFirstScreen = await tryEval(browser, target, EXPR_FIRST_SCREEN);
    }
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
      measurements: { first_visit: firstVisit, dismissed, after_click_first_screen: afterClickFirstScreen },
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
 * Serve distRoot (final built bytes, transform null), light-measure every
 * published route at 360, pick the looked-at routes by the unit rules,
 * capture only those at SITE_REVIEW_WIDTHS as scrolled tiles, write
 * capture-manifest.json into outDir and return it.
 * browser === null selects the deterministic stub path. opts.light injects
 * the per-route light measurement (test seam; real runs measure through the
 * browser). A looked-at route whose render key matches the prior bound
 * manifest/review found beside outDir's parent keeps its prior review entry
 * and findings (reused: true).
 */
export const captureFinishedSite = async (opts: {
  distRoot: string;
  projectPath: string;
  outDir: string;
  browser: IsolatedBrowser | null;
  dependsOn: string[];
  measureCards?: boolean;
  compositionMapsPath?: string;
  light?: (urlPath: string) => LightMeasurement;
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
  const settings = {
    widths: SITE_REVIEW_WIDTHS,
    measureCards,
    animHoldMs: SITE_REVIEW_ANIM_HOLD_MS,
    browser: opts.browser === null ? "stub" : {
      launcher: await realpath(opts.browser.binaryPath),
      version: await readBrowserVersion(opts.browser),
    },
  };
  const judgingInputsHash = dependsOnHash([...CAPTURE_DEPENDS_ON, ...opts.dependsOn])
    + "|" + sha256Bytes(Buffer.from(JSON.stringify(settings)));

  // The previous run's bound pair, read before anything writes into outDir.
  const prior = findPriorRun(outDir);
  const priorManifestRoutes = new Map<string, string>();
  if (prior !== null && Array.isArray(prior.manifest.routes)) {
    for (const route of prior.manifest.routes) {
      if (typeof route.url_path === "string" && typeof route.render_key === "string") {
        priorManifestRoutes.set(route.url_path, route.render_key);
      }
    }
  }
  // Page map: a missing or malformed map selects every route (looked-at is
  // coverage, never a miss).
  let entries: PageMapEntry[] | null = null;
  try {
    entries = readPageMap(opts.projectPath);
  } catch {
    entries = null;
  }
  const entryByRoute = new Map<string, PageMapEntry>();
  if (entries !== null) {
    for (const entry of entries) entryByRoute.set(normalizeRoute(entry.route), entry);
  }
  const fileOf = (entry: PageMapEntry | null): string | null => {
    if (entry === null) return null;
    const resolved = resolver.routeFileFor(entry);
    return typeof resolved.file === "string" ? resolved.file : null;
  };

  const compositions =
    opts.compositionMapsPath !== undefined && existsSync(opts.compositionMapsPath)
      ? resolver.loadCompositions(opts.compositionMapsPath)
      : { custom: [] as { name: string }[], templates: [] as { name: string; composition?: { pages?: string[] } }[] };
  const templateList = compositions.templates
    .map((template) => template.composition)
    .filter((composition): composition is { pages?: string[]; templateType?: string } => composition !== undefined);

  const captureAll = entries === null;
  const infos: RouteInfo[] = [];
  const captured = new Map<string, RouteCapture[]>();
  const browser = opts.browser;

  const infoFor = (urlPath: string, light: LightMeasurement): RouteInfo => {
    const entry = captureAll ? null : (entryByRoute.get(normalizeRoute(urlPath)) ?? null);
    return { urlPath, entry, file: fileOf(entry), unitMember: false, light };
  };

  // The light pass: every published route measured at 360. Injected light
  // (tests) skips the browser call; the stub default is stubLight.
  if (browser === null) {
    for (const urlPath of routes) {
      infos.push(infoFor(urlPath, opts.light === undefined ? stubLight() : opts.light(urlPath)));
    }
  } else {
    // One server for the light pass and the captures: every route is
    // measured first, then the looked-at set is picked and captured.
    const server = await serveStatic(distRoot, null);
    try {
      for (const urlPath of routes) {
        const light = opts.light === undefined
          ? await measurePageLight(browser, `${server.origin}${urlPath}`, 360, SITE_REVIEW_ANIM_HOLD_MS)
          : opts.light(urlPath);
        infos.push(infoFor(urlPath, light));
      }

      const selection = selectRoutes({
        infos, entries, captureAll, templateList,
        preferred: preferredRoutes(infos, prior, priorManifestRoutes),
      });
      const selected = infos.filter((info) => selection.has(info.urlPath));
      for (const info of selected) {
        captured.set(info.urlPath, await captureRoute({
          info, browser, server, outDir, measureCards,
        }));
      }
      return finishManifest({
        outDir, buildId, distRoot, totalRoutes: routes.length, selection, selected, captured,
        prior, priorManifestRoutes, judgingInputsHash,
      });
    } finally {
      await server.close();
    }
  }

  // Stub path: light came from injection or stubLight; the same selection
  // and manifest pipeline runs without a browser.
  const selection = selectRoutes({
    infos, entries, captureAll, templateList,
    preferred: preferredRoutes(infos, prior, priorManifestRoutes),
  });
  const selected = infos.filter((info) => selection.has(info.urlPath));
  for (const info of selected) {
    captured.set(info.urlPath, await captureRoute({
      info, browser: null, server: null, outDir, measureCards,
    }));
  }
  return finishManifest({
    outDir, buildId, distRoot, totalRoutes: routes.length, selection, selected, captured,
    prior, priorManifestRoutes, judgingInputsHash,
  });
};

// Prior looked-at routes whose recorded light equals the current
// measurement (the tie-break's preferred members).
const preferredRoutes = (
  infos: RouteInfo[],
  prior: PriorRun | null,
  priorManifestRoutes: Map<string, string>,
): Set<string> => {
  const preferred = new Set<string>();
  if (prior === null) return preferred;
  for (const info of infos) {
    if (!priorManifestRoutes.has(info.urlPath)) continue;
    const priorKey = priorLightKey(prior.dir, info.urlPath);
    if (priorKey !== null && priorKey === lightKey(info.light)) preferred.add(info.urlPath);
  }
  return preferred;
};

// The selection engine: minimal cover per (file, template) unit under
// family-coverage, every custom (non-parameterized file) page, every status
// (unit_id null) page, and every unit member whose first_screen.actions
// bounds leave the light viewport. A missing page map selects all.
const selectRoutes = (args: {
  infos: RouteInfo[];
  entries: PageMapEntry[] | null;
  captureAll: boolean;
  templateList: { pages?: string[]; templateType?: string }[];
  preferred: Set<string>;
}): Map<string, string[]> => {
  const { infos, entries, captureAll, templateList, preferred } = args;
  const selection = new Map<string, string[]>();
  const mark = (urlPath: string, rule: string): void => {
    const list = selection.get(urlPath) ?? [];
    if (!list.includes(rule)) list.push(rule);
    selection.set(urlPath, list);
  };

  const byFile = new Map<string, RouteInfo[]>();
  for (const info of infos) {
    if (info.file === null) continue;
    const list = byFile.get(info.file) ?? [];
    list.push(info);
    byFile.set(info.file, list);
  }
  const families = entries === null
    ? new Map<string, unknown[]>()
    : resolver.routeFamilies(entries, templateList);

  for (const [file, members] of byFile) {
    const comps = families.get(file) ?? [];
    const units: RouteInfo[][] =
      comps.length === 0
        ? [members]
        : comps.map((composition) =>
            members.filter((member) => {
              const entry = member.entry;
              if (entry === null || entry.unit_id === null) return false;
              const pages = (composition as { pages?: unknown }).pages;
              return Array.isArray(pages) && pages.includes(entry.unit_id);
            }));
    for (const membersOfUnit of units) {
      for (const member of membersOfUnit) member.unitMember = true;
      for (const member of minimalCover(membersOfUnit, preferred)) {
        mark(member.urlPath, "family-coverage");
      }
    }
  }

  for (const info of infos) {
    if (captureAll) {
      mark(info.urlPath, "custom-page");
      continue;
    }
    if (info.file !== null && !info.file.includes("[")) mark(info.urlPath, "custom-page");
    if (info.entry !== null && info.entry.unit_id === null) mark(info.urlPath, "status-page");
    if (info.file === null) mark(info.urlPath, "custom-page");
    if (info.unitMember && actionOutOfBounds(info.light)) mark(info.urlPath, "action-bounds");
  }

  // Canonical rule order for the recorded selection.
  const RULE_ORDER = ["family-coverage", "custom-page", "status-page", "action-bounds"];
  for (const [urlPath, rules] of selection) {
    selection.set(urlPath, RULE_ORDER.filter((rule) => rules.includes(rule)));
  }
  return selection;
};

// Full capture of one looked-at route: scrolled tiles at both widths,
// looping animations held at SITE_REVIEW_ANIM_HOLD_MS per shot. The stub
// arm writes the deterministic PNG and the injected/stub light's fields.
const captureRoute = async (args: {
  info: RouteInfo;
  browser: IsolatedBrowser | null;
  server: Awaited<ReturnType<typeof serveStatic>> | null;
  outDir: string;
  measureCards: boolean;
}): Promise<RouteCapture[]> => {
  const { info, browser, server, outDir, measureCards } = args;
  const slug = captureSlug(info.urlPath);
  const captures: RouteCapture[] = [];

  if (browser === null || server === null) {
    for (const width of SITE_REVIEW_WIDTHS) {
      const png = tileName(slug, width, 1);
      const measuredJson = `${slug}-${width}.json`;
      const merged = {
        ...stubMeasuredJson(info.urlPath, width, info.light),
        tiles: [{ png, scroll_y: 0 }],
      };
      await writeFile(path.join(outDir, png), STUB_PNG);
      await writeFile(path.join(outDir, measuredJson), `${JSON.stringify(merged, null, 2)}\n`);
      captures.push({
        url_path: info.urlPath,
        png,
        measured_json: measuredJson,
        png_sha256: sha256Bytes(STUB_PNG),
        width,
        tiles: [{ png, png_sha256: sha256Bytes(STUB_PNG), scroll_y: 0 }],
      });
    }
    return captures;
  }

  for (const width of SITE_REVIEW_WIDTHS) {
    // One case browser per route and width, closed on success and failure,
    // so a stored consent choice never carries into the next capture.
    const caseBrowser = await openCaseBrowser(browser);
    try {
      const tileOne = tileName(slug, width, 1);
      const measuredJson = `${slug}-${width}.json`;
      const url = `${server.origin}${info.urlPath}`;
      // server.requests accumulates across the run: this capture's failures
      // are the delta since it started, minus the route itself (a captured
      // 404 page is not a failed subresource).
      const requestsBefore = server.requests.length;
      const serverFailed = (): string[] =>
        server.requests
          .slice(requestsBefore)
          .filter((request) => request.status >= 400 && request.path !== info.urlPath)
          .map((request) => request.path)
          .sort();
      const measured = (await capturePage(caseBrowser, url, width, path.join(outDir, tileOne), {
        holdAnimationsMs: SITE_REVIEW_ANIM_HOLD_MS,
        afterScreenshot: routeScrollEvidence,
        ...(measureCards === false ? {} : { beforeScriptOff: routeCardEvidence }),
        tiles: (index) => path.join(outDir, tileName(slug, width, index + 1)),
      })) as Record<string, unknown> & { scrolled_tiles?: { png: string; scroll_y: number }[] };
      const scrolled = Array.isArray(measured.scrolled_tiles) ? measured.scrolled_tiles : [];
      const tiles: RouteTile[] = [
        { png: tileOne, png_sha256: "", scroll_y: 0 },
        ...scrolled.map((tile) => ({ png: path.basename(tile.png), png_sha256: "", scroll_y: tile.scroll_y })),
      ];
      for (const tile of tiles) {
        tile.png_sha256 = sha256Bytes(await readFile(path.join(outDir, tile.png)));
      }
      const { scrolled_tiles: _scrolled, ...measuredFields } = measured;
      const merged = {
        ...measuredFields,
        ...(measureCards === false ? { cards: { status: "skipped", clicks_sent: [], items: [] } } : {}),
        url_path: info.urlPath,
        width,
        failed_requests: [
          ...new Set([...(measured.failed_requests as string[]), ...serverFailed()]),
        ].sort(),
        tiles: tiles.map(({ png, scroll_y }) => ({ png, scroll_y })),
      };
      await writeFile(path.join(outDir, measuredJson), `${JSON.stringify(merged, null, 2)}\n`);
      captures.push({
        url_path: info.urlPath,
        png: tileOne,
        measured_json: measuredJson,
        png_sha256: tiles[0].png_sha256,
        width,
        tiles,
      });
    } finally {
      await closeCaseBrowser(caseBrowser);
    }
  }
  return captures;
};

// Render keys, carry and the manifest write. A looked-at route whose key
// matches the prior manifest's entry and whose prior review holds a routes[]
// entry for it keeps that entry plus every prior finding naming the route.
const finishManifest = async (args: {
  outDir: string;
  buildId: string;
  distRoot: string;
  totalRoutes: number;
  selection: Map<string, string[]>;
  selected: RouteInfo[];
  captured: Map<string, RouteCapture[]>;
  prior: PriorRun | null;
  priorManifestRoutes: Map<string, string>;
  judgingInputsHash: string;
}): Promise<CaptureManifest> => {
  const { outDir, buildId, distRoot, totalRoutes, selection, selected, captured, prior, priorManifestRoutes, judgingInputsHash } = args;

  const priorReviewEntries = new Map<string, PriorRouteReview>();
  if (prior !== null && Array.isArray(prior.review.routes)) {
    for (const entry of prior.review.routes) {
      if (typeof entry.route === "string" && typeof entry.result === "string") {
        priorReviewEntries.set(entry.route, {
          route: entry.route,
          result: entry.result,
          judgments: Array.isArray(entry.judgments) ? entry.judgments.map(String) : [],
        });
      }
    }
  }
  const priorFindingsFor = (urlPath: string): unknown[] =>
    prior === null || !Array.isArray(prior.review.findings)
      ? []
      : prior.review.findings.filter((finding) => {
          if (typeof finding !== "object" || finding === null) return false;
          const record = finding as { route?: unknown; routes?: unknown };
          if (record.route === urlPath) return true;
          return Array.isArray(record.routes) && record.routes.includes(urlPath);
        });

  const renderKey = async (info: RouteInfo): Promise<string> => {
    const captures = captured.get(info.urlPath) as RouteCapture[];
    const tileHashes: string[] = [];
    for (const capture of captures) for (const tile of capture.tiles) tileHashes.push(tile.png_sha256);
    const measuredHashes: string[] = [];
    for (const capture of captures) {
      const measured = JSON.parse(await readFile(path.join(outDir, capture.measured_json), "utf8")) as Record<string, unknown>;
      measuredHashes.push(sha256Bytes(Buffer.from(JSON.stringify(pickEvidence(measured)), "utf8")));
    }
    return sha256Bytes(
      Buffer.from(
        JSON.stringify({ tiles: tileHashes, evidence: measuredHashes, judging: judgingInputsHash }),
        "utf8",
      ),
    );
  };

  const manifestRoutes: ManifestRoute[] = [];
  for (const info of selected) {
    const key = await renderKey(info);
    const priorKey = priorManifestRoutes.get(info.urlPath);
    const priorReview = priorReviewEntries.get(info.urlPath);
    const carried = priorKey !== undefined && priorKey === key && priorReview !== undefined;
    const findings = carried ? priorFindingsFor(info.urlPath) : [];
    manifestRoutes.push({
      url_path: info.urlPath,
      selection: selection.get(info.urlPath) as string[],
      render_key: key,
      captures: captured.get(info.urlPath) as RouteCapture[],
      reused: carried,
      ...(carried ? { prior_review: priorReview } : {}),
      ...(findings.length > 0 ? { prior_findings: findings } : {}),
    });
  }

  const captureId = createHash("sha256")
    .update(buildId + "\n" + manifestRoutes.map((route) => route.url_path + ":" + route.render_key).join("\n"))
    .digest("hex");

  const manifest: CaptureManifest = {
    _schema_version: CAPTURE_SCHEMA_VERSION,
    dist_root: distRoot,
    build_id: buildId,
    capture_id: captureId,
    total_routes: totalRoutes,
    routes: manifestRoutes,
  };
  await writeJsonAtomic(
    path.join(outDir, CAPTURE_MANIFEST_FILE),
    manifest,
    {
      type: "object",
      required: ["_schema_version", "dist_root", "build_id", "capture_id", "total_routes", "routes"],
      properties: {
        _schema_version: { const: CAPTURE_SCHEMA_VERSION },
        dist_root: { type: "string", minLength: 1 },
        build_id: { type: "string", minLength: 1 },
        capture_id: { type: "string", minLength: 64 },
        total_routes: { type: "integer", minimum: 0 },
        routes: { type: "array" },
      },
    },
  );
  return manifest;
};
