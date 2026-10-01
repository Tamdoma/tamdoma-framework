#!/usr/bin/env bun
/**
 * write-profile.ts -- copy the EmDash kit profile into a static project.
 *
 * Usage:
 *   bun scripts/write-profile.ts --project <path> --deploy-config <path>
 *     --analytics-config <path> [--offer-slug <slug>] [--registry <path>]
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
 * Routable collections are inferred without composition input: pages when
 * src/data/pages holds entries (served by src/pages/[slug].astro; a
 * data-backed src/pages/about.astro is removed as superseded) and one per
 * src/pages/<family>/[slug].astro outside products/categories. Products
 * and categories keep their static routes and data imports.
 *
 * Failure codes: ENV_MISSING, BRAND_FILE_MISSING, DATA_IMPORT_REMAINS,
 * MIDDLEWARE_EXISTS. Anything else surfaces as WRITE_PROFILE_FAILED.
 */

import { existsSync, readdirSync, readFileSync, renameSync, rmSync, statSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { EMDASH_BASELINE } from "../../dev-build-astro/kit/astro-baseline.mjs";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import { loadAnalyticsHeaders } from "../../dev-cf-workers-deploy/scripts/deploy-core";
import { resolveEmdashAccount } from "../../dev-cf-workers-deploy/scripts/libraries/emdash-profile";
import type {
  DeployAccountsRegistry,
  ProjectDeployConfig,
} from "../../dev-cf-workers-deploy/scripts/libraries/contracts";
import { readSecret } from "../../_shared/libraries/secret-env";

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const SKILL_DIR = path.resolve(HERE, "..");
const KIT_EMDASH = path.join(SKILL_DIR, "..", "dev-build-astro", "kit", "emdash");

const STATIC_FAMILIES = new Set(["products", "categories"]);
const CHROME_FILES = ["Header.astro", "MobileNav.astro", "Footer.astro"];
const KNOWN_SHARED_IMPORTS = new Set(["navigation", "siteChrome"]);
const CODE_EXTENSIONS = new Set([".astro", ".ts", ".js", ".mjs", ".cjs", ".svelte", ".tsx"]);

class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

interface Args {
  project: string;
  deployConfig: string;
  analyticsConfig: string;
  offerSlug: string | null;
  registry: string | null;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { project: "", deployConfig: "", analyticsConfig: "", offerSlug: null, registry: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    if ((flag === "--project" || flag === "--deploy-config" || flag === "--analytics-config" || flag === "--offer-slug" || flag === "--registry") && next !== undefined) {
      if (flag === "--project") args.project = next;
      else if (flag === "--deploy-config") args.deployConfig = next;
      else if (flag === "--analytics-config") args.analyticsConfig = next;
      else if (flag === "--offer-slug") args.offerSlug = next;
      else args.registry = next;
      i++;
    } else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--deploy-config=")) args.deployConfig = flag.slice("--deploy-config=".length);
    else if (flag.startsWith("--analytics-config=")) args.analyticsConfig = flag.slice("--analytics-config=".length);
    else if (flag.startsWith("--offer-slug=")) args.offerSlug = flag.slice("--offer-slug=".length);
    else if (flag.startsWith("--registry=")) args.registry = flag.slice("--registry=".length);
    else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "" || args.deployConfig === "" || args.analyticsConfig === "") {
    throw new CodedError("USAGE", "required: --project <path> --deploy-config <path> --analytics-config <path>");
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
  return null;
}

function escapeJsString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function listFilesRecursive(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(full);
    }
  };
  if (existsSync(root)) walk(root);
  return out.sort();
}

function importSpecifiers(source: string): string[] {
  const specs: string[] = [];
  const pattern = /(?:import\s+[^'"]*?from\s*|import\s*\()\s*['"]([^'"]+)['"]/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(source)) !== null) {
    if (match[1] !== undefined) specs.push(match[1]);
  }
  return specs;
}

function isUnderDir(candidate: string, dir: string): boolean {
  const rel = path.relative(dir, candidate);
  return rel !== "" && !rel.startsWith("..") && !path.isAbsolute(rel);
}

const CHROME_PREAMBLE = `import type { NavigationSpec, SiteChrome } from '../emdash/adapters';
interface Props {
  nav?: NavigationSpec | undefined;
  chrome?: SiteChrome;
  siteName?: string;
}
const { nav, chrome } = Astro.props;
const navigation: NavigationSpec = nav ?? { desktop: { items: [] } };
const siteChrome = (chrome ?? {}) as Record<string, any>;`;

