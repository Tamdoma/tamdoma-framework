/**
 * offer-content.ts -- one owner for the offer content mapping used by
 * build-seed (first-offer conversion) and add-offer: the offer's schema plan,
 * its entry data from src/offers/<slug>/data/pages/<slug>.json plus its
 * composition, and the media plan list. The page-entry mapping also serves
 * pages and template families, so build-seed calls it for those too.
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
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
  content_source?: string;
  content_mapping?: string;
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
  const seo = seoFor(data, noIndex);
  if (seo !== null) ctx.seo.set(storageCollection + "/" + slug, seo);
  return {
    id: storageCollection + ":" + slug,
    slug,
    data: { title, ...fields, ...(kind === null ? {} : { kind }), blocks },
  };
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
  return buildPageEntry(input.ctx, input.plan, input.sections, doc, dataSections, input.offerSlug, input.file, null, input.plan.collection.slug, input.noIndex ?? false);
}

export function offerMediaPlan(ctx: ContentContext): MediaImage[] {
  const mediaImages = [...ctx.media.values()].sort((a, b) => (a.source < b.source ? -1 : 1));
  for (const image of mediaImages) image.usages.sort();
  return mediaImages;
}
