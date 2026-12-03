import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import {
  pageBodySha256,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
} from '../scripts/content-weaver-contract';
import { isValidChoiceFile, type ChoiceFile } from '../scripts/update-units';
import { unknownProperNoun } from '../scripts/content-weaver-contract';
import { networkPoolPaths, skillPoolPaths } from '../../../workspaces/seo/satellite-network/lib/pool-paths';
import { generatePersona, type Persona } from '../../arch-define-entity/scripts/generate-persona';
import { evaluateAttempt } from '../../_shared/scripts/unit-outcomes';
import { resetRepoRootCache, setRepoRootOverride } from '../../_shared/libraries/repo-paths';
import { main as prepareBriefsMain, planRun } from '../scripts/prepare-briefs';
import { main as openerMain } from '../scripts/predeploy-dilutor-swap';
import { republishSite } from '../../admin-satellite-republish/scripts/republish';
import { publishSnapshot } from '../../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import type { NetworkLedger } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import {
  configHash,
  pagesHash,
} from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { main as batchLaneMain } from '../../_shared/scripts/batch-lane';
import { run as injectRun } from '../../_shared/scripts/inject-context';
import { runMain } from './run-in-process';
import { writeDirectionForSite } from './direction-fixture';
import { writeBaselineNetwork } from './page-brief-baseline-fixture';
import { main as forecastMain } from '../scripts/forecast-content';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'prep-test-2026-01';
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateBriefSchema = ajv.compile(
  JSON.parse(
    fs.readFileSync(
      path.join(WORKTREE, '.claude/skills/write-satellite-content/data/page-brief.schema.json'),
      'utf8'
    )
  ) as object
);

const tmpRoots: string[] = [];

afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

function hash(seed: string): string {
  return seed.replace(/[^0-9a-f]/g, 'a').padEnd(64, '0').slice(0, 64);
}

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
}

// A tmp repo: runMain binds the root in-process via setRepoRootOverride plus
// TAMDOMA_TEST_SPEC_ROOT.
function makeRepo(): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'prep-briefs-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  writeJson(path.join(root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
    session_max_claims: 5,
    groups: [
      { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
      { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
    ]
  });
  // batch-lane resolves the worker's pool group from its SKILL.md pin.
  writeFile(path.join(root, '.claude/skills/write-satellite-batch/SKILL.md'),
    '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\ncontext: fork\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
  return { root, control, artifact };
}

function writeConfig(repo: RepoFixture, siteIds: string[], suppliedFacts?: Record<string, Record<string, string>>): void {
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    sites: siteIds.map((id) => ({
      ...siteTemplate,
      site_id: id,
      target_city: 'Tucson',
      region: 'AZ',
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' },
      ...(suppliedFacts?.[id] === undefined ? {} : { supplied_facts: suppliedFacts[id] })
    })),
    per_site_overrides: []
  });
}

interface CycleSeedSite {
  site_id: string;
  state: 'open' | 'deployed' | 'discarded';
  suggestions_sha256: string;
  baseline_revision: string;
  baseline_dist_tree_hash: string;
  ideas: { idea: Record<string, unknown>; outcome: Record<string, unknown>; planned_slug: string | null }[];
}

function cycleSite(siteId: string, ideas: CycleSeedSite['ideas'], state = 'open'): CycleSeedSite {
  return {
    site_id: siteId,
    state,
    suggestions_sha256: hash('suggestions-' + siteId),
    baseline_revision: hash('rev-' + siteId),
    baseline_dist_tree_hash: hash('dist-' + siteId),
    ideas: ideas
  };
}

function pendingIdea(idea: Record<string, unknown>): CycleSeedSite['ideas'][number] {
  return { idea, outcome: { status: 'pending' }, planned_slug: null };
}

function writeLedger(repo: RepoFixture, siteIds: string[], cycles: unknown[] | null): void {
  writeJson(path.join(repo.control, 'ledger.json'), {
    _schema_version: '0.4.0',
    network_id: NETWORK_ID,
    config_hash: 'confighash',
    current_state: 'live',
    created_at: '2026-09-01T00:00:00Z',
    updated_at: '2026-09-01T00:00:00Z',
    sites: siteIds.map((id) => ({
      site_id: id,
      site_type: 'info_or_blog',
      current_state: 'live',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-09-01T00:00:00Z'
    })),
    phase_log: [],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: cycles
  });
}

interface PageSpec {
  slug: string;
  page_kind: string;
  display_title: string;
  url_path?: string;
  subject?: string;
  city?: string;
  parent_url_path?: string;
  topic_slug?: string;
  question_text?: string;
  providers?: string[];
  geo_scope?: string;
}

// The home page plus count info_or_blog content pages: a real sitemap has
// exactly one home page and only its site type's page kinds.
function pages(count: number): PageSpec[] {
  return [
    { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
    ...Array.from({ length: count }, (_, i) => ({
      slug: 'page-' + String(i + 1).padStart(2, '0'),
      page_kind: i % 3 === 1 ? 'topic_hub' : 'article',
      display_title: 'Page ' + (i + 1)
    }))
  ];
}

const SITE_TYPE_KINDS: Record<string, string[]> = {
  partner_business: ['home', 'service', 'service_city', 'about', 'contact', 'blog_post', 'thank_you'],
  review_or_comparison: ['home', 'topn_list', 'provider_review', 'comparison', 'about', 'contact', 'thank_you'],
  info_or_blog: ['home', 'article', 'topic_hub', 'about', 'contact', 'thank_you'],
  local_qa: ['home', 'question_detail', 'topic_cluster', 'geo_cluster', 'about', 'contact', 'thank_you']
};

// The site type whose page kinds cover every page, as the sitemap schema requires.
function siteTypeFor(sitePages: PageSpec[]): string {
  const match = Object.keys(SITE_TYPE_KINDS).find((type) => sitePages.every((p) => SITE_TYPE_KINDS[type].includes(p.page_kind)));
  if (match === undefined) throw new Error('no site type covers ' + sitePages.map((p) => p.page_kind).join(', '));
  return match;
}

// One affected site's plan inputs plus the pools its geography resolves to.
function writeSite(repo: RepoFixture, siteId: string, sitePages: PageSpec[]): void {
  const root = path.join(repo.artifact, siteId);
  const sitemapPages: PageSpec[] = sitePages.some((p) => p.page_kind === 'home')
    ? sitePages
    : [{ slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' }, ...sitePages];
  // A complete 1.1.0 persona (arch-define-entity/data/persona.schema.json).
  writeJson(path.join(root, '01-persona/persona.json'), {
    _schema_version: '1.1.0',
    persona_id: '53ce30a66442f058',
    business_name: 'Tucson Plumbing Notes',
    brand_archetype: 'luxury',
    temperament: 'warm',
    tone_of_voice: 'Tucson Plumbing Notes sounds approachable, steady, and reassuring.',
    writing_instructions: 'Write as Tucson Plumbing Notes: favor grounded explanations and concrete service details.',
    voice_seed: {
      sentence_length_band: { min: 7, max: 24, target_mean: 13, target_variance: 3 },
      formality: 3,
      signature_transitions: ['in practical terms, the evidence points to', 'on the ground, the choice often turns on', 'for day to day decisions, the next point is', 'when comparing options, the useful distinction is', 'with that context, the local signal is', 'from the reader side, the service angle is', 'after the basics, the working test is'],
      banned_transitions: ['in conclusion, it goes without saying', 'in a world where, readers should remember', 'at the end of the day, this solution unlocks', 'the key takeaway is, one must consider', 'worth noting, this cannot be ignored', 'needless to say, this is a game changer', 'it is important to mention, there are many factors'],
      sensory_preference: 'mixed',
      clause_depth_target: 1
    },
    editorial_identity: {
      identity_id: 'ed-01',
      site_reason: 'Help Tucson homeowners compare plumbing work.',
      topic_focus: 'Residential plumbing repair and maintenance',
      research_method: 'Permit records and provider documentation',
      voice: 'Plain-spoken local explainer',
      about_title: 'The Tucson Crew Behind The Wrench'
    }
  });
  writeJson(path.join(root, '02-schema/schema.json'), { pages: {} });
  // Sitemap schema: one home page, every other page parented under '/' at the
  // depth its url_path implies, kinds from one site type.
  writeJson(path.join(root, '03-ia/sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: siteTypeFor(sitemapPages),
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed',
    pages: sitemapPages.map((p) => ({
      url_path: p.url_path ?? '/' + p.slug,
      slug: p.slug,
      page_kind: p.page_kind,
      parent_url_path: p.page_kind === 'home' ? null : (p.parent_url_path ?? '/'),
      display_title: p.display_title,
      depth: p.page_kind === 'home' ? 0 : (p.url_path ?? '/' + p.slug).split('/').length - 1,
      ...(p.subject === undefined ? {} : { subject: p.subject }),
      ...(p.city === undefined ? {} : { city: p.city }),
      ...(p.topic_slug === undefined ? {} : { topic_slug: p.topic_slug }),
      ...(p.question_text === undefined ? {} : { question_text: p.question_text }),
      ...(p.geo_scope === undefined ? {} : { geo_scope: p.geo_scope }),
      ...(p.providers === undefined ? {} : { providers: p.providers })
    }))
  });
  writeJson(path.join(root, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: 'https://client.example/',
    site_placement: 'footer',
    total_pages: sitePages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: sitePages.map((p) => ({
      slug: p.slug,
      page_kind: p.page_kind,
      client_link: {
        url: 'https://client.example/',
        anchor_type: 'branded',
        anchor_text: 'Client Home',
        position: 'footer'
      },
      cross_links: []
    }))
  });
  writeJson(path.join(root, '04-content/dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    // dilutors.schema.json: count range min 1 and at least one dilutor per page.
    dilutor_count_range: { min: 1, max: 1 },
    pages: sitePages.map((p) => ({
      slug: p.slug,
      dilutors: [{ url: 'https://dilutor.example/' + p.slug, title: 'Dilutor ' + p.slug, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }]
    }))
  });
  // The prep phase writes 04-content/editorial-direction.json before the
  // script; fixtures seed the hand-written file like every other artifact.
  writeDirectionForSite(repo.artifact, siteId);
}

// Pools under 00-network/pools for the Tucson geography plus the providers file.
// pass=false seeds a duplicated neighborhood value so the smell gate trips.
function writePools(repo: RepoFixture, pass = true): void {
  const pools = path.join(repo.artifact, '00-network/pools');
  fs.mkdirSync(path.join(pools, 'slug-pools'), { recursive: true });
  writeJson(path.join(pools, 'name-topics.json'), { topics: ['Drain Notes', 'Pipe Guides'] });
  writeJson(path.join(pools, 'qa-questions.json'), {
    questions: [
      { question: 'Why does water hammer happen?', slug: 'why-does-water-hammer-happen', group: 'Pipes' }
    ]
  });
  writeJson(path.join(pools, 'qa-topics.json'), { topics: ['Pipe Repair'] });
  writeJson(path.join(pools, 'neighborhoods/tucson-az.json'), {
    neighborhoods: pass ? ['Downtown', 'Midtown', 'Northside', 'Oldtown'] : ['Dup Name', 'Dup Name']
  });
  writeJson(path.join(pools, 'qa-geo-scopes/tucson-az.json'), { scopes: ['Citywide', 'Central'] });
  writeJson(path.join(pools, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: [] });
  writeJson(path.join(repo.artifact, '00-network/providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: false,
    client: { name: 'Client Co', website: 'https://client.example/' },
    geographies: []
  });
}

function writePage(repo: RepoFixture, siteId: string, slug: string, kind: string, body: string): void {
  writeFile(
    path.join(repo.artifact, siteId, '04-content/pages', slug + '.md'),
    serializeMarkdownDocument({
      slug,
      kind,
      _schema_version: '2.0.0',
      title: slug,
      meta_description: 'Description for ' + slug,
      schema_payload_path: '02-schema/schema.json',
      url_path: '/' + slug,
      _weaver_seed: 'seed',
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-1'
    }, body)
  );
}

function writeWeaveManifest(repo: RepoFixture, siteId: string, slugs: string[]): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: slugs.map((slug) => ({ slug }))
  });
}

function writeEvidence(
  repo: RepoFixture,
  siteId: string,
  slug: string,
  cycleId: string,
  ideaIds: string[],
  bodyHash: string
): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: [],
    claim_bindings: [],
    applied_ideas: ideaIds.map((idea_id) => ({ cycle_id: cycleId, idea_id })),
    session_id: 'session-1',
    tool_use_id: 'toolu_1',
    generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu_1', body_sha256: bodyHash }
  });
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

