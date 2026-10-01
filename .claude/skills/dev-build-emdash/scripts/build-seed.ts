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
 * route->data_file; families from templates/<name>.json via
 * src/data/<name>/*.json; the offer entry from
 * src/offers/<slug>/data/pages/<slug>.json. Products and categories are
 * never included. Blog appears only with templates/blog.json.
 *
 * Failure codes: SEED_OPTION_NOT_STRING, IMAGE_TOO_LARGE,
 * IMAGE_FILE_MISSING, REDIRECT_LOOP, REDIRECT_CHAIN,
 * REDIRECT_DUPLICATE_SOURCE, LOSSY_MARKDOWN, METADATA_IN_CONTENT,
 * BLOCK_RENDERER_MISSING, ROLE_UNMAPPED. Anything else is BUILD_SEED_FAILED.
 */

import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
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
  mapSectionsToSchema,
  type BlockMapField,
  type BlockMapRow,
  type CollectionSchemaPlan,
  type SchemaField,
} from "./lib/block-mapping";
import { IMAGE_SIZE_BUDGET } from "./lib/compare";
import { splitRedirects, type RedirectEntry } from "./lib/redirect-split";
import { assertMarkdownRoundTrip } from "./lib/markdown-roundtrip";
import { recordStep } from "./lib/step-record";

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const SKILL_DIR = path.resolve(HERE, "..");
const KIT_EMDASH = path.join(SKILL_DIR, "..", "dev-build-astro", "kit", "emdash");
const METADATA_BOUNDARY_PATH = path.join(SKILL_DIR, "..", "_shared", "constants", "metadata-boundary.json");

const SEED_SCHEMA = "https://emdash.dev/seed.schema.json";
const SITE_ENTRY_ID = "site:main";
const OFFER_GROUP = "Offers";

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

interface CompositionSection {
  order?: number;
  component?: string;
  shape?: string;
  content_source?: string;
  content_mapping?: string;
}

interface CustomComposition {
  page: string;
  pageType?: string;
  title?: string;
  sections: CompositionSection[];
}

interface TemplateComposition {
  templateType: string;
  sections: CompositionSection[];
}

interface PageMapEntry {
  route?: string;
  data_file?: string | null;
}

interface MediaImage {
  source: string;
  bytes: number;
  sha1: string;
  alt: string | null;
  usages: string[];
}

interface SeedField {
  slug: string;
  label: string;
  type: string;
  required?: boolean;
  validation?: Record<string, unknown>;
}

function toFieldSlug(name: string): string {
  return toSchemaSlug(name.replace(/[A-Z]/g, (c: string): string => "_" + c.toLowerCase()));
}

