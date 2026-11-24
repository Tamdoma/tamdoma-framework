#!/usr/bin/env bun
/**
 * write-profile.ts -- copy the EmDash kit profile into a static project.
 *
 * Usage:
 *   bun scripts/write-profile.ts --project <path> --deploy-config <path>
 *     --analytics-config <path> --composition-maps <path>
 *     [--offer-slug <slug>] [--registry <path>]
 *
 * Copies kit emdash patterns (astro config with filled slots, worker,
 * middleware, layout, home route, one entry route per routable collection,
 * 404, both sitemap routes, offer routes with --offer-slug) plus the kit
 * support files the routes import (adapters, sitemap-builder,
 * site-settings, worker-redirects, schema-slug, local-dev, live.config,
 * Sections). Merges EMDASH_BASELINE into package.json and runs bun install.
 * Rewrites chrome components from shared-JSON imports to layout props,
 * moves dist/ to dist-static/, extends .gitignore. Prints paths and env
 * names only, never env values.
 *
 * The route-family classification comes from scanRouteFamilies: page
 * collections when src/data/pages holds entries (served by
 * src/pages/[slug].astro; a data-backed src/pages/about.astro is removed as
 * superseded), one collection per static src/pages/<family>/[slug].astro
 * with a matching template composition, products and categories kept as
 * static storefront routes, and server-rendered families kept untouched.
 *
 * Failure codes: ENV_MISSING, CONVERT_UNFIT, SSR_WRITE_REFUSED. Anything
 * else surfaces as WRITE_PROFILE_FAILED.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { parse, type HTMLElement } from "node-html-parser";
import ts from "typescript";
import { EMDASH_BASELINE } from "../../dev-build-astro/kit/astro-baseline.mjs";
import { loadAnalyticsHeaders } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { resolveEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { mergeSecurityHeaders } from "../../_shared/libraries/csp/scripts/write-policy";
import { readSecret } from "../../_shared/libraries/secret-env";
import { collectConvertFitFindings } from "./lib/convert-fit";
import {
  CHROME_FILES,
  GENERATED_MIDDLEWARE_MARKER,
  extractSiteTitle,
  listFilesRecursive,
  readBuildOrigin,
  readConvertWrittenHashes,
  rewriteChrome,
  staticDistDir,
  writeConvertWrittenHashes,
} from "./lib/convert-shared";
import { CodedError } from "./lib/offer-content";
import { escapeJsString, offerRouteWrites, pinSiteUrl } from "./lib/offer-routes";
import { ensurePrerender, existingRouteIsSsr, rewriteStaticRoute, scanRouteFamilies } from "./lib/route-families";
import { recordStep, resetStepRecords, writeRemovedPaths } from "./lib/step-record";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const SKILL_DIR = path.resolve(HERE, "..");
const KIT_EMDASH = path.join(SKILL_DIR, "..", "dev-build-astro", "kit", "emdash");

interface Args {
  project: string;
  deployConfig: string;
  analyticsConfig: string;
  compositionMaps: string;
  offerSlug: string | null;
  registry: string | null;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { project: "", deployConfig: "", analyticsConfig: "", compositionMaps: "", offerSlug: null, registry: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    if ((flag === "--project" || flag === "--deploy-config" || flag === "--analytics-config" || flag === "--composition-maps" || flag === "--offer-slug" || flag === "--registry") && next !== undefined) {
      if (flag === "--project") args.project = next;
      else if (flag === "--deploy-config") args.deployConfig = next;
      else if (flag === "--analytics-config") args.analyticsConfig = next;
      else if (flag === "--composition-maps") args.compositionMaps = next;
      else if (flag === "--offer-slug") args.offerSlug = next;
      else args.registry = next;
      i++;
    } else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--deploy-config=")) args.deployConfig = flag.slice("--deploy-config=".length);
    else if (flag.startsWith("--analytics-config=")) args.analyticsConfig = flag.slice("--analytics-config=".length);
    else if (flag.startsWith("--composition-maps=")) args.compositionMaps = flag.slice("--composition-maps=".length);
    else if (flag.startsWith("--offer-slug=")) args.offerSlug = flag.slice("--offer-slug=".length);
    else if (flag.startsWith("--registry=")) args.registry = flag.slice("--registry=".length);
    else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "" || args.deployConfig === "" || args.analyticsConfig === "" || args.compositionMaps === "") {
    throw new CodedError("USAGE", "required: --project <path> --deploy-config <path> --analytics-config <path> --composition-maps <path>");
  }
  return args;
}

function readRegistryFile(registryPath: string): DeployAccountsRegistry {
  const raw = readFileSync(registryPath, "utf8");
  try {
    return JSON.parse(raw) as DeployAccountsRegistry;
  } catch {
    return loadYaml(raw) as DeployAccountsRegistry;
  }
}

function defaultRegistryPath(deployConfigPath: string): string | null {
  const dir = path.dirname(deployConfigPath);
  for (const name of ["deploy-registry.json", "deploy-registry.yaml", "deploy-registry.yml", "deploy-accounts.yaml", "deploy-accounts.json"]) {
    const candidate = path.join(dir, name);
    if (existsSync(candidate)) return candidate;
  }
  // Shared framework registry at .spec/shared/infrastructure/, resolved with
  // the same derivation as deploy-core specRootForConfig/joinRegistryPath:
  // the deploy config lives at .spec/workspaces/<ws>/infrastructure/deploy.yaml.
  const shared = path.join(dir, "..", "..", "..", "shared", "infrastructure", "deploy-accounts.yaml");
  if (existsSync(shared)) return shared;
  return null;
}

/**
 * The consent banner subtree of an approved simple_banner build: the
 * element carrying the [data-consent-accept] accept control plus its
 * sibling controls, found as the marker's direct <body> child ancestor.
 * Scripts inside the banner stay with it; an element that also holds page
 * landmarks (main/header/nav/footer/h1) is page structure, not a banner,
 * and yields null. Bare controls with no wrapper yield just the marked
 * control.
 */
