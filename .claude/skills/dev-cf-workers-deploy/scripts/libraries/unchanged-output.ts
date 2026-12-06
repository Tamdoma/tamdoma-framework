/**
 * unchanged-output.ts — gate that proves running offers are untouched (plan D11, AC7).
 *
 * buildAtCommit builds a commit in a throwaway git worktree with the same
 * `bun install --frozen-lockfile` and `bun run build` every build uses.
 * captureSite serves a dist dir (or takes a base URL) and loads each route in
 * headless Chromium at 390px and 1440px, recording the URL and sha256 of every
 * response body fetched through a context route intercept, covering srcset
 * picks, fonts and files fetched by scripts. A route visit settles after the
 * document's load event once every observed request has finished or failed
 * and a marker request the page itself started has been observed on the same
 * request path — proof that nothing the page initiated earlier is still
 * unseen — bounded by settleTimeout (default 30 s); a page that does not
 * settle fails naming the route, the width and each unfinished request URL. HTML normalization replaces
 * each loaded-URL reference with `sha256:<digest>` and nothing else;
 * substitution is scoped to URL attributes (href, src, srcset, action,
 * poster) and script/style element text, so prose is never rewritten.
 * compareSites passes only when every non-declared route and asset matches;
 * only reserved routes, files under reserved folders, declared sitemap_urls
 * and declared form_entries may differ. Sitemap locs compare as full URLs,
 * origin included; a new loc needs a declared pathname and, when the live
 * build has that sitemap file, an origin the live file already uses. Form
 * entries are forms.yaml keys captured from each route's _redirect ?form=
 * values. Routes the live capture has but the candidate build does not emit
 * are listed as notBuilt (request-time routes on an EmDash hub), never
 * failed — except when the candidate capture comes from a closed dist route
 * set, where a dropped live route is a real deletion. knownRoutes lists
 * routes the hub serves that a static dist can legitimately lack; known
 * routes absent from both captures and undeclared join notBuilt.
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import http from "node:http";
import os from "node:os";
import path from "node:path";

const { parse: parseScript } = createRequire(import.meta.url)("@babel/parser") as {
  parse: (text: string, options?: Record<string, unknown>) => unknown;
};

// Bound at module load so test stubs installed later never see these spawns.
// See learnings/history/2026-09-18-real-subprocess-spawn-capture.md.
const realSpawn = Bun.spawn;
const realRmSync = rmSync; // fs rm cannot be stubbed by wrangler test stubs; aliased for symmetry with realSpawn

declare global {
  // Set by the capture init script inside every captured document; typed
  // here so Node-side evaluate callbacks and the serialized init function
  // need no casts.
  var __captureCounts:
    | { fetch: number; xhr: number }
    | undefined;
  var __captureLoadDone: boolean | undefined;
  // Installed by exposeBinding in every frame before the capture init
  // script runs: the service worker registration events a document
  // generates reach Node through it in call order.
  var __captureRegEvent: ((id: string, url: string, state: "pending" | "resolved" | "rejected") => void) | undefined;
}

export type DeclaredAdditions = {
  routes: string[];
  folders: string[];
  sitemapUrls: string[];
  formEntries: string[];
};

export type CapturedResponse = {
  url: string;
  sha256: string;
};

export type RouteCapture = {
  htmlNormalized: string;
  responses: CapturedResponse[];
  formKeys: string[];
  documentStatus: number | null;
};

export type SiteCapture = {
  routes: Record<string, RouteCapture>;
  sitemaps: Record<string, string[]>;
  closedRouteSet: boolean;
};

export type GateDiffKind = "html" | "asset" | "missing" | "undeclared";

export type GateDiff = {
  route: string;
  kind: GateDiffKind;
  detail: string;
};

export type GateResult = {
  pass: boolean;
  routesCompared: number;
  notBuilt: string[];
  diffs: GateDiff[];
  uncompared?: string[];
};

type CaptureSource = ({ distDir: string } | { baseUrl: string; routes: string[] }) & {
  // Captures a distDir at the insecure origin instead of the secure default (meaningful only with distDir).
  insecureDistOrigin?: boolean;
  browser?: Chromium;
  launchOptions?: Parameters<(typeof import("@playwright/test"))["chromium"]["launch"]>[0];
  // Per-route bound covering the load wait and request settlement after
  // each goto commits; defaults to the historical 30 s.
  settleTimeout?: number;
};

const WIDTHS = [390, 1440];
const VIEWPORT_HEIGHT = 900;

// The historical default settle bound, named so its value is checked without
// paying a real wait; captureRoute applies it when the caller passes no
// settleTimeout.
export const DEFAULT_SETTLE_TIMEOUT_MS = 30_000;

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

export const normalizeRoute = (route: string): string => {
  const withSlash = route.startsWith("/") ? route : `/${route}`;
  return withSlash.length > 1 && withSlash.endsWith("/") ? withSlash.slice(0, -1) : withSlash;
};

const sha256Hex = (body: Buffer): string => createHash("sha256").update(body).digest("hex");

export const resolveDistFile = (
  root: string,
  pathname: string,
): { status: 200; file: string; body: Buffer } | { status: 404 } => {
  const resolved = path.resolve(root);
  const clean = pathname === "/" ? "/index.html" : pathname.replace(/\/+$/, "");
  const direct = path.join(resolved, clean.replace(/^\/+/, ""));
  const candidates = path.extname(clean) ? [direct] : [direct, `${direct}.html`, path.join(direct, "index.html")];
  const file = candidates.find((f) => f.startsWith(resolved + path.sep) && existsSync(f) && statSync(f).isFile());
  return file === undefined ? { status: 404 } : { status: 200, file, body: readFileSync(file) };
};

export const serveDistDir = (distDir: string): Promise<{ url: string; close: () => void }> => {
  const server = http.createServer((req, res) => {
    // No keep-alive: a pooled socket reused as the server reaps it idle fails
    // route.fetch with EPIPE or socket hang up when capture gaps stretch under load.
    res.setHeader("Connection", "close");
    const pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    const resolved = resolveDistFile(distDir, pathname);
    if (resolved.status !== 200) {
      res.writeHead(404).end("Not found");
      return;
    }
    res
      .writeHead(200, { "Content-Type": MIME[path.extname(resolved.file).toLowerCase()] || "application/octet-stream" })
      .end(resolved.body);
  });
  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ url: `http://127.0.0.1:${typeof addr === "object" && addr ? addr.port : 0}`, close: () => server.close() });
    });
  });
};

export const discoverDistRoutes = (distDir: string): string[] => {
  const root = path.resolve(distDir);
  const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  return walk(root)
    .filter((f) => f.endsWith(".html"))
    .map((f) => {
      const rel = `/${path.relative(root, f).split(path.sep).join("/")}`;
      if (rel === "/index.html") return "/";
      if (rel.endsWith("/index.html")) return rel.slice(0, -"/index.html".length);
      return rel.slice(0, -".html".length);
    })
    .sort();
};

const parseSitemapLocs = (xml: string): string[] =>
  [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);

const locPathname = (loc: string): string => {
  try {
    return new URL(loc).pathname;
  } catch {
    return loc;
  }
};

const sitemapsFromDist = (distDir: string): Record<string, string[]> => {
  const root = path.resolve(distDir);
  const out: Record<string, string[]> = {};
  for (const entry of readdirSync(root)) {
    if (!/^sitemap[^/]*\.xml$/.test(entry)) continue;
    out[`/${entry}`] = parseSitemapLocs(readFileSync(path.join(root, entry), "utf8"));
  }
  return out;
};

const fetchText = async (url: string): Promise<string | null> => {
  try {
    const res = await fetch(url);
    return res.ok ? await res.text() : null;
  } catch {
    return null;
  }
};

const sitemapsFromBaseUrl = async (baseUrl: string): Promise<Record<string, string[]>> => {
  const out: Record<string, string[]> = {};
  const visited = new Set<string>();
  const queue = ["/sitemap.xml", "/sitemap-index.xml"];
  while (queue.length) {
    const p = queue.shift() as string;
    if (visited.has(p)) continue;
    visited.add(p);
    const xml = await fetchText(baseUrl + p);
    if (xml === null) continue;
    const locs = parseSitemapLocs(xml);
    out[p] = locs;
    for (const loc of locs) if (/^\/sitemap[^/]*\.xml$/.test(locPathname(loc))) queue.push(locPathname(loc));
  }
  return out;
};

type Chromium = Awaited<ReturnType<(typeof import("@playwright/test"))["chromium"]["launch"]>>;
type Page = Awaited<ReturnType<Chromium["newPage"]>>;
type BrowserContext = ReturnType<Page["context"]>;
type Route = Parameters<Parameters<BrowserContext["route"]>[1]>[0];
type Request = Parameters<Parameters<BrowserContext["route"]>[1]>[1];
type Worker = ReturnType<BrowserContext["serviceWorkers"]>[number];

// Per-route form keys: the ?form=<key> value carried on a form's _redirect
// hidden input (forms.yaml entry keys per R4b). Only input controls named
// _redirect yield keys; unrelated links carrying a form= query do not.
// Captured values are percent-decoded: wiring emits
// ?form=<encodeURIComponent(form_key)> (e.g. offer%2Fb%2Flead), so the raw
// query value must decode before it compares to a declared form_key.

// Normalization substitutes only inside URL-bearing attribute values,
// url(...) occurrences (style attributes and style element text), and
// string literals in script resource-reference positions (loader calls,
// module specifiers, .src assignments), so prose, code content, and
// non-reference strings equal to a loaded reference are untouched.
const URL_ATTRS = new Set(["action", "href", "poster", "src", "srcset"]);
const RAW_TEXT_TAGS = new Set(["script", "style"]);
const TAG_NAME_RE = /^\/?([a-zA-Z][^\s/>]*)/;
const ATTR_NAME_RE = /^[^\s=\/>]+/;

type HtmlTag = {
  name: string;
  closing: boolean;
  start: number;
  innerStart: number;
  end: number;
  textEnd: number | null;
};

type AttrValue = { name: string; value: string; start: number; end: number };

// Tag-end scan honoring > inside quoted attribute values.
const tagEnd = (html: string, from: number): number => {
  let quote = "";
  for (let i = from; i < html.length; i += 1) {
    const ch = html[i];
    if (quote !== "") {
      if (ch === quote) quote = "";
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === ">") {
      return i;
    }
  }
  return html.length;
};

// Yields start tags and end tags; comments, doctype and other <!...>
// declarations are consumed as units (never yielded), and markup inside
// script/style raw text is not tags.
function* eachTag(html: string): Generator<HtmlTag> {
  let cursor = 0;
  while (true) {
    const lt = html.indexOf("<", cursor);
    if (lt === -1) return;
    if (html.startsWith("<!--", lt)) {
      const close = html.indexOf("-->", lt + 4);
      if (close === -1) return;
      cursor = close + 3;
      continue;
    }
    if (html.startsWith("<!", lt)) {
      cursor = tagEnd(html, lt + 1) + 1;
      continue;
    }
    const m = html.slice(lt + 1, lt + 64).match(TAG_NAME_RE);
    if (m === null) {
      cursor = lt + 1;
      continue;
    }
    const end = tagEnd(html, lt + 1);
    const name = m[1].toLowerCase();
    const closing = m[0].startsWith("/");
    const textEnd = !closing && RAW_TEXT_TAGS.has(name) ? html.toLowerCase().indexOf(`</${name}`, end + 1) : null;
    yield { name, closing, start: lt, innerStart: lt + 1 + m[0].length, end, textEnd };
    cursor = textEnd === null || textEnd === -1 ? end : textEnd;
  }
}

const isHtmlSpace = (ch: string): boolean => ch === " " || ch === "\t" || ch === "\n" || ch === "\r" || ch === "\f";

const tagAttrs = (html: string, tag: HtmlTag): AttrValue[] => {
  const attrs: AttrValue[] = [];
  let i = tag.innerStart;
  while (i < tag.end) {
    const ch = html[i];
    if (isHtmlSpace(ch) || ch === "/") {
      i += 1;
      continue;
    }
    const m = html.slice(i, tag.end).match(ATTR_NAME_RE);
    if (m === null) {
      i += 1;
      continue;
    }
    const name = m[0].toLowerCase();
    i += m[0].length;
    let j = i;
    while (j < tag.end && isHtmlSpace(html[j])) j += 1;
    if (j >= tag.end || html[j] !== "=") {
      attrs.push({ name, value: "", start: i, end: i });
      continue;
    }
    i = j + 1;
    while (i < tag.end && isHtmlSpace(html[i])) i += 1;
    if (i >= tag.end) {
      attrs.push({ name, value: "", start: i, end: i });
      break;
    }
    const q = html[i];
    if (q === '"' || q === "'") {
      const close = html.indexOf(q, i + 1);
      const valueEnd = close === -1 || close > tag.end ? tag.end : close;
      attrs.push({ name, value: html.slice(i + 1, valueEnd), start: i + 1, end: valueEnd });
      i = valueEnd + 1;
    } else {
      const vStart = i;
      while (i < tag.end && !isHtmlSpace(html[i]) && html[i] !== ">") i += 1;
      attrs.push({ name, value: html.slice(vStart, i), start: vStart, end: i });
    }
  }
  return attrs;
};

type TextSpan = { start: number; end: number };

// url(...) occurrences inside CSS text: only the inner URL is substitutable,
// other declarations stay literal.
const CSS_URL_RE = /url\(\s*(["']?)([^"')]*?)\s*\1\s*\)/gd;

const cssUrlSpans = (text: string, base: number): TextSpan[] => {
  const spans: TextSpan[] = [];
  for (const m of text.matchAll(CSS_URL_RE)) {
    const inner = m.indices?.[2];
    if (inner === undefined) continue;
    spans.push({ start: base + inner[0], end: base + inner[1] });
  }
  return spans;
};

type BabelNode = {
  type: string;
  start?: number | null;
  end?: number | null;
  name?: unknown;
  value?: unknown;
  operator?: unknown;
  computed?: unknown;
  callee?: unknown;
  object?: unknown;
  property?: unknown;
  arguments?: unknown;
  source?: unknown;
  left?: unknown;
  right?: unknown;
  quasis?: unknown;
  expressions?: unknown;
  [key: string]: unknown;
};

const isBabelNode = (value: unknown): value is BabelNode =>
  typeof value === "object" && value !== null && typeof (value as { type?: unknown }).type === "string";

const LOADER_CALLS = new Set(["fetch", "require", "open", "sendBeacon", "importScripts", "import"]);
const LOADER_CLASSES = new Set(["URL", "WebSocket", "EventSource", "Worker", "SharedWorker", "Request"]);

// String-literal spans in resource-reference positions inside script text,
// read from real AST nodes (@babel/parser with error recovery): every
// static string inside a loader call argument (conditional branches included),
// static import/export module specifiers, and string literals under a .src
// assignment value. Regex,
// string and template content is never code, so it never yields spans.
// Unparseable scripts yield no spans and compare literally (fail-safe).
const scriptRefSpans = (text: string, base: number): TextSpan[] => {
  const spans: TextSpan[] = [];
  let program: unknown;
  try {
    program = (parseScript(text, { sourceType: "module", errorRecovery: true }) as { program?: unknown }).program;
  } catch {
    return [];
  }
  // Content span of a static string: single/double quotes, or a template
  // with no interpolations (dynamic templates cannot match concrete needles).
  const pushStaticText = (node: unknown): void => {
    if (!isBabelNode(node)) return;
    if (node.type === "StringLiteral" && typeof node.start === "number" && typeof node.end === "number") {
      spans.push({ start: base + node.start + 1, end: base + node.end - 1 });
      return;
    }
    if (node.type === "TemplateLiteral" && Array.isArray(node.expressions) && node.expressions.length === 0
      && Array.isArray(node.quasis) && node.quasis.length === 1) {
      const quasi = node.quasis[0];
      if (isBabelNode(quasi) && typeof quasi.start === "number" && typeof quasi.end === "number") {
        spans.push({ start: base + quasi.start, end: base + quasi.end });
      }
    }
  };
  const memberName = (member: unknown): string | null => {
    if (!isBabelNode(member)) return null;
    if (member.type !== "MemberExpression" && member.type !== "OptionalMemberExpression") return null;
    if (!isBabelNode(member.property)) return null;
    if (!member.computed && member.property.type === "Identifier" && typeof member.property.name === "string") {
      return member.property.name;
    }
    if (member.computed === true && member.property.type === "StringLiteral" && typeof member.property.value === "string") {
      return member.property.value;
    }
    return null;
  };
  const calleeName = (callee: unknown): string | null => {
    if (!isBabelNode(callee)) return null;
    if (callee.type === "Identifier" && typeof callee.name === "string") return callee.name;
    if (callee.type === "Import") return "import";
    return memberName(callee);
  };
  const collectStrings = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) collectStrings(el);
      return;
    }
    if (!isBabelNode(node)) return;
    pushStaticText(node);
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments" || key === "extra") continue;
      if (value !== null && typeof value === "object") collectStrings(value);
    }
  };
  const visit = (node: unknown): void => {
    if (Array.isArray(node)) {
      for (const el of node) visit(el);
      return;
    }
    if (!isBabelNode(node)) return;
    if ((node.type === "ImportDeclaration" || node.type === "ExportNamedDeclaration" || node.type === "ExportAllDeclaration") && "source" in node) {
      pushStaticText(node.source);
    } else if (node.type === "CallExpression" || node.type === "OptionalCallExpression") {
      const name = calleeName(node.callee);
      if (name !== null && LOADER_CALLS.has(name)) {
        collectStrings(node.arguments);
      }
    } else if (node.type === "NewExpression") {
      const name = calleeName(node.callee);
      if (name !== null && LOADER_CLASSES.has(name)) {
        collectStrings(node.arguments);
      }
    } else if (node.type === "AssignmentExpression" && node.operator === "=" && memberName(node.left) === "src") {
      collectStrings(node.right);
    }
    for (const [key, value] of Object.entries(node)) {
      if (key === "loc" || key === "leadingComments" || key === "trailingComments" || key === "innerComments" || key === "extra") continue;
      if (value !== null && typeof value === "object") visit(value);
    }
  };
  visit(program);
  return spans;
};

const substitutableSpans = (html: string): TextSpan[] => {
  const spans: TextSpan[] = [];
  for (const tag of eachTag(html)) {
    if (tag.closing) continue;
    for (const attr of tagAttrs(html, tag)) {
      if (URL_ATTRS.has(attr.name)) spans.push({ start: attr.start, end: attr.end });
      else if (attr.name === "style") spans.push(...cssUrlSpans(html.slice(attr.start, attr.end), attr.start));
    }
    if (tag.textEnd !== null) {
      const bodyStart = tag.end + 1;
      const bodyEnd = tag.textEnd === -1 ? html.length : tag.textEnd;
      const body = html.slice(bodyStart, bodyEnd);
      spans.push(...(tag.name === "style" ? cssUrlSpans(body, bodyStart) : scriptRefSpans(body, bodyStart)));
    }
  }
  const ordered = spans.sort((a, b) => a.start - b.start);
  const merged: TextSpan[] = [];
  for (const span of ordered) {
    const last = merged[merged.length - 1];
    if (last !== undefined && span.start <= last.end) last.end = Math.max(last.end, span.end);
    else merged.push({ ...span });
  }
  return merged;
};

const FORM_KEY_RE = /[?&]form=([^&]+)/;

export const formKeysFromHtml = (html: string): string[] => {
  const keys: string[] = [];
  for (const tag of eachTag(html)) {
    if (tag.name !== "input" || tag.closing) continue;
    let isRedirect = false;
    let redirectValue: string | null = null;
    for (const attr of tagAttrs(html, tag)) {
      if (attr.name === "name" && attr.value.toLowerCase() === "_redirect") isRedirect = true;
      if (attr.name === "value") redirectValue = attr.value;
    }
    if (!isRedirect || redirectValue === null) continue;
    const m = redirectValue.replaceAll("&amp;", "&").match(FORM_KEY_RE);
    if (m) keys.push(decodeURIComponent(m[1]));
  }
  return keys.sort();
};

const CONTEXT_DISPOSAL_ERRORS = [
  "Request context disposed",
  "Response has been disposed",
  "Target page, context or browser has been closed",
];

// The page navigated away from the captured URL: goto reports the
// interruption and an in-flight page task reports the destroyed context.
const NAVIGATED_AWAY = /interrupted by another navigation|Execution context was destroyed/;

const isContextDisposed = (err: unknown): boolean =>
  CONTEXT_DISPOSAL_ERRORS.some((message) => String(err instanceof Error ? err.message : err).includes(message));

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

// Unresolvable RFC 2606 origin for distDir captures: https is a secure
// context in Chromium whatever the host, so service worker registration
// runs against the routed fulfillment, and a local request that escapes
// the route handler dies in DNS instead of reaching a real listener.
const LOCAL_ORIGIN = "https://capture.invalid";

// Opt-in insecure dist capture origin: unroutable TEST-NET-1, never a
// secure context, so navigator.serviceWorker does not exist there.
const INSECURE_DIST_ORIGIN = "http://192.0.2.1";

// Route interception shared by every route a captureSite call visits: the
// handler promises captureSite drains after context.close(), the first
// genuine failure, and the deferred any in-flight navigation races.
type RouteInterception = {
  handlers: Set<Promise<void>>;
  closing: boolean;
  failed: Promise<never>;
  fail: (err: unknown) => void;
  firstFailure: unknown;
  // The in-flight width loop, captured by captureRoute so captureSite can
  // wait for it after close: a failure rejects the capture long before the
  // loop's pending page calls end, and the rejection must not reach the
  // caller while that work is still issuing calls into a closing page.
  navigate: Promise<void> | undefined;
};

const createRouteInterception = (): RouteInterception => {
  let reject!: (err: unknown) => void;
  const failed = new Promise<never>((_resolve, r) => {
    reject = r;
  });
  // Marks the deferred observed so a failure with no active race is not an
  // unhandled rejection; the settled value is read from firstFailure.
  failed.catch(() => undefined);
  const interception: RouteInterception = {
    handlers: new Set(),
    closing: false,
    failed,
    fail: (err: unknown) => {
      if (interception.firstFailure === undefined) interception.firstFailure = err;
      reject(interception.firstFailure);
    },
    firstFailure: undefined,
    navigate: undefined,
  };
  return interception;
};

const captureRoute = async (
  page: Page,
  url: string,
  route: string,
  interception: RouteInterception,
  diskRoot?: string,
  observe?: { routeFetchCount: number },
  settleTimeout: number = DEFAULT_SETTLE_TIMEOUT_MS,
): Promise<RouteCapture> => {
  const context = page.context();
  const responses: CapturedResponse[] = [];
  const seen = new Set<string>();
  const documentUrls = new Set<string>();
  const digests = new Map<Request, string>();

  // Requests to the local origin resolve from disk when diskRoot is set:
  // the same bytes serveDistDir would send are fulfilled back to the page
  // and digested, and a disk resolve never produces a redirect. Every other
  // request is re-fetched through route.fetch (the context's request
  // context sends the browser's own headers) so the digest covers decoded
  // response bytes the browser itself may not retain, then the same bytes
  // are fulfilled back to the page. Redirect statuses are replayed as-is
  // so the browser follows them; every other status contributes a digest
  // keyed by its Request object.
  // The order-proof marker: a nonce same-origin path only the capture's
  // own page-side fetch ever requests. It rides the same request path
  // (announce, route, fulfill, finish) as every page request, so a marker
  // observed means nothing initiated before it is still unseen.
  const pageOrigin = new URL(url).origin;
  const markerBase = `${pageOrigin}/.capture-order/${randomUUID()}`;
  const markerSession: Awaited<ReturnType<BrowserContext["newCDPSession"]>> = await context.newCDPSession(page);
  const markerFrameId: string = (await markerSession.send("Page.getFrameTree")).frameTree.frame.id;
  const sendMarker = async (markerUrl: string): Promise<void> => {
    // A separate world keeps the document's CSP and fetch instrumentation
    // intact. Its own policy permits only this capture's local marker.
    const executionContextId: number = (await markerSession.send("Page.createIsolatedWorld", {
      frameId: markerFrameId,
      worldName: "capture-order",
      contentSecurityPolicy: `default-src 'none'; connect-src ${markerBase}/`,
    })).executionContextId;
    if (settleCancelled) return;
    await markerSession.send("Runtime.evaluate", {
      contextId: executionContextId,
      expression: `void fetch(${JSON.stringify(markerUrl)}).catch(() => {})`,
    });
  };
  const handle = async (r: Route): Promise<void> => {
    const request = r.request();
    try {
      if (request.url().startsWith(`${markerBase}/`)) {
        // The marker is answered locally and is never digested, counted
        // into routeFetchCount or recorded — the proof's own traffic must
        // not appear in the capture result.
        await r.fulfill({ status: 204 });
        return;
      }
      const requestUrl = new URL(request.url());
      if (diskRoot !== undefined && requestUrl.origin === pageOrigin) {
        const pathname = decodeURIComponent(requestUrl.pathname);
        const resolved = resolveDistFile(diskRoot, pathname);
        if (resolved.status !== 200) {
          const body = Buffer.from("Not found");
          digests.set(request, sha256Hex(body));
          await r.fulfill({ status: 404, body });
          return;
        }
        digests.set(request, sha256Hex(resolved.body));
        await r.fulfill({
          status: 200,
          body: resolved.body,
          headers: { "content-type": MIME[path.extname(resolved.file).toLowerCase()] || "application/octet-stream" },
        });
        return;
      }
      if (observe !== undefined) observe.routeFetchCount += 1;
      const fetched = await r.fetch({ maxRedirects: 0, timeout: 0 });
      if (REDIRECT_STATUSES.has(fetched.status())) {
        await r.fulfill({ response: fetched });
        return;
      }
      const body = await fetched.body();
      digests.set(request, sha256Hex(body));
      // route.fetch already decoded the body, so the wire framing headers
      // must not be replayed over decoded bytes.
      const headers = Object.fromEntries(
        Object.entries(fetched.headers()).filter(([name]) => {
          const lower = name.toLowerCase();
          return lower !== "content-encoding" && lower !== "content-length";
        }),
      );
      await r.fulfill({ response: fetched, body, headers });
    } catch (err) {
      if (interception.closing && isContextDisposed(err)) return;
      // Teardown noise: once the capture is closing with a failure already
      // recorded, another handler error adds nothing and its 500 fallback
      // can only fail again on the dead context.
      if (interception.closing && interception.firstFailure !== undefined) return;
      interception.fail(new Error(`asset fetch failed for ${request.url()}: ${err instanceof Error ? err.message : err}`, { cause: err }));
      // Leave the page's request handled; the failure rejects the capture.
      await r.fulfill({ status: 500 }).catch((fallbackErr: unknown) => {
        if (interception.closing && interception.firstFailure !== undefined) return;
        if (!(interception.closing && isContextDisposed(fallbackErr))) interception.fail(fallbackErr);
      });
    }
  };
  const invoke = (r: Route): Promise<void> => {
    const tracked = handle(r);
    interception.handlers.add(tracked);
    tracked.then(
      () => interception.handlers.delete(tracked),
      () => interception.handlers.delete(tracked),
    );
    return tracked;
  };
  // A digest lands only when the request actually finished: a response cut
  // off by the next navigation never emits requestfinished.
  const onFinished = (req: Request): void => {
    if (req.resourceType() === "document") documentUrls.add(req.url());
    pending.delete(req);
    const sha256 = digests.get(req);
    if (sha256 === undefined) return;
    const key = `${req.url()}\n${sha256}`;
    if (seen.has(key)) return;
    seen.add(key);
    responses.push({ url: req.url(), sha256 });
  };
  // Service worker registrations are an event ledger, not a polled
  // snapshot: each register() call and each promise settlement is pushed
  // from the page through a binding the moment it happens, so Node's
  // record is ordered per call and never depends on when a poll's
  // round-trips happen to land. A snapshot merge cannot say this much:
  // one poll's main-frame read can predate that document's register()
  // call while the same poll's iframe read already carries the rejection,
  // folding to a bare rejection for a URL with a live pending
  // registration — the flake this ledger eliminates.
  type RegEntry = { url: string; state: "pending" | "resolved" | "rejected" };
  const fragmentless = (url: string): string => url.split("#")[0];
  const regCalls = new Map<string, RegEntry>();
  // One live record per fragmentless URL (the browser drops fragments
  // from worker script URLs), folded on demand: same-URL entries are
  // separate live calls whose states combine as resolved else pending
  // else rejected. Resolved wins because registrations are global and
  // never unresolve; pending outranks rejection because the capture
  // cannot know the registration is dead while any call on it is still
  // in flight. Two entries with the same fragmentless key differ only in
  // fragment, so the first-seen URL speaks for all of them.
  const regRecord = (): Map<string, RegEntry> => {
    const record = new Map<string, RegEntry>();
    for (const call of regCalls.values()) {
      const key = fragmentless(call.url);
      const existing = record.get(key);
      if (existing === undefined) {
        record.set(key, { url: call.url, state: call.state });
      } else if (call.state === "resolved") {
        existing.state = "resolved";
      } else if (call.state === "pending" && existing.state === "rejected") {
        existing.state = "pending";
      }
    }
    return record;
  };
  // An attach event is decided only by a poll issued after it was recorded:
  // binding events ride the same ordered CDP channel as the poll's
  // round-trips, so the completed poll is proof the registration's start
  // event has arrived, and refusing without it would fault a worker whose
  // registration later rejects. An undecided attach holds the page not
  // quiet so settle cannot return before that poll runs.
  let pollsIssued = 0;
  const attachEvents: Array<{ url: string; pollsAtEvent: number; decided: boolean }> = [];
  const onServiceWorker = (worker: Worker): void => {
    attachEvents.push({ url: worker.url(), pollsAtEvent: pollsIssued, decided: false });
  };

  // Settlement accounting: every observed page request stays pending until
  // its requestfinished or requestfailed event. A width leaves only after
  // an order proof on that observation path: a marker fetch the capture
  // initiates in the page has been seen announced while the quiet
  // condition holds, so every request the page initiated before the
  // marker was already observed. markerSeq counts the markers sent,
  // seenMarkerSeq the newest marker arrival parsed out of its request
  // event; inFlightMarker is the marker this quiet epoch waits on.
  const pending = new Map<Request, { url: string }>();
  let markerSeq = 0;
  let seenMarkerSeq = 0;
  let inFlightMarker = 0;
  let quietEpoch = false;
  let loaded = false;
  // The settle bound and the per-width teardown resolve every settle
  // await through cancelled: the flag is read at each step so a cancelled
  // settle exits silently instead of surfacing a killed-page rejection
  // (the racing bound already rejected for its own reason).
  let settleCancelled = false;
  let settleCancelResolve: (() => void) | null = null;
  const settleCancel = (): void => {
    settleCancelled = true;
    settleCancelResolve?.();
  };
  const cancelled = <T>(work: Promise<T>, fallback: T): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      settleCancelResolve = () => resolve(fallback);
      work.then(
        (value) => resolve(settleCancelled ? fallback : value),
        (err: unknown) => {
          if (settleCancelled) resolve(fallback);
          else reject(err);
        },
      );
    });
  // Every early failure funnels through interception.fail, so the abort
  // wiring lives here: once the capture has failed, the width loop and the
  // settle loop stop issuing page calls, and settle's pending wrapper
  // resolves instead of waiting on a page that is already closing. The
  // flag is read at width-loop entry, right after page.goto, before the
  // NAVIGATED_AWAY continue, and before each subframe frame.evaluate in
  // pageTask; settle's post-poll settleCancelled check is the loop guard.
  let aborted = false;
  const originalFail = interception.fail;
  interception.fail = (err: unknown): void => {
    aborted = true;
    settleCancel();
    originalFail(err);
  };
  // The main-frame document request seen since the last commit: a
  // same-document navigation fires framenavigated without one, so pruning
  // only when it is set cannot drop in-flight requests.
  let docNavSinceFramenav: Request | null = null;
  const onRequest = (req: Request): void => {
    const reqUrl = req.url();
    if (reqUrl.startsWith(`${markerBase}/`)) {
      const seq = Number(reqUrl.slice(markerBase.length + 1));
      if (seq > seenMarkerSeq) seenMarkerSeq = seq;
      return;
    }
    pending.set(req, { url: reqUrl });
    if (req.isNavigationRequest() && req.resourceType() === "document") {
      try {
        if (req.frame() === page.mainFrame()) docNavSinceFramenav = req;
      } catch {
        // A navigation request whose frame is already gone never commits,
        // so it is not a cutoff.
      }
    }
  };
  const onFailed = (req: Request): void => {
    pending.delete(req);
  };
  const onLoad = (): void => {
    loaded = true;
  };
  // A request abandoned by a navigation away emits no terminal event under
  // interception; at the new document's commit every pending entry except
  // the navigation request itself belongs to the old document (a resize
  // can start a srcset request of the old document between the nav request
  // and the commit).
  const onFramenav = (frame: ReturnType<Page["mainFrame"]>): void => {
    if (frame !== page.mainFrame() || docNavSinceFramenav === null) return;
    loaded = false;
    const navReq = docNavSinceFramenav;
    docNavSinceFramenav = null;
    // A committed document re-runs the init script, so its counters restart
    // at zero; the Node side resets here the same way. A script request of
    // the previous document delivered after this point can still inflate
    // seenScriptRequests by one — a narrow residual masking window,
    // accepted because the abandoned entry pruning below already treats
    // that document's in-flight requests as finished.
    seenScriptRequests = 0;
    for (const [abandoned] of pending) {
      if (abandoned !== navReq) {
        const kind: string = abandoned.resourceType();
        if (kind === "fetch" || kind === "xhr") seenScriptRequests -= 1;
        pending.delete(abandoned);
      }
    }
    if (seenScriptRequests < 0) seenScriptRequests = 0;
  };

  // A script-started request is counted in the renderer at call time, so a
  // request whose requestWillBeSent is still in flight to Node keeps
  // pageStarts ahead of seenScriptRequests instead of slipping past the
  // settle boundary unseen — the delivery lag that let a load-handler
  // fetch escape under suite load. fetch and XHR cover the scripted class
  // (including fetches an iframe's own script starts); declarative
  // resources are covered by the marker order proof below.
  let seenScriptRequests = 0;
  const onScriptRequest = (req: Request): void => {
    if (req.url().startsWith(`${markerBase}/`)) return;
    const kind: string = req.resourceType();
    if (kind === "fetch" || kind === "xhr") seenScriptRequests += 1;
  };
  // The binding installs before the init script: both are init scripts
  // replayed in order per document, so the wrapper inside the init script
  // always finds its event channel, in the main frame and in every iframe.
  await context.exposeBinding("__captureRegEvent", (_source: unknown, id: unknown, url: unknown, state: unknown) => {
    if (typeof id === "string" && typeof url === "string" && (state === "pending" || state === "resolved" || state === "rejected")) {
      regCalls.set(id, { url, state });
    }
  });
  await context.addInitScript(() => {
    // Plain JavaScript only: this function's source is serialized into the
    // page, so type syntax would reach the renderer unparseable.
    globalThis.__captureCounts = { fetch: 0, xhr: 0 };
    const counts = globalThis.__captureCounts;
    globalThis.__captureLoadDone = false;
    globalThis.fetch = new Proxy(globalThis.fetch, {
      apply(target, thisArg, args) {
        counts.fetch += 1;
        return Reflect.apply(target, thisArg, args);
      }
    });
    XMLHttpRequest.prototype.send = new Proxy(XMLHttpRequest.prototype.send, {
      apply(target, thisArg, args) {
        counts.xhr += 1;
        return Reflect.apply(target, thisArg, args);
      }
    });
    // This listener registers before any page script, so it runs first in
    // the load dispatch; a zero-delay task queued from inside it runs only
    // after the whole dispatch task, i.e. after every load handler —
    // including a handler that starts a fetch — has executed. Node-side
    // load events can arrive before the renderer finishes dispatching the
    // real event, so this flag is the settlement-relevant signal.
    globalThis.addEventListener("load", () => {
      setTimeout(() => { globalThis.__captureLoadDone = true; }, 0);
    });
    // Service worker registrations are pushed to Node synchronously per
    // call, so the settle boundary decides the refusal instead of the
    // browser's attach-event timing. The counters and the load flag install
    // first, and the wrapper only where the API exists: an insecure-origin
    // capture (plain-http baseUrl or the insecure dist option) has no
    // navigator.serviceWorker.
    // The original promise returns unchanged, so page code sees its own
    // resolution or rejection exactly as before. The random id ties a
    // call's settlement events to its start across frames and documents,
    // whose per-frame counters would collide.
    if (navigator.serviceWorker) {
      const originalRegister = navigator.serviceWorker.register.bind(navigator.serviceWorker);
      navigator.serviceWorker.register = function (scriptURL, options) {
        const push = globalThis.__captureRegEvent;
        const url = new URL(String(scriptURL), document.baseURI).href;
        const id = Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
        const result = originalRegister(scriptURL, options);
        if (push !== undefined) {
          push(id, url, "pending");
          result.then(
            () => { push(id, url, "resolved"); },
            () => { push(id, url, "rejected"); },
          );
        }
        return result;
      };
    }
  });

  await context.route("**/*", invoke);
  context.on("serviceworker", onServiceWorker);
  page.on("request", onRequest);
  page.on("request", onScriptRequest);
  page.on("requestfinished", onFinished);
  page.on("requestfailed", onFailed);
  page.on("load", onLoad);
  page.on("framenavigated", onFramenav);

  // A quiet check is only proof while no request event can still be in
  // flight to Node: pageTask is a renderer round-trip, but requestWillBeSent
  // rides a different CDP emitter and can arrive after it under load. The
  // marker request shares that emitter, so its arrival is itself the proof
  // — no wall-clock quiet interval enters the decision, and the scripted
  // counters keep quiet from opening while the page knows unannounced
  // starts.
  const settle = async (): Promise<void> => {
    settleCancelled = false;
    quietEpoch = false;
    inFlightMarker = 0;
    // One page task: a real macrotask that lets response-driven microtasks
    // and chained work run and start their requests before the next check.
    // The renderer-side started counts ride the same round-trips, so a
    // check that answers them is never behind an undelivered
    // requestWillBeSent for a fetch or XHR.
    const pageTask = async (): Promise<{ starts: number; loadDone: boolean } | null> => {
      pollsIssued += 1;
      const main = await page.evaluate(
        () => new Promise((resolve) => setTimeout(resolve, 0)).then(() => ({
          counts: globalThis.__captureCounts,
          loadDone: globalThis.__captureLoadDone === true
        }))
      );
      if (main.counts === undefined) return null;
      let total: number = main.counts.fetch + main.counts.xhr;
      for (const frame of page.frames()) {
        if (frame === page.mainFrame()) continue;
        if (aborted) break;
        let counts: { fetch: number; xhr: number } | undefined;
        try {
          counts = await frame.evaluate(() => globalThis.__captureCounts);
        } catch {
          // The frame navigated away mid-check; its requests abort and
          // their terminal events arrive as delivered traffic.
          continue;
        }
        if (counts !== undefined) {
          total += counts.fetch + counts.xhr;
        }
      }
      return { starts: total, loadDone: main.loadDone };
    };
    while (true) {
      const pageSide: { starts: number; loadDone: boolean } | null = await cancelled(pageTask(), null);
      if (settleCancelled) return;
      // The registration decision is made here, before the quiet check, on
      // every poll: a resolved entry refuses, a pending entry holds the
      // page not quiet, and a rejected entry excuses its attach event. An
      // attach with no entry refuses — iframes whose entries are gone —
      // but only once a poll issued after the event has run.
      for (const entry of regRecord().values()) {
        if (entry.state === "resolved") {
          interception.fail(new Error(`service worker registered during capture: ${entry.url}`));
          return;
        }
      }
      let undecidedAttach = false;
      for (const attach of attachEvents) {
        if (attach.decided || pollsIssued <= attach.pollsAtEvent) {
          if (!attach.decided) undecidedAttach = true;
          continue;
        }
        const entry = regRecord().get(fragmentless(attach.url));
        if (entry === undefined || entry.state === "resolved") {
          interception.fail(new Error(`service worker registered during capture: ${attach.url}`));
          return;
        }
        if (entry.state === "rejected") attach.decided = true;
        else undecidedAttach = true;
      }
      const quiet: boolean = loaded && pending.size === 0 && !undecidedAttach
        && ![...regRecord().values()].some((entry) => entry.state === "pending")
        && (pageSide === null || (pageSide.loadDone && pageSide.starts <= seenScriptRequests));
      if (!quiet) {
        quietEpoch = false;
        inFlightMarker = 0;
        continue;
      }
      if (!quietEpoch) {
        quietEpoch = true;
        inFlightMarker = 0;
      }
      // The epoch marker arrived while quiet still holds: nothing the
      // page initiated before it can still be unseen.
      if (inFlightMarker !== 0 && seenMarkerSeq >= inFlightMarker) return;
      if (inFlightMarker === 0) {
        markerSeq += 1;
        inFlightMarker = markerSeq;
        const markerUrl = `${markerBase}/${markerSeq}`;
        void sendMarker(markerUrl).catch(() => {
          inFlightMarker = 0;
        });
      }
    }
  };

  let html = "";
  let documentStatus: number | null = null;
  try {
    const navigate = async (): Promise<void> => {
      for (const width of WIDTHS) {
        if (aborted) return;
        await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
        try {
          const nav = await page.goto(url, { waitUntil: "commit", timeout: 30_000 });
          if (aborted) return;
          let timer!: ReturnType<typeof setTimeout>;
          const timedOut: Promise<never> = new Promise((_resolve, reject) => {
            timer = setTimeout(() => {
              settleCancel();
              const urls: string = [...pending.values()].map((entry) => entry.url).join(", ");
              const pendingRegs: string = [...regRecord().values()]
                .filter((entry) => entry.state === "pending")
                .map((entry) => entry.url)
                .join(", ");
              reject(new Error(
                `capture did not settle for route "${route}" at ${width}px within ${settleTimeout}ms; unfinished requests: ${urls}`
                  + (pendingRegs === "" ? "" : `; pending service worker registrations: ${pendingRegs}`),
              ));
            }, settleTimeout);
          });
          try {
            await Promise.race([
              (async (): Promise<void> => {
                if (width === WIDTHS[0]) documentStatus = nav?.status() ?? null;
                if (width === WIDTHS[0] && nav) html = await nav.text();
                if (aborted) {
                  clearTimeout(timer);
                  return;
                }
                await settle();
              })(),
              timedOut,
            ]);
          } finally {
            clearTimeout(timer);
            // Settle's remaining page calls resolve through cancelled()
            // so a bound rejection or an early return never leaves a page
            // call pending to surface as an unhandled rejection at close.
            settleCancel();
          }
        } catch (err) {
          // The page navigated away from this URL; that width is skipped.
          // Any other goto rejection propagates.
          if (err instanceof Error && NAVIGATED_AWAY.test(err.message)) {
            if (aborted) return;
            continue;
          }
          throw err;
        }
      }
    };
    interception.navigate = navigate();
    await Promise.race([interception.navigate, interception.failed]);
  } finally {
    // The route stays installed: unrouting fallback-continues a handler still
    // in flight, so its fulfill fails with "Route is already handled!".
    // captureSite's context.close() ends those handlers instead.
    page.removeListener("request", onRequest);
    page.removeListener("request", onScriptRequest);
    page.removeListener("requestfinished", onFinished);
    page.removeListener("requestfailed", onFailed);
    page.removeListener("load", onLoad);
    page.removeListener("framenavigated", onFramenav);
    context.off("serviceworker", onServiceWorker);
  }

  // Relative needles cover refs written relative to the route URL under both
  // base interpretations (route-as-file and route-as-directory), query
  // preserved, including ../ forms whose resolved path sits outside the route
  // subtree.
  const baseFile = route === "/" ? "/" : route.slice(0, route.lastIndexOf("/") + 1) || "/";
  const baseDir = route === "/" ? "/" : `${route}/`;
  const loadedRefs: Array<{ needle: string; replacement: string }> = [];
  for (const r of responses) {
    if (documentUrls.has(r.url)) continue;
    const u = new URL(r.url);
    const needles = new Set<string>([r.url, u.pathname + u.search]);
    for (const base of [baseFile, baseDir]) {
      const rel = path.posix.relative(base, u.pathname);
      if (rel !== "") needles.add(rel + u.search);
    }
    for (const needle of needles) loadedRefs.push({ needle, replacement: `sha256:${r.sha256}` });
  }
  loadedRefs.sort((a, b) => b.needle.length - a.needle.length);
  const spans = substitutableSpans(html);
  const parts: string[] = [];
  let pos = 0;
  for (const span of spans) {
    parts.push(html.slice(pos, span.start));
    let spanText = html.slice(span.start, span.end);
    for (const { needle, replacement } of loadedRefs) spanText = spanText.split(needle).join(replacement);
    parts.push(spanText);
    pos = span.end;
  }
  parts.push(html.slice(pos));
  const htmlNormalized = parts.join("");

  return {
    htmlNormalized,
    responses,
    formKeys: formKeysFromHtml(html),
    documentStatus,
  };
};

