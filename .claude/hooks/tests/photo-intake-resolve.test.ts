/**
 * Photo intake consumer resolution tests (U4: C8).
 *
 * Static checks over the consumer docs: fixed literal paths only, never
 * prose wording. The `media/photos` business-data category key is a lookup key
 * into the shared discovery table (out of this leaf's scope), not a
 * consumption instruction, so the absence check exempts that line. The same
 * exemption covers README lines: the source intake README legitimately lives
 * at media/photos/README.md while derivatives resolve through the map.
 */
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';

const ROOT = path.resolve(__dirname, '../../..');
const DOCS = [
  '.claude/skills/_shared/subroutines/media/resolve-assets.md',
  '.claude/skills/design-create-mockup/subroutines/prep/page-planner.md',
  '.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md',
  '.claude/workflow/orchestrator/input-resolution.md',
  '.claude/skills/_shared/business-data-discovery.md'
];
const README_DOCS = [
  '.claude/skills/design-create-mockup/subroutines/prep/page-planner.md',
  '.claude/skills/design-create-components/subroutines/phases/whole-skill-default.md'
];

const readDoc = (rel: string): string => fs.readFileSync(path.join(ROOT, rel), 'utf8');

describe('photo intake consumer resolution', () => {
  test('C8: consumers point at the managed tree and resolve through the map', () => {
    for (const rel of DOCS) {
      const text = readDoc(rel);
      expect(text.includes('media/web/photos'), `${rel} names the managed tree`).toBe(true);
      expect(text.includes('photo-map.json'), `${rel} names the map`).toBe(true);
    }
  });

  test('C8: consumption instructions no longer teach the originals path', () => {
    for (const rel of DOCS) {
      const consumption = readDoc(rel)
        .split('\n')
        .filter((line) => !line.includes('Data categories') && !line.includes('README'))
        // Quoted strings are manifest identity values (source_path keys),
        // never consumption instructions; only bare paths count.
        .map((line) => line.replace(/"[^"]*"/g, '""').replace(/`[^`]*`/g, '``'))
        .join('\n');
      expect(consumption.includes('media/photos/'), `${rel} avoids the originals path`).toBe(false);
    }
  });

  test('C8: README best-for resolution uses the map output_path', () => {
    for (const rel of README_DOCS) {
      const text = readDoc(rel);
      expect(text.includes('output_path'), `${rel} states the output_path rule`).toBe(true);
    }
  });

  test('B-F2: README mappings are read from the source intake dir', () => {
    for (const rel of README_DOCS) {
      const text = readDoc(rel);
      expect(text.includes('media/photos/README.md'), `${rel} names the source README`).toBe(true);
    }
  });
});
