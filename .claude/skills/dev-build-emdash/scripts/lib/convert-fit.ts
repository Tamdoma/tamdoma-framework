/**
 * convert-fit.ts -- read-only EmDash conversion fit check for a static
 * project. Collects every condition that makes the conversion unfit into
 * {code, path, detail, fix} findings; write-profile and launch-preflight turn
 * them into one refusal, so the conversion never writes a partial project.
 *
 * Read-only and synchronous: every project input it cannot read becomes a
 * finding for its check, never a throw. Kit assets (block map, astro config
 * template, replacement patterns) are framework invariants and are read
 * unguarded.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { load as loadYaml } from "js-yaml";
import { parse } from "node-html-parser";
import ts from "typescript";
import { formsYamlPathForConfig } from "../../../dev-cf-workers-deploy/scripts/deploy-core";
import { normalizeRoute, readPageMap } from "../../../_shared/libraries/page-map";
import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import { loadMergedBlockMap, type BlockMapRow } from "./block-mapping";
import {
  CHROME_FILES,
  CODE_EXTENSIONS,
  GENERATED_MIDDLEWARE_MARKER,
  convertWrittenHashesPath,
  extractSiteTitle,
  importSpecifiers,
  isUnderDir,
  listFilesRecursive,
  parseCustomComposition,
  parseTemplateComposition,
  readBuildOrigin,
  readConvertWrittenHashes,
  rewriteChrome,
  staticDistDir,
} from "./convert-shared";
import { CodedError, dataSourceProjection, isSupportedDataSourcePair, type CompositionSection, sectionRole } from "./offer-content";
import { OVERLAY_NAMES, overlayDataImportSpecifier, scanLayoutOverlays } from "./overlay-bindings";
import { scanRouteFamilies, type RouteFamilyScan } from "./route-families";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const SKILLS_DIR = path.resolve(HERE, "..", "..", "..");
const KIT_DIR = path.join(SKILLS_DIR, "dev-build-astro", "kit");
const KIT_EMDASH = path.join(KIT_DIR, "emdash");
const KIT_ASTRO_CONFIG_TEMPLATE = path.join(KIT_DIR, "pattern-astro-config-template.mjs");

/** Project file -> the kit pattern whose write replaces it. */
const REPLACEMENT_PATTERNS: Array<{ file: string; pattern: string }> = [
  { file: "src/worker.ts", pattern: "pattern-emdash-worker.ts" },
  { file: "src/layouts/BaseLayout.astro", pattern: "pattern-emdash-layout.astro" },
  { file: "src/pages/index.astro", pattern: "pattern-emdash-home-route.astro" },
  { file: "src/pages/404.astro", pattern: "pattern-emdash-404.astro" },
  { file: "src/pages/sitemap.xml.ts", pattern: "pattern-emdash-sitemap-route.ts" },
  { file: "src/pages/sitemap-[collection].xml.ts", pattern: "pattern-emdash-sitemap-collection-route.ts" },
];

const REPLACEMENT_ALLOWED_BASENAMES = new Set([
  "BaseLayout.astro",
  "Header.astro",
  "MobileNav.astro",
  "Footer.astro",
  "motion-observer.js",
]);

const MODULE_EXTENSIONS = [".ts", ".tsx", ".js", ".mjs", ".cjs", ".astro", ".svelte", ".json"];

export interface FitFinding {
  code: string;
  path: string;
  detail: string;
  fix: string;
}

export interface ConvertFitInput {
  projectDir: string;
  deployConfigPath: string;
  compositionMapsDir: string;
  offerSlug: string | null;
}

/**
 * Findings in check order; findings inside one check are sorted by path.
 * Rerun detection: src/middleware.ts carrying the generated marker means the
 * project already went through the conversion, so first-run checks (site
 * title, astro config surface, replaced-file imports) are replaced by the
 * written-hashes drift check.
 */
export function collectConvertFitFindings(input: ConvertFitInput): FitFinding[] {
  const projectDir = input.projectDir;

  const middlewarePath = path.join(projectDir, "src", "middleware.ts");
  const middlewareSource = existsSync(middlewarePath) ? readFileSync(middlewarePath, "utf8") : null;
  const rerun = middlewareSource !== null && middlewareSource.includes(GENERATED_MIDDLEWARE_MARKER);
  const middlewareFindings: FitFinding[] = [];
  if (middlewareSource !== null && !middlewareSource.includes(GENERATED_MIDDLEWARE_MARKER)) {
    middlewareFindings.push({
      code: "MIDDLEWARE_EXISTS",
      path: projectRelative(projectDir, middlewarePath),
      detail: "src/middleware.ts exists and carries no generated-middleware marker",
      fix: "remove the hand-written src/middleware.ts; the conversion writes its own",
    });
  }

  const sharedDir = path.join(projectDir, "src", "data", "shared");
  const siteChromePath = path.join(sharedDir, "site-chrome.json");
  const navigationPath = path.join(sharedDir, "navigation.json");
  const siteChromeRead = readJsonFile(siteChromePath);
  const navigationRead = readJsonFile(navigationPath);
  const compositions = compositionFindings(projectDir, input.compositionMapsDir, input.offerSlug);
  const scan = scanRouteFamilies(projectDir, input.compositionMapsDir, input.offerSlug);

  return [
    ...sorted(middlewareFindings),
    ...(rerun ? [] : sorted(siteTitleFindings(projectDir))),
    ...sorted([
      ...sharedDataFindings(projectDir, siteChromePath, "site-chrome.json", siteChromeRead),
      ...sharedDataFindings(projectDir, navigationPath, "navigation.json", navigationRead),
    ]),
    ...sorted(brandFileFindings(projectDir, siteChromePath, siteChromeRead)),
    ...sorted(staticBuildFindings(projectDir)),
    ...sorted(titleFormFindings(projectDir)),
    ...sorted(compositions.findings),
    ...sorted(importFindings(projectDir, input.offerSlug, scan.skipDataImports)),
    ...sorted(scan.findings),
    ...sorted(chromeDataFindings(projectDir)),
    ...sorted(formsFindings(projectDir, input.deployConfigPath)),
    ...sorted(uploadFindings(projectDir, input.deployConfigPath)),
    ...(rerun ? [] : sorted(astroConfigFindings(projectDir))),
    ...(rerun ? [] : sorted(replacedFileFindings(projectDir, compositions.entryComponents, scan))),
    ...sorted(overlayBindingFindings(projectDir)),
    ...(rerun ? sorted(generatedFileFindings(projectDir)) : []),
  ];
}

