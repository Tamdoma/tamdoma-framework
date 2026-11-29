/**
 * route-families.ts -- the single route-family classification for EmDash
 * conversion: which routes become EmDash collections, which stay static
 * storefront routes, which are kept untouched as SSR, the paths the
 * conversion writes, the paths whose src/data imports are expected, the
 * kept static routes the converter adapts, and the findings that refuse
 * an unfit conversion. The fit check, write-profile and the seed steps
 * read this one result instead of holding their own family rules.
 *
 * Two classifications share this file. On a legacy site
 * (src/pages/<family>/[slug].astro folders, no root rest routes) a family
 * whose templates/<name>.json composition has a templateType equal to the
 * family's schema slug and whose [slug].astro route is static becomes a
 * collection; products and categories stay static storefront families.
 *
 * On a rule-built site (root src/pages/[...param].astro files, family
 * membership carried by template compositions' pages[] and .page-map.json
 * source bindings) each bound dynamic route file becomes a collection
 * family when any of its bound routes' unit_ids appear in a template's
 * pages[]. Converted members and custom pages deeper than one segment
 * group into literal-parent buckets: each bucket is one collection with
 * pattern /<parent>/{slug} (root group /{slug}), entry slug the route's
 * last segment. A family's root group, or its only group, keeps the
 * family slug; other buckets are family slug + "_" + the parent's
 * segments joined by "_", through toSchemaSlug once. A joined name over
 * EmDash's 63-character collection-slug limit shortens to family slug +
 * "_" + the last parent segment; a name still over the limit, a shortened
 * name duplicating another bucket's, or a candidate toSchemaSlug refuses
 * is a COLLECTION_SLUG_TOO_LONG or COLLECTION_SLUG_INVALID finding, never
 * the family collection as a fallback. Bound files of
 * converted families are removed by the conversion; dedicated custom
 * page files follow the kept-route flow. Bound storefront rest files (all
 * templateless members' data_file under products/categories dirs) stay
 * beside the SSR handler and are made prerendered; every other root rest
 * file is a finding.
 *
 * SSR is read first from route frontmatter: `prerender = false`, an
 * unreadable route, or a `prerender` value the reader cannot evaluate
 * counts as SSR. Read-only and synchronous. A composition that does not
 * parse contributes no family match and no finding here: the fit check's
 * compositionFindings already reports COMPOSITION_INVALID for that file.
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { readPageMap, toRepoRelativePosix } from "../../../_shared/libraries/page-map";
import { loadCompositions } from "../../../_shared/scripts/family-membership";
import { SCHEMA_SLUG_MAX_LENGTH, toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import type { FitFinding } from "./convert-fit";
import {
  importSpecifiers,
  isUnderDir,
  listFilesRecursive,
  loadCustomCompositions,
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
  /** Directory name under src/pages (legacy), or the rest param (rule-built). */
  dir: string;
  /** toSchemaSlug(dir) or the family's template type (rule-built). */
  slug: string;
  kind: RouteFamilyKind;
  /** Posix project-relative path of the family's bound dynamic route file. */
  route: string;
  /** Posix project-relative path of the matching template composition. */
  template: string | null;
  /** Raw templateType when a template composition owns the family. */
  templateType: string | null;
  /** Rule-built bound routes ("/ants") this file serves; empty on legacy. */
  routes: string[];
}

/** One .page-map.json route folded into the bucket plan. */
export interface BoundRoute {
  /** The route's page-map URL ("/bed-bugs/amherst-ny"). */
  route: string;
  /** Posix project-relative bound file under src/pages. */
  file: string;
  /** Route's last segment, or "home" for "/". */
  slug: string;
  /** Literal parent path with outer slashes stripped ("" for one segment). */
  parent: string;
  /** Raw templateType owning the member, "pages" for custom pages, or null. */
  templateType: string | null;
  /** Posix project-relative data file, or null for code pages. */
  dataFile: string | null;
}