// source.browser is a caller-owned browser to reuse: it is never launched or
// closed here. Without it, captureSite launches headless Chromium (spread with
// launchOptions) and closes it on exit; either way each route gets a fresh context.
export const captureSite = async (source: CaptureSource, observe?: { routeFetchCount: number }): Promise<SiteCapture> => {
  const distMode = "distDir" in source;
  let baseUrl: string;
  let routes: string[];
  let sitemaps: Record<string, string[]>;
  let diskRoot: string | undefined;
  if (distMode) {
    const distDir = path.resolve(source.distDir);
    routes = discoverDistRoutes(distDir);
    sitemaps = sitemapsFromDist(distDir);
    baseUrl = source.insecureDistOrigin === true ? INSECURE_DIST_ORIGIN : LOCAL_ORIGIN;
    diskRoot = distDir;
  } else {
    baseUrl = source.baseUrl.replace(/\/+$/, "");
    routes = source.routes.map(normalizeRoute);
    sitemaps = await sitemapsFromBaseUrl(baseUrl);
  }

  const { chromium } = await import("@playwright/test");
  const { launchTestBrowser } = await import("../../../_shared/libraries/browser-owner/index.mjs");
  const own = source.browser === undefined;
  const browser = source.browser ?? await launchTestBrowser(chromium, { headless: true, ...source.launchOptions } as Record<string, unknown>);
  try {
    // One context per route: an asset request the previous page defers past
    // settlement is cancelled by that context's close instead of bleeding
    // into the next route's capture window.
    let firstFailure: unknown;
    const captured: Record<string, RouteCapture> = {};
    try {
      for (const route of routes) {
        const context = await browser.newContext();
        const interception = createRouteInterception();
        let routeError: unknown;
        try {
          const page = await context.newPage();
          captured[route] = await captureRoute(page, `${baseUrl}${route === "/" ? "/" : route}`, route, interception, diskRoot, observe, source.settleTimeout);
        } catch (err) {
          routeError = err;
          // Mirrored into the interception so handle() can tell teardown of
          // an already-failed capture from a first failure during close.
          interception.fail(err);
        } finally {
          // context.close() is the terminator for in-flight route fetches;
          // their handlers then settle, and context-disposal cancellations
          // are ignored. The width loop's promise is awaited only after the
          // close and the handler drain: the caller is never told the
          // capture failed while its page work is still issuing calls.
          interception.closing = true;
          const teardown = (async () => {
            await context.close();
            while (interception.handlers.size > 0) {
              for (const result of await Promise.allSettled([...interception.handlers])) {
                if (result.status === "rejected" && !(interception.closing && isContextDisposed(result.reason))) interception.fail(result.reason);
              }
            }
            await interception.navigate?.catch(() => undefined);
          })();
          if (routeError !== undefined || interception.firstFailure !== undefined) {
            // The outcome is already decided; teardown is politeness. A browser
            // that misses the close-cancellation of in-flight route.fetch
            // handlers would otherwise hold this drain until the origin server
            // drops the sockets (Node's default requestTimeout is 300s),
            // stretching a failed capture to the test timeout. Handlers left
            // behind reject into the disposed context noiselessly (the 708/712
            // guards already treat closing errors as noise).
            await Promise.race([teardown, new Promise((resolve) => setTimeout(resolve, 10_000))]);
          } else {
            await teardown;
          }
        }
        const failure = routeError ?? interception.firstFailure;
        if (failure !== undefined) {
          firstFailure = failure;
          throw failure;
        }
      }
      return { routes: captured, sitemaps, closedRouteSet: distMode };
    } catch (err) {
      firstFailure ??= err;
      throw firstFailure;
    }
  } finally {
    if (own) await browser.close();
  }
};

