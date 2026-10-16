/**
 * Section roles to EmDash collection schema (pure).
 * Grouped collections (offers) get prefixed block types so each offer
 * keeps its own blocks. Ungrouped collections share unprefixed blocks.
 * Hero rows (blockType null) become collection fields, not block types.
 * Every slug passes through toSchemaSlug. Field camelCase becomes snake
 * before validation. Markdown flags drive Portable Text conversion in
 * build-seed and are not stored in the schema.
 */

import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import { humanizeLabel, type LabelCatalog } from "./labels";

export type { LabelCatalog };

const HERE = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const KIT_BLOCK_MAP = path.join(HERE, "..", "..", "..", "dev-build-astro", "kit", "emdash", "block-map.json");
const PROJECT_BLOCK_MAP = "block-map.project.json";

export class BlockMapError extends Error {
  readonly code = "BLOCK_MAP_INVALID";
  constructor(detail: string) {
    super("BLOCK_MAP_INVALID: " + detail);
    this.name = "BlockMapError";
  }
}

export interface SectionSpec {
  id: string;
  role: string;
}

export interface BlockMapSubField {
  name: string;
  type: "text" | "string" | "image";
  required: boolean;
  markdown?: true;
}

export interface BlockMapField {
  name: string;
  type: "text" | "string" | "image" | "repeater";
  required: boolean;
  markdown?: true;
  items?: BlockMapSubField[];
}

export interface BlockMapRow {
  role: string;
  blockType: string | null;
  pageFields: string[] | null;
  fields: BlockMapField[];
}

export interface SchemaField {
  slug: string;
  label: string;
  type: string;
  required?: boolean;
  validation?: {
    subFields?: SchemaField[];
    allowedTypes?: string[];
  };
}

export interface CollectionPlan {
  slug: string;
  label: string;
  urlPattern: string | null;
  group: string | null;
  supports: string[];
}

export interface BlockTypePlan {
  slug: string;
  label: string;
  fields: SchemaField[];
}

export interface CollectionSchemaPlan {
  collection: CollectionPlan;
  blockTypes: BlockTypePlan[];
  fields: SchemaField[];
}

export interface MapSectionsInput {  collection: string;
  urlPattern: string | null;
  group: string | null;
  sections: readonly SectionSpec[];
  blockMap: readonly BlockMapRow[];
  labels: LabelCatalog;
}

interface RawRow {
  role?: unknown;
  blockType?: unknown;
  pageFields?: unknown;
  fields?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readProjectRow(raw: RawRow, file: string, index: number): BlockMapRow {
  const label = "row " + String(index + 1) + (typeof raw.role === "string" ? " " + JSON.stringify(raw.role) : "");
  const fail = (problem: string): never => {
    throw new BlockMapError(file + ": " + label + " " + problem);
  };
  if (typeof raw.role !== "string" || raw.role.length === 0) fail("has no role");
  if (raw.blockType === null || raw.blockType === undefined) fail("blockType is null; project rows add block types only");
  if (typeof raw.blockType !== "string") fail("blockType is not a string");
  if (raw.pageFields !== null && raw.pageFields !== undefined && !Array.isArray(raw.pageFields)) fail("pageFields is not an array or null");
  if (!Array.isArray(raw.fields)) fail("fields is not an array");
  for (const field of raw.fields) {
    if (!isRecord(field) || typeof field.name !== "string") fail("a field has no name");
    if (field.type !== "text" && field.type !== "string" && field.type !== "image" && field.type !== "repeater") {
      fail("field " + JSON.stringify(field.name) + " has an unknown type " + JSON.stringify(field.type));
    }
    if (field.type === "repeater" && field.items !== undefined && !Array.isArray(field.items)) {
      fail("repeater " + JSON.stringify(field.name) + " items is not an array");
    }
  }
  return {
    role: raw.role as string,
    blockType: raw.blockType as string,
    pageFields: (raw.pageFields === undefined ? null : raw.pageFields) as string[] | null,
    fields: raw.fields as BlockMapField[],
  };
}

/**
 * Kit rows plus <compositionMaps>/block-map.project.json when present. Project
 * rows are additions only: a kit role, a block slug colliding after
 * toSchemaSlug, duplicate project roles, a null blockType or a malformed row
 * refuses the whole load before any caller writes. Merged roles are unique, so
 * mapSectionsToSchema's last-row-wins build stays safe.
 */
export function loadMergedBlockMap(compositionMaps: string): BlockMapRow[] {
  const kitRows = JSON.parse(readFileSync(KIT_BLOCK_MAP, "utf8")) as BlockMapRow[];
  const projectFile = path.join(path.resolve(compositionMaps), PROJECT_BLOCK_MAP);
  if (!existsSync(projectFile)) return kitRows;
  const file = projectFile.split(path.sep).join("/");
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(projectFile, "utf8"));
  } catch (error) {
    throw new BlockMapError(file + " is not valid JSON: " + (error instanceof Error ? error.message : String(error)));
  }
  if (!Array.isArray(parsed)) throw new BlockMapError(file + " must be an array of block map rows");

  const kitRoles = new Set(kitRows.map((row) => row.role));
  const projectRoles = new Set<string>();
  const seenSlugs = new Map<string, string>();
  for (const row of kitRows) {
    if (row.blockType !== null) seenSlugs.set(toSchemaSlug(row.blockType), "kit block-map.json row " + JSON.stringify(row.role));
  }

  const rows: BlockMapRow[] = [];
  parsed.forEach((raw: unknown, index: number): void => {
    if (!isRecord(raw)) throw new BlockMapError(file + ": row " + String(index + 1) + " is not an object");
    const row = readProjectRow(raw, file, index);
    if (kitRoles.has(row.role)) {
      throw new BlockMapError(file + ": role " + JSON.stringify(row.role) + " reuses a kit role from block-map.json; project rows add roles only");
    }
    if (projectRoles.has(row.role)) {
      throw new BlockMapError(file + ": role " + JSON.stringify(row.role) + " appears twice in the project rows");
    }
    let slug: string;
    try {
      slug = toSchemaSlug(row.blockType as string);
    } catch (error) {
      throw new BlockMapError(file + ": row " + JSON.stringify(row.role) + " blockType " + JSON.stringify(row.blockType) + " has no valid schema slug: " + (error instanceof Error ? error.message : String(error)));
    }
    const prior = seenSlugs.get(slug);
    if (prior !== undefined) {
      throw new BlockMapError(file + ": row " + JSON.stringify(row.role) + " blockType " + JSON.stringify(row.blockType) + " collides with " + prior + " after toSchemaSlug (" + slug + ")");
    }
    projectRoles.add(row.role);
    seenSlugs.set(slug, "project row " + JSON.stringify(row.role));
    rows.push(row);
  });
  return [...kitRows, ...rows];
}

