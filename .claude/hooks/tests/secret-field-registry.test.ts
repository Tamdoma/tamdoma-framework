
import { isSecretFieldAllowed } from '../infrastructure/secret-field-registry';
import { isInterceptionOpAllowed } from '../infrastructure/interception-capability-registry';
import { test, expect } from 'bun:test';

console.log('\nSecret Field Registry Tests');
console.log('='.repeat(50));

test('unregistered secret op fields are denied', () => {
  expect(isSecretFieldAllowed('type', 'text'), 'expected false for arbitrary canonical op field').toBe(false);
  expect(isSecretFieldAllowed('navigate', 'url'), 'expected false for second arbitrary canonical op field').toBe(false);
});

test('reserved interception ops are denied', () => {
  expect(isInterceptionOpAllowed('block_request'), 'expected false for block_request').toBe(false);
  expect(isInterceptionOpAllowed('intercept_request'), 'expected false for intercept_request').toBe(false);
});