function runSync(repo: RepoFixture): Promise<RunResult> {
  return runMain(batchLaneMain, ['sync', path.join(repo.artifact, '_content-manifest.yaml')], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function runScript(repo: RepoFixture, main: (args: string[]) => number | Promise<number>, args: string[]): Promise<RunResult> {
  return runMain(main, args, {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function runPrep(repo: RepoFixture): Promise<RunResult> {
  return runMain(prepareBriefsMain, [NETWORK_ID], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function expectOk(r: RunResult): void {
  expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
}

function readManifest(repo: RepoFixture): { units: Record<string, unknown>[] } {
  const file = path.join(repo.artifact, '_content-manifest.yaml');
  return yaml.load(fs.readFileSync(file, 'utf8')) as { units: Record<string, unknown>[] };
}

function readAssignments(repo: RepoFixture): { batches: { batch_id: number; unit_ids: string[] }[] } {
  const file = path.join(repo.artifact, '_batch-assignments.yaml');
  return yaml.load(fs.readFileSync(file, 'utf8')) as { batches: { batch_id: number; unit_ids: string[] }[] };
}

function handoffDir(repo: RepoFixture, round: number): string {
  return path.join(repo.control, 'content-handoffs', 'round-' + round);
}

function emittedHandoffs(repo: RepoFixture, round: number): { file: string; data: Record<string, never> }[] {
  const dir = handoffDir(repo, round);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir)
    .filter((f) => f.endsWith('.json') && f !== 'objective.md')
    .sort()
    .map((f) => ({ file: f, data: JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as Record<string, never> }));
}

function allItems(repo: RepoFixture, round: number): Record<string, unknown>[] {
  return emittedHandoffs(repo, round).flatMap(
    (h) => (h.data as { work: { items: Record<string, unknown>[] } }).work.items
  );
}

function readLedgerIdeas(repo: RepoFixture): { idea: Record<string, unknown>; outcome: Record<string, unknown>; planned_slug: string | null }[] {
  const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
    update_cycles: { sites: { ideas: { idea: Record<string, unknown>; outcome: Record<string, unknown>; planned_slug: string | null }[] }[] }[];
  };
  const cycles = ledger.update_cycles ?? [];
  return cycles[cycles.length - 1].sites[0].ideas;
}

const PAGE_BODY = 'Intro paragraph one.\n\nMiddle paragraph two.\n\nClosing paragraph three.\n';

interface SeedOutcome {
  unit_id: string;
  path?: string;
}

// Records a worker outcome through the real evaluator: a synthetic handoff
// bound to the content manifest plus a log-facts frontmatter log. repoRoot()
// caches per process, so the fixture binds the root via setRepoRootOverride
// and brackets the TAMDOMA_TEST_SPEC_ROOT pin between cache resets.
function recordOutcomes(repo: RepoFixture, units: SeedOutcome[]): void {
  // unit-complete-by-own-content (#800): the evaluator reads a page unit's
  // own evidence file, so every recorded page unit needs a real stamped
  // evidence bound to its page body before the attempt is recorded.
  for (const u of units) {
    const [siteId, slug] = u.unit_id.split('/');
    const pageFile = path.join(repo.artifact, siteId, '04-content/pages', slug + '.md');
    if (!fs.existsSync(pageFile)) continue;
    writeEvidence(repo, siteId, slug, 'cycle-1', [], pageBodySha256(pageFile));
  }
  const requestManifest = path.join(repo.artifact, '_content-manifest.yaml');
  const handoff = path.join(repo.control, 'seeded-handoff.json');
  writeJson(handoff, {
    $schema: 'handoff-v1',
    id: 'seeded-attempt',
    mode: 'blueprint',
    skill: 'write-satellite-batch',
    blueprint: 'satellite-network-v2',
    phase: 'content-writing',
    inputs: { manifest_path: requestManifest },
    outputs: { log_path: requestManifest + '.seeded.md' },
    work: {
      batchId: 'b1',
      parallel_max: 5,
      items: units.map((u) => ({ unit_id: u.unit_id, ...(u.path === undefined ? {} : { path: u.path }) })),
    },
  });
  const log = requestManifest + '.seeded.md';
  writeFile(log, '---\n' + [
    'skill: write-satellite-batch',
    'result: DONE',
    'coverage: complete',
    'units:',
    ...units.flatMap((u) => [
      '  - unit_id: ' + u.unit_id,
      '    result: done',
      '    outputs: [' + (u.path === undefined ? '' : JSON.stringify(u.path)) + ']',
      '    findings: []',
    ]),
  ].join('\n') + '\n---\n\n# seeded\n');
  const prevSpec = process.env.TAMDOMA_TEST_SPEC_ROOT;
  try {
    process.env.TAMDOMA_TEST_SPEC_ROOT = path.join(repo.root, '.spec');
    resetRepoRootCache();
    // The override binds repo.root ahead of env/cwd detection and is exempt
    // from the checkout guard, so the evaluator resolves the fixture repo
    // without a chdir.
    setRepoRootOverride(repo.root);
    const outcomes = evaluateAttempt(handoff, log);
    if (!outcomes.every((o) => o.disposition === 'complete')) {
      throw new Error('seeded outcome not complete: ' + JSON.stringify(outcomes));
    }
  } finally {
    if (prevSpec === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = prevSpec;
    resetRepoRootCache();
  }
}

const pageOutcome = (siteId: string, slug: string): SeedOutcome => ({
  unit_id: siteId + '/' + slug,
  path: '/seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/pages/' + slug + '.md',
});

// The smell gate feeds pool-smell.ts whatever networkPoolPaths returns; its
// name_pool_dir already resolves to the persona name-pool dir under
// arch-define-entity/data.
test('networkPoolPaths name_pool_dir resolves to the shared persona name-pool dir', () => {
  const expected = path.join(
    WORKTREE,
    '.claude/skills/arch-define-entity/data/name-pools'
  );
  expect(networkPoolPaths('/any/root', { city: 'Tucson', region: 'AZ', country: 'US' }).name_pool_dir).toBe(expected);
});

function baseRepo(siteIds: string[], pagesPerSite: number): RepoFixture {
  const repo = makeRepo();
  writeConfig(repo, siteIds);
  writeLedger(repo, siteIds, null);
  for (const id of siteIds) writeSite(repo, id, pages(pagesPerSite));
  writePools(repo);
  return repo;
}

describe('prepare-briefs', () => {
  // identity-topic-rewrite criterion 3: a persona generated by the real
  // arch-define-entity generator for a medical-spa niche must reach the
  // content-prep brief byte-for-byte and must be the live pool record, not a
  // fixture copy. No trade-frame substitute is asserted: the verbatim equality
  // is the criterion.
  test('medical-spa persona carries its pool record verbatim into every brief', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', pages(2));
    writePools(repo);
    const personaPath = path.join(repo.artifact, 'site-1', '01-persona/persona.json');
    const log = generatePersona({
      $schema: 'handoff-v1',
      inputs: {
        niche: 'medical spa',
        geography: 'Tucson, Arizona',
        site_type: 'partner_business',
        seed: 'medspa-verbatim-seed',
        archetype_blacklist: [],
        identity_blacklist: [],
        pool_paths: skillPoolPaths('medical spa', { city: 'Tucson', region: 'AZ', country: 'US' })
      },
      outputs: { persona_path: personaPath, log_path: personaPath + '.log.json' }
    });
    const persona = JSON.parse(fs.readFileSync(log.persona_path, 'utf8')) as Persona;
    const pool = JSON.parse(
      fs.readFileSync(path.join(WORKTREE, '.claude/skills/arch-define-entity/data/editorial-identities.json'), 'utf8')
    ) as { records: Persona['editorial_identity'][] };
    const record = pool.records.find((entry) => entry.identity_id === persona.editorial_identity.identity_id);
    expect(record, 'persona identity exists in the live pool').toBeDefined();
    expect(persona.editorial_identity).toEqual(record!);
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    const files = fs.readdirSync(briefsDir).filter((file) => file.endsWith('.json'));
    expect(files.length).toBeGreaterThan(0);
    // about-identity-title criterion 4: the brief carries the five
    // writer-facing identity fields projected explicitly; about_title reaches
    // writers only inside the about brief's title (K2), never inside
    // editorial_identity.
    const projected = { ...record! } as Record<string, unknown>;
    delete projected.about_title;
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(brief.editorial_identity, file).toEqual(projected);
      expect(validateBriefSchema(brief)).toBe(true);
    }
  });

  test('D11 sitemap subject projects into the brief; absent subject stays absent', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'record-page', page_kind: 'article', display_title: 'Record Page', subject: 'tankless water heaters' },
      { slug: 'plain-page', page_kind: 'article', display_title: 'Plain Page' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const withSubject = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/record-page.json'), 'utf8')
    ) as Record<string, unknown>;
    const withoutSubject = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/plain-page.json'), 'utf8')
    ) as Record<string, unknown>;
    expect(withSubject.subject).toBe('tankless water heaters');
    expect('subject' in withoutSubject).toBe(false);
    expect(validateBriefSchema(withSubject)).toBe(true);
    expect(validateBriefSchema(withoutSubject)).toBe(true);
  });

  // satellite-body-routes criterion 5, first-write leg: every page brief
  // lists the site's sitemap routes so the writer copies a url_path exactly.
  test('every prepared page brief lists the sitemap routes', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'about', page_kind: 'about', display_title: 'About' },
      { slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { slug: 'page-01', page_kind: 'article', display_title: 'Page 1' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const sitemap = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/03-ia/sitemap.json'), 'utf8')
    ) as { pages: { slug: string; display_title: string; url_path: string }[] };
    const expected = sitemap.pages.map((p) => ({ slug: p.slug, title: p.display_title, url_path: p.url_path }));
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    const files = fs.readdirSync(briefsDir).filter((file) => file.endsWith('.json')).sort();
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(brief.routes, file).toEqual(expected);
      expect(validateBriefSchema(brief), file + ': ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
    }
  });

  // form-topic-silence criterion 1: the real prepare step emits no
  // contact_form_fact on any brief; the schema key stays optional so a
  // stored brief written before the removal still validates.
  test('no prepared brief carries contact_form_fact; a stored brief that carries it validates', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { slug: 'about', page_kind: 'about', display_title: 'About' },
      { slug: 'page-01', page_kind: 'article', display_title: 'Page 1' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    const readBrief = (slug: string): Record<string, unknown> =>
      JSON.parse(fs.readFileSync(path.join(briefsDir, slug + '.json'), 'utf8')) as Record<string, unknown>;
    const contact = readBrief('contact');
    expect(contact.page_kind).toBe('contact');
    for (const slug of ['home', 'contact', 'about', 'page-01']) {
      const brief = readBrief(slug);
      expect('contact_form_fact' in brief, slug).toBe(false);
      expect(validateBriefSchema(brief), slug + ': ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
    }
    expect(
      validateBriefSchema({
        ...contact,
        contact_form_fact: 'The page renders a contact form whose messages are not delivered.'
      }),
      'stored brief carrying the retired key: ' + JSON.stringify(validateBriefSchema.errors)
    ).toBe(true);
  });

  test('hub briefs carry exactly their sitemap children', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeSite(repo, 'site-1', [
      { slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics', url_path: '/topics' },
      { slug: 'child-a', page_kind: 'article', display_title: 'Child A', url_path: '/topics/child-a', parent_url_path: '/topics' },
      { slug: 'child-b', page_kind: 'article', display_title: 'Child B', url_path: '/topics/child-b', parent_url_path: '/topics' },
      { slug: 'plain-page', page_kind: 'article', display_title: 'Plain Page' }
    ]);
    writeSite(repo, 'site-2', [
      { slug: 'pipes', page_kind: 'topic_cluster', display_title: 'Pipes', url_path: '/pipes', topic_slug: 'pipes' },
      { slug: 'question-a', page_kind: 'question_detail', display_title: 'Question A', url_path: '/pipes/question-a', parent_url_path: '/pipes', question_text: 'Question A?' },
      { slug: 'question-b', page_kind: 'question_detail', display_title: 'Question B', url_path: '/pipes/question-b', parent_url_path: '/pipes', question_text: 'Question B?' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);

    const hub = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/topics.json'), 'utf8')
    ) as { children?: { slug: string; title: string; url: string }[] };
    expect(hub.children).toEqual([
      { slug: 'child-a', title: 'Child A', url: '/topics/child-a' },
      { slug: 'child-b', title: 'Child B', url: '/topics/child-b' }
    ]);
    const plain = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/plain-page.json'), 'utf8')
    ) as Record<string, unknown>;
    expect('children' in plain).toBe(false);

    const cluster = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-2/04-content/briefs/pipes.json'), 'utf8')
    ) as { children?: { slug: string; title: string; url: string }[] };
    expect(cluster.children).toEqual([
      { slug: 'question-a', title: 'Question A', url: '/pipes/question-a' },
      { slug: 'question-b', title: 'Question B', url: '/pipes/question-b' }
    ]);
    expect(validateBriefSchema(hub)).toBe(true);
    expect(validateBriefSchema(cluster)).toBe(true);
    expect(validateBriefSchema(plain)).toBe(true);
  });

  test('D7/D8 place-titled service_city page gains its subject; sibling and foreign nouns stay flagged', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'rita-ranch', page_kind: 'service_city', display_title: 'Rita Ranch', city: 'Rita Ranch' },
      { slug: 'plain-page', page_kind: 'service', display_title: 'Plain Page' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const ritaBrief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/rita-ranch.json'), 'utf8')
    ) as { proper_noun_allowlist: string[] };
    const siblingBrief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/plain-page.json'), 'utf8')
    ) as { proper_noun_allowlist: string[] };
    // AC1: the page subject lands on its own brief's allowlist.
    expect(ritaBrief.proper_noun_allowlist).toContain('Rita Ranch');
    // AC2: the sibling page's allowlist is untouched.
    expect(siblingBrief.proper_noun_allowlist).not.toContain('Rita Ranch');
    // AC3: a subject-naming body clears the oracle; a foreign proper noun still flags on both.
    const subjectBody = 'Our Rita Ranch crew handles drain repairs across the neighborhood.\n';
    expect(unknownProperNoun(subjectBody, ritaBrief.proper_noun_allowlist)).toBe(null);
    const foreignBody = 'Copper Canyon homeowners call for drain work.\n';
    expect(unknownProperNoun(foreignBody, ritaBrief.proper_noun_allowlist)).not.toBe(null);
    expect(unknownProperNoun(foreignBody, siblingBrief.proper_noun_allowlist)).not.toBe(null);
    expect(validateBriefSchema(ritaBrief)).toBe(true);
    expect(validateBriefSchema(siblingBrief)).toBe(true);
  });

  // page-noun-builder criteria 1/2/3: prep bakes the page's dilutor title
  // runs, the recorded citation publishers of those exact URLs, and the
  // site's region plus network service_area into proper_noun_allowlist,
  // scoped per slug; a sibling page's dilutor never admits a name.
  test('page-noun-builder: brief allowlist carries dilutor, citation and region names per page', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'page-01', page_kind: 'article', display_title: 'Page One' },
      { slug: 'page-02', page_kind: 'article', display_title: 'Page Two' }
    ]);
    writePools(repo);
    // The page's assigned dilutors: page-01 gets a publisher-run title and a
    // recorded citation publisher on the same URL; page-02 keeps the default.
    const dilutorUrl = 'https://kffhealthnews.org/story-1';
    writeJson(path.join(repo.artifact, 'site-1/04-content/dilutors.json'), {
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      dilutor_count_range: { min: 1, max: 1 },
      pages: [
        { slug: 'home', dilutors: [{ url: 'https://dilutor.example/home', title: 'Dilutor home', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }] },
        { slug: 'page-01', dilutors: [{ url: dilutorUrl, title: 'Cleveland Clinic Treatment Guide', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }] },
        { slug: 'page-02', dilutors: [{ url: 'https://nih.gov/page-02', title: 'NIH Story Page', source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }] }
      ]
    });
    writeJson(path.join(repo.artifact, '00-network/citations.json'), {
      _schema_version: '1.0.0',
      citations: [
        { url: dilutorUrl, title: 'KFF Story', publisher: 'KFF Health News', source_url: dilutorUrl, observed_at: '2026-09-01' },
        { url: 'https://nih.gov/page-02', title: 'NIH Story Page', publisher: 'Sibling Publisher House', source_url: 'https://nih.gov/page-02', observed_at: '2026-09-01' }
      ]
    });
    const r = await runPrep(repo);
    expectOk(r);
    const readBrief = (slug: string): { proper_noun_allowlist: string[] } =>
      JSON.parse(fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs', slug + '.json'), 'utf8'));
    const brief01 = readBrief('page-01');
    const brief02 = readBrief('page-02');
    // Criterion 1: the page's own dilutor names.
    expect(brief01.proper_noun_allowlist).toContain('Cleveland Clinic');
    expect(brief01.proper_noun_allowlist).toContain('KFF Health News');
    // Sibling isolation: page-02's dilutor publisher never reaches page-01.
    expect(brief01.proper_noun_allowlist).not.toContain('Sibling Publisher House');
    expect(brief02.proper_noun_allowlist).toContain('Sibling Publisher House');
    // Criterion 2: the site's region and the network's service_area entries.
    for (const name of ['AZ', 'Albuquerque']) {
      expect(brief01.proper_noun_allowlist).toContain(name);
      expect(brief02.proper_noun_allowlist).toContain(name);
    }
    // A body naming the dilutor publisher clears the scan on this page; an
    // unrecorded name still fails on both.
    expect(unknownProperNoun('Reporting by KFF Health News shaped this guide.\n', brief01.proper_noun_allowlist)).toBe(null);
    expect(unknownProperNoun('Reporting by Sibling Publisher House shaped this guide.\n', brief01.proper_noun_allowlist)).not.toBe(null);
    expect(validateBriefSchema(brief01)).toBe(true);
  });

  test('AC4.1 pool smell failure halts before any write', async () => {
    const repo = baseRepo(['site-1'], 3);
    writePools(repo, false);
    const ledgerBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const r = await runPrep(repo);
    expect(r.code).toBe(1);
    expect(r.stdout + r.stderr).toContain('POOL_SMELL_FAILED');
    expect(r.stdout + r.stderr).toContain('neighborhoods');
    expect(fs.existsSync(path.join(repo.artifact, '_content-manifest.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, 'site-1/04-content/briefs'))).toBe(false);
    expect(fs.existsSync(path.join(repo.control, 'content-handoffs'))).toBe(false);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBefore);
  });

  test('AC4.2 ten sites by twelve pages yields twenty single-site batches capped at eight', async () => {
    const siteIds = Array.from({ length: 10 }, (_, i) => 'site-' + (i + 1));
    const repo = baseRepo(siteIds, 12);
    const r = await runPrep(repo);
    expectOk(r);
    expect(r.stderr).toBe('');

    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(130);
    const unitIds = manifest.units.map((u) => u.unit_id as string);
    expect(new Set(unitIds).size).toBe(130);
    expect(manifest.units.every((u) => u.status === 'pending')).toBe(true);
    expect(manifest.units.every((u) => u.group === (u.unit_id as string).split('/')[0])).toBe(true);

    const assignments = readAssignments(repo);
    expect(assignments.batches.length).toBe(20);
    for (const batch of assignments.batches) {
      expect(batch.unit_ids.length).toBeLessThanOrEqual(8);
      const sites = new Set(batch.unit_ids.map((id) => id.split('/')[0]));
      expect(sites.size).toBe(1);
    }

    const handoffs = emittedHandoffs(repo, 1);
    expect(handoffs.length).toBe(20);
    const items = allItems(repo, 1);
    expect(items.length).toBe(130);
    for (const item of items) {
      const itemPath = item.path as string;
      expect(itemPath.startsWith('/seo/satellite-network/' + NETWORK_ID + '/')).toBe(true);
      expect(itemPath.split('seo/satellite-network').length).toBe(2);
      const resolved = path.join(repo.root, itemPath.slice(1));
      const unitId = item.unit_id as string;
      const [siteId, slug] = unitId.split('/');
      expect(resolved).toBe(path.join(repo.artifact, siteId, '04-content/pages', slug + '.md'));
      const spec = item.spec_path as string;
      expect(fs.existsSync(path.join(repo.root, spec))).toBe(true);
      const brief = JSON.parse(fs.readFileSync(path.join(repo.root, spec), 'utf8')) as Record<string, unknown>;
      expect(brief.slug).toBe(slug);
      expect(brief.site_id).toBe(siteId);
      expect((brief.editorial_identity as { identity_id: string }).identity_id).toBe('ed-01');
      expect(Object.prototype.hasOwnProperty.call(brief, 'supplied_facts')).toBe(false);
      const evidence = item.evidence_path as string;
      expect(evidence).toBe(
        'seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/evidence/' + slug + '.json'
      );
    }
  });

  test('AC4.3 supplied_facts {} prep does not halt and emits no supplied_facts key', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1'], { 'site-1': {} });
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', pages(2));
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    for (const file of fs.readdirSync(briefsDir).filter((f) => f.endsWith('.json'))) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(Object.prototype.hasOwnProperty.call(brief, 'supplied_facts')).toBe(false);
    }
  });

  test('AC4.2 literal design manifest: one unit through create resolves once-prefixed paths', async () => {
    const repo = makeRepo();
    const manifestFile = path.join(repo.artifact, '_content-manifest.yaml');
    const unitPath = 'site-3/04-content/pages/best-botox-clinics.md';
    writeFile(manifestFile, [
      'blueprint: satellite-network-v2',
      'output_dir: /seo/satellite-network/' + NETWORK_ID,
      'units_per_batch: 8',
      'units:',
      '- unit_id: site-3/best-botox-clinics',
      '  unit_type: topn_list',
      '  group: site-3',
      '  path: ' + unitPath,
      '  spec_path: seo/satellite-network/' + NETWORK_ID + '/site-3/04-content/briefs/best-botox-clinics.json',
      '  evidence_path: seo/satellite-network/' + NETWORK_ID + '/site-3/04-content/evidence/best-botox-clinics.json',
      ''
    ].join('\n'));
    const assignmentsFile = path.join(repo.artifact, '_batch-assignments.yaml');
    writeFile(assignmentsFile, yaml.dump({
      batches: [{ batch_id: 1, unit_ids: ['site-3/best-botox-clinics'] }]
    }));
    writeJson(path.join(repo.artifact, 'site-3/04-content/briefs/best-botox-clinics.json'), { slug: 'best-botox-clinics' });
    const objective = path.join(repo.control, 'objective.txt');
    writeFile(objective, 'Write each unit body and evidence draft per its spec_path brief.\n');
    const handoffsDir = path.join(repo.control, 'content-handoffs', 'round-1');

    const r = await runScript(repo, batchLaneMain, [
      'create',
      manifestFile, assignmentsFile, handoffsDir,
      'content-' + NETWORK_ID, '1', objective,
      '.spec/writing/logs/write-satellite-batch', 'content-writing', 'write-satellite-batch'
    ]);
    expect(r.code, 'batch-lane create: ' + r.stderr + r.stdout).toBe(0);

    const files = fs.readdirSync(handoffsDir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBe(1);
    const handoff = JSON.parse(fs.readFileSync(path.join(handoffsDir, files[0]), 'utf8')) as {
      work: { items: Record<string, unknown>[] };
    };
    expect(handoff.work.items.length).toBe(1);
    const item = handoff.work.items[0];
    const resolved = '/seo/satellite-network/' + NETWORK_ID + '/' + unitPath;
    expect(item.path).toBe(resolved);
    expect(item.output_path).toBe(resolved);
    expect(String(item.path).split('seo/satellite-network').length).toBe(2);
    expect(path.join(repo.root, resolved.slice(1))).toBe(path.join(repo.artifact, unitPath));
    expect(item.evidence_path).toBe(
      'seo/satellite-network/' + NETWORK_ID + '/site-3/04-content/evidence/best-botox-clinics.json'
    );
  });

  test('AC4.3 rerun adds no duplicate units and rewrites byte-identical assignments', async () => {
    const repo = baseRepo(['site-1', 'site-2'], 10);
    expectOk(await runPrep(repo));
    const manifestFirst = fs.readFileSync(path.join(repo.artifact, '_content-manifest.yaml'), 'utf8');
    const assignmentsFirst = fs.readFileSync(path.join(repo.artifact, '_batch-assignments.yaml'), 'utf8');
    expectOk(await runPrep(repo));
    expect(fs.readFileSync(path.join(repo.artifact, '_content-manifest.yaml'), 'utf8')).toBe(manifestFirst);
    expect(fs.readFileSync(path.join(repo.artifact, '_batch-assignments.yaml'), 'utf8')).toBe(assignmentsFirst);
    const manifest = readManifest(repo);
    expect(new Set(manifest.units.map((u) => u.unit_id)).size).toBe(manifest.units.length);
  });

  // Criterion 5: a rerun over an unchanged request resumes it — prepared
  // inputs stay byte-identical and round-2 handoffs cover only the units the
  // evaluator store still calls unfinished.
  test('request.json match resumes: briefs untouched, round-2 emits only unfinished units', async () => {
    const repo = baseRepo(['site-1'], 3);
    expectOk(await runPrep(repo));

    const requestFile = path.join(repo.control, 'content-handoffs', 'request.json');
    expect(fs.existsSync(requestFile)).toBe(true);
    const request = JSON.parse(fs.readFileSync(requestFile, 'utf8')) as {
      request_id: string;
      requirements_fingerprint: string;
    };
    expect(request.request_id).toMatch(/^sha256:[0-9a-f]{64}$/);

    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    recordOutcomes(repo, [pageOutcome('site-1', 'page-01')]);

    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    const before = new Map(
      fs.readdirSync(briefsDir)
        .map((f) => [f, { mtime: fs.statSync(path.join(briefsDir, f)).mtimeMs, body: fs.readFileSync(path.join(briefsDir, f), 'utf8') }])
    );

    const second = await runPrep(repo);
    expectOk(second);
    expect(second.stdout).not.toContain('-r1-');

    for (const [file, prior] of before) {
      const abs = path.join(briefsDir, file);
      expect(fs.statSync(abs).mtimeMs, file + ' rewritten').toBe(prior.mtime);
      expect(fs.readFileSync(abs, 'utf8')).toBe(prior.body);
    }

    const handoffs = emittedHandoffs(repo, 2);
    expect(handoffs.length).toBeGreaterThan(0);
    expect(handoffs.every((h) => h.file.includes('-r2-'))).toBe(true);
    const items = allItems(repo, 2);
    expect(items.map((i) => i.unit_id)).not.toContain('site-1/page-01');
    expect(new Set(items.map((i) => i.unit_id))).toEqual(
      new Set(['site-1/home', 'site-1/page-02', 'site-1/page-03'])
    );

    const manifest = readManifest(repo);
    const statusByUnit = new Map(manifest.units.map((u) => [u.unit_id as string, u.status as string]));
    expect(statusByUnit.get('site-1/page-01')).toBe('complete');
    expect(statusByUnit.get('site-1/page-02')).toBe('pending');
  });

  test('F1.1 canonical manifest style feeds real batch-lane sync end to end', async () => {
    const repo = baseRepo(['site-1'], 3);
    expectOk(await runPrep(repo));
    const manifestPath = path.join(repo.artifact, '_content-manifest.yaml');
    const raw = fs.readFileSync(manifestPath, 'utf8');
    // The style sync parses: column-0 items, two-space keys, plain scalars.
    expect(raw).toContain('\n- unit_id: site-1/page-01\n');
    expect(raw).not.toMatch(/^ {2}- /m);
    expect(raw).toMatch(/^  status: pending$/m);
    expect(raw).toMatch(/^updated: '/m);

    const first = await runSync(repo);
    expect(first.code, first.stderr).toBe(0);
    expect(first.stdout).toContain('4 pending');
    for (const p of pages(3)) writePage(repo, 'site-1', p.slug, p.page_kind, PAGE_BODY);
    recordOutcomes(repo, pages(3).map((p) => pageOutcome('site-1', p.slug)));
    const second = await runSync(repo);
    expect(second.code, second.stderr).toBe(0);
    expect(second.stdout).toContain('4 complete');
    expect(second.stdout).not.toContain('pending');
    expect(fs.readFileSync(manifestPath, 'utf8')).toMatch(/^  status: complete$/m);
  });

  test('F1.2 rerun with unchanged input rewrites byte-identical assignments and updates only statuses', async () => {
    const repo = baseRepo(['site-1'], 3);
    expectOk(await runPrep(repo));
    const manifestPath = path.join(repo.artifact, '_content-manifest.yaml');
    const assignmentsPath = path.join(repo.artifact, '_batch-assignments.yaml');
    const firstManifest = fs.readFileSync(manifestPath, 'utf8');
    const firstAssignments = fs.readFileSync(assignmentsPath, 'utf8');
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    recordOutcomes(repo, [pageOutcome('site-1', 'page-01')]);
    expectOk(await runPrep(repo));
    const secondManifest = fs.readFileSync(manifestPath, 'utf8');
    expect(fs.readFileSync(assignmentsPath, 'utf8')).toBe(firstAssignments);
    const strip = (s: string) => s.split('\n').filter((l) => !/^updated:|^  status:/.test(l)).join('\n');
    expect(strip(secondManifest)).toBe(strip(firstManifest));
    expect(secondManifest.match(/^  status: complete$/gm)?.length).toBe(1);
    expect(secondManifest.match(/^  status: pending$/gm)?.length).toBe(3);
  });

  test('AC4.4 empty pending set prints NO_UNITS and skips create', async () => {
    const repo = baseRepo(['site-1'], 4);
    expectOk(await runPrep(repo));
    const done = pages(4).map((p) => {
      writePage(repo, 'site-1', p.slug, p.page_kind, PAGE_BODY);
      return pageOutcome('site-1', p.slug);
    });
    recordOutcomes(repo, done);
    const r = await runPrep(repo);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('NO_UNITS');
    expect(fs.existsSync(handoffDir(repo, 2))).toBe(false);
  });

  test('AC4.5 refresh idea yields one review_only unit, peer site untouched', async () => {
    const sitePages = pages(3);
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    const body = 'Body that needs a refresh pass.\n';
    writeSite(repo, 'site-1', sitePages);
    writeSite(repo, 'site-2', sitePages);
    writePools(repo);
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeWeaveManifest(repo, 'site-1', sitePages.map((p) => p.slug));
    const bound = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'));
    writeLedger(repo, ['site-1', 'site-2'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'seasonal',
              rationale: 'stale'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    expect(manifest.units[0].unit_id).toBe('site-1/page-01');
    expect(manifest.units[0].review_only).toBe(true);
    const items = allItems(repo, 1);
    expect(items.length).toBe(1);
    expect(items[0].unit_id).toBe('site-1/page-01');
    expect(items[0].review_only).toBe(true);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/page-01.json'), 'utf8')
    ) as { update: { cycle_id: string; bound_body_sha256: string; ideas: { idea: { idea_id: string } }[] }; editorial_identity: { identity_id: string } };
    expect(brief.update.cycle_id).toBe('cycle-1');
    expect(brief.editorial_identity.identity_id).toBe('ed-01');
    expect(brief.update.bound_body_sha256).toBe(bound);
    expect(brief.update.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-1']);
    expect(fs.existsSync(path.join(repo.artifact, 'site-2/04-content/briefs'))).toBe(false);
    expect(manifest.units.every((u) => (u.unit_id as string).startsWith('site-1/'))).toBe(true);
  });

  test('new_article brief uses the authored slug, records planned_slug and carries subject', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(1));
    writePools(repo);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'new_article',
              idea_id: 'idea-1',
              subject: 'tankless water heaters',
              title: 'Fancy Authored Title',
              slug: 'custom-authored-slug',
              page_kind: 'article',
              group: 'Pipes',
              rationale: 'fresh'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    expect(manifest.units[0].unit_id).toBe('site-1/custom-authored-slug');
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/custom-authored-slug.json'), 'utf8')
    ) as Record<string, unknown>;
    expect(brief.subject).toBe('tankless water heaters');
    expect(brief.title).toBe('Fancy Authored Title');
    expect(brief.page_kind).toBe('article');
    expect(brief.url_path).toBe('/custom-authored-slug');
    expect(validateBriefSchema(brief)).toBe(true);
    const ideas = readLedgerIdeas(repo);
    expect(ideas[0].planned_slug).toBe('custom-authored-slug');
    const briefFile: string = path.join(repo.artifact, 'site-1/04-content/briefs/custom-authored-slug.json');
    const preparedBrief: string = fs.readFileSync(briefFile, 'utf8');
    const preparedMtime: number = fs.statSync(briefFile).mtimeMs;
    expectOk(await runPrep(repo));
    expect(fs.readFileSync(briefFile, 'utf8')).toBe(preparedBrief);
    expect(fs.statSync(briefFile).mtimeMs).toBe(preparedMtime);
  });

  test('AC4.5 two ideas on one page yield one unit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    const bound = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'));
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'seasonal',
              rationale: 'stale'
            }),
            pendingIdea({
              kind: 'internal_link',
              idea_id: 'idea-2',
              slug: 'page-01',
              source_body_sha256: bound,
              target_slug: 'page-02',
              anchor_text_options: ['the sibling page']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/page-01.json'), 'utf8')
    ) as { update: { ideas: { idea: { idea_id: string } }[] } };
    expect(brief.update.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-1', 'idea-2']);
  });

  test('AC4.5 rerun after worker finished emits no new unit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    const pagePath = path.join(repo.artifact, 'site-1/04-content/pages/page-01.md');
    const bound = pageBodySha256(pagePath);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'seasonal',
              rationale: 'stale'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    expectOk(await runPrep(repo));
    writeEvidence(repo, 'site-1', 'page-01', 'cycle-1', ['idea-1'], bound);
    const r = await runPrep(repo);
    expectOk(r);
    expect(r.stdout).toContain('NO_UNITS');
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(0);
  });

  test('AC4.5 same positional idea_id applies in each cycle', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    const pagePath = path.join(repo.artifact, 'site-1/04-content/pages/page-01.md');
    const bound = pageBodySha256(pagePath);
    writeEvidence(repo, 'site-1', 'page-01', 'cycle-1', ['idea-1'], bound);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-08-01T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            {
              idea: {
                kind: 'refresh',
                idea_id: 'idea-1',
                slug: 'page-01',
                source_body_sha256: bound,
                angle: 'seasonal',
                rationale: 'stale'
              },
              outcome: { status: 'applied', slugs: ['page-01'], dilutor_url: null },
              planned_slug: null
            }
          ], 'deployed')
        ],
        gate_intent: null
      },
      {
        cycle_id: 'cycle-2',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'another pass',
              rationale: 'second cycle'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/page-01.json'), 'utf8')
    ) as { update: { cycle_id: string } };
    expect(brief.update.cycle_id).toBe('cycle-2');
  });

  test('AC4.5 SOURCE_MISSING and SOURCE_CHANGED rejections do not halt', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    writePage(repo, 'site-1', 'page-02', 'topic_hub', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02']);
    const bound = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'));
    const bound2 = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-02.md'));
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-ok',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'seasonal',
              rationale: 'stale'
            }),
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-missing',
              slug: 'ghost-page',
              source_body_sha256: bound,
              angle: 'gone',
              rationale: 'missing source'
            }),
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-changed',
              slug: 'page-02',
              source_body_sha256: hash('zzzz'),
              angle: 'drifted',
              rationale: 'changed source'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const ideas = readLedgerIdeas(repo);
    const byId = new Map(ideas.map((entry) => [entry.idea.idea_id as string, entry.outcome]));
    expect(byId.get('idea-missing')).toMatchObject({ status: 'rejected', reason: 'SOURCE_MISSING' });
    expect(byId.get('idea-changed')).toMatchObject({ status: 'rejected', reason: 'SOURCE_CHANGED' });
    expect(byId.get('idea-ok')).toMatchObject({ status: 'pending' });
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    expect(manifest.units[0].unit_id).toBe('site-1/page-01');
  });

  test('AC4.5 dilutor idea yields one dilutor_choice unit carrying source bodies', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const bodyWithOld = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
    writePage(repo, 'site-1', 'page-01', 'article', bodyWithOld);
    writePage(repo, 'site-1', 'page-02', 'topic_hub', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02', 'page-03']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-d1',
              replace_url: 'https://old.example/resource',
              candidate_urls: ['https://new.example/a', 'https://new.example/b']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    const unit = manifest.units[0];
    expect(unit.unit_type).toBe('dilutor_choice');
    expect(unit.path).toBe('site-1/04-content/update-choices/cycle-1/idea-d1.json');
    const briefs = fs.readdirSync(path.join(repo.artifact, 'site-1/04-content/briefs'));
    expect(briefs.length).toBe(1);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs', briefs[0]), 'utf8')
    ) as {
      update: {
        cycle_id: string;
        ideas: { idea: { idea_id: string } }[];
        sources: { slug: string; body_sha256: string; body: string }[];
      };
    };
    expect(brief.update.cycle_id).toBe('cycle-1');
    expect(brief.update.ideas[0].idea.idea_id).toBe('idea-d1');
    expect(brief.update.sources.length).toBe(1);
    expect(brief.update.sources[0].slug).toBe('page-01');
    expect(brief.update.sources[0].body_sha256).toBe(
      pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'))
    );
    expect(brief.update.sources[0].body).toContain('https://old.example/resource');
  });

  test('withdrawn-drop: empty and all-withdrawn candidates emit no choice units; usable candidates still emit', async () => {
    const repo: RepoFixture = makeRepo();
    const withdrawnUrl: string = 'https://old.example/resource';
    const withdrawnCandidate: string = 'https://dead.example/candidate';
    const liveCandidate: string = 'https://new.example/resource';
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const body: string = 'See [Old Resource](' + withdrawnUrl + ') for details.\n';
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writePage(repo, 'site-1', 'page-02', 'topic_hub', body);
    writePage(repo, 'site-1', 'page-03', 'article', body);
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02', 'page-03']);
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [cycleSite('site-1', [
        pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-empty', replace_url: withdrawnUrl, candidate_urls: [], slugs: ['page-01'] }),
        pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-withdrawn', replace_url: withdrawnUrl, candidate_urls: [withdrawnCandidate], slugs: ['page-02'] }),
        pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-live', replace_url: withdrawnUrl, candidate_urls: [liveCandidate], slugs: ['page-03'] })
      ])],
      gate_intent: null
    }]);
    const ledgerFile: string = path.join(repo.control, 'ledger.json');
    const ledger: NetworkLedger = JSON.parse(fs.readFileSync(ledgerFile, 'utf8')) as NetworkLedger;
    writeJson(ledgerFile, {
      ...ledger,
      withdrawn_dilutors: [withdrawnUrl, withdrawnCandidate].map((url: string) => ({
        url,
        withdrawn_at: '2026-09-02T00:00:00Z',
        cycle_id: 'cycle-1'
      }))
    });

    const result: RunResult = await runPrep(repo);
    expectOk(result);
    const choiceUnitIds: string[] = readManifest(repo).units
      .filter((unit) => unit.unit_type === 'dilutor_choice')
      .map((unit) => unit.unit_id as string);
    expect(choiceUnitIds).toEqual(['site-1/dilutor-choice-cycle-1-idea-live']);
    for (const entry of readLedgerIdeas(repo)) expect(entry.outcome).toEqual({ status: 'pending' });
  });

  test('AC4.5 stale choice file is deleted so the unit re-emits; valid choice suppresses', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const bodyWithOld = 'Intro.\n\nSee [Old](https://old.example/resource) here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', bodyWithOld);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    const ledgerCycles = [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-d1',
              replace_url: 'https://old.example/resource',
              candidate_urls: ['https://new.example/a', 'https://new.example/b']
            })
          ])
        ],
        gate_intent: null
      }
    ];
    writeLedger(repo, ['site-1'], ledgerCycles);
    const choicePath = path.join(
      repo.artifact,
      'site-1/04-content/update-choices/cycle-1/idea-d1.json'
    );
    writeJson(choicePath, {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: ['https://new.example/b', 'https://new.example/a'],
      judged_sources: [
        {
          slug: 'page-01',
          body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'))
        }
      ],
      dilutor_url: 'https://new.example/a',
      session_id: 'session-1',
      tool_use_id: 'toolu_1'
    });
    const stale = await runPrep(repo);
    expectOk(stale);
    expect(fs.existsSync(choicePath)).toBe(false);
    const items = allItems(repo, 1);
    expect(items.some((i) => i.unit_type === 'dilutor_choice')).toBe(true);

    writeJson(choicePath, {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: ['https://new.example/a', 'https://new.example/b'],
      judged_sources: [
        {
          slug: 'page-01',
          body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'))
        }
      ],
      dilutor_url: 'https://new.example/a',
      session_id: 'session-1',
      tool_use_id: 'toolu_1'
    });
    const rerun = await runPrep(repo);
    expectOk(rerun);
    expect(rerun.stdout).toContain('NO_UNITS');
    expect(fs.existsSync(choicePath)).toBe(true);
  });

  test('R2.3 a refresh idea and a dilutor idea on one page yield one page unit plus one choice unit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const bodyWithOld = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
    writePage(repo, 'site-1', 'page-01', 'article', bodyWithOld);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    const bound = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'));
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'seasonal',
              rationale: 'stale'
            }),
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-d1',
              replace_url: 'https://old.example/resource',
              candidate_urls: ['https://new.example/a', 'https://new.example/b']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(2);
    const pageUnit = manifest.units.find((u) => u.unit_id === 'site-1/page-01')!;
    expect(pageUnit.unit_type).toBe('article');
    expect(pageUnit.review_only).toBe(true);
    const choiceUnit = manifest.units.find((u) => u.unit_type === 'dilutor_choice')!;
    expect(choiceUnit.unit_id).toBe('site-1/dilutor-choice-cycle-1-idea-d1');
    const pageBrief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/page-01.json'), 'utf8')
    ) as { update: { ideas: { idea: { idea_id: string } }[] } };
    expect(pageBrief.update.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-1']);
  });

  test('R2.4 a dilutor idea with zero source occurrences rejects SOURCE_MISSING', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    // Page bodies carry no link to either replace_url. The manifest still
    // lists OLD_URL on page-01, covering a link present in the manifest but
    // absent from every current body; PLACEHOLDER_URL never appears anywhere.
    const PLACEHOLDER_URL = 'https://old-dilutor.example/resource';
    const MANIFEST_ONLY_URL = 'https://old.example/manifest-only';
    writePage(repo, 'site-1', 'page-01', 'article', PAGE_BODY);
    writeJson(path.join(repo.artifact, 'site-1/04-content/weave-manifest.json'), {
      _schema_version: '1.0.0',
      site_id: 'site-1',
      placed_dilutor_urls: [],
      pages: [{ slug: 'page-01', links: [{ target_url: MANIFEST_ONLY_URL }] }]
    });
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-placeholder',
              replace_url: PLACEHOLDER_URL,
              candidate_urls: ['https://new.example/a']
            }),
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-manifest-only',
              replace_url: MANIFEST_ONLY_URL,
              candidate_urls: ['https://new.example/b']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const ideas = readLedgerIdeas(repo);
    const byId = new Map(ideas.map((entry) => [entry.idea.idea_id as string, entry.outcome]));
    expect(byId.get('idea-placeholder')).toMatchObject({ status: 'rejected', reason: 'SOURCE_MISSING' });
    expect(byId.get('idea-manifest-only')).toMatchObject({ status: 'rejected', reason: 'SOURCE_MISSING' });
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(0);
    expect(r.stdout).toContain('NO_UNITS');
  });

  test('dilutor-page-groups: the choice unit and its sources cover the whole group, swapped members included', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const OLD_URL = 'https://old.example/resource';
    const NEW_A = 'https://new.example/a';
    // page-01 still links the replaced URL; page-03 already swapped it out.
    writePage(repo, 'site-1', 'page-01', 'article',
      'Intro.\n\nSee [Old Resource](' + OLD_URL + ') for details.\n');
    writePage(repo, 'site-1', 'page-03', 'article',
      'Intro.\n\nSee [New Resource](' + NEW_A + ') for details.\n');
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02', 'page-03']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-g1',
              replace_url: OLD_URL,
              candidate_urls: [NEW_A, 'https://new.example/b'],
              slugs: ['page-01', 'page-03']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(1);
    const briefs = fs.readdirSync(path.join(repo.artifact, 'site-1/04-content/briefs'))
      .filter((name) => name.startsWith('dilutor-choice-'));
    expect(briefs.length).toBe(1);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs', briefs[0]), 'utf8')
    ) as { update: { sources: { slug: string }[] } };
    // The group's declared slugs drive the unit's sources, including the
    // already-swapped member page-03.
    expect(brief.update.sources.map((source) => source.slug).sort()).toEqual(['page-01', 'page-03']);
  });

  test('dilutor-page-groups: the existing choice is validated before a no-member-links SOURCE_MISSING', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(2));
    writePools(repo);
    const OLD_URL = 'https://old.example/resource';
    const NEW_A = 'https://new.example/a';
    // No member still links the replaced URL: page-01 swapped it, page-02
    // never linked it.
    writePage(repo, 'site-1', 'page-01', 'article',
      'Intro.\n\nSee [New Resource](' + NEW_A + ') for details.\n');
    writePage(repo, 'site-1', 'page-02', 'article', PAGE_BODY);
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-g1',
              replace_url: OLD_URL,
              candidate_urls: [NEW_A],
              slugs: ['page-01', 'page-02']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const choicePath = path.join(repo.artifact, 'site-1/04-content/update-choices/cycle-1/idea-g1.json');
    writeJson(choicePath, {
      cycle_id: 'cycle-1',
      idea_id: 'idea-g1',
      candidate_urls: [NEW_A],
      judged_sources: [
        { slug: 'page-01', body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md')) },
        { slug: 'page-02', body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-02.md')) }
      ],
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu_1'
    });

    const r = await runPrep(repo);
    expectOk(r);
    // The valid choice suppresses re-emission; the pending idea is left for
    // finalize to resolve, never refused for a missing source link.
    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(0);
    const byId = new Map(readLedgerIdeas(repo).map((entry) => [entry.idea.idea_id as string, entry.outcome]));
    expect(byId.get('idea-g1')).toMatchObject({ status: 'pending' });

    // An invalid choice on the same group rejects SOURCE_MISSING.
    writeJson(choicePath, {
      cycle_id: 'cycle-1',
      idea_id: 'idea-g1',
      candidate_urls: ['https://new.example/wrong'],
      judged_sources: [
        { slug: 'page-01', body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md')) },
        { slug: 'page-02', body_sha256: pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-02.md')) }
      ],
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu_1'
    });
    const r2 = await runPrep(repo);
    expectOk(r2);
    const byId2 = new Map(readLedgerIdeas(repo).map((entry) => [entry.idea.idea_id as string, entry.outcome]));
    expect(byId2.get('idea-g1')).toMatchObject({ status: 'rejected', reason: 'SOURCE_MISSING' });
  });

  test('AC1.1 provenance-stamped dilutors project to {url, title} and every brief validates', async () => {
    const sitePages = pages(3);
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', sitePages);
    writePools(repo);
    // link-allocator stamps {source, verified_at} per entry; prep must drop
    // provenance so emitted briefs carry exactly {url, title} per dilutor.
    writeJson(path.join(repo.artifact, 'site-1/04-content/dilutors.json'), {
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      dilutor_count_range: { min: 2, max: 2 },
      pages: sitePages.map((p) => ({
        slug: p.slug,
        dilutors: [
          {
            url: 'https://dilutor.example/' + p.slug + '-a',
            title: 'Dilutor A ' + p.slug,
            source: 'fresh',
            verified_at: '2026-09-01T00:00:00Z'
          },
          {
            url: 'https://dilutor.example/' + p.slug + '-b',
            title: 'Dilutor B ' + p.slug,
            source: 'fresh',
            verified_at: '2026-09-01T00:00:00Z'
          }
        ]
      }))
    });
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    const files = fs.readdirSync(briefsDir).sort();
    expect(files).toEqual(sitePages.map((p) => p.slug + '.json').sort());
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as {
        slug: string;
        dilutors: Record<string, unknown>[];
      };
      expect(
        validateBriefSchema(brief),
        'brief ' + brief.slug + ': ' + JSON.stringify(validateBriefSchema.errors)
      ).toBe(true);
      expect(brief.dilutors).toEqual([
        { url: 'https://dilutor.example/' + brief.slug + '-a', title: 'Dilutor A ' + brief.slug },
        { url: 'https://dilutor.example/' + brief.slug + '-b', title: 'Dilutor B ' + brief.slug }
      ]);
      for (const d of brief.dilutors) expect(Object.keys(d).sort()).toEqual(['title', 'url']);
    }
  });

  test('QK-O1 briefs carry planned_topn_slug from the link plan or null when absent', async () => {
    const repo = baseRepo(['site-1'], 2);
    const planFile = path.join(repo.artifact, 'site-1/04-content/link-plan.json');
    const plan = JSON.parse(fs.readFileSync(planFile, 'utf8')) as Record<string, unknown>;
    // The link-plan writer records the top-N page as rank_topn_slug
    // (link-allocator.ts; link-plan.schema.json has no planned_topn_slug).
    plan.rank_topn_slug = 'page-01';
    writeJson(planFile, plan);

    expectOk(await runPrep(repo));
    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    for (const file of fs.readdirSync(briefsDir).sort()) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(validateBriefSchema(brief), 'brief ' + String(brief.slug) + ': ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
      expect(brief.planned_topn_slug).toBe('page-01');
    }

    // Rerun without the link-plan field: every brief carries an explicit null.
    delete plan.rank_topn_slug;
    writeJson(planFile, plan);
    expectOk(await runPrep(repo));
    for (const file of fs.readdirSync(briefsDir).sort()) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(brief.planned_topn_slug).toBe(null);
    }
    // earned-rank: this repo carries no providers.json, so provider_context is
    // null and client_name is omitted (only written beside provider_context).
    for (const file of fs.readdirSync(briefsDir).sort()) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as Record<string, unknown>;
      expect(brief.provider_context).toBe(null);
      expect(brief.client_name).toBeUndefined();
    }
  });

  test('B1.1 prep maps only planned body links and drops body_link_planning', async () => {
    const sitePages = pages(3);
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', sitePages);
    writePools(repo);
    // 0.2.0: the homepage of a home-placement site carries the one body link;
    // body_link_planning is planner context that never reaches a brief.
    const planPath = path.join(repo.artifact, 'site-1/04-content/link-plan.json');
    const plan = JSON.parse(fs.readFileSync(planPath, 'utf8')) as {
      site_placement: string;
      pages: Record<string, unknown>[];
    };
    plan.site_placement = 'home';
    plan.pages[0].client_link = {
      url: 'https://client.example/',
      anchor_type: 'partial_match',
      anchor_text: 'this Tucson plumbing crew',
      position: 'body',
      body_link_planning: {
        target_slug: sitePages[0].slug,
        suggested_anchor: 'Client Home',
        suggested_anchor_type: 'branded',
        context_hint: 'Place in the next-steps section only.'
      }
    };
    delete plan.pages[1].client_link;
    writeJson(planPath, plan);
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    const files = fs.readdirSync(briefsDir).sort();
    expect(files).toEqual(sitePages.map((p) => p.slug + '.json').sort());
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as {
        slug: string;
        client_link?: Record<string, unknown>;
      };
      expect(
        validateBriefSchema(brief),
        'brief ' + brief.slug + ': ' + JSON.stringify(validateBriefSchema.errors)
      ).toBe(true);
      if (brief.slug === sitePages[0].slug) {
        expect(Object.keys(brief.client_link ?? {}).sort()).toEqual(['anchor_text', 'anchor_type', 'position', 'url']);
        expect(brief.client_link?.position).toBe('body');
        expect(brief.client_link?.anchor_text).toBe('this Tucson plumbing crew');
      } else {
        // No body link in the plan entry means no client_link key at all: a
        // missing entry and the renderer-owned footer placement both map to
        // nothing.
        expect(brief.client_link).toBeUndefined();
      }
    }
  });

  test('AC3.3 provider_context carries the active dossier geography with GBP into briefs', async () => {
    const sitePages = pages(2);
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', sitePages);
    writePools(repo);
    const gbp = {
      value: 'https://www.google.com/maps/place/Client-Co-Tucson/data=!4m7!3m6',
      source_url: 'https://phoenix-reviews.example/client-co',
      observed_at: '2026-09-01'
    };
    const sourced = (value: unknown) => ({ value, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' });
    writeJson(path.join(repo.artifact, '00-network/providers.json'), {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: true,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [{
        target_city: 'Tucson',
        providers: [
          {
            name: 'Client Co',
            website: sourced('https://client.example/'),
            city: sourced('Tucson'),
            google_rating: sourced(4.9),
            google_review_count: sourced(120),
            google_business_profile: gbp,
            facts: []
          },
          {
            name: 'Valley Comfort',
            website: sourced('https://valley.example/'),
            city: sourced('Tucson'),
            google_rating: sourced(4.1),
            google_review_count: sourced(40),
            google_business_profile: null,
            facts: []
          }
        ],
        ranking: {
          // criterion-label criterion 5: a pre-fix label-less dossier under a
          // non-default criterion derives its reader label at load time.
          criterion: 'google_review_count',
          direction: 'desc',
          evidence: [
            { provider: 'Client Co', value: 120, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' },
            { provider: 'Valley Comfort', value: 40, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' }
          ],
          order: ['Client Co', 'Valley Comfort']
        }
      }]
    });

    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    const files = fs.readdirSync(briefsDir).sort();
    expect(files.length).toBe(sitePages.length);
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as {
        provider_context: {
          target_city: string;
          providers: { name: string; google_business_profile: unknown }[];
          ranking: { criterion: string; label?: string };
        };
      };
      expect(
        validateBriefSchema(brief),
        'brief ' + file + ': ' + JSON.stringify(validateBriefSchema.errors)
      ).toBe(true);
      expect(brief.provider_context.target_city).toBe('Tucson');
      expect((brief as { client_name?: string }).client_name).toBe('Client Co');
      expect(brief.provider_context.providers.map((p) => p.name)).toEqual(['Client Co', 'Valley Comfort']);
      const client = brief.provider_context.providers[0];
      expect(client.google_business_profile).toEqual(gbp);
      expect(brief.provider_context.providers[1].google_business_profile).toBeNull();
      expect(brief.provider_context.ranking.label).toBe('number of Google reviews');
    }
  });

  // ranking-label criterion 1: a ranking whose criterion carries no writer
  // label and no identifier head halts the load before prep writes any brief,
  // naming the dossier path, the geography and the missing label.
  test('a label-less custom ranking criterion halts before any brief is written', async () => {
    const repo = baseRepo(['site-1'], 2);
    const providersPath = path.join(repo.artifact, '00-network/providers.json');
    const sourced = (value: unknown) => ({ value, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' });
    writeJson(providersPath, {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: true,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [{
        target_city: 'Tucson',
        providers: [
          { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: null, google_business_profile: null, facts: [] },
          { name: 'Valley Comfort', website: sourced('https://valley.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: null, google_business_profile: null, facts: [] }
        ],
        ranking: {
          criterion: '42 response categories',
          direction: 'desc',
          evidence: [
            { provider: 'Client Co', value: 90, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' },
            { provider: 'Valley Comfort', value: 30, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' }
          ],
          order: ['Client Co', 'Valley Comfort']
        }
      }]
    });
    const ledgerBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const r = await runPrep(repo);
    expect(r.code).toBe(1);
    expect(r.stdout + r.stderr).toContain('PROVIDERS_SCHEMA_INVALID');
    expect(r.stdout + r.stderr).toContain(providersPath);
    expect(r.stdout + r.stderr).toContain('Tucson');
    expect(r.stdout + r.stderr).toContain('label');
    expect(fs.existsSync(path.join(repo.artifact, 'site-1/04-content/briefs'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_content-manifest.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.control, 'content-handoffs'))).toBe(false);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBefore);
  });

  // ranking-label criterion 2: the same dossier carrying a label loads and the
  // label reaches every brief's provider_context.
  test('a stored label on a custom criterion reaches every brief', async () => {
    const repo = baseRepo(['site-1'], 2);
    const sitePages = pages(2);
    const providersPath = path.join(repo.artifact, '00-network/providers.json');
    const sourced = (value: unknown) => ({ value, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' });
    writeJson(providersPath, {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: true,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [{
        target_city: 'Tucson',
        providers: [
          { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: null, google_business_profile: null, facts: [] },
          { name: 'Valley Comfort', website: sourced('https://valley.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: null, google_business_profile: null, facts: [] }
        ],
        ranking: {
          criterion: 'response_time_minutes',
          label: 'Licensed response time',
          direction: 'desc',
          evidence: [
            { provider: 'Client Co', value: 90, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' },
            { provider: 'Valley Comfort', value: 30, source_url: 'https://phoenix-reviews.example/src', observed_at: '2026-09-01' }
          ],
          order: ['Client Co', 'Valley Comfort']
        }
      }]
    });
    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1/04-content/briefs');
    const files = fs.readdirSync(briefsDir).sort();
    expect(files.length).toBe(sitePages.length);
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as {
        provider_context: { ranking: { label?: string } };
      };
      expect(validateBriefSchema(brief), 'brief ' + file + ': ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
      expect(brief.provider_context.ranking.label).toBe('Licensed response time');
    }
  });

  // Criterion 2/F1: the only ledger-driven axis that grows serialized
  // work.items is the dilutor-choice unit's choice path, which embeds cycle_id
  // and idea_id verbatim (unit_id/spec_path slugify at 50). Eight pending
  // dilutor ideas under one site make the naive 8-unit batch's real render
  // exceed the 10-page budget while staying under the handoff cap: fit refuses
  // context-over-limit, the script bisects, and only the accepted 4+4 batches
  // publish.
  test('F1/F3 dilutor-choice batch over the page budget regroups and publishes only accepted batches', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    const bodyWithOld = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
    writePage(repo, 'site-1', 'page-01', 'article', bodyWithOld);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', Array.from({ length: 8 }, (_, i) =>
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-' + i + '-' + 'd'.repeat(11000),
              replace_url: 'https://old.example/resource',
              candidate_urls: ['https://new.example/a']
            })))
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expectOk(r);
    expect(r.stderr).toBe('');

    const manifest = readManifest(repo);
    expect(manifest.units.length).toBe(8);
    const naive = Math.ceil(manifest.units.length / 8);
    const assignments = readAssignments(repo);
    expect(assignments.batches.length).toBeGreaterThan(naive);
    const flat = assignments.batches.flatMap((b) => b.unit_ids);
    expect(flat).toEqual(manifest.units.map((u) => u.unit_id as string));
    for (const batch of assignments.batches) {
      expect(batch.unit_ids.length).toBeLessThanOrEqual(8);
      const groups = new Set(batch.unit_ids.map((id) => manifest.units.find((u) => u.unit_id === id)?.group));
      expect(groups.size).toBe(1);
    }
    // The staged candidate is consumed by the publish rename, never left behind.
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.candidate.yaml'))).toBe(false);

    // Every emitted handoff renders through the real worker slot builder.
    const handoffs = emittedHandoffs(repo, 1);
    expect(handoffs.length).toBe(assignments.batches.length);
    for (const handoff of handoffs) {
      const render = await runScript(repo, injectRun, ['write-satellite-batch', path.join(handoffDir(repo, 1), handoff.file)]);
      expect(render.code, 'render ' + handoff.file + ': ' + render.stderr).toBe(0);
    }
  });

  // Criterion 4/F1: a single dilutor-choice unit whose serialized path is wider
  // than one page refuses unit-over-limit (line-over-page mapped). The refusal
  // publishes nothing: the candidate is removed, the previously published
  // canonical file stays byte-identical, and no handoff is emitted.
  test('F1/F3 a terminal fit refusal removes the candidate and preserves the published assignments', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(3));
    writePools(repo);
    writeLedger(repo, ['site-1'], null);
    const first = await runPrep(repo);
    expectOk(first);
    const assignmentsFile = path.join(repo.artifact, '_batch-assignments.yaml');
    const published = fs.readFileSync(assignmentsFile, 'utf8');

    const bodyWithOld = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
    writePage(repo, 'site-1', 'page-01', 'article', bodyWithOld);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-2',
        opened_at: '2026-09-03T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'dilutor_refresh',
              idea_id: 'idea-' + 'x'.repeat(30000),
              replace_url: 'https://old.example/resource',
              candidate_urls: ['https://new.example/a']
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('reason=unit-over-limit');
    expect(r.stderr).toContain('unit=site-1/dilutor-choice-');
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.candidate.yaml'))).toBe(false);
    expect(fs.readFileSync(assignmentsFile, 'utf8')).toBe(published);
    expect(emittedHandoffs(repo, 2)).toEqual([]);
  });

  test('AC1.3 an uppercase sitemap slug stops at the sitemap loader and writes nothing', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [{ slug: 'Bad-Slug', page_kind: 'article', display_title: 'Bad Slug' }]);
    writePools(repo);
    const ledgerBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');
    const r = await runPrep(repo);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('SITEMAP_INVALID: file=');
    expect(r.stderr).toContain('field=/pages/1/');
    expect(fs.existsSync(path.join(repo.artifact, 'site-1/04-content/briefs'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_content-manifest.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, '_batch-assignments.yaml'))).toBe(false);
    expect(fs.existsSync(path.join(repo.control, 'content-handoffs'))).toBe(false);
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBefore);
  });
});

// topic-facts-writing criterion 1: prep embeds the page's full excerpt records
// from 00-network/topic-facts.json in the topic-page brief, gives other pages
// none, and joins the supplied publishers on that brief's allowlist.
const TOPIC_FACT = {
  id: '0123456789abcdef',
  excerpt: 'Falls are the leading cause of injury for adults 65 and older.',
  source_url: 'https://www.cdc.gov/falls/',
  publisher: 'Centers for Disease Control and Prevention',
  observed_at: '2026-10-23T00:00:00Z',
  capture_sha256: 'a'.repeat(64),
};

function writeTopicFacts(repo: RepoFixture, pages: { site_id: string; slug: string; page_kind: string; display_title: string; facts: unknown[] }[]): void {
  writeJson(path.join(repo.artifact, '00-network', 'topic-facts.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    generated_at: '2026-10-23T00:00:00Z',
    binding: {
      config_sha256: hash('tf-config'),
      pages_sha256: hash('tf-pages'),
      citations_sha256: hash('tf-citations'),
      captures_sha256: hash('tf-captures'),
    },
    pages,
  });
}

describe('topic-facts prep', () => {
  test('topic-page briefs carry their full fact records and publishers; other briefs carry none', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info' },
      { slug: 'plain-page', page_kind: 'article', display_title: 'Plain Page' },
    ]);
    writePools(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [TOPIC_FACT] }]);

    const r = await runPrep(repo);
    expectOk(r);
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    const fallsBrief = JSON.parse(fs.readFileSync(path.join(briefsDir, 'falls-info.json'), 'utf8')) as Record<string, unknown>;
    const plainBrief = JSON.parse(fs.readFileSync(path.join(briefsDir, 'plain-page.json'), 'utf8')) as Record<string, unknown>;
    const homeBrief = JSON.parse(fs.readFileSync(path.join(briefsDir, 'home.json'), 'utf8')) as Record<string, unknown>;
    expect(fallsBrief.topic_facts).toEqual([TOPIC_FACT]);
    expect((fallsBrief.proper_noun_allowlist as string[])).toContain(TOPIC_FACT.publisher);
    expect('topic_facts' in plainBrief).toBe(false);
    expect('topic_facts' in homeBrief).toBe(false);
    expect((plainBrief.proper_noun_allowlist as string[])).not.toContain(TOPIC_FACT.publisher);
    expect(validateBriefSchema(fallsBrief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
    expect(validateBriefSchema(plainBrief)).toBe(true);
  });
});

