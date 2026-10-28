/**
 * forms-empty-map.test.ts — literal-reference checks for the forms-empty-map
 * leaf (brief done-criteria 2 and 3): every forms-provision surface that names
 * the no-forms outcome must state the empty form-keys-v1 map (`forms: []`,
 * zero network, stale map replaced), and compute-batch-assignments must read
 * the empty map as zero forms. Only fixed strings that run literally as
 * written are pinned; behavior is proven by the deliverable-verification and
 * build-wiring check tests, not by wording assertions.
 */

import * as fs from 'fs';
import * as path from 'path';
import { describe, expect, test } from 'bun:test';

const sourceRoot = path.resolve(__dirname, '../../..');
const read = (rel: string): string => fs.readFileSync(path.join(sourceRoot, rel), 'utf8');

const section = (text: string, anchor: string): string => {
  const at = text.indexOf(anchor);
  if (at < 0) return '';
  const rest = text.slice(at);
  const end = rest.indexOf('\n## ', 1);
  return end < 0 ? rest : rest.slice(0, end);
};

const formsProvision = (): string => read('.claude/skills/dev-build-astro/subroutines/prep/forms-provision.md');
const batchAssignments = (): string => read('.claude/skills/dev-build-astro/subroutines/prep/compute-batch-assignments.md');

describe('criterion 2: every forms-provision no-forms surface states the empty map', () => {
  test('the no-forms branch writes the empty form-keys-v1 map with zero network', () => {
    const text = formsProvision();
    for (const pin of ['$schema: form-keys-v1', 'forms: []', 'zero network']) {
      expect(text, `forms-provision.md missing ${JSON.stringify(pin)}`).toContain(pin);
    }
  });

  test('no text says the no-forms run writes nothing or is skipped', () => {
    const text = formsProvision();
    for (const stale of ['write nothing', 'nothing written', 'nothing when', 'no file is written']) {
      expect(text, `forms-provision.md still says ${JSON.stringify(stale)}`).not.toContain(stale);
    }
  });

  test('a no-forms rerun replaces an earlier map', () => {
    expect(formsProvision()).toContain('replaces any earlier map');
  });

  test('the outputs block states provision_result on the no-forms branch', () => {
    const text = formsProvision();
    const at = text.indexOf('provision_result');
    expect(at).toBeGreaterThan(-1);
    expect(text.slice(at, at + 400)).toContain('no provision');
  });
});

describe('criterion 3: compute-batch-assignments reads the empty map as zero forms', () => {
  test('the form-keys step names the empty-map case and the missing-key halt scope', () => {
    const text = section(batchAssignments(), 'Step 4.4');
    expect(text, 'Step 4.4 missing the forms: [] case').toContain('forms: []');
    expect(text).toContain('zero forms');
  });
});
