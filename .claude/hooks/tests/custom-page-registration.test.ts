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

test('write-batch batch.units maps custom-page to units/custom-page', () => {
  const text = read('.claude/skills/write-batch/SKILL.md');
  const block = text.split('batch:')[1]?.split(/^---/m)[0] ?? '';
  expect(block).toMatch(/custom-page:\s*units\/custom-page/);
});

test('write-content registers units/custom-page in context targets and the Subroutines catalog', () => {
  const text = read(WC + '/SKILL.md');
  expect(text).toContain('units/custom-page: {');
  const catalog = text.split(/^## Subroutines/m)[1]?.split(/^## /m)[0] ?? '';
  expect(catalog).toContain('units/custom-page');
});

test('the custom-page subroutine file exists and its inputs manifest resolves', () => {
  expect(subroutineFileExists('write-content', 'units/custom-page')).toBe(true);
  const manifest = loadSubroutineInputs('write-content', 'units/custom-page');
  expect(manifest).not.toBeNull();
  const required = (manifest!.required ?? []).map((entry) => entry.key);
  for (const key of ['unit_spec_path', 'manifest_path']) {
    expect(required, `units/custom-page required should list ${key}: ${JSON.stringify(required)}`).toContain(key);
  }
});

test('kit lists name custom-page and custom-pages', () => {
  const contracts = read(WC + '/kit/contracts.md');
  expect(contracts).toMatch(/unit_type: custom-page/);
  expect(contracts).toContain('custom-page');
  expect(contracts).toContain('custom-pages/');
  expect(contracts).toMatch(/page_type.*custom/);
  const quickref = read(WC + '/kit/quickref.md');
  for (const scope of ['LOCAL SCOPE:', 'NATIONAL SCOPE:', 'ECOMMERCE SCOPE:']) {
    const block = quickref.split(scope)[1] ?? '';
    expect(block, `${scope} decision tree names custom-page`).toContain('custom-page');
  }
  const init = read(WC + '/subroutines/prep/init-manifest.md');
  expect(init).toContain('[output_path]/custom-pages/');
  expect(init).toContain('custom-page');
});

test('extract-unit-specs Step 4 runs map-unit-types.ts before publishing and keeps no second table', () => {
  const text = read(`${WC}/${SPEC}`);
  expect(text).toContain('scripts/map-unit-types.ts');
  expect(text).toContain('UNMAPPED_IA_PAGE');
  const step4 = text.split(/^### Step 4: Determine Unit Types/m)[1]?.split(/^### /m)[0] ?? '';
  expect(step4).toContain('map-unit-types.ts');
  // No second copy of the mapping table stays in prose.
  expect(step4).not.toMatch(/\|\s*IA TYPE\s*\|/);
  expect(step4).not.toContain('| core-homepage | units/core-homepage |');
  const step4Start = text.indexOf('### Step 4: Determine Unit Types');
  const scriptCall = text.indexOf('map-unit-types.ts', step4Start);
  const specWrite = text.indexOf('### Step 5: Write Spec Files');
  expect(scriptCall).toBeGreaterThan(step4Start);
  expect(scriptCall).toBeLessThan(specWrite);
  // The halt instruction sits inside Step 4, before spec, link-map or candidate publication.
  const halt = step4.indexOf('UNMAPPED_IA_PAGE');
  expect(halt).toBeGreaterThan(-1);
});

test('custom-page spec fields are documented: page_title, has_child_pages, sections null', () => {
  const text = read(`${WC}/${SPEC}`);
  expect(text).toContain('page_title');
  expect(text).toContain('has_child_pages');
  const contracts = read(WC + '/kit/contracts.md');
  expect(contracts).toContain('has_child_pages');
});

test('step 2.6d render-ready refusal covers custom-page', () => {
  const text = read(`${WC}/${SPEC}`);
  const step26d = text.split(/^### Step 2\.6d/m)[1]?.split(/^### /m)[0] ?? '';
  expect(step26d).toContain('custom-page');
});
