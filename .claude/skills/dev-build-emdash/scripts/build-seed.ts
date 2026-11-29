#!/usr/bin/env bun
/**
 * build-seed.ts -- build EmDash setup and fill seeds from composition maps.
 *
 * Usage:
 *   bun scripts/build-seed.ts --project <path> --composition-maps <path>
 *     [--redirect-map <path>] [--offer-slug <slug>]
 *
 * Collections, block types and fields come from mapSectionsToSchema
 * (lib/block-mapping); labels from kit labels/<lang>.json by the project's
 * html lang. Writes seed/seed.json (setup: collections, block types,
 * settings), .emdash/seed.json (fill: everything), block-registry.ts
 * (only when absent, mapping each block type to its pre-existing
 * src/components/comp-*.astro file; an existing registry is validated,
 * never overwritten, and no block components are generated),
 * static-routes.json (product and category routes from .page-map.json),
 * worker-redirects.json (file-like sources and off-site targets),
 * redirect-sources.json (sorted unique approved sources with disposition,
 * target and via seed/worker/skipped) and .emdash/media-plan.json.
 * Both seeds pass kit checkSeed in their mode and project-local
 * `bunx emdash seed --validate` (cwd = project). Seeds never hold $media.
 *
 * Pages entries come from custom compositions via .page-map.json
 * route->data_file; collection families from scanRouteFamilies (a
 * templates/<name>.json whose templateType names a static family route)
 * via src/data/<name>/*.json; the offer entry from
 * src/offers/<slug>/data/pages/<slug>.json. Products and categories are
 * never included. Blog appears only with templates/blog.json.
 *
 * Failure codes: SEED_OPTION_NOT_STRING, IMAGE_TOO_LARGE,
 * IMAGE_FILE_MISSING, REDIRECT_LOOP, REDIRECT_CHAIN,
 * REDIRECT_DUPLICATE_SOURCE, LOSSY_MARKDOWN, METADATA_IN_CONTENT,
 * BLOCK_RENDERER_MISSING, ROLE_UNMAPPED. Anything else is BUILD_SEED_FAILED.
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { toSchemaSlug } from "../../dev-build-astro/kit/emdash/schema-slug";
import {
  NAV_CTA_CLASS,
  NAV_MEGA_FEATURED_CLASS,
  NAV_MEGA_MENU_CLASS,
} from "../../dev-build-astro/kit/emdash/adapters";
import {
  checkSeed,
  readRegistryKeys,
  type EmDashSeed,
} from "../../dev-build-astro/scripts/verify-emdash-seed";
import {
  humanizeLabel,
  loadLabelCatalog,
  type LabelCatalog,
} from "./lib/labels";
import {
  loadMergedBlockMap,
  mapSectionsToSchema,
  type BlockMapRow,
  type CollectionSchemaPlan,
  type SchemaField,
} from "./lib/block-mapping";
import {
  buildOfferEntry,
  buildPageEntry,
  CodedError,
  offerMediaPlan,
  planOfferCollection,
  sectionRole,
  type Boundary,
  type CompositionSection,
  type ContentContext,
  type CustomComposition,
} from "./lib/offer-content";
import {
  listFilesRecursive,
  loadCustomCompositions,
  loadTemplateCompositions,
  staticDistDir,
  type TemplateComposition,
} from "./lib/convert-shared";
import { parse } from "node-html-parser";
import { scanRouteFamilies } from "./lib/route-families";
import { toCompImportName } from "./lib/offer-registry";
import { splitRedirects, type RedirectEntry } from "./lib/redirect-split";
import { recordStep } from "./lib/step-record";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(new URL(import.meta.url)));
const SKILL_DIR = path.resolve(HERE, "..");
const KIT_EMDASH = path.join(SKILL_DIR, "..", "dev-build-astro", "kit", "emdash");
const METADATA_BOUNDARY_PATH = path.join(SKILL_DIR, "..", "_shared", "constants", "metadata-boundary.json");

const SEED_SCHEMA = "https://emdash.dev/seed.schema.json";
const SITE_ENTRY_ID = "site:main";

interface Args {
  project: string;
  compositionMaps: string;
  redirectMap: string | null;
  offerSlug: string | null;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { project: "", compositionMaps: "", redirectMap: null, offerSlug: null };
  for (let i = 0; i < argv.length; i++) {
    const flag = argv[i] as string;
    const next = argv[i + 1] as string | undefined;
    if ((flag === "--project" || flag === "--composition-maps" || flag === "--redirect-map" || flag === "--offer-slug") && next !== undefined) {
      if (flag === "--project") args.project = next;
      else if (flag === "--composition-maps") args.compositionMaps = next;
      else if (flag === "--redirect-map") args.redirectMap = next;
      else args.offerSlug = next;
      i++;
    } else if (flag.startsWith("--project=")) args.project = flag.slice("--project=".length);
    else if (flag.startsWith("--composition-maps=")) args.compositionMaps = flag.slice("--composition-maps=".length);
    else if (flag.startsWith("--redirect-map=")) args.redirectMap = flag.slice("--redirect-map=".length);
    else if (flag.startsWith("--offer-slug=")) args.offerSlug = flag.slice("--offer-slug=".length);
    else {
      throw new CodedError("USAGE", "unknown argument " + JSON.stringify(flag));
    }
  }
  if (args.project === "" || args.compositionMaps === "") {
    throw new CodedError("USAGE", "required: --project <path> --composition-maps <path>");
  }
  return args;
}

interface PageMapEntry {
  route?: string;
  data_file?: string | null;
}

interface SeedField {
  slug: string;
  label: string;
  type: string;
  required?: boolean;
  validation?: Record<string, unknown>;
}

function labelFor(catalog: LabelCatalog, key: string): string {
  return catalog[key] ?? humanizeLabel(key);
}

function singularLabel(label: string): string {
  return label.endsWith("s") && label.length > 1 ? label.slice(0, -1) : label;
}

function singularFor(collection: string, pluralLabel: string, catalog: LabelCatalog): string {
  const key = collection.endsWith("s") && collection.length > 1 ? collection.slice(0, -1) : collection;
  return catalog[key] ?? singularLabel(pluralLabel);
}

function detectLang(projectDir: string): string {
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  if (existsSync(layoutPath)) {
    const layout = readFileSync(layoutPath, "utf8");
    const def = /lang\s*=\s*["']([A-Za-z-]+)["']/.exec(layout);
    if (def !== null && def[1] !== undefined) return def[1].split(/[-_]/)[0] as string;
    const tag = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(layout);
    if (tag !== null && tag[1] !== undefined) return tag[1].split(/[-_]/)[0] as string;
  }
  const distDir = staticDistDir(projectDir);
  if (distDir === null) return "en";
  const walk = (d: string): string | null => {
    for (const entry of readdirSync(d, { withFileTypes: true })) {
      const full = path.join(d, entry.name);
      if (entry.isDirectory()) {
        const hit = walk(full);
        if (hit !== null) return hit;
      } else if (entry.isFile() && entry.name.endsWith(".html")) {
        const tag = /<html\b[^>]*\blang\s*=\s*["']([^"']+)["']/.exec(readFileSync(full, "utf8"));
        if (tag !== null && tag[1] !== undefined) return tag[1].split(/[-_]/)[0] as string;
      }
    }
    return null;
  };
  return walk(distDir) ?? "en";
}

/**
 * Routes of the static build whose HTML page carries a robots meta content
 * holding "noindex" (case-insensitive substring, matching the sitemap
 * finalizer's read). The HTML is the only source: a data file or
 * composition never marks an entry noindex. Both astro output formats map
 * to the same slashless route ("about.html" and "about/index.html" ->
 * "/about").
 */
