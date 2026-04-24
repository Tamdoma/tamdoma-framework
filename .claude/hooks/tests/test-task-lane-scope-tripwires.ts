#!/usr/bin/env bun

const libraryInjectionRule = require('../infrastructure/enforcement/rules/library-injection').default;
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  [PASS] ${name}`);
  } catch (e) {
    failed++;
    console.log(`  [FAIL] ${name}`);
    console.log(`    ${(e as Error).message}`);
  }
}

function assertDeepEqual(actual: unknown, expected: unknown, msg: string): void {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`${msg}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
}

console.log('Task Lane Scope Tripwire Tests');
console.log('==============================\n');

test('library-injection remains scoped to Task only', () => {
  assertDeepEqual(libraryInjectionRule.appliesTo.tools, ['Task'], 'library-injection tools');
});

test('spawn-gate remains scoped to Task only', () => {
  assertDeepEqual(spawnGateRule.appliesTo.tools, ['Task'], 'spawn-gate tools');
});

console.log(`\nResults: ${passed} passed, ${failed} failed`);
process.exit(failed > 0 ? 1 : 0);
