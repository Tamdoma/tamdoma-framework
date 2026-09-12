
import { SECRET_FIELD_ALLOWLIST, isSecretFieldAllowed } from '../infrastructure/secret-field-registry';
import {
  INTERCEPTION_OP_ALLOWLIST,
  isInterceptionOpAllowed,
} from '../infrastructure/interception-capability-registry';
import { test, expect } from 'bun:test';

console.log('\nSecret Field Registry Tests');
console.log('='.repeat(50));

test('allowlist ships empty in v1', () => {
  expect(Object.keys(SECRET_FIELD_ALLOWLIST).length === 0, `expected empty allowlist; got ${JSON.stringify(SECRET_FIELD_ALLOWLIST)}`).toBe(true);
});

test('isSecretFieldAllowed returns false for all lookups while allowlist is empty', () => {
  expect(!isSecretFieldAllowed('type', 'text'), 'expected false for arbitrary canonical op field').toBe(true);
  expect(!isSecretFieldAllowed('navigate', 'url'), 'expected false for second arbitrary canonical op field').toBe(true);
});

test('interception allowlist ships empty in v1', () => {
  expect(INTERCEPTION_OP_ALLOWLIST.size === 0, `expected empty interception allowlist; got ${JSON.stringify([...INTERCEPTION_OP_ALLOWLIST])}`).toBe(true);
});

test('isInterceptionOpAllowed returns false for reserved ops while allowlist is empty', () => {
  expect(!isInterceptionOpAllowed('block_request'), 'expected false for block_request').toBe(true);
  expect(!isInterceptionOpAllowed('intercept_request'), 'expected false for intercept_request').toBe(true);
});

