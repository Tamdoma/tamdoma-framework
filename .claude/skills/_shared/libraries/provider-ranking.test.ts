// provider-ranking-contract: the one definition of the ranking evidence rule
// is exercised here on hand-written geographies. Expected verdicts are written
// by hand from the producer's rule, never computed through the function under
// test: membership follows expectedEvidenceProviders (google_rating needs a
// rating, google_review_count needs a count, every other criterion needs all
// providers), the listed order must equal evidence sorted under direction
// (value, then review count desc on equal ratings, then name) with unrated
// providers after every ranked one in the order they are listed, and the
// evidence array's own storage order is never checked.

import { describe, expect, test } from 'bun:test';
import {
  checkProviderRanking,
  compareRanked,
  rankableProviderNames,
  type RankingProviderLike,
} from './provider-ranking';

const provider = (name: string, rating: number | null, count: number | null): RankingProviderLike => ({
  name,
  google_rating: rating === null ? null : { value: rating },
  google_review_count: count === null ? null : { value: count },
});

const entry = (provider: string, value: number) => ({
  provider,
  value,
  source_url: 'https://maps.example/' + provider,
  observed_at: '2026-09-01',
});

describe('rankableProviderNames', () => {
  const providers = [provider('Rated Co', 4.5, 100), provider('Unrated Co', null, 0), provider('Countless Co', 4.2, null)];
  test('google_rating membership needs a rating', () => {
    expect(rankableProviderNames(providers, 'google_rating')).toEqual(['Rated Co', 'Countless Co']);
  });
  test('google_review_count membership needs a count', () => {
    expect(rankableProviderNames(providers, 'google_review_count')).toEqual(['Rated Co', 'Unrated Co']);
  });
  test('any other criterion needs every provider', () => {
    expect(rankableProviderNames(providers, 'response_time')).toEqual(['Rated Co', 'Unrated Co', 'Countless Co']);
  });
});

describe('compareRanked', () => {
  test('primary value under direction, then review count descending, then name', () => {
    const secondary = (name: string): number => (name === 'Many Reviews' ? 50 : 10);
    const many = { provider: 'Many Reviews', value: 4.5 };
    const few = { provider: 'Few Reviews', value: 4.5 };
    expect(compareRanked(many, few, 'desc', secondary)).toBeLessThan(0);
    expect(compareRanked(few, many, 'desc', secondary)).toBeGreaterThan(0);
    expect(compareRanked(many, few, 'asc', () => 0)).toBeGreaterThan(0);
    expect(compareRanked({ provider: 'A Co', value: 4.5 }, { provider: 'B Co', value: 4.5 }, 'desc', () => 0)).toBeLessThan(0);
  });
});

describe('checkProviderRanking', () => {
  const geo = (): { providers: RankingProviderLike[]; ranking: { criterion: string; direction: 'desc' | 'asc'; evidence: { provider: string; value: number; source_url: string; observed_at: string }[]; order: string[] } } => ({
    providers: [
      provider('Alpha Co', 4.9, 612),
      provider('Beta Co', 4.5, 431),
      provider('Gamma Co', 4.4, 356),
      provider('Tail Co', null, 0),
    ],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [entry('Alpha Co', 4.9), entry('Beta Co', 4.5), entry('Gamma Co', 4.4)],
      order: ['Alpha Co', 'Beta Co', 'Gamma Co', 'Tail Co'],
    },
  });

  test('a dossier with an unrated tail provider is accepted', () => {
    expect(checkProviderRanking(geo().providers, geo().ranking)).toBeNull();
  });

  test('the unrated tail keeps the order the dossier lists it in', () => {
    const doc = geo();
    doc.providers.push(provider('Second Tail Co', null, 0));
    doc.ranking.order = ['Alpha Co', 'Beta Co', 'Gamma Co', 'Second Tail Co', 'Tail Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
    doc.ranking.order = ['Alpha Co', 'Beta Co', 'Gamma Co', 'Tail Co', 'Second Tail Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
  });

  test('an unrated provider may not sit before a ranked one', () => {
    const doc = geo();
    doc.ranking.order = ['Tail Co', 'Alpha Co', 'Beta Co', 'Gamma Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('an evidence entry for a provider with no value is refused', () => {
    const doc = geo();
    doc.ranking.evidence.push(entry('Tail Co', 4.0));
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('a rated provider missing its evidence entry is refused', () => {
    const doc = geo();
    doc.ranking.evidence = doc.ranking.evidence.filter((e) => e.provider !== 'Gamma Co');
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('a duplicate evidence entry is refused', () => {
    const doc = geo();
    doc.ranking.evidence.push(entry('Beta Co', 4.5));
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('a non-finite evidence value is refused', () => {
    const doc = geo();
    doc.ranking.evidence[0].value = Number.POSITIVE_INFINITY;
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('a listed order that differs from the evidence ranking is refused', () => {
    const doc = geo();
    doc.ranking.order = ['Beta Co', 'Alpha Co', 'Gamma Co', 'Tail Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('a listed order whose tail names a provider not in the dossier is refused', () => {
    const doc = geo();
    doc.ranking.order = ['Alpha Co', 'Beta Co', 'Gamma Co', 'Ghost Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('equal ratings order by review count descending, then by name', () => {
    const doc = geo();
    doc.providers = [provider('Zeta Co', 4.5, 100), provider('Alpha Co', 4.5, 100), provider('Beta Co', 4.5, 431)];
    doc.ranking.evidence = [entry('Beta Co', 4.5), entry('Alpha Co', 4.5), entry('Zeta Co', 4.5)];
    doc.ranking.order = ['Beta Co', 'Alpha Co', 'Zeta Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
    // Same values and counts: the name decides and the name-first order is the
    // only one the rule accepts.
    doc.ranking.order = ['Beta Co', 'Zeta Co', 'Alpha Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('the evidence array may be stored in any order', () => {
    const doc = geo();
    doc.ranking.evidence.reverse();
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
  });

  test('google_review_count membership and direction follow that criterion', () => {
    const doc = geo();
    doc.ranking.criterion = 'google_review_count';
    doc.ranking.evidence = [entry('Alpha Co', 612), entry('Beta Co', 431), entry('Gamma Co', 356), entry('Tail Co', 0)];
    doc.ranking.order = ['Alpha Co', 'Beta Co', 'Gamma Co', 'Tail Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
    doc.ranking.evidence = doc.ranking.evidence.filter((e) => e.provider !== 'Tail Co');
    expect(checkProviderRanking(doc.providers, doc.ranking)).not.toBeNull();
  });

  test('an asc direction orders low values first', () => {
    const doc = geo();
    doc.providers = [provider('Low Co', 3.0, 10), provider('High Co', 4.9, 10)];
    doc.ranking.direction = 'asc';
    doc.ranking.evidence = [entry('High Co', 4.9), entry('Low Co', 3.0)];
    doc.ranking.order = ['Low Co', 'High Co'];
    expect(checkProviderRanking(doc.providers, doc.ranking)).toBeNull();
  });
});
