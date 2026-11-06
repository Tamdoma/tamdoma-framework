// category-total-credit: the ranking's category total (every N the criterion
// or label writes as "of N") needs no binding when the occurrence lies inside
// a verbatim criterion/label or is printed "of N"/"of the N" and neither its
// sentence nor an enclosing heading names a provider whose dossier figures
// include N. The proof replays the recorded apollo-house-nyc-2026-q4 pages
// (fixture README names the capture command and commit); bindings are rebuilt
// from the dossier entries the pages cite.
import { describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as path from 'node:path';
import {
  assertClaimBindings,
  assertFieldClaimCoverage,
  loadProvidersDossier,
  parseMarkdownDocument,
  parseRanking,
  runReviewPageChecks,
  serializeMarkdownDocument,
  type ClaimBinding,
  type DossierGeography,
  type LinkPlanPage,
} from '../scripts/content-weaver-contract';

const FIXTURE = path.join(import.meta.dir, 'fixtures', 'category-total-credit');
const dossier = loadProvidersDossier(path.join(FIXTURE, '00-network/providers.json'));

interface ExpectedExcerpt {
  file: string;
  heading_path: string[];
  sentence: string;
  before: string;
  expected: string;
  no_total: string;
}
interface ExpectedPage {
  slug: string;
  file: string;
  city: string;
  page_kind: string;
  dilutor_urls: string[];
  bindings_file: string;
  committed: { before: string; expected: string; no_total: string };
  removed: { before: string; expected: string; no_total: string };
  excerpts: ExpectedExcerpt[];
}
const EXPECTED = JSON.parse(fs.readFileSync(path.join(FIXTURE, 'expected.json'), 'utf8')) as {
  client_url: string;
  client_name: string;
  pages: ExpectedPage[];
};

function geography(city: string): DossierGeography {
  const geo = dossier.geographies.find((g) => g.target_city === city);
  if (geo === undefined) throw new Error('fixture geography missing: ' + city);
  return geo;
}

// criterion 3's variant: identical providers and evidence values, a criterion
// (and derived label) that writes no "of N", so the exemption set is empty.
function noTotalGeography(city: string): DossierGeography {
  const geo = geography(city);
  return {
    ...geo,
    ranking: parseRanking({ ...geo.ranking, criterion: 'google_rating', label: undefined }),
  };
}

function bindings(page: ExpectedPage): ClaimBinding[] {
  return JSON.parse(fs.readFileSync(path.join(FIXTURE, page.bindings_file), 'utf8')) as ClaimBinding[];
}

function pageBody(file: string): string {
  return parseMarkdownDocument(fs.readFileSync(path.join(FIXTURE, file), 'utf8')).body;
}

// Excerpt files carry a body fragment only (headings plus their sentence),
// no frontmatter.
function excerptBody(file: string): string {
  return fs.readFileSync(path.join(FIXTURE, file), 'utf8');
}

function planPage(page: ExpectedPage): LinkPlanPage {
  return { slug: page.slug, page_kind: page.page_kind, cross_links: [] };
}

// The claim leg of the review checks: unsourced_number failures only, first
// finding wins, matching assertClaimBindings' own ordering. Other failure
// reasons (proper nouns, methodology note) are outside this leaf's matrix.
function claimFindings(page: ExpectedPage, body: string, dilutors: string[], geo: DossierGeography): string[] {
  const written = serializeMarkdownDocument({ slug: page.slug }, body);
  return runReviewPageChecks(planPage(page), written, {
    geography: geo,
    allowlist: [],
    claim_bindings: bindings(page),
    dilutor_urls: dilutors,
    client_url: EXPECTED.client_url,
    client_name: EXPECTED.client_name,
    page_slug: page.slug,
    planned_topn_slug: null,
  }).filter((failure) => failure.reason === 'unsourced_number').map((failure) => failure.message);
}

function optsFor(page: ExpectedPage, dilutors: string[] = page.dilutor_urls) {
  return {
    dilutorUrls: dilutors,
    clientUrl: EXPECTED.client_url,
    clientName: EXPECTED.client_name,
    pageKind: page.page_kind,
    pageSlug: page.slug,
    plannedTopnSlug: null,
  };
}

function claimOutcome(body: string, page: ExpectedPage, geo: DossierGeography, dilutors: string[]): string {
  try {
    assertClaimBindings(body, bindings(page), geo, optsFor(page, dilutors));
    return 'clean';
  } catch (error) {
    return (error as Error).message;
  }
}

describe('category-total-credit recorded replay (criterion 1)', () => {
  for (const page of EXPECTED.pages) {
    test(`every sentence printing 15 in ${page.slug} gives its fixture outcome`, () => {
      for (const excerpt of page.excerpts) {
        const findings = claimFindings(page, excerptBody(excerpt.file), [], geography(page.city));
        const actual = findings.length === 0 ? 'clean' : findings[0];
        expect(`${excerpt.file}: ${actual}`).toBe(`${excerpt.file}: ${excerpt.expected}`);
      }
    });
  }

  for (const page of EXPECTED.pages) {
    test(`committed ${page.slug} keeps its claim result unless it was a total finding`, () => {
      const findings = claimFindings(page, pageBody(path.join('pages', page.file)), page.dilutor_urls, geography(page.city));
      const actual = findings.length === 0 ? 'clean' : findings[0];
      expect(actual).toBe(page.committed.expected);
      // Criterion 1's second half: a moved result is only allowed when the
      // before finding was a category-total (figure 15) finding.
      const beforeWasTotalFinding = /^CLAIM_BINDING_\w+: 15$/.test(page.committed.before);
      expect(page.committed.expected === page.committed.before || beforeWasTotalFinding).toBe(true);
    });

    test(`${page.slug} with Source lines removed gives the fixture outcome`, () => {
      const findings = claimFindings(page, pageBody(path.join('pages-source-removed', page.file)), page.dilutor_urls, geography(page.city));
      const actual = findings.length === 0 ? 'clean' : findings[0];
      expect(actual).toBe(page.removed.expected);
    });
  }
});

// Criterion 2's refusal battery on the recorded Greenwich Village dossier.
// Each body is synthetic and minimal: a provider's own figure printed as the
// total keeps today's rules wherever the exemption cannot apply.
describe('category-total-credit refusals (criterion 2)', () => {
  const page = EXPECTED.pages.find((p) => p.slug === 'apollo-house') as ExpectedPage;
  const geo = geography(page.city);
  const totalBinding = (sourceUrl: string): ClaimBinding => ({
    claim: 'ranking_evidence',
    provider: 'Apollo House',
    dossier_ref: { kind: 'ranking_evidence', key: 'ranking_evidence' },
    source_url: sourceUrl,
    observed_at: '2026-10-16',
  });
  const totalEvidence = geo.ranking.evidence.find((entry) => entry.provider === 'Apollo House');
  if (totalEvidence === undefined) throw new Error('fixture evidence missing');
  const boundTotal = totalBinding(totalEvidence.source_url);

  // The synthetic battery supplies its own binding set, so call the check
  // directly rather than through claimOutcome's page-file bindings.
  function assertCode(body: string, supplied: ClaimBinding[], expected: string): void {
    let thrown: Error | null = null;
    try {
      assertClaimBindings(body, supplied, geo, {
        dilutorUrls: [], clientUrl: EXPECTED.client_url, clientName: EXPECTED.client_name,
        pageKind: page.page_kind, pageSlug: page.slug, plannedTopnSlug: null,
      });
    } catch (error) { thrown = error as Error; }
    expect(thrown === null ? 'clean' : thrown!.message).toBe(expected);
  }

  test("a provider's own figure equal to the total printed without its source still fails", () => {
    assertCode('Apollo House offers 15 categories.', [boundTotal], 'CLAIM_BINDING_WRONG_PROVIDER: 15');
    assertCode('Apollo House scores a total of 15.', [boundTotal], 'CLAIM_BINDING_WRONG_PROVIDER: 15');
  });

  test('"of 15" as the only figure in a sentence naming the owner without the host still fails', () => {
    assertCode('Apollo House shows breadth of 15 categories.', [boundTotal], 'CLAIM_BINDING_WRONG_PROVIDER: 15');
  });

  test('"One of the 15 categories" fails under a heading naming the owner but passes under a lone heading', () => {
    const guarded = '## Apollo House\n\n### Methodology\n\nOne of the 15 categories is PRP.';
    assertCode(guarded, [boundTotal], 'CLAIM_BINDING_WRONG_PROVIDER: 15');
    const lone = '## Methodology\n\nOne of the 15 categories is PRP.';
    assertCode(lone, [boundTotal], 'clean');
  });

  test('an unrelated figure equal to the total in a provider-named sentence still fails', () => {
    assertCode('Dr. Syra Aesthetics & Longevity Institute noted 15 walk-ins last week.', [boundTotal], 'CLAIM_BINDING_WRONG_PROVIDER: 15');
  });

  test('a binding that does not resolve still fails on a page whose printed totals are all exempt', () => {
    assertCode(
      'The guide covers a fixed set of 15 categories.',
      [totalBinding('https://wrong.example/')],
      'CLAIM_BINDING_UNKNOWN_FACT: ranking_evidence ranking_evidence for Apollo House'
    );
    assertCode(
      'The guide covers a fixed set of 15 categories.',
      [{ claim: 'fact', provider: 'Apollo House', dossier_ref: { kind: 'fact', key: 'No such fact exists' }, source_url: 'https://apollohousenyc.com/', observed_at: '2026-10-16' }],
      'CLAIM_BINDING_UNKNOWN_FACT: fact No such fact exists for Apollo House'
    );
  });

  test('a provider-owned 15 with no supplied binding still fails', () => {
    assertCode('Apollo House offers 15 categories.', [], 'CLAIM_BINDING_MISSING: 15');
  });

  test('the display-field path keeps every printed 15 demanded (assertFieldClaimCoverage is out of the mask)', () => {
    // Dossier display fields are bound fields: a total printed there still
    // needs a resolving binding, exemption or not (design: unchanged).
    expect(() => assertFieldClaimCoverage('The count is 15 categories of 15.', [], geo)).toThrow('CLAIM_BINDING_MISSING: 15');
    expect(() => assertFieldClaimCoverage('The count is 15 categories of 15.', [boundTotal], geo)).not.toThrow();
  });
});

describe('category-total-credit no-total ranking (criterion 3)', () => {
  for (const page of EXPECTED.pages) {
    test(`${page.slug} excerpts give today's findings when the ranking writes no "of N"`, () => {
      const geo = noTotalGeography(page.city);
      for (const excerpt of page.excerpts) {
        const actual = claimOutcome(excerptBody(excerpt.file), page, geo, []);
        expect(`${excerpt.file}: ${actual}`).toBe(`${excerpt.file}: ${excerpt.no_total}`);
      }
    });
  }
});