type Attempt<T> = { ok: true; value: T } | { ok: false; code: string | null; detail: string };

function attempt<T>(run: () => T): Attempt<T> {
  try {
    return { ok: true, value: run() };
  } catch (error) {
    return { ok: false, code: error instanceof CodedError ? error.code : null, detail: errorDetail(error) };
  }
}

/** CodedError formats its message as "<code>: <detail>"; findings carry the code separately. */
function errorDetail(error: unknown): string {
  if (error instanceof CodedError) return error.message.slice(error.code.length + 2);
  return error instanceof Error ? error.message : String(error);
}

function readJsonFile(file: string): Attempt<unknown> {
  if (!existsSync(file)) return { ok: false, code: "ENOENT", detail: "missing" };
  return attempt(() => JSON.parse(readFileSync(file, "utf8")) as unknown);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value) ? (value as Record<string, unknown>) : null;
}

function projectRelative(projectDir: string, file: string): string {
  const rel = path.relative(projectDir, file);
  if (rel === "" || rel.startsWith("..") || path.isAbsolute(rel)) return file;
  return rel.split(path.sep).join("/");
}

function sorted(findings: FitFinding[]): FitFinding[] {
  return [...findings].sort((left, right) => {
    if (left.path !== right.path) return left.path < right.path ? -1 : 1;
    if (left.detail !== right.detail) return left.detail < right.detail ? -1 : 1;
    return 0;
  });
}

function siteTitleFindings(projectDir: string): FitFinding[] {
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  const title = attempt(() => extractSiteTitle(readFileSync(layoutPath, "utf8")));
  if (title.ok) return [];
  return [{
    code: "SITETITLE_MISSING",
    path: projectRelative(projectDir, layoutPath),
    detail: "src/layouts/BaseLayout.astro has no siteTitle literal (" + title.detail + ")",
    fix: "add a literal siteTitle const to the layout frontmatter",
  }];
}

function sharedDataFindings(projectDir: string, file: string, name: string, read: Attempt<unknown>): FitFinding[] {
  if (read.ok) return [];
  return [{
    code: "SHARED_DATA_MISSING",
    path: projectRelative(projectDir, file),
    detail: "src/data/shared/" + name + " is " + read.detail,
    fix: "keep src/data/shared/" + name + " in the project as valid JSON",
  }];
}

function brandFileFindings(projectDir: string, siteChromePath: string, read: Attempt<unknown>): FitFinding[] {
  if (!read.ok) return [];
  const chrome = asRecord(read.value);
  const logo = chrome === null ? null : asRecord(chrome["logo"]);
  const logoSrc = logo === null || typeof logo["src"] !== "string" ? "" : (logo["src"] as string);
  const at = projectRelative(projectDir, siteChromePath);
  const findings: FitFinding[] = [];
  if (!logoSrc.startsWith("/images/brand/")) {
    findings.push({
      code: "BRAND_FILE_MISSING",
      path: at,
      detail: "site-chrome.json logo.src " + JSON.stringify(logoSrc) + " is not under /images/brand/",
      fix: "point logo.src at a file under public/images/brand/",
    });
  } else if (!existsSync(path.join(projectDir, "public", logoSrc.slice(1)))) {
    findings.push({
      code: "BRAND_FILE_MISSING",
      path: at,
      detail: "public" + logoSrc + " is missing",
      fix: "restore the logo file or point logo.src at an existing one",
    });
  }
  const favicon = ["/images/brand/favicon.svg", "/images/brand/favicon.png"]
    .find((candidate) => existsSync(path.join(projectDir, "public", candidate.slice(1))));
  if (favicon === undefined) {
    findings.push({
      code: "BRAND_FILE_MISSING",
      path: at,
      detail: "public/images/brand/favicon.svg and public/images/brand/favicon.png are both missing",
      fix: "restore the favicon under public/images/brand/",
    });
  }
  return findings;
}

function staticBuildFindings(projectDir: string): FitFinding[] {
  const findings: FitFinding[] = [];
  const distDir = staticDistDir(projectDir);
  if (distDir === null) {
    findings.push({
      code: "STATIC_BUILD_EVIDENCE",
      path: "dist",
      detail: "neither dist/ nor dist-static/ holds the approved static build",
      fix: "run the static build before converting",
    });
  } else {
    const originPath = path.join(distDir, ".build-origin.json");
    const origin = attempt(() => readBuildOrigin(distDir));
    if (!origin.ok) {
      findings.push({
        code: "STATIC_BUILD_EVIDENCE",
        path: projectRelative(projectDir, originPath),
        detail: ".build-origin.json is not readable JSON (" + origin.detail + ")",
        fix: "rebuild the static site so build-origin.cjs rewrites .build-origin.json",
      });
    } else if (origin.value === null) {
      findings.push({
        code: "STATIC_BUILD_EVIDENCE",
        path: projectRelative(projectDir, originPath),
        detail: ".build-origin.json records no site literal",
        fix: "rebuild the static site so build-origin.cjs rewrites .build-origin.json",
      });
    }
  }
  for (const name of ["csp-policy.json", ".page-map.json"]) {
    if (existsSync(path.join(projectDir, name))) continue;
    findings.push({
      code: "STATIC_BUILD_EVIDENCE",
      path: name,
      detail: name + " is missing from the project root",
      fix: "restore " + name + " from the approved static build",
    });
  }
  return findings;
}