function toFieldSlug(name: string): string {
  const snake = name.replace(/[A-Z]/g, function (c: string): string {
    return "_" + c.toLowerCase();
  });
  return toSchemaSlug(snake);
}

function fieldLabel(labels: LabelCatalog, name: string, slug: string): string {
  const direct = labels[name];
  if (direct !== undefined) return direct;
  const bySlug = labels[slug];
  if (bySlug !== undefined) return bySlug;
  return humanizeLabel(name);
}

function toSchemaSubField(item: BlockMapSubField, labels: LabelCatalog): SchemaField {
  const slug = toFieldSlug(item.name);
  const field: SchemaField = {
    slug: slug,
    label: fieldLabel(labels, item.name, slug),
    type: item.type,
  };
  if (item.required) field.required = true;
  return field;
}

function toSchemaField(field: BlockMapField, labels: LabelCatalog): SchemaField {
  const slug = toFieldSlug(field.name);
  const out: SchemaField = {
    slug: slug,
    label: fieldLabel(labels, field.name, slug),
    type: field.type,
  };
  if (field.required) out.required = true;
  if (field.type === "repeater") {
    const items = field.items === undefined ? [] : field.items;
    out.validation = {
      subFields: items.map(function (item: BlockMapSubField): SchemaField {
        return toSchemaSubField(item, labels);
      }),
    };
  }
  return out;
}

export function mapSectionsToSchema(input: MapSectionsInput): CollectionSchemaPlan {
  const collectionSlug = toSchemaSlug(input.collection);
  const collectionLabel = input.labels[input.collection] === undefined
    ? humanizeLabel(input.collection)
    : input.labels[input.collection] as string;
  const supports = input.urlPattern === null ? [] : ["seo"];

  const rows = new Map<string, BlockMapRow>();
  for (const row of input.blockMap) {
    rows.set(row.role, row);
  }

  const blockTypes: BlockTypePlan[] = [];
  const seenBlocks = new Set<string>();
  const collectionFields: SchemaField[] = [];
  const seenFields = new Set<string>();

  for (const section of input.sections) {
    const row = rows.get(section.role);
    if (row === undefined) {
      throw new Error("ROLE_UNMAPPED: role " + JSON.stringify(section.role) + " has no block map row");
    }
    if (row.blockType === null) {
      for (const field of row.fields) {
        const mapped = toSchemaField(field, input.labels);
        if (seenFields.has(mapped.slug)) continue;
        seenFields.add(mapped.slug);
        collectionFields.push(mapped);
      }
      continue;
    }
    const base = toSchemaSlug(row.blockType);
    const slug = input.group === null ? base : collectionSlug + "_" + base;
    if (seenBlocks.has(slug)) continue;
    seenBlocks.add(slug);
    const label = input.labels[row.role] === undefined
      ? (input.labels[row.blockType] === undefined ? humanizeLabel(row.role) : input.labels[row.blockType] as string)
      : input.labels[row.role] as string;
    blockTypes.push({
      slug: slug,
      label: label,
      fields: row.fields.map(function (field: BlockMapField): SchemaField {
        return toSchemaField(field, input.labels);
      }),
    });
  }

  if (blockTypes.length > 0) {
    const allowed = blockTypes.map(function (b: BlockTypePlan): string {
      return b.slug;
    });
    const blocksLabel = input.labels["blocks"] === undefined ? "Blocks" : input.labels["blocks"] as string;
    collectionFields.push({
      slug: "blocks",
      label: blocksLabel,
      type: "blocks",
      validation: { allowedTypes: allowed },
    });
  }

  return {
    collection: {
      slug: collectionSlug,
      label: collectionLabel,
      urlPattern: input.urlPattern,
      group: input.group,
      supports: supports,
    },
    blockTypes: blockTypes,
    fields: collectionFields,
  };
}
