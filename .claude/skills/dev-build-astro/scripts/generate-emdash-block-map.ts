#!/usr/bin/env bun
/**
 * generate-emdash-block-map.ts — writes kit/emdash/block-map.json from
 * SECTION_SHAPE_VOCABULARY (sole source) with one row per role.
 *
 * Usage:
 *   bun generate-emdash-block-map.ts          write the map
 *   bun generate-emdash-block-map.ts --check  exit 0 iff the committed map
 *                                             equals regenerated output
 *
 * Field mapping: walk each role's component_props in order. A scalar prop
 * (bare kind string) emits one leaf field. A collection prop (object spec
 * with item_fields) emits one repeater field whose items are the item_fields
 * leaves; EmDash repeaters forbid nesting, so a nested spec (groups.items)
 * flattens its member leaves into the same repeater. A field or sub-field is
 * required iff the prop's top-level name is in the role's required_fields or
 * the leaf is named in the collection spec's required list.
 *
 * Leaf typing: leaves in { body, content, intro, outro, answer } are
 * { type: "text", markdown: true }; short scalar leaves ({ label, title,
 * headline, text, ctaText, ctaHref, href, phoneHref, quote, attribution,
 * question, county, value, links, src, alt, width, height, candidates, name,
 * address, phone, hours, rating, author, source, detail, linkText,
 * formTitle, submitLabel, subhead }) are { type: "string" }; every
 * other leaf is { type: "text" } (heading, eyebrow, caption).
 *
 * Notes: hero gets blockType: null, pageFields as the string name list, and
 * the full field defs in fields; every other role keeps the plain role
 * string as blockType (N1) with pageFields: null. No slug derivation here —
 * collection slugs come from toSchemaSlug.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  SECTION_SHAPE_VOCABULARY,
  type CollectionSpec,
  type SectionShapeEntry,
} from '../../_shared/schemas/section-shape-contract';

export interface BlockMapSubField {
  name: string;
  type: 'text' | 'string' | 'image';
  required: boolean;
  markdown?: true;
}

export interface BlockMapField {
  name: string;
  type: 'text' | 'string' | 'image' | 'repeater';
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

const OUTPUT_PATH = join(import.meta.dir, '..', 'kit', 'emdash', 'block-map.json');
const MARKDOWN_LEAVES = new Set(['body', 'content', 'intro', 'outro', 'answer']);
const SHORT_LEAVES = new Set([
  'label',
  'title',
  'headline',
  'text',
  'ctaText',
  'ctaHref',
  'href',
  'phoneHref',
  'quote',
  'attribution',
  'question',
  'county',
  'value',
  'links',
  'src',
  'alt',
  'width',
  'height',
  'candidates',
  'name',
  'address',
  'phone',
  'hours',
  'rating',
  'author',
  'source',
  'detail',
  'linkText',
  'formTitle',
  'submitLabel',
  'subhead',
]);

const toField = (leaf: string, required: boolean): BlockMapSubField => {
  if (SHORT_LEAVES.has(leaf)) return { name: leaf, type: 'string', required };
  const field: BlockMapSubField = { name: leaf, type: 'text', required };
  if (MARKDOWN_LEAVES.has(leaf)) field.markdown = true;
  return field;
};

const leafRequired = (propRequired: boolean, spec: CollectionSpec, leaf: string): boolean =>
  propRequired || (spec.required ?? []).includes(leaf);

/** Emits the repeater items for a collection spec: its own item_fields plus
 * any nested spec's items flattened into the same one-level list. */
const collectionItems = (spec: CollectionSpec, propRequired: boolean): BlockMapSubField[] => [
  ...spec.item_fields.map((leaf) => toField(leaf, leafRequired(propRequired, spec, leaf))),
  ...Object.values(spec.nested ?? {}).flatMap((nested) => collectionItems(nested, propRequired)),
];

const roleFields = (entry: SectionShapeEntry): BlockMapField[] => {
  const required = entry.required_fields as readonly string[];
  const fields: BlockMapField[] = [];
  for (const [prop, spec] of Object.entries(entry.component_props)) {
    const propRequired = required.includes(prop);
    if (typeof spec === 'string') {
      fields.push(toField(prop, propRequired));
      continue;
    }
    fields.push({
      name: prop,
      type: 'repeater',
      required: propRequired,
      items: collectionItems(spec, propRequired),
    });
  }
  return fields;
};

export function buildBlockMap(): BlockMapRow[] {
  return SECTION_SHAPE_VOCABULARY.map((entry) => {
    const fields = roleFields(entry);
    return {
      role: entry.role,
      blockType: entry.role === 'hero' ? null : entry.role,
      pageFields: entry.role === 'hero' ? fields.map((field) => field.name) : null,
      fields,
    };
  });
}

const render = (): string => `${JSON.stringify(buildBlockMap(), null, 2)}
`;

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.length > 1 || (args.length === 1 && args[0] !== '--check')) {
    console.error('usage: bun generate-emdash-block-map.ts [--check]');
    process.exit(2);
  }

  const expected = render();
  if (args[0] === '--check') {
    if (!existsSync(OUTPUT_PATH)) {
      console.error(`BLOCK_MAP_MISSING:${OUTPUT_PATH}`);
      process.exit(1);
    }
    if (readFileSync(OUTPUT_PATH, 'utf8') !== expected) {
      console.error(`BLOCK_MAP_DRIFT:${OUTPUT_PATH}: regenerate with bun generate-emdash-block-map.ts`);
      process.exit(1);
    }
    console.log('block-map: ok');
    process.exit(0);
  }

  mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
  writeFileSync(OUTPUT_PATH, expected);
  console.log(`block-map: wrote ${OUTPUT_PATH}`);
}