function noindexRoutes(projectDir: string): Set<string> {
  const out = new Set<string>();
  const distDir = staticDistDir(projectDir);
  if (distDir === null) return out;
  for (const file of listFilesRecursive(distDir)) {
    if (!file.endsWith(".html")) continue;
    const metas = parse(readFileSync(file, "utf8")).querySelectorAll("meta");
    const robots = metas.find((el) => (el.getAttribute("name") ?? "").toLowerCase() === "robots");
    const content = robots?.getAttribute("content");
    if (content === undefined || !content.toLowerCase().includes("noindex")) continue;
    const rel = path.relative(distDir, file).split(path.sep).join("/");
    out.add(("/" + rel.slice(0, -".html".length)).replace(/\/index$/, "") || "/");
  }
  return out;
}

function readSiteTitle(projectDir: string): string {
  const configPath = path.join(projectDir, "astro.config.mjs");
  if (existsSync(configPath)) {
    const match = /siteName:\s*'((?:[^'\\]|\\.)*)'/.exec(readFileSync(configPath, "utf8"));
    if (match !== null && match[1] !== undefined) return match[1].replace(/\\'/g, "'").replace(/\\\\/g, "\\");
  }
  const layoutPath = path.join(projectDir, "src", "layouts", "BaseLayout.astro");
  if (existsSync(layoutPath)) {
    const match = /siteTitle\s*=\s*['"]([^'"]+)['"]/.exec(readFileSync(layoutPath, "utf8"));
    if (match !== null && match[1] !== undefined) return match[1];
  }
  return "Site";
}

function toSeedField(field: SchemaField): SeedField {
  const out: SeedField = { slug: field.slug, label: field.label, type: field.type };
  if (field.required === true) out.required = true;
  if (field.validation !== undefined) out.validation = field.validation as Record<string, unknown>;
  return out;
}

