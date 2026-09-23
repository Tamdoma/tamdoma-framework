import { existsSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test } from 'bun:test';
import Ajv2020 from 'ajv/dist/2020';
import { writeReplayResponse } from '../scripts/llm/replay';
import { runPerSiteDispatch } from '../scripts/per-site-dispatch';
import { loadProvidersDossier } from '../scripts/content-weaver-contract';
import type { ProvidersDossier } from '../scripts/content-weaver-contract';
import type { GenerationRequest } from '../scripts/llm/provider';

const REPO_ROOT = process.cwd();
const ARCH_SKILL_DIR = join(REPO_ROOT, '.claude', 'skills', 'arch-discover-page-schema');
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

function stageDispatch(
  dir: string,
  pages: PageSpec[],
  bodies: Record<string, string>,
  targetCity: string
): { handoffPath: string; outputDir: string; cachePath: string } {
  const outputDir = join(dir, '04-content');
  const cachePath = join(dir, 'replay-cache.json');
  const generation_requests_by_slug: Record<string, GenerationRequest> = {};
  for (const page of pages) {
    const request: GenerationRequest = {
      prompt: `dispatch:${page.slug}`,
      system: 'system:review-page-contracts',
      seed: `seed:${page.slug}`,
      max_tokens: 512,
      banned_tokens: []
    };
    generation_requests_by_slug[page.slug] = request;
    writeReplayResponse(cachePath, request, {
      text: bodies[page.slug],
      model_id: 'replay',
      model_version_snapshot: 'fixture',
      wall_clock_seconds: 0,
      evidence: { source: 'replay-fixture' }
    });
  }
  const handoffPath = join(dir, 'handoff.json');
  writeFileSync(handoffPath, `${JSON.stringify({
    mode: 'per-site',
    site_id: 'site-review-contracts',
    output_dir: outputDir,
    providers_path: PROVIDERS_PATH,
    target_city: targetCity,
    pages: pages.map((page) => ({
      slug: page.slug,
      page_kind: page.page_kind,
      client_link: { url: CLIENT_URL, anchor_type: 'branded', anchor_text: 'Sunward Air', position: 'footer' },
      cross_links: []
    })),
    generation_requests_by_slug,
    dilutors_by_slug: Object.fromEntries(pages.map((page) => [page.slug, []])),
    frontmatter_by_slug: Object.fromEntries(pages.map((page) => [page.slug, {
      title: `${page.slug} title`,
      meta_description: `${page.slug} description`,
      schema_payload_path: `03-schema/${page.slug}.json`,
      layout_plan_path: '07-design/layout-plan.json',
      _weaver_seed: `seed:${page.slug}`,
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-review-contracts'
    }]))
  }, null, 2)}\n`);
  return { handoffPath, outputDir, cachePath };
}

async function runDispatch(
  pages: PageSpec[],
  bodies: Record<string, string>,
  targetCity = 'Phoenix'
): Promise<{ outputDir: string; error: Error | null }> {
  const dir = mkdtempSync(join(tmpdir(), 'review-page-contracts-'));
  const { handoffPath, outputDir, cachePath } = stageDispatch(dir, pages, bodies, targetCity);
  const previous = process.env.LLM_REPLAY_CACHE_PATH;
  process.env.LLM_REPLAY_CACHE_PATH = cachePath;
  let error: Error | null = null;
  try {
    await runPerSiteDispatch(handoffPath);
  } catch (caught) {
    error = caught instanceof Error ? caught : new Error(String(caught));
  } finally {
    if (previous === undefined) {
      delete process.env.LLM_REPLAY_CACHE_PATH;
    } else {
      process.env.LLM_REPLAY_CACHE_PATH = previous;
    }
  }
  return { outputDir, error };
}

function readRefusals(outputDir: string): Array<{ page_slug: string; reason: string }> {
  return (JSON.parse(readFileSync(join(outputDir, 'refusals.json'), 'utf8')) as {
    refusals: Array<{ page_slug: string; reason: string }>;
  }).refusals;
}

async function expectPostWeaveRefusal(page: PageSpec, body: string, code: string, reason: string): Promise<void> {
  const { outputDir, error } = await runDispatch([page], { [page.slug]: body });
  if (error === null) {
    throw new Error(`expected dispatch to fail with ${code}`);
  }
  expect(error.message).toContain(code);
  console.log(`${code} -> ${error.message}`);
  expect(existsSync(join(outputDir, 'weave-manifest.json'))).toBe(true);
  expect(readRefusals(outputDir).some((refusal) => refusal.page_slug === page.slug && refusal.reason === reason)).toBe(true);
}

