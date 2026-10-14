/**
 * validate-handoff-schema-variant-inputs.test.ts
 *
 * Proves the variant-count-and-briefs leaf's boundary rules for
 * prep/variant-planner: variant_count (integer, minimum 1, default 3) and
 * supplied_briefs (array of existing non-empty files, bounded by the count)
 * refuse before the planner writes, through the real handoff schema path —
 * live skill registry, resolveEffectiveInputManifest, validateHandoffSchema.
 * No mocks.
 */

import { expect, test } from 'bun:test';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { rootSpecDir } from '../infrastructure/paths';
import type { HandoffObject } from '../types/contracts';
import {
  resolveEffectiveInputManifest,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';

const SKILL = 'design-create-mockup';
const ROUTE_ENTRIES = ['prep/variant-planner'];
const EXISTING_FILE = '.claude/skills/design-create-mockup/test/batch-fixtures/manifest.yaml';
const OTHER_EXISTING = '.claude/skills/design-create-mockup/SKILL.md';

const BASE_INPUTS: Record<string, unknown> = {
  master_handoff_path: EXISTING_FILE,
  client_direction: 'explore freely'
};

function makePlannerHandoff(inputs: Record<string, unknown>, verified: string[] = []): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'variant-inputs-planner',
    skill: SKILL,
    mode: 'direct',
    route: 'variant-planner',
    objective: 'Plan variants.',
    inputs,
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/variant-inputs/',
      log_path: '.spec/testing/logs/variant-inputs/planner.md'
    },
    verified_inputs: verified,
    user_confirmation: { proceed: true }
  };
}

function validResult(result: { valid: boolean; errors: string[] }): boolean {
  return result.valid && result.errors.length === 0;
}

test('variant-planner manifest declares variant_count and supplied_briefs rules', () => {
  const manifest = resolveEffectiveInputManifest({ skill: SKILL } as HandoffObject, ROUTE_ENTRIES);
  expect(manifest, 'variant-planner manifest should resolve').not.toBeNull();
  const count = manifest?.optional?.find((entry) => entry.key === 'variant_count');
  expect(count?.type).toBe('integer');
  expect(count?.minimum).toBe(1);
  expect(count?.default).toBe(3);
  const briefs = manifest?.optional?.find((entry) => entry.key === 'supplied_briefs');
  expect(briefs?.type).toBe('array');
  expect(briefs?.items_type).toBe('path');
  expect(briefs?.nonempty).toBe(true);
  expect(briefs?.max_items_from).toBe('variant_count');
});

test('variant_count: 1 with one supplied brief is valid', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: [EXISTING_FILE] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.errors, `unexpected errors: ${JSON.stringify(result.errors)}`).toHaveLength(0);
});

test('variant_count: 0 is refused naming the bound', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 0 }),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('variant_count') && error.includes('>= 1')),
    `expected a >= 1 refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('variant_count: -2 is refused', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: -2 }),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(result.errors.some((error) => error.includes('variant_count'))).toBe(true);
});

test('supplied briefs within an explicit count are valid', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 2, supplied_briefs: [EXISTING_FILE, OTHER_EXISTING] }, ['supplied_briefs']),
    SKILL
  );
  expect(validResult(result), `expected valid, got: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('three supplied briefs with no variant_count are valid against the default 3', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, supplied_briefs: [EXISTING_FILE, OTHER_EXISTING, EXISTING_FILE] }, ['supplied_briefs']),
    SKILL
  );
  expect(validResult(result), `expected valid, got: ${JSON.stringify(result.errors)}`).toBe(true);
});

test('four supplied briefs with no variant_count are refused against the default 3', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, supplied_briefs: [EXISTING_FILE, OTHER_EXISTING, EXISTING_FILE, OTHER_EXISTING] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('supplied_briefs') && error.includes('variant_count')),
    `expected a max_items_from refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('more supplied briefs than an explicit variant_count are refused', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: [EXISTING_FILE, OTHER_EXISTING] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('supplied_briefs') && error.includes('variant_count')),
    `expected a max_items_from refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('a nonexistent supplied brief is refused as a path error', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: ['.spec/testing/deliverables/variant-inputs/does-not-exist.md'] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('supplied_briefs[0]') && error.includes('non-existent')),
    `expected a non-existent path refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('an empty supplied brief file is refused by nonempty', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: ['.claude/hooks/tests/fixtures/variant-inputs-empty/empty-brief.md'] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('supplied_briefs[0]') && error.includes('empty')),
    `expected an empty-file refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('a directory supplied as a brief is refused before planning', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: ['.claude/skills/design-create-mockup'] }, ['supplied_briefs']),
    SKILL
  );
  expect(result.valid).toBe(false);
  expect(result.errors.some((error: string): boolean => error.includes('supplied_briefs[0]'))).toBe(true);
});

test('an unreadable supplied brief is refused before planning', () => {
  // The brief lives under the sandboxed .spec root, outside the checkout.
  const directory: string = mkdtempSync(join(rootSpecDir(), 'variant-inputs-'));
  const brief: string = join(directory, 'brief.md');
  writeFileSync(brief, 'Operator brief');
  chmodSync(brief, 0o000);
  try {
    const result = validateHandoffSchema(
      makePlannerHandoff({ ...BASE_INPUTS, variant_count: 1, supplied_briefs: [`.spec/${relative(rootSpecDir(), brief)}`] }, ['supplied_briefs']),
      SKILL
    );
    expect(result.valid).toBe(false);
    expect(result.errors.some((error: string): boolean => error.includes('supplied_briefs[0]'))).toBe(true);
  } finally {
    chmodSync(brief, 0o600);
    rmSync(directory, { recursive: true });
  }
});

test('targeted apply-change handoff with a missing mockup_path is refused', () => {
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'variant-inputs-targeted',
    skill: SKILL,
    mode: 'direct',
    route: 'targeted',
    objective: 'Rename the hero heading.',
    inputs: { mockup_path: '.spec/testing/deliverables/variant-inputs/no-such-mockup.html' },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/variant-inputs/',
      log_path: '.spec/testing/logs/variant-inputs/targeted.md'
    },
    verified_inputs: ['mockup_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, SKILL);
  expect(result.valid).toBe(false);
  expect(
    result.errors.some((error) => error.includes('mockup_path') && error.includes('non-existent')),
    `expected a missing-path refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});

test('targeted apply-change handoff with no reference is valid', () => {
  const handoff: Record<string, unknown> = {
    $schema: 'handoff-v1',
    id: 'variant-inputs-targeted-ok',
    skill: SKILL,
    mode: 'direct',
    route: 'targeted',
    objective: 'Rename the hero heading.',
    inputs: { mockup_path: EXISTING_FILE },
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/variant-inputs/',
      log_path: '.spec/testing/logs/variant-inputs/targeted.md'
    },
    verified_inputs: ['mockup_path'],
    user_confirmation: { proceed: true }
  };
  const result = validateHandoffSchema(handoff, SKILL);
  expect(
    result.errors.some((error) => error.includes('reference_site_path') || error.includes('reference_url')),
    `expected no reference refusal, got: ${JSON.stringify(result.errors)}`
  ).toBe(false);
});
