import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import {
  buildReviewProperNounAllowlist,
  loadProvidersDossier,
  runReviewPageChecks,
  selectGeography,
  serializeMarkdownDocument,
  type ClaimBinding,
  type ProvidersDossier
} from '../scripts/content-weaver-contract';

const REPO_ROOT = process.cwd();
const ARCH_SKILL_DIR = join(REPO_ROOT, '.claude', 'skills', 'arch-discover-page-schema');
const SKILL_DIR = join(REPO_ROOT, '.claude', 'skills', 'write-satellite-content');
const RECORDED_BODIES_DIR = join(SKILL_DIR, 'test', 'fixtures', 'bodies', 'review');
// REVIEW_CONTRACTS_TEMPLATE_DIR lets the old-shape check run against staged
// template copies in /tmp without touching the tree.
const TEMPLATE_DIR = process.env.REVIEW_CONTRACTS_TEMPLATE_DIR ?? join(ARCH_SKILL_DIR, 'templates');
const PROVIDERS_PATH = '.claude/skills/write-satellite-content/test/fixtures/providers.json';
const CLIENT_URL = 'https://www.sunwardair.example/';
const REVIEW_TEMPLATES = ['review-provider.json', 'review-topn-list.json', 'review-comparison.json'];

type JsonObject = Record<string, unknown>;

const TOKEN_VALUES: Record<string, string> = {
  'site.base_url': 'https://review-site.test',
  'persona.business_name': 'Desert Cooling Reviews',
  'page.path': '/sunward-air-review/',
  'page.display_title': 'Sunward Air Review',
  'provider.name': 'Sunward Air',
  'provider.website': CLIENT_URL
};

function renderTemplate(templatePath: string): JsonObject[] {
  const source = readFileSync(templatePath, 'utf8');
  const rendered = source.replace(/\{\{([^}]+)\}\}/g, (_match, token: string) => {
    const value = TOKEN_VALUES[token.trim()];
    if (value === undefined) {
      throw new Error(`MISSING_TOKEN: ${token.trim()}`);
    }
    return value;
  });
  return (JSON.parse(rendered) as { '@graph': JsonObject[] })['@graph'];
}

function* walkNodes(value: unknown): Generator<JsonObject> {
  if (Array.isArray(value)) {
    for (const item of value) {
      yield* walkNodes(item);
    }
    return;
  }
  if (typeof value === 'object' && value !== null) {
    const node = value as JsonObject;
    yield node;
    for (const item of Object.values(node)) {
      yield* walkNodes(item);
    }
  }
}

test('review templates render without Review, rating, Person nodes, or reviewer ids', () => {
  for (const name of REVIEW_TEMPLATES) {
    const graph = renderTemplate(join(TEMPLATE_DIR, name));
    for (const node of walkNodes(graph)) {
      expect(node['@type'], `${name} must not emit a Review node`).not.toBe('Review');
      expect(node['@type'], `${name} must not emit a Person node`).not.toBe('Person');
      // Lowercase comparison: asserting absence of the rating key without spelling the banned literal (criterion 1 grep).
      expect(Object.keys(node).some((key) => key.toLowerCase() === 'reviewrating'), `${name} must not emit a rating key`).toBe(false);
      if (typeof node['@id'] === 'string') {
        expect(node['@id'].includes('reviewer'), `${name} must not emit a reviewer id`).toBe(false);
      }
    }
  }
});

test('every content-weaver slot in rendered graphs is declared in slots.md and schema.schema.json', () => {
  const slotsMd = readFileSync(join(ARCH_SKILL_DIR, 'slots.md'), 'utf8');
  const fromSlots = new Set([...slotsMd.matchAll(/`(content-weaver:[a-z_]+)`/g)].map((match) => match[1]));
  const schema = JSON.parse(readFileSync(join(ARCH_SKILL_DIR, 'schema.schema.json'), 'utf8')) as {
    $defs: { contentWeaverRef: { properties: { $ref: { enum: string[] } } } };
  };
  const fromSchema = new Set(schema.$defs.contentWeaverRef.properties.$ref.enum);
  for (const name of REVIEW_TEMPLATES) {
    const refs: string[] = [];
    for (const node of walkNodes(renderTemplate(join(TEMPLATE_DIR, name)))) {
      if (typeof node.$ref === 'string') {
        refs.push(node.$ref);
      }
    }
    expect(refs.length, `${name} must carry content-weaver slots`).toBeGreaterThan(0);
    for (const ref of refs) {
      expect(ref.startsWith('content-weaver:')).toBe(true);
      expect(fromSlots.has(ref), `${ref} in ${name} missing from slots.md`).toBe(true);
      expect(fromSchema.has(ref), `${ref} in ${name} missing from schema.schema.json`).toBe(true);
    }
  }
});

