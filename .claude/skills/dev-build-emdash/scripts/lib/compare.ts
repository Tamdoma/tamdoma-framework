/**
 * Page capture and comparison for the EmDash crawl (verification 1a).
 * capturePage fetches one page plus sha1, size and delivery status of each
 * img it references, the page's CSS (every linked stylesheet's text plus
 * inline style bodies, failures recorded by href), and the SHA-256 of each
 * fetched module script's banner-stripped body keyed by its src attribute.
 * A src that resolves to the page's own /_image route is a
 * transform: its href names the original under /_emdash/api/media/file/, and
 * that original's bytes supply the sha1 so the rendition compares against the
 * approved original. A served src whose ok bytes sharp cannot decode as an
 * image is a delivery failure.
 * capturePage also content-keys hashed asset references in the captured HTML:
 * every URL of the shape /_astro/ or /_assets/ + basename + dot hash + .js or
 * .css (component-url, renderer-url, modulepreload hrefs, script srcs) is
 * fetched once per page, hashed SHA-256 over the banner-stripped body, and
 * every occurrence of the URL string in the returned html is replaced with
 * asset:<hash> — the D11 module-chunk mechanism extended to attribute-carried
 * asset URLs, since the static fixture emits /_assets/ and EmDash /_astro/
 * with unrelated per-pipeline hashes. Unfetchable URLs stay raw, so a missing
 * asset surfaces as a compare mismatch instead of hiding. Script srcs get the
 * same replacement as every other attribute: the scripts aspect then reads
 * the asset:<hash> string through its raw-src fallback key, which is the same
 * banner-stripped content hash the moduleChunks mechanism would key by, so
 * the two mechanisms coexist with identical semantics.
 * astro-island uid attributes are stripped in normalizeHtml (normalize.ts
 * rule 6), not here: capture keeps the raw page bytes minus asset noise.
 * comparePages is pure and applies the normalizer plus the equality set:
 * status, title, meta description, canonical, robots, JSON-LD, heading
 * order, ordered section text, section structure and classes, image sha1,
 * alt, dimensions, crop via style, per-image size budget, links,
 * navigation, forms, scripts (module src scripts key by the captured
 * content hash, other src scripts by raw src, inline bodies exact after the
 * adapter banner strip), the static-to-EmDash css class check, and
 * bidirectional prose check.
 * Every issue names route and aspect. Prose only on EmDash is
 * TEXT_NOT_ON_STATIC, all other diffs are COMPARE_MISMATCH.
 * Images are matched by order. Only img src is fetched, not srcset,
 * picture source, or data URLs.
 * ponytail: the css "class is defined" scan matches raw selector tokens
 * and unescapes each token before comparison, so escaped fractional names
 * compare exactly — a token inside a string or url() still counts as a
 * definition, which only ever weakens the check. Upgrade path is a real
 * CSS parser pass if that noise class ever surfaces.
 */

import { parse, type HTMLElement } from "node-html-parser";
import { createHash } from "node:crypto";
import sharp from "sharp";
import * as babelParser from "@babel/parser";
import traverseModule from "@babel/traverse";
import { normalizeHtml } from "./normalize";

const traverse = (traverseModule as { default?: typeof traverseModule }).default ?? traverseModule;

export const IMAGE_SIZE_BUDGET = 20 * 1024 * 1024;

