/**
 * unchanged-output.ts — gate that proves running offers are untouched (plan D11, AC7).
 *
 * buildAtCommit builds a commit in a throwaway git worktree with the same
 * `bun install --frozen-lockfile` and `bun run build` every build uses.
 * captureSite serves a dist dir (or takes a base URL) and loads each route in
 * headless Chromium at 390px and 1440px, recording the URL and sha256 of every
 * response loaded at network level — which covers srcset picks, fonts and
 * files fetched by scripts. HTML normalization replaces each loaded-URL
 * reference with `sha256:<digest>` and nothing else; substitution is scoped
 * to URL attributes (href, src, srcset, action, poster) and script/style
 * element text, so prose is never rewritten.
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
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";

// Bound at module load so test stubs installed later never see these spawns.
// See learnings/history/2026-09-18-real-subprocess-spawn-capture.md.
const realSpawn = Bun.spawn;
const realRmSync = rmSync; // fs rm cannot be stubbed by wrangler test stubs; aliased for symmetry with realSpawn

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
};

type CaptureSource = { distDir: string } | { baseUrl: string; routes: string[] };

const WIDTHS = [390, 1440];
const VIEWPORT_HEIGHT = 900;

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

export const serveDistDir = (distDir: string): Promise<{ url: string; close: () => void }> => {
  const root = path.resolve(distDir);
  const candidates = (pathname: string): string[] => {
    const clean = pathname === "/" ? "/index.html" : pathname.replace(/\/+$/, "");
    const direct = path.join(root, clean.replace(/^\/+/, ""));
    if (path.extname(clean)) return [direct];
    return [direct, `${direct}.html`, path.join(direct, "index.html")];
  };
  const server = http.createServer((req, res) => {
    const pathname = decodeURIComponent(new URL(req.url || "/", "http://127.0.0.1").pathname);
    const file = candidates(pathname).find((f) => f.startsWith(root + path.sep) && existsSync(f) && statSync(f).isFile());
    if (!file) {
      res.writeHead(404).end("Not found");
      return;
    }
    res
      .writeHead(200, { "Content-Type": MIME[path.extname(file).toLowerCase()] || "application/octet-stream" })
      .end(readFileSync(file));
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

// Per-route form keys: the ?form=<key> value carried on a form's _redirect
// hidden input (forms.yaml entry keys per R4b). Only input controls named
// _redirect yield keys; unrelated links carrying a form= query do not.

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

// A string literal starting at i (single, double, or backtick quote).
// Returns its content span or null; interpolated templates are rejected by
// the caller against the original text.
const stringLiteralAt = (text: string, i: number): TextSpan | null => {
  const q = text[i];
  if (q !== '"' && q !== "'" && q !== "`") return null;
  let j = i + 1;
  while (j < text.length) {
    if (text[j] === "\\") {
      j += 2;
      continue;
    }
    if (text[j] === q) return { start: i + 1, end: j };
    if (text[j] === "\n") return null;
    j += 1;
  }
  return null;
};

// Returns a copy of script text the same length where string-literal bodies
// and comments are blanked to spaces. Quotes are kept so literals still open
// and close in the masked text at identical offsets; newlines are preserved
// so line boundaries (and single-line strings) end where they do in the
// original. Template literals are nesting-aware: ${} holes scan as code
// with brace-depth tracking (strings, comments and nested templates inside
// them still mask), so a loader call inside a hole still matches while
// content inside nested template text never does. A "/" starts a comment
// only as "//" or "/*"; regex literals containing those sequences
// over-mask, which also fails safe.
const maskScriptText = (text: string): string => {
  const chars = text.split("");
  const blank = (ch: string): string => (ch === "\n" || ch === "\r" ? ch : " ");
  const space2 = (j: number): void => {
    chars[j] = " ";
    if (j + 1 < text.length) chars[j + 1] = " ";
  };
  // Masks a ' or " literal starting at j. Returns the index after the
  // closing quote, or at the newline/EOF that ends an unterminated literal.
  const scanString = (j: number): number => {
    const q = text[j];
    j += 1;
    while (j < text.length) {
      if (text[j] === "\\") {
        space2(j);
        j += 2;
        continue;
      }
      if (text[j] === q) return j + 1;
      if (text[j] === "\n" || text[j] === "\r") return j;
      chars[j] = blank(text[j]);
      j += 1;
    }
    return j;
  };
  // Scans code from j, masking strings, comments and template literals.
  // With inHole, the } at brace depth 0 closes a ${} hole (returns at its
  // index); otherwise the run ends only at EOF.
  const scanCode = (j: number, inHole: boolean): number => {
    let depth = 0;
    while (j < text.length) {
      const ch = text[j];
      if (ch === '"' || ch === "'") {
        j = scanString(j);
        continue;
      }
      if (ch === "`") {
        j = scanTemplate(j);
        continue;
      }
      if (ch === "/" && text[j + 1] === "/") {
        space2(j);
        j += 2;
        while (j < text.length && text[j] !== "\n" && text[j] !== "\r") {
          chars[j] = " ";
          j += 1;
        }
        continue;
      }
      if (ch === "/" && text[j + 1] === "*") {
        space2(j);
        j += 2;
        while (j < text.length) {
          if (text[j] === "*" && text[j + 1] === "/") {
            space2(j);
            j += 2;
            break;
          }
          chars[j] = blank(text[j]);
          j += 1;
        }
        continue;
      }
      if (ch === "{") depth += 1;
      else if (ch === "}") {
        if (depth === 0 && inHole) return j;
        depth = Math.max(depth - 1, 0);
      }
      j += 1;
    }
    return j;
  };
  // Masks a template literal starting at j. Raw text masks; ${ stays
  // literal and its hole scans as code (strings, comments and nested
  // templates inside still mask); the } closing a hole returns to template
  // text. Returns the index after the closing backtick, or EOF.
  const scanTemplate = (j: number): number => {
    j += 1;
    while (j < text.length) {
      if (text[j] === "\\") {
        space2(j);
        j += 2;
        continue;
      }
      if (text[j] === "`") return j + 1;
      if (text[j] === "$" && text[j + 1] === "{") {
        j = scanCode(j + 2, true);
        continue;
      }
      chars[j] = blank(text[j]);
      j += 1;
    }
    return j;
  };
  scanCode(0, false);
  return chars.join("");
};

// String-literal spans in resource-reference positions inside script text:
// every string-literal argument of a loader call, static import/export
// module specifiers, and every literal in a .src assignment up to the
// statement end. All other code and content stays literal. Patterns run on a
// masked copy (strings and comments blanked, quotes kept, length preserved)
// so literals extract from the original text at identical offsets.
const SCRIPT_CALL_RE = /\b(?:fetch|require|open|sendBeacon|importScripts)\s*\(|(?:^|[^\w$])import\s*\(|new\s+(?:URL|WebSocket|EventSource|Worker|SharedWorker|Request)\s*\(|\.src\s*=\s*/g;
// A module specifier is the literal directly after a bare `import` or after
// the `from` closing an import/export clause; export initializers are content.
const SCRIPT_MODULE_RE = /(?:^|[^\w$.])import\s*(?=["'])|\b(?:import|export)\b[^;"'`]*?\bfrom\s*(?=["'])/g;