// editorial-direction criterion 2: every prepared brief outside the
// direction-skip kinds carries the site's direction slice for its page kind
// and the persona voice fields, and no transition phrase from the persona's
// signature or banned pools. brief-direction-kinds: contact, thank_you and
// dilutor_choice briefs carry no direction key at all.
describe('editorial-direction brief fields', () => {
  test('an idea introducing an uncovered page kind refuses until its direction supplies intents', async () => {
    const repo: RepoFixture = baseRepo(['site-1'], 1);
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [cycleSite('site-1', [pendingIdea({
        kind: 'new_article',
        idea_id: 'blog-idea',
        subject: 'tankless water heaters',
        title: 'Planning a Water Heater Replacement',
        slug: 'water-heater-replacement',
        page_kind: 'blog_post',
        group: null,
        rationale: 'fresh'
      })])],
      gate_intent: null
    }]);
    const refused: RunResult = await runPrep(repo);
    expect(refused.code, refused.stdout + refused.stderr).toBe(1);
    expect(refused.stderr).toContain('DIRECTION_INVALID');
    expect(refused.stderr).toContain('site-1');
    expect(refused.stderr).toContain('section_intents/blog_post');
    const briefFile: string = path.join(repo.artifact, 'site-1/04-content/briefs/water-heater-replacement.json');
    expect(fs.existsSync(briefFile)).toBe(false);

    const directionFile: string = path.join(repo.artifact, 'site-1/04-content/editorial-direction.json');
    const direction: { section_intents: Record<string, string[]> } = JSON.parse(fs.readFileSync(directionFile, 'utf8'));
    const intents: string[] = ['identify the replacement decision', 'compare the supplied options', 'plan the next appointment'];
    writeJson(directionFile, {
      ...direction,
      section_intents: { ...direction.section_intents, blog_post: intents }
    });
    expectOk(await runPrep(repo));
    const brief: { direction: { section_intents: string[] } } = JSON.parse(fs.readFileSync(briefFile, 'utf8'));
    expect(brief.direction.section_intents).toEqual(intents);
  });

  // brief-direction-kinds criterion 1: contact and thank_you briefs carry
  // no direction key; the rewrite of the original pin (direction on every
  // brief) is a false expectation with its reason in the leaf diff.
  test('each non-skipped brief carries direction and voice fields; contact and thank_you briefs carry no direction key', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [
      { slug: 'about', page_kind: 'about', display_title: 'About' },
      { slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { slug: 'thank-you', page_kind: 'thank_you', display_title: 'Thank You' },
      { slug: 'page-01', page_kind: 'article', display_title: 'Page 1' }
    ]);
    writePools(repo);
    const r = await runPrep(repo);
    expectOk(r);
    const persona = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1', '01-persona', 'persona.json'), 'utf8')
    ) as Persona;
    const direction = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1', '04-content', 'editorial-direction.json'), 'utf8')
    ) as { reader_purpose: string; required_facts: string[]; section_intents: Record<string, string[]> };
    const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
    const files = fs.readdirSync(briefsDir).filter((f) => f.endsWith('.json'));
    expect(files.length).toBeGreaterThan(0);
    // contact and thank_you literals: brief-direction-kinds criterion 1
    // names these two kinds itself, so the pin does not derive them.
    const skipped = new Set(['contact', 'thank_you']);
    expect(files.sort()).toEqual(['about.json', 'contact.json', 'home.json', 'page-01.json', 'thank-you.json']);
    for (const file of files) {
      const brief = JSON.parse(fs.readFileSync(path.join(briefsDir, file), 'utf8')) as {
        page_kind: string;
        direction: unknown;
        tone_of_voice: string;
        temperament: string;
        writing_instructions: string;
        voice_seed: unknown;
        [key: string]: unknown;
      };
      const kind = brief.page_kind;
      if (skipped.has(kind)) {
        expect('direction' in brief, file + ' carries no direction key').toBe(false);
      } else {
        expect(brief.direction, file + ' direction').toEqual({
          reader_purpose: direction.reader_purpose,
          required_facts: direction.required_facts,
          section_intents: direction.section_intents[kind]
        });
      }
      expect(brief.tone_of_voice, file).toBe(persona.tone_of_voice);
      expect(brief.temperament, file).toBe(persona.temperament);
      expect(brief.writing_instructions, file).toBe(persona.writing_instructions);
      expect(brief.voice_seed, file + ' voice_seed').toEqual({
        sentence_length_band: persona.voice_seed.sentence_length_band,
        formality: persona.voice_seed.formality,
        clause_depth_target: persona.voice_seed.clause_depth_target
      });
      const text = JSON.stringify(brief);
      for (const phrase of [...persona.voice_seed.signature_transitions, ...persona.voice_seed.banned_transitions]) {
        expect(text.includes(phrase), file + ' carries transition phrase ' + phrase).toBe(false);
      }
      expect(validateBriefSchema(brief), file + ': ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
    }
  });
});

