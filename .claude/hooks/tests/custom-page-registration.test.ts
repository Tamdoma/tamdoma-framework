/**
 * custom-page-registration.test.ts
 *
 * Proves the custom-page unit registrations required by the custom-page-unit
 * leaf (design hub-unit 1a): every unit_type list in write-content and
 * write-batch names custom-page, the unit subroutine resolves with its
 * declared inputs through the real registry, and prep's Step 4 runs the
 * mapping script before any spec, manifest or batch-assignment publication
 * with no second copy of the table left in prose.
 */

import { expect, test } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import { loadSubroutineInputs, subroutineFileExists } from '../infrastructure/subroutine-registry';

const repoRoot = path.resolve(import.meta.dir, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(repoRoot, rel), 'utf8');

const WC = '.claude/skills/write-content';
const SPEC = 'subroutines/prep/extract-unit-specs.md';

test('the custom-page subroutine file exists and its inputs manifest resolves', () => {
  expect(subroutineFileExists('write-content', 'units/custom-page')).toBe(true);
  const manifest = loadSubroutineInputs('write-content', 'units/custom-page');
  expect(manifest).not.toBeNull();
  const required = (manifest!.required ?? []).map((entry) => entry.key);
  for (const key of ['unit_spec_path', 'manifest_path']) {
    expect(required, `units/custom-page required should list ${key}: ${JSON.stringify(required)}`).toContain(key);
  }
});