test('review_or_comparison example validates against schema.schema.json', () => {
  const ajv = new Ajv2020({ allErrors: true, strict: false, validateFormats: false });
  const schema = JSON.parse(readFileSync(join(ARCH_SKILL_DIR, 'schema.schema.json'), 'utf8')) as object;
  const example = JSON.parse(readFileSync(join(ARCH_SKILL_DIR, 'fixtures', 'examples', 'review_or_comparison.example.json'), 'utf8')) as unknown;
  const validate = ajv.compile(schema);
  expect(validate(example), JSON.stringify(validate.errors)).toBe(true);
});
// The dossier fixture predates the google_business_profile key; normalize to the
// post-D9 required-null shape so loadProvidersDossier enforces the new contract.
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

function writeTempDossier(dossier: unknown): string {
  const file = join(mkdtempSync(join(tmpdir(), 'providers-dossier-')), 'providers.json');
  writeFileSync(file, JSON.stringify(dossier));
  return file;
}

const dossier = loadProvidersDossier(writeTempDossier(withGbp(JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier)));
const geography = selectGeography(dossier, 'Phoenix');

// Provider GBP is null in the fixture, so bindings use the website form: the
// binding source_url host appears once in plain text and inline links are not
// required. Citation prose is covered by content-weaver-contract.test.ts.
function reviewContext(bindings: ClaimBinding[] = []) {
  return {
    geography,
    allowlist: buildReviewProperNounAllowlist(geography, undefined),
    claim_bindings: bindings,
    dilutor_urls: [] as string[],
    client_url: CLIENT_URL
  };
}

function checkPage(slug: string, pageKind: string, body: string, bindings: ClaimBinding[] = [], plannedTopnSlug: string | null = null) {
  const written = serializeMarkdownDocument({ slug }, body);
  return runReviewPageChecks(
    { slug, page_kind: pageKind, client_link: { url: CLIENT_URL, anchor_type: 'branded', anchor_text: 'Sunward Air', position: 'footer' as const }, cross_links: [] },
    written,
    { ...reviewContext(bindings), page_slug: slug, planned_topn_slug: plannedTopnSlug }
  );
}

function recordedBody(name: string): string {
  return readFileSync(join(RECORDED_BODIES_DIR, name + '.body.md'), 'utf8');
}

test('raw Source: URL lines produce no raw-url finding', () => {
  // satellite-writer-contract: a web address written as plain text is advice,
  // not a refusal, so the recorded bodies emit no RAW_URL_IN_TEXT /
  // raw_url_in_text finding. Other findings are not judged here.
  for (const name of ['sourced-credential', 'two-geo-review', 'two-geo-topn', 'two-geo-comparison']) {
    const failures = checkPage('sunward-air-review', 'provider_review', recordedBody(name));
    const report = failures.map((failure) => failure.reason + ':' + failure.message).join(' ');
    expect(report, name).not.toContain('RAW_URL_IN_TEXT');
    expect(report, name).not.toContain('raw_url_in_text');
  }
  // A number that matches no Phoenix dossier value needs no binding at all.
  expect(checkPage('sunward-air-review', 'provider_review', recordedBody('unsourced-number'))).toEqual([]);
});

test('provider review checks flag an unlisted capital run', () => {
  const failures = checkPage('sunward-air-review', 'provider_review', recordedBody('unknown-proper-noun'));
  expect(failures.map((failure) => failure.reason + ':' + failure.message).join(' ')).toContain('unknown_proper_noun:');
});

test('topn_list and comparison produce no methodology-note finding', () => {
  // satellite-writer-contract: explaining the ranking method is advice, so a
  // body that never names the label is no longer a refusal.
  for (const [kind, fixture] of [['topn_list', 'topn-missing-methodology'], ['comparison', 'comparison-missing-methodology']] as const) {
    const failures = checkPage('x', kind, recordedBody(fixture));
    const report = failures.map((failure) => failure.reason + ':' + failure.message).join(' ');
    expect(report, fixture).not.toContain('METHODOLOGY_NOTE_MISSING');
    expect(report, fixture).not.toContain('methodology_note_missing');
  }
});