export type TitleForm = "suffixed" | "bare";

export interface TitleFormPage {
  route: string;
  form: TitleForm;
}

export interface TitleFormDetection {
  /** Participating pages (a data meta title whose rendered form matches one of the two computed forms), sorted by route. */
  pages: TitleFormPage[];
  /** The uniform form, or null when the forms mix or no page participates. */
  uniform: TitleForm | null;
}

/** The site title source build-seed reads: the converted config's siteName literal, then the layout's siteTitle const, else null. */
function readDetectionSiteTitle(projectDir: string): string | null {
  const configPath = path.join(projectDir, "astro.config.mjs");
  if (existsSync(configPath)) {
    const match = /siteName:\s*'((?:[^'\\]|\\.)*)'/.exec(readFileSync(configPath, "utf8"));
    if (match !== null && match[1] !== undefined) return match[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  }
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  if (!existsSync(layoutPath)) return null;
  const title = attempt(() => extractSiteTitle(readFileSync(layoutPath, "utf8")));
  return title.ok ? title.value : null;
}

/**
 * The static build's title form. Every dist html page with a .page-map.json
 * data file carrying meta.title compares its rendered <title> against
 * meta.title + " | " + the site title (suffixed) and against meta.title
 * alone (bare); suffix presence inside the data title never decides — only
 * the rendered comparison does. Pages without a data meta title (the 404,
 * code-rendered pages) and pages matching neither form (a dedicated page
 * file rendering its own literal title) carry no meta-derived evidence and
 * are excluded. An unreadable .page-map.json participates in nothing; its
 * validity findings belong to the static-build evidence check.
 */
export function detectStaticTitleForm(projectDir: string, distDir: string | null): TitleFormDetection {
  const empty: TitleFormDetection = { pages: [], uniform: null };
  if (distDir === null) return empty;
  const siteTitle = readDetectionSiteTitle(projectDir);
  if (siteTitle === null) return empty;
  const dataFileByRoute = new Map<string, string>();
  try {
    for (const entry of readPageMap(projectDir)) {
      if (entry.data_file === null) continue;
      const route = normalizeRoute(entry.route);
      if (!dataFileByRoute.has(route)) dataFileByRoute.set(route, entry.data_file);
    }
  } catch {
    return empty;
  }
  const pages: TitleFormPage[] = [];
  for (const file of listFilesRecursive(distDir)) {
    if (!file.endsWith(".html")) continue;
    const rel = path.relative(distDir, file).split(path.sep).join("/");
    const route = normalizeRoute(("/" + rel.slice(0, -".html".length)).replace(/\/index$/, "") || "/");
    const dataFile = dataFileByRoute.get(route);
    if (dataFile === undefined) continue;
    let metaTitle: unknown;
    try {
      metaTitle = (JSON.parse(readFileSync(path.join(projectDir, dataFile), "utf8")) as { meta?: { title?: unknown } }).meta?.title;
    } catch {
      continue;
    }
    if (typeof metaTitle !== "string" || metaTitle.length === 0) continue;
    const rendered = parse(readFileSync(file, "utf8")).querySelector("title")?.text;
    if (rendered === undefined) continue;
    const form: TitleForm | null = rendered === metaTitle + " | " + siteTitle
      ? "suffixed"
      : rendered === metaTitle ? "bare" : null;
    if (form === null) continue;
    pages.push({ route, form });
  }
  pages.sort((left, right) => (left.route < right.route ? -1 : left.route > right.route ? 1 : 0));
  const forms = new Set<TitleForm>(pages.map((page) => page.form));
  const first = pages[0];
  return { pages, uniform: forms.size === 1 && first !== undefined ? first.form : null };
}

/** Mixed title forms stop the conversion: the converted site can render only one form. */
function titleFormFindings(projectDir: string): FitFinding[] {
  const distDir = staticDistDir(projectDir);
  const detection = detectStaticTitleForm(projectDir, distDir);
  if (detection.uniform !== null || detection.pages.length === 0 || distDir === null) return [];
  const counts = { suffixed: 0, bare: 0 };
  for (const page of detection.pages) counts[page.form]++;
  const majority: TitleForm = counts.bare > counts.suffixed ? "bare" : "suffixed";
  const group = (form: TitleForm): string =>
    form + ": " + detection.pages.filter((page) => page.form === form).map((page) => page.route).join(", ");
  return [{
    code: "TITLE_FORM_MIXED",
    path: projectRelative(projectDir, distDir),
    detail: "the static build mixes title forms (majority " + JSON.stringify(majority) + "): " + group("suffixed") + "; " + group("bare"),
    fix: "give every page's rendered title one form — meta.title alone or meta.title plus the site suffix — and rebuild the static site",
  }];
}

function compositionInvalidFinding(compositionPath: string, detail: string): FitFinding {
  return {
    code: "COMPOSITION_INVALID",
    path: compositionPath,
    detail,
    fix: "fix the composition file or regenerate it from the approved sections",
  };
}

/**
 * Merged kit + project block rows. A refused project rows file is a finding,
 * not a throw; the kit rows still drive the remaining checks so a broken file
 * does not mask unrelated unmapped roles.
 */
function readBlockMapRows(mapsDir: string): { rows: Map<string, BlockMapRow>; findings: FitFinding[] } {
  const projectFile = path.join(mapsDir, "block-map.project.json");
  const loaded = attempt(() => loadMergedBlockMap(mapsDir));
  if (!loaded.ok) {
    const rows = new Map<string, BlockMapRow>();
    const kit = JSON.parse(readFileSync(path.join(KIT_EMDASH, "block-map.json"), "utf8")) as BlockMapRow[];
    for (const row of kit) rows.set(row.role, row);
    return {
      rows,
      findings: [{
        code: loaded.code ?? "BLOCK_MAP_INVALID",
        path: projectFile,
        detail: loaded.detail.replace(/^BLOCK_MAP_INVALID: /, ""),
        fix: "fix " + projectFile.split("/").pop() + "; project rows add block types only and may not collide with kit rows",
      }],
    };
  }
  const rows = new Map<string, BlockMapRow>();
  for (const row of loaded.value) rows.set(row.role, row);
  return { rows, findings: [] };
}

