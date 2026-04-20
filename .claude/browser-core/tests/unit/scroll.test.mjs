import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import {
  normalizeScroll,
  ActionFailedError,
} from '../../scripts/cdp-core.mjs';

function isActionFailedWith(messagePattern) {
  return (error) => error instanceof ActionFailedError && messagePattern.test(error.message);
}

test('normalizeScroll accepts selector shape', () => {
  const selector = '#x["quoted"] ${value}';
  const result = normalizeScroll({ selector });
  assert.deepEqual(result, { kind: 'selector', selector });
});

test('normalizeScroll accepts delta shape', () => {
  const result = normalizeScroll({ x: 10, y: 20 });
  assert.deepEqual(result, { kind: 'delta', x: 10, y: 20 });
});

test('normalizeScroll rejects mixed selector and delta shape', () => {
  assert.throws(
    () => normalizeScroll({ selector: '#x', y: 10 }),
    isActionFailedWith(/selector cannot be combined with x or y/)
  );
});

test('normalizeScroll defaults to page-height delta shape', () => {
  const result = normalizeScroll({});
  assert.deepEqual(result, { kind: 'delta', x: 0, y: null });
});

test('IIFE-building helpers route selectors through JSON.stringify (R2 escaping proof)', () => {
  const source = readFileSync(new URL('../../scripts/cdp-core.mjs', import.meta.url), 'utf8');
  assert.match(source, /JSON\.stringify\(scrollArgs\.selector\)/);
  assert.match(source, /JSON\.stringify\(selectArgs\.selector\)/);
  assert.match(source, /JSON\.stringify\(waitArgs\.selector\)/);
  const tricky = '#x["quoted"] ${value}';
  assert.equal(JSON.stringify(tricky), '"#x[\\"quoted\\"] ${value}"');
});
