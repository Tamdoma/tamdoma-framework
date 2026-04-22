#!/usr/bin/env bun

import { SECRET_FIELD_ALLOWLIST, isSecretFieldAllowed } from '../infrastructure/secret-field-registry';

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void): void {
  try {
    fn();
    passed++;
    console.log(`  \u2713 ${name}`);
  } catch (e) {
    failed++;
    console.log(`  \u2717 ${name}`);
    console.log(`    Error: ${(e as Error).message}`);
  }
}

function assert(cond: boolean, msg: string): void {
  if (!cond) throw new Error(msg);
}

console.log('\nSecret Field Registry Tests');
console.log('='.repeat(50));

test('allowlist ships empty in v1', () => {
  assert(Object.keys(SECRET_FIELD_ALLOWLIST).length === 0, `expected empty allowlist; got ${JSON.stringify(SECRET_FIELD_ALLOWLIST)}`);
});

test('isSecretFieldAllowed returns false for all lookups while allowlist is empty', () => {
  assert(!isSecretFieldAllowed('type', 'text'), 'expected false for arbitrary canonical op field');
  assert(!isSecretFieldAllowed('navigate', 'url'), 'expected false for second arbitrary canonical op field');
});

console.log('\n' + '='.repeat(50));
console.log(`Secret Field Registry Tests: ${passed} passed, ${failed} failed`);

if (failed > 0) {
  process.exit(1);
}
