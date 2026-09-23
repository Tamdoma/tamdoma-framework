/**
 * validate-handoff-schema-landing.test.ts
 *
 * Proves the `landing` input declared on prep/variant-planner validates
 * through the real handoff schema path: live skill registry,
 * resolveEffectiveInputManifest, validateHandoffSchema. No mocks.
 */

import { expect, test } from 'bun:test';
import type { HandoffObject } from '../types/contracts';
import {
  resolveEffectiveInputManifest,
  validateHandoffSchema
} from '../validation/validate-handoff-schema';

const SKILL = 'design-create-mockup';
const ROUTE_ENTRIES = ['prep/variant-planner'];

const BASE_INPUTS: Record<string, unknown> = {
  master_handoff_path: '.claude/skills/design-create-mockup/test/batch-fixtures/manifest.yaml',
  client_direction: 'explore freely'
};

function makePlannerHandoff(inputs: Record<string, unknown>): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: 'landing-variant-planner',
    skill: SKILL,
    mode: 'direct',
    route: 'variant-planner',
    objective: 'Plan three landing variants.',
    inputs,
    outputs: {
      deliverable_dir: '.spec/testing/deliverables/landing-variant-route/',
      log_path: '.spec/testing/logs/landing-variant-route/planner.md'
    },
    verified_inputs: [],
    user_confirmation: { proceed: true }
  };
}

test('effective manifest for route variant-planner declares landing as an optional boolean', () => {
  const manifest = resolveEffectiveInputManifest({ skill: SKILL } as HandoffObject, ROUTE_ENTRIES);
  expect(manifest, 'variant-planner manifest should resolve').not.toBeNull();
  const landing = manifest?.optional?.find((entry) => entry.key === 'landing');
  expect(landing?.type, 'landing manifest type').toBe('boolean');
});

test('landing: true is valid', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, landing: true }),
    SKILL
  );
  expect(result.valid, `Should be valid: ${JSON.stringify(result.errors)}`).toBe(true);
  expect(result.errors.length, 'Should have no errors').toBe(0);
});

test('absent landing is valid', () => {
  const result = validateHandoffSchema(makePlannerHandoff({ ...BASE_INPUTS }), SKILL);
  expect(result.valid, `Should be valid: ${JSON.stringify(result.errors)}`).toBe(true);
  expect(result.errors.length, 'Should have no errors').toBe(0);
});

test('landing: "yes" is invalid with a boolean type error', () => {
  const result = validateHandoffSchema(
    makePlannerHandoff({ ...BASE_INPUTS, landing: 'yes' }),
    SKILL
  );
  expect(result.valid, 'landing: "yes" should be rejected').toBe(false);
  expect(
    result.errors.some((error) => error.includes('Invalid type for input landing: expected boolean')),
    `Expected a boolean type error for landing, got: ${JSON.stringify(result.errors)}`
  ).toBe(true);
});