function toCompImportName(component: string): string {
  return component.split(/[-_]/).map((part: string): string => part.slice(0, 1).toUpperCase() + part.slice(1)).join("");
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
  for (const dir of [path.join(projectDir, "dist-static"), path.join(projectDir, "dist")]) {
    if (!existsSync(dir)) continue;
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
    const hit = walk(dir);
    if (hit !== null) return hit;
  }
  return "en";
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

function loadCustomCompositions(dir: string): Array<{ file: string; comp: CustomComposition }> {
  const customDir = path.join(dir, "custom");
  if (!existsSync(customDir)) return [];
  return readdirSync(customDir).filter((f) => f.endsWith(".json")).sort().map((file) => {
    const comp = JSON.parse(readFileSync(path.join(customDir, file), "utf8")) as CustomComposition;
    if (typeof comp.page !== "string" || !Array.isArray(comp.sections)) {
      throw new CodedError("COMPOSITION_INVALID", "custom/" + file + " needs page string and sections array");
    }
    return { file, comp };
  });
}

function loadTemplateCompositions(dir: string): TemplateComposition[] {
  const templatesDir = path.join(dir, "templates");
  if (!existsSync(templatesDir)) return [];
  return readdirSync(templatesDir).filter((f) => f.endsWith(".json")).sort().map((file) => {
    const raw = JSON.parse(readFileSync(path.join(templatesDir, file), "utf8")) as {
      templateType?: string;
      contentArea?: { sections?: CompositionSection[] };
    };
    if (typeof raw.templateType !== "string" || !Array.isArray(raw.contentArea?.sections)) {
      throw new CodedError("COMPOSITION_INVALID", "templates/" + file + " needs templateType and contentArea.sections");
    }
    return { templateType: raw.templateType, sections: raw.contentArea.sections as CompositionSection[] };
  });
}

function sectionRole(section: CompositionSection, file: string): string {
  if (typeof section.shape !== "string" || section.shape.length === 0) {
    throw new CodedError("COMPOSITION_INVALID", file + " section needs a shape role");
  }
  return section.shape;
}

function toSeedField(field: SchemaField): SeedField {
  const out: SeedField = { slug: field.slug, label: field.label, type: field.type };
  if (field.required === true) out.required = true;
  if (field.validation !== undefined) out.validation = field.validation as Record<string, unknown>;
  return out;
}

interface Boundary {
  delimiter: string;
  fallback_headings: string[];
}

function checkMetadataBoundary(value: string, where: string, boundary: Boundary): void {
  if (value.includes(boundary.delimiter)) {
    throw new CodedError("METADATA_IN_CONTENT", where + " holds text past the metadata boundary " + JSON.stringify(boundary.delimiter));
  }
  for (const heading of boundary.fallback_headings) {
    const pattern = new RegExp("^#{1,6}\\s+" + heading.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&") + "\\s*$", "m");
    if (pattern.test(value)) {
      throw new CodedError("METADATA_IN_CONTENT", where + " holds fallback metadata heading " + JSON.stringify(heading));
    }
  }
}

interface ContentContext {
  projectDir: string;
  rows: Map<string, BlockMapRow>;
  boundary: Boundary;
  media: Map<string, MediaImage>;
  /** "collection/slug" -> stored SEO record for fill-local's PUT body. */
  seo: Map<string, Record<string, unknown>>;
}

function trackImage(ctx: ContentContext, value: string, alt: string | null, where: string): void {
  const rel = value.startsWith("/") ? value.slice(1) : value;
  const abs = path.join(ctx.projectDir, "public", rel);
  if (!existsSync(abs) || !statSync(abs).isFile()) {
    throw new CodedError("IMAGE_FILE_MISSING", where + " references missing image public/" + rel);
  }
  const bytes = statSync(abs).size;
  if (bytes > IMAGE_SIZE_BUDGET) {
    throw new CodedError("IMAGE_TOO_LARGE", where + " image public/" + rel + " is " + String(bytes) + " bytes, over the 20 MB limit");
  }
  const sha1 = createHash("sha1").update(readFileSync(abs)).digest("hex");
  const key = "public/" + rel;
  const hit = ctx.media.get(key);
  if (hit === undefined) {
    ctx.media.set(key, { source: key, bytes, sha1, alt, usages: [where] });
  } else {
    hit.usages.push(where);
    if (hit.alt === null && alt !== null) hit.alt = alt;
  }
}

function mapRepeaterItems(ctx: ContentContext, field: BlockMapField, items: unknown, where: string): unknown[] {
  if (!Array.isArray(items)) {
    throw new CodedError("CONTENT_SHAPE_INVALID", where + " repeater " + field.name + " is not an array");
  }
  const subs = field.items ?? [];
  return items.map((item: unknown, index: number): unknown => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      throw new CodedError("CONTENT_SHAPE_INVALID", where + " repeater " + field.name + "[" + String(index) + "] is not an object");
    }
    const record = item as Record<string, unknown>;
    const out: Record<string, unknown> = {};
    for (const sub of subs) {
      const raw = record[sub.name];
      if (raw === undefined) continue;
      const key = toFieldSlug(sub.name);
      const at = where + "." + field.name + "[" + String(index) + "]." + sub.name;
      if (typeof raw === "string") {
        checkMetadataBoundary(raw, at, ctx.boundary);
        if (sub.markdown === true) assertMarkdownRoundTrip(raw, at);
        if (sub.type === "image") {
          const altRaw = record[sub.name + "_alt"];
          trackImage(ctx, raw, typeof altRaw === "string" ? altRaw : null, at);
        }
        out[key] = raw;
        if (sub.type === "image") {
          const altRaw = record[sub.name + "_alt"];
          if (typeof altRaw === "string") out[key + "_alt"] = altRaw;
        }
      } else {
        out[key] = raw;
      }
    }
    return out;
  });
}

