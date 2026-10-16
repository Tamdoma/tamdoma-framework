/**
 * route-families.ts -- the single route-family classification for EmDash
 * conversion: which `src/pages/<family>/[slug].astro` routes become EmDash
 * collections, which stay static storefront routes, which are kept untouched
 * as SSR, the paths the conversion writes, the paths whose src/data imports
 * are expected, the kept static routes the converter adapts, and the findings
 * that refuse an unfit conversion. The fit check, write-profile and the seed
 * steps read this one result instead of holding their own family rules.
 *
 * A family whose `templates/<name>.json` composition has a `templateType` equal
 * to the family's schema slug and whose `[slug].astro` route is static becomes
 * a collection; products and categories stay static storefront families. SSR
 * is read first from the route frontmatter: `prerender = false`, an unreadable
 * route, or a `prerender` value the reader cannot evaluate counts as SSR, and
 * an SSR family is kept untouched. Every other outcome is a finding.
 *
 * Read-only and synchronous. A template composition that does not parse
 * contributes no family match and no finding here: the fit check's
 * compositionFindings already reports COMPOSITION_INVALID for that file.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { readPageMap, toRepoRelativePosix } from "../../../_shared/libraries/page-map";
import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import type { FitFinding } from "./convert-fit";
import {
  importSpecifiers,
  isUnderDir,
  listFilesRecursive,
  parseTemplateComposition,
  readConvertWrittenHashes,
} from "./convert-shared";
import { escapeJsString, offerRouteWrites } from "./offer-routes";

/** Families the kit serves from its own static storefront routes. */
export const STATIC_FAMILIES: ReadonlySet<string> = new Set(["products", "categories"]);

/** Import basenames only a route the converter rewrites survives. */
const REPLACED_ROUTE_IMPORTS = new Set(["BaseLayout.astro", "Header.astro", "MobileNav.astro", "Footer.astro"]);

/** Files write-profile always writes (the former predictedWritePaths set). */
const ALWAYS_WRITTEN_PATHS: readonly string[] = [
  "src/worker.ts",
  "src/middleware.ts",
  "src/live.config.ts",
  "src/components/Sections.astro",
  "src/layouts/BaseLayout.astro",
  "src/pages/index.astro",
  "src/pages/404.astro",
  "src/pages/sitemap.xml.ts",
  "src/pages/sitemap-[collection].xml.ts",
];

export type RouteFamilyKind = "collection" | "storefront" | "kept_ssr";

export interface RouteFamily {
  /** Directory name under src/pages. */
  dir: string;
  /** toSchemaSlug(dir), or the raw dir when no schema slug can carry it. */
  slug: string;
  kind: RouteFamilyKind;
  /** Posix project-relative path of the family's [slug].astro route. */
  route: string;
  /** Posix project-relative path of the matching template composition. */
  template: string | null;
}

export interface RouteFamilyScan {
  families: RouteFamily[];
  pagesRouteWritten: boolean;
  aboutDropped: boolean;
  /** Posix project-relative paths the conversion writes or removes. */
  converterWrites: Set<string>;
  /** Posix project-relative paths whose src/data imports are expected. */
  skipDataImports: Set<string>;
  /** Posix project-relative kept static routes the converter rewrites. */
  adaptedRoutes: string[];
  findings: FitFinding[];
}

export function scanRouteFamilies(projectDir: string, compositionMapsDir: string, offerSlug: string | null): RouteFamilyScan {
  const pagesDir = path.join(projectDir, "src", "pages");
  const templates = readTemplates(projectDir, compositionMapsDir);
  const classified = classifyFamilies(projectDir, pagesDir, templates);
  const pages = readPagesDecision(projectDir, pagesDir);
  const converterWrites = converterWritePaths(classified.families, pages, offerSlug);
  const kept = readKeptRoutes(projectDir, pagesDir, converterWrites);

  return {
    families: classified.families,
    pagesRouteWritten: pages.pagesRouteWritten,
    aboutDropped: pages.aboutDropped,
    converterWrites,
    skipDataImports: dataImportSkips(projectDir, pagesDir, converterWrites, kept.adaptedRoutes),
    adaptedRoutes: kept.adaptedRoutes,
    findings: [
      ...classified.findings,
      ...templateWithoutRouteFindings(templates, classified.families),
      ...ssrOverwriteFindings(projectDir, converterWrites),
      ...offerUrlFindings(projectDir, offerSlug),
      ...kept.findings,
    ],
  };
}

/**
 * True when the file exists and is server-rendered: unreadable, declaring
 * `prerender` false, or declaring a `prerender` value that is not the literal
 * true. A missing file is not SSR. An .astro route is read through its
 * frontmatter (the first --- pair); every other file is read whole.
 */