function extractConsentBanner(body: HTMLElement): HTMLElement | null {
  const markers = body.querySelectorAll("[data-consent-accept]");
  if (markers.length !== 1) return null;
  let el = markers[0];
  while (el.parentNode !== null && el.parentNode.tagName !== "BODY") {
    el = el.parentNode;
  }
  if (el.querySelector("main,header,nav,footer,h1") !== null) return null;
  return el;
}

/**
 * Layout-level markup preserved from the approved static build: script and
 * noscript elements common to every built page split by document region
 * (head vs body), plus the simple_banner consent banner element. These are
 * the rendered consent defaults, grant paths, loader snippets, banner
 * controls, and other approved layout scripts produced by the analytics
 * subroutines; carrying them verbatim keeps script equality and the
 * consent/analytics gates honest. Page-specific elements (not present on
 * every page) are dropped.
 */
function extractLayoutMarkup(staticDir: string | null): { head: string; body: string; banner: string } {
  const empty: { head: string; body: string; banner: string } = { head: "", body: "", banner: "" };
  if (staticDir === null) return empty;
  const htmlFiles = listFilesRecursive(staticDir).filter((f) => f.endsWith(".html"));
  if (htmlFiles.length === 0) return empty;
  const indexPath = path.join(staticDir, "index.html");
  const ordered: string[] = [indexPath, ...htmlFiles.filter((f) => f !== indexPath)];
  const regions = (file: string): { head: Map<string, string>; body: Map<string, string>; banner: string | null } => {
    const root = parse(readFileSync(file, "utf8"));
    // Capture and detach the banner before collecting body scripts so a
    // wiring script nested inside it is not emitted twice.
    const body = root.querySelector("body");
    const bannerEl = body === null ? null : extractConsentBanner(body);
    const banner = bannerEl === null ? null : bannerEl.outerHTML;
    if (bannerEl !== null) bannerEl.remove();
    const collect = (selector: string): Map<string, string> => {
      const tags = new Map<string, string>();
      const region = root.querySelector(selector);
      if (region === null) return tags;
      for (const el of region.querySelectorAll("script,noscript")) {
        // application/ld+json blocks are captured per route into the layout's
        // route map; they are not common analytics markup.
        if (el.getAttribute("type") === "application/ld+json") continue;
        const html = el.outerHTML;
        tags.set(html.replace(/\s+/g, " "), html);
      }
      return tags;
    };
    return { head: collect("head"), body: collect("body"), banner };
  };
  const indexTags = regions(ordered[0] as string);
  const commonHead = new Set(indexTags.head.keys());
  const commonBody = new Set(indexTags.body.keys());
  let commonBanner = indexTags.banner;
  for (const file of ordered.slice(1)) {
    const tags = regions(file);
    for (const sig of [...commonHead]) {
      if (!tags.head.has(sig)) commonHead.delete(sig);
    }
    for (const sig of [...commonBody]) {
      if (!tags.body.has(sig)) commonBody.delete(sig);
    }
    if (commonBanner !== tags.banner) commonBanner = null;
  }
  const join = (tags: Map<string, string>, common: Set<string>): string =>
    [...tags.entries()].filter(([sig]) => common.has(sig)).map(([, html]) => html).join("");
  return { head: join(indexTags.head, commonHead), body: join(indexTags.body, commonBody), banner: commonBanner ?? "" };
}

/** Names the generated pattern frontmatter already binds, including its
 *  imported locals: overlay mount expressions may reference them without
 *  hoisting a source statement. */
const PATTERN_FRONTMATTER_BOUND = new Set<string>([
  "seo", "siteName", "nav", "footerNav", "chrome", "favicon", "lang",
  "JSON_LD_BY_ROUTE", "jsonLdBlocks", "ANALYTICS_HEAD", "ANALYTICS_BODY",
  "ANALYTICS_BANNER", "SOCIAL_IMAGE_ORIGIN", "socialBase", "socialImage",
  "Header", "MobileNav", "Footer", "ActionBar", "ContactPopup", "Fragment",
  "SeoMeta", "NavigationSpec", "SiteChrome",
]);

/** Ambient identifiers available without any binding. */
const AMBIENT_NAMES = new Set<string>([
  "Astro", "URL", "Date", "process", "console", "JSON", "Math", "String",
  "Number", "Boolean", "Array", "Object", "Promise", "encodeURIComponent",
  "Map", "Set", "RegExp", "Error", "Symbol", "Intl", "structuredClone",
  "BigInt", "NaN", "Infinity", "undefined", "import",
]);

/** Split an .astro source on its first two `---` fence lines. */
function splitAstroFrontmatter(source: string): { frontmatter: string; body: string } {
  const fences = [...source.matchAll(/^---[ \t]*$/gm)];
  const open = fences[0];
  const close = fences[1];
  if (open === undefined || close === undefined || open.index === undefined || close.index === undefined) {
    return { frontmatter: "", body: source };
  }
  return {
    frontmatter: source.slice(open.index + open[0].length, close.index),
    body: source.slice(close.index + close[0].length),
  };
}