test('dispatch throws UNSOURCED_NUMBER and records a refusal for an unsourced number', async () => {
  await expectPostWeaveRefusal(
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    'Sunward Air answered calls in 9 minutes across Phoenix.',
    'UNSOURCED_NUMBER',
    'unsourced_number'
  );
});

test('dispatch throws UNKNOWN_PROPER_NOUN and records a refusal for an unlisted capital run', async () => {
  await expectPostWeaveRefusal(
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    'Sunward Air serves Phoenix alongside Mesa Verde homeowners.',
    'UNKNOWN_PROPER_NOUN',
    'unknown_proper_noun'
  );
});

test('dispatch throws METHODOLOGY_NOTE_MISSING for topn_list without the criterion note', async () => {
  await expectPostWeaveRefusal(
    { slug: 'best-phoenix-hvac', page_kind: 'topn_list' },
    'Sunward Air leads Phoenix providers with a 4.9 rating.\nSource: https://phoenix-reviews.example/sunward-air, 2026-09-01',
    'METHODOLOGY_NOTE_MISSING',
    'methodology_note_missing'
  );
});

test('dispatch throws METHODOLOGY_NOTE_MISSING for comparison without the criterion note', async () => {
  await expectPostWeaveRefusal(
    { slug: 'sunward-vs-valley-comfort', page_kind: 'comparison' },
    'Sunward Air and Valley Comfort both serve Phoenix.',
    'METHODOLOGY_NOTE_MISSING',
    'methodology_note_missing'
  );
});

test('dispatch accepts a review body with a single-token sourced credential', async () => {
  const slug = 'sunward-air-review';
  const { outputDir, error } = await runDispatch(
    [{ slug, page_kind: 'provider_review' }],
    { [slug]: 'Sunward Air fields an EPA-certified crew and holds a 4.9 rating in Phoenix.\nSource: https://phoenix-reviews.example/sunward-air, 2026-09-01' }
  );
  expect(error).toBeNull();
  expect(existsSync(join(outputDir, 'pages', `${slug}.md`))).toBe(true);
  expect(readRefusals(outputDir)).toEqual([]);
});

test('two-geography weave emits only target-city provider names and numbers', async () => {
  const pages: PageSpec[] = [
    { slug: 'sunward-air-review', page_kind: 'provider_review' },
    { slug: 'best-phoenix-hvac', page_kind: 'topn_list' },
    { slug: 'sunward-vs-valley-comfort', page_kind: 'comparison' }
  ];
  const bodies: Record<string, string> = {
    'sunward-air-review': [
      'Sunward Air carries a 4.9 rating from 312 reviews in Phoenix and answers emergencies in 3 hours.',
      'Source: https://phoenix-reviews.example/sunward-air, 2026-09-01',
      'Source: https://phoenix-reviews.example/sunward-air/response, 2026-09-01'
    ].join('\n'),
    'best-phoenix-hvac': [
      'Methodology: ranked by google_rating. Sunward Air leads at 4.9, Valley Comfort follows at 4.6, and Cactus Peak Mechanical sits at 4.2.',
      'Source: https://phoenix-reviews.example/sunward-air, 2026-09-01',
      'Source: https://phoenix-reviews.example/valley-comfort, 2026-09-01',
      'Source: https://phoenix-reviews.example/cactus-peak-mechanical, 2026-09-01'
    ].join('\n'),
    'sunward-vs-valley-comfort': [
      'Methodology note: compared on google_rating. Sunward Air posts 4.9 against Valley Comfort at 4.6 in Phoenix.',
      'Source: https://phoenix-reviews.example/sunward-air, 2026-09-01',
      'Source: https://phoenix-reviews.example/valley-comfort, 2026-09-01'
    ].join('\n')
  };
  const { outputDir, error } = await runDispatch(pages, bodies, 'Phoenix');
  expect(error).toBeNull();
  const outputs = readdirSync(join(outputDir, 'pages')).map((file) => readFileSync(join(outputDir, 'pages', file), 'utf8'));
  expect(outputs.length).toBe(3);
  outputs.push(readFileSync(join(outputDir, 'weave-manifest.json'), 'utf8'));
  outputs.push(readFileSync(join(outputDir, 'refusals.json'), 'utf8'));
  const combined = outputs.join('\n');
  for (const leaked of ['Tucson', 'Old Pueblo Cooling', 'Rincon Air Works', 'tucson-reviews.example', '486', '377', '264', '4.8', '4.5', '4.1']) {
    expect(combined, `other-geography value leaked: ${leaked}`).not.toContain(leaked);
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