/**
 * Mirrors build-seed recordSections: hero sections and sections whose role row
 * carries a block type need their component file; a role with no block-map row
 * is unmapped and gets no component check. Sections are also grouped by the
 * registry key build-seed writes for them (the block slug, the offer-prefixed
 * slug inside the grouped offer composition, or "hero" for every hero): a
 * group drawing more than one component loses all but the first at seed time,
 * so it is a ROLE_COMPONENT_FORK finding before any write.
 */
function compositionFindings(projectDir: string, mapsDir: string, offerSlug: string | null): { findings: FitFinding[]; entryComponents: Map<string, Set<string>> } {
  const { rows, findings: mapFindings } = readBlockMapRows(mapsDir);
  const componentsDir = path.join(projectDir, "src", "components");
  const findings: FitFinding[] = [...mapFindings];
  const missingComponents = new Map<string, string>();
  const entryComponents: Map<string, Set<string>> = new Map<string, Set<string>>();
  const offerPage = offerSlug === null ? null : "/" + offerSlug;
  const offerPrefix = offerSlug === null ? null : toSchemaSlug(offerSlug);
  const byRegistryKey = new Map<string, { roles: Set<string>; components: Map<string, string> }>();

  const visit = (label: string, compositionPath: string, sections: CompositionSection[], page: string | null, collection: string): void => {
    const isOffer = page !== null && offerPage !== null && page === offerPage;
    sections.forEach((section, index) => {
      const role = attempt(() => sectionRole(section, label));
      if (!role.ok) {
        findings.push(compositionInvalidFinding(compositionPath, label + " section " + String(index + 1) + " has no shape role"));
        return;
      }
      const dataSourceFinding = (projection: string): FitFinding => ({
        code: "DATASOURCE_SECTION_REFUSED",
        path: compositionPath,
        detail: label + " section " + String(index + 1) + " role " + JSON.stringify(role.value) + " dataSource projection " + JSON.stringify(projection) + " is refused: a dataSource section never reads page section data",
        fix: "replace the dataSource section with projection " + projection + " with page section data, or drop the section; conversion refuses dataSource sections",
      });
      let registryKey: string | null = null;
      if (role.value !== "hero") {
        const row = rows.get(role.value);
        if (row === undefined) {
          findings.push({
            code: "ROLE_UNMAPPED",
            path: compositionPath,
            detail: label + " section " + String(index + 1) + " role " + JSON.stringify(role.value) + " has no block-map row",
            fix: "add a block-map row for " + JSON.stringify(role.value) + " in dev-build-astro/kit/emdash/block-map.json or in inputs' block-map.project.json, or rename the section shape",
          });
          return;
        }
        const projection = dataSourceProjection(section);
        if (projection !== null && !isSupportedDataSourcePair(role.value, projection)) {
          findings.push(dataSourceFinding(projection));
          return;
        }
        if (row.blockType !== null) {
          const base = toSchemaSlug(row.blockType);
          registryKey = isOffer && offerPrefix !== null ? offerPrefix + "_" + base : base;
        }
      } else {
        const projection = dataSourceProjection(section);
        if (projection !== null && !isSupportedDataSourcePair(role.value, projection)) {
          findings.push(dataSourceFinding(projection));
          return;
        }
        registryKey = "hero";
      }
      const component = section.component;
      if (registryKey !== null && typeof component === "string" && component.length > 0) {
        let group = byRegistryKey.get(registryKey);
        if (group === undefined) {
          group = { roles: new Set<string>(), components: new Map<string, string>() };
          byRegistryKey.set(registryKey, group);
        }
        group.roles.add(role.value);
        if (!group.components.has(component)) group.components.set(component, compositionPath);
      }
      if (role.value !== "hero") {
        const row = rows.get(role.value);
        if (row !== undefined && row.blockType === null) return;
      }
      if (typeof component !== "string" || component.length === 0) return;
      const components: Set<string> = entryComponents.get(collection) ?? new Set<string>();
      components.add(component + ".astro");
      entryComponents.set(collection, components);
      if (existsSync(path.join(componentsDir, component + ".astro"))) return;
      if (!missingComponents.has(component)) missingComponents.set(component, compositionPath);
    });
  };

  for (const kind of ["custom", "templates"]) {
    const dir = path.join(mapsDir, kind);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir).filter((f) => f.endsWith(".json")).sort()) {
      const file = path.join(dir, name);
      const label = kind + "/" + name;
      const compositionPath = projectRelative(projectDir, file);
      const source = attempt(() => readFileSync(file, "utf8"));
      if (!source.ok) {
        findings.push(compositionInvalidFinding(compositionPath, label + " is unreadable: " + source.detail));
        continue;
      }
      if (kind === "custom") {
        const comp = attempt(() => parseCustomComposition(label, source.value));
        if (!comp.ok) {
          findings.push(compositionInvalidFinding(compositionPath, label + " " + comp.detail));
          continue;
        }
        visit(label, compositionPath, comp.value.sections, comp.value.page, comp.value.page === "/" ? "/" : "pages");
      } else {
        const template = attempt(() => parseTemplateComposition(label, source.value));
        if (!template.ok) {
          findings.push(compositionInvalidFinding(compositionPath, label + " " + template.detail));
          continue;
        }
        if (template.value.templateType === "products" || template.value.templateType === "categories") continue;
        visit(label, compositionPath, template.value.sections, null, template.value.templateType);
      }
    }
  }

  for (const component of [...missingComponents.keys()].sort()) {
    findings.push({
      code: "BLOCK_RENDERER_MISSING",
      path: missingComponents.get(component) as string,
      detail: "component " + component + " has no src/components/" + component + ".astro",
      fix: "add src/components/" + component + ".astro; the conversion never generates block components",
    });
  }

  for (const [key, group] of [...byRegistryKey.entries()].sort(([a], [b]) => (a < b ? -1 : 1))) {
    if (group.components.size < 2) continue;
    const components = [...group.components.keys()].sort();
    const roles = [...group.roles].sort();
    findings.push({
      code: "ROLE_COMPONENT_FORK",
      path: group.components.get(components[0] as string) as string,
      detail: "registry key " + JSON.stringify(key) + " for role " + roles.map((role) => JSON.stringify(role)).join(", ") + " draws " + components.length + " components: " + components.join(", ") + "; conversion keeps the first and drops the rest",
      fix: "pick one component, or split the later designs into their own project block-map rows and composition roles",
    });
  }
  return { findings, entryComponents };
}