const ADAPTER_BANNER = "globalThis.process??={},globalThis.process.env??={};";
// Hashed asset reference: /_astro/ or /_assets/ prefix, a basename, a dot,
// an 8+ character hash segment, then .js or .css. The 8+ hash length keeps
// unhashed dotted names (client.svelte.js) out while matching every hash
// shape the two pipelines emit (ProbeCounter.D8PpwfXQ.js, client.svelte.BwUZ9cc8.js).
const HASHED_ASSET_URL = /\/_astro\/[^\s"'<>]*\.[A-Za-z0-9_-]{8,}\.(?:js|css)\b|\/_assets\/[^\s"'<>]*\.[A-Za-z0-9_-]{8,}\.(?:js|css)\b/g;
const TRANSFORM_PATHNAME = "/_image";
const MEDIA_FILE_PREFIX = "/_emdash/api/media/file/";

export type CompareCode = "COMPARE_MISMATCH" | "TEXT_NOT_ON_STATIC";

export interface CapturedImage {
  src: string;
  alt: string | null;
  width: string | null;
  height: string | null;
  style: string | null;
  sha1: string | null;
  size: number | null;
  original: string | null;
  fetchFailed: boolean;
  deliveryFailed: boolean;
}

export interface CapturedPage {
  route: string;
  url: string;
  status: number;
  // The served page bytes verbatim — the crawl writes this into dist-emdash
  // as the route snapshot, so hashed asset URLs must stay real here.
  html: string;
  // The comparison-keyed variant: hashed asset URLs replaced with their
  // content keys so bundle-shape noise never reaches the diff. comparePages
  // reads this, never html.
  keyedHtml: string;
  images: CapturedImage[];
  css?: { text: string; failed: string[] };
  moduleChunks?: Record<string, string>;
}

export interface CompareIssue {
  route: string;
  aspect: string;
  code: CompareCode;
  detail: string;
}

export interface CompareOptions {
  mediaMap?: Readonly<Record<string, string>>;
  assetMap?: Readonly<Record<string, string>>;
}

function sha1Hex(bytes: ArrayBuffer): string {
  return createHash("sha1").update(Buffer.from(bytes)).digest("hex");
}

function sha256Hex(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

function stripAdapterBanner(body: string): string {
  return body.startsWith(ADAPTER_BANNER) ? body.slice(ADAPTER_BANNER.length) : body;
}

function canonicalizeChunkBody(body: string): string {
  const stripped = stripAdapterBanner(body);
  return stripped.replace(/((?:from|import)\s*["'`][^"'`]*)\.[A-Za-z0-9_-]{8,}(\.(?:js|css))(["'`])/g, "$1$2$3");
}

// One scanned module body: literal contents (strings, template quasis,
// regex sources, numbers), member-access names and import specifiers. The
// scan is a babel AST walk, not a character scanner: minified chunks write
// `import{x}from"./a.js"` with no space after the keyword, regex literals
// can carry quotes and double slashes a character scanner misreads as
// string or comment starts, and string contents must never be mistaken for
// statements.
interface ScannedModule {
  entries: string[];
  importSpecifiers: string[];
}

const GLOBAL_SURFACE_NAMES: ReadonlySet<string> = new Set([
  "window",
  "document",
  "self",
  "navigator",
  "customElements",
  "IntersectionObserver",
  "MutationObserver",
  "location",
  "localStorage",
  "sessionStorage",
  "performance",
]);

function isLinkageSource(node: { type: string }, parent: { type: string } | undefined): boolean {
  return parent !== undefined && (parent.type === "ImportDeclaration" || parent.type === "ExportNamedDeclaration" || parent.type === "ExportAllDeclaration") && node.type === "StringLiteral";
}

function scanModuleBody(body: string): ScannedModule {
  const ast = babelParser.parse(body, { sourceType: "module" });
  const entries: string[] = [];
  const specifiers: string[] = [];
  traverse(ast, {
    StringLiteral(path) {
      const parent = path.parentPath === null ? undefined : path.parentPath.node;
      if (isLinkageSource(path.node, parent)) return;
      entries.push(path.node.value);
    },
    NumericLiteral(path) {
      entries.push(String(path.node.value));
    },
    TemplateLiteral(path) {
      for (const quasi of path.node.quasis) {
        entries.push(quasi.value.cooked === undefined || quasi.value.cooked === null ? quasi.value.raw : quasi.value.cooked);
      }
    },
    RegExpLiteral(path) {
      entries.push("/" + path.node.pattern + "/" + path.node.flags);
    },
    MemberExpression(path) {
      if (!path.node.computed && path.node.property.type === "Identifier") {
        entries.push("." + path.node.property.name);
      }
    },
    OptionalMemberExpression(path) {
      if (!path.node.computed && path.node.property.type === "Identifier") {
        entries.push("." + path.node.property.name);
      }
    },
    Identifier(path) {
      if (GLOBAL_SURFACE_NAMES.has(path.node.name)) entries.push(path.node.name);
    },
    ImportDeclaration(path) {
      if (/^\.{1,2}\//.test(path.node.source.value)) specifiers.push(path.node.source.value);
    },
    ExportNamedDeclaration(path) {
      if (path.node.source !== null && path.node.source !== undefined && /^\.{1,2}\//.test(path.node.source.value)) specifiers.push(path.node.source.value);
    },
    ExportAllDeclaration(path) {
      if (/^\.{1,2}\//.test(path.node.source.value)) specifiers.push(path.node.source.value);
    },
  });
  return { entries: entries, importSpecifiers: specifiers };
}

// Relative import/export specifiers of one chunk body. Hash segments stay as
// written so resolution finds the emitted file; they never enter fingerprints.
function chunkImportSpecifiers(body: string): string[] {
  return scanModuleBody(body).importSpecifiers;
}

// Fingerprint entries of one module body across the bundle shapes astro
// emits: literals (string, template, regex and numeric contents) plus
// member-access and global-surface identifier names, linkage excluded
// (specifiers are bundling, not behavior), deduplicated and sorted. The same
// module minifies into different shapes per build — constants fold or stay
// hoisted, module graphs split or inline — but literals, builtin member
// names and remaining globals survive every shape. Minified local variable
// names do not survive and are deliberately absent. Numeric literals carry
// behavioral meaning (observer thresholds, timing constants) and rollup
// emits one canonical numeric form per shape, so they belong in the
// fingerprint.
function moduleLiteralsAndNames(body: string): string[] {
  const scanned = scanModuleBody(stripAdapterBanner(canonicalizeChunkBody(body)));
  return [...new Set(scanned.entries)].sort();
}

// Fingerprint of one module script across the bundle shapes astro emits:
// literals plus identifier names of the body, deduplicated and sorted. Inline
// bodies are self-contained graphs in practice (astro inlines with all
// imports bundled); external chunks use fingerprintModuleGraph instead.
function moduleScriptFingerprint(body: string): string {
  return sha256Hex(moduleLiteralsAndNames(body).join("\n"));
}

// Recursive fingerprint of an external module chunk and the relative-import
// graph below it. Import edges are linkage: they contribute traversal but no
// content, so the same module emitted as one inline script or as a
// bootstrap-plus-observer chunk pair fingerprints equal.
// ponytail: an unfetchable nested chunk contributes nothing, so a partial
// graph fingerprints smaller than a complete one; nested fetch failures are
// not distinguished from absent imports.
async function fingerprintModuleGraph(rootBody: string, rootUrl: URL): Promise<string> {
  const parts: string[][] = [];
  const visited = new Set<string>([rootUrl.href]);
  async function walk(body: string, base: URL): Promise<void> {
    parts.push(moduleLiteralsAndNames(body));
    for (const spec of chunkImportSpecifiers(body)) {
      let next: URL;
      try {
        next = new URL(spec, base);
      } catch {
        continue;
      }
      if (visited.has(next.href)) continue;
      visited.add(next.href);
      const bytes = await fetchImageBytes(next.href);
      if (bytes === null) continue;
      await walk(Buffer.from(bytes).toString("utf8"), next);
    }
  }
  await walk(rootBody, rootUrl);
  const union = new Set<string>();
  for (const part of parts) {
    for (const entry of part) union.add(entry);
  }
  return sha256Hex([...union].sort().join("\n"));
}

async function fetchImageBytes(href: string): Promise<ArrayBuffer | null> {
  try {
    const res = await fetch(href);
    if (!res.ok) return null;
    return await res.arrayBuffer();
  } catch {
    return null;
  }
}

async function decodesAsImage(bytes: ArrayBuffer): Promise<boolean> {
  try {
    await sharp(Buffer.from(bytes)).raw().toBuffer();
    return true;
  } catch {
    return false;
  }
}

type TransformOriginal = { kind: "invalid" } | { kind: "ordinary" } | { kind: "media"; url: URL };

function transformOriginal(served: URL, page: URL): TransformOriginal {
  const href = served.searchParams.get("href");
  if (href === null || href === "") return { kind: "invalid" };
  let target: URL;
  try {
    target = new URL(href, page.href);
  } catch {
    return { kind: "invalid" };
  }
  return target.origin === page.origin && target.pathname.startsWith(MEDIA_FILE_PREFIX)
    ? { kind: "media", url: target }
    : { kind: "ordinary" };
}

function attr(node: HTMLElement, name: string): string | null {
  const value = node.getAttribute(name);
  return value === undefined ? null : value;
}

function collapsedText(value: string): string {
  return value.trim();
}

function elementText(node: HTMLElement): string {
  return collapsedText(node.text);
}

function originOf(url: string): string | null {
  try {
    return new URL(url).origin;
  } catch {
    return null;
  }
}

export async function capturePage(url: URL): Promise<CapturedPage> {
  const href = url.href;
  const route = url.pathname;
  let status = 0;
  let html = "";
  try {
    const res = await fetch(href);
    status = res.status;
    html = await res.text();
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    throw new Error("CAPTURE_FETCH_FAILED: GET " + JSON.stringify(href) + ": " + message);
  }
  const root = parse(html);
  const nodes = root.querySelectorAll("img");
  const images: CapturedImage[] = [];
  for (const node of nodes) {
    const src = attr(node, "src") === null ? "" : (attr(node, "src") as string);
    const alt = attr(node, "alt");
    const width = attr(node, "width");
    const height = attr(node, "height");
    const style = attr(node, "style");
    let sha1: string | null = null;
    let size: number | null = null;
    let original: string | null = null;
    let fetchFailed = false;
    let deliveryFailed = false;
    if (src.length > 0 && src.toLowerCase().slice(0, 5) !== "data:") {
      let resolved: URL | null = null;
      try {
        resolved = new URL(src, href);
      } catch {
        resolved = null;
      }
      if (resolved === null) {
        fetchFailed = true;
      } else {
        const bytes = await fetchImageBytes(resolved.href);
        deliveryFailed = bytes === null ? true : !(await decodesAsImage(bytes));
        if (bytes !== null) size = bytes.byteLength;
        let identityBytes: ArrayBuffer | null = bytes;
        if (resolved.origin === url.origin && resolved.pathname === TRANSFORM_PATHNAME) {
          const target = transformOriginal(resolved, url);
          if (target.kind === "invalid") {
            identityBytes = null;
          } else if (target.kind === "media") {
            original = target.url.pathname;
            identityBytes = await fetchImageBytes(target.url.href);
          }
        }
        fetchFailed = identityBytes === null;
        sha1 = identityBytes === null ? null : sha1Hex(identityBytes);
      }
    }
    images.push({ src: src, alt: alt, width: width, height: height, style: style, sha1: sha1, size: size, original: original, fetchFailed: fetchFailed, deliveryFailed: deliveryFailed });
  }
  const cssParts: string[] = [];
  const cssFailed: string[] = [];
  for (const node of root.querySelectorAll("link")) {
    const rel = attr(node, "rel");
    if (rel === null || rel.toLowerCase() !== "stylesheet") continue;
    const linkHref = attr(node, "href");
    if (linkHref === null) continue;
    let cssUrl: URL | null = null;
    try {
      cssUrl = new URL(linkHref, href);
    } catch {
      cssUrl = null;
    }
    const cssBytes = cssUrl === null ? null : await fetchImageBytes(cssUrl.href);
    if (cssBytes === null) {
      cssFailed.push(linkHref);
    } else {
      cssParts.push(Buffer.from(cssBytes).toString("utf8"));
    }
  }
  for (const node of root.querySelectorAll("style")) {
    cssParts.push(node.innerHTML);
  }
  const moduleChunks: Record<string, string> = {};
  for (const node of root.querySelectorAll("script")) {
    const scriptType = attr(node, "type");
    if (scriptType === null || scriptType.toLowerCase() !== "module") continue;
    const src = attr(node, "src");
    if (src === null) continue;
    let chunkUrl: URL | null = null;
    try {
      chunkUrl = new URL(src, href);
    } catch {
      chunkUrl = null;
    }
    if (chunkUrl === null) continue;
    const chunkBytes = await fetchImageBytes(chunkUrl.href);
    if (chunkBytes === null) continue;
    moduleChunks[src] = await fingerprintModuleGraph(Buffer.from(chunkBytes).toString("utf8"), chunkUrl);
  }
  const hashedAssets = new Set<string>();
  for (const match of html.matchAll(HASHED_ASSET_URL)) {
    hashedAssets.add(match[0]);
  }
  let keyedHtml = html;
  for (const asset of hashedAssets) {
    let assetUrl: URL | null = null;
    try {
      assetUrl = new URL(asset, href);
    } catch {
      assetUrl = null;
    }
    if (assetUrl === null) continue;
    const assetBytes = await fetchImageBytes(assetUrl.href);
    if (assetBytes === null) continue;
    const assetBody = Buffer.from(assetBytes).toString("utf8");
    const key = asset.endsWith(".css")
      ? "asset:" + sha256Hex(canonicalizeChunkBody(assetBody))
      : "asset:" + await fingerprintModuleGraph(assetBody, assetUrl);
    keyedHtml = keyedHtml.split(asset).join(key);
  }
  return {
    route: route,
    url: href,
    status: status,
    html: html,
    keyedHtml: keyedHtml,
    images: images,
    css: { text: cssParts.join("\n"), failed: cssFailed },
    moduleChunks: moduleChunks,
  };
}

function issue(route: string, aspect: string, code: CompareCode, detail: string): CompareIssue {
  return { route: route, aspect: aspect, code: code, detail: detail };
}

function compareStatus(route: string, a: CapturedPage, b: CapturedPage): CompareIssue[] {
  if (a.status === b.status) return [];
  return [issue(route, "status", "COMPARE_MISMATCH", "status " + String(a.status) + " != " + String(b.status))];
}

function singleText(root: HTMLElement, selector: string): string | null {
  const node = root.querySelector(selector);
  if (node === null) return null;
  return elementText(node);
}

function metaContent(root: HTMLElement, name: string): string | null {
  const nodes = root.querySelectorAll("meta");
  for (const node of nodes) {
    const hit = attr(node, "name");
    if (hit !== null && hit.toLowerCase() === name) {
      return attr(node, "content");
    }
  }
  return null;
}

// Robots meta compares as a token set: comma-separated, lowercased and
// trimmed, with the defaults index and follow dropped — an absent meta is
// the empty set, which those defaults already mean.
function robotsTokens(content: string | null): Set<string> {
  const tokens = new Set<string>();
  if (content === null) {
    return tokens;
  }
  for (const raw of content.split(",")) {
    const token = raw.trim().toLowerCase();
    if (token !== "" && token !== "index" && token !== "follow") {
      tokens.add(token);
    }
  }
  return tokens;
}

function canonicalHref(root: HTMLElement): string | null {
  const nodes = root.querySelectorAll("link");
  for (const node of nodes) {
    const rel = attr(node, "rel");
    if (rel !== null && rel.toLowerCase() === "canonical") {
      return attr(node, "href");
    }
  }
  return null;
}

function jsonLdBlocks(root: HTMLElement): string[] {
  const nodes = root.querySelectorAll("script");
  const out: string[] = [];
  for (const node of nodes) {
    const type = attr(node, "type");
    if (type !== null && type.toLowerCase() === "application/ld+json") {
      out.push(node.innerHTML);
    }
  }
  return out;
}

function headings(root: HTMLElement): string[] {
  const nodes = root.querySelectorAll("h1,h2,h3,h4,h5,h6");
  return nodes.map(function (node: HTMLElement): string {
    return node.tagName.toLowerCase() + ":" + elementText(node);
  });
}

function sectionTexts(root: HTMLElement): string[] {
  return root.querySelectorAll("section").map(function (node: HTMLElement): string {
    return elementText(node);
  });
}

function sectionStructure(root: HTMLElement): string[] {
  return root.querySelectorAll("section").map(function (node: HTMLElement): string {
    const id = attr(node, "id") === null ? "" : (attr(node, "id") as string);
    const cls = attr(node, "class") === null ? "" : (attr(node, "class") as string);
    const kids = node.querySelectorAll("*").map(function (kid: HTMLElement): string {
      const tag = kid.tagName.toLowerCase();
      const c = attr(kid, "class") === null ? "" : (attr(kid, "class") as string);
      return tag + "." + c;
    });
    return "section#" + id + "." + cls + "|" + kids.join(",");
  });
}

function links(root: HTMLElement): string[] {
  return root.querySelectorAll("a").map(function (node: HTMLElement): string {
    const href = attr(node, "href") === null ? "" : (attr(node, "href") as string);
    return href + "|" + elementText(node);
  });
}

function navHtml(root: HTMLElement): string[] {
  return root.querySelectorAll("nav").map(function (node: HTMLElement): string {
    return node.outerHTML;
  });
}

function formSignatures(root: HTMLElement): string[] {
  return root.querySelectorAll("form").map(function (node: HTMLElement): string {
    const action = attr(node, "action") === null ? "" : (attr(node, "action") as string);
    const method = attr(node, "method") === null ? "" : (attr(node, "method") as string).toLowerCase();
    const fields = node.querySelectorAll("input,select,textarea,button").map(function (kid: HTMLElement): string {
      const tag = kid.tagName.toLowerCase();
      const type = attr(kid, "type") === null ? "" : (attr(kid, "type") as string);
      const name = attr(kid, "name") === null ? "" : (attr(kid, "name") as string);
      const required = attr(kid, "required") === null ? "" : "required";
      return tag + ":" + type + ":" + name + ":" + required;
    });
    return action + "|" + method + "|" + fields.join(",");
  });
}

function scriptSources(root: HTMLElement, moduleChunks: Record<string, string> | undefined): string[] {
  const chunks = moduleChunks === undefined ? {} : moduleChunks;
  const out: string[] = [];
  for (const node of root.querySelectorAll("script")) {
    const nodeType = attr(node, "type");
    // application/ld+json is data, not behavior: the json-ld aspect compares
    // it for content, and its head position can differ without a defect.
    if (nodeType !== null && nodeType.toLowerCase() === "application/ld+json") continue;
    const src = attr(node, "src");
    if (src !== null) {
      const isModule = nodeType !== null && nodeType.toLowerCase() === "module";
      const chunkHash = chunks[src];
      if (isModule && chunkHash !== undefined) {
        out.push("module:" + chunkHash);
      } else if (isModule && /^asset:[a-f0-9]{64}$/.test(src)) {
        // hashed chunk URLs are content-keyed in the html before parsing;
        // the key is the same graph fingerprint inline module scripts use,
        // so both emission shapes must surface under one prefix.
        out.push("module:" + src.slice("asset:".length));
      } else {
        out.push("src:" + src);
      }
    } else {
      const body = stripAdapterBanner(node.innerHTML.trim());
      if (body.length === 0) continue;
      const isModule = nodeType !== null && nodeType.toLowerCase() === "module";
      out.push(isModule ? "module:" + moduleScriptFingerprint(body) : "inline:" + collapsedText(body));
    }
  }
  return out;
}

// Class selector tokens decoded one at a time from the raw stylesheet.
// Tokens are matched before unescaping so an escape inside a fractional
// utility name (.py-1\.5 for the py-1.5 class) never reads as a definition
// of its integer prefix: the token `py-1\.5` unescapes to `py-1.5`, which
// is not `py-1`. Selector scanning stays regex-based text matching, so a
// class token inside a string or a url() can count as defined; that
// direction only ever weakens the check, never invents a missing class.
function classDefinedInCss(css: string, className: string): boolean {
  for (const match of css.matchAll(/\.((?:\\.|[^\\.\s>+~{},:;()\[\]#])+)/g)) {
    const token = match[1].replace(/\\(.)/g, "$1");
    if (token === className) return true;
  }
  return false;
}

function htmlClasses(root: HTMLElement): string[] {
  const classes = new Set<string>();
  for (const node of root.querySelectorAll("*")) {
    const cls = attr(node, "class");
    if (cls === null) continue;
    for (const name of cls.split(/\s+/)) {
      if (name.length > 0) classes.add(name);
    }
  }
  return [...classes].sort();
}

// One-directional: a class the static page's HTML uses and the static CSS
// defines must be defined in the CSS the EmDash page serves. Classes the
// static CSS never defines are skipped, so EmDash-only layout utilities and
// dynamic classes can never false-positive.
function compareCss(route: string, staticRoot: HTMLElement, approved: CapturedPage, emdash: CapturedPage): CompareIssue[] {
  const staticCss = approved.css === undefined ? "" : approved.css.text;
  const emdashCss = emdash.css === undefined ? "" : emdash.css.text;
  const out: CompareIssue[] = [];
  for (const className of htmlClasses(staticRoot)) {
    if (!classDefinedInCss(staticCss, className)) continue;
    if (classDefinedInCss(emdashCss, className)) continue;
    out.push(issue(route, "css", "COMPARE_MISMATCH", "class " + JSON.stringify(className) + " is defined in the static CSS but missing from the EmDash CSS"));
  }
  return out;
}

function proseBlocks(root: HTMLElement): string[] {
  const out: string[] = [];
  for (const node of root.querySelectorAll("p")) {
    const text = elementText(node);
    if (text.length > 0) out.push(text);
  }
  return out;
}

function equalLists(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function compareImages(route: string, a: CapturedPage, b: CapturedPage): CompareIssue[] {
  const out: CompareIssue[] = [];
  if (a.images.length !== b.images.length) {
    out.push(issue(route, "images", "COMPARE_MISMATCH", "image count " + String(a.images.length) + " != " + String(b.images.length)));
  }
  const count = Math.min(a.images.length, b.images.length);
  for (let i = 0; i < count; i++) {
    const ea = a.images[i] as CapturedImage;
    const ab = b.images[i] as CapturedImage;
    const label = "image[" + String(i) + "] src " + JSON.stringify(ea.src);
    const fetchFailed = ea.fetchFailed || ab.fetchFailed;
    if (fetchFailed || ea.sha1 !== ab.sha1) {
      out.push(issue(route, "image-digest", "COMPARE_MISMATCH", label + " digest " + JSON.stringify(ea.sha1) + " != " + JSON.stringify(ab.sha1) + (fetchFailed ? " (fetch failed)" : "")));
    }
    if (ea.deliveryFailed) {
      out.push(issue(route, "image-delivery", "COMPARE_MISMATCH", label + " served bytes are not a decodable image"));
    }
    if (ea.alt !== ab.alt) {
      out.push(issue(route, "image-alt", "COMPARE_MISMATCH", label + " alt " + JSON.stringify(ea.alt) + " != " + JSON.stringify(ab.alt)));
    }
    const da = (ea.width === null ? "" : ea.width) + "x" + (ea.height === null ? "" : ea.height);
    const db = (ab.width === null ? "" : ab.width) + "x" + (ab.height === null ? "" : ab.height);
    if (da !== db) {
      out.push(issue(route, "image-dimensions", "COMPARE_MISMATCH", label + " dimensions " + JSON.stringify(da) + " != " + JSON.stringify(db)));
    }
    const sa = ea.style === null ? "" : ea.style;
    const sb = ab.style === null ? "" : ab.style;
    if (sa !== sb) {
      out.push(issue(route, "image-crop", "COMPARE_MISMATCH", label + " style " + JSON.stringify(sa) + " != " + JSON.stringify(sb)));
    }
    if (ea.size !== null && ea.size > IMAGE_SIZE_BUDGET) {
      out.push(issue(route, "image-size-budget", "COMPARE_MISMATCH", label + " size " + String(ea.size) + " exceeds budget " + String(IMAGE_SIZE_BUDGET)));
    }
    if (ab.size !== null && ab.size > IMAGE_SIZE_BUDGET) {
      out.push(issue(route, "image-size-budget", "COMPARE_MISMATCH", label + " approved size " + String(ab.size) + " exceeds budget " + String(IMAGE_SIZE_BUDGET)));
    }
  }
  return out;
}

export function comparePages(emdash: CapturedPage, approved: CapturedPage, options?: CompareOptions): CompareIssue[] {
  const route = emdash.route;
  const origins: string[] = [];
  const eo = originOf(emdash.url);
  const ao = originOf(approved.url);
  if (eo !== null) origins.push(eo);
  if (ao !== null && ao !== eo) origins.push(ao);
  const eHtml = normalizeHtml(emdash.keyedHtml, { origins: origins, mediaMap: options === undefined ? undefined : options.mediaMap, assetMap: options === undefined ? undefined : options.assetMap });
  const aHtml = normalizeHtml(approved.keyedHtml, { origins: origins, mediaMap: options === undefined ? undefined : options.mediaMap, assetMap: options === undefined ? undefined : options.assetMap });
  const eRoot = parse(eHtml);
  const aRoot = parse(aHtml);
  const out: CompareIssue[] = [];
  out.push.apply(out, compareStatus(route, emdash, approved));

  const eTitle = singleText(eRoot, "title");
  const aTitle = singleText(aRoot, "title");
  if (eTitle !== aTitle) {
    out.push(issue(route, "title", "COMPARE_MISMATCH", "title " + JSON.stringify(eTitle) + " != " + JSON.stringify(aTitle)));
  }

  const eDesc = metaContent(eRoot, "description");
  const aDesc = metaContent(aRoot, "description");
  if (eDesc !== aDesc) {
    out.push(issue(route, "meta-description", "COMPARE_MISMATCH", "meta description " + JSON.stringify(eDesc) + " != " + JSON.stringify(aDesc)));
  }

  const eCanon = canonicalHref(eRoot);
  const aCanon = canonicalHref(aRoot);
  if (eCanon !== aCanon) {
    out.push(issue(route, "canonical", "COMPARE_MISMATCH", "canonical " + JSON.stringify(eCanon) + " != " + JSON.stringify(aCanon)));
  }

  const eRobots = metaContent(eRoot, "robots");
  const aRobots = metaContent(aRoot, "robots");
  const eTokens = robotsTokens(eRobots);
  const aTokens = robotsTokens(aRobots);
  if (eTokens.size !== aTokens.size || !Array.from(eTokens).every(function (token: string): boolean { return aTokens.has(token); })) {
    out.push(issue(route, "robots", "COMPARE_MISMATCH", "robots " + JSON.stringify(eRobots) + " != " + JSON.stringify(aRobots)));
  }

  if (!equalLists(jsonLdBlocks(eRoot), jsonLdBlocks(aRoot))) {
    out.push(issue(route, "json-ld", "COMPARE_MISMATCH", "JSON-LD blocks differ"));
  }

  if (!equalLists(headings(eRoot), headings(aRoot))) {
    out.push(issue(route, "headings", "COMPARE_MISMATCH", "heading order or text differs: " + JSON.stringify(headings(eRoot)) + " != " + JSON.stringify(headings(aRoot))));
  }

  if (!equalLists(sectionTexts(eRoot), sectionTexts(aRoot))) {
    out.push(issue(route, "section-text", "COMPARE_MISMATCH", "ordered section text differs"));
  }

  if (!equalLists(sectionStructure(eRoot), sectionStructure(aRoot))) {
    out.push(issue(route, "section-structure", "COMPARE_MISMATCH", "section structure or classes differ"));
  }

  out.push.apply(out, compareImages(route, emdash, approved));

  if (!equalLists(links(eRoot), links(aRoot))) {
    out.push(issue(route, "links", "COMPARE_MISMATCH", "links differ: " + JSON.stringify(links(eRoot)) + " != " + JSON.stringify(links(aRoot))));
  }

  if (!equalLists(navHtml(eRoot), navHtml(aRoot))) {

    out.push(issue(route, "navigation", "COMPARE_MISMATCH", "navigation differs"));
  }

  if (!equalLists(formSignatures(eRoot), formSignatures(aRoot))) {
    out.push(issue(route, "forms", "COMPARE_MISMATCH", "forms differ"));
  }

  if (!equalLists(scriptSources(eRoot, emdash.moduleChunks), scriptSources(aRoot, approved.moduleChunks))) {
    out.push(issue(route, "scripts", "COMPARE_MISMATCH", "scripts differ: " + JSON.stringify(scriptSources(eRoot, emdash.moduleChunks)) + " != " + JSON.stringify(scriptSources(aRoot, approved.moduleChunks))));
  }

  out.push.apply(out, compareCss(route, aRoot, approved, emdash));

  const eProse = proseBlocks(eRoot);
  const aProse = proseBlocks(aRoot);
  const aSet = new Set<string>(aProse);
  const eSet = new Set<string>(eProse);
  for (const text of eProse) {
    if (!aSet.has(text)) {
      out.push(issue(route, "text", "TEXT_NOT_ON_STATIC", "prose only on EmDash: " + JSON.stringify(text)));
    }
  }
  for (const text of aProse) {
    if (!eSet.has(text)) {
      out.push(issue(route, "text", "COMPARE_MISMATCH", "prose missing from EmDash: " + JSON.stringify(text)));
    }
  }

  return out;
}