export function existingRouteIsSsr(absPath: string): boolean {
  if (!existsSync(absPath)) return false;
  let source: string;
  try {
    source = readFileSync(absPath, "utf8");
  } catch {
    return true;
  }
  const scoped = path.extname(absPath) === ".astro" ? astroFrontmatter(source) : source;
  const declared = declaredPrerender(scoped);
  if (declared === null) return false;
  return declared !== "true";
}

/** The null-guards of rewriteStaticRoute, so the fit-time and write-time verdicts cannot diverge. */
export function canRewriteStaticRoute(source: string): boolean {
  if (!source.includes("BaseLayout")) return false;
  if (!/<BaseLayout\b[^>]*\btitle\s*=\s*(?:\{([^}]+)\}|"([^"]*)")[^>]*>/.test(source)) return false;
  return source.indexOf("\n---", source.indexOf("---") + 3) >= 0;
}

export function rewriteStaticRoute(source: string, routeFile: string, projectDir: string, siteTitle: string, staticOrigin: string | null): string | null {
  if (!canRewriteStaticRoute(source)) return null;
  const baseMatch = /<BaseLayout\b[^>]*\btitle\s*=\s*(?:\{([^}]+)\}|"([^"]*)")[^>]*>/.exec(source) as RegExpExecArray;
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

/** templateType -> posix project-relative template path; the first file for a type wins. */
function readTemplates(projectDir: string, compositionMapsDir: string): Map<string, string> {
  const dir = path.join(compositionMapsDir, "templates");
  const byType = new Map<string, string>();
  if (!existsSync(dir)) return byType;
  for (const name of readdirSync(dir).filter((file) => file.endsWith(".json")).sort()) {
    const file = path.join(dir, name);
    let templateType: string;
    try {
      templateType = parseTemplateComposition("templates/" + name, readFileSync(file, "utf8")).templateType;
    } catch {
      // The fit collector reports COMPOSITION_INVALID for this file; a
      // template that does not parse matches no family.
      continue;
    }
    if (!byType.has(templateType)) byType.set(templateType, toRepoRelativePosix(projectDir, file));
  }
  return byType;
}

/** Classifies every family route; SSR is read before any template match is used. */
function classifyFamilies(projectDir: string, pagesDir: string, templates: Map<string, string>): { families: RouteFamily[]; findings: FitFinding[] } {
  const families: RouteFamily[] = [];
  const findings: FitFinding[] = [];
  for (const dir of familyDirs(pagesDir)) {
    const routeAbs = path.join(pagesDir, dir, "[slug].astro");
    const route = toRepoRelativePosix(projectDir, routeAbs);
    const schemaSlug = schemaSlugOf(dir);
    const template = schemaSlug === null ? null : (templates.get(schemaSlug) ?? null);
    const slug = schemaSlug ?? dir;
    if (STATIC_FAMILIES.has(dir)) {
      families.push({ dir, slug, kind: "storefront", route, template });
    } else if (existingRouteIsSsr(routeAbs)) {
      if (template !== null) findings.push(ssrFamilyTemplatedFinding(route, template));
      families.push({ dir, slug, kind: "kept_ssr", route, template });
    } else if (template !== null) {
      families.push({ dir, slug, kind: "collection", route, template });
    } else {
      findings.push(staticFamilyNoTemplateFinding(route, slug));
      // Without a template the family has no collection entry route, so it is
      // kept like an SSR family: a missing template must never produce the
      // phantom collection this classification exists to prevent.
      families.push({ dir, slug, kind: "kept_ssr", route, template });
    }
  }
  return { families, findings };
}

