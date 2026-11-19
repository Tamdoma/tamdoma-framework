// about-identity-title criterion 2: the 20 about_title values the catalog
// carried before network-about-titles pass the check, and the check refuses
// two titles equal after normalization (lowercase, trim, collapsed
// whitespace, punctuation dropped) or any title matching the banned formulas
// "About", "About Us", "Our Story", "About <name>". network-about-titles: the
// identity catalog itself carries no about_title.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  assertAboutTitleCatalog,
  normalizeAboutTitle,
  type EditorialIdentity
} from '../scripts/generate-persona';
import { CATALOG_ABOUT_TITLES } from '../../arch-discover-providers/test/about-titles-helpers';

const poolPath = join('.claude/skills/arch-define-entity/data/editorial-identities.json');

function loadPool(): { records: EditorialIdentity[] } {
  const records = (JSON.parse(readFileSync(poolPath, 'utf8')) as { records: EditorialIdentity[] }).records;
  return { records: records.map((record) => ({ ...record, about_title: CATALOG_ABOUT_TITLES[record.identity_id] })) };
}

function captureError(run: () => void): { code: string; message: string } {
  try {
    run();
  } catch (error) {
    return JSON.parse((error as Error).message) as { code: string; message: string };
  }
  throw new Error('expected halt');
}

describe('about_title catalog', () => {
  test('the identity catalog carries no about_title', () => {
    const records = (JSON.parse(readFileSync(poolPath, 'utf8')) as { records: EditorialIdentity[] }).records;
    expect(records.filter((record) => 'about_title' in record).map((record) => record.identity_id)).toEqual([]);
  });

  test('the 20 catalog titles of record pass', () => {
    const records = loadPool().records;
    expect(records).toHaveLength(20);
    for (const record of records) {
      expect(typeof record.about_title, record.identity_id + ' carries a hand-written about_title').toBe('string');
      expect((record.about_title as string).trim().length, record.identity_id).toBeGreaterThan(0);
    }
    expect(() => assertAboutTitleCatalog(records)).not.toThrow();
  });

  test('titles equal after normalization are refused', () => {
    const records = loadPool().records.map((record) => ({ ...record }));
    records[1].about_title = '  ' + (records[0].about_title as string).toLowerCase().replace(/\.$/, '') + '!! ';
    const error = captureError(() => assertAboutTitleCatalog(records));
    expect(error.code).toBe('about_title_catalog_invalid');
    expect(error.message).toContain(records[0].identity_id);
    expect(error.message).toContain(records[1].identity_id);
  });

  const formulas: Array<[string, string]> = [
    ['About', 'About'],
    ['About Us!', 'About Us'],
    ['OUR   STORY', 'Our Story'],
    ['About Meridian Plumbing', 'About <name>']
  ];
  for (const [title, label] of formulas) {
    test('formula refused: ' + label, () => {
      const records = loadPool().records.map((record) => ({ ...record }));
      records[3].about_title = title;
      const error = captureError(() => assertAboutTitleCatalog(records));
      expect(error.code).toBe('about_title_catalog_invalid');
      expect(error.message).toContain(records[3].identity_id);
    });
  }

  test('normalization drops punctuation and collapses whitespace', () => {
    // Punctuation is dropped (not spaced), so 'About Us!' and 'About Us'
    // normalize together while a cased duplicate cannot evade the check.
    expect(normalizeAboutTitle('  A—B,   C! ')).toBe('ab c');
    expect(normalizeAboutTitle('About Us!')).toBe(normalizeAboutTitle('about   us'));
  });
});
