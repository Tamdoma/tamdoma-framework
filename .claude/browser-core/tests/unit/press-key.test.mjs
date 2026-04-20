import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  normalizePressKey,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizePressKey defaults modifiers to zero', () => {
  const result = normalizePressKey({ key: 'Enter' });
  assert.deepEqual(result, { key: 'Enter', modifiers: 0 });
});

test('normalizePressKey folds modifier bits', () => {
  const result = normalizePressKey({ key: 'a', modifiers: ['ctrl', 'shift'] });
  assert.deepEqual(result, { key: 'a', modifiers: 10 });
});

test('normalizePressKey rejects unknown modifiers', () => {
  assert.throws(
    () => normalizePressKey({ key: 'a', modifiers: ['hyper'] }),
    isActionFailedWith(/unknown modifier: hyper/)
  );
});

test('normalizePressKey rejects missing key', () => {
  assert.throws(
    () => normalizePressKey({}),
    isActionFailedWith(/key required/)
  );
});
