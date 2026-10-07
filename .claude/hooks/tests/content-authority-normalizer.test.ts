/**
 * content-authority-normalizer Test
 *
 * Unit coverage for the shared content-authority normalizer
 * (sub-brief U1 / plan.md D1, D2, D3). Asserts the normalized union for
 * scalar, list, props-only and canonical declarations, every named error
 * code, consumer-ID derivation and the consumer field override.
 */

import { expect, test } from 'bun:test';

const {
  normalizeContentAuthority,
  consumerId,
} = require('../../skills/dev-build-astro/scripts/lib/composition/content-authority.js') as {
  normalizeContentAuthority: (section: unknown) => NormalizedAuthority;
  consumerId: (section: unknown, normalized: NormalizedAuthority) => string;
};

type NormalizedAuthority =
  | { kind: 'writer'; sources: string[] }
  | { kind: 'props-only' }
  | { kind: 'canonical'; dataset: Record<string, unknown> };

const CANONICAL = { kind: 'canonical', source: 'navigation-spec-v1', projection: 'county-grouped-cities' };

function thrownCode(fn: () => unknown): string {
  try {
    fn();
  } catch (error) {
    return (error as Error & { code?: string }).code ?? '(no code)';
  }
  return '(no throw)';
}

// --- writer declarations: scalar and ordered list ---------------------------

test('scalar content_source normalizes to a one-source writer', () => {
  expect(normalizeContentAuthority({ content_source: 'hero' }))
    .toEqual({ kind: 'writer', sources: ['hero'] });
});

test('list content_source normalizes to a writer preserving declared order', () => {
  expect(normalizeContentAuthority({ content_source: ['a', 'b'] }))
    .toEqual({ kind: 'writer', sources: ['a', 'b'] });
  expect(normalizeContentAuthority({ content_source: ['b', 'a'] }))
    .toEqual({ kind: 'writer', sources: ['b', 'a'] });
});

test('content_mapping follows the same scalar and list rules', () => {
  expect(normalizeContentAuthority({ content_mapping: 'intro' }))
    .toEqual({ kind: 'writer', sources: ['intro'] });
  expect(normalizeContentAuthority({ content_mapping: ['x', 'y', 'z'] }))
    .toEqual({ kind: 'writer', sources: ['x', 'y', 'z'] });
});

// --- props-only marker ------------------------------------------------------

test('scalar "props" content_source normalizes to props-only', () => {
  expect(normalizeContentAuthority({ content_source: 'props' })).toEqual({ kind: 'props-only' });
});

test('scalar "props" content_mapping normalizes to props-only', () => {
  expect(normalizeContentAuthority({ content_mapping: 'props' })).toEqual({ kind: 'props-only' });
});

// --- canonical dataSource ---------------------------------------------------

test('dataSource normalizes to canonical with the dataset object passed through', () => {
  const section = { dataSource: { ...CANONICAL, variant: 'slice-a' } };
  const normalized = normalizeContentAuthority(section);
  expect(normalized.kind).toBe('canonical');
  expect((normalized as { kind: 'canonical'; dataset: Record<string, unknown> }).dataset).toBe(section.dataSource);
});

test('invalid dataSource fails canonical validation with a named error', () => {
  expect(thrownCode(() => normalizeContentAuthority({ dataSource: { kind: 'canonical' } })))
    .toBe('CONTENT_AUTHORITY_INVALID_DATASOURCE');
  expect(thrownCode(() => normalizeContentAuthority({ dataSource: 42 })))
    .toBe('CONTENT_AUTHORITY_INVALID_DATASOURCE');
});

// --- named errors ------------------------------------------------------------

test('no authority branch throws CONTENT_AUTHORITY_MISSING', () => {
  expect(thrownCode(() => normalizeContentAuthority({}))).toBe('CONTENT_AUTHORITY_MISSING');
  expect(thrownCode(() => normalizeContentAuthority({ props: { heading: 'x' } }))).toBe('CONTENT_AUTHORITY_MISSING');
  expect(thrownCode(() => normalizeContentAuthority(undefined))).toBe('CONTENT_AUTHORITY_MISSING');
});

test('writer key plus dataSource throws CONTENT_AUTHORITY_AMBIGUOUS', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 'hero', dataSource: CANONICAL })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
  expect(thrownCode(() => normalizeContentAuthority({ content_mapping: 'hero', dataSource: CANONICAL })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
});