/** Every local name a frontmatter statement binds. */
function statementBoundNames(stmt: ts.Statement, out: Set<string>): void {
  if (ts.isImportDeclaration(stmt)) {
    const clause = stmt.importClause;
    if (clause === undefined) return;
    if (clause.name !== undefined) out.add(clause.name.text);
    const bindings = clause.namedBindings;
    if (bindings === undefined) return;
    if (ts.isNamespaceImport(bindings)) {
      out.add(bindings.name.text);
      return;
    }
    for (const spec of bindings.elements) {
      if (!spec.isTypeOnly) out.add(spec.name.text);
    }
    return;
  }
  if (ts.isVariableStatement(stmt)) {
    for (const decl of stmt.declarationList.declarations) bindingNameIdentifiers(decl.name, out);
    return;
  }
  if ((ts.isFunctionDeclaration(stmt) || ts.isClassDeclaration(stmt) || ts.isInterfaceDeclaration(stmt)
    || ts.isTypeAliasDeclaration(stmt) || ts.isEnumDeclaration(stmt)) && stmt.name !== undefined) {
    out.add(stmt.name.text);
  }
}

/** Every name a binding pattern binds, destructured paths included. */
function bindingNameIdentifiers(name: ts.BindingName, out: Set<string>): void {
  if (ts.isIdentifier(name)) {
    out.add(name.text);
    return;
  }
  for (const el of name.elements) {
    if (ts.isBindingElement(el)) bindingNameIdentifiers(el.name, out);
  }
}

/** Names bound anywhere inside a subtree: declarations and parameters. */
function subtreeBoundNames(node: ts.Node, out: Set<string>): void {
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) || ts.isParameter(n)) {
      bindingNameIdentifiers(n.name, out);
    } else if (ts.isImportDeclaration(n)) {
      statementBoundNames(n, out);
    } else if ((ts.isFunctionDeclaration(n) || ts.isClassDeclaration(n) || ts.isInterfaceDeclaration(n)
      || ts.isTypeAliasDeclaration(n) || ts.isEnumDeclaration(n) || ts.isModuleDeclaration(n)) && n.name !== undefined) {
      out.add(n.name.text);
    }
    ts.forEachChild(n, visit);
  };
  visit(node);
}

/** An identifier is a use unless its parent puts it in a non-value
 *  position: property name, object key, label, binding name, or the name
 *  slot of any declaration node. */
function isNonUsePosition(id: ts.Identifier): boolean {
  const p = id.parent;
  if (p === undefined) return false;
  if (ts.isShorthandPropertyAssignment(p)) return false;
  if (ts.isPropertyAccessExpression(p)) return p.name === id;
  if (ts.isQualifiedName(p)) return p.right === id;
  if (ts.isBreakOrContinueStatement(p) || ts.isLabeledStatement(p)) return p.label === id;
  if (ts.isBindingElement(p) || ts.isImportSpecifier(p)) return true;
  if (ts.isExportSpecifier(p)) return p.name === id;
  return (p as { name?: ts.Node }).name === id;
}

/** Identifiers a subtree reads but does not itself bind. */
function freeIdentifiers(node: ts.Node): Set<string> {
  const bound = new Set<string>();
  subtreeBoundNames(node, bound);
  const free = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n) && !bound.has(n.text) && !isNonUsePosition(n)) free.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return free;
}

/** Index just past the tag's closing `>` for the tag opening at `start`,
 *  skipping `>` inside quoted attributes and `{...}` expressions; -1 when
 *  the tag never terminates. */
function tagEndIndex(text: string, start: number): number {
  let quote: string | null = null;
  let depth = 0;
  for (let i = start + 1; i < text.length; i++) {
    const c = text.charAt(i);
    if (quote !== null) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if (c === '"' || c === "'") { quote = c; continue; }
    if (c === "{") { depth++; continue; }
    if (c === "}") { depth--; continue; }
    if (c === ">" && depth === 0) return i + 1;
  }
  return -1;
}

/** Contents of every top-level `{...}` in text[start, end). Quoted spans
 *  are skipped when skipQuotes (inside a tag) or inside any expression. */
function braceExpressions(text: string, start: number, end: number, skipQuotes: boolean): string[] {
  const out: string[] = [];
  let depth = 0;
  let exprStart = -1;
  let quote: string | null = null;
  for (let i = start; i < end; i++) {
    const c = text.charAt(i);
    if (quote !== null) {
      if (c === "\\") i++;
      else if (c === quote) quote = null;
      continue;
    }
    if ((skipQuotes || depth > 0) && (c === '"' || c === "'" || c === "`")) { quote = c; continue; }
    if (c === "{") {
      if (depth === 0) exprStart = i;
      depth++;
      continue;
    }
    if (c === "}") {
      depth--;
      if (depth === 0 && exprStart !== -1) {
        out.push(text.slice(exprStart + 1, i));
        exprStart = -1;
      }
    }
  }
  return out;
}

/** The first `<local .../>` (or paired `<local>...</local>`) element in a
 *  layout body, plus the `{...}` expression texts it carries. */
