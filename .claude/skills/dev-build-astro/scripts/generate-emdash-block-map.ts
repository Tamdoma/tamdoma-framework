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
 * Field mapping: walk each contract `fields` path in order. A path
 * `X[].<leaf>` on a non-text-only role groups into a repeater field
 * `{ name: X, type: "repeater", required, items: [...] }` (EmDash repeaters
 * forbid nesting, so items hold one level of leaf fields). `blocks[].shape`
 * is preserved as a `shape` string sub-field inside the `blocks` repeater;
 * a group whose sub-fields would be shape-only is omitted (hero, and every
 * role whose only `blocks[]` path is the shape). Image leaves gain a
 * `<leaf>_alt` string sibling, inside repeaters too. Leaves in
 * `{ body, content, answer, description, text }` get `markdown: true`;
 * short scalar leaves (`label`, `title`, `headline`, `ctaText`,
 * `ctaHref`, `quote`, `attribution`, `question`, `step`, `slot`,
 * `county`, `value`, `shape`) are `{ type: "string" }`; other scalar
 * leaves are `{ type: "text" }`. A field or item is `required` iff its
 * path's top segment (before `.` or `[`) is in the role's
 * `required_fields`.
 *
 * Carve-out (locked text-only scope): `related-links`, `child-listing` and
 * `service-area-grid` keep the pre-repeater scalar mapping verbatim — leaf
 * names as flat `text`/`string` fields, `blocks[].shape` dropped, and
 * their list data arrives from menus, collections or code (`related-links`
 * drops `*href`, `child-listing` drops `*href`, `service-area-grid`
 * drops `*links`).
 *
 * Notes: drop patterns match the leaf name by suffix (`*href` = leaf ends
 * with `href`, case-insensitive). `hero` gets `blockType: null`,
 * `pageFields` as the string name list, and the full field defs in
 * `fields`; every other role keeps the plain role string as `blockType`
 * (N1) with `pageFields: null`. No slug derivation here — collection slugs
 * come from toSchemaSlug.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  SECTION_SHAPE_VOCABULARY,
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
const DROP_PATH = 'blocks[].shape';
const MARKDOWN_LEAVES = new Set(['body', 'content', 'answer', 'description', 'text']);
const SHORT_LEAVES = new Set([
  'label',
  'title',
  'headline',
  'ctaText',
  'ctaHref',
  'quote',
  'attribution',
  'question',
  'step',
  'slot',
  'county',
  'value',
  'shape',
]);
const TEXT_ONLY_ROLES = new Set(['related-links', 'child-listing', 'service-area-grid']);
const ROLE_LEAF_DROPS: Record<string, readonly string[]> = {
  'related-links': ['*href'],
  'child-listing': ['*href'],
  'service-area-grid': ['*links'],
};

const leafOf = (path: string): string => path.split('.').pop()!.replace(/\[\]$/, '');
const topOf = (path: string): string => path.split(/[.\[]/, 1)[0];
const dropsLeaf = (role: string, leaf: string): boolean =>
  (ROLE_LEAF_DROPS[role] ?? []).some((pattern) =>
    leaf.toLowerCase().endsWith(pattern.slice(1).toLowerCase())
  );

const toField = (leaf: string, required: boolean): BlockMapSubField => {
  if (leaf === 'media_path') return { name: leaf, type: 'image', required };
  if (SHORT_LEAVES.has(leaf)) return { name: leaf, type: 'string', required };
  const field: BlockMapSubField = { name: leaf, type: 'text', required };
  if (MARKDOWN_LEAVES.has(leaf)) field.markdown = true;
  return field;
};

/** Appends a leaf field plus its _alt image sibling when image-typed. */
const pushLeaf = (
  list: BlockMapField[] | BlockMapSubField[],
  leaf: string,
  required: boolean,
): void => {
  if (list.some((field) => field.name === leaf || field.name === `${leaf}_alt`)) return;
  const field = toField(leaf, required);
  list.push(field);
  if (field.type === 'image') {
    list.push({ name: `${leaf}_alt`, type: 'string', required: field.required });
  }
};

/** Finds or creates the repeater group for `top` and returns its items. */
const repeaterItems = (
  fields: BlockMapField[],
  top: string,
  required: boolean,
): BlockMapSubField[] => {
  const existing = fields.find((field) => field.name === top && field.type === 'repeater');
  if (existing !== undefined && existing.items !== undefined) return existing.items;
  const items: BlockMapSubField[] = [];
  fields.push({ name: top, type: 'repeater', required, items });
  return items;
};

const roleFields = (entry: SectionShapeEntry): BlockMapField[] => {
  const required = entry.required_fields as readonly string[];
  const fields: BlockMapField[] = [];
  const textOnly = TEXT_ONLY_ROLES.has(entry.role);
  for (const path of entry.fields) {
    const top = topOf(path);
    const leaf = leafOf(path);
    const fieldRequired = required.includes(top);
    if (textOnly) {
      if (path === DROP_PATH) continue;
      if (dropsLeaf(entry.role, leaf)) continue;
      pushLeaf(fields, leaf, fieldRequired);
      continue;
    }
    if (path.includes('[')) {
      pushLeaf(repeaterItems(fields, top, fieldRequired), leaf, fieldRequired);
      continue;
    }
    pushLeaf(fields, leaf, fieldRequired);
  }
  // A repeater group that ends up with only the shape sub-field carries no
  // editable content: drop it.
  return fields.filter(
    (field) =>
      field.type !== 'repeater' ||
      field.items === undefined ||
      field.items.some((item) => item.name !== 'shape'),
  );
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

const render = (): string => `${JSON.stringify(buildBlockMap(), null, 2)}\n`;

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