test('"props" scalar plus dataSource throws CONTENT_AUTHORITY_AMBIGUOUS', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 'props', dataSource: CANONICAL })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
});

test('"props" inside a writer list throws CONTENT_AUTHORITY_AMBIGUOUS', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: ['a', 'props'] })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
  expect(thrownCode(() => normalizeContentAuthority({ content_mapping: ['props'] })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
});

test('both writer keys declared throws CONTENT_AUTHORITY_AMBIGUOUS', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 'a', content_mapping: 'a' })))
    .toBe('CONTENT_AUTHORITY_AMBIGUOUS');
});

test('empty writer list throws CONTENT_SOURCE_EMPTY_LIST', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: [] }))).toBe('CONTENT_SOURCE_EMPTY_LIST');
  expect(thrownCode(() => normalizeContentAuthority({ content_mapping: [] }))).toBe('CONTENT_SOURCE_EMPTY_LIST');
});

test('repeated ID in one list throws CONTENT_SOURCE_DUPLICATE', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: ['a', 'b', 'a'] })))
    .toBe('CONTENT_SOURCE_DUPLICATE');
});

test('non-string or non-kebab IDs throw CONTENT_SOURCE_INVALID_ID', () => {
  expect(thrownCode(() => normalizeContentAuthority({ content_source: ['a', 7] })))
    .toBe('CONTENT_SOURCE_INVALID_ID');
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 'Hero_Section' })))
    .toBe('CONTENT_SOURCE_INVALID_ID');
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 'has space' })))
    .toBe('CONTENT_SOURCE_INVALID_ID');
  expect(thrownCode(() => normalizeContentAuthority({ content_source: 42 })))
    .toBe('CONTENT_SOURCE_INVALID_ID');
});

// --- consumerId --------------------------------------------------------------

test('non-empty consumer field wins over every derived rule', () => {
  expect(consumerId({ content_source: 'hero', consumer: 'hero-override' }, normalizeContentAuthority({ content_source: 'hero' })))
    .toBe('hero-override');
  expect(consumerId({ content_source: ['a', 'b'], consumer: 'band' }, normalizeContentAuthority({ content_source: ['a', 'b'] })))
    .toBe('band');
  expect(consumerId({ content_source: 'props', consumer: 'stats-band' }, normalizeContentAuthority({ content_source: 'props' })))
    .toBe('stats-band');
});

test('writer with exactly one source derives the bare source ID', () => {
  expect(consumerId({ content_source: 'hero' }, normalizeContentAuthority({ content_source: 'hero' }))).toBe('hero');
});

test('writer multi-source without consumer throws CONSUMER_ID_REQUIRED naming the position', () => {
  const section = { order: 3, content_source: ['a', 'b'] };
  let message = '';
  try {
    consumerId(section, normalizeContentAuthority(section));
  } catch (error) {
    message = (error as Error).message;
    expect((error as Error & { code?: string }).code).toBe('CONSUMER_ID_REQUIRED');
  }
  expect(message).toContain('order=3');
});

test('props-only without consumer throws CONSUMER_ID_REQUIRED', () => {
  const section = { content_source: 'props' };
  expect(thrownCode(() => consumerId(section, normalizeContentAuthority(section))))
    .toBe('CONSUMER_ID_REQUIRED');
});

test('canonical derives the canonicalDatasetStem for default and named variants', () => {
  const plain = { dataSource: CANONICAL };
  expect(consumerId(plain, normalizeContentAuthority(plain))).toBe('county-grouped-cities');
  const varied = { dataSource: { ...CANONICAL, variant: 'metro' } };
  expect(consumerId(varied, normalizeContentAuthority(varied))).toBe('county-grouped-cities--metro');
});

test('invalid consumer field throws CONSUMER_ID_INVALID', () => {
  expect(thrownCode(() => consumerId({ content_source: 'hero', consumer: 42 }, { kind: 'writer', sources: ['hero'] })))
    .toBe('CONSUMER_ID_INVALID');
  expect(thrownCode(() => consumerId({ content_source: 'hero', consumer: '' }, { kind: 'writer', sources: ['hero'] })))
    .toBe('CONSUMER_ID_INVALID');
  expect(thrownCode(() => consumerId({ content_source: 'hero', consumer: 'Not_Kebab' }, { kind: 'writer', sources: ['hero'] })))
    .toBe('CONSUMER_ID_INVALID');
});
