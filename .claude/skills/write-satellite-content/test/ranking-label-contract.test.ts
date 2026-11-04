// criterion-label: the ranking label is the writer-facing name of the ranking
// criterion. parseRanking keeps a stored label that differs from its criterion
// trimmed; a missing or byte-equal stored label derives — the two Google labels
// for the Google criteria, else the criterion's leading snake_case identifier
// with spaces — and a criterion with no identifier head halts
// PROVIDERS_SCHEMA_INVALID. loadProvidersDossier attaches the label on the way
// out naming the dossier path and geography, the schema copies reject a blank
// stored label, and runReviewPageChecks requires the label (not the raw
// criterion) inside the methodology note.
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import Ajv2020 from 'ajv/dist/2020';
import addFormats from 'ajv-formats';
import {
  loadProvidersDossier,
  parseRanking,
  runReviewPageChecks,
  serializeMarkdownDocument,
  type DossierRanking,
  type ProvidersDossier
} from '../scripts/content-weaver-contract';

const REPO_ROOT = join(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_DOSSIER = join(REPO_ROOT, '.claude/skills/write-satellite-content/test/fixtures/providers.json');
const SCHEMA_PATHS = [
  '.claude/skills/arch-discover-providers/schemas/providers.schema.json',
  '.claude/skills/arch-differentiate-satellite-anatomy/data/providers.schema.json'
];

// The dossier fixture predates the google_business_profile key; normalize to
// the post-D9 required-null shape so every provider row validates.
function withGbp(dossier: ProvidersDossier): ProvidersDossier {
  for (const geography of dossier.geographies) {
    for (const provider of geography.providers as Array<Record<string, unknown>>) {
      if (!('google_business_profile' in provider)) {
        provider.google_business_profile = null;
      }
    }
  }
  return dossier;
}

function fixtureDossier(): ProvidersDossier {
  return withGbp(JSON.parse(readFileSync(FIXTURE_DOSSIER, 'utf8')) as ProvidersDossier);
}

function writeTempDossier(dossier: unknown): string {
  const file = join(mkdtempSync(join(tmpdir(), 'providers-label-')), 'providers.json');
  writeFileSync(file, JSON.stringify(dossier));
  return file;
}

function ranking(overrides: Partial<DossierRanking & { label?: string }> = {}): DossierRanking {
  return {
    criterion: 'google_rating',
    direction: 'desc',
    evidence: [{ provider: 'A', value: 1, source_url: 'https://x.example/a', observed_at: '2026-09-01' }],
    order: ['A'],
    ...overrides
  };
}

describe('parseRanking', () => {
  test('returns the stored label trimmed', () => {
    expect(parseRanking(ranking({ label: ' Same-day response ' })).label).toBe('Same-day response');
  });

  test.each([
    ['google_rating', 'Google rating'],
    ['google_review_count', 'number of Google reviews']
  ])('label-less %s derives %s', (criterion, label) => {
    expect(parseRanking(ranking({ criterion })).label).toBe(label);
  });

  test('a label-less custom criterion derives its identifier head', () => {
    expect(parseRanking(ranking({ criterion: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories' })).label).toBe('treatment menu breadth');
  });

  test.each([
    ['custom', 'treatment_menu_breadth: number of 20 fixed med spa treatment categories', 'treatment menu breadth'],
    ['google_rating', 'google_rating', 'Google rating'],
    ['google_review_count', 'google_review_count', 'number of Google reviews']
  ])('a stored label byte-equal to its %s criterion derives', (_name, criterion, label) => {
    expect(parseRanking(ranking({ criterion, label: criterion })).label).toBe(label);
  });

  test('a stored label one character off its criterion is kept, not derived', () => {
    expect(parseRanking(ranking({ criterion: 'treatment_menu_breadth', label: 'treatment_menu_breadthx' })).label).toBe('treatment_menu_breadthx');
  });

  test('a stored label on a headless criterion is kept', () => {
    expect(parseRanking(ranking({ criterion: '42 treatment categories', label: 'Category coverage' })).label).toBe('Category coverage');
  });

  test('a criterion with no identifier head halts', () => {
    expect(() => parseRanking(ranking({ criterion: '42 treatment categories' }))).toThrow(/PROVIDERS_SCHEMA_INVALID/);
  });

  test('a stored label byte-equal to a headless criterion still halts', () => {
    expect(() => parseRanking(ranking({ criterion: '42 treatment categories', label: '42 treatment categories' }))).toThrow(/PROVIDERS_SCHEMA_INVALID/);
  });
});

describe('loadProvidersDossier labels', () => {
  test('a pre-fix dossier without label loads with derived labels', () => {
    const dossier = loadProvidersDossier(writeTempDossier(fixtureDossier()));
    expect((dossier.geographies[0].ranking as { label: string }).label).toBe('Google rating');
    expect((dossier.geographies[1].ranking as { label: string }).label).toBe('number of Google reviews');
  });

  test('a stored label survives loading', () => {
    const doc = fixtureDossier();
    (doc.geographies[0].ranking as DossierRanking & { label?: string }).label = 'Licensed response time';
    const dossier = loadProvidersDossier(writeTempDossier(doc));
    expect((dossier.geographies[0].ranking as { label: string }).label).toBe('Licensed response time');
  });

  test('a stored label on a custom criterion loads verbatim', () => {
    const doc = fixtureDossier();
    const ranking = doc.geographies[0].ranking as DossierRanking & { label?: string };
    ranking.criterion = 'response_time_minutes';
    ranking.label = 'Licensed response time';
    const dossier = loadProvidersDossier(writeTempDossier(doc));
    expect((dossier.geographies[0].ranking as { label: string }).label).toBe('Licensed response time');
  });

  test('a label-less custom criterion loads with its derived label', () => {
    const doc = fixtureDossier();
    (doc.geographies[0].ranking as DossierRanking & { label?: string }).criterion = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    const dossier = loadProvidersDossier(writeTempDossier(doc));
    expect((dossier.geographies[0].ranking as { label: string }).label).toBe('treatment menu breadth');
  });

  test('a stored label byte-equal to its custom criterion loads as the derived label', () => {
    const doc = fixtureDossier();
    const ranking = doc.geographies[0].ranking as DossierRanking & { label?: string };
    ranking.criterion = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    ranking.label = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    const dossier = loadProvidersDossier(writeTempDossier(doc));
    expect((dossier.geographies[0].ranking as { label: string }).label).toBe('treatment menu breadth');
  });

  test.each([0, 1])('a label-less criterion with no identifier head in geographies[%i] halts naming the dossier path, geography and missing label', (index) => {
    const doc = fixtureDossier();
    const city = doc.geographies[index].target_city;
    (doc.geographies[index].ranking as DossierRanking & { label?: string }).criterion = '42 treatment categories';
    const file = writeTempDossier(doc);
    let thrown: Error | null = null;
    try {
      loadProvidersDossier(file);
    } catch (error) {
      thrown = error as Error;
    }
    expect(thrown).not.toBeNull();
    expect(thrown!.message).toContain('PROVIDERS_SCHEMA_INVALID');
    expect(thrown!.message).toContain(file);
    expect(thrown!.message).toContain(`geography ${city}`);
    expect(thrown!.message).toContain('42 treatment categories');
    expect(thrown!.message).toContain('label');
  });

  test.each(['', '   '])('a stored label of %s is rejected', (blank) => {
    const doc = fixtureDossier();
    (doc.geographies[0].ranking as { label?: string }).label = blank;
    expect(() => loadProvidersDossier(writeTempDossier(doc))).toThrow(/PROVIDERS_SCHEMA_INVALID/);
  });
});

describe('providers.schema.json copies', () => {
  const dossier = fixtureDossier();
  for (const rel of SCHEMA_PATHS) {
    const ajv = new Ajv2020({ allErrors: true, strict: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync(join(REPO_ROOT, rel), 'utf8')) as object);
    test(`${rel} accepts missing and nonblank label, rejects blank`, () => {
      const stored = structuredClone(dossier);
      (stored.geographies[0].ranking as { label?: string }).label = 'Google rating';
      expect(validate(stored), JSON.stringify(validate.errors)).toBe(true);
      const prefix = structuredClone(dossier);
      expect(validate(prefix), JSON.stringify(validate.errors)).toBe(true);
      const blank = structuredClone(dossier);
      (blank.geographies[0].ranking as { label?: string }).label = '   ';
      expect(validate(blank)).toBe(false);
    });
  }
});

describe('methodology note requires the label', () => {
  const geography = (rank: DossierRanking) => ({
    target_city: 'Tucson',
    providers: [],
    ranking: rank
  });
  const ctx = (rank: DossierRanking) => ({
    geography: geography(rank) as never,
    allowlist: ['Sunward Air'],
    claim_bindings: [],
    dilutor_urls: [],
    client_url: 'https://sunwardair.example/',
    page_slug: 'best-tucson-hvac',
    planned_topn_slug: 'best-tucson-hvac'
  });
  const check = (kind: string, rank: DossierRanking, body: string) =>
    runReviewPageChecks(
      { slug: 'best-tucson-hvac', page_kind: kind, cross_links: [] },
      serializeMarkdownDocument({ slug: 'best-tucson-hvac' }, body),
      ctx(rank)
    );

  const storedLabel = ranking({ label: 'Licensed response time' });
  const labelLess = ranking({ criterion: 'google_review_count' });
  const customDerived = ranking({ criterion: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories' });
  const byteEqual = ranking({
    criterion: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories',
    label: 'treatment_menu_breadth: number of 20 fixed med spa treatment categories'
  });

  test.each(['topn_list', 'comparison'])('a %s body naming the stored label passes', (kind) => {
    const failures = check(kind, storedLabel, 'Methodology: ranked by Licensed response time. Sunward Air leads.');
    expect(failures.filter((failure) => failure.reason === 'methodology_note_missing')).toEqual([]);
  });

  test.each(['topn_list', 'comparison'])('a %s body naming the derived label of a label-less dossier passes', (kind) => {
    const failures = check(kind, labelLess, 'Methodology: ranked by number of Google reviews. Sunward Air leads.');
    expect(failures.filter((failure) => failure.reason === 'methodology_note_missing')).toEqual([]);
  });

  test('a body naming only the raw criterion fails and names the expected label', () => {
    const failures = check('topn_list', labelLess, 'Methodology: ranked by google_review_count. Sunward Air leads.');
    const failure = failures.find((entry) => entry.reason === 'methodology_note_missing');
    expect(failure).toBeDefined();
    expect(failure!.message).toContain('number of Google reviews');
  });

  test.each(['topn_list', 'comparison'])('a %s body naming the derived custom label passes', (kind) => {
    const failures = check(kind, customDerived, 'Methodology: ranked by treatment menu breadth. Sunward Air leads.');
    expect(failures.filter((failure) => failure.reason === 'methodology_note_missing')).toEqual([]);
  });

  test('a byte-equal stored label requires the derived label, not the raw criterion', () => {
    const failures = check('topn_list', byteEqual, 'Methodology: ranked by treatment menu breadth. Sunward Air leads.');
    expect(failures.filter((failure) => failure.reason === 'methodology_note_missing')).toEqual([]);
    const raw = check('topn_list', byteEqual, 'Methodology: ranked by treatment_menu_breadth: number of 20 fixed med spa treatment categories. Sunward Air leads.');
    const failure = raw.find((entry) => entry.reason === 'methodology_note_missing');
    expect(failure).toBeDefined();
    expect(failure!.message).toContain('treatment menu breadth');
  });

  test('a case-changed label fails', () => {
    const failures = check('topn_list', storedLabel, 'Methodology: ranked by licensed response time. Sunward Air leads.');
    expect(failures.some((failure) => failure.reason === 'methodology_note_missing')).toBe(true);
  });

  test.each(['topn_list', 'comparison'])('a %s body naming the label in prose with no methodology word passes', (kind) => {
    const failures = check(kind, storedLabel, 'Ranked by Licensed response time. Sunward Air leads.');
    expect(failures.filter((failure) => failure.reason === 'methodology_note_missing')).toEqual([]);
  });

  test.each(['topn_list', 'comparison'])('a %s body naming the label only inside a heading refuses methodology_note_missing', (kind) => {
    for (const body of [
      '## Ranked by Licensed response time\n\nSunward Air leads the providers.\n',
      'Ranked by Licensed response time\n=================================\n\nSunward Air leads the providers.\n',
    ]) {
      const failures = check(kind, storedLabel, body);
      expect(failures.some((failure) => failure.reason === 'methodology_note_missing'), JSON.stringify(body)).toBe(true);
    }
  });
});