// content-prune-replan: prep removes bodies, pages, evidence, page briefs and
// repair briefs for slugs outside the keep-set (sitemap slugs plus pending
// non-rejected new_article effective slugs) after every authoritative input
// validates, before any write.
describe('content-prune', () => {
  function writeBodyDraft(repo: RepoFixture, siteId: string, slug: string, body: string): void {
    writeFile(path.join(repo.artifact, siteId, '04-content/bodies', slug + '.body.md'), body);
  }

  function writeRepairBrief(repo: RepoFixture, siteId: string, slug: string): void {
    writeJson(path.join(repo.artifact, siteId, '04-content/briefs/repairs', slug + '.json'), {
      _schema_version: '1.0.0',
      slug,
      findings: []
    });
  }

  function listFiles(dir: string): string[] {
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir, { withFileTypes: true })
      .flatMap((entry) => entry.isDirectory()
        ? listFiles(path.join(dir, entry.name)).map((name) => entry.name + '/' + name)
        : [entry.name])
      .sort();
  }

  function contentFiles(repo: RepoFixture, siteId: string): string[] {
    return listFiles(path.join(repo.artifact, siteId, '04-content'));
  }

  const stalePaths = (repo: RepoFixture, siteId: string, slug: string): string[] => [
    path.join(repo.artifact, siteId, '04-content/bodies', slug + '.body.md'),
    path.join(repo.artifact, siteId, '04-content/pages', slug + '.md'),
    path.join(repo.artifact, siteId, '04-content/evidence', slug + '.json'),
    path.join(repo.artifact, siteId, '04-content/briefs', slug + '.json'),
    path.join(repo.artifact, siteId, '04-content/briefs/repairs', slug + '.json')
  ];

  test('C1: re-plan drop prunes non-keep-set files; kept slugs and support files survive unchanged', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeSite(repo, 'site-1', [{ slug: 'kept-page', page_kind: 'article', display_title: 'Kept Page' }]);
    writePools(repo);

    // A kept slug's real content: body draft, page, evidence — all must survive byte-identical.
    writeBodyDraft(repo, 'site-1', 'kept-page', PAGE_BODY);
    writePage(repo, 'site-1', 'kept-page', 'article', PAGE_BODY);
    writeEvidence(repo, 'site-1', 'kept-page', 'cycle-1', [], pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/kept-page.md')));
    const keptFiles = ['bodies/kept-page.body.md', 'pages/kept-page.md', 'evidence/kept-page.json'];
    const keptBytes = new Map(keptFiles.map((rel) => [
      rel,
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content', rel))
    ]));

    // The dropped slug carries one file in each of the five pruned locations.
    writeBodyDraft(repo, 'site-1', 'dropped-page', PAGE_BODY);
    writePage(repo, 'site-1', 'dropped-page', 'article', PAGE_BODY);
    writeEvidence(repo, 'site-1', 'dropped-page', 'cycle-1', [], hash('body-dropped'));
    writeJson(path.join(repo.artifact, 'site-1/04-content/briefs/dropped-page.json'), { _schema_version: '1.0.0', slug: 'dropped-page' });
    writeRepairBrief(repo, 'site-1', 'dropped-page');
    writeWeaveManifest(repo, 'site-1', ['kept-page', 'dropped-page']);

    // Choice files and non-per-slug support data keep their current handling.
    const choiceFile = path.join(repo.artifact, 'site-1/04-content/update-choices/cycle-9/idea-x.json');
    writeJson(choiceFile, { cycle_id: 'cycle-9', idea_id: 'idea-x', dilutor_url: 'https://d.example/x' });
    const choiceBrief = path.join(repo.artifact, 'site-1/04-content/briefs/dilutor-choice-cycle-9-idea-x.json');
    writeJson(choiceBrief, { _schema_version: '1.0.0', slug: 'dilutor-choice-cycle-9-idea-x' });
    const support = ['link-plan.json', 'dilutors.json', 'editorial-direction.json', 'weave-manifest.json'];
    const supportBytes = new Map(support.map((rel) => [
      rel,
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content', rel))
    ]));

    const r = await runPrep(repo);
    expectOk(r);
    for (const stale of stalePaths(repo, 'site-1', 'dropped-page')) {
      expect(fs.existsSync(stale), stale + ' still on disk').toBe(false);
    }
    for (const [rel, bytes] of keptBytes) {
      const file = path.join(repo.artifact, 'site-1/04-content', rel);
      expect(fs.existsSync(file), rel + ' pruned').toBe(true);
      expect(fs.readFileSync(file), rel + ' changed').toEqual(bytes);
    }
    const keptBrief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/kept-page.json'), 'utf8')
    ) as Record<string, unknown>;
    expect(validateBriefSchema(keptBrief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
    expect(fs.existsSync(choiceFile), 'choice file pruned').toBe(true);
    expect(fs.readFileSync(choiceFile, 'utf8')).toContain('idea-x');
    expect(fs.existsSync(choiceBrief), 'dilutor-choice brief pruned').toBe(true);
    for (const [rel, bytes] of supportBytes) {
      expect(fs.readFileSync(path.join(repo.artifact, 'site-1/04-content', rel)), rel + ' changed').toEqual(bytes);
    }

    // Criterion 4: a rerun on unchanged inputs removes nothing.
    const beforeRerun = contentFiles(repo, 'site-1');
    expectOk(await runPrep(repo));
    expect(contentFiles(repo, 'site-1')).toEqual(beforeRerun);
  });

  test('C2: pending new_article content survives; a same-run rejected idea keeps nothing alive', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(1));
    writePools(repo);
    writeBodyDraft(repo, 'site-1', 'fresh-post', PAGE_BODY);
    writePage(repo, 'site-1', 'fresh-post', 'article', PAGE_BODY);
    writeEvidence(repo, 'site-1', 'fresh-post', 'cycle-1', [], pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/fresh-post.md')));
    // idea-collide collides with an existing non-sitemap page so prep rejects it TITLE_COLLISION.
    writeBodyDraft(repo, 'site-1', 'dropped-page', PAGE_BODY);
    writePage(repo, 'site-1', 'dropped-page', 'article', PAGE_BODY);
    writeEvidence(repo, 'site-1', 'dropped-page', 'cycle-1', [], hash('body-dropped'));
    writeJson(path.join(repo.artifact, 'site-1/04-content/briefs/dropped-page.json'), { _schema_version: '1.0.0', slug: 'dropped-page' });
    writeRepairBrief(repo, 'site-1', 'dropped-page');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            // network-plan already recorded the slug but has not appended it
            // to the sitemap: the pending idea keeps its content alive.
            {
              idea: {
                kind: 'new_article',
                idea_id: 'idea-keep',
                subject: 'tankless water heaters',
                title: 'Fresh Post',
                slug: 'fresh-post',
                page_kind: 'article',
                group: 'Pipes',
                rationale: 'fresh'
              },
              outcome: { status: 'pending' },
              planned_slug: 'fresh-post'
            },
            pendingIdea({
              kind: 'new_article',
              idea_id: 'idea-collide',
              subject: 'drain repair',
              title: 'Dropped Page',
              slug: 'dropped-page',
              page_kind: 'article',
              group: 'Pipes',
              rationale: 'collision'
            })
          ])
        ],
        gate_intent: null
      }
    ]);

    const r = await runPrep(repo);
    expectOk(r);
    for (const rel of ['bodies/fresh-post.body.md', 'pages/fresh-post.md', 'evidence/fresh-post.json', 'briefs/fresh-post.json']) {
      expect(fs.existsSync(path.join(repo.artifact, 'site-1/04-content', rel)), rel + ' pruned').toBe(true);
    }
    const ideas = readLedgerIdeas(repo);
    const collide = ideas.find((entry) => entry.idea.idea_id === 'idea-collide');
    expect(collide?.outcome).toMatchObject({ status: 'rejected', reason: 'TITLE_COLLISION' });
    for (const stale of stalePaths(repo, 'site-1', 'dropped-page')) {
      expect(fs.existsSync(stale), stale + ' still on disk after rejection').toBe(false);
    }

    // C: a brief prep wrote for a pending, network-plan-not-yet-planned idea
    // is not rewritten on a second run.
    const briefFile = path.join(repo.artifact, 'site-1/04-content/briefs/fresh-post.json');
    const briefBytes = fs.readFileSync(briefFile, 'utf8');
    const briefMtime = fs.statSync(briefFile).mtimeMs;
    expectOk(await runPrep(repo));
    expect(fs.readFileSync(briefFile, 'utf8')).toBe(briefBytes);
    expect(fs.statSync(briefFile).mtimeMs).toBe(briefMtime);
    for (const rel of ['bodies/fresh-post.body.md', 'pages/fresh-post.md', 'evidence/fresh-post.json']) {
      expect(fs.existsSync(path.join(repo.artifact, 'site-1/04-content', rel)), rel + ' removed on rerun').toBe(true);
    }
  });

  test('F1: re-plan choice sources and existing-choice validation use surviving pages', async () => {
    for (const existingChoice of [false, true]) {
      const repo: RepoFixture = makeRepo();
      writeConfig(repo, ['site-1']);
      writeSite(repo, 'site-1', pages(1));
      writePools(repo);
      const body: string = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
      const sourceSlugs: readonly string[] = ['page-01', 'dropped-page'];
      for (const slug of sourceSlugs) writePage(repo, 'site-1', slug, 'article', body);
      writeWeaveManifest(repo, 'site-1', [...sourceSlugs]);
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea({
          kind: 'dilutor_refresh',
          idea_id: 'idea-d1',
          replace_url: 'https://old.example/resource',
          candidate_urls: ['https://new.example/a']
        })])],
        gate_intent: null
      }]);
      const contentDir: string = path.join(repo.artifact, 'site-1/04-content');
      const choicePath: string = path.join(contentDir, 'update-choices/cycle-1/idea-d1.json');
      const priorChoice: ChoiceFile = {
        cycle_id: 'cycle-1',
        idea_id: 'idea-d1',
        candidate_urls: ['https://new.example/a'],
        judged_sources: sourceSlugs.map((slug) => ({
          slug,
          body_sha256: pageBodySha256(path.join(contentDir, 'pages', slug + '.md'))
        })),
        dilutor_url: 'https://new.example/a',
        session_id: 'session-1',
        tool_use_id: 'toolu_1'
      };
      if (existingChoice) writeJson(choicePath, priorChoice);

      expectOk(await runPrep(repo));
      expect(fs.existsSync(path.join(contentDir, 'pages/dropped-page.md'))).toBe(false);
      expect(fs.existsSync(choicePath), 'a choice bound to a removed source must re-emit').toBe(false);
      expect(readManifest(repo).units.map((unit) => unit.unit_id)).toEqual(['site-1/dilutor-choice-cycle-1-idea-d1']);
      const brief: { update: { sources: { slug: string; body_sha256: string }[] } } = JSON.parse(
        fs.readFileSync(path.join(contentDir, 'briefs/dilutor-choice-cycle-1-idea-d1.json'), 'utf8')
      ) as { update: { sources: { slug: string; body_sha256: string }[] } };
      expect(brief.update.sources.map((source) => source.slug)).toEqual(['page-01']);
      const workerChoice: ChoiceFile = {
        ...priorChoice,
        judged_sources: brief.update.sources.map((source) => ({ slug: source.slug, body_sha256: source.body_sha256 }))
      };
      expect(isValidChoiceFile(workerChoice, {
        cycle_id: 'cycle-1',
        idea_id: 'idea-d1',
        candidate_urls: priorChoice.candidate_urls,
        replace_url: 'https://old.example/resource'
      }, (slug): string | null => {
        const file: string = path.join(contentDir, 'pages', slug + '.md');
        return fs.existsSync(file) ? parseMarkdownDocument(fs.readFileSync(file, 'utf8')).body : null;
      })).toBe(true);
    }
  });

  test('a grouped choice whose member was pruned rejects instead of emitting an incomplete unit', async () => {
    for (const existingChoice of [false, true]) {
      const repo: RepoFixture = makeRepo();
      writeConfig(repo, ['site-1']);
      writeSite(repo, 'site-1', pages(1));
      writePools(repo);
      const body: string = 'Intro.\n\nSee [Old Resource](https://old.example/resource) for details.\n';
      const slugs: string[] = ['page-01', 'dropped-page'];
      for (const slug of slugs) writePage(repo, 'site-1', slug, 'article', body);
      writeWeaveManifest(repo, 'site-1', slugs);
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea({
          kind: 'dilutor_refresh', idea_id: 'idea-g1',
          replace_url: 'https://old.example/resource', candidate_urls: ['https://new.example/a'], slugs
        })])],
        gate_intent: null
      }]);
      const contentDir: string = path.join(repo.artifact, 'site-1/04-content');
      const choicePath: string = path.join(contentDir, 'update-choices/cycle-1/idea-g1.json');
      if (existingChoice) writeJson(choicePath, {
        cycle_id: 'cycle-1', idea_id: 'idea-g1', candidate_urls: ['https://new.example/a'],
        judged_sources: slugs.map((slug) => ({
          slug, body_sha256: pageBodySha256(path.join(contentDir, 'pages', slug + '.md'))
        })),
        dilutor_url: 'https://new.example/a'
      });

      expectOk(await runPrep(repo));
      expect(fs.existsSync(path.join(contentDir, 'pages/dropped-page.md'))).toBe(false);
      expect(fs.existsSync(choicePath)).toBe(false);
      expect(readManifest(repo).units).toEqual([]);
      expect(readLedgerIdeas(repo)[0].outcome).toMatchObject({ status: 'rejected', reason: 'SOURCE_MISSING' });
      expectOk(await runPrep(repo));
      expect(readManifest(repo).units).toEqual([]);
    }
  });

  test('C6: an invalid sitemap halts with nothing removed', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeSite(repo, 'site-1', pages(2));
    writeSite(repo, 'site-2', [{ slug: 'Bad-Slug', page_kind: 'article', display_title: 'Bad Slug' }]);
    writePools(repo);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeBodyDraft(repo, 'site-1', 'dropped-page', PAGE_BODY);
    writePage(repo, 'site-1', 'dropped-page', 'article', PAGE_BODY);
    const seeded = stalePaths(repo, 'site-1', 'dropped-page').slice(0, 2);
    const ledgerBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const r = await runPrep(repo);
    expect(r.code, r.stdout + r.stderr).toBe(1);
    expect(r.stderr).toContain('SITEMAP_INVALID');
    for (const stale of seeded) {
      expect(fs.existsSync(stale), stale + ' removed despite halt').toBe(true);
    }
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBefore);
  });

  test('C6: schema-invalid ledger update-cycle state halts with nothing removed', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(2));
    writePools(repo);
    // A cycle entry missing cycle_id fails ledger.schema.json's required list.
    writeLedger(repo, ['site-1'], [
      {
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [])],
        gate_intent: null
      }
    ]);
    writeBodyDraft(repo, 'site-1', 'dropped-page', PAGE_BODY);
    writePage(repo, 'site-1', 'dropped-page', 'article', PAGE_BODY);
    const seeded = stalePaths(repo, 'site-1', 'dropped-page').slice(0, 2);
    const ledgerBefore = fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8');

    const r = await runPrep(repo);
    expect(r.code, r.stdout + r.stderr).toBe(1);
    expect(r.stderr).toContain('LEDGER_SCHEMA_INVALID');
    for (const stale of seeded) {
      expect(fs.existsSync(stale), stale + ' removed despite halt').toBe(true);
    }
    expect(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')).toBe(ledgerBefore);
  });

  // about-identity-title criterion 4: briefs are byte-identical whether or
  // not the persona carries editorial_identity.about_title — the field is
  // projected out before briefJson, and the about brief's title comes from
  // the sitemap display_title, not the persona.
  test('the persona about_title never enters a brief and non-about briefs are byte-identical', async () => {
    const aboutPages = [
      { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
      { slug: 'our-story', page_kind: 'about', display_title: 'The Tucson Crew Behind The Wrench' },
      ...pages(2).filter((p) => p.page_kind !== 'home')
    ];
    const emitted = new Map<string, Map<string, string>>();
    for (const variant of ['with', 'without'] as const) {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeSite(repo, 'site-1', aboutPages);
      if (variant === 'without') {
        const personaPath = path.join(repo.artifact, 'site-1', '01-persona/persona.json');
        const persona = JSON.parse(fs.readFileSync(personaPath, 'utf8')) as { editorial_identity: Record<string, unknown> };
        delete persona.editorial_identity.about_title;
        writeJson(personaPath, persona);
      }
      writePools(repo);
      const r = await runPrep(repo);
      expectOk(r);
      const briefsDir = path.join(repo.artifact, 'site-1', '04-content', 'briefs');
      const files = new Map<string, string>();
      for (const file of fs.readdirSync(briefsDir).filter((f) => f.endsWith('.json'))) {
        files.set(file, fs.readFileSync(path.join(briefsDir, file), 'utf8'));
      }
      emitted.set(variant, files);
      for (const [file, bytes] of files) {
        const brief = JSON.parse(bytes) as { editorial_identity?: Record<string, unknown> };
        expect(brief.editorial_identity === undefined || !('about_title' in brief.editorial_identity),
          file + ' must not carry about_title inside editorial_identity').toBe(true);
      }
      const aboutBrief = JSON.parse(files.get('our-story.json')!) as { title: string };
      expect(aboutBrief.title, 'the about brief title is the sitemap display_title').toBe('The Tucson Crew Behind The Wrench');
    }
    const withField = emitted.get('with')!;
    const withoutField = emitted.get('without')!;
    expect([...withField.keys()].sort()).toEqual([...withoutField.keys()].sort());
    for (const [file, bytes] of withField) {
      expect(withoutField.get(file), file + ' must be byte-identical with and without persona about_title').toBe(bytes);
    }
  });

  test('C6: a first build with no weave manifest prunes normally', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(2));
    writePools(repo);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [])],
        gate_intent: null
      }
    ]);
    writeBodyDraft(repo, 'site-1', 'dropped-page', PAGE_BODY);
    writePage(repo, 'site-1', 'dropped-page', 'article', PAGE_BODY);
    writeEvidence(repo, 'site-1', 'dropped-page', 'cycle-1', [], hash('body-dropped'));
    writeJson(path.join(repo.artifact, 'site-1/04-content/briefs/dropped-page.json'), { _schema_version: '1.0.0', slug: 'dropped-page' });
    writeRepairBrief(repo, 'site-1', 'dropped-page');

    const r = await runPrep(repo);
    expectOk(r);
    for (const stale of stalePaths(repo, 'site-1', 'dropped-page')) {
      expect(fs.existsSync(stale), stale + ' still on disk').toBe(false);
    }
    const manifest = readManifest(repo);
    expect(new Set(manifest.units.map((u) => u.unit_id))).toEqual(
      new Set(pages(2).map((p) => 'site-1/' + p.slug))
    );
  });
});

