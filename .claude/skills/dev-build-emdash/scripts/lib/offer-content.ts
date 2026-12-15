/**
 * offer-content.ts -- one owner for the offer content mapping used by
 * build-seed (first-offer conversion) and add-offer: the offer's schema plan,
 * its entry data from src/offers/<slug>/data/pages/<slug>.json plus its
 * composition, and the media plan list. The page-entry mapping also serves
 * pages and template families, so build-seed calls it for those too.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import { humanizeLabel, type LabelCatalog } from "./labels";
import {
  mapSectionsToSchema,
  type BlockMapField,
  type BlockMapRow,
  type CollectionSchemaPlan,
  type SectionSpec,
} from "./block-mapping";
import { IMAGE_SIZE_BUDGET } from "./compare";
import { assertMarkdownRoundTrip } from "./markdown-roundtrip";

const { consumerId } = createRequire(import.meta.url)(
  "../../../dev-build-astro/scripts/lib/composition/content-authority.js",
) as {
  consumerId: (
    section: CompositionSection,
    normalized: { kind: "canonical"; dataset: CompositionSection["dataSource"] },
  ) => string;
};
const { pageRouteSlug } = createRequire(import.meta.url)(
  "../../../dev-build-astro/scripts/lib/navigation/index.js",
) as { pageRouteSlug: (href: string) => string };

export class CodedError extends Error {
  readonly code: string;
  constructor(code: string, detail: string) {
    super(code + ": " + detail);
    this.name = "CodedError";
    this.code = code;
  }
}

const OFFER_GROUP = "Offers";

export interface CompositionSection {
  order?: number;
  component?: string;
  shape?: string;
  content_source?: string | string[];
  content_mapping?: string | string[];
  consumer?: string;
  conditional?: boolean;
  binding?: { consumer_id?: string };
  dataSource?: { kind?: string; source?: string; projection?: string; variant?: string };
}

function singleSource(value: string | string[] | undefined): string | null {
  if (typeof value === "string") return value.length > 0 ? value : null;
  if (Array.isArray(value) && value.length === 1 && typeof value[0] === "string" && value[0].length > 0) return value[0];
  return null;
}

/** The one data key a section reads: binding, then consumer, then a single declared source. The role is never a key. */
function sectionDataKey(section: CompositionSection): string | null {
  const bound = section.binding?.consumer_id;
  if (typeof bound === "string" && bound.length > 0) return bound;
  if (typeof section.consumer === "string" && section.consumer.length > 0) return section.consumer;
  return singleSource(section.content_source) ?? singleSource(section.content_mapping);
}

/** The single declared writer source, for slice-key prefixes; a list counts only when it holds one source. */
function declaredSource(section: CompositionSection): string | null {
  return singleSource(section.content_source) ?? singleSource(section.content_mapping);
}

/** The projection of a dataSource section, or null when the section reads page data. */
export function dataSourceProjection(section: CompositionSection): string | null {
  if (section.dataSource === undefined || section.dataSource === null) return null;
  return typeof section.dataSource.projection === "string" && section.dataSource.projection.length > 0 ? section.dataSource.projection : "unknown";
}

/** The one supported dataSource pair: `related-links` fed by `related-page-routes`. */
export function isSupportedDataSourcePair(role: string, projection: string): boolean {
  return role === "related-links" && projection === "related-page-routes";
}

