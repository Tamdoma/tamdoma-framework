#!/usr/bin/env bun
/**
 * Handoff Schema Ownership Validation Tests
 *
 * outputs.ownership was removed from the handoff contract; ownership is
 * resolved by shared-promotion at promotion time. These tests pin the
 * surviving envelope behavior: the field is ignored, not validated.
 */

const { validateHandoffSchema } = require('../validation/validate-handoff-schema');
const { rootSpecDir } = require('../infrastructure/paths') as { rootSpecDir: () => string };
const path = require('path') as typeof import('path');
const fs = require('fs');

import { test, finish } from './harness/test-harness';
import { assertEqual } from './harness/asserts';

const TEST_DIR = path.join(rootSpecDir(), '_test-handoff-ownership');
const PHASE_HANDOFF_REL = '.spec/_test-handoff-ownership/phase-handoff.json';

function makeHandoff(ownership?: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    id: `ownership-${ownership || 'omitted'}`,
    skill: 'test-verify',
    mode: 'direct',
    inputs: {
      phase_handoff_path: PHASE_HANDOFF_REL
    },
    verified_inputs: ['phase_handoff_path'],
    outputs: {
      log_path: '.spec/testing/logs/test-ownership.md',
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
}

console.log('Handoff Schema Ownership Validation Tests');
console.log('========================================');

fs.mkdirSync(TEST_DIR, { recursive: true });
fs.writeFileSync(path.join(TEST_DIR, 'phase-handoff.json'), '{}\n', 'utf8');

test('outputs.ownership: shared is ignored and the handoff validates', () => {
  const result = validateHandoffSchema(makeHandoff('shared'), 'test-verify');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('outputs.ownership: workspace is ignored and the handoff validates', () => {
  const result = validateHandoffSchema(makeHandoff('workspace'), 'test-verify');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('missing ownership remains valid', () => {
  const result = validateHandoffSchema(makeHandoff(), 'test-verify');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('unknown ownership values are no longer validated', () => {
  const result = validateHandoffSchema(makeHandoff('direct'), 'test-verify');
  assertEqual(result.valid, true, `Removed field must not fail validation. Errors: ${JSON.stringify(result.errors)}`);
});

fs.rmSync(TEST_DIR, { recursive: true, force: true });

finish();
