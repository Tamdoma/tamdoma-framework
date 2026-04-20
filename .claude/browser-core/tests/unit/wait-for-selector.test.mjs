import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizeWaitForSelector,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeWaitForSelector defaults state and timeout', () => {
  const result = normalizeWaitForSelector({ selector: '#x' });
  assert.deepEqual(result, { selector: '#x', state: 'present', timeoutMs: 10000 });
});

test('normalizeWaitForSelector rejects unknown state', () => {
  assert.throws(
    () => normalizeWaitForSelector({ selector: '#x', state: 'eventually' }),
    isActionFailedWith(/state must be "present" or "absent"/)
  );
});

test('normalizeWaitForSelector clamps timeout to navigation timeout', () => {
  const result = normalizeWaitForSelector({ selector: '#x', timeout_ms: 999999 });
  assert.equal(result.timeoutMs, 30000);
});

test('normalizeWaitForSelector clamps negative timeout to zero', () => {
  const result = normalizeWaitForSelector({ selector: '#x', timeout_ms: -5 });
  assert.equal(result.timeoutMs, 0);
});
