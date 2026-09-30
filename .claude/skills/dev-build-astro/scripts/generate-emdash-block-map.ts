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
 * Field mapping (contract, verbatim from brief U3.2): take each contract
 * `fields` path, drop the exact path `blocks[].shape`, take the leaf segment
 * (after the last `.`, `[]` stripped), dedupe by leaf name. Drops:
 * `related-links` drops `*href`, `child-listing` drops `*href`,
 * `service-area-grid` drops `*links`. Types: leaf `media_path` becomes
 * `{ type: "image" }` plus a sibling `{ name: "<leaf>_alt", type: "string" }`;
 * leaves in `{ body, content, answer, description, text }` get
 * `markdown: true`; everything else is `{ type: "text" }` (strings elsewhere
 * are `{ type: "string" }` only for `_alt` siblings and `label`-style short
 * fields: `label`, `title`, `headline`, `ctaText`, `ctaHref`, `quote`,
 * `attribution`, `question`, `step`, `slot`, `county`, `value`). A
 * field is `required` iff its path's top segment (before `.` or `[`) is in
 * the role's `required_fields`.
 *
 * Notes: drop patterns match the leaf name by suffix (`*href` = leaf ends
 * with `href`, case-insensitive). `hero` gets `blockType: null` and its
 * fields in `pageFields`; every other role keeps the plain role string as
 * `blockType` (N1) with `pageFields: null`. No slug derivation here —
 * collection slugs come from toSchemaSlug.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  SECTION_SHAPE_VOCABULARY,
  type SectionShapeEntry,
} from '../../_shared/schemas/section-shape-contract';

export interface BlockMapField {
  name: string;
  type: 'text' | 'string' | 'image';
  required: boolean;
  markdown?: true;
}

export interface BlockMapRow {
  role: string;
  blockType: string | null;
  pageFields: BlockMapField[] | null;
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
]);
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

const toField = (leaf: string, required: boolean): BlockMapField => {
  if (leaf === 'media_path') return { name: leaf, type: 'image', required };
  if (SHORT_LEAVES.has(leaf)) return { name: leaf, type: 'string', required };
  const field: BlockMapField = { name: leaf, type: 'text', required };
  if (MARKDOWN_LEAVES.has(leaf)) field.markdown = true;
  return field;
};

const roleFields = (entry: SectionShapeEntry): BlockMapField[] => {
  const required = entry.required_fields as readonly string[];
  const fields: BlockMapField[] = [];
  for (const path of entry.fields) {
    if (path === DROP_PATH) continue;
    const leaf = leafOf(path);
    if (dropsLeaf(entry.role, leaf)) continue;
    if (fields.some((field) => field.name === leaf || field.name === `${leaf}_alt`)) continue;
    const field = toField(leaf, required.includes(topOf(path)));
    fields.push(field);
    if (field.type === 'image') {
      fields.push({ name: `${leaf}_alt`, type: 'string', required: field.required });
    }
  }
  return fields;
};

export function buildBlockMap(): BlockMapRow[] {
  return SECTION_SHAPE_VOCABULARY.map((entry) => {
    const fields = roleFields(entry);
    return {
      role: entry.role,
      blockType: entry.role === 'hero' ? null : entry.role,
      pageFields: entry.role === 'hero' ? fields : null,
      fields: entry.role === 'hero' ? [] : fields,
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
