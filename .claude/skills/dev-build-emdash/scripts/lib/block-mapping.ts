/**
 * Section roles to EmDash collection schema (pure).
 * Grouped collections (offers) get prefixed block types so each offer
 * keeps its own blocks. Ungrouped collections share unprefixed blocks.
 * Hero rows (blockType null) become collection fields, not block types.
 * Every slug passes through toSchemaSlug. Field camelCase becomes snake
 * before validation. Markdown flags drive Portable Text conversion in
 * build-seed and are not stored in the schema.
 */

import { toSchemaSlug } from "../../../dev-build-astro/kit/emdash/schema-slug";
import { humanizeLabel, type LabelCatalog } from "./labels";

export type { LabelCatalog };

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

export interface MapSectionsInput {
  collection: string;
  urlPattern: string | null;
  group: string | null;
  sections: readonly SectionSpec[];
  blockMap: readonly BlockMapRow[];
  labels: LabelCatalog;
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