interface TsconfigAlias {
  key: string;
  base: string;
  target: string;
}

function readTsconfigAliases(projectDir: string): TsconfigAlias[] {
  const file = path.join(projectDir, "tsconfig.json");
  if (!existsSync(file)) return [];
  const parsed = ts.parseConfigFileTextToJson(file, readFileSync(file, "utf8"));
  if (parsed.error !== undefined) {
    throw new CodedError("ALIAS_UNRESOLVED", ts.flattenDiagnosticMessageText(parsed.error.messageText, "\n"));
  }
  const doc = asRecord(parsed.config);
  if (doc === null) return [];
  const compilerOptions = asRecord(doc["compilerOptions"]);
  if (compilerOptions === null) return [];
  const baseUrl = compilerOptions["baseUrl"];
  const base = typeof baseUrl === "string" ? path.resolve(projectDir, baseUrl) : projectDir;
  const paths = asRecord(compilerOptions["paths"]);
  if (paths === null) return [];
  const aliases: TsconfigAlias[] = [];
  for (const [key, value] of Object.entries(paths)) {
    if (!Array.isArray(value)) continue;
    const first = value[0];
    if (typeof first !== "string") continue;
    aliases.push({ key, base, target: first });
  }
  return aliases;
}

function matchAlias(aliases: TsconfigAlias[], specifier: string): { key: string; path: string } | null {
  for (const alias of aliases) {
    const star = alias.key.indexOf("*");
    if (star < 0) {
      if (alias.key !== specifier) continue;
      return { key: alias.key, path: path.resolve(alias.base, alias.target) };
    }
    const prefix = alias.key.slice(0, star);
    if (!specifier.startsWith(prefix)) continue;
    return { key: alias.key, path: path.resolve(alias.base, alias.target.replace("*", specifier.slice(prefix.length))) };
  }
  return null;
}

function resolveModuleFile(target: string): string | null {
  if (existsSync(target)) return target;
  for (const extension of MODULE_EXTENSIONS) {
    if (existsSync(target + extension)) return target + extension;
  }
  for (const extension of MODULE_EXTENSIONS) {
    const index = path.join(target, "index" + extension);
    if (existsSync(index)) return index;
  }
  return null;
}

function importFindings(projectDir: string, offerSlug: string | null, skipDataImports: ReadonlySet<string>): FitFinding[] {
  const srcDir = path.join(projectDir, "src");
  const dataDir = path.join(projectDir, "src", "data");
  const aliasRead = attempt(() => readTsconfigAliases(projectDir));
  const aliases: TsconfigAlias[] = aliasRead.ok ? aliasRead.value : [];
  const findings: FitFinding[] = aliasRead.ok ? [] : [{
    code: "ALIAS_UNRESOLVED",
    path: "tsconfig.json",
    detail: "cannot read compilerOptions.paths: " + aliasRead.detail,
    fix: "fix tsconfig.json so the conversion can resolve its paths aliases",
  }];

  for (const file of listFilesRecursive(srcDir)) {
    if (!CODE_EXTENSIONS.has(path.extname(file))) continue;
    const rel = projectRelative(projectDir, file);
    if (skipDataImports.has(rel)) continue;
    const source = readFileSync(file, "utf8");
    const isChrome = path.dirname(rel) === "src/components"
      && CHROME_FILES.includes(path.basename(file));
    const retainedSource = isChrome ? rewriteChrome(source) ?? source : source;
    for (const spec of importSpecifiers(retainedSource)) {
      if (spec.startsWith(".")) {
        if (isUnderDir(path.resolve(path.dirname(file), spec), dataDir)) {
          findings.push({
            code: "DATA_IMPORT_REMAINS",
            path: rel,
            detail: rel + " imports " + spec + " from src/data",
            fix: "move the content into the EmDash seed and drop the source import; only product and category routes keep data imports",
          });
        }
        continue;
      }
      const hit = matchAlias(aliases, spec);
      if (hit === null) continue;
      const resolved = resolveModuleFile(hit.path);
      if (resolved === null) {
        findings.push({
          code: "ALIAS_UNRESOLVED",
          path: rel,
          detail: rel + " imports " + spec + " through tsconfig path " + JSON.stringify(hit.key) + ", which resolves to no file (" + projectRelative(projectDir, hit.path) + ")",
          fix: "point the tsconfig path at an existing file or drop the import",
        });
        continue;
      }
      if (!isUnderDir(resolved, dataDir)) continue;
      findings.push({
        code: "DATA_IMPORT_REMAINS",
        path: rel,
        detail: rel + " imports " + spec + " from src/data (" + projectRelative(projectDir, resolved) + ")",
        fix: "move the content into the EmDash seed and drop the source import; only product and category routes keep data imports",
      });
    }
  }
  return findings;
}