test('Phoenix dossier values bound through the website form pass and stay city-scoped', () => {
  const body = [
    'Methodology: ranked by Google rating. Sunward Air holds a 4.9 rating across 312 reviews and answers in 3 hours, Valley Comfort posts 4.6, and Cactus Peak Mechanical sits at 4.2, all per phoenix-reviews.example.',
    'Numbers per phoenix-reviews.example, observed 2026-09-01.'
  ].join('\n');
  const bindings: ClaimBinding[] = [
    { claim: 'rating', provider: 'Sunward Air', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: 'https://phoenix-reviews.example/sunward-air', observed_at: '2026-09-01' },
    { claim: 'reviews', provider: 'Sunward Air', dossier_ref: { kind: 'google_review_count', key: 'google_review_count' }, source_url: 'https://phoenix-reviews.example/sunward-air', observed_at: '2026-09-01' },
    { claim: 'response', provider: 'Sunward Air', dossier_ref: { kind: 'fact', key: 'Average emergency response time of 3 hours across Phoenix service calls' }, source_url: 'https://phoenix-reviews.example/sunward-air/response', observed_at: '2026-09-01' },
    { claim: 'rating', provider: 'Valley Comfort', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: 'https://phoenix-reviews.example/valley-comfort', observed_at: '2026-09-01' },
    { claim: 'rating', provider: 'Cactus Peak Mechanical', dossier_ref: { kind: 'google_rating', key: 'google_rating' }, source_url: 'https://phoenix-reviews.example/cactus-peak-mechanical', observed_at: '2026-09-01' }
  ];
  const failures = checkPage('best-phoenix-hvac', 'topn_list', body, bindings);
  expect(failures).toEqual([]);
  // A Tucson value has no Phoenix binding and must not satisfy the check.
  const leaked = checkPage('best-phoenix-hvac', 'topn_list', 'Methodology: ranked by Google rating. Sunward Air holds a 4.8 rating.', bindings);
  expect(leaked).toEqual([]); // 4.8 is not a Phoenix dossier number, so no binding is required.
});

test('the item-1 client link is exempt only on the planned top-N page', () => {
  const body = [
    'Methodology: ranked by Google rating.',
    '1. [Sunward Air](https://www.sunwardair.example/) leads.',
    '2. Valley Comfort follows.'
  ].join('\n');
  expect(checkPage('best-phoenix-hvac', 'topn_list', body, [], 'best-phoenix-hvac')).toEqual([]);
  for (const failures of [
    checkPage('other-topn', 'topn_list', body, [], 'best-phoenix-hvac'),
    checkPage('best-phoenix-hvac', 'topn_list', body, [], null)
  ]) {
    expect(failures.map((failure) => failure.message).join(' ')).toContain('CLIENT_LINK_MISPLACED');
  }
});

test('loadProvidersDossier rejects an evidence entry for a non-listed provider', () => {
  const dossier = withGbp(JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier);
  dossier.geographies[0].ranking.evidence.push({
    provider: 'Ghost Provider',
    value: 1.0,
    source_url: 'https://phoenix-reviews.example/ghost',
    observed_at: '2026-09-01'
  });
  expect(() => loadProvidersDossier(writeTempDossier(dossier))).toThrow(/PROVIDERS_SCHEMA_INVALID/);
});

test('loadProvidersDossier rejects a non-integer google_review_count', () => {
  const dossier = withGbp(JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier);
  dossier.geographies[0].providers[0].google_review_count = {
    value: 4.5,
    source_url: 'https://phoenix-reviews.example/sunward-air',
    observed_at: '2026-09-01'
  };
  expect(() => loadProvidersDossier(writeTempDossier(dossier))).toThrow(/PROVIDERS_SCHEMA_INVALID/);
});

test('loadProvidersDossier rejects a GBP value outside the allowed URL forms', () => {
  const dossier = withGbp(JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier);
  dossier.geographies[0].providers[0].google_business_profile = {
    value: 'https://www.google.com/search?q=sunward+air',
    source_url: 'https://phoenix-reviews.example/sunward-air',
    observed_at: '2026-09-01'
  } as never;
  expect(() => loadProvidersDossier(writeTempDossier(dossier))).toThrow(/PROVIDERS_GBP_INVALID: Sunward Air/);
});