const scriptRefSpans = (text: string, base: number): TextSpan[] => {
  const masked = maskScriptText(text);
  const spans: TextSpan[] = [];
  // A literal at i in the masked text becomes a span; content comes from the
  // original. Interpolated templates are dynamic, so they never match a
  // concrete needle and are left literal as before.
  const pushLiteral = (i: number): number => {
    const lit = stringLiteralAt(masked, i);
    if (lit === null) return i;
    if (!(masked[i] === "`" && text.slice(lit.start, lit.end).includes("${"))) {
      spans.push({ start: base + lit.start, end: base + lit.end });
    }
    return lit.end; // closing quote; the scan loop's +1 moves past it
  };
  for (const m of masked.matchAll(SCRIPT_CALL_RE)) {
    const end = (m.index ?? 0) + m[0].length;
    if (m[0].endsWith("(")) {
      // Loader call: every string literal in the argument list is a span.
      // Nested calls re-match the regex, which only widens spans; spans only
      // substitute loaded-reference needles, so over-selection is harmless.
      let depth = 0;
      for (let i = end - 1; i < masked.length; i += 1) {
        const ch = masked[i];
        if (ch === "(" || ch === "[" || ch === "{") depth += 1;
        else if (ch === ")" || ch === "]" || ch === "}") {
          depth -= 1;
          if (depth <= 0) break;
        } else if (ch === '"' || ch === "'" || ch === "`") {
          i = pushLiteral(i);
        }
      }
    } else {
      // .src= assignment: every literal up to the statement end (; or
      // newline) is a span. Semicolons and raw newlines inside literals are
      // masked, so the statement end sits at real code structure.
      for (let i = end; i < masked.length; i += 1) {
        const ch = masked[i];
        if (ch === ";" || ch === "\n" || ch === "\r") break;
        if (ch === '"' || ch === "'" || ch === "`") i = pushLiteral(i);
      }
    }
  }
  for (const m of masked.matchAll(SCRIPT_MODULE_RE)) {
    pushLiteral((m.index ?? 0) + m[0].length);
  }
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

const formKeysFromHtml = (html: string): string[] => {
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
    if (m) keys.push(m[1]);
  }
  return keys.sort();
};

