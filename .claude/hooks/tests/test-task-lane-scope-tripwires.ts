#!/usr/bin/env bun

import { test, finish } from './harness/test-harness';
import { assertDeepEqual } from './harness/asserts';

const libraryInjectionRule = require('../infrastructure/enforcement/rules/library-injection').default;
const spawnGateRule = require('../infrastructure/enforcement/rules/spawn-gate').default;

console.log('Task Lane Scope Tripwire Tests');
console.log('==============================\n');

test('library-injection remains scoped to Task only', () => {
  assertDeepEqual(libraryInjectionRule.appliesTo.tools, ['Task'], 'library-injection tools');
});

test('spawn-gate remains scoped to Task only', () => {
  assertDeepEqual(spawnGateRule.appliesTo.tools, ['Task'], 'spawn-gate tools');
});

finish();
