#!/usr/bin/env bun
/**
 * Handoff Schema Ownership Validation Tests
 *
 * Covers the optional outputs.ownership contract on handoffs.
 */

const { validateHandoffSchema } = require('../validation/validate-handoff-schema');
const { resolveInRepo } = require('../infrastructure/paths');
const fs = require('fs');

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (error) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(error as Error).message}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, message: string): void {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

function assertContains(haystack: string[], needle: string, message: string): void {
  const found = haystack.some((entry) => entry.includes(needle));
  if (!found) {
    throw new Error(`${message}: missing "${needle}" in ${JSON.stringify(haystack)}`);
  }
}

function makeHandoff(ownership?: string): Record<string, unknown> {
  return {
    $schema: 'handoff-v1',
    skill: 'write-content',
    mode: 'direct',
    inputs: {
      output_path: '.spec/_test-handoff-ownership/output.md',
      ia_path: '.spec/_test-handoff-ownership/ia.md',
      wireframes_path: '.spec/_test-handoff-ownership/wireframes.md',
      business_data_path: '.spec/shared/business/'
    },
    verified_inputs: ['output_path', 'ia_path', 'wireframes_path'],
    outputs: {
      deliverable_dir: '.spec/writing/deliverables/test-ownership/',
      log_path: '.spec/writing/logs/write-content/test-ownership.md',
      ...(ownership === undefined ? {} : { ownership })
    },
    user_confirmation: { proceed: true }
  };
}

const TEST_DIR = resolveInRepo('.spec', '_test-handoff-ownership');

function setupTestDir(): void {
  fs.mkdirSync(TEST_DIR, { recursive: true });
  fs.writeFileSync(`${TEST_DIR}/output.md`, '# output\n', 'utf8');
  fs.writeFileSync(`${TEST_DIR}/ia.md`, '# ia\n', 'utf8');
  fs.writeFileSync(`${TEST_DIR}/wireframes.md`, '# wireframes\n', 'utf8');
}

function cleanupTestDir(): void {
  fs.rmSync(TEST_DIR, { recursive: true, force: true });
}

console.log('Handoff Schema Ownership Validation Tests');
console.log('========================================');

setupTestDir();

test('ownership: shared passes validation', () => {
  const result = validateHandoffSchema(makeHandoff('shared'), 'write-content');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('ownership: workspace passes validation', () => {
  const result = validateHandoffSchema(makeHandoff('workspace'), 'write-content');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('missing ownership remains backward compatible', () => {
  const result = validateHandoffSchema(makeHandoff(), 'write-content');
  assertEqual(result.valid, true, `Should pass. Errors: ${JSON.stringify(result.errors)}`);
});

test('invalid ownership is rejected', () => {
  const result = validateHandoffSchema(makeHandoff('direct'), 'write-content');
  assertEqual(result.valid, false, 'Should fail validation');
  assertContains(result.errors, 'outputs.ownership', 'Should report invalid outputs.ownership');
});

cleanupTestDir();

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
