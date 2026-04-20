import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  resolvePrefix,
  getDisplayPrefixLength,
  formatPageList,
  BrowserCoreError,
} from '../../scripts/cdp-core.mjs';

const ids = [
  'ABCD1234EFGH5678',
  'ABCD1234EFGH9999',
  'ZZZZ0000XXXXYYYY',
];

test('resolvePrefix returns exact full match', () => {
  const out = resolvePrefix('ABCD1234EFGH5678', ids);
  assert.equal(out, 'ABCD1234EFGH5678');
});

test('resolvePrefix matches unambiguous prefix (case-insensitive)', () => {
  assert.equal(resolvePrefix('zzzz', ids), 'ZZZZ0000XXXXYYYY');
  assert.equal(resolvePrefix('ZZZZ', ids), 'ZZZZ0000XXXXYYYY');
});

test('resolvePrefix throws prefix_not_found when nothing matches', () => {
  assert.throws(
    () => resolvePrefix('NOPE', ids),
    (e) => e instanceof BrowserCoreError && e.code === 'prefix_not_found'
  );
});

test('resolvePrefix throws prefix_ambiguous when multiple match', () => {
  assert.throws(
    () => resolvePrefix('ABCD', ids),
    (e) => e instanceof BrowserCoreError && e.code === 'prefix_ambiguous'
  );
});

test('resolvePrefix missingHint appears in error message', () => {
  try {
    resolvePrefix('NOPE', ids, 'target', 'Run list first.');
    assert.fail('should have thrown');
  } catch (e) {
    assert.match(e.message, /Run list first\./);
  }
});

test('getDisplayPrefixLength returns MIN for empty input', () => {
  assert.equal(getDisplayPrefixLength([]), 8);
});

test('getDisplayPrefixLength grows until all prefixes are unique', () => {
  // "ABCDxxxx" differs from "ABCDyyyy" at position 5. Need length 5 minimum,
  // but MIN is 8, so we take 8.
  const short = getDisplayPrefixLength(['ABCDxxxx', 'ABCDyyyy']);
  assert.equal(short, 8);

  // Two ids identical through position 12 → needs 13.
  const long = getDisplayPrefixLength([
    'AAAAAAAAAAAA1',
    'AAAAAAAAAAAA2',
  ]);
  assert.equal(long, 13);
});

test('formatPageList produces one line per page with aligned prefix', () => {
  const out = formatPageList([
    { targetId: 'ABCD1234EFGH5678', title: 'Alpha', url: 'https://a.example' },
    { targetId: 'ZZZZ0000XXXXYYYY', title: 'Zulu', url: 'https://z.example' },
  ]);
  const lines = out.split('\n');
  assert.equal(lines.length, 2);
  assert.ok(lines[0].startsWith('ABCD1234'));
  assert.ok(lines[1].startsWith('ZZZZ0000'));
  assert.ok(lines[0].includes('https://a.example'));
  assert.ok(lines[1].includes('https://z.example'));
});

test('formatPageList truncates long titles to 54 chars', () => {
  const longTitle = 'x'.repeat(100);
  const out = formatPageList([
    { targetId: 'AAAAAAAAAAAAAAAA', title: longTitle, url: 'https://a.example' },
  ]);
  // Long title should only appear truncated: 54 chars of 'x'.
  assert.ok(out.includes('x'.repeat(54)));
  assert.ok(!out.includes('x'.repeat(55)));
});