export const folderUrlPrefixes = (folders: string[]): string[] =>
  folders
    .map((f) => f.replace(/^\/+/, ""))
    .map((f) => (f.startsWith("public/") ? f.slice("public/".length) : f))
    .filter((f) => f.length > 0)
    .map((f) => `/${f.replace(/\/+$/, "")}/`);

const urlKey = (url: string): string => {
  try {
    const u = new URL(url);
    return u.pathname + u.search;
  } catch {
    return url;
  }
};

const isAllowedAsset = (key: string, folderPrefixes: string[], routePrefixes: string[]): boolean =>
  folderPrefixes.some((p) => key.startsWith(p)) || routePrefixes.some((p) => key === p.slice(0, -1) || key.startsWith(p));

export const compareSites = (live: SiteCapture, candidate: SiteCapture, declared: DeclaredAdditions, knownRoutes: string[] = []): GateResult => {
  const declaredRoutes = new Set(declared.routes.map(normalizeRoute));
  const declaredSitemapUrls = new Set(declared.sitemapUrls.map(normalizeRoute));
  const declaredFormKeys = new Set(declared.formEntries);
  const knownRouteSet = new Set(knownRoutes.map(normalizeRoute));
  const folderPrefixes = folderUrlPrefixes(declared.folders);
  const routePrefixes = [...declaredRoutes].map((r) => `${r === "/" ? "" : r}/`);
  const diffs: GateDiff[] = [];
  const notBuilt: string[] = [];
  let routesCompared = 0;

  const allRoutes = [...new Set([...Object.keys(live.routes), ...Object.keys(candidate.routes)])].sort();
  for (const route of allRoutes) {
    const l = live.routes[route];
    const c = candidate.routes[route];
    // Form-key checks apply to every route the candidate built, including
    // declared routes: a key absent live must be a declared form_entries key,
    // and a dropped live key fails unless the candidate route carries a
    // declared key.
    if (c !== undefined) {
      const liveKeys = l?.formKeys ?? [];
      const routeDeclaresKey = c.formKeys.some((key) => declaredFormKeys.has(key));
      for (const key of c.formKeys) {
        if (!liveKeys.includes(key) && !declaredFormKeys.has(key)) {
          diffs.push({ route, kind: "undeclared", detail: `form key ${key} not in declared form_entries` });
        }
      }
      for (const key of liveKeys) {
        if (!c.formKeys.includes(key) && !routeDeclaresKey) {
          diffs.push({ route, kind: "missing", detail: `form key ${key} removed` });
        }
      }
    }
    if (declaredRoutes.has(route)) continue;
    if (l && !c) {
      if (live.closedRouteSet) diffs.push({ route, kind: "missing", detail: "route built at live commit but absent from candidate build" });
      else notBuilt.push(route);
      continue;
    }
    if (!l && c) {
      diffs.push({ route, kind: "undeclared", detail: "route built in candidate but not present live and not a declared route" });
      continue;
    }
    if (!l || !c) continue;
    routesCompared += 1;

    const nonDoc = (r: CapturedResponse): boolean => {
      try {
        return normalizeRoute(new URL(r.url).pathname) !== route;
      } catch {
        return true;
      }
    };
    const liveAssets = l.responses.filter(nonDoc);
    const candidateAssets = c.responses.filter(nonDoc);

    for (const r of liveAssets) {
      if (candidateAssets.some((o) => o.sha256 === r.sha256)) continue;
      const key = urlKey(r.url);
      if (isAllowedAsset(key, folderPrefixes, routePrefixes)) continue;
      if (candidateAssets.some((o) => urlKey(o.url) === key)) {
        diffs.push({ route, kind: "asset", detail: `response bytes changed at ${key} (sha256:${r.sha256.slice(0, 12)})` });
      } else {
        diffs.push({ route, kind: "missing", detail: `loaded response ${key} (sha256:${r.sha256.slice(0, 12)}) absent from candidate` });
      }
    }
    for (const r of candidateAssets) {
      if (liveAssets.some((o) => o.sha256 === r.sha256)) continue;
      const key = urlKey(r.url);
      if (liveAssets.some((o) => urlKey(o.url) === key)) continue;
      if (isAllowedAsset(key, folderPrefixes, routePrefixes)) continue;
      diffs.push({ route, kind: "undeclared", detail: `new loaded response ${key} (sha256:${r.sha256.slice(0, 12)}) not under a declared folder` });
    }

    if (l.htmlNormalized !== c.htmlNormalized) {
      diffs.push({ route, kind: "html", detail: "normalized markup differs" });
    }

  }

  for (const known of knownRouteSet) {
    if (!(known in live.routes) && !(known in candidate.routes) && !declaredRoutes.has(known)) notBuilt.push(known);
  }
  notBuilt.sort();

  const allSitemaps = [...new Set([...Object.keys(live.sitemaps), ...Object.keys(candidate.sitemaps)])].sort();
  for (const file of allSitemaps) {
    const liveLocs = live.sitemaps[file];
    const candidateLocs = candidate.sitemaps[file] ?? [];
    const liveOrigins = liveLocs === undefined ? undefined : new Set(
      liveLocs.map((loc) => {
        try {
          return new URL(loc).origin;
        } catch {
          return "";
        }
      }),
    );
    for (const loc of liveLocs ?? []) {
      if (!candidateLocs.includes(loc)) diffs.push({ route: file, kind: "missing", detail: `sitemap loc ${loc} dropped` });
    }
    for (const loc of candidateLocs) {
      if ((liveLocs ?? []).includes(loc)) continue;
      let pathname = loc;
      let origin: string | undefined;
      try {
        const u = new URL(loc);
        pathname = u.pathname;
        origin = u.origin;
      } catch {
        // Non-URL loc: pathname is the raw string and there is no origin.
      }
      if (!declaredSitemapUrls.has(normalizeRoute(pathname))) {
        diffs.push({ route: file, kind: "undeclared", detail: `sitemap loc ${loc} not in declared sitemap_urls` });
        continue;
      }
      if (liveOrigins !== undefined && (origin === undefined || !liveOrigins.has(origin))) {
        diffs.push({ route: file, kind: "undeclared", detail: `sitemap loc ${loc} origin not among live origins for ${file}` });
      }
    }
  }

  return { pass: diffs.length === 0, routesCompared, notBuilt, diffs };
};