/** One collection the conversion emits: a literal-parent group of members. */
export interface RouteBucket {
  /** EmDash collection slug (already through toSchemaSlug). */
  collection: string;
  /** Literal pattern, "/<parent>/{slug}" or "/{slug}" at root. */
  pattern: string;
  /** Parent path with outer slashes stripped; "" for the root group. */
  parent: string;
  /** Raw templateType owning this bucket; "pages" for custom pages; null for offers. */
  templateType: string | null;
  /** True for the offer bucket (entry comes from buildOfferEntry). */
  offer: boolean;
  /** Members grouped into this bucket; legacy buckets carry []. */
  routes: BoundRoute[];
}

export interface RouteFamilyScan {
  families: RouteFamily[];
  buckets: RouteBucket[];
  /** True on a rule-built site: root rest route files are present. */
  ruleBuilt: boolean;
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
  if (ruleBuiltSite(pagesDir)) {
    return scanRuleBuilt(projectDir, pagesDir, compositionMapsDir, templates, offerSlug);
  }
  const classified = classifyFamilies(projectDir, pagesDir, templates);
  const pages = readPagesDecision(projectDir, pagesDir);
  const converterWrites = converterWritePaths(classified.families, pages, offerSlug);
  const kept = readKeptRoutes(projectDir, pagesDir, converterWrites, new Set());
  return {
    families: classified.families,
    buckets: legacyBuckets(classified.families, pages, offerSlug),
    ruleBuilt: false,
    pagesRouteWritten: pages.pagesRouteWritten,
    aboutDropped: pages.aboutDropped,
    converterWrites,
    skipDataImports: dataImportSkips(projectDir, pagesDir, converterWrites, kept.adaptedRoutes, []),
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

export function rewriteStaticRoute(source: string, routeFile: string, projectDir: string, siteTitle: string, staticOrigin: string | null, titleForm: "suffixed" | "bare" = "suffixed", noindexRoutes: readonly string[] = []): string | null {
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
  // A noindexed retained route keeps its robots decision through
  // conversion: the rewritten file resolves membership once per render
  // (the slashless pathname, since the noindex detector keys routes
  // slashless and astro pathnames differ by the build's trailing-slash
  // policy) and drives both robots and canonical from it, because the
  // valid static noindex form is canonical-free — a noindexed page pins
  // canonical: null, matching the layout's omission of the canonical,
  // og:url and twitter:url tags. With no noindexed routes the seo block
  // stays byte-identical to the unpinned form.
  const membershipExpr = noindexRoutes.length === 0
    ? null
    : "[" + noindexRoutes.map((route) => JSON.stringify(route)).join(", ") + "].includes(Astro.url.pathname === '/' ? Astro.url.pathname : Astro.url.pathname.replace(/\\/$/, ''))";
  const canonicalExpr = staticOrigin === null
    ? "null"
    : membershipExpr === null
      ? "new URL(Astro.url.pathname, '" + escapeJsString(staticOrigin) + "').href"
      : "seoNoindex ? null : new URL(Astro.url.pathname, '" + escapeJsString(staticOrigin) + "').href";
  const robotsExpr = membershipExpr === null
    ? "  robots: null,\n"
    : "  robots: seoNoindex ? 'noindex' : null,\n";
  const seoBlock = (membershipExpr === null ? "" : "const seoNoindex = " + membershipExpr + ";\n") +
    "const siteName = '" + escapeJsString(siteTitle) + "';\n" +
    "const pageTitle = " + titleExpr + ";\n" +
    "const pageDescription = " + (descExpr === null ? "null" : descExpr) + ";\n" +
    "const seo = {\n" +
    (titleForm === "bare" ? "  title: pageTitle,\n" : "  title: pageTitle + ' | ' + siteName,\n") +
    "  description: (pageDescription as string | null | undefined) ?? null,\n" +
    "  ogTitle: pageTitle,\n" +
    "  ogDescription: (pageDescription as string | null | undefined) ?? null,\n" +
    "  ogImage: null,\n" +
    "  canonical: " + canonicalExpr + ",\n" +
    robotsExpr +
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

/** Declares a bound storefront rest file prerendered for `output: 'server'`. */
export function ensurePrerender(source: string): string {
  if (/^\s*export\s+const\s+prerender\s*=\s*true\b/m.test(source)) return source;
  if (source.startsWith("---")) {
    const close = source.indexOf("\n---", 3);
    if (close >= 0) return source.slice(0, close) + "\nexport const prerender = true;" + source.slice(close);
  }
  return "---\nexport const prerender = true;\n---\n" + source;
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

/** A rule-built site carries root rest route files the conversion replaces or keeps. */
function ruleBuiltSite(pagesDir: string): boolean {
  if (!existsSync(pagesDir)) return false;
  return readdirSync(pagesDir).some((name) => /^\[\.\.\.[^\]]+\]\.astro$/.test(name));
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
    const templateType = template === null ? null : (templateTypeOf(templates, template) ?? null);
    if (STATIC_FAMILIES.has(dir)) {
      families.push({ dir, slug, kind: "storefront", route, template, templateType, routes: [] });
    } else if (existingRouteIsSsr(routeAbs)) {
      if (template !== null) findings.push(ssrFamilyTemplatedFinding(route, template));
      families.push({ dir, slug, kind: "kept_ssr", route, template, templateType, routes: [] });
    } else if (template !== null) {
      families.push({ dir, slug, kind: "collection", route, template, templateType, routes: [] });
    } else {
      findings.push(staticFamilyNoTemplateFinding(route, slug));
      // Without a template the family has no collection entry route, so it is
      // kept like an SSR family: a missing template must never produce the
      // phantom collection this classification exists to prevent.
      families.push({ dir, slug, kind: "kept_ssr", route, template, templateType, routes: [] });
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

/** Every path the conversion writes over or removes, as posix project-relative paths (legacy mode). */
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

/** templateType key of the composition stored under `template` path, for legacy family buckets. */
function templateTypeOf(templates: Map<string, string>, templatePath: string): string | undefined {
  for (const [type, value] of templates) {
    if (value === templatePath) return type;
  }
  return undefined;
}

/** Legacy buckets: pages at root, one dir-parent row per collection family, offer at root. */
function legacyBuckets(families: readonly RouteFamily[], pages: { pagesRouteWritten: boolean }, offerSlug: string | null): RouteBucket[] {
  const buckets: RouteBucket[] = [];
  if (pages.pagesRouteWritten) {
    buckets.push({ collection: "pages", pattern: "/{slug}", parent: "", templateType: "pages", offer: false, routes: [] });
  }
  for (const family of families) {
    if (family.kind !== "collection") continue;
    const pattern = "/" + family.dir + "/{slug}";
    buckets.push({ collection: family.slug, pattern, parent: family.dir, templateType: family.templateType, offer: false, routes: [] });
  }
  return buckets;
}

/**
 * Kept static routes: src/pages .astro files the conversion leaves in place
 * and that import a file it replaces. Such a candidate converts only when the
 * converter can rewrite it and a .page-map.json entry lists it in sources;
 * otherwise it is a finding naming the route. Files the written-hashes ledger
 * already records are converted output, not kept candidates. `boundFiles`
 * (rule-built page-map bindings) never take this path: the bucket plan owns
 * them.
 */
function readKeptRoutes(projectDir: string, pagesDir: string, converterWrites: ReadonlySet<string>, boundFiles: ReadonlySet<string>): { adaptedRoutes: string[]; findings: FitFinding[] } {
  const recorded = readConvertWrittenHashes(projectDir);
  const mapped = readPageMapSources(projectDir);
  const adaptedRoutes: string[] = [];
  const findings: FitFinding[] = [];
  for (const file of listFilesRecursive(pagesDir)) {
    if (path.extname(file) !== ".astro") continue;
    const rel = toRepoRelativePosix(projectDir, file);
    if (converterWrites.has(rel)) continue;
    if (boundFiles.has(rel)) continue;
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
function dataImportSkips(projectDir: string, pagesDir: string, converterWrites: ReadonlySet<string>, adaptedRoutes: readonly string[], boundStorefrontFiles: Iterable<string>): Set<string> {
  const skip = new Set<string>(converterWrites);
  for (const name of STATIC_FAMILIES) {
    for (const file of listFilesRecursive(path.join(pagesDir, name))) skip.add(toRepoRelativePosix(projectDir, file));
  }
  for (const rel of boundStorefrontFiles) skip.add(rel);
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

/** Products and categories templates are storefront templates, never a missing-route finding (legacy mode). */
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
    detail: route + " is a dynamic family route bound to members of no template family (templateType " + JSON.stringify(slug) + ")",
    fix: "add a templates composition with templateType " + JSON.stringify(slug) + " or remove " + route,
  };
}
/* ------------------------------------------------------------------ */
/* Rule-built classification                                            */
/* ------------------------------------------------------------------ */

const OFFER_MEMBER = "__offer__";
const PAGES_MEMBER = "pages";
const ALWAYS_WRITTEN_SET: ReadonlySet<string> = new Set(ALWAYS_WRITTEN_PATHS);

/** src/pages-bound source of a page-map entry, or null when it names none. */
function boundPageFile(sources: readonly string[]): string | null {
  for (const source of sources) {
    if (/^src\/pages\/.+\.astro$/.test(source)) return source;
  }
  return null;
}

/** A dynamic family route file: [slug].astro or [...param].astro at any depth. */
function isDynamicRouteFile(rel: string): boolean {
  const base = path.posix.basename(rel);
  if (base === "[slug].astro") return true;
  return /^\[\.\.\.[^\]]+\]\.astro$/.test(base);
}

/** A root rest file: src/pages/[...param].astro at top level. */
function isRootRestFile(rel: string): boolean {
  return path.posix.dirname(rel) === "src/pages" && /^\[\.\.\.[^\]]+\]\.astro$/.test(path.posix.basename(rel));
}

/** The param a dynamic route file carries: rest name or "slug". */
function routeParam(rel: string): string {
  const base = path.posix.basename(rel);
  const match = /^\[\.\.\.([^\]]+)\]\.astro$/.exec(base);
  return match === null || match[1] === undefined ? "slug" : match[1];
}

/** A data_file inside a storefront folder. */
function isStorefrontDataFile(dataFile: string): boolean {
  const parts = dataFile.split("/");
  if (parts[0] !== "src" || parts[1] !== "data" || parts.length < 3) return false;
  return STATIC_FAMILIES.has(parts[2] as string);
}

/** Route url -> parent path (outer slashes stripped once) and last-segment slug. */
function splitRoute(route: string): { parent: string; slug: string } {
  const trimmed = route.replace(/^\/+/, "").replace(/\/+$/, "");
  if (trimmed === "") return { parent: "", slug: "home" };
  const idx = trimmed.lastIndexOf("/");
  if (idx < 0) return { parent: "", slug: trimmed };
  return { parent: trimmed.slice(0, idx), slug: trimmed.slice(idx + 1) };
}

interface RuleBuiltMember {
  route: string;
  file: string;
  unitId: string | null;
  dataFile: string | null;
}

type TypedMember = RuleBuiltMember & { familyType: string | null; parent: string; slug: string };

/**
 * The rule-built scan: families from bound dynamic files and template
 * membership, buckets from literal parents, plus the files the conversion
 * removes or keeps.
 */
function scanRuleBuilt(
  projectDir: string,
  pagesDir: string,
  compositionMapsDir: string,
  templates: Map<string, string>,
  offerSlug: string | null,
): RouteFamilyScan {
  const findings: FitFinding[] = [];
  const recorded = readConvertWrittenHashes(projectDir);
  const pages = readPagesDecision(projectDir, pagesDir);
  const customPages = readCustomPages(compositionMapsDir);
  const membership = readMembership(compositionMapsDir);
  const pageMap = readRulePageMap(projectDir);

  // member -> owner: a template's templateType, "pages" for custom
  // compositions and the home route, or OFFER_MEMBER for the offer URL.
  function memberType(member: RuleBuiltMember): string | null {
    if (member.route === "/") return PAGES_MEMBER;
    if (offerSlug !== null && member.route === "/" + offerSlug) return OFFER_MEMBER;
    if (member.unitId !== null) {
      const types = membership.get(member.unitId);
      if (types !== undefined && types.length > 0) return types[0] as string;
    }
    if (customPages.has(member.route)) return PAGES_MEMBER;
    if (member.unitId !== null && customPages.has(member.unitId)) return PAGES_MEMBER;
    return null;
  }

  const members: RuleBuiltMember[] = [];
  for (const entry of pageMap) {
    if (entry.route === "/404") continue;
    members.push({
      route: entry.route,
      file: boundPageFile(entry.sources) ?? "",
      unitId: entry.unit_id,
      dataFile: entry.data_file,
    });
  }
  const typedMembers: TypedMember[] = members.map((member) => {
    const { parent, slug } = splitRoute(member.route);
    return { ...member, familyType: memberType(member), parent, slug };
  });

  const families: RouteFamily[] = [];
  const convertedFiles = new Set<string>();
  const boundStorefrontFiles = new Set<string>();
  const boundCustomFiles = new Set<string>();

  const byFile = new Map<string, TypedMember[]>();
  for (const member of typedMembers) {
    if (member.file === "") continue;
    const list = byFile.get(member.file) ?? [];
    list.push(member);
    byFile.set(member.file, list);
  }

  // Dedicated custom pages stay on the kept-route adaptation path while
  // their entries still join the bucket plan.
  for (const member of typedMembers) {
    if (member.file === "" || isDynamicRouteFile(member.file)) continue;
    if (member.familyType === PAGES_MEMBER) {
      if (!ALWAYS_WRITTEN_SET.has(member.file)) boundCustomFiles.add(member.file);
    } else if (member.familyType !== null && member.familyType !== OFFER_MEMBER) {
      convertedFiles.add(member.file);
    }
  }

  // Bound dynamic files -> families.
  for (const file of [...byFile.keys()].sort()) {
    if (!isDynamicRouteFile(file)) continue;
    const membersOf = byFile.get(file) as TypedMember[];
    const types = [...new Set(membersOf.map((m) => m.familyType).filter((t): t is string => t !== null && t !== OFFER_MEMBER && t !== PAGES_MEMBER))].sort();
    const templateless = membersOf.filter((m) => m.familyType === null);
    const isRestFile = /^\[\.\.\.[^\]]+\]\.astro$/.test(path.posix.basename(file));
    const ssr = existingRouteIsSsr(path.join(projectDir, file));
    const param = routeParam(file);
    const paramSlug = schemaSlugOf(param) ?? param;
    const templatePath = (type: string): string | null => templates.get(type) ?? templates.get(type.toLowerCase()) ?? null;

    if (types.length > 0) {
      for (const type of types) {
        const template = templatePath(type);
        if (ssr && template !== null) findings.push(ssrFamilyTemplatedFinding(file, template));
        families.push({
          dir: param,
          slug: schemaSlugOf(type) ?? type,
          kind: ssr ? "kept_ssr" : "collection",
          route: file,
          template,
          templateType: type,
          routes: membersOf.filter((m) => m.familyType === type).map((m) => m.route),
        });
      }
      if (templateless.length > 0) findings.push(staticFamilyNoTemplateFinding(file, paramSlug));
      if (!ssr) convertedFiles.add(file);
      continue;
    }

    // No template members: the file's implicit family is storefront when
    // every bound member's data_file sits in a storefront folder.
    if (!ssr && isRestFile && templateless.length > 0 && templateless.every((m) => m.dataFile !== null && isStorefrontDataFile(m.dataFile))) {
      families.push({ dir: param, slug: paramSlug, kind: "storefront", route: file, template: null, templateType: null, routes: templateless.map((m) => m.route) });
      boundStorefrontFiles.add(file);
      continue;
    }

    if (ssr) {
      families.push({ dir: param, slug: paramSlug, kind: "kept_ssr", route: file, template: null, templateType: null, routes: templateless.map((m) => m.route) });
      if (isRootRestFile(file) && !isRecorded(recorded, file)) findings.push(restConflictFinding(file));
      continue;
    }

    // Static, bound, no template members and not storefront.
    findings.push(staticFamilyNoTemplateFinding(file, paramSlug));
    families.push({ dir: param, slug: paramSlug, kind: "kept_ssr", route: file, template: null, templateType: null, routes: templateless.map((m) => m.route) });
  }

  // Unbound dynamic files on disk (never named in .page-map.json sources).
  const pagesFiles = existsSync(pagesDir) ? listFilesRecursive(pagesDir) : [];
  for (const abs of pagesFiles) {
    const rel = toRepoRelativePosix(projectDir, abs);
    if (!isDynamicRouteFile(rel)) continue;
    if (byFile.has(rel) || isRecorded(recorded, rel)) continue;
    const param = routeParam(rel);
    const paramSlug = schemaSlugOf(param) ?? param;
    if (existingRouteIsSsr(abs)) {
      families.push({ dir: param, slug: paramSlug, kind: "kept_ssr", route: rel, template: null, templateType: null, routes: [] });
      if (isRootRestFile(rel)) findings.push(restConflictFinding(rel));
    } else {
      findings.push(staticFamilyNoTemplateFinding(rel, paramSlug));
      families.push({ dir: param, slug: paramSlug, kind: "kept_ssr", route: rel, template: null, templateType: null, routes: [] });
    }
  }

  // Buckets include converted members and custom entries whose dedicated
  // page files may shadow the handler.
  const bucketFiles = new Set<string>([...convertedFiles, ...boundCustomFiles]);
  const bucketMembers = typedMembers.filter((member) => {
    if (member.familyType === null || member.familyType === OFFER_MEMBER) return false;
    return member.file === "" || bucketFiles.has(member.file) || ALWAYS_WRITTEN_SET.has(member.file);
  });
  const byFamilyParent = new Map<string, { familyType: string; parent: string; routes: BoundRoute[] }>();
  for (const member of bucketMembers) {
    const familyType = member.familyType as string;
    const key = familyType + " " + member.parent;
    const group = byFamilyParent.get(key) ?? { familyType, parent: member.parent, routes: [] };
    group.routes.push({ route: member.route, file: member.file, slug: member.slug, parent: member.parent, templateType: member.familyType, dataFile: member.dataFile });
    byFamilyParent.set(key, group);
  }
  const familyParents = new Map<string, Set<string>>();
  for (const group of byFamilyParent.values()) {
    const set = familyParents.get(group.familyType) ?? new Set<string>();
    set.add(group.parent);
    familyParents.set(group.familyType, set);
  }
  const buckets: RouteBucket[] = [];
  interface BucketNaming {
    name: string;
    shortened: boolean;
    finding: FitFinding | null;
  }
  // A bucket name EmDash cannot hold is a convert-fit finding, never the
  // family collection the former `?? schemaSlug` fallback silently reused.
  function nameBucket(familyType: string, parent: string, parents: ReadonlySet<string>, findingPath: string): BucketNaming {
    let familySlug: string;
    try {
      familySlug = toSchemaSlug(familyType);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const bestEffort = familyType.replaceAll("-", "_");
      const name = parent === "" || parents.size === 1
        ? bestEffort
        : bestEffort + "_" + parent.split("/").join("_").replaceAll("-", "_");
      return {
        name,
        shortened: false,
        finding: {
          code: "COLLECTION_SLUG_INVALID",
          path: findingPath,
          detail: "the collection slug for bucket " + JSON.stringify(parent) + " of family " + JSON.stringify(familyType) + " is invalid: " + message,
          fix: "rename the templateType " + JSON.stringify(familyType) + " so it converts to a valid EmDash schema slug",
        },
      };
    }
    if (parent === "" || parents.size === 1) {
      // The single bucket keeps the family slug as its name, but validity and
      // length are still enforced: an invalid parent is probed through the
      // joined form (the unshortened name never carries it) and a final name
      // over EmDash's limit is a refusal, never a late applySeed failure.
      if (parent !== "") {
        try {
          toSchemaSlug(familySlug + "_" + parent.split("/").join("_").replaceAll("-", "_"));
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          return {
            name: familySlug,
            shortened: false,
            finding: {
              code: "COLLECTION_SLUG_INVALID",
              path: findingPath,
              detail: "the parent " + JSON.stringify(parent) + " of bucket " + JSON.stringify(parent) + " of family " + JSON.stringify(familyType) + " is invalid: " + message,
              fix: "rename the parent path segments of " + JSON.stringify(parent) + " so they convert to valid EmDash schema slug characters",
            },
          };
        }
      }
      if (familySlug.length > SCHEMA_SLUG_MAX_LENGTH) {
        return {
          name: familySlug,
          shortened: false,
          finding: {
            code: "COLLECTION_SLUG_TOO_LONG",
            path: findingPath,
            detail: "the collection slug " + JSON.stringify(familySlug) + " for bucket " + JSON.stringify(parent) + " of family " + JSON.stringify(familyType) + " is " + familySlug.length + " characters, over EmDash's " + SCHEMA_SLUG_MAX_LENGTH + "-character limit",
            fix: "rename the templateType " + JSON.stringify(familyType) + " so the collection slug fits " + SCHEMA_SLUG_MAX_LENGTH + " characters",
          },
        };
      }
      return { name: familySlug, shortened: false, finding: null };
    }
    const candidate = familySlug + "_" + parent.split("/").join("_").replaceAll("-", "_");
    try {
      toSchemaSlug(candidate);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        name: candidate,
        shortened: false,
        finding: {
          code: "COLLECTION_SLUG_INVALID",
          path: findingPath,
          detail: "the collection slug " + JSON.stringify(candidate) + " for bucket " + JSON.stringify(parent) + " of family " + JSON.stringify(familyType) + " is invalid: " + message,
          fix: "rename the parent path segments of " + JSON.stringify(parent) + " so the joined collection slug is a valid EmDash schema slug",
        },
      };
    }
    if (candidate.length <= SCHEMA_SLUG_MAX_LENGTH) return { name: candidate, shortened: false, finding: null };
    const lastSegment = parent.split("/").pop() as string;
    const shortened = familySlug + "_" + lastSegment.replaceAll("-", "_");
    if (shortened.length <= SCHEMA_SLUG_MAX_LENGTH) return { name: shortened, shortened: true, finding: null };
    return {
      name: shortened,
      shortened: true,
      finding: {
        code: "COLLECTION_SLUG_TOO_LONG",
        path: findingPath,
        detail: "the collection slug " + JSON.stringify(shortened) + " for bucket " + JSON.stringify(parent) + " of family " + JSON.stringify(familyType) + " is " + shortened.length + " characters, over EmDash's " + SCHEMA_SLUG_MAX_LENGTH + "-character limit even shortened to family plus last parent segment",
        fix: "shorten the parent path segments of " + JSON.stringify(parent) + " or the templateType " + JSON.stringify(familyType) + " so the collection slug fits " + SCHEMA_SLUG_MAX_LENGTH + " characters",
      },
    };
  }
  const namings: BucketNaming[] = [];
  for (const group of [...byFamilyParent.values()].sort((a, b) => (a.familyType + " " + a.parent).localeCompare(b.familyType + " " + b.parent))) {
    const parents = familyParents.get(group.familyType) as Set<string>;
    const boundFile = group.routes.find((route) => route.file !== "")?.file;
    const naming = nameBucket(group.familyType, group.parent, parents, boundFile ?? group.parent);
    namings.push(naming);
    if (naming.finding !== null) findings.push(naming.finding);
    buckets.push({
      collection: naming.name,
      pattern: group.parent === "" ? "/{slug}" : "/" + group.parent + "/{slug}",
      parent: group.parent,
      templateType: group.familyType === PAGES_MEMBER ? PAGES_MEMBER : group.familyType,
      offer: false,
      routes: group.routes,
    });
  }
  // A shortened bucket name duplicating any other bucket's final name is a
  // refusal: seeding two parents into one collection silently merges them.
  const finalNameCounts = new Map<string, number>();
  for (const naming of namings) finalNameCounts.set(naming.name, (finalNameCounts.get(naming.name) ?? 0) + 1);
  for (let index = 0; index < buckets.length; index++) {
    const naming = namings[index] as BucketNaming;
    const bucket = buckets[index] as RouteBucket;
    if (!naming.shortened) continue;
    if (naming.finding !== null) continue;
    if ((finalNameCounts.get(naming.name) ?? 0) < 2) continue;
    const boundFile = bucket.routes.find((route) => route.file !== "")?.file;
    findings.push({
      code: "COLLECTION_SLUG_TOO_LONG",
      path: boundFile ?? bucket.parent,
      detail: "the shortened collection slug " + JSON.stringify(naming.name) + " for bucket " + JSON.stringify(bucket.parent) + " of family " + JSON.stringify(bucket.templateType) + " duplicates another bucket's collection slug; the over-" + SCHEMA_SLUG_MAX_LENGTH + "-character joined names cannot both seed",
      fix: "shorten or rename the parent path segments of " + JSON.stringify(bucket.parent) + " so the joined collection slug fits " + SCHEMA_SLUG_MAX_LENGTH + " characters without the fallback",
    });
  }

  // A template composition whose family has no member in .page-map.json.
  const boundTypes = new Set<string>(typedMembers.map((m) => m.familyType).filter((t): t is string => t !== null && t !== OFFER_MEMBER && t !== PAGES_MEMBER));
  for (const [templateType, template] of templates) {
    if (STATIC_FAMILIES.has(templateType)) continue;
    if (boundTypes.has(templateType) || boundTypes.has(templateType.toLowerCase())) continue;
    findings.push({
      code: "TEMPLATE_NO_ROUTE",
      path: template,
      detail: template + " declares templateType " + JSON.stringify(templateType) + " but its family has no member in .page-map.json",
      fix: "bind a .page-map.json route to a dynamic route file for " + JSON.stringify(templateType) + " or remove " + template,
    });
  }

  const converterWrites = new Set<string>(ALWAYS_WRITTEN_PATHS);
  converterWrites.add("src/pages/[...route].astro");
  for (const file of convertedFiles) converterWrites.add(file);
  if (pages.aboutDropped) converterWrites.add("src/pages/about.astro");
  if (offerSlug !== null) {
    for (const file of offerRouteWrites({ slug: offerSlug, shape: "flat", staticOrigin: null }).writes.keys()) {
      converterWrites.add(file.split(path.sep).join("/"));
    }
  }

  const kept = readKeptRoutes(projectDir, pagesDir, converterWrites, boundStorefrontFiles);
  const adaptedRoutes = [...boundStorefrontFiles].sort().concat(kept.adaptedRoutes);

  return {
    families,
    buckets,
    ruleBuilt: true,
    pagesRouteWritten: false,
    aboutDropped: pages.aboutDropped,
    converterWrites,
    skipDataImports: dataImportSkips(projectDir, pagesDir, converterWrites, adaptedRoutes, boundStorefrontFiles),
    adaptedRoutes,
    findings: [
      ...findings,
      ...ssrOverwriteFindings(projectDir, converterWrites),
      ...offerUrlFindings(projectDir, offerSlug),
      ...kept.findings,
    ],
  };
}

function isRecorded(recorded: ReadonlyMap<string, string> | null, rel: string): boolean {
  return recorded !== null && recorded.has(rel);
}

function restConflictFinding(file: string): FitFinding {
  return {
    code: "SSR_REST_ROUTE_CONFLICT",
    path: file,
    detail: file + " is a server-rendered root rest route the conversion cannot replace; the EmDash handler src/pages/[...route].astro needs that routing surface",
    fix: "make " + file + " static (prerender = true) so the conversion serves or keeps it, or remove it",
  };
}

/** page-map rows; an unreadable map binds no route (the fit check reports it). */
function readRulePageMap(projectDir: string): Array<{ route: string; unit_id: string | null; data_file: string | null; sources: string[] }> {
  if (!existsSync(path.join(projectDir, ".page-map.json"))) return [];
  try {
    return readPageMap(projectDir);
  } catch {
    return [];
  }
}

/** Custom composition page routes and unit ids: page url and file stem both match. */
function readCustomPages(compositionMapsDir: string): Set<string> {
  const pages = new Set<string>();
  try {
    for (const { file, comp } of loadCustomCompositions(compositionMapsDir)) {
      if (typeof comp.page === "string") pages.add(comp.page);
      pages.add(file.replace(/\.json$/, ""));
    }
  } catch {
    // An unreadable custom composition is COMPOSITION_INVALID upstream.
    return pages;
  }
  return pages;
}

/** unit_id -> sorted templateTypes whose pages[] claim it; empty on unreadable input. */
function readMembership(compositionMapsDir: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  try {
    const { templates } = loadCompositions(compositionMapsDir);
    for (const template of templates) {
      for (const page of template.pages) {
        const list = map.get(page) ?? [];
        if (!list.includes(template.templateType)) list.push(template.templateType);
        map.set(page, list);
      }
    }
  } catch {
    return map;
  }
  for (const list of map.values()) list.sort();
  return map;
}