const captureRoute = async (page: Page, url: string, route: string): Promise<RouteCapture> => {
  const responses: CapturedResponse[] = [];
  const seen = new Set<string>();
  const documentUrls = new Set<string>();
  const pending: Promise<void>[] = [];
  const onResponse = (res: { url: () => string; request: () => { resourceType: () => string }; body: () => Promise<Buffer> }): void => {
    if (res.request().resourceType() === "document") documentUrls.add(res.url());
    pending.push(
      res
        .body()
        .then((body) => {
          const key = `${res.url()}\n${sha256Hex(body)}`;
          if (!seen.has(key)) {
            seen.add(key);
            responses.push({ url: res.url(), sha256: sha256Hex(body) });
          }
        })
        .catch(() => undefined),
    );
  };
  page.on("response", onResponse);

  let html = "";
  try {
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
      const nav = await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
      if (width === WIDTHS[0] && nav) html = await nav.text();
    }
  } finally {
    page.removeListener("response", onResponse);
  }
  await Promise.all(pending);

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
  };
};

export const captureSite = async (source: CaptureSource): Promise<SiteCapture> => {
  const distMode = "distDir" in source;
  let baseUrl: string;
  let routes: string[];
  let sitemaps: Record<string, string[]>;
  let close: () => void = () => undefined;
  if (distMode) {
    const distDir = path.resolve(source.distDir);
    routes = discoverDistRoutes(distDir);
    sitemaps = sitemapsFromDist(distDir);
    const served = await serveDistDir(distDir);
    baseUrl = served.url;
    close = served.close;
  } else {
    baseUrl = source.baseUrl.replace(/\/+$/, "");
    routes = source.routes.map(normalizeRoute);
    sitemaps = await sitemapsFromBaseUrl(baseUrl);
  }

  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext();
    const page = await context.newPage();
    const captured: Record<string, RouteCapture> = {};
    for (const route of routes) {
      captured[route] = await captureRoute(page, `${baseUrl}${route === "/" ? "/" : route}`, route);
    }
    await context.close();
    return { routes: captured, sitemaps, closedRouteSet: distMode };
  } finally {
    await browser.close();
    close();
  }
};

const folderUrlPrefixes = (folders: string[]): string[] =>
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
