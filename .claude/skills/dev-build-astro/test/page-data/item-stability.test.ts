/**
 * item-stability.test.ts — the normalizeItem-stability gate (plan D5).
 * assertItemStable(item) passes exactly when
 * JSON.stringify(normalizeItem(item)) === JSON.stringify(item); any other item
 * throws an ITEM_NOT_NORMALIZED error naming what the writer must fix.
 *
 * scripts/lib/page-data/item-grammar.ts is planned (U2); the import failing is
 * the expected red until that leaf lands.
 */
import { describe, expect, test } from 'bun:test';
import { normalizeItem, type Item } from '../../kit/section-content.ts';
import { assertItemStable } from '../../scripts/lib/page-data/item-grammar.ts';

const STABLE: Item[] = [
  { title: 'T', content: 'c' },
  { label: 'Phone', value: '555' },
  { title: 'T', href: '/x' },
  'plain text',
];

describe('assertItemStable', () => {
  for (const item of STABLE) {
    test('stable item passes: ' + JSON.stringify(item), () => {
      expect(() => assertItemStable(item)).not.toThrow();
      expect(JSON.stringify(normalizeItem(item))).toBe(JSON.stringify(item));
    });
  }

  test('a link-led content item throws ITEM_NOT_NORMALIZED', () => {
    expect(() => assertItemStable({ title: 'T', content: '[a](x)' }))
      .toThrow(/ITEM_NOT_NORMALIZED/);
  });

  test('a link-led string item throws ITEM_NOT_NORMALIZED', () => {
    expect(() => assertItemStable('[a](x)')).toThrow(/ITEM_NOT_NORMALIZED/);
  });
});