function chromeDataFindings(projectDir: string): FitFinding[] {
  const componentsDir = path.join(projectDir, "src", "components");
  const sharedDir = path.join(projectDir, "src", "data", "shared");
  const findings: FitFinding[] = [];
  for (const file of listFilesRecursive(componentsDir)) {
    if (!CODE_EXTENSIONS.has(path.extname(file))) continue;
    if (CHROME_FILES.includes(path.basename(file))) continue;
    const rel = projectRelative(projectDir, file);
    for (const spec of importSpecifiers(readFileSync(file, "utf8"))) {
      if (!spec.startsWith(".")) continue;
      if (!isUnderDir(path.resolve(path.dirname(file), spec), sharedDir)) continue;
      findings.push({
        code: "CHROME_DATA_OUTSIDE_REWRITE",
        path: rel,
        detail: rel + " imports shared chrome data " + spec + " outside the rewritten chrome files",
        fix: "move the read into Header/MobileNav/Footer or pass the value as a prop",
      });
    }
  }
  return findings;
}

function formsFindings(projectDir: string, deployConfigPath: string): FitFinding[] {
  const formsPath = formsYamlPathForConfig(deployConfigPath);
  if (!existsSync(formsPath)) return [];
  const at = projectRelative(projectDir, formsPath);
  const parsed = attempt(() => loadYaml(readFileSync(formsPath, "utf8")));
  if (!parsed.ok) {
    return [{
      code: "FORMS_YAML_INVALID",
      path: at,
      detail: at + " is not readable YAML: " + parsed.detail,
      fix: "fix or remove the forms declaration",
    }];
  }
  const doc = asRecord(parsed.value);
  const forms = doc === null ? undefined : doc["forms"];
  if (forms === undefined || forms === null) return [];
  if (!Array.isArray(forms)) {
    return [{
      code: "FORMS_YAML_INVALID",
      path: at,
      detail: at + " declares forms as " + typeof forms + ", not a list",
      fix: "make forms a list or remove the file",
    }];
  }
  return forms.map((entry, index) => ({
    code: "FORMS_DECLARED",
    path: at,
    detail: at + " declares form " + formLabel(entry, index),
    fix: "remove the forms from forms.yaml or keep the static runtime until #269",
  }));
}

function formLabel(entry: unknown, index: number): string {
  const record = asRecord(entry);
  const name = record === null ? undefined : record["name"];
  return typeof name === "string" && name.length > 0 ? JSON.stringify(name) : "at index " + String(index);
}

function uploadFindings(projectDir: string, deployConfigPath: string): FitFinding[] {
  const at = projectRelative(projectDir, deployConfigPath);
  if (!existsSync(deployConfigPath)) {
    return [{
      code: "DEPLOY_CONFIG_INVALID",
      path: at,
      detail: at + " is missing",
      fix: "point the fit check at the project's deploy config",
    }];
  }
  const parsed = attempt(() => loadYaml(readFileSync(deployConfigPath, "utf8")));
  if (!parsed.ok) {
    return [{
      code: "DEPLOY_CONFIG_INVALID",
      path: at,
      detail: at + " is not readable YAML: " + parsed.detail,
      fix: "fix the deploy config",
    }];
  }
  const doc = asRecord(parsed.value);
  const worker = doc === null ? null : asRecord(doc["worker"]);
  const uploads = worker === null ? undefined : worker["uploads"];
  if (uploads === undefined || uploads === null) return [];
  const uploadRecord = asRecord(uploads);
  const bucket = uploadRecord === null ? undefined : uploadRecord["bucket_name"];
  return [{
    code: "WORKER_UPLOADS",
    path: at,
    detail: at + " records worker.uploads" + (typeof bucket === "string" ? " (bucket_name " + bucket + ")" : ""),
    fix: "keep the static runtime until a supported path keeps old upload links working",
  }];
}

type AstroSurfaceItem =
  | { kind: "named"; name: string; source: string | null }
  | { kind: "unreadable"; expression: string };

interface AstroSurfaceNames {
  integrations: Set<string>;
  adapters: Set<string>;
  vitePlugins: Set<string>;
}

function astroConfigFindings(projectDir: string): FitFinding[] {
  const configPath = path.join(projectDir, "astro.config.mjs");
  if (!existsSync(configPath)) return [];
  const source = stripComments(readFileSync(configPath, "utf8"));
  const imports = importedNames(source);
  const allowed = readKitAstroSurface();
  const findings: FitFinding[] = [];
  const seen = new Set<string>();
  const integrationBody = inlineArrayAfter(source, "integrations");
  if (integrationBody === null) {
    findings.push({
      code: "ASTRO_CONFIG_UNREADABLE",
      path: "astro.config.mjs",
      detail: "astro.config.mjs integrations is not an inline array literal",
      fix: "write integrations as an inline array literal so the kit surface can be compared",
    });
  } else {
    for (const item of surfaceItems(integrationBody, imports)) pushExtra(findings, seen, allowed.integrations, "integration", item);
  }
  for (const item of adapterItems(source, imports)) pushExtra(findings, seen, allowed.adapters, "adapter", item);
  const pluginBody = inlineArrayAfter(source, "plugins");
  if (pluginBody !== null) {
    for (const item of surfaceItems(pluginBody, imports)) pushExtra(findings, seen, allowed.vitePlugins, "vite plugin", item);
  }
  return findings;
}

function pushExtra(findings: FitFinding[], seen: Set<string>, allowed: Set<string>, kind: string, item: AstroSurfaceItem): void {
  if (item.kind === "unreadable") {
    findings.push({
      code: "ASTRO_CONFIG_UNREADABLE",
      path: "astro.config.mjs",
      detail: "cannot identify " + kind + " entry " + item.expression,
      fix: "write the entry as an imported identifier, an imported factory call, or an object with a literal name",
    });
    return;
  }
  if (allowed.has(item.name)) return;
  const key = kind + ":" + item.name;
  if (seen.has(key)) return;
  seen.add(key);
  findings.push({
    code: "ASTRO_CONFIG_EXTRA",
    path: "astro.config.mjs",
    detail: kind + " " + item.name + (item.source === null ? "" : " from " + JSON.stringify(item.source)) + " is not part of the kit astro config surface",
    fix: "remove the " + kind + " or add it to dev-build-astro/kit/pattern-astro-config-template.mjs",
  });
}