function rewriteChrome(source: string): string | null {
  const lines = source.split("\n");
  const kept: string[] = [];
  let removed = 0;
  for (const line of lines) {
    const match = /^\s*import\s+(\w+)\s+from\s*['"]([^'"]+)['"]\s*;?\s*$/.exec(line);
    if (match !== null && match[2] !== undefined && match[2].includes("/shared/") && match[2].endsWith(".json")) {
      if (KNOWN_SHARED_IMPORTS.has(match[1] as string)) {
        removed++;
        continue;
      }
    }
    kept.push(line);
  }
  if (removed === 0) return null;
  const joined = kept.join("\n");
  if (!joined.startsWith("---")) return CHROME_PREAMBLE + "\n" + joined;
  return "---\n" + CHROME_PREAMBLE + "\n" + joined.slice(3).replace(/^\n/, "");
}

/**
 * Static build origin baked into the project dist by the page-map plugin
 * (.build-origin.json). Rewritten routes render their canonical from this
 * literal, not from Astro.site, because dev/preview origins differ from the
 * source host and the comparison is against the static build's head.
 */
function readBuildOrigin(distDir: string): string | null {
  const file = path.join(distDir, ".build-origin.json");
  if (!existsSync(file)) return null;
  const parsed = JSON.parse(readFileSync(file, "utf8")) as { site?: unknown };
  if (typeof parsed.site !== "string" || parsed.site.length === 0) return null;
  return parsed.site.replace(/\/+$/, "");
}

/**
 * Public container id for a GTM-type analytics config, resolved through the
 * config's declared public_id_sink (a JSON file under the project). Other
 * container types and missing sinks yield null, which leaves the layout's
 * GTM block unrendered.
 */
function resolveGtmId(analyticsConfigPath: string, projectDir: string): string | null {
  const config = loadYaml(readFileSync(analyticsConfigPath, "utf8")) as {
    container?: { type?: unknown; public_id_sink?: { path?: unknown; key?: unknown } };
  };
  const sink = config.container?.public_id_sink;
  if (config.container?.type !== "gtm" || typeof sink?.path !== "string" || typeof sink?.key !== "string") {
    return null;
  }
  const sinkPath = path.join(projectDir, sink.path);
  if (!existsSync(sinkPath)) return null;
  const parsed = JSON.parse(readFileSync(sinkPath, "utf8")) as Record<string, unknown>;
  const id = parsed[sink.key];
  return typeof id === "string" && id.length > 0 ? id : null;
}

/** Replaces the pattern's siteUrl expression with the static build origin. */
function pinSiteUrl(source: string, staticOrigin: string | null): string {
  const replacement =
    staticOrigin === null
      ? "Astro.site?.origin"
      : "'" + escapeJsString(staticOrigin) + "'";
  return source.replaceAll("siteUrl: Astro.site?.origin", "siteUrl: " + replacement);
}

