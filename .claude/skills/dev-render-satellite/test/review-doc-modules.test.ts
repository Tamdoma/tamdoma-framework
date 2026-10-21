/**
 * Rendered-review rule coverage (variant-pool brief AC4): every module id the
 * new version's modules.json ships must appear in the rendered-satellite-review
 * subroutine's Step 3 text so the reviewer can name the compositions it judges.
 * Reads the skill-root modules.json file directly (the new version's table);
 * ownModulesPath() would resolve the frozen copy while renderer_version still
 * names a shipped version.
 */

import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadVariantModuleFile } from '../scripts/variant-assignment';

const SKILL_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DOC = readFileSync(
  join(
    SKILL_DIR,
    '..',
    'test-audit-design-impeccable',
    'subroutines',
    'phases',
    'rendered-satellite-review.md'
  ),
  'utf8'
);

const table = loadVariantModuleFile(join(SKILL_DIR, 'modules.json')).moduleTable;

// Step 3 lists compositions for the two P2 axes only: header_nav, hero,
// columns and footer. Hierarchy stays a structural breadcrumb rule and is
// never enumerated as compositions.
const LISTED_SLOTS = ['header_nav', 'hero', 'columns', 'footer'] as const;

describe('rendered-satellite-review names every module of the new version', () => {
  for (const slot of LISTED_SLOTS) {
    for (const id of table[slot]) {
      test(`doc names ${slot} module ${id}`, () => {
        expect(
          new RegExp(`\\b${id}\\b`).test(DOC),
          `${id} missing from rendered-satellite-review.md Step 3`
        ).toBe(true);
      });
    }
  }
});