function readKitAstroSurface(): AstroSurfaceNames {
  const source = stripComments(readFileSync(KIT_ASTRO_CONFIG_TEMPLATE, "utf8"));
  const imports = importedNames(source);
  const integrationBody = inlineArrayAfter(source, "integrations");
  if (integrationBody === null) throw new Error("kit pattern-astro-config-template.mjs has no inline integrations array");
  const pluginBody = inlineArrayAfter(source, "plugins");
  return {
    integrations: kitSurfaceNames(surfaceItems(integrationBody, imports)),
    adapters: kitSurfaceNames(adapterItems(source, imports)),
    vitePlugins: kitSurfaceNames(pluginBody === null ? [] : surfaceItems(pluginBody, imports)),
  };
}

function kitSurfaceNames(items: AstroSurfaceItem[]): Set<string> {
  return new Set(items.map((item) => {
    if (item.kind === "unreadable") throw new Error("unreadable kit astro config entry: " + item.expression);
    return item.name;
  }));
}

// Kit .cjs helpers a config may bind through createRequire. Loaded from the
// shared analyzer so this list tracks dev-build-astro's architecture library
// instead of duplicating it.
const { HELPER_SPECS } = createRequire(import.meta.url)(
  "../../../dev-build-astro/scripts/lib/architecture/helper-loading-check.js",
) as { HELPER_SPECS: string[] };

function importedNames(source: string): Map<string, string> {
  const names = new Map<string, string>();
  const pattern = /import\s+([A-Za-z_$][\w$]*)\s+from\s*['"]([^'"]+)['"]/g;
  for (;;) {
    const match = pattern.exec(source);
    if (match === null) break;
    const name = match[1];
    const from = match[2];
    if (name !== undefined && from !== undefined) names.set(name, from);
  }
  for (const spec of HELPER_SPECS) {
    const requirePattern = new RegExp("const\\s+([A-Za-z_$][\\w$]*)\\s*=\\s*require\\(\\s*['\"]\\./" + spec.replace(".", "\\.") + "['\"]\\s*\\)", "g");
    for (;;) {
      const match = requirePattern.exec(source);
      if (match === null) break;
      const name = match[1];
      if (name !== undefined) names.set(name, "./" + spec);
    }
  }
  return names;
}

function inlineArrayAfter(source: string, key: string): string | null {
  const match = new RegExp("(?:^|\n)[ \t]*" + key + "[ \t]*:").exec(source);
  if (match === null) return null;
  let index = match.index + match[0].length;
  while (index < source.length && /\s/.test(source[index] as string)) index++;
  if (source[index] !== "[") return null;
  const end = closingBracket(source, index);
  if (end === null) return null;
  return source.slice(index + 1, end);
}

function closingBracket(source: string, openIndex: number): number | null {
  let depth = 0;
  for (let index = openIndex; index < source.length; index++) {
    const char = source[index];
    if (char === "[") depth++;
    else if (char === "]") {
      depth--;
      if (depth === 0) return index;
    }
  }
  return null;
}

