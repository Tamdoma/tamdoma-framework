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
import { EMDASH_BASELINE } from "../../dev-build-astro/kit/astro-baseline.mjs";
import { loadAnalyticsHeaders } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { resolveEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { mergeSecurityHeaders } from "../../_shared/libraries/csp/scripts/write-policy";
import { readSecret } from "../../_shared/libraries/secret-env";
import { collectConvertFitFindings, detectStaticTitleForm } from "./lib/convert-fit";
import {
  CHROME_FILES,
  GENERATED_MIDDLEWARE_MARKER,
  extractSiteTitle,
  listFilesRecursive,
  noindexRoutes,
  readBuildOrigin,
  readConvertWrittenHashes,
  rewriteChrome,
  staticDistDir,
  writeConvertWrittenHashes,
} from "./lib/convert-shared";
import { CodedError } from "./lib/offer-content";
import {
  OVERLAY_NAMES,
  overlayDataImportSpecifier,
  scanLayoutOverlays,
  type HoistedStatement,
  type OverlayAnalysis,
} from "./lib/overlay-bindings";
import { escapeJsString, offerRouteWrites, pinSiteUrl } from "./lib/offer-routes";
import { ensurePrerender, existingRouteIsSsr, rewriteStaticRoute, scanRouteFamilies } from "./lib/route-families";
import { readPageMap, toRepoRelativePosix } from "../../_shared/libraries/page-map";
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
        if (el.tagName === "SCRIPT") {
          // Astro-emitted scripts are the renderer's own machinery, not layout
          // markup: type="module" hoisted bundles and the inline island
          // runtime/loader stubs. The converted layout renders its own islands
          // so capturing them duplicates what Astro emits on every page.
          const type = el.getAttribute("type");
          if (type !== undefined && type.toLowerCase() === "module") continue;
          const text = el.innerHTML;
          if (text.includes('customElements.define("astro-island"')) continue;
          if (text.includes("(self.Astro||(self.Astro={}))")) continue;
        }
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
  for (const name of ["adapters.ts", "cache-provider.ts", "local-dev.ts", "schema-slug.ts", "sitemap-builder.ts", "site-settings.ts", "worker-redirects.ts"]) {
    put(path.join("src", "emdash", name), kit(name));
  }

  const staticDir = staticDistDir(projectDir);
  const staticOrigin = readBuildOrigin(staticDir);
  // Retained-route noindex parity: the static build's robots decisions,
  // keyed by slashless route, scoped per rewritten file through the
  // page-map sources binding (the same mapping the storefront and
  // kept-route conversions rely on). A file no entry binds serves no
  // compared route, so it carries an empty list.
  const noindexed = noindexRoutes(projectDir);
  const routesByFile = new Map<string, string[]>();
  try {
    for (const entry of readPageMap(projectDir)) {
      for (const source of entry.sources) {
        const list = routesByFile.get(source) ?? [];
        list.push(entry.route);
        routesByFile.set(source, list);
      }
    }
  } catch {
    // The fit gate's STATIC_BUILD_EVIDENCE findings own page-map validity;
    // a project whose map cannot be read has already refused conversion.
  }
  const fileNoindexRoutes = (absFile: string): string[] =>
    (routesByFile.get(toRepoRelativePosix(projectDir, absFile)) ?? []).filter((route) => noindexed.has(route));
  // The build profile records the approved build's slash policy verbatim
  // and the title form the fit gate already vetted as uniform; a build
  // with no meta-derived pages keeps the historical suffixed rewrite.
  // The fit gate's STATIC_BUILD_EVIDENCE findings already proved
  // .build-origin.json readable, so the parse here trusts that invariant.
  let trailingSlash = "ignore";
  if (staticDir !== null) {
    const record = JSON.parse(readFileSync(path.join(staticDir, ".build-origin.json"), "utf8")) as { trailing_slash?: unknown };
    if (typeof record.trailing_slash === "string" && record.trailing_slash.length > 0) trailingSlash = record.trailing_slash;
  }
  const titleForm = detectStaticTitleForm(projectDir, staticDir).uniform ?? "suffixed";
  put(path.join("src", "emdash", "static-build.json"), JSON.stringify({ version: 1, trailing_slash: trailingSlash, title_form: titleForm }, null, 2) + "\n");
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
  // The same analysis runs in the fit gate, which refuses a binding closure
  // that reaches src/data before any write; the writer drop below is the
  // backstop for a gate bypass.
  const scan = scanLayoutOverlays(oldLayout);
  // Keyed by source position: two overlays can share a hoisted statement,
  // and a verbatim hoist always supersedes a reduced type clause for the
  // same source statement.
  const hoisted = new Map<number, HoistedStatement>();
  for (let overlayIndex = 0; overlayIndex < OVERLAY_NAMES.length; overlayIndex++) {
    const name = OVERLAY_NAMES[overlayIndex] as string;
    const analysis = scan.overlays[overlayIndex] as OverlayAnalysis;
    const drop = (reason: string | null): void => {
      layout = layout
        .replace(new RegExp("\\s*import\\s+" + name + "\\s+from[^\\n]*;"), "")
        .replace(new RegExp("\\s*<" + name + "\\s*/>"), "");
      if (reason !== null) console.log("write-profile: dropped " + name + " overlay: " + reason);
    };
    if (analysis.kind !== "carry") {
      drop(analysis.reason);
      continue;
    }
    const dataSpec = overlayDataImportSpecifier(analysis, projectDir);
    if (dataSpec !== null) {
      drop("src/data binding " + dataSpec);
      continue;
    }
    layout = layout
      .replace(new RegExp("import\\s+" + name + "\\s+from[^\\n]*;"), () => analysis.importLine)
      .replace(new RegExp("<" + name + "\\s*/>"), () => analysis.mountText);
    for (const stmt of analysis.hoistedStatements) {
      const existing = hoisted.get(stmt.pos);
      if (existing === undefined || (existing.reduced && !stmt.reduced)) hoisted.set(stmt.pos, stmt);
    }
  }
  if (hoisted.size > 0) {
    const ordered = [...hoisted.values()].sort((a, b) => a.pos - b.pos);
    const importLines = ordered.filter((stmt) => stmt.isImport).map((stmt) => stmt.text);
    const declLines = ordered.filter((stmt) => !stmt.isImport).map((stmt) => stmt.text);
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
      const rewritten = rewriteStaticRoute(current, file, projectDir, siteTitle, staticOrigin, titleForm, fileNoindexRoutes(file));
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
    const rewritten = rewriteStaticRoute(pinned, abs, projectDir, siteTitle, staticOrigin, titleForm, fileNoindexRoutes(abs));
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
  // Baseline tailwind only fills an absence: a project carrying either
  // dependency in dependencies or devDependencies keeps its own spec verbatim.
  if (!("tailwindcss" in pkg.dependencies) && !("tailwindcss" in pkg.devDependencies)) {
    pkg.dependencies["tailwindcss"] = EMDASH_BASELINE.tailwindcss;
  }
  if (!("@tailwindcss/vite" in pkg.dependencies) && !("@tailwindcss/vite" in pkg.devDependencies)) {
    pkg.dependencies["@tailwindcss/vite"] = EMDASH_BASELINE.tailwindcssVite;
  }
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

  // Stage dist/ aside only when it is the static build's output, classified
  // positive-only on the root .build-origin.json: the emdash SSR build never
  // emits a root record — the cloudflare adapter layout puts client assets
  // in dist/client/ (the build-origin integration's record lands there) and
  // the worker in dist/server/, and public assets copy into dist/client/ in
  // SSR mode, never to the dist root. In the static build the integration
  // writes the root record at astro:build:done after the public copy, so its
  // presence is build-owned evidence no copied asset can forge. Any filename
  // test loses to a copied public asset — Astro's own docs ship a
  // downloadable sample worker config as public/server/wrangler.json.
  const distDir = path.join(projectDir, "dist");
  const distIsStaticOutput = existsSync(path.join(distDir, ".build-origin.json"));
  if (existsSync(distDir) && statSync(distDir).isDirectory() && distIsStaticOutput) {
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