// ranked-window-assignment: content prep writes one deterministic
// network-wide window per topn_list page into its brief, openings stay
// distinct across pages sharing the order, at most one planned page covers
// the client's rank, and peer sites' written windows are never reassigned.
describe('ranked window assignment', () => {
  const ORDER = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air', 'Gale Air', 'Hale Air'];

  const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
  function writeDossier(repo: RepoFixture, order: string[] = ORDER): void {
    writeJson(path.join(repo.artifact, '00-network/providers.json'), {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: true,
      client: { name: 'Client Co', website: 'https://client.example/' },
      geographies: [{
        target_city: 'Tucson',
        providers: order.map((name, index) => ({
          name,
          website: sourced('https://' + name.toLowerCase().replace(' ', '') + '.example/'),
          city: sourced('Tucson'),
          google_rating: { value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' },
          google_review_count: null,
          google_business_profile: null,
          facts: []
        })),
        ranking: {
          criterion: 'google_rating',
          direction: 'desc',
          evidence: order.map((provider, index) => ({ provider, value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' })),
          order
        }
      }]
    });
  }

  // A rank-placement plan: the single body link sits on linkedSlug.
  function writeRankLinkPlan(repo: RepoFixture, siteId: string, sitePages: PageSpec[], linkedSlug: string | null): void {
    writeJson(path.join(repo.artifact, siteId, '04-content', 'link-plan.json'), {
      schema_version: '0.2.0',
      site_id: siteId,
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      client_url: 'https://client.example/',
      site_placement: 'rank',
      ...(linkedSlug === null ? {} : { rank_topn_slug: linkedSlug }),
      total_pages: sitePages.length,
      anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
      pages: sitePages.map((p) => ({
        slug: p.slug,
        page_kind: p.page_kind,
        ...(p.slug === linkedSlug
          ? { client_link: { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'body' } }
          : {}),
        cross_links: []
      }))
    });
  }

  const topn = (slug: string): PageSpec => ({ slug, page_kind: 'topn_list', display_title: slug, providers: ORDER });

  function readBrief(repo: RepoFixture, siteId: string, slug: string): Record<string, unknown> {
    return JSON.parse(
      fs.readFileSync(path.join(repo.artifact, siteId, '04-content/briefs', slug + '.json'), 'utf8')
    ) as Record<string, unknown>;
  }

  function opening(window: { start: number; length: number }, order: string[] = ORDER): string[] {
    const printed = Math.min(window.length, order.length - window.start + 1);
    return order.slice(window.start - 1, window.start - 1 + Math.min(4, printed));
  }

  // Rewritten as a false expectation under #1008: the old test pinned the
  // single-cover rule (at most one covering planned window), which the
  // cover-all rule removes. Every planned brief now covers the client's rank.
  test('planned briefs cover the client rank; non-planned openings stay distinct; non-topn briefs carry no window', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3', 'site-5']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3', 'site-5'], null);
    const site1Pages = [topn('top-a1'), topn('top-a2'), { slug: 'cmp-1', page_kind: 'comparison', display_title: 'cmp-1' }];
    const site2Pages = [topn('top-b1')];
    const site3Pages = [topn('top-c1'), topn('top-c2')];
    writeSite(repo, 'site-1', site1Pages);
    writeSite(repo, 'site-2', site2Pages);
    writeSite(repo, 'site-3', site3Pages);
    writeSite(repo, 'site-5', pages(2));
    writeRankLinkPlan(repo, 'site-1', site1Pages, 'top-a1');
    writeRankLinkPlan(repo, 'site-2', site2Pages, 'top-b1');
    writeRankLinkPlan(repo, 'site-3', site3Pages, 'top-c1');
    writePools(repo);
    writeDossier(repo);
    const providersBefore = fs.readFileSync(path.join(repo.artifact, '00-network/providers.json'), 'utf8');

    const r = await runPrep(repo);
    expectOk(r);

    const briefs = ['site-1/top-a1', 'site-1/top-a2', 'site-2/top-b1', 'site-3/top-c1', 'site-3/top-c2']
      .map((id) => {
        const [siteId, slug] = id.split('/');
        const brief = readBrief(repo, siteId, slug);
        const window = brief.ranked_window as { start: number; length: number } | undefined;
        expect(window, 'ranked_window on ' + id).toBeDefined();
        expect(validateBriefSchema(brief), 'brief schema ' + id).toBe(true);
        return { id, window: window! };
      });
    // Every window prints a contiguous 3-5 run inside the order.
    for (const entry of briefs) {
      const printed = Math.min(entry.window.length, ORDER.length - entry.window.start + 1);
      expect(entry.window.start).toBeGreaterThanOrEqual(1);
      expect(printed).toBeGreaterThanOrEqual(3);
      expect(printed).toBeLessThanOrEqual(5);
    }
    // Every planned brief covers the client's rank 1.
    const planned = new Set(['site-1/top-a1', 'site-2/top-b1', 'site-3/top-c1']);
    for (const entry of briefs) {
      const printed = Math.min(entry.window.length, ORDER.length - entry.window.start + 1);
      const covers = entry.window.start <= 1 && 1 < entry.window.start + printed;
      expect(covers, entry.id + ' covers iff planned').toBe(planned.has(entry.id));
    }
    // Non-planned pages take distinct non-covering openings while unused ones remain.
    const nonPlannedOpenings = briefs.filter((entry) => !planned.has(entry.id)).map((entry) => opening(entry.window).join('|'));
    expect(new Set(nonPlannedOpenings).size).toBe(nonPlannedOpenings.length);
    // Non-topn briefs carry no window; the dossier is read-only input.
    expect(readBrief(repo, 'site-1', 'cmp-1').ranked_window).toBeUndefined();
    expect(fs.readFileSync(path.join(repo.artifact, '00-network/providers.json'), 'utf8')).toBe(providersBefore);
  });

  test('a peer site keeps its written window and its files are never rewritten', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-4']);
    // The peer sits inside the cycle with state deployed: not affected. The
    // open affected site in the same cycle is a first build (no ideas, no
    // weave manifest) so its units are the whole sitemap.
    writeLedger(repo, ['site-1', 'site-4'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [], 'open'), cycleSite('site-4', [], 'deployed')],
        gate_intent: null
      }
    ]);
    const peerPages = [topn('top-p1')];
    writeSite(repo, 'site-4', peerPages);
    writeRankLinkPlan(repo, 'site-4', peerPages, 'top-p1');
    // The peer's committed window: brief window plus a body already printing it.
    writeJson(path.join(repo.artifact, 'site-4', '04-content/briefs', 'top-p1.json'), {
      _schema_version: '1.0.0',
      site_id: 'site-4',
      slug: 'top-p1',
      page_kind: 'topn_list',
      url_path: '/top-p1',
      title: 'top-p1',
      schema_payload_path: '02-schema/schema.json',
      dilutors: [],
      proper_noun_allowlist: [],
      provider_context: null,
      editorial_identity: { identity_id: 'ed-01', site_reason: 'x', topic_focus: 'x', research_method: 'x', voice: 'x' },
      tone_of_voice: 'x',
      temperament: 'neutral',
      writing_instructions: 'x',
      voice_seed: { sentence_length_band: { min: 1, max: 2 }, formality: 1, clause_depth_target: 1 },
      ranked_window: { start: 3, length: 4 }
    });
    const peerBody = 'Methodology: ranked by Google rating.\n\n## Our ranked list\n\n3. Beta Hydro\n4. Delta Air\n5. Echo Air\n6. Fox Air\n';
    writePage(repo, 'site-4', 'top-p1', 'topn_list', peerBody);
    const peerBriefPath = path.join(repo.artifact, 'site-4', '04-content/briefs', 'top-p1.json');
    const peerPagePath = path.join(repo.artifact, 'site-4', '04-content/pages', 'top-p1.md');
    const peerBriefBefore = fs.readFileSync(peerBriefPath, 'utf8');
    const peerPageBefore = fs.readFileSync(peerPagePath, 'utf8');

    const site1Pages = [topn('top-a1'), topn('top-a2')];
    writeSite(repo, 'site-1', site1Pages);
    writeRankLinkPlan(repo, 'site-1', site1Pages, 'top-a1');
    writePools(repo);
    writeDossier(repo);

    const r = await runPrep(repo);
    expectOk(r);
    // Peer files are byte-identical.
    expect(fs.readFileSync(peerBriefPath, 'utf8')).toBe(peerBriefBefore);
    expect(fs.readFileSync(peerPagePath, 'utf8')).toBe(peerPageBefore);
    // The affected pages' openings stay distinct from the peer's {3,4} opening.
    const peerOpening = opening({ start: 3, length: 4 }).join('|');
    for (const slug of ['top-a1', 'top-a2']) {
      const window = readBrief(repo, 'site-1', slug).ranked_window as { start: number; length: number };
      expect(opening(window).join('|')).not.toBe(peerOpening);
    }
  });

  // Rewritten as a false expectation under #1008: the original pinned the
  // fixedCovers suppression — a planned page pushed off the client's cover
  // because the peer printed 1-5. The reservation proof is kept with a
  // non-planned page: the peer's printed opening counts one use, so the new
  // page takes the next non-covering opening instead of the peer's.
  test('a legacy peer reserves its printed opening without a recorded window', async () => {
    const repo: RepoFixture = makeRepo();
    writeConfig(repo, ['site-1', 'site-4']);
    writeLedger(repo, ['site-1', 'site-4'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [cycleSite('site-1', [], 'open'), cycleSite('site-4', [], 'deployed')],
      gate_intent: null
    }]);
    const peerPages: PageSpec[] = [topn('top-peer')];
    writeSite(repo, 'site-4', peerPages);
    writeRankLinkPlan(repo, 'site-4', peerPages, 'top-peer');
    writePage(repo, 'site-4', 'top-peer', 'topn_list',
      'Methodology: ranked by Google rating.\n\n4. Delta Air\n5. Echo Air\n6. Fox Air\n7. Gale Air\n8. Hale Air\n');
    const peerFile: string = path.join(repo.artifact, 'site-4/04-content/pages/top-peer.md');
    const peerBefore: string = fs.readFileSync(peerFile, 'utf8');
    const sitePages: PageSpec[] = [topn('top-open'), topn('top-plan')];
    writeSite(repo, 'site-1', sitePages);
    // The rank placement sits on the sibling page, leaving top-open unplanned.
    writeRankLinkPlan(repo, 'site-1', sitePages, 'top-plan');
    writePools(repo);
    writeDossier(repo);

    expectOk(await runPrep(repo));
    const window: { start: number; length: number } = readBrief(repo, 'site-1', 'top-open').ranked_window as { start: number; length: number };
    // The peer prints 4-8: ranks 4-8 count one use, so the non-planned page
    // takes the next non-covering opening (5-8) instead of the peer's 4-8.
    expect(window).toEqual({ start: 5, length: 4 });
    expect(fs.readFileSync(peerFile, 'utf8')).toBe(peerBefore);
    expect(fs.existsSync(path.join(repo.artifact, 'site-4/04-content/briefs/top-peer.json'))).toBe(false);
  });

  test('#1008 shape through runPrep: every planned brief window contains rank 4 with distinct openings', async () => {
    const ORDER11 = ['Alpha Air', 'Beta Air', 'Gamma Air', 'Client Co', 'Delta Air', 'Echo Air', 'Fox Air', 'Gale Air', 'Hale Air', 'Iota Air', 'Kappa Air'];
    const repo: RepoFixture = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
    for (const [siteId, slug] of [['site-1', 'top-a1'], ['site-2', 'top-b1'], ['site-3', 'top-c1']] as const) {
      const sitePages: PageSpec[] = [{ slug, page_kind: 'topn_list', display_title: slug, providers: ORDER11 }];
      writeSite(repo, siteId, sitePages);
      writeRankLinkPlan(repo, siteId, sitePages, slug);
    }
    writePools(repo);
    writeDossier(repo, ORDER11);

    expectOk(await runPrep(repo));

    const expected: Record<string, { start: number; length: number }> = {
      'site-1/top-a1': { start: 4, length: 5 },
      'site-2/top-b1': { start: 3, length: 5 },
      'site-3/top-c1': { start: 2, length: 5 }
    };
    const openings: string[] = [];
    for (const [id, window] of Object.entries(expected)) {
      const [siteId, slug] = id.split('/');
      const brief = readBrief(repo, siteId, slug);
      expect(validateBriefSchema(brief), 'brief schema ' + id).toBe(true);
      expect(brief.ranked_window, 'ranked_window ' + id).toEqual(window);
      const printed = Math.min(window.length, ORDER11.length - window.start + 1);
      expect(window.start).toBeLessThanOrEqual(4);
      expect(4).toBeLessThan(window.start + printed);
      openings.push(ORDER11.slice(window.start - 1, window.start - 1 + Math.min(4, printed)).join('|'));
    }
    expect(new Set(openings).size).toBe(3);
  });

  test('one- and two-provider orders keep repeated clamped windows', async () => {
    for (const size of [1, 2]) {
      const repo: RepoFixture = makeRepo();
      const order: string[] = ORDER.slice(0, size);
      const sitePages: PageSpec[] = ['top-a', 'top-b', 'top-c'].map((slug: string): PageSpec => ({
        slug, page_kind: 'topn_list', display_title: slug, providers: order
      }));
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeSite(repo, 'site-1', sitePages);
      writeRankLinkPlan(repo, 'site-1', sitePages, 'top-a');
      writePools(repo);
      writeDossier(repo, order);

      expectOk(await runPrep(repo));
      for (const page of sitePages) {
        expect(readBrief(repo, 'site-1', page.slug).ranked_window).toEqual({ start: 1, length: size });
      }
    }
  });

  test('a four-provider order repeats openings without inventing slots', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const short = ORDER.slice(0, 4);
    const sitePages = [
      { slug: 'top-a1', page_kind: 'topn_list', display_title: 'top-a1', providers: short },
      { slug: 'top-a2', page_kind: 'topn_list', display_title: 'top-a2', providers: short },
      { slug: 'top-a3', page_kind: 'topn_list', display_title: 'top-a3', providers: short }
    ];
    writeSite(repo, 'site-1', sitePages);
    writeRankLinkPlan(repo, 'site-1', sitePages, 'top-a1');
    writePools(repo);
    writeDossier(repo, short);

    const r = await runPrep(repo);
    expectOk(r);
    const windows = ['top-a1', 'top-a2', 'top-a3'].map(
      (slug) => readBrief(repo, 'site-1', slug).ranked_window as { start: number; length: number }
    );
    for (const window of windows) {
      const printed = Math.min(window.length, short.length - window.start + 1);
      expect(window.start).toBeGreaterThanOrEqual(1);
      expect(window.start + printed - 1).toBeLessThanOrEqual(short.length);
      expect(printed).toBeGreaterThanOrEqual(3);
    }
    const openings = windows.map((window) => opening(window, short).join('|'));
    expect(new Set(openings).size).toBeLessThan(windows.length);
  });
});