function surfaceItems(body: string, imports: Map<string, string>): AstroSurfaceItem[] {
  const items: AstroSurfaceItem[] = [];
  for (const element of splitTopLevel(body)) {
    const trimmed = element.trim();
    if (trimmed.length === 0) continue;
    const callee = /^([A-Za-z_$][\w$]*)\s*\(/.exec(trimmed);
    if (callee !== null && callee[1] !== undefined) {
      items.push({ kind: "named", name: callee[1], source: imports.get(callee[1]) ?? null });
      continue;
    }
    if (imports.has(trimmed)) {
      items.push({ kind: "named", name: trimmed, source: imports.get(trimmed) as string });
      continue;
    }
    const name = trimmed.startsWith("{") ? /\bname\s*:\s*['"]([^'"]+)['"]/.exec(trimmed) : null;
    if (name !== null && name[1] !== undefined) {
      items.push({ kind: "named", name: name[1], source: null });
    } else {
      items.push({ kind: "unreadable", expression: trimmed });
    }
  }
  return items;
}

function adapterItems(source: string, imports: Map<string, string>): AstroSurfaceItem[] {
  const items: AstroSurfaceItem[] = [];
  const pattern = /(?:^|\n)[ \t]*adapter[ \t]*:[ \t]*([A-Za-z_$][\w$]*)[ \t]*\(/g;
  for (;;) {
    const match = pattern.exec(source);
    if (match === null) break;
    const name = match[1];
    if (name === undefined) continue;
    items.push({ kind: "named", name, source: imports.get(name) ?? null });
  }
  return items;
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < body.length; index++) {
    const char = body[index];
    if (char === "(" || char === "[" || char === "{") depth++;
    else if (char === ")" || char === "]" || char === "}") depth--;
    else if (char === "," && depth === 0) {
      parts.push(body.slice(start, index));
      start = index + 1;
    }
  }
  parts.push(body.slice(start));
  return parts;
}

/** Config items are compared, not parsed, so comments must not contribute names. */
function stripComments(source: string): string {
  let out = "";
  let quote: string | null = null;
  for (let index = 0; index < source.length; index++) {
    const char = source[index] as string;
    const next = source[index + 1];
    if (quote !== null) {
      out += char;
      if (char === "\\" && next !== undefined) {
        out += next;
        index++;
        continue;
      }
      if (char === quote) quote = null;
      continue;
    }
    if (char === "'" || char === "\"" || char === "`") {
      quote = char;
      out += char;
      continue;
    }
    if (char === "/" && next === "/") {
      while (index < source.length && source[index] !== "\n") index++;
      out += "\n";
      continue;
    }
    if (char === "/" && next === "*") {
      index += 2;
      while (index < source.length && !(source[index] === "*" && source[index + 1] === "/")) index++;
      index++;
      continue;
    }
    out += char;
  }
  return out;
}

function replacedFileFindings(projectDir: string, entryComponents: ReadonlyMap<string, ReadonlySet<string>>, scan: RouteFamilyScan): FitFinding[] {
  const dataDir = path.join(projectDir, "src", "data");
  const findings: FitFinding[] = [];
  const replacements: Array<{ file: string; pattern: string; collection: string | null }> = [
    ...REPLACEMENT_PATTERNS.map((entry): { file: string; pattern: string; collection: string | null } => ({
      ...entry,
      collection: entry.file === "src/pages/index.astro" ? "/" : null,
    })),
    ...(scan.pagesRouteWritten ? [{ file: "src/pages/[slug].astro", pattern: "pattern-emdash-entry-route.astro", collection: "pages" }] : []),
    ...scan.families.filter((family): boolean => family.kind === "collection").map((family): { file: string; pattern: string; collection: string } => ({
      file: family.route,
      pattern: "pattern-emdash-entry-route.astro",
      collection: family.templateType ?? family.slug,
    })),
  ];
  for (const { file, pattern, collection } of replacements) {
    const target = path.join(projectDir, file);
    if (!existsSync(target)) continue;
    const staticPattern: string | null = file === "src/layouts/BaseLayout.astro"
      ? "pattern-layout-template.astro"
      : file === "src/pages/index.astro" ? "pattern-page-template.astro" : null;
    const baseline: string = staticPattern === null ? "" : readFileSync(path.join(KIT_DIR, staticPattern), "utf8");
    const allowed = new Set(importSpecifiers(activeReplacementSource(baseline + "\n" + readFileSync(path.join(KIT_EMDASH, pattern), "utf8"))).map(basenameOf));
    for (const spec of importSpecifiers(activeReplacementSource(readFileSync(target, "utf8")))) {
      const base = basenameOf(spec);
      if (allowed.has(base)) continue;
      if (collection !== null && entryComponents.get(collection)?.has(base)) continue;
      if (REPLACEMENT_ALLOWED_BASENAMES.has(base)) continue;
      if (spec.startsWith(".")) {
        const resolved = resolveModuleFile(path.resolve(path.dirname(target), spec));
        if (resolved !== null && resolved.endsWith(".json") && isUnderDir(resolved, dataDir)) continue;
      }
      findings.push({
        code: "REPLACED_FILE_EXTRA",
        path: file,
        detail: file + " imports " + spec + ", which the kit replacement for this file drops",
        fix: spec === "astro:transitions"
          ? "clear the router through dev-build-astro phases/version-migration (its router removal strips the astro:transitions import and emissions); conversion keeps the migrated surface"
          : "move the behaviour into the kit replacement's surface (Sections, layout props, or the emdash adapters)",
      });
    }
  }
  return findings;
}

function activeReplacementSource(source: string): string {
  return stripComments(source.replace(/<!--[\s\S]*?-->/g, ""));
}

function basenameOf(specifier: string): string {
  const parts = specifier.split("/");
  const last = parts[parts.length - 1];
  return last === undefined || last.length === 0 ? specifier : last;
}

/**
 * The fit gate's half of the overlay carry: write-profile mounts an overlay
 * only when its binding closure resolves, and a hoisted binding that reaches
 * a src/data import would copy a source-data dependency into the generated
 * layout surface. importFindings never sees it (BaseLayout.astro is a
 * converter write, so its data imports are skipped for the replacement),
 * and the writer drops the overlay as a backstop — but silently losing the
 * mount is not acceptable either, so the gate refuses conversion first.
 */
function overlayBindingFindings(projectDir: string): FitFinding[] {
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  if (!existsSync(layoutPath)) return [];
  const scan = scanLayoutOverlays(readFileSync(layoutPath, "utf8"));
  const findings: FitFinding[] = [];
  for (let index = 0; index < OVERLAY_NAMES.length; index++) {
    const name = OVERLAY_NAMES[index] as string;
    const analysis = scan.overlays[index];
    if (analysis === undefined || analysis.kind !== "carry") continue;
    const spec = overlayDataImportSpecifier(analysis, projectDir);
    if (spec === null) continue;
    findings.push({
      code: "DATA_IMPORT_REMAINS",
      path: "src/layouts/BaseLayout.astro",
      detail: "overlay " + name + " mount " + analysis.mountText + " binds import " + spec + " under src/data",
      fix: "move the content into the EmDash seed and drop the import",
    });
  }
  return findings;
}

function generatedFileFindings(projectDir: string): FitFinding[] {
  const ledger = attempt(() => readConvertWrittenHashes(projectDir));
  if (!ledger.ok) {
    return [{
      code: "GENERATED_FILE_CHANGED",
      path: projectRelative(projectDir, convertWrittenHashesPath(projectDir)),
      detail: ".emdash/written-hashes.json is unreadable: " + ledger.detail,
      fix: "restore the ledger or delete it to re-convert",
    }];
  }
  const hashes = ledger.value;
  if (hashes === null) return [];
  const findings: FitFinding[] = [];
  for (const [rel, hash] of hashes) {
    const file = path.join(projectDir, ...rel.split("/"));
    if (!existsSync(file)) {
      findings.push({
        code: "GENERATED_FILE_CHANGED",
        path: rel,
        detail: "generated file " + rel + " recorded by the conversion is gone",
        fix: "restore the file or delete .emdash/written-hashes.json to re-convert",
      });
      continue;
    }
    const currentHash: string = sha256File(file);
    if (currentHash === hash) continue;
    // The CSP writer refreshes this copy after conversion.
    if (rel === "src/emdash/csp-policy.json") {
      const projectPolicy: string = path.join(projectDir, "csp-policy.json");
      if (existsSync(projectPolicy) && sha256File(projectPolicy) === currentHash) continue;
    }
    findings.push({
      code: "GENERATED_FILE_CHANGED",
      path: rel,
      detail: "generated file " + rel + " changed after the conversion",
      fix: "revert the edit or delete .emdash/written-hashes.json to re-convert",
    });
  }
  return findings;
}

function sha256File(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}