function rewriteStaticRoute(source: string, routeFile: string, projectDir: string, siteTitle: string, staticOrigin: string | null): string | null {
  if (!source.includes("BaseLayout")) return null;
  const baseMatch = /<BaseLayout\b[^>]*\btitle\s*=\s*(?:\{([^}]+)\}|"([^"]*)")[^>]*>/.exec(source);
  if (baseMatch === null) return null;
  const titleExpr = baseMatch[1] !== undefined ? baseMatch[1].trim() : JSON.stringify(baseMatch[2]);
  const descMatch = /<BaseLayout\b[^>]*\bdescription\s*=\s*(?:\{([^}]+)\}|"([^"]*)")[^>]*>/.exec(source);
  const descExpr = descMatch === null
    ? null
    : (descMatch[1] !== undefined ? descMatch[1].trim() : JSON.stringify(descMatch[2]));
  const routeDir = path.dirname(routeFile);
  const navRel = path.relative(routeDir, path.join(projectDir, "src", "data", "shared", "navigation.json")).replace(/\\/g, "/");
  const chromeRel = path.relative(routeDir, path.join(projectDir, "src", "data", "shared", "site-chrome.json")).replace(/\\/g, "/");
  const navImport = navRel.startsWith(".") ? navRel : "./" + navRel;
  const chromeImport = chromeRel.startsWith(".") ? chromeRel : "./" + chromeRel;
  const out: string[] = source.split("\n");
  // Insert shared imports after the last import line in frontmatter
  let lastImport = -1;
  for (let i = 0; i < out.length; i++) {
    if (/^\s*import\s+[\w{}*][^;]*from\s*['"]/.test(out[i] as string)) lastImport = i;
  }
  const sharedImports = "import navigation from '" + navImport + "';\nimport siteChrome from '" + chromeImport + "';";
  if (lastImport >= 0) {
    out.splice(lastImport + 1, 0, sharedImports);
  } else {
    out.unshift(sharedImports);
  }
  let joined = out.join("\n");
  const seoBlock = "const siteName = '" + escapeJsString(siteTitle) + "';\n" +
    "const pageTitle = " + titleExpr + ";\n" +
    "const pageDescription = " + (descExpr === null ? "null" : descExpr) + ";\n" +
    "const seo = {\n" +
    "  title: pageTitle + ' | ' + siteName,\n" +
    "  description: (pageDescription as string | null | undefined) ?? null,\n" +
    "  ogTitle: pageTitle,\n" +
    "  ogDescription: (pageDescription as string | null | undefined) ?? null,\n" +
    "  ogImage: null,\n" +
    "  canonical: " + (staticOrigin === null
    ? "null"
    : "new URL(Astro.url.pathname, '" + escapeJsString(staticOrigin) + "').href") + ",\n" +
    "  robots: null,\n" +
    "};";
  // Insert seo block before closing frontmatter --- (second ---)
  const fmClose = joined.indexOf("\n---", joined.indexOf("---") + 3);
  if (fmClose >= 0) {
    joined = joined.slice(0, fmClose) + "\n" + seoBlock + joined.slice(fmClose);
  } else {
    return null;
  }
  joined = joined.replace(/<BaseLayout\b[^>]*>/, "<BaseLayout seo={seo} siteName={siteName} nav={navigation} chrome={siteChrome}>");
  return joined;
}

function extractSiteTitle(layoutSource: string): string {
  const match = /siteTitle\s*=\s*['"]([^'"]+)['"]/.exec(layoutSource);
  if (match === null || match[1] === undefined || match[1].length === 0) {
    throw new CodedError("SITETITLE_MISSING", "base layout has no siteTitle const");
  }
  return match[1];
}

function extractHtmlLang(layoutSource: string): string | null {
  const match = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(layoutSource);
  if (match === null || match[1] === undefined) return null;
  const lang = match[1].trim();
  return lang.length === 0 ? null : lang;
}

function findJsonLdGraph(projectDir: string): string | null {
  const roots = [path.join(projectDir, "dist"), path.join(projectDir, "src")];
  for (const root of roots) {
    for (const file of listFilesRecursive(root)) {
      if (!file.endsWith(".html") && !file.endsWith(".astro")) continue;
      const source = readFileSync(file, "utf8");
      const match = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/.exec(source);
      if (match !== null && match[1] !== undefined) {
        try {
          JSON.parse(match[1]);
          return match[1].trim();
        } catch {
          continue;
        }
      }
    }
  }
  return null;
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const projectDir = path.resolve(args.project);
  const written: string[] = [];
  const removed: string[] = [];

  if (existsSync(path.join(projectDir, "src", "middleware.ts"))) {
    throw new CodedError("MIDDLEWARE_EXISTS", "src/middleware.ts already exists; remove the hand-written file first");
  }

  const deployRaw = loadYaml(readFileSync(path.resolve(args.deployConfig), "utf8")) as { account_label?: unknown };
  if (typeof deployRaw.account_label !== "string" || deployRaw.account_label.length === 0) {
    throw new CodedError("INVALID_CONFIG", "deploy config has no account_label string");
  }
  const accountLabel = deployRaw.account_label;
  const registryPath = args.registry !== null ? path.resolve(args.registry) : defaultRegistryPath(path.resolve(args.deployConfig));
  if (registryPath === null) {
    throw new CodedError("INVALID_CONFIG", "no registry file found next to deploy config; pass --registry <path>");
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
  const siteTitle = extractSiteTitle(oldLayout);
  const htmlLang = extractHtmlLang(oldLayout) ?? "en";

  const siteChrome = JSON.parse(readFileSync(path.join(projectDir, "src", "data", "shared", "site-chrome.json"), "utf8")) as {
    logo?: { src?: unknown };
  };
  const logoSrc = typeof siteChrome.logo?.src === "string" ? siteChrome.logo.src : "";
  if (!logoSrc.startsWith("/images/brand/")) {
    throw new CodedError("BRAND_FILE_MISSING", "site-chrome logo.src is not under /images/brand/: " + JSON.stringify(logoSrc));
  }
  if (!existsSync(path.join(projectDir, "public", logoSrc))) {
    throw new CodedError("BRAND_FILE_MISSING", "logo file missing: public" + logoSrc);
  }
  let faviconSrc: string | null = null;
  for (const candidate of ["/images/brand/favicon.svg", "/images/brand/favicon.png"]) {
    if (existsSync(path.join(projectDir, "public", candidate))) {
      faviconSrc = candidate;
      break;
    }
  }
  if (faviconSrc === null) {
    throw new CodedError("BRAND_FILE_MISSING", "favicon file missing: public/images/brand/favicon.svg (or .png)");
  }

  const kit = (name: string): string => readFileSync(path.join(KIT_EMDASH, name), "utf8");
  const routeRules: string[] = [];
  const writes = new Map<string, string>();
  const put = (rel: string, content: string): void => {
    writes.set(rel, content);
  };

  const astroConfig = kit("pattern-emdash-astro-config.mjs")
    .replace("[EMAIL_FROM]", escapeJsString(emailFrom))
    .replace("[SITE_NAME]", escapeJsString(siteTitle))
    .replace("[LOGO_PATH]", escapeJsString(logoSrc))
    .replace("[FAVICON_PATH]", escapeJsString(faviconSrc))
    .replace("[FOOTER_LABEL]", escapeJsString(footerLabel));
  put("astro.config.mjs", astroConfig);

  put(path.join("src", "worker.ts"), kit("pattern-emdash-worker.ts"));
  put(path.join("src", "middleware.ts"), kit("pattern-emdash-middleware.ts"));
  put(path.join("src", "live.config.ts"), kit("pattern-live-config.ts"));
  put(path.join("src", "components", "Sections.astro"), kit("pattern-emdash-sections.astro"));
  for (const name of ["adapters.ts", "local-dev.ts", "schema-slug.ts", "sitemap-builder.ts", "site-settings.ts", "worker-redirects.ts"]) {
    put(path.join("src", "emdash", name), kit(name));
  }

  const staticOrigin = readBuildOrigin(path.join(projectDir, "dist"));
  const gtmId = resolveGtmId(path.resolve(args.analyticsConfig), projectDir);

  const graph = findJsonLdGraph(projectDir);
  const layout = kit("pattern-emdash-layout.astro")
    .replace('"[JSON_LD_GRAPH]"', graph ?? "null")
    .replace('"[GTM_ID]"', gtmId === null ? "null" : JSON.stringify(gtmId))
    .replace('lang = "en"', 'lang = "' + htmlLang.replace(/"/g, "") + '"');
  put(path.join("src", "layouts", "BaseLayout.astro"), layout);

  put(path.join("src", "pages", "index.astro"), pinSiteUrl(kit("pattern-emdash-home-route.astro"), staticOrigin));
  put(path.join("src", "pages", "404.astro"), kit("pattern-emdash-404.astro"));
  put(path.join("src", "pages", "sitemap.xml.ts"), kit("pattern-emdash-sitemap-route.ts"));
  put(path.join("src", "pages", "sitemap-[collection].xml.ts"), kit("pattern-emdash-sitemap-collection-route.ts"));

  const entryPattern = kit("pattern-emdash-entry-route.astro");
  const pagesDataDir = path.join(projectDir, "src", "data", "pages");
  const hasPagesData = existsSync(pagesDataDir) && readdirSync(pagesDataDir).some((f) => f.endsWith(".json"));
  const aboutPath = path.join(projectDir, "src", "pages", "about.astro");
  let dropAbout = false;
  if (existsSync(aboutPath)) {
    const aboutSource = readFileSync(aboutPath, "utf8");
    const dataDir = path.join(projectDir, "src", "data");
    dropAbout = importSpecifiers(aboutSource).some((spec) => spec.startsWith(".") && isUnderDir(path.resolve(path.dirname(aboutPath), spec), dataDir));
  }
  if (hasPagesData || dropAbout) {
    const oneLevel = pinSiteUrl(entryPattern, staticOrigin)
      .replaceAll("../../emdash/", "../emdash/")
      .replaceAll("../../layouts/", "../layouts/")
      .replaceAll("../../components/", "../components/")
      .replaceAll("[COLLECTION]", "pages");
    put(path.join("src", "pages", "[slug].astro"), oneLevel);
    routeRules.push("    '/[slug]': { maxAge: 300, swr: 86400 }, // pages");
  }

  const pagesDir = path.join(projectDir, "src", "pages");
  for (const family of readdirSync(pagesDir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name).sort()) {
    if (STATIC_FAMILIES.has(family)) continue;
    if (args.offerSlug !== null && family === args.offerSlug) continue;
    const slugRoute = path.join(pagesDir, family, "[slug].astro");
    if (!existsSync(slugRoute)) continue;
    put(path.join("src", "pages", family, "[slug].astro"), pinSiteUrl(entryPattern, staticOrigin).replaceAll("[COLLECTION]", toSchemaSlug(family)));
    routeRules.push("    '/" + family + "/[slug]': { maxAge: 300, swr: 86400 }, // " + family);
  }

  if (args.offerSlug !== null) {
    const slug = args.offerSlug;
    put(path.join("src", "pages", slug + ".astro"), pinSiteUrl(kit("pattern-emdash-offer-route.astro"), staticOrigin).replaceAll("[OFFER_SLUG]", slug));
    put(path.join("src", "pages", slug, "v", "[variant].astro"), pinSiteUrl(kit("pattern-emdash-offer-variant-route.astro"), staticOrigin).replaceAll("[OFFER_SLUG]", slug));
    routeRules.push("    '/" + slug + "': { maxAge: 300, swr: 86400 }, // offer " + slug);
    routeRules.push("    '/" + slug + "/v/[variant]': { maxAge: 300, swr: 86400 }, // offer " + slug + " variants");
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

  for (const family of [...STATIC_FAMILIES]) {
    const dir = path.join(projectDir, "src", "pages", family);
    if (!existsSync(dir)) continue;
    for (const file of listFilesRecursive(dir)) {
      if (!file.endsWith(".astro")) continue;
      const rel = path.relative(projectDir, file);
      const current = writes.has(rel) ? (writes.get(rel) as string) : readFileSync(file, "utf8");
      const rewritten = rewriteStaticRoute(current, file, projectDir, siteTitle, staticOrigin);
      if (rewritten !== null) put(rel, rewritten);
    }
  }

  const headers = await loadAnalyticsHeaders(path.resolve(args.analyticsConfig));
  put(path.join("src", "emdash", "security-headers.json"), JSON.stringify(headers ?? {}, null, 2) + "\n");

  const overwritten = new Set<string>([...writes.keys()]);
  if (dropAbout) overwritten.add(path.join("src", "pages", "about.astro"));
  const dataDir = path.join(projectDir, "src", "data");
  const finalContent = new Map<string, string>();
  for (const [rel] of writes) {
    if (rel.startsWith("src" + path.sep)) finalContent.set(path.join(projectDir, rel), writes.get(rel) as string);
  }
  for (const file of listFilesRecursive(path.join(projectDir, "src"))) {
    const rel = path.relative(projectDir, file);
    if (overwritten.has(rel)) continue;
    if (rel.startsWith(path.join("src", "pages", "products") + path.sep)) continue;
    if (rel.startsWith(path.join("src", "pages", "categories") + path.sep)) continue;
    if (!CODE_EXTENSIONS.has(path.extname(file))) continue;
    const source = finalContent.has(file) ? (finalContent.get(file) as string) : readFileSync(file, "utf8");
    for (const spec of importSpecifiers(source)) {
      if (!spec.startsWith(".")) continue;
      if (isUnderDir(path.resolve(path.dirname(file), spec), dataDir)) {
        throw new CodedError("DATA_IMPORT_REMAINS", rel + " imports src/data (" + spec + "); only product/category routes may keep data imports");
      }
    }
  }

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
  if (dropAbout) {
    rmSync(aboutPath);
    removed.push(path.join("src", "pages", "about.astro"));
  }

  const distDir = path.join(projectDir, "dist");
  if (existsSync(distDir) && statSync(distDir).isDirectory()) {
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

  const install = Bun.spawnSync([process.execPath, "install"], { cwd: projectDir, stdout: "pipe", stderr: "pipe" });
  if (install.exitCode !== 0) {
    throw new CodedError("WRITE_PROFILE_FAILED", "bun install failed in " + projectDir + ": " + install.stderr.toString().slice(-500));
  }
  if (existsSync(path.join(projectDir, "bun.lock")) && !written.includes("bun.lock")) written.push("bun.lock");

  for (const rel of written.sort()) console.log("wrote: " + rel);
  for (const rel of removed.sort()) console.log("removed: " + rel);
  console.log("env names: " + footerEnv + ", " + senderEnv);
  console.log("write-profile: ok");
}

try {
  await main();
} catch (error) {
  if (error instanceof CodedError) {
    console.error(error.message);
    process.exit(error.code === "USAGE" ? 2 : 1);
  }
  console.error("WRITE_PROFILE_FAILED: " + (error instanceof Error ? error.message : String(error)));
  process.exit(1);
}
