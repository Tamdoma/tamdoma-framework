import { describe, expect, test } from 'bun:test';
import {
  assertValidPageRecord,
  PageRecordError,
  RESERVED_SLUGS,
  type PageRecord
} from '../lib/page-records';

function record(patch: Partial<PageRecord>): PageRecord {
  return {
    record_id: 'quiet-water-heater-fix',
    subject: 'water heater sediment flush',
    title: 'Quiet Water Heater Flush',
    slug: 'quiet-water-heater-fix',
    group: 'Water Heaters',
    page_kind: 'article',
    route_key: 'editorial',
    ...patch
  };
}

function recordError(patch: Partial<PageRecord>): PageRecordError {
  try {
    assertValidPageRecord(record(patch));
  } catch (error) {
    if (error instanceof PageRecordError) return error;
    throw error;
  }
  throw new Error('Expected PageRecordError');
}

describe('assertValidPageRecord', () => {
  test('accepts a well-formed record', () => {
    expect(() => assertValidPageRecord(record({}))).not.toThrow();
  });

  test('rejects an empty subject', () => {
    expect(recordError({ subject: '   ' }).detail).toContain('subject');
  });

  test('rejects an empty title', () => {
    expect(recordError({ title: '' }).detail).toContain('title');
  });

  test('rejects a slug outside the kebab pattern', () => {
    expect(recordError({ slug: 'Bad Slug!' }).detail).toContain('slug');
    expect(recordError({ slug: 'trailing-' }).detail).toContain('slug');
  });

  test('rejects a reserved slug', () => {
    for (const slug of RESERVED_SLUGS) {
      expect(recordError({ slug, record_id: slug }).detail).toContain('reserved');
    }
  });

  // satellite-research-counts: phrase-pattern hits are evidence at the
  // aggregate gate, not a per-record rejection.
  test('accepts a smell-matching slug and title as evidence-only', () => {
    expect(() => assertValidPageRecord(record({ slug: 'top-7-water-heaters' }))).not.toThrow();
    expect(() => assertValidPageRecord(record({ title: 'Top 7 Delve Tricks' }))).not.toThrow();
  });

  test('reserved set stays byte-identical to the sitemap source', () => {
    expect([...RESERVED_SLUGS]).toEqual(['home', 'index', 'admin', 'wp-admin', 'api', 'sitemap', 'robots', 'feed', 'rss']);
  });
});