function findMountElement(body: string, local: string): { text: string; expressions: string[] } | null {
  const open = new RegExp("<" + local + "\\b").exec(body);
  if (open === null) return null;
  const openEnd = tagEndIndex(body, open.index);
  if (openEnd === -1) return null;
  const selfClosed = body.charAt(openEnd - 2) === "/";
  let end = openEnd;
  if (!selfClosed) {
    const closeRe = new RegExp("</" + local + "\\s*>", "g");
    closeRe.lastIndex = openEnd;
    const close = closeRe.exec(body);
    if (close === null) return null;
    end = close.index + close[0].length;
  }
  const text = body.slice(open.index, end);
  const expressions = braceExpressions(text, 0, openEnd - open.index, true);
  if (!selfClosed) expressions.push(...braceExpressions(text, openEnd - open.index, text.length, false));
  return { text, expressions };
}

/** JS string literal for frontmatter; "</" escapes keep Astro's parser out of the payload. */
function jsStringLiteral(html: string): string {
  return JSON.stringify(html).split("</").join("<\\/");
}

/** The source layout's declared social image URL (og:image, else
 *  twitter:image) carried into the converted layout as the null-ogImage
 *  default. Only literal content values count: a templated value such as
 *  {socialImage} — what the converted layout itself emits — is skipped, so a
 *  rerun keeps the generated /og-image.jpg default. */
function layoutSocialImage(layoutSource: string): string | null {
  const metas = parse(layoutSource).querySelectorAll("meta");
  for (const name of ["og:image", "twitter:image"]) {
    const meta = metas.find((el) => el.getAttribute("property") === name || el.getAttribute("name") === name);
    const content = meta?.getAttribute("content");
    if (content !== undefined && content !== "" && !content.startsWith("{")) return content;
  }
  // A rerun's source is the generated layout: the mined value survives as
  // the seo.ogImage ?? "..." default literal, so recover it from there.
  const slot = /seo\.ogImage\s*\?\?\s*("(?:[^"\\]|\\.)*")/.exec(layoutSource);
  if (slot !== null && slot[1] !== undefined) {
    const parsed = JSON.parse(slot[1]) as unknown;
    if (typeof parsed === "string" && parsed.length > 0 && !parsed.startsWith("[")) return parsed;
  }
  return null;
}

function extractHtmlLang(layoutSource: string): string | null {
  const match = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(layoutSource);
  if (match === null || match[1] === undefined) return null;
  const lang = match[1].trim();
  return lang.length === 0 ? null : lang;
}

/**
 * Per-route JSON-LD captured from the approved static build: every built
 * page's script[type="application/ld+json"] innerHTML (verbatim, in document
 * order) keyed by route — index.html becomes "/", about.html becomes
 * "/about", and a directory index collapses to its parent. On a key
 * collision the first file in sorted order wins, and a file with no blocks
 * contributes nothing. The layout substitutes the serialized object literal
 * and serves each route's blocks only for a captured key; src-only blocks
 * are never scanned.
 */