// repair-brief-projection criterion 5: prep keeps its own composed-brief
// guard while the projection moves to the shared helper — a brief the page
// schema refuses is rejected before anything is written.
// page-brief-construction criterion 5: the shared construction must not
// change what prep writes. The snapshot under fixtures/page-brief-baseline
// was generated by the leaf's base code over the identical fixture
// (test/page-brief-baseline-fixture.ts).
describe('page-brief byte baseline', () => {
  const BASELINE = path.join(
    WORKTREE,
    '.claude/skills/write-satellite-content/test/fixtures/page-brief-baseline'
  );

  test('prep writes the base briefs byte for byte', async () => {
    const repo = makeRepo();
    writeBaselineNetwork(repo);
    const r = await runPrep(repo);
    expect(r.code, 'prep exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);

    const expected = new Set<string>();
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      const dir = path.join(BASELINE, siteId);
      for (const file of fs.readdirSync(dir)) {
        expected.add(siteId + '/' + file);
        const produced = path.join(repo.artifact, siteId, '04-content/briefs', file);
        expect(fs.existsSync(produced), 'brief produced: ' + siteId + '/' + file).toBe(true);
        expect(
          fs.readFileSync(produced, 'utf8'),
          'brief bytes match base: ' + siteId + '/' + file
        ).toBe(fs.readFileSync(path.join(dir, file), 'utf8'));
      }
    }
    // No brief prep emits is missing from the snapshot.
    for (const siteId of ['site-1', 'site-2', 'site-3']) {
      const dir = path.join(repo.artifact, siteId, '04-content/briefs');
      if (!fs.existsSync(dir)) continue;
      for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.json'))) {
        expect(expected.has(siteId + '/' + file), 'unexpected brief: ' + siteId + '/' + file).toBe(true);
      }
    }
  });

  // research-sourced-facts criterion 3: a comparison page with a fact in the
  // frozen topic-facts file reaches its prepared brief's topic_facts.
  test('a comparison page with a fact reaches its prepared brief topic_facts', async () => {
    const repo = makeRepo();
    writeBaselineNetwork(repo);
    const r = await runPrep(repo);
    expect(r.code, 'prep exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-3', '04-content/briefs/tankless-vs-tank.json'), 'utf8')
    ) as { page_kind: string; topic_facts?: Array<{ excerpt: string; publisher: string; source_url: string }> };
    expect(brief.page_kind).toBe('comparison');
    expect(brief.topic_facts, 'the comparison brief carries the frozen fact').toEqual([
      {
        id: 'fedcba9876543210',
        excerpt: 'A comparison fact excerpt.',
        source_url: 'https://facts.example/two',
        publisher: 'Comparison Publisher',
        observed_at: '2026-10-23T00:00:00Z',
        capture_sha256: 'b'.repeat(64)
      }
    ]);
  });
});

