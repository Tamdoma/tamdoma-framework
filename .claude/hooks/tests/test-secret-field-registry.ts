#!/usr/bin/env bun

import { SECRET_FIELD_ALLOWLIST, isSecretFieldAllowed } from '../infrastructure/secret-field-registry';
import {
  INTERCEPTION_OP_ALLOWLIST,
  isInterceptionOpAllowed,
} from '../infrastructure/interception-capability-registry';
import { test, finish } from './harness/test-harness';
import { assert } from './harness/asserts';

console.log('\nSecret Field Registry Tests');
console.log('='.repeat(50));

test('allowlist ships empty in v1', () => {
  assert(Object.keys(SECRET_FIELD_ALLOWLIST).length === 0, `expected empty allowlist; got ${JSON.stringify(SECRET_FIELD_ALLOWLIST)}`);
});

test('isSecretFieldAllowed returns false for all lookups while allowlist is empty', () => {
  assert(!isSecretFieldAllowed('type', 'text'), 'expected false for arbitrary canonical op field');
  assert(!isSecretFieldAllowed('navigate', 'url'), 'expected false for second arbitrary canonical op field');
});

test('interception allowlist ships empty in v1', () => {
  assert(INTERCEPTION_OP_ALLOWLIST.size === 0, `expected empty interception allowlist; got ${JSON.stringify([...INTERCEPTION_OP_ALLOWLIST])}`);
});

test('isInterceptionOpAllowed returns false for reserved ops while allowlist is empty', () => {
  assert(!isInterceptionOpAllowed('block_request'), 'expected false for block_request');
  assert(!isInterceptionOpAllowed('intercept_request'), 'expected false for intercept_request');
});

finish();
