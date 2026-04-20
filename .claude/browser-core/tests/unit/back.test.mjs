import { test } from 'node:test';
import assert from 'node:assert/strict';

import { normalizeBack } from '../../scripts/cdp-core.mjs';

test('normalizeBack defaults steps to one', () => {
  assert.deepEqual(normalizeBack({}), { steps: 1 });
});

test('normalizeBack preserves positive integer steps', () => {
  assert.deepEqual(normalizeBack({ steps: 3 }), { steps: 3 });
});

test('normalizeBack clamps zero and negative steps to one', () => {
  assert.deepEqual(normalizeBack({ steps: 0 }), { steps: 1 });
  assert.deepEqual(normalizeBack({ steps: -1 }), { steps: 1 });
});