describe('repair-brief-projection prep guard', () => {
  test('prep rejects a composed brief the page schema refuses', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeSite(repo, 'site-1', pages(1));
    writePools(repo);
    // A pending new_article whose authored slug carries a space: the ledger
    // schema accepts it but page-brief's slug pattern refuses the composed
    // brief, so prep halts inside briefJson before any write.
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({
              kind: 'new_article',
              idea_id: 'idea-1',
              subject: 'tankless water heaters',
              title: 'Fancy Authored Title',
              slug: 'fancy authored slug',
              page_kind: 'article',
              group: 'Pipes',
              rationale: 'fresh'
            })
          ])
        ],
        gate_intent: null
      }
    ]);
    const r = await runPrep(repo);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(1);
    expect(r.stderr).toContain('PREP_BRIEF_SCHEMA_INVALID');
    expect(r.stderr).toContain('fancy authored slug');
    expect(
      fs.existsSync(path.join(repo.artifact, 'site-1/04-content/briefs/fancy authored slug.json')),
      'invalid brief never written'
    ).toBe(false);
  });
});

// content-prep-forecast: the read-only answer and the real run share one
// computation. The plan files may live outside the network (planRoot); the
// recorded outcomes, bodies and page evidence always come from the real tree.
describe('content-forecast', () => {
  const FORECAST_BASELINE = path.join(
    WORKTREE,
    '.claude/skills/write-satellite-content/test/fixtures/content-run-baseline'
  );
  const FROZEN_NOW = new Date('2026-11-11T00:00:00Z');

  afterEach(() => setSystemTime());

  function writeSiteFiles(artifactRoot: string, siteId: string, sitePages: PageSpec[]): void {
    writeSite({ artifact: artifactRoot } as RepoFixture, siteId, sitePages);
  }

  function runForecast(repo: RepoFixture, planRoot?: string): Promise<RunResult> {
    const args = planRoot === undefined ? [NETWORK_ID] : [NETWORK_ID, '--plan-root', planRoot];
    return runScript(repo, forecastMain, args);
  }

  interface ForecastSite {
    site_id: string;
    covered: boolean;
    emit: { unit_id: string; path: string }[] | null;
    delete: string[] | null;
  }
  interface Forecast {
    network_id: string;
    request_id: string;
    sites: ForecastSite[];
  }

  function forecastSite(f: Forecast, siteId: string): ForecastSite {
    const site = f.sites.find((entry) => entry.site_id === siteId);
    if (site === undefined) throw new Error('forecast lacks site ' + siteId);
    return site;
  }

  function writeBodyDraft(repo: RepoFixture, siteId: string, slug: string, body: string): void {
    writeFile(path.join(repo.artifact, siteId, '04-content/bodies', slug + '.body.md'), body);
  }

  function writeRepairBrief(repo: RepoFixture, siteId: string, slug: string): void {
    writeJson(path.join(repo.artifact, siteId, '04-content/briefs/repairs', slug + '.json'), {
      _schema_version: '1.0.0',
      slug,
      findings: []
    });
  }

  const staleRelPaths = (siteId: string, slug: string): string[] => [
    siteId + '/04-content/bodies/' + slug + '.body.md',
    siteId + '/04-content/pages/' + slug + '.md',
    siteId + '/04-content/evidence/' + slug + '.json',
    siteId + '/04-content/briefs/' + slug + '.json',
    siteId + '/04-content/briefs/repairs/' + slug + '.json'
  ];

  function treeFiles(root: string, normalizeRoot?: string): Map<string, string> {
    const out = new Map<string, string>();
    const walk = (dir: string): void => {
      if (!fs.existsSync(dir)) return;
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const abs = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(abs);
        else {
          const body = fs.readFileSync(abs, 'utf8');
          // Handoff/outcome files embed the recording repo's absolute path;
          // run-check seats get their own TMPDIR, so the path inside file
          // bytes is normalized to a stable marker, not the file list.
          out.set(path.relative(root, abs),
            normalizeRoot === undefined ? body
              : body.split(normalizeRoot).join('<REPO>'));
        }
      }
    };
    walk(root);
    return out;
  }

  function patchSitemap(root: string, siteId: string, patch: (sitemap: { pages: Record<string, unknown>[] }) => void): void {
    const file = path.join(root, siteId, '03-ia/sitemap.json');
    const sitemap = JSON.parse(fs.readFileSync(file, 'utf8')) as { pages: Record<string, unknown>[] };
    patch(sitemap);
    writeJson(file, sitemap);
  }

  // Copies the staged plan inputs over the site's real ones, the way a replan
  // applies them before the real content run.
  function applyPlan(repo: RepoFixture, planRoot: string, siteId: string): void {
    for (const rel of [
      '01-persona/persona.json',
      '03-ia/sitemap.json',
      '04-content/link-plan.json',
      '04-content/dilutors.json',
      '04-content/editorial-direction.json'
    ]) {
      fs.copyFileSync(path.join(planRoot, siteId, rel), path.join(repo.artifact, siteId, rel));
    }
  }

  // Criterion 1, runs first: a settled test network's real run reproduces the
  // base code's files byte for byte. The snapshot was recorded once at the
  // leaf's base (CONTENT_FORECAST_RECORD=1) under a frozen clock; the leaf
  // must not re-record it. The repo sits at one fixed absolute path because
  // request.json's requirements_fingerprint hashes absolute brief paths; a
  // per-seat tmpdir would move the hash every run. The flock serializes
  // parallel seats sharing the path.
  test('content run baseline: the settled run reproduces base bytes', async () => {
    setSystemTime(FROZEN_NOW);
    const lockFile = '/var/tmp/akrogon-content-run-baseline.lock';
    const lockFd = fs.openSync(lockFile, 'a');
    {
      const { dlopen, FFIType } = await import('bun:ffi');
      const libc = dlopen('libc.so.6', { flock: { args: [FFIType.i32, FFIType.i32], returns: FFIType.i32 } });
      try {
        if (libc.symbols.flock(lockFd, 2) !== 0) throw new Error('flock failed for ' + lockFile);
      } finally {
        libc.close();
      }
    }
    const root = '/var/tmp/akrogon-content-run-baseline-repo';
    // The lock is held only while this test uses the fixed path. Holding it
    // until the process ends made a second suite wait past its test limit.
    // The root is removed before the lock is released, not by afterEach, so
    // the next holder never loses its tree to this run's cleanup.
    try {
      fs.rmSync(root, { recursive: true, force: true });
      const repo: RepoFixture = {
        root,
        control: path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID),
        artifact: path.join(root, 'seo/satellite-network', NETWORK_ID)
      };
      fs.mkdirSync(repo.control, { recursive: true });
      fs.mkdirSync(repo.artifact, { recursive: true });
      writeJson(path.join(root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
        session_max_claims: 5,
        groups: [
          { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
          { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
        ]
      });
      writeFile(path.join(root, '.claude/skills/write-satellite-batch/SKILL.md'),
        '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\ncontext: fork\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      for (const id of ['site-1', 'site-2']) writeSite(repo, id, pages(3));
      writePools(repo);
      expectOk(await runPrep(repo));
      for (const siteId of ['site-1', 'site-2']) {
        for (const p of pages(3)) writePage(repo, siteId, p.slug, p.page_kind, PAGE_BODY);
      }
      recordOutcomes(repo, ['site-1', 'site-2'].flatMap((siteId) => pages(3).map((p) => pageOutcome(siteId, p.slug))));
      // A second run on the finished network resumes and prints NO_UNITS.
      const settle = await runPrep(repo);
      expectOk(settle);
      expect(settle.stdout).toContain('NO_UNITS');

      const produced = treeFiles(repo.root, repo.root);
      const baseline = treeFiles(FORECAST_BASELINE);
      expect(baseline.size, 'baseline fixture missing or empty: ' + FORECAST_BASELINE).toBeGreaterThan(0);
      expect([...produced.keys()].sort()).toEqual([...baseline.keys()].sort());
      for (const [rel, body] of produced) {
        expect(body, rel + ' differs from base').toBe(baseline.get(rel));
      }
    } finally {
      try {
        fs.rmSync(root, { recursive: true, force: true });
      } finally {
        fs.closeSync(lockFd);
      }
    }
  });

  test('forecast answers the real run per site (title, add, drop, sibling)', async () => {
    const repo = baseRepo(['site-1', 'site-2'], 3);
    expectOk(await runPrep(repo));
    for (const siteId of ['site-1', 'site-2']) {
      for (const p of pages(3)) writePage(repo, siteId, p.slug, p.page_kind, PAGE_BODY);
    }
    recordOutcomes(repo, ['site-1', 'site-2'].flatMap((siteId) => pages(3).map((p) => pageOutcome(siteId, p.slug))));

    const planRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'forecast-plan-')));
    tmpRoots.push(planRoot);

    // Arm 1: only site-1's page-01 display title changes.
    for (const siteId of ['site-1', 'site-2']) writeSiteFiles(planRoot, siteId, pages(3));
    patchSitemap(planRoot, 'site-1', (sitemap) => {
      (sitemap.pages.find((p) => p.slug === 'page-01') as Record<string, unknown>).display_title = 'Retitled Page One';
    });
    let r = await runForecast(repo, planRoot);
    expectOk(r);
    let forecast = JSON.parse(r.stdout) as Forecast;
    expect(forecast.request_id).toMatch(/^sha256:[0-9a-f]{64}$/);
    expect(forecastSite(forecast, 'site-1').covered).toBe(true);
    expect(forecastSite(forecast, 'site-2').covered).toBe(true);
    // The same request id survives a fields-only change. satellite-body-routes:
    // every brief's routes list carries each page's display_title, so retitling
    // one page drifts every site-1 brief and the emit set is the whole site.
    expect(forecastSite(forecast, 'site-1').emit?.map((u) => u.unit_id).sort()).toEqual([
      'site-1/home', 'site-1/page-01', 'site-1/page-02', 'site-1/page-03'
    ]);
    expect(forecastSite(forecast, 'site-1').delete).toEqual([]);
    expect(forecastSite(forecast, 'site-2').emit).toEqual([]);
    expect(forecastSite(forecast, 'site-2').delete).toEqual([]);

    applyPlan(repo, planRoot, 'site-1');
    expectOk(await runPrep(repo));
    let emitted = new Set(allItems(repo, 2).map((i) => i.unit_id as string));
    expect(emitted).toEqual(new Set([
      'site-1/home', 'site-1/page-01', 'site-1/page-02', 'site-1/page-03'
    ]));

    // Arm 2: page-02 dropped, page-new added, page-03 retitled. The request
    // id moves, so every unit of every site re-emits; the dropped page's
    // five per-slug files land on the delete list.
    writeSiteFiles(planRoot, 'site-1', [
      { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
      { slug: 'page-01', page_kind: 'article', display_title: 'Retitled Page One' },
      { slug: 'page-03', page_kind: 'topic_hub', display_title: 'Retitled Page Three' },
      { slug: 'page-new', page_kind: 'article', display_title: 'New Page' }
    ]);
    writeSiteFiles(planRoot, 'site-2', pages(3));
    writeBodyDraft(repo, 'site-1', 'page-02', PAGE_BODY);
    writeRepairBrief(repo, 'site-1', 'page-02');
    writeEvidence(repo, 'site-1', 'page-02', 'cycle-1', [], hash('body-page-02'));

    r = await runForecast(repo, planRoot);
    expectOk(r);
    forecast = JSON.parse(r.stdout) as Forecast;
    const site1 = forecastSite(forecast, 'site-1');
    const site2 = forecastSite(forecast, 'site-2');
    expect(site1.emit?.map((u) => u.unit_id).sort()).toEqual([
      'site-1/home', 'site-1/page-01', 'site-1/page-03', 'site-1/page-new'
    ]);
    // Criterion 3: the sibling's plan files did not change, but the changed
    // page list of site-1 re-emits every site-2 unit too.
    expect(site2.emit?.map((u) => u.unit_id).sort()).toEqual([
      'site-2/home', 'site-2/page-01', 'site-2/page-02', 'site-2/page-03'
    ]);
    expect(site1.delete?.sort()).toEqual(staleRelPaths('site-1', 'page-02').sort());
    expect(site2.delete).toEqual([]);

    applyPlan(repo, planRoot, 'site-1');
    expectOk(await runPrep(repo));
    emitted = new Set(allItems(repo, 3).map((i) => i.unit_id as string));
    expect(emitted).toEqual(new Set([
      'site-1/home', 'site-1/page-01', 'site-1/page-03', 'site-1/page-new',
      'site-2/home', 'site-2/page-01', 'site-2/page-02', 'site-2/page-03'
    ]));
    for (const rel of staleRelPaths('site-1', 'page-02')) {
      expect(fs.existsSync(path.join(repo.artifact, rel)), rel + ' still on disk').toBe(false);
    }
  });

  test('forecast leaves every file byte-identical and adds no file', async () => {
    const repo = baseRepo(['site-1', 'site-2'], 2);
    expectOk(await runPrep(repo));
    for (const siteId of ['site-1', 'site-2']) {
      for (const p of pages(2)) writePage(repo, siteId, p.slug, p.page_kind, PAGE_BODY);
    }
    recordOutcomes(repo, ['site-1', 'site-2'].flatMap((siteId) => pages(2).map((p) => pageOutcome(siteId, p.slug))));

    const planRoot = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'forecast-plan-')));
    tmpRoots.push(planRoot);
    writeSiteFiles(planRoot, 'site-1', [
      { slug: 'home', page_kind: 'home', display_title: 'Home', url_path: '/' },
      { slug: 'page-01', page_kind: 'article', display_title: 'Another Title' },
      { slug: 'page-02', page_kind: 'topic_hub', display_title: 'Page 2' }
    ]);
    writeSiteFiles(planRoot, 'site-2', pages(2));

    // Pin TMPDIR to an owned scratch so any file the call stages under
    // os.tmpdir() lands inside the snapshot; repo and plan roots cover the
    // network, ledger and staged plan inputs.
    const scratch = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'forecast-tmp-')));
    tmpRoots.push(scratch);
    const before = treeFiles(repo.root);
    const planBefore = treeFiles(planRoot);
    const prevTmp = process.env.TMPDIR;
    process.env.TMPDIR = scratch;
    try {
      expectOk(await runForecast(repo, planRoot));
    } finally {
      if (prevTmp === undefined) delete process.env.TMPDIR;
      else process.env.TMPDIR = prevTmp;
    }
    expect(treeFiles(scratch).size, 'forecast wrote under the temp dir').toBe(0);
    expect(treeFiles(repo.root)).toEqual(before);
    expect(treeFiles(planRoot)).toEqual(planBefore);
  });

  test('forecast says so for a site with an open update cycle', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    for (const siteId of ['site-1', 'site-2']) writeSite(repo, siteId, pages(1));
    writePools(repo);
    writePage(repo, 'site-2', 'page-01', 'article', PAGE_BODY);
    writeWeaveManifest(repo, 'site-2', ['page-01']);
    const bound = pageBodySha256(path.join(repo.artifact, 'site-2/04-content/pages/page-01.md'));
    writeLedger(repo, ['site-1', 'site-2'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [], 'deployed'),
          cycleSite('site-2', [
            pendingIdea({
              kind: 'refresh',
              idea_id: 'idea-1',
              slug: 'page-01',
              source_body_sha256: bound,
              angle: 'fresh angle',
              rationale: 'refresh'
            })
          ])
        ],
        gate_intent: null
      }
    ]);

    const r = await runForecast(repo);
    expectOk(r);
    const forecast = JSON.parse(r.stdout) as Forecast;
    expect(forecastSite(forecast, 'site-1').covered).toBe(false);
    const site2 = forecastSite(forecast, 'site-2');
    expect(site2.covered).toBe(false);
    expect(site2.emit).toBeNull();
    expect(site2.delete).toBeNull();
  });
});