function mapRowFields(ctx: ContentContext, row: BlockMapRow, data: Record<string, unknown>, where: string): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const field of row.fields) {
    const raw = data[field.name];
    if (raw === undefined) continue;
    const key = toFieldSlug(field.name);
    const at = where + "." + field.name;
    if (field.type === "repeater") {
      out[key] = mapRepeaterItems(ctx, field, raw, where);
    } else if (typeof raw === "string") {
      checkMetadataBoundary(raw, at, ctx.boundary);
      if (field.markdown === true) assertMarkdownRoundTrip(raw, at);
      if (field.type === "image") {
        const altRaw = data[field.name + "_alt"];
        trackImage(ctx, raw, typeof altRaw === "string" ? altRaw : null, at);
        if (typeof altRaw === "string") out[key + "_alt"] = altRaw;
      }
      out[key] = raw;
    } else {
      out[key] = raw;
    }
  }
  return out;
}

function blockSlugFor(collectionSlug: string, group: string | null, row: BlockMapRow): string | null {
  if (row.blockType === null) return null;
  const base = toSchemaSlug(row.blockType);
  return group === null ? base : collectionSlug + "_" + base;
}

function heroTitle(data: Record<string, unknown>, hero: Record<string, unknown> | null, slug: string): string {
  const heading = hero !== null && typeof hero["heading"] === "string" ? (hero["heading"] as string) : null;
  if (heading !== null && heading.length > 0) return heading;
  const meta = data["meta"] as { title?: unknown } | undefined;
  if (typeof meta?.title === "string" && meta.title.length > 0) return meta.title;
  return humanizeLabel(slug);
}

/**
 * Stored SEO record for one entry: meta.title/description map straight onto
 * EmDash's seo override fields. Canonical is intentionally absent: a stored
 * seo_canonical drops the entry from the kit sitemap whenever the build and
 * serve origins differ, and route files render the canonical through
 * getSeoMeta's siteUrl fallback instead.
 */
function seoFor(data: Record<string, unknown>): Record<string, unknown> | null {
  const meta = data["meta"];
  const metaRecord =
    typeof meta === "object" && meta !== null && !Array.isArray(meta)
      ? (meta as Record<string, unknown>)
      : {};
  const seo: Record<string, unknown> = {};
  if (typeof metaRecord.title === "string" && metaRecord.title.length > 0) seo.title = metaRecord.title;
  if (typeof metaRecord.description === "string" && metaRecord.description.length > 0) seo.description = metaRecord.description;
  return Object.keys(seo).length === 0 ? null : seo;
}

interface BuiltEntry {
  id: string;
  slug: string;
  data: Record<string, unknown>;
}

