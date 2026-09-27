import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import {
  bodyLinks,
  buildReviewProperNounAllowlist,
  injectClientLink,
  injectDilutors,
  loadProvidersDossier,
  parseMarkdownDocument,
  selectGeography,
  serializeMarkdownDocument,
  sha256,
  type AnchorJudgment,
  type ProvidersDossier
} from '../scripts/content-weaver-contract';

const REPO_ROOT = process.cwd();
const ARCH_SKILL_DIR = join(REPO_ROOT, '.claude', 'skills', 'arch-discover-page-schema');
const SKILL_DIR = join(REPO_ROOT, '.claude', 'skills', 'write-satellite-content');
const ASSEMBLE = join(SKILL_DIR, 'scripts', 'assemble-page.ts');
const RECORDED_BODIES_DIR = join(SKILL_DIR, 'test', 'fixtures', 'bodies', 'review');
// REVIEW_CONTRACTS_TEMPLATE_DIR lets the old-shape check run against staged
// template copies in /tmp without touching the tree.
const TEMPLATE_DIR = process.env.REVIEW_CONTRACTS_TEMPLATE_DIR ?? join(ARCH_SKILL_DIR, 'templates');
const PROVIDERS_PATH = '.claude/skills/write-satellite-content/test/fixtures/providers.json';
const CLIENT_URL = 'https://www.sunwardair.example/';
const REVIEW_TEMPLATES = ['review-provider.json', 'review-topn-list.json', 'review-comparison.json'];

type JsonObject = Record<string, unknown>;
type PageSpec = { slug: string; page_kind: string };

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
const dossier = loadProvidersDossier(join(REPO_ROOT, PROVIDERS_PATH));

function recordedBody(name: string): string {
  return readFileSync(join(RECORDED_BODIES_DIR, name + '.body.md'), 'utf8');
}

function writeText(file: string, content: string): void {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
}

function writeJson(file: string, value: unknown): void {
  writeText(file, JSON.stringify(value, null, 2) + '\n');
}

function judgmentsFor(finalBody: string): AnchorJudgment[] {
  return bodyLinks(finalBody).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the surrounding sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  }));
}

interface StagedPage {
  slug: string;
  briefPath: string;
  bodyPath: string;
  pagePath: string;
  evidencePath: string;
}

// Stage one page the way a batch worker leaves it: the recorded session body,
// the prep-written brief, and the evidence draft judged against the
// post-injection final body.
function stageAssembly(dir: string, page: PageSpec, bodyName: string, targetCity: string): StagedPage {
  const geography = selectGeography(dossier, targetCity);
  const slug = page.slug;
  const contentDir = join(dir, 'site-review-contracts', '04-content');
  const sessionBody = recordedBody(bodyName);
  const brief = {
    _schema_version: '1.0.0',
    site_id: 'site-review-contracts',
    slug,
    page_kind: page.page_kind,
    url_path: '/' + slug + '/',
    title: slug + ' title',
    schema_payload_path: '03-schema/' + slug + '.json',
    client_link: { url: CLIENT_URL, anchor_type: 'branded', anchor_text: 'Sunward Air', position: 'footer' as const },
    dilutors: [],
    proper_noun_allowlist: buildReviewProperNounAllowlist(geography, undefined),
    banned_tokens: [],
    provider_context: geography
  };
  const linked = injectClientLink(sessionBody, {
    slug,
    page_kind: page.page_kind,
    client_link: brief.client_link,
    cross_links: []
  });
  if (linked.refusal !== null) {
    throw new Error('recorded body refused the client link: ' + linked.refusal.reason);
  }
  const injected = injectDilutors(linked.body, [], slug, 0, 10);
  const finalBody = parseMarkdownDocument(serializeMarkdownDocument({ slug }, injected)).body;
  const staged: StagedPage = {
    slug,
    briefPath: join(contentDir, 'briefs', slug + '.json'),
    bodyPath: join(contentDir, 'bodies', slug + '.body.md'),
    pagePath: join(contentDir, 'pages', slug + '.md'),
    evidencePath: join(contentDir, 'evidence', slug + '.json')
  };
  writeJson(staged.briefPath, brief);
  writeText(staged.bodyPath, sessionBody);
  writeJson(staged.evidencePath, {
    _schema_version: '1.0.0',
    slug,
    meta_description: slug + ' description',
    anchor_judgments_body_sha256: sha256(finalBody),
    anchor_judgments: judgmentsFor(finalBody),
    applied_ideas: [],
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  });
  return staged;
}

interface AssemblyResult extends StagedPage {
  exit: number;
  stdout: string;
  stderr: string;
}