function isRecordValue(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export interface CustomComposition {
  page: string;
  pageType?: string;
  title?: string;
  sections: CompositionSection[];
}

export interface MediaImage {
  source: string;
  bytes: number;
  sha1: string;
  alt: string | null;
  usages: string[];
}

function toFieldSlug(name: string): string {
  return toSchemaSlug(name.replace(/[A-Z]/g, (c: string): string => "_" + c.toLowerCase()));
}

export function sectionRole(section: CompositionSection, file: string): string {
  if (typeof section.shape !== "string" || section.shape.length === 0) {
    throw new CodedError("COMPOSITION_INVALID", file + " section needs a shape role");
  }
  return section.shape;
}

export interface Boundary {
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

export interface ContentContext {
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

/**
 * Packs a child-listing section's nested `groups[].items[]` into flat
 * `groups` repeater rows for storage (EmDash repeaters cannot nest): each
 * group's heading rides on its first row only, continuations carry no
 * `heading` key. Keyed on the row role; project rows cannot reuse a kit
 * role, so no project repeater of this shape is rewritten. Runs before
 * mapRepeaterItems so every packed leaf passes the same per-leaf checks.
 */
function packChildListingGroups(raw: unknown, where: string): unknown[] {
  if (!Array.isArray(raw)) return raw as unknown[];
  return raw.flatMap((group: unknown, groupIndex: number): unknown[] => {
    if (typeof group !== "object" || group === null || Array.isArray(group)) {
      throw new CodedError("CONTENT_SHAPE_INVALID", where + " repeater groups[" + String(groupIndex) + "] is not an object");
    }
    const record = group as Record<string, unknown>;
    if (!Array.isArray(record["items"])) {
      throw new CodedError("CONTENT_SHAPE_INVALID", where + " repeater groups[" + String(groupIndex) + "].items is not an array");
    }
    return (record["items"] as unknown[]).map((item: unknown, itemIndex: number): unknown => {
      if (typeof item !== "object" || item === null || Array.isArray(item)) return item;
      const heading = itemIndex === 0 ? record["heading"] : undefined;
      return heading === undefined ? item : { heading, ...(item as Record<string, unknown>) };
    });
  });
}

function mapRowFields(ctx: ContentContext, row: BlockMapRow, data: Record<string, unknown>, where: string): Record<string, unknown> {
  const packed =
    row.role === "child-listing" && data["groups"] !== undefined
      ? { ...data, groups: packChildListingGroups(data["groups"], where) }
      : data;
  const out: Record<string, unknown> = {};
  for (const field of row.fields) {
    const raw = packed[field.name];
    if (raw === undefined) continue;
    const key = toFieldSlug(field.name);
    const at = where + "." + field.name;
    if (field.type === "repeater") {
      out[key] = mapRepeaterItems(ctx, field, raw, where);
    } else if (typeof raw === "string") {
      checkMetadataBoundary(raw, at, ctx.boundary);
      if (field.markdown === true) assertMarkdownRoundTrip(raw, at);
      if (field.type === "image") {
        const altRaw = packed[field.name + "_alt"];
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

/** Every non-empty string value under a key ending in `href` (any case), at any depth, in traversal order. */
function hrefValues(value: unknown, out: string[]): void {
  if (Array.isArray(value)) {
    for (const item of value) hrefValues(item, out);
    return;
  }
  if (!isRecordValue(value)) return;
  for (const [key, entry] of Object.entries(value)) {
    if (key.toLowerCase().endsWith("href") && typeof entry === "string" && entry.length > 0) {
      out.push(entry);
    } else {
      hrefValues(entry, out);
    }
  }
}

/** Stops when a static link was dropped by field mapping, counting repeats. */
function assertNoLostLink(raw: unknown, mapped: Record<string, unknown>, file: string, slug: string, sectionKey: string): void {
  const mappedHrefs: string[] = [];
  hrefValues(mapped, mappedHrefs);
  const counts = new Map<string, number>();
  for (const href of mappedHrefs) counts.set(href, (counts.get(href) ?? 0) + 1);
  const rawHrefs: string[] = [];
  hrefValues(raw, rawHrefs);
  for (const href of rawHrefs) {
    const remaining = counts.get(href) ?? 0;
    if (remaining > 0) {
      counts.set(href, remaining - 1);
      continue;
    }
    throw new CodedError(
      "SECTION_LINK_LOST",
      file + " page " + slug + " section " + sectionKey + " link " + JSON.stringify(href) + " is not in the mapped fields",
    );
  }
}

const RELATED_PAGE_ROUTES_FIELDS = ["id", "slug", "label", "href"] as const;

/** The route's related-page-routes dataset rows, checked row by row. */
function readRelatedPageRoutes(
  ctx: ContentContext,
  file: string,
  slug: string,
  pageRoute: string | null,
  offerSlug: string | null,
): Array<Record<string, unknown>> {
  const where = file + " page " + slug + " role related-links dataSource projection related-page-routes";
  if (pageRoute === null) {
    throw new CodedError("RELATED_PAGE_ROUTES_INVALID", where + " has no page route, so its dataset file cannot be found");
  }
  const relDir = offerSlug === null ? "src/data/shared" : "src/offers/" + offerSlug + "/data";
  const rel = relDir + "/related-page-routes--" + pageRouteSlug(pageRoute) + ".json";
  const fail = (reason: string): CodedError =>
    new CodedError("RELATED_PAGE_ROUTES_INVALID", where + " dataset " + rel + " " + reason);
  const abs = path.join(ctx.projectDir, ...rel.split("/"));
  if (!existsSync(abs)) throw fail("is missing");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(abs, "utf8")) as unknown;
  } catch (error) {
    throw fail("is unreadable: " + (error instanceof Error ? error.message : String(error)));
  }
  if (!Array.isArray(parsed) || parsed.length === 0) throw fail("is not a non-empty array");
  for (const [index, row] of parsed.entries()) {
    if (!isRecordValue(row)) throw fail("row " + String(index) + " is not an object");
    for (const field of RELATED_PAGE_ROUTES_FIELDS) {
      if (typeof row[field] !== "string") throw fail("row " + String(index) + " " + field + " is not a string");
    }
    if (row["isFeatured"] !== undefined && typeof row["isFeatured"] !== "boolean") {
      throw fail("row " + String(index) + " isFeatured is not a boolean");
    }
  }
  return parsed as Array<Record<string, unknown>>;
}

const DATA_SOURCE_STRUCTURAL_KEYS = new Set([
  "order",
  "component",
  "shape",
  "content_source",
  "content_mapping",
  "consumer",
  "conditional",
  "binding",
  "dataSource",
]);

/** A dataSource section's literal framing props: every key that is not composition structure. */
function dataSourceFraming(section: CompositionSection): Record<string, unknown> {
  const framing: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(section)) {
    if (!DATA_SOURCE_STRUCTURAL_KEYS.has(key)) framing[key] = value;
  }
  return framing;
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
function seoFor(data: Record<string, unknown>, noIndex: boolean): Record<string, unknown> | null {
  const meta = data["meta"];
  const metaRecord =
    typeof meta === "object" && meta !== null && !Array.isArray(meta)
      ? (meta as Record<string, unknown>)
      : {};
  const seo: Record<string, unknown> = {};
  if (typeof metaRecord.title === "string" && metaRecord.title.length > 0) seo.title = metaRecord.title;
  if (typeof metaRecord.description === "string" && metaRecord.description.length > 0) seo.description = metaRecord.description;
  if (noIndex) seo.noIndex = true;
  return Object.keys(seo).length === 0 ? null : seo;
}


export interface BuiltEntry {
  id: string;
  slug: string;
  data: Record<string, unknown>;
}

export function buildPageEntry(
  ctx: ContentContext,
  plan: CollectionSchemaPlan,
  sections: CompositionSection[],
  data: Record<string, unknown>,
  dataSections: Record<string, unknown>,
  slug: string,
  file: string,
  kind: string | null,
  storageCollection: string,
  noIndex: boolean,
  pageRoute: string | null = null,
  offerSlug: string | null = null,
): BuiltEntry {
  const heroRow = ctx.rows.get("hero");
  const heroSection = sections.find((s) => sectionRole(s, file) === "hero");
  let heroData: Record<string, unknown> | null = null;
  const fields: Record<string, unknown> = {};
  const claimedKeys = new Set<string>();
  for (const section of sections) {
    const claimed = sectionDataKey(section);
    if (claimed !== null) claimedKeys.add(claimed);
  }
  if (heroSection !== undefined) {
    const heroProjection = dataSourceProjection(heroSection);
    if (heroProjection !== null) {
      throw new CodedError("DATASOURCE_SECTION_REFUSED", file + " page " + slug + " role hero dataSource projection " + heroProjection + " is refused: a dataSource section never reads page section data");
    }
    const heroKey = sectionDataKey(heroSection);
    if (heroKey === null) {
      throw new CodedError("SECTION_ID_MISSING", file + " page " + slug + " role hero section has no resolvable id (binding.consumer_id, consumer, or a single content_source/content_mapping)");
    }
    const heroRaw = dataSections[heroKey];
    if (heroRaw === undefined) {
      throw new CodedError("SECTION_DATA_MISSING", file + " page " + slug + " role hero section data missing for key " + heroKey);
    }
    if (!isRecordValue(heroRaw)) {
      throw new CodedError("SECTION_DATA_MISSING", file + " page " + slug + " role hero section data for key " + heroKey + " is not an object");
    }
    if (heroRow !== undefined) {
      heroData = heroRaw;
      const mappedHero = mapRowFields(ctx, heroRow, heroData, plan.collection.slug + "/" + slug + ".hero");
      assertNoLostLink(heroData, mappedHero, file, slug, heroKey);
      Object.assign(fields, mappedHero);
    }
  }
  const blocks: Record<string, unknown>[] = [];
  for (const section of sections) {
    const role = sectionRole(section, file);
    if (role === "hero") continue;
    const row = ctx.rows.get(role);
    if (row === undefined) throw new CodedError("ROLE_UNMAPPED", file + " role " + JSON.stringify(role) + " has no block map row");
    const projection = dataSourceProjection(section);
    if (projection !== null && !isSupportedDataSourcePair(role, projection)) {
      throw new CodedError("DATASOURCE_SECTION_REFUSED", file + " page " + slug + " role " + role + " dataSource projection " + projection + " is refused: a dataSource section never reads page section data");
    }
    const slugFor = blockSlugFor(plan.collection.slug, plan.collection.group, row);
    if (slugFor === null) continue;
    if (projection !== null) {
      const bound = section.binding?.consumer_id;
      const key =
        typeof bound === "string" && bound.length > 0
          ? bound
          : consumerId(section, { kind: "canonical", dataset: section.dataSource });
      if (key === "hero") {
        throw new CodedError("SECTION_ID_INVALID", file + " page " + slug + " role " + role + " section id hero is invalid for a block: hero addresses the page fields");
      }
      const items = readRelatedPageRoutes(ctx, file, slug, pageRoute, offerSlug);
      const raw = { ...dataSourceFraming(section), items };
      const mapped = mapRowFields(ctx, row, raw, plan.collection.slug + "/" + slug + "." + key);
      assertNoLostLink(raw, mapped, file, slug, key);
      blocks.push({ _key: key, _type: slugFor, ...mapped });
      continue;
    }
    const key = sectionDataKey(section);
    if (key === null) {
      if (section.conditional === true) continue;
      throw new CodedError("SECTION_ID_MISSING", file + " page " + slug + " role " + role + " section has no resolvable id (binding.consumer_id, consumer, or a single content_source/content_mapping)");
    }
    if (key === "hero") {
      throw new CodedError("SECTION_ID_INVALID", file + " page " + slug + " role " + role + " section id hero is invalid for a block: hero addresses the page fields");
    }
    const raw = dataSections[key];
    if (raw === undefined) {
      if (section.conditional === true) {
        const source = declaredSource(section);
        const sliceKey = source === null ? undefined : Object.keys(dataSections).find((candidate) => candidate.startsWith(source + "--") && candidate !== key && !claimedKeys.has(candidate));
        if (sliceKey !== undefined) {
          throw new CodedError("SECTION_DATA_MISSING", file + " page " + slug + " role " + role + " section data missing for key " + key + " and unclaimed slice key " + sliceKey + " is present");
        }
        continue;
      }
      throw new CodedError("SECTION_DATA_MISSING", file + " page " + slug + " role " + role + " section data missing for key " + key);
    }
    if (!isRecordValue(raw)) {
      throw new CodedError("SECTION_DATA_MISSING", file + " page " + slug + " role " + role + " section data for key " + key + " is not an object");
    }
    const mapped = mapRowFields(ctx, row, raw, plan.collection.slug + "/" + slug + "." + key);
    assertNoLostLink(raw, mapped, file, slug, key);
    blocks.push({ _key: key, _type: slugFor, ...mapped });
  }
  const title = heroTitle(data, heroData, slug);
  if (typeof title === "string") checkMetadataBoundary(title, plan.collection.slug + "/" + slug + ".title", ctx.boundary);
  const seo = seoFor(data, noIndex);
  if (seo !== null) ctx.seo.set(storageCollection + "/" + slug, seo);
  return {
    id: storageCollection + ":" + slug,
    slug,
    data: { title, ...fields, ...(kind === null ? {} : { kind }), blocks },
  };
}

/** Entry-map records for live blocks: each block pairs with its own `_key`; a block without a string `_key` stops instead of guessing a pair. */
export function entryMapBlocks(blocks: readonly unknown[]): Array<{ key: string; section_id: string }> {
  return blocks.map((block: unknown, index: number): { key: string; section_id: string } => {
    if (!isRecordValue(block) || typeof block["_key"] !== "string" || (block["_key"] as string).length === 0) {
      throw new CodedError("SECTION_KEY_MISSING", "entry-map block at index " + String(index) + " has no string _key");
    }
    const key = block["_key"] as string;
    return { key, section_id: key };
  });
}

export interface OfferCollectionInput {
  offerSlug: string;
  sections: readonly SectionSpec[];
  blockMap: readonly BlockMapRow[];
  labels: LabelCatalog;
}

export function planOfferCollection(input: OfferCollectionInput): CollectionSchemaPlan {
  return mapSectionsToSchema({
    collection: input.offerSlug,
    urlPattern: "/" + input.offerSlug,
    group: OFFER_GROUP,
    sections: input.sections,
    blockMap: input.blockMap,
    labels: input.labels,
  });
}

export interface OfferEntryInput {
  ctx: ContentContext;
  plan: CollectionSchemaPlan;
  offerSlug: string;
  sections: CompositionSection[];
  /** Composition file label used in error messages, e.g. "custom/spring-sale.json". */
  file: string;
  /** Robots noindex read from the offer page's static HTML; absent in add-offer (no static read there). */
  noIndex?: boolean;
}

export function buildOfferEntry(input: OfferEntryInput): BuiltEntry {
  const offerDataPath = path.join(input.ctx.projectDir, "src", "offers", input.offerSlug, "data", "pages", input.offerSlug + ".json");
  if (!existsSync(offerDataPath)) {
    throw new CodedError("OFFER_DATA_MISSING", "missing offer data " + path.relative(input.ctx.projectDir, offerDataPath));
  }
  const doc = JSON.parse(readFileSync(offerDataPath, "utf8")) as Record<string, unknown>;
  const dataSections = (doc["sections"] ?? {}) as Record<string, unknown>;
  return buildPageEntry(input.ctx, input.plan, input.sections, doc, dataSections, input.offerSlug, input.file, null, input.plan.collection.slug, input.noIndex ?? false, "/" + input.offerSlug, input.offerSlug);
}

export function offerMediaPlan(ctx: ContentContext): MediaImage[] {
  const mediaImages = [...ctx.media.values()].sort((a, b) => (a.source < b.source ? -1 : 1));
  for (const image of mediaImages) image.usages.sort();
  return mediaImages;
}
