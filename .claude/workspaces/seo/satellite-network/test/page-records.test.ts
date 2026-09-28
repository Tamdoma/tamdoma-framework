import { describe, expect, test } from 'bun:test';
import {
  assertValidPageRecord,
  PageRecordError,
  RESERVED_SLUGS,
  type PageRecord
} from '../lib/page-records';
import type { BanFile } from '../../../../skills/_shared/scripts/pool-smell';

const bans: BanFile = {
  banned_tokens: ['delve'],
  phrase_patterns: ['^top-[0-9]+'],
  phrase_repetition_threshold: 0.05
};

const cleanBans: BanFile = { banned_tokens: [], phrase_patterns: [], phrase_repetition_threshold: 1 };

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
    assertValidPageRecord(record(patch), bans);
  } catch (error) {
    if (error instanceof PageRecordError) return error;
    throw error;
  }
  throw new Error('Expected PageRecordError');
}

describe('assertValidPageRecord', () => {
  test('accepts a well-formed record', () => {
    expect(() => assertValidPageRecord(record({}), bans)).not.toThrow();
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

  test('rejects a smell-banned title', () => {
    expect(recordError({ title: 'Delve Into Water Heaters' }).detail).toContain('delve');
  });

  test('rejects a smell-banned slug', () => {
    expect(recordError({ slug: 'top-7-water-heaters' }).detail).toContain('formulaic');
  });

  test('reserved set stays byte-identical to the sitemap source', () => {
    expect([...RESERVED_SLUGS]).toEqual(['home', 'index', 'admin', 'wp-admin', 'api', 'sitemap', 'robots', 'feed', 'rss']);
  });

  test('empty ban file rejects nothing by smell', () => {
    expect(() => assertValidPageRecord(record({ title: 'Top 7 Delve Tricks' }), cleanBans)).not.toThrow();
  });
});