function buildPageEntry(
  ctx: ContentContext,
  plan: CollectionSchemaPlan,
  sections: CompositionSection[],
  data: Record<string, unknown>,
  dataSections: Record<string, unknown>,
  slug: string,
  file: string,
  kind: string | null,
): BuiltEntry {
  const heroRow = ctx.rows.get("hero");
  const heroSection = sections.find((s) => sectionRole(s, file) === "hero");
  let heroData: Record<string, unknown> | null = null;
  const fields: Record<string, unknown> = {};
  if (heroSection !== undefined && heroRow !== undefined) {
    const source = heroSection.content_source ?? heroSection.content_mapping ?? "hero";
    const raw = dataSections[source];
    if (typeof raw === "object" && raw !== null && !Array.isArray(raw)) {
      heroData = raw as Record<string, unknown>;
      Object.assign(fields, mapRowFields(ctx, heroRow, heroData, plan.collection.slug + "/" + slug + ".hero"));
    }
  }
  const blocks: Record<string, unknown>[] = [];
  let ordinal = 0;
  for (const section of sections) {
    const role = sectionRole(section, file);
    if (role === "hero") continue;
    const row = ctx.rows.get(role);
    if (row === undefined) throw new CodedError("ROLE_UNMAPPED", file + " role " + JSON.stringify(role) + " has no block map row");
    const slugFor = blockSlugFor(plan.collection.slug, plan.collection.group, row);
    if (slugFor === null) continue;
    const source = section.content_source ?? section.content_mapping ?? role;
    const raw = dataSections[source];
    if (raw === undefined) continue;
    if (typeof raw !== "object" || raw === null || Array.isArray(raw)) continue;
    ordinal++;
    blocks.push({
      _key: slugFor + "-" + slug + "-" + String(ordinal),
      _type: slugFor,
      ...mapRowFields(ctx, row, raw as Record<string, unknown>, plan.collection.slug + "/" + slug + "." + source),
    });
  }
  const title = heroTitle(data, heroData, slug);
  if (typeof title === "string") checkMetadataBoundary(title, plan.collection.slug + "/" + slug + ".title", ctx.boundary);
  const seo = seoFor(data);
  if (seo !== null) ctx.seo.set(plan.collection.slug + "/" + slug, seo);
  return {
    id: plan.collection.slug + ":" + slug,
    slug,
    data: { title, ...fields, ...(kind === null ? {} : { kind }), blocks },
  };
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

  const blockMap = JSON.parse(readFileSync(path.join(KIT_EMDASH, "block-map.json"), "utf8")) as BlockMapRow[];
  const rows = new Map<string, BlockMapRow>();
  for (const row of blockMap) rows.set(row.role, row);
  const boundary = JSON.parse(readFileSync(METADATA_BOUNDARY_PATH, "utf8")) as Boundary;
  const lang = detectLang(projectDir);
  const labels = loadLabelCatalog(lang);
  const ctx: ContentContext = { projectDir, rows, boundary, media: new Map(), seo: new Map() };

  const customs = loadCustomCompositions(mapsDir);
  const templates = loadTemplateCompositions(mapsDir);
  const offerPage = args.offerSlug === null ? null : "/" + args.offerSlug;
  const offerCustom = offerPage === null ? undefined : customs.find((c) => c.comp.page === offerPage);
  if (offerPage !== null && offerCustom === undefined) {
    throw new CodedError("OFFER_COMPOSITION_MISSING", "no custom composition for page " + offerPage);
  }
  const pageCustoms = customs.filter((c) => offerPage === null || c.comp.page !== offerPage);

  const pageMap = JSON.parse(readFileSync(path.join(projectDir, ".page-map.json"), "utf8")) as PageMapEntry[];
  const dataFileFor = new Map<string, string>();
  for (const entry of pageMap) {
    if (typeof entry.route === "string" && typeof entry.data_file === "string") dataFileFor.set(entry.route, entry.data_file);
  }

  const toSections = (sections: CompositionSection[], file: string): Array<{ id: string; role: string }> =>
    sections.map((s, i) => ({ id: file + ":" + String(i), role: sectionRole(s, file) }));

  const pageSections: Array<{ id: string; role: string }> = [];
  for (const { file, comp } of pageCustoms) pageSections.push(...toSections(comp.sections, "custom/" + file));
  const pagePlan = mapSectionsToSchema({ collection: "pages", urlPattern: "/{slug}", group: null, sections: pageSections, blockMap, labels });

  const familyPlans: Array<{ name: string; plan: CollectionSchemaPlan; file: string }> = [];
  for (const template of templates) {
    if (template.templateType === "products" || template.templateType === "categories") continue;
    const plan = mapSectionsToSchema({
      collection: template.templateType,
      urlPattern: "/" + template.templateType + "/{slug}",
      group: null,
      sections: toSections(template.sections, "templates/" + template.templateType + ".json"),
      blockMap,
      labels,
    });
    familyPlans.push({ name: template.templateType, plan, file: "templates/" + template.templateType + ".json" });
  }

  let offerPlan: CollectionSchemaPlan | null = null;
  if (args.offerSlug !== null && offerCustom !== undefined) {
    offerPlan = mapSectionsToSchema({
      collection: args.offerSlug,
      urlPattern: "/" + args.offerSlug,
      group: OFFER_GROUP,
      sections: toSections(offerCustom.comp.sections, "custom/" + offerCustom.file),
      blockMap,
      labels,
    });
  }

  const titleField: SeedField = { slug: "title", label: labelFor(labels, "title"), type: "string", required: true };
  const kindOptions: unknown[] = ["standardna", "odredišna"];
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
  collections.push(toCollection(pagePlan, singularFor("pages", pagePlan.collection.label, labels), [kindField]));
  for (const { name, plan } of familyPlans) collections.push(toCollection(plan, singularFor(name, plan.collection.label, labels), []));
  if (offerPlan !== null && args.offerSlug !== null) collections.push(toCollection(offerPlan, singularFor(args.offerSlug, offerPlan.collection.label, labels), []));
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
  const pageEntries: unknown[] = [];
  for (const { file, comp } of pageCustoms) {
    const slug = comp.page === "/" ? "home" : comp.page.slice(1);
    const doc = pageDataDocs.get(comp.page) as Record<string, unknown>;
    const dataSections = (doc["sections"] ?? {}) as Record<string, unknown>;
    const kindRaw = doc["kind"];
    const entry = buildPageEntry(ctx, pagePlan, comp.sections, doc, dataSections, slug, "custom/" + file, typeof kindRaw === "string" ? kindRaw : kindRaw === undefined ? "standardna" : "standardna");
    if (kindRaw !== undefined && typeof kindRaw !== "string") {
      (entry.data as Record<string, unknown>)["kind"] = kindRaw;
    }
    pageEntries.push({ id: entry.id, slug: entry.slug, status: "published", data: entry.data });
  }
  content["pages"] = pageEntries;

  for (const { name, plan, file } of familyPlans) {
    const dataDir = path.join(projectDir, "src", "data", name);
    const entries: unknown[] = [];
    if (existsSync(dataDir)) {
      for (const dataFile of readdirSync(dataDir).filter((f) => f.endsWith(".json")).sort()) {
        const slug = dataFile.slice(0, -5);
        const doc = JSON.parse(readFileSync(path.join(dataDir, dataFile), "utf8")) as Record<string, unknown>;
        const entry = buildPageEntry(ctx, plan, loadTemplateSections(mapsDir, name), doc, doc, slug, file, null);
        entries.push({ id: entry.id, slug: entry.slug, status: "published", data: entry.data });
      }
    }
    content[plan.collection.slug] = entries;
  }

  if (offerPlan !== null && args.offerSlug !== null) {
    const offerDataPath = path.join(projectDir, "src", "offers", args.offerSlug, "data", "pages", args.offerSlug + ".json");
    if (!existsSync(offerDataPath)) {
      throw new CodedError("OFFER_DATA_MISSING", "missing offer data " + path.relative(projectDir, offerDataPath));
    }
    const doc = JSON.parse(readFileSync(offerDataPath, "utf8")) as Record<string, unknown>;
    const dataSections = (doc["sections"] ?? {}) as Record<string, unknown>;
    const entry = buildPageEntry(ctx, offerPlan, (offerCustom as { comp: CustomComposition }).comp.sections, doc, dataSections, args.offerSlug, "custom/" + (offerCustom as { file: string }).file, null);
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
    for (const link of column.links ?? []) footerItems.push(toCustomItem(link.label ?? "", link.href ?? "#"));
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
    if (template.templateType === "products" || template.templateType === "categories") continue;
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
  for (const entry of pageMap) {
    if (typeof entry.route !== "string" || typeof entry.data_file !== "string") continue;
    if (entry.data_file.startsWith("src/data/products/") || entry.data_file.startsWith("src/data/categories/")) {
      staticRoutes.push(entry.route);
    }
  }

  const mediaImages = [...ctx.media.values()].sort((a, b) => (a.source < b.source ? -1 : 1));
  for (const image of mediaImages) image.usages.sort();

  const outputs: Array<[string, string]> = [
    [path.join("seed", "seed.json"), JSON.stringify(setupSeed, null, 2) + "\n"],
    [path.join(".emdash", "seed.json"), JSON.stringify(fillSeed, null, 2) + "\n"],
    [path.join("src", "emdash", "static-routes.json"), JSON.stringify({ routes: staticRoutes }, null, 2) + "\n"],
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