/** The direct children of src/pages that carry a [slug].astro route. */
function familyDirs(pagesDir: string): string[] {
  if (!existsSync(pagesDir)) return [];
  return readdirSync(pagesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .filter((dir) => existsSync(path.join(pagesDir, dir, "[slug].astro")))
    .sort();
}

/** No EmDash schema slug can carry some directory names; those match no template. */
function schemaSlugOf(dir: string): string | null {
  try {
    return toSchemaSlug(dir);
  } catch {
    return null;
  }
}

/** The root [slug] route and about-drop decisions, unchanged from the former predictedWritePaths rule. */
function readPagesDecision(projectDir: string, pagesDir: string): { pagesRouteWritten: boolean; aboutDropped: boolean } {
  const pagesDataDir = path.join(projectDir, "src", "data", "pages");
  const hasPagesData = existsSync(pagesDataDir) && readdirSync(pagesDataDir).some((file) => file.endsWith(".json"));
  const aboutPath = path.join(pagesDir, "about.astro");
  const dataDir = path.join(projectDir, "src", "data");
  const aboutDropped = existsSync(aboutPath) && importSpecifiers(readFileSync(aboutPath, "utf8"))
    .some((spec) => spec.startsWith(".") && isUnderDir(path.resolve(path.dirname(aboutPath), spec), dataDir));
  return { pagesRouteWritten: hasPagesData || aboutDropped, aboutDropped };
}

/** Every path the conversion writes over or removes, as posix project-relative paths. */
function converterWritePaths(families: readonly RouteFamily[], pages: { pagesRouteWritten: boolean; aboutDropped: boolean }, offerSlug: string | null): Set<string> {
  const writes = new Set<string>(ALWAYS_WRITTEN_PATHS);
  if (pages.pagesRouteWritten) writes.add("src/pages/[slug].astro");
  if (pages.aboutDropped) writes.add("src/pages/about.astro");
  for (const family of families) {
    if (family.kind === "collection") writes.add(family.route);
  }
  if (offerSlug !== null) {
    for (const file of offerRouteWrites({ slug: offerSlug, shape: "flat", staticOrigin: null }).writes.keys()) {
      writes.add(file.split(path.sep).join("/"));
    }
  }
  return writes;
}

/**
 * Kept static routes: src/pages .astro files the conversion leaves in place
 * and that import a file it replaces. Such a candidate converts only when the
 * converter can rewrite it and a .page-map.json entry lists it in sources;
 * otherwise it is a finding naming the route. Files the written-hashes ledger
 * already records are converted output, not kept candidates.
 */
function readKeptRoutes(projectDir: string, pagesDir: string, converterWrites: ReadonlySet<string>): { adaptedRoutes: string[]; findings: FitFinding[] } {
  const recorded = readConvertWrittenHashes(projectDir);
  const mapped = readPageMapSources(projectDir);
  const adaptedRoutes: string[] = [];
  const findings: FitFinding[] = [];
  for (const file of listFilesRecursive(pagesDir)) {
    if (path.extname(file) !== ".astro") continue;
    const rel = toRepoRelativePosix(projectDir, file);
    if (converterWrites.has(rel)) continue;
    if (isUnderStorefrontDir(projectDir, file)) continue;
    if (recorded !== null && recorded.has(rel)) continue;
    if (existingRouteIsSsr(file)) continue;
    const source = readFileSync(file, "utf8");
    const dropped = importSpecifiers(source)
      .map((spec) => path.basename(spec))
      .filter((name) => REPLACED_ROUTE_IMPORTS.has(name));
    if (dropped.length === 0) continue;
    const rewritable = canRewriteStaticRoute(source);
    if (rewritable && mapped.has(rel)) {
      adaptedRoutes.push(rel);
      continue;
    }
    findings.push({
      code: "KEPT_ROUTE_IMPORT_DROPPED",
      path: rel,
      detail: rel + " imports " + dropped.join(", ") + ", which the conversion replaces, and the converter keeps the route as-is (" +
        (rewritable ? "no .page-map.json entry lists it in sources" : "its layout call is not a rewritable <BaseLayout title=...> shape") + ")",
      fix: "give " + rel + " a <BaseLayout title=...> call and list it in a .page-map.json entry's sources, or drop the import",
    });
  }
  return { adaptedRoutes, findings };
}

/** Paths importFindings must not flag: converter writes, storefront files, adapted and SSR routes. */
function dataImportSkips(projectDir: string, pagesDir: string, converterWrites: ReadonlySet<string>, adaptedRoutes: readonly string[]): Set<string> {
  const skip = new Set<string>(converterWrites);
  for (const name of STATIC_FAMILIES) {
    for (const file of listFilesRecursive(path.join(pagesDir, name))) skip.add(toRepoRelativePosix(projectDir, file));
  }
  for (const rel of adaptedRoutes) skip.add(rel);
  const recorded: ReadonlyMap<string, string> = readConvertWrittenHashes(projectDir) ?? new Map<string, string>();
  for (const rel of recorded.keys()) {
    if (rel.startsWith("src/pages/")) skip.add(rel);
  }
  for (const file of listFilesRecursive(pagesDir)) {
    if (existingRouteIsSsr(file)) skip.add(toRepoRelativePosix(projectDir, file));
  }
  return skip;
}

/** Products and categories templates are storefront templates, never a missing-route finding. */
function templateWithoutRouteFindings(templates: Map<string, string>, families: readonly RouteFamily[]): FitFinding[] {
  const routed = new Set<string>();
  for (const family of families) {
    if (family.template !== null) routed.add(family.template);
  }
  const findings: FitFinding[] = [];
  for (const [templateType, template] of templates) {
    if (STATIC_FAMILIES.has(templateType)) continue;
    if (routed.has(template)) continue;
    findings.push({
      code: "TEMPLATE_NO_ROUTE",
      path: template,
      detail: template + " declares templateType " + JSON.stringify(templateType) + " but no src/pages/" + templateType + "/[slug].astro route exists",
      fix: "add src/pages/" + templateType + "/[slug].astro or remove " + template,
    });
  }
  return findings;
}

/** A path the conversion writes that already exists as a server-rendered route. */
function ssrOverwriteFindings(projectDir: string, converterWrites: ReadonlySet<string>): FitFinding[] {
  const findings: FitFinding[] = [];
  for (const rel of [...converterWrites].sort()) {
    if (!existingRouteIsSsr(path.join(projectDir, ...rel.split("/")))) continue;
    findings.push({
      code: "ROUTE_OVERWRITES_SSR",
      path: rel,
      detail: "the conversion writes " + rel + ", which exists as a server-rendered route (prerender is false or unreadable)",
      fix: "remove prerender = false from " + rel + " or keep the site static",
    });
  }
  return findings;
}

/** Offer checks run only with an offer slug, so only write-profile can produce them. */
function offerUrlFindings(projectDir: string, offerSlug: string | null): FitFinding[] {
  if (offerSlug === null) return [];
  const pagesDir = path.join(projectDir, "src", "pages");
  const file = "src/pages/" + offerSlug + ".astro";
  const dir = "src/pages/" + offerSlug;
  const dirAbs = path.join(pagesDir, offerSlug);
  const recorded: ReadonlyMap<string, string> = readConvertWrittenHashes(projectDir) ?? new Map<string, string>();
  const offerWrites: ReadonlyMap<string, string> = offerRouteWrites({ slug: offerSlug, shape: "flat", staticOrigin: null }).writes;
  const directoryTaken: boolean = existsSync(dirAbs) && statSync(dirAbs).isDirectory()
    && (listFilesRecursive(dirAbs).length === 0 || listFilesRecursive(dirAbs).some((entry: string): boolean => {
      const rel: string = toRepoRelativePosix(projectDir, entry);
      return !offerWrites.has(rel) || !recorded.has(rel);
    }));
  const taken: string | null = existsSync(path.join(pagesDir, offerSlug + ".astro")) && !recorded.has(file)
    ? file
    : directoryTaken ? dir : null;
  if (taken === null) return [];
  return [{
    code: "OFFER_URL_TAKEN",
    path: taken,
    detail: "the offer slug " + JSON.stringify(offerSlug) + " is already taken by " + taken,
    fix: "rename the offer or remove " + taken,
  }];
}

function isUnderStorefrontDir(projectDir: string, file: string): boolean {
  const pagesDir = path.join(projectDir, "src", "pages");
  for (const name of STATIC_FAMILIES) {
    if (isUnderDir(file, path.join(pagesDir, name))) return true;
  }
  return false;
}

/** Project-relative sources named by .page-map.json; a project without a valid one maps no route. */
function readPageMapSources(projectDir: string): Set<string> {
  const sources = new Set<string>();
  if (!existsSync(path.join(projectDir, ".page-map.json"))) return sources;
  try {
    for (const entry of readPageMap(projectDir)) {
      for (const source of entry.sources) sources.add(source);
    }
  } catch {
    // The fit collector never throws: STATIC_BUILD_EVIDENCE and friends own
    // page-map validity, so an unreadable map maps no route.
    return sources;
  }
  return sources;
}

/** The first --- pair of an Astro file; empty when the file has no frontmatter. */
function astroFrontmatter(source: string): string {
  if (!source.startsWith("---")) return "";
  const end = source.indexOf("\n---", 3);
  return end < 0 ? source : source.slice(3, end);
}

/** The literal text after the first prerender declaration, or null when none is declared. */
function declaredPrerender(source: string): string | null {
  for (const line of source.split("\n")) {
    const code = line.trimStart();
    if (code.startsWith("//") || code.startsWith("/*") || code.startsWith("*")) continue;
    const match = /(?:^|[\s;{(,])prerender\s*[:=]\s*([^;\n]*)/.exec(line);
    if (match === null || match[1] === undefined) continue;
    return match[1].replace(/[\s,;)}]+$/, "");
  }
  return null;
}

function ssrFamilyTemplatedFinding(route: string, template: string): FitFinding {
  return {
    code: "SSR_FAMILY_TEMPLATED",
    path: route,
    detail: route + " is server-rendered (prerender is false or unreadable) while " + template + " templates the family",
    fix: "make " + route + " static so the family converts as a collection, or drop " + template,
  };
}

function staticFamilyNoTemplateFinding(route: string, slug: string): FitFinding {
  return {
    code: "STATIC_FAMILY_NO_TEMPLATE",
    path: route,
    detail: route + " is a static [slug] family with no template composition (templateType " + JSON.stringify(slug) + ")",
    fix: "add a templates composition with templateType " + JSON.stringify(slug) + " or remove " + route,
  };
}