const runSpawn = async (cmd: string[], cwd?: string): Promise<string> => {
  const proc = realSpawn({ cmd, cwd, stdout: "pipe", stderr: "pipe" });
  const [stdout, stderr, exitCode] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (exitCode !== 0) {
    throw new Error(`command failed (${exitCode}): ${cmd.join(" ")}\n${stderr}`);
  }
  return stdout;
};

export const buildAtCommit = async (repoRoot: string, sha: string): Promise<string> => {
  const parent = mkdtempSync(path.join(os.tmpdir(), "unchanged-output-"));
  const worktree = path.join(parent, "worktree");
  await runSpawn(["git", "-C", repoRoot, "worktree", "add", "--detach", worktree, sha]);
  await runSpawn(["bun", "install", "--frozen-lockfile"], worktree);
  await runSpawn(["bun", "run", "build"], worktree);
  return path.join(worktree, "dist");
};

export const discardBuildTree = async (distDir: string): Promise<void> => {
  const worktree = path.basename(distDir) === "dist" ? path.dirname(distDir) : distDir;
  const commonDir = (await runSpawn(["git", "-C", worktree, "rev-parse", "--path-format=absolute", "--git-common-dir"])).trim();
  await runSpawn(["git", "-C", path.dirname(commonDir), "worktree", "remove", "--force", worktree]);
  realRmSync(path.dirname(worktree), { recursive: true, force: true });
};