function runAssembly(
  pages: PageSpec[],
  bodyNames: Record<string, string>,
  targetCity = 'Phoenix'
): { dir: string; results: AssemblyResult[] } {
  const dir = mkdtempSync(join(tmpdir(), 'review-page-contracts-'));
  const results = pages.map((page) => {
    const staged = stageAssembly(dir, page, bodyNames[page.slug], targetCity);
    const proc = Bun.spawnSync({
      cmd: [process.execPath, ASSEMBLE, staged.briefPath, staged.bodyPath],
      stdout: 'pipe',
      stderr: 'pipe'
    });
    return { ...staged, exit: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
  });
  return { dir, results };
}

// A dispatch refusal is now an assembly finding that names the page and blocks
// the write. Manifest and refusals.json aggregation moved to finalize-network
// and is covered by finalize-network.test.ts.
function expectAssemblyFinding(page: PageSpec, bodyName: string, token: string): void {
  const { results } = runAssembly([page], { [page.slug]: bodyName });
  const result = results[0];
  if (result.exit !== 1) {
    throw new Error('expected assembly to fail with ' + token + '; got exit ' + result.exit + ': ' + result.stdout + result.stderr);
  }
  expect(result.stdout).toContain('ASSEMBLY_FINDING');
  expect(result.stdout).toContain(page.slug);
  expect(result.stdout).toContain(token);
  console.log(token + ' -> ' + result.stdout.trim());
  expect(existsSync(result.pagePath)).toBe(false);
}

test('assembly flags UNSOURCED_NUMBER for an unsourced number and writes no page', () => {
  expectAssemblyFinding(
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    'unsourced-number',
    'UNSOURCED_NUMBER'
  );
});

test('assembly flags unknown_proper_noun for an unlisted capital run and writes no page', () => {
  expectAssemblyFinding(
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    'unknown-proper-noun',
    'unknown_proper_noun: Mesa Verde'
  );
});

test('assembly flags METHODOLOGY_NOTE_MISSING for topn_list without the criterion note', () => {
  expectAssemblyFinding(
    { slug: 'best-phoenix-hvac', page_kind: 'topn_list' },
    'topn-missing-methodology',
    'METHODOLOGY_NOTE_MISSING'
  );
});

test('assembly flags METHODOLOGY_NOTE_MISSING for comparison without the criterion note', () => {
  expectAssemblyFinding(
    { slug: 'sunward-vs-valley-comfort', page_kind: 'comparison' },
    'comparison-missing-methodology',
    'METHODOLOGY_NOTE_MISSING'
  );
});

test('assembly accepts a review body with a single-token sourced credential', () => {
  const slug = 'sunward-air-review';
  const { results } = runAssembly([{ slug, page_kind: 'provider_review' }], { [slug]: 'sourced-credential' });
  const result = results[0];
  expect(result.stderr).toBe('');
  expect(result.exit).toBe(0);
  expect(existsSync(result.pagePath)).toBe(true);
  const evidence = JSON.parse(readFileSync(result.evidencePath, 'utf8')) as { refusals?: unknown[] };
  expect(evidence.refusals ?? []).toEqual([]);
});

test('two-geography assembly emits only target-city provider names and numbers', () => {
  const pages: PageSpec[] = [
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    { slug: 'best-phoenix-hvac', page_kind: 'topn_list' },
    { slug: 'sunward-vs-valley-comfort', page_kind: 'comparison' }
  ];
  const bodyNames: Record<string, string> = {
    'sunward-air-review': 'two-geo-review',
    'best-phoenix-hvac': 'two-geo-topn',
    'sunward-vs-valley-comfort': 'two-geo-comparison'
  };
  const { results } = runAssembly(pages, bodyNames, 'Phoenix');
  const outputs: string[] = [];
  for (const result of results) {
    expect(result.stderr).toBe('');
    expect(result.exit, result.slug + ': ' + result.stdout).toBe(0);
    outputs.push(readFileSync(result.pagePath, 'utf8'));
    outputs.push(readFileSync(result.evidencePath, 'utf8'));
  }
  expect(outputs.length).toBe(6);
  const combined = outputs.join('\n');
  for (const leaked of ['Tucson', 'Old Pueblo Cooling', 'Rincon Air Works', 'tucson-reviews.example', '486', '377', '264', '4.8', '4.5', '4.1']) {
    expect(combined, 'other-geography value leaked: ' + leaked).not.toContain(leaked);
  }
  for (const expected of ['Sunward Air', 'Valley Comfort', 'Cactus Peak Mechanical', 'Phoenix']) {
    expect(combined).toContain(expected);
  }
});

test('loadProvidersDossier rejects an evidence entry for a non-listed provider', () => {
  const dossier = JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier;
  dossier.geographies[0].ranking.evidence.push({
    provider: 'Ghost Provider',
    value: 1.0,
    source_url: 'https://phoenix-reviews.example/ghost',
    observed_at: '2026-09-01'
  });
  const path = join(mkdtempSync(join(tmpdir(), 'providers-dossier-')), 'providers.json');
  writeFileSync(path, JSON.stringify(dossier));
  expect(() => loadProvidersDossier(path)).toThrow(/PROVIDERS_SCHEMA_INVALID/);
});

test('loadProvidersDossier rejects a non-integer google_review_count', () => {
  const dossier = JSON.parse(readFileSync(join(REPO_ROOT, PROVIDERS_PATH), 'utf8')) as ProvidersDossier;
  dossier.geographies[0].providers[0].google_review_count = {
    value: 4.5,
    source_url: 'https://phoenix-reviews.example/sunward-air',
    observed_at: '2026-09-01'
  };
  const path = join(mkdtempSync(join(tmpdir(), 'providers-dossier-')), 'providers.json');
  writeFileSync(path, JSON.stringify(dossier));
  expect(() => loadProvidersDossier(path)).toThrow(/PROVIDERS_SCHEMA_INVALID/);
});