function jsonLdRouteMap(staticDir: string | null): string {
  const claimed = new Set<string>();
  const entries: string[] = [];
  if (staticDir !== null) {
    for (const file of listFilesRecursive(staticDir)) {
      if (!file.endsWith(".html")) continue;
      const rel = path.relative(staticDir, file).split(path.sep).join("/");
      const route = ("/" + rel.slice(0, -".html".length)).replace(/\/index$/, "") || "/";
      if (claimed.has(route)) continue;
      claimed.add(route);
      const blocks = parse(readFileSync(file, "utf8"))
        .querySelectorAll("script")
        .filter((el) => el.getAttribute("type") === "application/ld+json")
        .map((el) => el.innerHTML.trim());
      if (blocks.length === 0) continue;
      entries.push(jsStringLiteral(route) + ": [" + blocks.map(jsStringLiteral).join(", ") + "]");
    }
  }
  return entries.length === 0 ? "{}" : "{ " + entries.join(", ") + " }";
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const projectDir = path.resolve(args.project);
  const findings = collectConvertFitFindings({
    projectDir,
    deployConfigPath: path.resolve(args.deployConfig),
    compositionMapsDir: path.resolve(args.compositionMaps),
    offerSlug: args.offerSlug,
  });
  if (findings.length > 0) {
    throw new CodedError("CONVERT_UNFIT", "conversion fit check failed:\n" + findings
      .map((finding) => "- " + finding.code + " " + finding.path + ": " + finding.detail + " — fix: " + finding.fix)
      .join("\n"));
  }
  const families = scanRouteFamilies(projectDir, path.resolve(args.compositionMaps), args.offerSlug);
  resetStepRecords(projectDir);
  const written: string[] = [];
  const removed: string[] = [];

  // A previously converted project carries our generated middleware; its
  // marker comment makes a rerun safe (a hand-written middleware is a
  // CONVERT_UNFIT finding collected above).
  const middlewarePath = path.join(projectDir, "src", "middleware.ts");
  const existingMiddleware = existsSync(middlewarePath) ? readFileSync(middlewarePath, "utf8") : null;
  const rerun = existingMiddleware !== null;

  const deployRaw = loadYaml(readFileSync(path.resolve(args.deployConfig), "utf8")) as {
    account_label?: unknown;
    worker?: { canonical_host?: unknown };
  };
  if (typeof deployRaw.account_label !== "string" || deployRaw.account_label.length === 0) {
    throw new CodedError("INVALID_CONFIG", "deploy config has no account_label string");
  }
  const accountLabel = deployRaw.account_label;
  const canonicalHost = deployRaw.worker?.canonical_host;
  if (typeof canonicalHost !== "string" || canonicalHost.length === 0) {
    throw new CodedError("INVALID_CONFIG", "deploy config has no worker.canonical_host string");
  }
  const registryPath = args.registry !== null ? path.resolve(args.registry) : defaultRegistryPath(path.resolve(args.deployConfig));
  if (registryPath === null) {
    throw new CodedError("INVALID_CONFIG", "no registry file found next to deploy config or at the shared .spec/shared/infrastructure/deploy-accounts.yaml; pass --registry <path>");
  }
  const registry = readRegistryFile(registryPath);
  const entry = registry.accounts.find((account) => account.label === accountLabel);
  if (entry === undefined) {
    throw new CodedError("INVALID_CONFIG", "account_label " + JSON.stringify(accountLabel) + " not found in registry");
  }
  const footerEnv = entry.emdash?.footer_label_env;
  const senderEnv = entry.emdash?.email_sender_domain_env;
  if (footerEnv === undefined || footerEnv.length === 0) {
    throw new CodedError("INVALID_CONFIG", "registry account " + JSON.stringify(accountLabel) + " has no emdash.footer_label_env");
  }
  if (senderEnv === undefined || senderEnv.length === 0) {
    throw new CodedError("INVALID_CONFIG", "registry account " + JSON.stringify(accountLabel) + " has no emdash.email_sender_domain_env");
  }
  const footerSecret = readSecret(footerEnv);
  if (!footerSecret.ok) {
    throw new CodedError("ENV_MISSING", "env var " + footerEnv + " is not set (named by registry emdash.footer_label_env)");
  }
  const senderSecret = readSecret(senderEnv);
  if (!senderSecret.ok) {
    throw new CodedError("ENV_MISSING", "env var " + senderEnv + " is not set (named by registry emdash.email_sender_domain_env)");
  }
  const account = resolveEmdashAccount(registry, { account_label: accountLabel } as ProjectDeployConfig);
  const footerLabel = footerSecret.value;
  const emailFrom = "cms@" + account.senderDomain;

  const oldLayoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const oldLayout = readFileSync(oldLayoutPath, "utf8");
  // On rerun the layout is the generated one: siteTitle lives in the written
  // astro.config siteName and lang in the layout's lang const.
  let siteTitle: string;
  let htmlLang: string;
  if (rerun) {
    const siteNameMatch = /siteName\s*:\s*'((?:[^'\\]|\\.)*)'/.exec(readFileSync(path.join(projectDir, "astro.config.mjs"), "utf8"));
    if (siteNameMatch === null || siteNameMatch[1] === undefined || siteNameMatch[1].length === 0) {
      throw new CodedError("SITETITLE_MISSING", "converted astro.config.mjs has no siteName literal");
    }
    siteTitle = siteNameMatch[1].replace(/\\(.)/g, "$1");
    const langMatch = /\blang\s*=\s*"([a-zA-Z-]+)"/.exec(oldLayout);
    htmlLang = langMatch?.[1] ?? "en";
  } else {
    siteTitle = extractSiteTitle(oldLayout);
    htmlLang = extractHtmlLang(oldLayout) ?? "en";
  }

  const siteChrome = JSON.parse(readFileSync(path.join(projectDir, "src", "data", "shared", "site-chrome.json"), "utf8")) as {
    logo?: { src?: unknown };
  };
  const logoSrc = typeof siteChrome.logo?.src === "string" ? siteChrome.logo.src : "";
  // The fit check rejects a project whose logo or favicon is absent, so the
  // first existing candidate is the favicon this run bakes into the config.
  const faviconSrc = ["/images/brand/favicon.svg", "/images/brand/favicon.png"]
    .find((candidate) => existsSync(path.join(projectDir, "public", candidate))) as string;

  const kit = (name: string): string => readFileSync(path.join(KIT_EMDASH, name), "utf8");
  const routeRules: string[] = [];
  const writes = new Map<string, string>();
  const put = (rel: string, content: string): void => {
    const posixRel = rel.split(path.sep).join("/");
    if (posixRel.startsWith("src/pages/") && existingRouteIsSsr(path.join(projectDir, rel))) {
      throw new CodedError("SSR_WRITE_REFUSED", "refusing to write over SSR route " + posixRel);
    }
    writes.set(rel, content);
  };

  const astroConfig = kit("pattern-emdash-astro-config.mjs")
    .replaceAll("[EMAIL_FROM]", () => escapeJsString(emailFrom))
    .replaceAll("[SITE_NAME]", () => escapeJsString(siteTitle))
    .replaceAll("[LOGO_PATH]", () => escapeJsString(logoSrc))
    .replaceAll("[FAVICON_PATH]", () => escapeJsString(faviconSrc))
    .replaceAll("[FOOTER_LABEL]", () => escapeJsString(footerLabel));
  put("astro.config.mjs", astroConfig);

  put(path.join("src", "worker.ts"), kit("pattern-emdash-worker.ts"));
  put(path.join("src", "emdash", "csp-policy.json"), readFileSync(path.join(projectDir, "csp-policy.json"), "utf8"));
  put(path.join("src", "middleware.ts"), GENERATED_MIDDLEWARE_MARKER + "\n" + kit("pattern-emdash-middleware.ts"));
  put(path.join("src", "live.config.ts"), kit("pattern-live-config.ts"));
  put(path.join("src", "components", "Sections.astro"), kit("pattern-emdash-sections.astro"));
  for (const name of ["adapters.ts", "local-dev.ts", "schema-slug.ts", "sitemap-builder.ts", "site-settings.ts", "worker-redirects.ts"]) {
    put(path.join("src", "emdash", name), kit(name));
  }

  const staticDir = staticDistDir(projectDir);
  const staticOrigin = readBuildOrigin(staticDir);
  const markup = extractLayoutMarkup(staticDir);

  const jsonLdByRoute = jsonLdRouteMap(staticDir);
  let layout: string = kit("pattern-emdash-layout.astro")
    .replace('"[JSON_LD_BY_ROUTE]"', () => jsonLdByRoute)
    .replace('"[SOCIAL_IMAGE_ORIGIN]"', () => jsStringLiteral(staticOrigin ?? ""))
    .replace('"[DEFAULT_SOCIAL_IMAGE]"', () => jsStringLiteral(layoutSocialImage(oldLayout) ?? "/og-image.jpg"))
    .replace('"[ANALYTICS_HEAD]"', jsStringLiteral(markup.head))
    .replace('"[ANALYTICS_BODY]"', jsStringLiteral(markup.body))
    .replace('"[ANALYTICS_BANNER]"', jsStringLiteral(markup.banner))
    .replace('lang = "en"', 'lang = "' + htmlLang.replace(/"/g, "") + '"');
  // The pattern mounts both layout overlays. Each overlay the source layout
  // imported and mounted is carried over with the source's own import
  // specifier, mount element (props kept), and every frontmatter statement
  // the mount's expressions reach; an overlay the source did not import —
  // or whose mount or bindings cannot be resolved — drops out entirely.
  const { frontmatter: srcFrontmatter, body: srcBody } = splitAstroFrontmatter(oldLayout);
  const srcFile = ts.createSourceFile("source-layout-frontmatter.ts", srcFrontmatter, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
  const srcBindings = new Map<string, ts.Statement>();
  for (const stmt of srcFile.statements) {
    const names = new Set<string>();
    statementBoundNames(stmt, names);
    for (const bound of names) {
      if (!srcBindings.has(bound)) srcBindings.set(bound, stmt);
    }
  }
  const hoisted = new Set<ts.Statement>();
  for (const name of ["ActionBar", "ContactPopup"]) {
    const drop = (reason: string | null): void => {
      layout = layout
        .replace(new RegExp("\\s*import\\s+" + name + "\\s+from[^\\n]*;"), "")
        .replace(new RegExp("\\s*<" + name + "\\s*/>"), "");
      if (reason !== null) console.log("write-profile: dropped " + name + " overlay: " + reason);
    };
    const isOverlayImport = (stmt: ts.Statement): stmt is ts.ImportDeclaration =>
      ts.isImportDeclaration(stmt)
      && stmt.importClause !== undefined
      && !stmt.importClause.isTypeOnly
      && (ts.isStringLiteral(stmt.moduleSpecifier) || ts.isNoSubstitutionTemplateLiteral(stmt.moduleSpecifier))
      && (stmt.moduleSpecifier.text.endsWith("/" + name + ".astro") || stmt.moduleSpecifier.text.endsWith("/" + name));
    const srcImport = srcFile.statements.find(isOverlayImport);
    if (srcImport === undefined) {
      drop(null);
      continue;
    }
    const clause = srcImport.importClause as ts.ImportClause;
    const local = clause.name?.text
      ?? (clause.namedBindings !== undefined && ts.isNamedImports(clause.namedBindings)
        ? clause.namedBindings.elements[0]?.name.text : undefined)
      ?? (clause.namedBindings !== undefined && ts.isNamespaceImport(clause.namedBindings)
        ? clause.namedBindings.name.text : undefined);
    if (local === undefined) {
      drop("source import binds no mount local");
      continue;
    }
    const mount = findMountElement(srcBody, local);
    if (mount === null) {
      drop("no <" + local + " ... /> mount in source body");
      continue;
    }
    const missing: string[] = [];
    const picked = new Set<ts.Statement>();
    const seen = new Set<string>();
    const queue: string[] = [];
    for (const expr of mount.expressions) {
      const exprFile = ts.createSourceFile("mount-expression.ts", "const __x = (\n" + expr + "\n);", ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
      for (const id of freeIdentifiers(exprFile)) {
        if (!PATTERN_FRONTMATTER_BOUND.has(id) && !AMBIENT_NAMES.has(id) && !seen.has(id)) {
          seen.add(id);
          queue.push(id);
        }
      }
    }
    while (queue.length > 0) {
      const id = queue.pop() as string;
      const stmt = srcBindings.get(id);
      if (stmt === undefined) {
        missing.push(id);
        continue;
      }
      if (stmt === srcImport || picked.has(stmt)) continue;
      picked.add(stmt);
      for (const dep of freeIdentifiers(stmt)) {
        if (!PATTERN_FRONTMATTER_BOUND.has(dep) && !AMBIENT_NAMES.has(dep) && !seen.has(dep)) {
          seen.add(dep);
          queue.push(dep);
        }
      }
    }
    if (missing.length > 0) {
      drop("unbound identifier" + (missing.length > 1 ? "s" : "") + ": " + missing.join(", "));
      continue;
    }
    layout = layout
      .replace(new RegExp("import\\s+" + name + "\\s+from[^\\n]*;"), () => srcFrontmatter.slice(srcImport.getStart(srcFile), srcImport.getEnd()))
      .replace(new RegExp("<" + name + "\\s*/>"), () => mount.text);
    for (const stmt of picked) hoisted.add(stmt);
  }
  if (hoisted.size > 0) {
    const ordered = [...hoisted].sort((a, b) => a.pos - b.pos);
    const verbatim = (stmt: ts.Statement): string => srcFrontmatter.slice(stmt.getStart(srcFile), stmt.getEnd());
    const importLines = ordered.filter(ts.isImportDeclaration).map(verbatim);
    const declLines = ordered.filter((stmt) => !ts.isImportDeclaration(stmt)).map(verbatim);
    const importMatches = [...layout.matchAll(/^import[\s'"][^\n]*$/gm)];
    const lastImport = importMatches[importMatches.length - 1];
    if (importLines.length > 0 && lastImport !== undefined && lastImport.index !== undefined) {
      const at = lastImport.index + lastImport[0].length;
      layout = layout.slice(0, at) + "\n" + importLines.join("\n") + layout.slice(at);
    } else {
      declLines.unshift(...importLines);
    }
    const fences = [...layout.matchAll(/^---[ \t]*$/gm)];
    const closer = fences[1];
    if (declLines.length > 0 && closer !== undefined && closer.index !== undefined) {
      layout = layout.slice(0, closer.index) + declLines.join("\n") + "\n" + layout.slice(closer.index);
    }
  }
  put(path.join("src", "layouts", "BaseLayout.astro"), layout);

  put(path.join("src", "pages", "index.astro"), pinSiteUrl(kit("pattern-emdash-home-route.astro"), staticOrigin));
  put(path.join("src", "pages", "404.astro"), kit("pattern-emdash-404.astro"));
  put(path.join("src", "pages", "sitemap.xml.ts"), kit("pattern-emdash-sitemap-route.ts"));
  put(path.join("src", "pages", "sitemap-[collection].xml.ts"), kit("pattern-emdash-sitemap-collection-route.ts"));

  const entryPattern = kit("pattern-emdash-entry-route.astro");
  const aboutPath = path.join(projectDir, "src", "pages", "about.astro");
  const dropAbout = families.aboutDropped;
  if (families.ruleBuilt) {
    // Rule-built conversions replace every bound dynamic route file with
    // the one SSR handler that walks route-collections.json per parent.
    const restRoute = pinSiteUrl(kit("pattern-emdash-rest-route.astro"), staticOrigin);
    put(path.join("src", "pages", "[...route].astro"), restRoute);
    for (const parent of [...new Set(families.buckets.map((bucket) => bucket.parent))].sort()) {
      const pattern = parent === "" ? "/[slug]" : "/" + parent + "/[slug]";
      routeRules.push("    '" + pattern + "': { maxAge: 300, swr: 86400 }, // " + (parent === "" ? "root entries" : parent));
    }
  } else {
    if (families.pagesRouteWritten) {
      const oneLevel = pinSiteUrl(entryPattern, staticOrigin)
        .replaceAll("../../emdash/", "../emdash/")
        .replaceAll("../../layouts/", "../layouts/")
        .replaceAll("../../components/", "../components/")
        .replaceAll("[COLLECTION]", "pages");
      put(path.join("src", "pages", "[slug].astro"), oneLevel);
      routeRules.push("    '/[slug]': { maxAge: 300, swr: 86400 }, // pages");
    }

    for (const family of families.families) {
      if (family.kind !== "collection") continue;
      put(family.route, pinSiteUrl(entryPattern, staticOrigin).replaceAll("[COLLECTION]", family.slug));
      routeRules.push("    '/" + family.dir + "/[slug]': { maxAge: 300, swr: 86400 }, // " + family.dir);
    }
  }

  if (args.offerSlug !== null) {
    const offer = offerRouteWrites({ slug: args.offerSlug, shape: "flat", staticOrigin });
    for (const [rel, content] of offer.writes) put(rel, content);
    routeRules.push(...offer.routeRules);
  }

  if (routeRules.length > 0) {
    const withRules = (writes.get("astro.config.mjs") as string).replace(
      "    '/sitemap.xml': { maxAge: 300, swr: 86400 },",
      "    '/sitemap.xml': { maxAge: 300, swr: 86400 },\n" + routeRules.join("\n"),
    );
    writes.set("astro.config.mjs", withRules);
  }

  for (const file of CHROME_FILES) {
    const rel = path.join("src", "components", file);
    const abs = path.join(projectDir, rel);
    if (!existsSync(abs)) continue;
    const rewritten = rewriteChrome(readFileSync(abs, "utf8"));
    if (rewritten !== null) put(rel, rewritten);
  }

  for (const family of families.families) {
    if (family.kind !== "storefront") continue;
    const dir = path.join(projectDir, "src", "pages", family.dir);
    if (!existsSync(dir)) continue;
    for (const file of listFilesRecursive(dir)) {
      if (!file.endsWith(".astro")) continue;
      const rel = path.relative(projectDir, file);
      const current = writes.has(rel) ? (writes.get(rel) as string) : readFileSync(file, "utf8");
      const rewritten = rewriteStaticRoute(current, file, projectDir, siteTitle, staticOrigin);
      if (rewritten !== null) put(rel, rewritten);
    }
  }

  for (const rel of families.adaptedRoutes) {
    const abs = path.join(projectDir, rel);
    const current = writes.has(rel) ? (writes.get(rel) as string) : readFileSync(abs, "utf8");
    // A bound storefront rest route stays beside the SSR handler, so it
    // must opt out of server rendering: prerender = true comes first,
    // then the usual kept-route rewrite adapts its chrome imports.
    const pinned = ensurePrerender(current);
    const rewritten = rewriteStaticRoute(pinned, abs, projectDir, siteTitle, staticOrigin);
    put(rel, rewritten ?? pinned);
  }

  const headers = await loadAnalyticsHeaders(path.resolve(args.analyticsConfig));
  put(path.join("src", "emdash", "security-headers.json"), JSON.stringify(Object.fromEntries(mergeSecurityHeaders(headers)), null, 2) + "\n");
  put(path.join("src", "emdash", "canonical-host.json"), JSON.stringify({ host: canonicalHost }, null, 2) + "\n");

  const pkgPath = path.join(projectDir, "package.json");
  const pkg = JSON.parse(readFileSync(pkgPath, "utf8")) as {
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
    emdash?: unknown;
  };
  pkg.dependencies = pkg.dependencies ?? {};
  pkg.devDependencies = pkg.devDependencies ?? {};
  pkg.dependencies["emdash"] = EMDASH_BASELINE.emdash;
  pkg.dependencies["@emdash-cms/cloudflare"] = EMDASH_BASELINE.emdashCloudflare;
  pkg.dependencies["@astrojs/cloudflare"] = EMDASH_BASELINE.astroCloudflare;
  pkg.dependencies["@astrojs/react"] = EMDASH_BASELINE.astroReact;
  pkg.dependencies["react"] = EMDASH_BASELINE.react;
  pkg.dependencies["react-dom"] = EMDASH_BASELINE.reactDom;
  pkg.devDependencies["wrangler"] = EMDASH_BASELINE.wrangler;
  delete pkg.dependencies["@astrojs/sitemap"];
  pkg.emdash = { seed: "seed/seed.json" };
  writes.set("package.json", JSON.stringify(pkg, null, 2) + "\n");

  for (const [rel, content] of writes) {
    const abs = path.join(projectDir, rel);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, content);
    written.push(rel);
  }
  if (dropAbout && existsSync(aboutPath) && !writes.has("src/pages/about.astro")) {
    rmSync(aboutPath);
    removed.push(path.join("src", "pages", "about.astro"));
  }
  // Bound family files replaced by the handler are removed after the new
  // routes are written; dedicated custom files follow the kept-route flow.
  for (const rel of families.converterWrites) {
    if (!rel.startsWith("src/pages/") || !rel.endsWith(".astro")) continue;
    if (writes.has(rel)) continue;
    const abs = path.join(projectDir, rel);
    if (!existsSync(abs)) continue;
    rmSync(abs);
    removed.push(rel.split(path.sep).join("/"));
  }

  const distDir = path.join(projectDir, "dist");
  if (existsSync(distDir) && statSync(distDir).isDirectory()) {
    for (const file of listFilesRecursive(distDir)) removed.push(path.relative(projectDir, file));
    const staticDir = path.join(projectDir, "dist-static");
    if (existsSync(staticDir)) rmSync(staticDir, { recursive: true });
    renameSync(distDir, staticDir);
  }

  const ignorePath = path.join(projectDir, ".gitignore");
  const ignoreCurrent = existsSync(ignorePath) ? readFileSync(ignorePath, "utf8") : "";
  const ignoreLines = ignoreCurrent === "" ? [] : ignoreCurrent.split("\n");
  if (ignoreLines.length > 0 && ignoreLines[ignoreLines.length - 1] === "") ignoreLines.pop();
  let ignoreChanged = false;
  for (const entryLine of [".emdash/", "dist-static/", "dist-emdash/"]) {
    if (!ignoreLines.includes(entryLine)) {
      ignoreLines.push(entryLine);
      ignoreChanged = true;
    }
  }
  if (ignoreChanged) {
    await writeFile(ignorePath, ignoreLines.join("\n") + "\n");
    written.push(".gitignore");
  }

  const install = Bun.spawnSync([process.execPath, "install", "--backend=copyfile"], { cwd: projectDir, stdout: "pipe", stderr: "pipe" });
  if (install.exitCode !== 0) {
    throw new CodedError("WRITE_PROFILE_FAILED", "bun install failed in " + projectDir + ": " + install.stderr.toString().slice(-500));
  }
  if (existsSync(path.join(projectDir, "bun.lock")) && !written.includes("bun.lock")) written.push("bun.lock");

  const hashes: Map<string, string> = readConvertWrittenHashes(projectDir) ?? new Map<string, string>();
  for (const rel of writes.keys()) {
    if (rel === ".gitignore" || rel === "package.json" || rel === "bun.lock") continue;
    hashes.set(rel, createHash("sha256").update(readFileSync(path.join(projectDir, rel))).digest("hex"));
  }
  await writeConvertWrittenHashes(projectDir, hashes);

  await writeRemovedPaths(projectDir, removed);

  for (const rel of written.sort()) console.log("wrote: " + rel);
  for (const rel of removed.sort()) console.log("removed: " + rel);
  console.log("env names: " + footerEnv + ", " + senderEnv);
  console.log("write-profile: ok");
}

try {
  await recordStep("write-profile", main);
} catch (error) {
  if (error instanceof CodedError) {
    console.error(error.message);
    process.exit(error.code === "USAGE" ? 2 : 1);
  }
  console.error("WRITE_PROFILE_FAILED: " + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
}