function renderRegistryFromMap(slugToComp: Map<string, string>, heroComp: string | null): string {
  const lines: string[] = [];
  lines.push("/**");
  lines.push(" * Generated by build-seed.ts. Keys are EmDash block type slugs plus");
  lines.push(' * "hero" for page-field rendering; each maps to its pre-existing');
  lines.push(" * src/components/comp-*.astro file shared with the static pages.");
  lines.push(" * Every seed blockTypes entry needs its key here or checkSeed fails");
  lines.push(" * BLOCK_RENDERER_MISSING; a missing component file fails the same code.");
  lines.push(" */");
  lines.push("import type { Component } from 'astro';");
  const comps = new Set<string>([...slugToComp.values()]);
  if (heroComp !== null) comps.add(heroComp);
  const sortedComps = [...comps].sort();
  const importNames = new Map<string, string>();
  for (const comp of sortedComps) {
    const name = toCompImportName(comp);
    importNames.set(comp, name);
    lines.push("import " + name + " from '../components/" + comp + ".astro';");
  }
  lines.push("");
  lines.push("export default {");
  for (const slug of [...slugToComp.keys()].sort()) {
    lines.push("  " + slug + ": " + (importNames.get(slugToComp.get(slug) as string) as string) + ",");
  }
  if (heroComp !== null) {
    lines.push("  hero: " + (importNames.get(heroComp) as string) + ",");
  }
  lines.push("} satisfies Record<string, Component>;");
  lines.push("");
  return lines.join("\n");
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const projectDir = path.resolve(args.project);
  const mapsDir = path.resolve(args.compositionMaps);
  const written: string[] = [];

  const blockMap = loadMergedBlockMap(args.compositionMaps);
  const rows = new Map<string, BlockMapRow>();
  for (const row of blockMap) rows.set(row.role, row);
  const boundary = JSON.parse(readFileSync(METADATA_BOUNDARY_PATH, "utf8")) as Boundary;
  const lang = detectLang(projectDir);
  const labels = loadLabelCatalog(lang);
  const ctx: ContentContext = { projectDir, rows, boundary, media: new Map(), seo: new Map() };

  const customs = loadCustomCompositions(mapsDir);
  const templates = loadTemplateCompositions(mapsDir);
  const scan = scanRouteFamilies(projectDir, mapsDir, args.offerSlug);
  const collectionSlugs = new Set(scan.families.filter((family) => family.kind === "collection").map((family) => family.slug));
  const storefrontSlugs = new Set(scan.families.filter((family) => family.kind === "storefront").map((family) => family.slug));
  const buckets = [...scan.buckets];
  if (args.offerSlug !== null) {
    buckets.push({ collection: toSchemaSlug(args.offerSlug), pattern: "/{slug}", parent: "", templateType: null, offer: true, routes: [] });
  }
  const offerPage = args.offerSlug === null ? null : "/" + args.offerSlug;
  const offerCustom = offerPage === null ? undefined : customs.find((c) => c.comp.page === offerPage);
  if (offerPage !== null && offerCustom === undefined) {
    throw new CodedError("OFFER_COMPOSITION_MISSING", "no custom composition for page " + offerPage);
  }
  const pageCustoms = customs.filter((c) => offerPage === null || c.comp.page !== offerPage);

  const pageMap = JSON.parse(readFileSync(path.join(projectDir, ".page-map.json"), "utf8")) as PageMapEntry[];
  const dataFileFor = new Map<string, string>();
  const routeByDataFile = new Map<string, string>();
  for (const entry of pageMap) {
    if (typeof entry.route === "string" && typeof entry.data_file === "string") {
      dataFileFor.set(entry.route, entry.data_file);
      routeByDataFile.set(entry.data_file, entry.route);
    }
  }
  const noindexed = noindexRoutes(projectDir);

  const toSections = (sections: CompositionSection[], file: string): Array<{ id: string; role: string }> =>
    sections.map((s, i) => ({ id: file + ":" + String(i), role: sectionRole(s, file) }));

  const pageSections: Array<{ id: string; role: string }> = [];
  for (const { file, comp } of pageCustoms) pageSections.push(...toSections(comp.sections, "custom/" + file));
  const pagePlan = mapSectionsToSchema({ collection: "pages", urlPattern: "/{slug}", group: null, sections: pageSections, blockMap, labels });

  // Buckets carry the collection list: legacy mode one bucket per family
  // dir, rule-built mode one per literal-parent group. The template file
  // and field plan are looked up by the bucket's owning templateType.
  const templateByType = new Map<string, (typeof templates)[number]>();
  for (const template of templates) templateByType.set(template.templateType, template);
  const plansByType = new Map<string, { plan: CollectionSchemaPlan; file: string; rawType: string }>();
  const planForType = (type: string): { plan: CollectionSchemaPlan; file: string; rawType: string } => {
    const existing = plansByType.get(type);
    if (existing !== undefined) return existing;
    const template = templateByType.get(type) ?? [...templates].find((t) => t.templateType.toLowerCase() === type);
    if (template === undefined) {
      throw new CodedError("TEMPLATE_NO_ROUTE", "no template composition for bucket templateType " + JSON.stringify(type));
    }
    const rawType = template.templateType;
    const file = "templates/" + rawType + ".json";
    const plan = mapSectionsToSchema({
      collection: rawType,
      urlPattern: "/" + rawType + "/{slug}",
      group: null,
      sections: toSections(template.sections, file),
      blockMap,
      labels,
    });
    const entry = { plan, file, rawType };
    plansByType.set(type, entry);
    return entry;
  };

  const familyPlans: Array<{ name: string; plan: CollectionSchemaPlan; file: string; bucket: (typeof buckets)[number] }> = [];
  for (const bucket of buckets) {
    if (bucket.offer || bucket.templateType === null || bucket.templateType === "pages") continue;
    const { plan, file, rawType } = planForType(bucket.templateType);
    familyPlans.push({ name: rawType, plan, file, bucket });
  }

  let offerPlan: CollectionSchemaPlan | null = null;
  if (args.offerSlug !== null && offerCustom !== undefined) {
    offerPlan = planOfferCollection({
      offerSlug: args.offerSlug,
      sections: toSections(offerCustom.comp.sections, "custom/" + offerCustom.file),
      blockMap,
      labels,
    });
  }

  const titleField: SeedField = { slug: "title", label: labelFor(labels, "title"), type: "string", required: true };
  const kindOptions: unknown[] = [labelFor(labels, "kind-standard"), labelFor(labels, "kind-landing")];
  const pageDataDocs = new Map<string, Record<string, unknown>>();
  for (const { comp } of pageCustoms) {
    const dataFile = dataFileFor.get(comp.page);
    if (dataFile === undefined) throw new CodedError("PAGE_MAP_MISSING", "no .page-map.json data_file for route " + comp.page);
    const doc = JSON.parse(readFileSync(path.join(projectDir, dataFile), "utf8")) as Record<string, unknown>;
    pageDataDocs.set(comp.page, doc);
    const kind = doc["kind"];
    if (kind !== undefined && !kindOptions.some((o) => JSON.stringify(o) === JSON.stringify(kind))) kindOptions.push(kind);
  }
  const kindField: SeedField = { slug: "kind", label: labelFor(labels, "kind"), type: "select", validation: { options: kindOptions } };

  const toCollection = (plan: CollectionSchemaPlan, singular: string, extra: SeedField[]): Record<string, unknown> => ({
    slug: plan.collection.slug,
    label: plan.collection.label,
    labelSingular: singular,
    urlPattern: plan.collection.urlPattern,
    supports: plan.collection.supports,
    ...(plan.collection.group === null ? {} : { group: plan.collection.group }),
    fields: [titleField, ...extra, ...plan.fields.map(toSeedField)],
  });

  const collections: Record<string, unknown>[] = [];
  // A multi-bucket family labels its root bucket (parent "") with the family
  // label and every other bucket "<family label>: <parent literal path>";
  // single-bucket families keep the family label. Parents are unique within a
  // family, so labels are unique by construction.
  const parentsByType = new Map<string, Set<string>>();
  for (const bucket of buckets) {
    if (bucket.templateType === null) continue;
    const parents = parentsByType.get(bucket.templateType) ?? new Set<string>();
    parents.add(bucket.parent);
    parentsByType.set(bucket.templateType, parents);
  }
  const bucketLabel = (familyLabel: string, bucket: (typeof buckets)[number]): string =>
    bucket.templateType !== null && (parentsByType.get(bucket.templateType)?.size ?? 1) > 1 && bucket.parent !== ""
      ? familyLabel + ": " + bucket.parent
      : familyLabel;
  const toBucketCollection = (bucket: (typeof buckets)[number]): Record<string, unknown> => {
    if (bucket.offer) {
      if (offerPlan === null || args.offerSlug === null) throw new CodedError("OFFER_COMPOSITION_MISSING", "no offer plan for bucket " + bucket.collection);
      const base = toCollection(offerPlan, singularFor(args.offerSlug, offerPlan.collection.label, labels), []);
      // The seed keeps the offer's literal urlPattern; the record's
      // /{slug} row is the handler/sitemap candidate, not the schema.
      return { ...base, slug: bucket.collection };
    }
    if (bucket.templateType === "pages") {
      const base = toCollection(pagePlan, singularFor(bucket.collection, pagePlan.collection.label, labels), [kindField]);
      return { ...base, label: bucketLabel(base["label"] as string, bucket), slug: bucket.collection, urlPattern: bucket.pattern };
    }
    const { plan, rawType } = planForType(bucket.templateType as string);
    const base = toCollection(plan, singularFor(rawType, plan.collection.label, labels), []);
    return { ...base, label: bucketLabel(base["label"] as string, bucket), slug: bucket.collection, urlPattern: bucket.pattern };
  };
  const orderedBuckets = [...buckets].sort((a, b) => {
    if (a.collection === "pages") return -1;
    if (b.collection === "pages") return 1;
    return a.collection.localeCompare(b.collection);
  });
  for (const bucket of orderedBuckets) collections.push(toBucketCollection(bucket));
  collections.push({
    slug: "site",
    label: labelFor(labels, "site"),
    labelSingular: labelFor(labels, "site"),
    routable: false,
    admin: { quickCreate: false },
    fields: [
      { slug: "site_name", label: labelFor(labels, "site_name"), type: "string" },
      { slug: "header", label: labelFor(labels, "header"), type: "json" },
      { slug: "footer", label: labelFor(labels, "footer"), type: "json" },
      { slug: "logo", label: labelFor(labels, "logo"), type: "json" },
      { slug: "contact", label: "Contact", type: "json" },
    ],
  });

  const blockTypes = new Map<string, Record<string, unknown>>();
  for (const plan of [pagePlan, ...familyPlans.map((f) => f.plan), ...(offerPlan === null ? [] : [offerPlan])]) {
    for (const block of plan.blockTypes) {
      if (!blockTypes.has(block.slug)) {
        blockTypes.set(block.slug, {
          slug: block.slug,
          label: block.label,
          currentVersion: 1,
          versions: [{ version: 1, fields: block.fields.map(toSeedField) }],
        });
      }
    }
  }

  const content: Record<string, unknown[]> = {};
  const compByPage = new Map<string, { file: string; comp: CustomComposition }>();
  for (const { file, comp } of pageCustoms) compByPage.set(comp.page, { file, comp });

  const pageEntryFor = (file: string, comp: CustomComposition, slug: string, pageCollection: string): unknown => {
    const doc = pageDataDocs.get(comp.page) as Record<string, unknown>;
    const dataSections = (doc["sections"] ?? {}) as Record<string, unknown>;
    const kindRaw = doc["kind"];
    const entry = buildPageEntry(ctx, pagePlan, comp.sections, doc, dataSections, slug, "custom/" + file, typeof kindRaw === "string" ? kindRaw : labelFor(labels, "kind-standard"), pageCollection, noindexed.has(comp.page));
    if (kindRaw !== undefined && typeof kindRaw !== "string") {
      (entry.data as Record<string, unknown>)["kind"] = kindRaw;
    }
    return { id: entry.id, slug: entry.slug, status: "published", data: entry.data };
  };

  const sectionsByType = new Map<string, CompositionSection[]>();
  const sectionsForType = (rawType: string): CompositionSection[] => {
    const existing = sectionsByType.get(rawType);
    if (existing !== undefined) return existing;
    const sections = loadTemplateSections(mapsDir, rawType);
    sectionsByType.set(rawType, sections);
    return sections;
  };

  for (const bucket of buckets) {
    if (bucket.offer) continue;
    const entries: unknown[] = [];
    if (bucket.templateType === "pages") {
      for (const route of bucket.routes) {
        const item = compByPage.get(route.route);
        if (item === undefined) {
          throw new CodedError("PAGE_MAP_MISSING", "no custom composition for bucket route " + route.route);
        }
        entries.push(pageEntryFor(item.file, item.comp, route.slug, bucket.collection));
      }
    } else {
      const { plan, rawType } = planForType(bucket.templateType as string);
      for (const route of bucket.routes) {
        if (route.dataFile === null) continue;
        const doc = JSON.parse(readFileSync(path.join(projectDir, route.dataFile), "utf8")) as Record<string, unknown>;
        const entry = buildPageEntry(ctx, plan, sectionsForType(rawType), doc, doc, route.slug, "templates/" + rawType + ".json", null, bucket.collection, noindexed.has(route.route));
        entries.push({ id: entry.id, slug: entry.slug, status: "published", data: entry.data });
      }
    }
    content[bucket.collection] = entries;
  }

  // Legacy page-map rows seed family content by data dir the old way: the
  // rule-built rows above already covered their routes, so this loop only
  // fills collections whose bucket carried no route list.
  for (const { name, plan, file, bucket } of familyPlans) {
    if (bucket.routes.length > 0) continue;
    const dataDir = path.join(projectDir, "src", "data", name);
    const entries: unknown[] = [];
    if (existsSync(dataDir)) {
      for (const dataFile of readdirSync(dataDir).filter((f) => f.endsWith(".json")).sort()) {
        const slug = dataFile.slice(0, -5);
        const doc = JSON.parse(readFileSync(path.join(dataDir, dataFile), "utf8")) as Record<string, unknown>;
        const dataRel = "src/data/" + name + "/" + dataFile;
        const route = routeByDataFile.get(dataRel);
        const entry = buildPageEntry(ctx, plan, sectionsForType(name), doc, doc, slug, file, null, bucket.collection, route === undefined ? false : noindexed.has(route));
        entries.push({ id: entry.id, slug: entry.slug, status: "published", data: entry.data });
      }
    }
    content[bucket.collection] = entries;
  }

  // Legacy page-map rows seed the pages collection from custom
  // compositions; rule-built buckets already filled theirs per route.
  if (!scan.ruleBuilt) {
    const pageEntries: unknown[] = [];
    for (const { file, comp } of pageCustoms) {
      pageEntries.push(pageEntryFor(file, comp, comp.page === "/" ? "home" : comp.page.slice(1), "pages"));
    }
    content["pages"] = pageEntries;
  }

  if (offerPlan !== null && args.offerSlug !== null) {
    const entry = buildOfferEntry({
      ctx,
      plan: offerPlan,
      offerSlug: args.offerSlug,
      sections: (offerCustom as { comp: CustomComposition }).comp.sections,
      file: "custom/" + (offerCustom as { file: string }).file,
      noIndex: noindexed.has("/" + args.offerSlug),
    });
    content[offerPlan.collection.slug] = [{ id: entry.id, slug: entry.slug, status: "published", data: entry.data }];
  }

  const siteChrome = JSON.parse(readFileSync(path.join(projectDir, "src", "data", "shared", "site-chrome.json"), "utf8")) as Record<string, unknown>;
  const siteTitle = readSiteTitle(projectDir);
  content["site"] = [{
    id: SITE_ENTRY_ID,
    status: "published",
    data: {
      site_name: siteTitle,
      header: siteChrome["header"] ?? null,
      footer: siteChrome["footer"] ?? null,
      logo: siteChrome["logo"] ?? null,
      contact: siteChrome["contact"] ?? null,
    },
  }];

  interface NavGroupItem { label?: string; href?: string; }
  interface NavDropdownGroup { header?: string; headerClickable?: boolean; headerHref?: string; items?: NavGroupItem[]; }
  interface NavMegaCategory { label?: string; featured?: boolean; items?: NavGroupItem[]; }
  interface NavSpecItem {
    type?: string;
    label?: string;
    href?: string;
    groups?: NavDropdownGroup[];
    categories?: NavMegaCategory[];
  }
  const navigation = JSON.parse(readFileSync(path.join(projectDir, "src", "data", "shared", "navigation.json"), "utf8")) as {
    desktop?: { items?: NavSpecItem[] };
  };
  const toCustomItem = (label: string, url: string): Record<string, unknown> => ({ label, type: "custom", url });
  // Panel sections survive as nested menu items: each group/category becomes a
  // child whose own children are its links, and rendering intent (cta,
  // mega-menu, featured) rides cssClasses for menuToNavigation to read back.
  // A group header is a custom item; "#" keeps headerClickable false.
  const toGroupItem = (group: NavDropdownGroup): Record<string, unknown> => ({
    ...toCustomItem(group.header ?? "", group.headerClickable === true ? group.headerHref ?? "#" : "#"),
    children: (group.items ?? []).map((link) => toCustomItem(link.label ?? "", link.href ?? "#")),
  });
  const toCategoryItem = (category: NavMegaCategory): Record<string, unknown> => ({
    ...toCustomItem(category.label ?? "", "#"),
    ...(category.featured === true ? { cssClasses: NAV_MEGA_FEATURED_CLASS } : {}),
    children: (category.items ?? []).map((link) => toCustomItem(link.label ?? "", link.href ?? "#")),
  });
  const primaryItems: Record<string, unknown>[] = [];
  for (const item of navigation.desktop?.items ?? []) {
    const label = item.label ?? "";
    if (item.type === "mega-menu" || (item.categories !== undefined && item.categories.length > 0)) {
      primaryItems.push({
        label, type: "custom", url: item.href ?? "#",
        cssClasses: NAV_MEGA_MENU_CLASS,
        children: (item.categories ?? []).map(toCategoryItem),
      });
    } else if (item.type === "dropdown" || (item.groups !== undefined && item.groups.length > 0)) {
      primaryItems.push({
        label, type: "custom", url: item.href ?? "#",
        children: (item.groups ?? []).map(toGroupItem),
      });
    } else if (item.type === "cta") {
      primaryItems.push({ ...toCustomItem(label, item.href ?? "#"), cssClasses: NAV_CTA_CLASS });
    } else {
      primaryItems.push(toCustomItem(label, item.href ?? "#"));
    }
  }
  const menus: Record<string, unknown>[] = [{ name: "primary", label: "Primary", items: primaryItems }];
  const footerColumns = (siteChrome["footer"] as { columns?: Array<{ links?: Array<{ label?: string; href?: string }> }> } | undefined)?.columns ?? [];
  const footerItems: Record<string, unknown>[] = [];
  for (const column of footerColumns) {
    for (const link of column.links ?? []) {
      // Action entries ride site-chrome.json as {label, href: null, action}; the seed emits no item for them.
      if (typeof link.href !== "string") continue;
      footerItems.push(toCustomItem(link.label ?? "", link.href));
    }
  }
  if (footerItems.length > 0) menus.push({ name: "footer", label: "Footer", items: footerItems });

  const seedRedirects: Record<string, unknown>[] = [];
  const workerRules: Array<{ source: string; destination: string; status: 301 }> = [];
  interface RedirectSourceRow {
    source: string;
    disposition: string;
    target?: string;
    via: "seed" | "worker" | "skipped";
  }
  let redirectSourceRows: RedirectSourceRow[] = [];
  if (args.redirectMap !== null) {
    const mapDoc = JSON.parse(readFileSync(path.resolve(args.redirectMap), "utf8")) as { entries?: RedirectEntry[] };
    const entries = (mapDoc.entries ?? []).map((e) => ({ source: e.source, disposition: e.disposition, target: e.target }));
    for (const entry of entries) {
      if ((entry.disposition === "redirect" || entry.disposition === "merged" || entry.disposition === "external") && entry.target === undefined) {
        throw new CodedError("REDIRECT_TARGET_MISSING", "redirect source " + JSON.stringify(entry.source) + " has no target");
      }
    }
    const split = splitRedirects(entries);
    for (const row of split.seed) seedRedirects.push({ source: row.source, destination: row.target, type: 301 });
    for (const row of split.worker) workerRules.push({ source: row.source, destination: row.target as string, status: 301 });
    const seedSources = new Set<string>(split.seed.map((row) => row.source));
    const workerSources = new Set<string>(split.worker.map((row) => row.source));
    const rows: RedirectSourceRow[] = [];
    for (const entry of entries) {
      const via: RedirectSourceRow["via"] = seedSources.has(entry.source) ? "seed" : workerSources.has(entry.source) ? "worker" : "skipped";
      rows.push(entry.target === undefined
        ? { source: entry.source, disposition: entry.disposition, via }
        : { source: entry.source, disposition: entry.disposition, target: entry.target, via });
    }
    rows.sort((left, right) => (left.source < right.source ? -1 : left.source > right.source ? 1 : 0));
    redirectSourceRows = rows;
  }

  const pkgName = (JSON.parse(readFileSync(path.join(projectDir, "package.json"), "utf8")) as { name?: unknown }).name;
  const baseName = typeof pkgName === "string" ? pkgName : "conversion";
  const settings = { title: siteTitle, seo: { titleSeparator: " | " } };
  const setupSeed: EmDashSeed = {
    $schema: SEED_SCHEMA,
    version: "1",
    meta: { name: baseName + "-setup", description: "Schema seed (setup mode)" },
    settings,
    collections: collections as unknown as EmDashSeed["collections"],
    blockTypes: [...blockTypes.values()] as unknown as EmDashSeed["blockTypes"],
  };
  const fillSeed: EmDashSeed = {
    ...setupSeed,
    meta: { name: baseName + "-fill", description: "Content seed (fill mode)" },
    menus: menus as unknown as EmDashSeed["menus"],
    ...(seedRedirects.length > 0 ? { redirects: seedRedirects as unknown as EmDashSeed["redirects"] } : {}),
    content: content as unknown as EmDashSeed["content"],
  };

  const registryRel = path.join("src", "emdash", "block-registry.ts");
  const registryAbs = path.join(projectDir, registryRel);
  const requiredSlugs = [...blockTypes.keys()];
  const slugToComp = new Map<string, string>();
  let heroComp: string | null = null;
  const offerCollectionSlug: string | null = offerPlan === null ? null : offerPlan.collection.slug;
  const recordSections = (sections: CompositionSection[], file: string, isOffer: boolean): void => {
    for (const section of sections) {
      const role = sectionRole(section, file);
      const comp = section.component;
      if (typeof comp !== "string" || comp.length === 0) continue;
      if (role === "hero") {
        if (heroComp === null) heroComp = comp;
        continue;
      }
      const row = rows.get(role);
      if (row === undefined || row.blockType === null) continue;
      const base = toSchemaSlug(row.blockType);
      const slug = isOffer && offerCollectionSlug !== null ? offerCollectionSlug + "_" + base : base;
      if (!slugToComp.has(slug)) slugToComp.set(slug, comp);
    }
  };
  for (const { file, comp } of pageCustoms) recordSections(comp.sections, "custom/" + file, false);
  for (const template of templates) {
    if (!collectionSlugs.has(template.templateType)) continue;
    recordSections(template.sections, "templates/" + template.templateType + ".json", false);
  }
  if (offerCustom !== undefined) recordSections(offerCustom.comp.sections, "custom/" + offerCustom.file, true);
  const compFileExists = (comp: string): boolean => existsSync(path.join(projectDir, "src", "components", comp + ".astro"));
  for (const slug of requiredSlugs) {
    const comp = slugToComp.get(slug);
    if (comp === undefined) {
      throw new CodedError("BLOCK_RENDERER_MISSING", "block type '" + slug + "' has no composition component mapping");
    }
    if (!compFileExists(comp)) {
      throw new CodedError("BLOCK_RENDERER_MISSING", "block type '" + slug + "' maps to missing component file src/components/" + comp + ".astro");
    }
  }
  if (heroComp !== null && !compFileExists(heroComp)) {
    throw new CodedError("BLOCK_RENDERER_MISSING", "hero maps to missing component file src/components/" + heroComp + ".astro");
  }
  let registryKeys: Set<string>;
  if (existsSync(registryAbs)) {
    registryKeys = readRegistryKeys(registryAbs);
  } else {
    await mkdir(path.dirname(registryAbs), { recursive: true });
    await writeFile(registryAbs, renderRegistryFromMap(slugToComp, heroComp));
    written.push(registryRel);
    registryKeys = readRegistryKeys(registryAbs);
  }

  const setupIssues = checkSeed(setupSeed, "setup", registryKeys);
  if (setupIssues.length > 0) {
    throw new CodedError(setupIssues[0]!.code, setupIssues[0]!.detail);
  }
  const fillIssues = checkSeed(fillSeed, "fill", registryKeys);
  if (fillIssues.length > 0) {
    throw new CodedError(fillIssues[0]!.code, fillIssues[0]!.detail);
  }

  const staticRoutes: string[] = [];
  if (scan.ruleBuilt) {
    for (const family of scan.families) {
      if (family.kind === "storefront") staticRoutes.push(...family.routes);
    }
    staticRoutes.sort();
  } else {
    for (const entry of pageMap) {
      if (typeof entry.route !== "string" || typeof entry.data_file !== "string") continue;
      const family = dataFamily(entry.data_file);
      if (family !== null && storefrontSlugs.has(toSchemaSlug(family))) staticRoutes.push(entry.route);
    }
  }

  const recordParents: Record<string, Array<{ collection: string; pattern: string }>> = {};
  for (const bucket of buckets) {
    const list = recordParents[bucket.parent] ?? [];
    list.push({ collection: bucket.collection, pattern: bucket.pattern });
    recordParents[bucket.parent] = list;
  }
  for (const list of Object.values(recordParents)) {
    list.sort((a, b) => {
      if (a.collection === "pages") return -1;
      if (b.collection === "pages") return 1;
      return a.collection.localeCompare(b.collection);
    });
  }
  const routeCollections: { parents: Record<string, Array<{ collection: string; pattern: string }>> } = { parents: {} };
  if (recordParents[""] !== undefined) routeCollections.parents[""] = recordParents[""];
  for (const parent of Object.keys(recordParents).filter((p) => p !== "").sort()) {
    routeCollections.parents[parent] = recordParents[parent] as Array<{ collection: string; pattern: string }>;
  }

  const mediaImages = offerMediaPlan(ctx);

  const outputs: Array<[string, string]> = [
    [path.join("seed", "seed.json"), JSON.stringify(setupSeed, null, 2) + "\n"],
    [path.join(".emdash", "seed.json"), JSON.stringify(fillSeed, null, 2) + "\n"],
    [path.join("src", "emdash", "static-routes.json"), JSON.stringify({ routes: staticRoutes }, null, 2) + "\n"],
    [path.join("src", "emdash", "route-collections.json"), JSON.stringify(routeCollections, null, 2) + "\n"],
    [path.join("src", "emdash", "worker-redirects.json"), JSON.stringify({ version: 1, rules: workerRules }, null, 2) + "\n"],
    [path.join("src", "emdash", "redirect-sources.json"), JSON.stringify({ version: 1, sources: redirectSourceRows }, null, 2) + "\n"],
    [path.join(".emdash", "media-plan.json"), JSON.stringify({ version: 1, images: mediaImages }, null, 2) + "\n"],
    [path.join(".emdash", "seo-plan.json"), JSON.stringify({ version: 1, entries: [...ctx.seo.entries()].map(([key, seo]) => {
      const sep = key.indexOf("/");
      return { collection: key.slice(0, sep), slug: key.slice(sep + 1), seo };
    }) }, null, 2) + "\n"],
  ];
  for (const [rel, text] of outputs) {
    const abs = path.join(projectDir, rel);
    await mkdir(path.dirname(abs), { recursive: true });
    await writeFile(abs, text);
    written.push(rel);
  }

  for (const rel of [path.join("seed", "seed.json"), path.join(".emdash", "seed.json")]) {
    const proc = Bun.spawnSync([process.execPath, "x", "emdash", "seed", "--validate", rel], {
      cwd: projectDir,
      stdout: "pipe",
      stderr: "pipe",
    });
    const out = proc.stdout.toString() + "\n" + proc.stderr.toString();
    if (proc.exitCode !== 0) {
      throw new CodedError("SEED_VALIDATE_FAILED", rel + " rejected by emdash seed --validate: " + out.slice(-800));
    }
  }

  for (const rel of written.sort()) console.log("wrote: " + rel);
  console.log("collections: " + collections.map((c) => c["slug"]).join(","));
  console.log("build-seed: ok");
}

/** The src/data/<family>/ segment of a page-map data file, or null when it names no family. */
function dataFamily(dataFile: string): string | null {
  const parts = dataFile.split("/");
  if (parts[0] !== "src" || parts[1] !== "data" || parts.length < 3) return null;
  return parts[2] as string;
}

function loadTemplateSections(mapsDir: string, name: string): CompositionSection[] {
  const raw = JSON.parse(readFileSync(path.join(mapsDir, "templates", name + ".json"), "utf8")) as {
    contentArea?: { sections?: CompositionSection[] };
  };
  return raw.contentArea?.sections ?? [];
}

try {
  await recordStep("build-seed", main);
} catch (error) {
  if (error instanceof CodedError) {
    console.error(error.message);
    process.exit(error.code === "USAGE" ? 2 : 1);
  }
  const message = error instanceof Error ? error.message : String(error);
  if (/^[A-Z][A-Z0-9_]*:/.test(message)) {
    console.error(message);
    process.exit(1);
  }
  console.error("BUILD_SEED_FAILED: " + message);
  process.exit(1);
}
