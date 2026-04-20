import { test } from 'node:test';
import assert from 'node:assert/strict';

import { normalizeReload } from '../../scripts/cdp-core.mjs';

test('normalizeReload defaults ignoreCache to false', () => {
  assert.deepEqual(normalizeReload({}), { ignoreCache: false });
});

test('normalizeReload accepts explicit ignore_cache boolean', () => {
  assert.deepEqual(normalizeReload({ ignore_cache: true }), { ignoreCache: true });
});