// deployed-dilutor-swap criterion 5: on a ledger the real republishSite and
// the real swap main produced on a live network, planRun emits one
// dilutor_choice unit for the citing site's group and no unit for the other
// open entries.
describe('planRun on a live republish-and-swap ledger', () => {
  const DEPLOYED_OUT = 'd'.repeat(64);
  const OLD_URL = 'https://old.example/res';
  const NEW_A = 'https://new.example/a';
  const NEW_B = 'https://new.example/b';
  const NEW_C = 'https://new.example/c';

  async function runBound<T>(repo: RepoFixture, fn: () => T | Promise<T>): Promise<T> {
    let value: T | undefined;
    const result = await runMain(async () => {
      value = await fn();
      return 0;
    }, [], { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
    if (result.code !== 0) throw new Error('runBound failed: ' + result.stderr);
    return value as T;
  }

  test('a swap-planned dilutor_refresh on a live entry emits the choice unit; idea-less live entries emit none', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, []);
    writePools(repo);
    for (const siteId of siteIds) {
      writeSite(repo, siteId, [{ slug: 'page-a', page_kind: 'article', display_title: 'Page A' }]);
      writePage(repo, siteId, 'page-a', 'article',
        siteId === 'site-1' ? 'See [Old](' + OLD_URL + ').\n' : 'Plain body.\n');
      writeWeaveManifest(repo, siteId, ['home', 'page-a']);
    }
    writeJson(path.join(repo.artifact, '00-network', 'citations.json'), [
      { url: OLD_URL, title: 'Old' },
      { url: NEW_A, title: 'A' },
      { url: NEW_B, title: 'B' },
      { url: NEW_C, title: 'C' }
    ]);

    // The swap's fit binding (config bytes, citations bytes, recorded pages).
    const configRaw = JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8')) as Record<string, unknown>;
    const citationsBytes = fs.readFileSync(path.join(repo.artifact, '00-network', 'citations.json'));
    const pagesHashInput = siteIds.map((siteId) => {
      const sitemap = JSON.parse(fs.readFileSync(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), 'utf8')) as {
        pages: { slug: string; display_title: string; page_kind: string }[]
      };
      return { site_id: siteId, sitemap: { pages: sitemap.pages } };
    });
    writeJson(path.join(repo.artifact, '00-network', 'dilutor-eligibility.json'), {
      schema_version: '1.0.0',
      network_id: NETWORK_ID,
      generated_at: '2026-09-01T00:00:00Z',
      binding: {
        config_sha256: configHash(configRaw),
        pages_sha256: pagesHash(pagesHashInput as never),
        citations_sha256: sha256(citationsBytes)
      },
      pages: siteIds.flatMap((siteId) => [
        { site_id: siteId, slug: 'home', eligible: [NEW_A] },
        { site_id: siteId, slug: 'page-a', eligible: siteId === 'site-1' ? [OLD_URL, NEW_A, NEW_B] : [NEW_A] }
      ])
    });

    // Every site goes live: completed deploy row + matching snapshot, then
    // the real republish opens each entry, then the real swap plans site-1.
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as Record<string, unknown>;
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      phase_log: siteIds.map((siteId) => ({
        site_id: siteId, phase: '09-deploy', status: 'completed',
        started_at: '2026-09-01T00:00:00Z', completed_at: '2026-09-01T00:00:00Z',
        input_hash: sha256('in-' + siteId), output_hash: DEPLOYED_OUT, deliverables: [], error: null
      }))
    });
    for (const siteId of siteIds) {
      const siteRoot = path.join(repo.artifact, siteId);
      fs.mkdirSync(path.join(siteRoot, '07-build', 'dist'), { recursive: true });
      fs.writeFileSync(path.join(siteRoot, '07-build', 'dist', 'index.html'), '<title>' + siteId + '</title>\n');
      await runBound(repo, () => publishSnapshot(NETWORK_ID, siteId, siteRoot, {
        revision: sha256('rev-' + siteId),
        dist_tree_hash: DEPLOYED_OUT,
        version_id: null,
        deployed_at: '2026-09-01T00:00:00Z'
      }));
      await runBound(repo, () => republishSite(NETWORK_ID, siteId));
    }
    const swap = await runScript(repo, openerMain, [NETWORK_ID, OLD_URL]);
    expect(swap.code, swap.stderr).toBe(0);

    const plan = await runBound(repo, () => planRun(NETWORK_ID));
    const choiceUnits = plan.units.filter((unit) => unit.unit_type === 'dilutor_choice');
    expect(choiceUnits.length).toBe(1);
    expect(choiceUnits[0].group).toBe('site-1');
    expect(choiceUnits[0].unit_id).toContain('dilutor-choice-');
  });

  // republish-refresh-ideas criterion 2: a refresh idea the real republishSite
  // writes into the open entry is accepted by prepare-briefs — it stays
  // pending (no SOURCE_CHANGED or SOURCE_MISSING rejection) and emits its
  // review_only unit and brief.
  test('a republish-written refresh idea is accepted by prepare-briefs and emits the review_only unit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writePools(repo);
    writeSite(repo, 'site-1', [{ slug: 'page-a', page_kind: 'article', display_title: 'Page A' }]);
    writePage(repo, 'site-1', 'page-a', 'article', 'Body the operator wants rewritten.\n');
    writeWeaveManifest(repo, 'site-1', ['home', 'page-a']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [])],
        gate_intent: null
      }
    ]);

    const outcome = await runBound(repo, () => republishSite(NETWORK_ID, 'site-1', undefined, [
      { slug: 'page-a', angle: 'seasonal pricing angle' }
    ]));
    expect(outcome.outcome).toBe('already_open');

    const prep = await runPrep(repo);
    expectOk(prep);

    const ledgerAfter = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
      update_cycles: { sites: { ideas: { idea: { kind: string; idea_id: string; source_body_sha256: string }; outcome: { status: string; reason?: string } }[] }[] }[]
    };
    const rows = ledgerAfter.update_cycles[0].sites[0].ideas;
    expect(rows.length).toBe(1);
    expect(rows[0].idea.kind).toBe('refresh');
    expect(rows[0].outcome.status, 'the refresh idea must stay pending, not rejected: ' + JSON.stringify(rows[0].outcome)).toBe('pending');

    const pageFile = path.join(repo.artifact, 'site-1/04-content/pages/page-a.md');
    expect(rows[0].idea.source_body_sha256).toBe(pageBodySha256(pageFile));

    const manifest = readManifest(repo);
    const unit = manifest.units.find((entry) => entry.unit_id === 'site-1/page-a') as { review_only?: boolean } | undefined;
    expect(unit, 'prepare-briefs should emit one unit for the refresh idea').toBeDefined();
    expect(unit!.review_only).toBe(true);

    const brief = JSON.parse(fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/page-a.json'), 'utf8')) as {
      update: { cycle_id: string; ideas: { idea: { idea_id: string; angle: string } }[] }
    };
    expect(brief.update.cycle_id).toBe('cycle-1');
    expect(brief.update.ideas.map((entry) => entry.idea.idea_id)).toEqual([rows[0].idea.idea_id]);
    expect(brief.update.ideas[0].idea.angle).toBe('seasonal pricing angle');
  });
});

// publisher-natural-names criterion 1: a publisher named on the discovery
// record rides the facts and the dilutor-matched citations into the page
// brief's proper-noun allowlist, where unknownProperNoun passes copy that
// names it and still refuses a name absent from the facts (#635 fail-first).
describe('publisher allowlist from discovery records', () => {
  test('the stored publisher name reaches the allowlist and passes unknownProperNoun; an absent name still fails', async () => {
    const repo = makeRepo();
    writeBaselineNetwork(repo);
    const factsFile = path.join(repo.artifact, '00-network/topic-facts.json');
    const facts = JSON.parse(fs.readFileSync(factsFile, 'utf8')) as {
      pages: { facts: { publisher: string }[] }[];
    };
    facts.pages[0].facts[0].publisher = 'Cleveland Clinic';
    writeJson(factsFile, facts);

    const r = await runPrep(repo);
    expect(r.code, 'prep exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = JSON.parse(
      fs.readFileSync(path.join(repo.artifact, 'site-1/04-content/briefs/guide-01.json'), 'utf8')
    ) as { proper_noun_allowlist: string[] };
    expect(brief.proper_noun_allowlist, 'the stored fact publisher reaches the brief').toContain('Cleveland Clinic');
    expect(brief.proper_noun_allowlist, 'the dilutor citation publisher reaches the brief').toContain('Fixture Publisher');
    expect(
      unknownProperNoun('Cleveland Clinic published fall-prevention guidance.', brief.proper_noun_allowlist),
      'copy naming the cited publisher passes'
    ).toBeNull();
    expect(
      unknownProperNoun('Invented Health Group published fall-prevention guidance.', brief.proper_noun_allowlist),
      'a publisher absent from the facts still fails'
    ).toBe('Invented Health Group');
  });
});

// verify-reviews-repairs criterion 6: prepare-briefs.ts is the record's only
// creator — every prep run leaves an empty copy-review.json in 00-network
// when none exists, and an existing file is never touched.
test('prep creates the empty copy-review record once and never rewrites it', async () => {
  const repo = makeRepo();
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1'], null);
  writeSite(repo, 'site-1', pages(2));
  writePools(repo);

  const recordPath = path.join(repo.artifact, '00-network', 'copy-review.json');
  expect(fs.existsSync(recordPath), 'no record before prep').toBe(false);

  const first = await runPrep(repo);
  expectOk(first);
  expect(fs.existsSync(recordPath), 'prep created the record').toBe(true);
  const created = JSON.parse(fs.readFileSync(recordPath, 'utf8')) as Record<string, unknown>;
  expect(created).toEqual({ _schema_version: '1.0.0', entries: {} });

  fs.writeFileSync(recordPath, JSON.stringify({ _schema_version: '1.0.0', entries: { 'site-1/page-01': { body_sha256: 'aa', handoff_id: 'h1', log_path: '/x' } } }, null, 2) + '\n');
  const seededBytes = fs.readFileSync(recordPath, 'utf8');
  const second = await runPrep(repo);
  expectOk(second);
  expect(fs.readFileSync(recordPath, 'utf8'), 'a second prep leaves the existing record byte-identical').toBe(seededBytes);
});
