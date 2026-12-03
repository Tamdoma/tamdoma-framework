import { afterEach, describe, expect, setSystemTime, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import {
  bodyLinks,
  pageBodySha256,
  parseMarkdownDocument,
  renderRefusals,
  serializeMarkdownDocument,
  sha256,
  type AnchorJudgment,
  type Refusal,
} from '../scripts/content-weaver-contract';
import { main as finalizeMain } from '../scripts/finalize-network';
import { main as prepareBriefsMain } from '../scripts/prepare-briefs';
import { main as assembleMain } from '../scripts/assemble-page';
import { main as batchLaneMain } from '../../_shared/scripts/batch-lane';
import { evaluateAttempt, unitStatus } from '../../_shared/scripts/unit-outcomes';
import { runMain } from './run-in-process';
import { currentBuildInputHashes } from '../../_shared/libraries/build-record';
import { writeDirectionForSite } from './direction-fixture';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const FINALIZE = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts/finalize-network.ts');
const DATA_DIR = path.join(WORKTREE, '.claude/skills/write-satellite-content/data');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'finalize-test-2026-01';
// The plan-fixed identity every prep brief and persona fixture carries now
// that page-brief.schema.json requires it.
const IDENTITY = {
  identity_id: 'ed-01',
  site_reason: 'fixture site reason',
  topic_focus: 'fixture topic focus',
  research_method: 'fixture research method',
  voice: 'fixture voice'
};

const BRIEF_DIRECTION = {
  direction: {
    reader_purpose: 'A Tucson reader comparing plumbing work gets a grounded answer.',
    required_facts: ['the named Tucson conditions'],
    section_intents: ['open on the reader problem', 'show the evidence', 'close on the next step']
  },
  tone_of_voice: 'Fixture Journal sounds steady and plain.',
  temperament: 'neutral',
  writing_instructions: 'Write as Fixture Journal: favor grounded explanations and concrete details.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 14, target_variance: 4 },
    formality: 3,
    clause_depth_target: 2
  }
};

// Writer-valid persona (arch-define-entity/data/persona.schema.json 1.1.0).
const PERSONA = {
  _schema_version: '1.1.0',
  persona_id: '4bac4a58ea96d8ba',
  business_name: 'Field Summit Dispatch',
  brand_archetype: 'pragmatic',
  temperament: 'neutral',
  tone_of_voice: 'Field Summit Dispatch sounds measured, clear, and observant, through the pragmatic lens for plumbing in Tucson, AZ.',
  writing_instructions: 'Write as Field Summit Dispatch: Favor plain comparisons, evidence order, and restrained claims that give readers room to decide, keep the pragmatic stance visible, and make Tucson, AZ feel specific without overloading copy with place names.',
  voice_seed: {
    sentence_length_band: { min: 8, max: 22, target_mean: 16, target_variance: 5 },
    formality: 3,
    signature_transitions: [
      'for day to day decisions, the working test is',
      'with that context, the choice often turns on',
      'in practical terms, the service angle is',
      'in local use, the useful distinction is',
      'on the ground, the better question is',
      'after the basics, the evidence points to',
      'from the reader side, the next point is'
    ],
    banned_transitions: [
      'worth noting, it goes without saying',
      'in a world where, the landscape is changing',
      'it is important to mention, this is a game changer',
      'at the end of the day, one must consider',
      'in conclusion, this solution unlocks',
      'moving forward, there are many factors',
      'needless to say, readers should remember'
    ],
    sensory_preference: 'tactile',
    clause_depth_target: 2
  }
};

const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateManifest = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'weave-manifest.schema.json'), 'utf8')) as object
);
const validateRefusals = ajv.compile(
  JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'refusals.schema.json'), 'utf8')) as object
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
// TAMDOMA_TEST_SPEC_ROOT; the one kept CLI run gets CLAUDE_PROJECT_DIR env.
function makeRepo(): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'finalize-network-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  return { root, control, artifact };
}

function writeConfig(repo: RepoFixture, siteIds: string[]): void {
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
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' }
    })),
    per_site_overrides: []
  });
}

type IdeaSeed = { idea: Record<string, unknown>; outcome: Record<string, unknown>; planned_slug: string | null };

function cycleSite(siteId: string, ideas: IdeaSeed[], state = 'open'): Record<string, unknown> {
  return {
    site_id: siteId,
    state,
    suggestions_sha256: hash('suggestions-' + siteId),
    baseline_revision: hash('rev-' + siteId),
    baseline_dist_tree_hash: hash('dist-' + siteId),
    ideas
  };
}

function pendingIdea(idea: Record<string, unknown>): IdeaSeed {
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
}

// Writer-valid sitemap (arch-differentiate-satellite-anatomy/data/sitemap.schema.json):
// one home page, then each fixture page under it. Finalize orders only pages
// with evidence, so the home page adds no manifest entry.
function writeSitemap(repo: RepoFixture, siteId: string, sitePages: PageSpec[], siteType = 'info_or_blog'): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia/sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: siteType,
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed',
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'home', depth: 0 },
      ...sitePages.map((p) => ({
        url_path: '/' + p.slug,
        slug: p.slug,
        page_kind: p.page_kind,
        parent_url_path: '/',
        display_title: p.slug,
        depth: 1
      }))
    ]
  });
}

function writeLinkPlan(repo: RepoFixture, siteId: string, sitePages: PageSpec[]): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: 'https://client.example/',
    site_placement: 'home',
    total_pages: sitePages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: sitePages.map((p) => ({
      slug: p.slug,
      page_kind: p.page_kind,
      cross_links: []
    }))
  });
}

// A file with no listed page is schema-invalid, so pages that need no
// specific dilutor carry this one.
const FIXTURE_DILUTOR = { url: 'https://d.example/fixture', title: 'Fixture Resource' };

function writeDilutors(
  repo: RepoFixture,
  siteId: string,
  bySlug: Record<string, { url: string; title: string }[]>
): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    dilutor_count_range: { min: 1, max: 10 },
    // write-network-link-plan/dilutors.schema.json: a listed page keeps its
    // row even when a withdrawal drop leaves it empty, so seeded empty rows
    // are written verbatim.
    pages: Object.entries(bySlug)
      .map(([slug, dilutors]) => ({
        slug,
        dilutors: dilutors.map((d) => ({ ...d, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }))
      }))
  });
}

function writePage(repo: RepoFixture, siteId: string, slug: string, kind: string, body: string): string {
  const pagePath = path.join(repo.artifact, siteId, '04-content/pages', slug + '.md');
  writeFile(
    pagePath,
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
  return pagePath;
}

function judgmentsFor(body: string): AnchorJudgment[] {
  return bodyLinks(body).map((link, index) => ({
    anchor_text: link.anchor_text,
    target_url: link.target_url,
    verdict: 'YES',
    rationale: 'Anchor ' + index + ' fits the sentence.',
    session_id: 'session-1',
    tool_use_id: 'toolu-1'
  }));
}

function writeEvidence(
  repo: RepoFixture,
  siteId: string,
  slug: string,
  opts: { cycleId?: string; ideaIds?: string[]; bodyHash?: string; refusals?: unknown[] } = {}
): void {
  const bodyHash = opts.bodyHash ?? pageBodySha256(path.join(repo.artifact, siteId, '04-content/pages', slug + '.md'));
  const body = parseMarkdownDocument(
    fs.readFileSync(path.join(repo.artifact, siteId, '04-content/pages', slug + '.md'), 'utf8')
  ).body;
  writeJson(path.join(repo.artifact, siteId, '04-content/evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: judgmentsFor(body),
    claim_bindings: [],
    applied_ideas: (opts.ideaIds ?? []).map((idea_id) => ({ cycle_id: opts.cycleId ?? 'cycle-1', idea_id })),
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
    generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodyHash },
    ...(opts.refusals === undefined ? {} : { refusals: opts.refusals })
  });
}

const CLIENT_LINK = {
  url: 'https://client.example/',
  anchor_type: 'branded',
  anchor_text: 'Client Home',
  position: 'body'
};

function writeBrief(
  repo: RepoFixture,
  siteId: string,
  slug: string,
  kind: string,
  update: Record<string, unknown> | null = null,
  clientLink: Record<string, unknown> | null = CLIENT_LINK
): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/briefs', slug + '.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug,
    page_kind: kind,
    url_path: '/' + slug,
    title: slug,
    schema_payload_path: '02-schema/schema.json',
    ...(clientLink === null ? {} : { client_link: clientLink }),
    dilutors: [],
    proper_noun_allowlist: [],
    provider_context: null,
    editorial_identity: IDENTITY,
    ...BRIEF_DIRECTION,
    ...(update === null ? {} : { update })
  });
}

function writeWeaveManifest(repo: RepoFixture, siteId: string, slugs: string[]): void {
  writeJson(path.join(repo.artifact, siteId, '04-content/weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: [],
    pages: slugs.map((slug) => ({ slug }))
  });
}

function writeContentManifest(repo: RepoFixture, units: Record<string, unknown>[]): string {
  const file = path.join(repo.artifact, '_content-manifest.yaml');
  writeFile(file, yaml.dump({
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + NETWORK_ID,
    units_per_batch: 8,
    updated: '2000-01-01T00:00:00Z',
    units
  }));
  return file;
}

function pageUnit(siteId: string, slug: string): Record<string, unknown> {
  return {
    unit_id: siteId + '/' + slug,
    unit_type: 'article',
    group: siteId,
    path: siteId + '/04-content/pages/' + slug + '.md',
    spec_path: 'seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/briefs/' + slug + '.json',
    evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/evidence/' + slug + '.json',
    status: 'pending'
  };
}

function writeChoice(
  repo: RepoFixture,
  siteId: string,
  cycleId: string,
  ideaId: string,
  choice: Record<string, unknown>
): string {
  const file = path.join(repo.artifact, siteId, '04-content/update-choices', cycleId, ideaId + '.json');
  writeJson(file, choice);
  return file;
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

// Byte snapshot of one tree: every file's bytes by repo-relative path. The
// halt-before-any-write criterion compares it across a stopped finalize run.
function snapshotTree(root: string): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) files.set(full, fs.readFileSync(full));
    }
  };
  walk(root);
  return files;
}

function expectUnchanged(before: Map<string, Buffer>, after: Map<string, Buffer>): void {
  expect([...after.keys()].sort(), 'created or removed files').toEqual([...before.keys()].sort());
  for (const [file, bytes] of before) {
    expect(after.get(file)?.equals(bytes), file + ' changed').toBe(true);
  }
}

function specRoot(repo: RepoFixture): string {
  return path.join(repo.root, '.spec');
}

// The brief assemble-page needs on a unit whose writer left an unstamped draft:
// schema-complete with the site client URL and one dilutor.
function writeAssemblyBrief(repo: RepoFixture, siteId: string, slug: string): void {
  writeJson(path.join(contentDir(repo, siteId), 'briefs', slug + '.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug,
    page_kind: 'article',
    url_path: '/' + slug,
    title: slug,
    schema_payload_path: '02-schema/schema.json',
    client_url: 'https://client.example/',
    dilutors: [FIXTURE_DILUTOR],
    proper_noun_allowlist: [],
    provider_context: null,
    editorial_identity: IDENTITY,
    ...BRIEF_DIRECTION
  });
}

function writeUnstampedEvidence(repo: RepoFixture, siteId: string, slug: string, body: string, slugField: Record<string, unknown>): void {
  writeJson(path.join(contentDir(repo, siteId), 'evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    ...slugField,
    meta_description: 'Description for ' + slug,
    anchor_judgments_body_sha256: sha256(body),
    anchor_judgments: judgmentsFor(body),
    claim_bindings: [],
    applied_ideas: [],
    session_id: 'meta-batch-slot-1',
    tool_use_id: 'batch-1:' + slug
  });
}

// Prep needs the network pools for the smell gate plus the slot pool for the
// batch-lane create it shells to.
function writePools(repo: RepoFixture): void {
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
    neighborhoods: ['Downtown', 'Midtown', 'Northside', 'Oldtown']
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
  writeJson(path.join(repo.root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
    session_max_claims: 5,
    groups: [
      { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
      { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
    ]
  });
  // batch-lane resolves the worker's pool group from its SKILL.md pin.
  writeFile(path.join(repo.root, '.claude/skills/write-satellite-batch/SKILL.md'),
    '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
}

function runPrep(repo: RepoFixture): Promise<RunResult> {
  return runMain(prepareBriefsMain, [NETWORK_ID], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function readManifest(repo: RepoFixture): { units: Record<string, unknown>[] } {
  const file = path.join(repo.artifact, '_content-manifest.yaml');
  return yaml.load(fs.readFileSync(file, 'utf8')) as { units: Record<string, unknown>[] };
}

function runFinalize(repo: RepoFixture): Promise<RunResult> {
  return runMain(finalizeMain, [NETWORK_ID], {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

// The one real CLI run kept for finalize-network (runner-tests D8): AC6.1
// still boots the script as a child process.
function runFinalizeCli(repo: RepoFixture): RunResult {
  const proc = Bun.spawnSync([process.execPath, FINALIZE, NETWORK_ID], {
    cwd: repo.root,
    env: {
      ...process.env,
      CLAUDE_PROJECT_DIR: repo.root,
      TAMDOMA_TEST_SPEC_ROOT: path.join(repo.root, '.spec')
    },
    stdout: 'pipe',
    stderr: 'pipe'
  });
  return { code: proc.exitCode, stdout: proc.stdout.toString(), stderr: proc.stderr.toString() };
}

function expectOk(r: RunResult): void {
  expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
}

function contentDir(repo: RepoFixture, siteId: string): string {
  return path.join(repo.artifact, siteId, '04-content');
}

function outcomesFor(repo: RepoFixture): Map<string, Record<string, unknown>> {
  const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
    update_cycles: { sites: { ideas: { idea: { idea_id: string }; outcome: Record<string, unknown> }[] }[] }[];
  };
  const cycles = ledger.update_cycles ?? [];
  const ideas = cycles[cycles.length - 1].sites.flatMap((s) => s.ideas);
  return new Map(ideas.map((entry) => [entry.idea.idea_id, entry.outcome]));
}

const BODY = 'Intro paragraph one.\n\nMiddle paragraph two.\n';
const OLD_URL = 'https://old.example/res';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';

function refreshIdea(ideaId: string, slug: string, sourceHash: string): Record<string, unknown> {
  return { kind: 'refresh', idea_id: ideaId, slug, source_body_sha256: sourceHash, angle: 'seasonal', rationale: 'stale' };
}

function dilutorIdea(ideaId: string): Record<string, unknown> {
  return { kind: 'dilutor_refresh', idea_id: ideaId, replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] };
}

describe('finalize-network', () => {
  test('AC6.1 syncs the prep manifest and writes manifest plus refusals from evidence', () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    // partner_business allows both page kinds (sitemap.schema.json allOf/0).
    const pages = [{ slug: 'page-01', page_kind: 'service' }, { slug: 'page-02', page_kind: 'blog_post' }];
    writeSitemap(repo, 'site-1', pages, 'partner_business');
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', {
      'page-01': [],
      'page-02': [{ url: 'https://d.example/guide', title: 'Permit Guide' }]
    });
    const body = BODY + '\nSee [Client Home](https://client.example/) for service.\n';
    const dilutorBody = BODY + '\nSee [the permit checklist](https://d.example/guide) before filing.\n\nSee [Client Home](https://client.example/) for service.\n';
    writePage(repo, 'site-1', 'page-01', 'service', body);
    writePage(repo, 'site-1', 'page-02', 'blog_post', dilutorBody);
    writeBrief(repo, 'site-1', 'page-01', 'service');
    writeBrief(repo, 'site-1', 'page-02', 'blog_post');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    const manifestFile = writeContentManifest(repo, [pageUnit('site-1', 'page-01'), pageUnit('site-1', 'page-02')]);

    const r = runFinalizeCli(repo);
    expectOk(r);
    // batch-lane sync ran: it rewrote the stale updated: stamp.
    const synced = fs.readFileSync(manifestFile, 'utf8');
    expect(synced).not.toContain('2000-01-01T00:00:00Z');
    expect(synced).toMatch(/^updated: '20\d\d-/m);

    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      site_id: string;
      placed_dilutor_urls: { site_id: string; page_slug: string; url: string }[];
      pages: { slug: string; kind: string; generation: { body_sha256: string; session_id?: string; tool_use_id?: string }; links: { kind: string; target_url: string }[] }[];
    };
    expect(validateManifest(manifest), JSON.stringify(validateManifest.errors)).toBe(true);
    expect(manifest.site_id).toBe('site-1');
    expect(manifest.pages.map((p) => p.slug)).toEqual(['page-01', 'page-02']);
    // Id-carrying evidence round-trips: finalize copies the evidence generation
    // stamp verbatim, so existing files keep validating (optional-evidence-ids D4).
    for (const page of manifest.pages) {
      expect(page.generation.session_id).toBe('session-1');
      expect(page.generation.tool_use_id).toBe('toolu-1');
    }
    const p2 = manifest.pages.find((p) => p.slug === 'page-02')!;
    expect(p2.kind).toBe('blog_post');
    expect(p2.links.some((l) => l.kind === 'client')).toBe(true);
    // D8: the manifest records the writer's worded anchor, not the plan title.
    const dilutorLink = p2.links.find((l) => l.kind === 'dilutor' && l.target_url === 'https://d.example/guide')!;
    expect(dilutorLink.anchor_text).toBe('the permit checklist');
    expect(manifest.placed_dilutor_urls).toEqual([
      { site_id: 'site-1', page_slug: 'page-02', url: 'https://d.example/guide' }
    ]);
    const hash1 = pageBodySha256(path.join(repo.artifact, 'site-1/04-content/pages/page-01.md'));
    expect(manifest.pages[0].generation.body_sha256).toBe(hash1);

    const refusals = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals.json'), 'utf8')) as { refusals: unknown[] };
    expect(validateRefusals(refusals), JSON.stringify(validateRefusals.errors)).toBe(true);
    expect(refusals.refusals).toEqual([]);
    // The contract helper renders empty refusals as the empty string; finalize
    // writes its output verbatim.
    expect(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals-explained.md'), 'utf8')).toBe(renderRefusals([]));
  });

  // Criterion 1 + 3: a manifest unit whose writer logged done without running
  // assemble-page leaves an unstamped draft; finalize halts EVIDENCE_UNSTAMPED
  // before touching a byte and names the slug by file name (the draft's slug
  // field claims another page and is never trusted). The printed rewrite line
  // resolves every positional; running it end to end (re-dispatch, worker
  // assembly, evaluateAttempt) completes the unit and the rerun finalizes.
  // unit-complete-by-own-content criterion 4 (#800): a stamped evidence file
  // whose hashes cover a different body is a placeholder the old generation
  // presence check waved through; the shared content check now halts the
  // selected unit the same way an unstamped draft does.
  test('a schema-valid evidence file stamped with another body\'s hash halts EVIDENCE_UNSTAMPED', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writeAssemblyBrief(repo, 'site-1', 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    const otherHash = sha256('a body this evidence did not judge');
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: otherHash,
      anchor_judgments: [],
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'meta-batch-slot-1',
      tool_use_id: 'batch-1:page-01',
      generation: { source: 'session', session_id: 'meta-batch-slot-1', tool_use_id: 'batch-1:page-01', body_sha256: otherHash }
    });
    const manifestPath = writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);
    writePools(repo);

    const before = snapshotTree(contentDir(repo, 'site-1'));
    const manifestBefore = fs.readFileSync(manifestPath);

    const r = await runFinalize(repo);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('EVIDENCE_UNSTAMPED');
    expect(r.stderr).toContain('site-1/page-01');
    expect(r.stderr).toContain('batch-lane.ts rewrite');
    expectUnchanged(before, snapshotTree(contentDir(repo, 'site-1')));
    expect(fs.readFileSync(manifestPath)).toEqual(manifestBefore);
  });

  test('an unstamped manifest unit halts EVIDENCE_UNSTAMPED and the printed rewrite recovery completes it', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writeAssemblyBrief(repo, 'site-1', 'page-01');
    const draftBody = BODY + '\nSee [the fixture resource](https://d.example/fixture) before filing.\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, draftBody);
    writeUnstampedEvidence(repo, 'site-1', 'page-01', '\n' + draftBody.trimStart(), { slug: 'other-page' });
    const manifestPath = writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);
    writePools(repo);

    const before = snapshotTree(contentDir(repo, 'site-1'));
    const manifestBefore = fs.readFileSync(manifestPath);

    const r = await runFinalize(repo);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('EVIDENCE_UNSTAMPED');
    expect(r.stderr).toContain('site-1/page-01');
    // The draft's slug field is never read: 'other-page' cannot appear.
    expect(r.stderr).not.toContain('other-page');
    expectUnchanged(before, snapshotTree(contentDir(repo, 'site-1')));
    expect(fs.readFileSync(manifestPath)).toEqual(manifestBefore);

    const rewrite = r.stderr.split('\n').find((line) => line.includes('batch-lane.ts rewrite '));
    expect(rewrite, 'halt prints the resolved rewrite command').toBeDefined();
    const argv = rewrite!.slice(rewrite!.indexOf('rewrite ') + 'rewrite '.length).trim().split(/\s+/);
    // Nine resolved positionals plus --units.
    expect(argv.length).toBe(11);
    expect(argv[0]).toBe(manifestPath);
    const assignmentsPath = argv[1];
    const handoffDir = argv[2];
    expect(argv[3]).toBe('content-' + NETWORK_ID);
    const objectivePath = argv[5];
    expect(objectivePath).toBe(path.join(handoffDir, 'objective.md'));
    expect(argv[7]).toBe('content-writing');
    expect(argv[8]).toBe('write-satellite-batch');
    expect(argv[9]).toBe('--units');
    expect(argv[10].split(',')).toEqual(['site-1/page-01']);

    // The recovery run: the published assignments and the new round's
    // objective exist, the printed command emits the rewrite handoffs.
    writeFile(assignmentsPath, yaml.dump({ batches: [{ batch_id: 1, unit_ids: ['site-1/page-01'] }] }));
    writeFile(objectivePath, 'Write each unit body and evidence draft per its spec_path brief, then run assemble-page.ts for page units.\n');
    const dispatch = await runMain(batchLaneMain, ['rewrite', ...argv], {
      repoRoot: repo.root,
      specRoot: specRoot(repo)
    });
    expectOk(dispatch);
    const handoffFile = fs.readdirSync(handoffDir).find((name) => name.endsWith('.json'));
    expect(handoffFile, 'rewrite emits one handoff').toBeDefined();
    const handoffPath = path.join(handoffDir, handoffFile!);
    const handoff = JSON.parse(fs.readFileSync(handoffPath, 'utf8')) as {
      work: { items: { unit_id: string }[] };
      outputs: { log_path: string };
    };
    expect(handoff.work.items.map((item) => item.unit_id)).toEqual(['site-1/page-01']);

    // The worker's side: body + draft exist, so it runs assemble-page, then
    // logs done; the completion hook records the attempt on the rewrite
    // handoff and the unit reads complete.
    const specPath = path.join(contentDir(repo, 'site-1'), 'briefs', 'page-01.json');
    const assembled = await runMain(assembleMain, [specPath, bodyPath], {
      repoRoot: repo.root,
      specRoot: specRoot(repo)
    });
    expectOk(assembled);
    expect(assembled.stdout).toContain('ASSEMBLY_OK');
    const logPath = path.join(repo.root, handoff.outputs.log_path.replace(/^\/+/, ''));
    const pagePath = path.join(contentDir(repo, 'site-1'), 'pages', 'page-01.md');
    writeFile(logPath, [
      '---',
      'skill: write-satellite-batch',
      'result: DONE',
      'coverage: complete',
      'units:',
      '  - unit_id: site-1/page-01',
      '    result: done',
      '    outputs: [' + JSON.stringify(pagePath) + ']',
      '    findings: []',
      '---',
      '',
      '# worker log',
      ''
    ].join('\n'));
    const evaluation = await runMain(() => {
      evaluateAttempt(handoffPath, logPath);
      return 0;
    }, [], { repoRoot: repo.root, specRoot: specRoot(repo) });
    expectOk(evaluation);
    const status = await runMain(() => {
      const result = unitStatus(path.dirname(manifestPath), { unit_id: 'site-1/page-01' });
      process.stderr.write('UNIT_STATUS:' + result + '\n');
      return 0;
    }, [], { repoRoot: repo.root, specRoot: specRoot(repo) });
    expect(status.stderr).toContain('UNIT_STATUS:complete');

    const second = await runFinalize(repo);
    expectOk(second);
    const units = readManifest(repo).units as { unit_id: string; status: string }[];
    expect(units.find((unit) => unit.unit_id === 'site-1/page-01')?.status).toBe('complete');
    const evidence = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), 'utf8')) as {
      generation?: { body_sha256: string };
    };
    expect(evidence.generation).toBeDefined();
  });

  // Criterion 2: a keep-set slug outside the manifest with unstamped evidence
  // is never a rewrite unit. Both drafts on disk: the halt prints the
  // assemble-page command whose run unblocks finalize. A missing draft: the
  // halt names the missing file and the restore/update-cycle route.
  test('a retained keep-set slug outside the manifest halts with assemble-page or the missing-draft route', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writeAssemblyBrief(repo, 'site-1', 'page-01');
    const draftBody = BODY + '\nSee [the fixture resource](https://d.example/fixture) before filing.\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, draftBody);
    writeUnstampedEvidence(repo, 'site-1', 'page-01', '\n' + draftBody.trimStart(), { slug: 'page-01' });
    writeContentManifest(repo, []);

    const before = snapshotTree(contentDir(repo, 'site-1'));
    const halted = await runFinalize(repo);
    expect(halted.code).toBe(1);
    expect(halted.stderr).toContain('EVIDENCE_UNSTAMPED');
    expect(halted.stderr).toContain('site-1/page-01');
    expect(halted.stderr).toContain('assemble-page.ts');
    expect(halted.stderr).toContain('briefs' + path.sep + 'page-01.json');
    expect(halted.stderr).toContain('bodies' + path.sep + 'page-01.body.md');
    expect(halted.stderr).not.toContain('batch-lane.ts rewrite');
    expectUnchanged(before, snapshotTree(contentDir(repo, 'site-1')));

    // The printed command's own arguments feed the recovery run: the halt
    // resolves spec and body, never the test.
    const assembleLine = halted.stderr.split('\n').find((line) => line.includes('assemble-page.ts '));
    expect(assembleLine, 'halt prints the resolved assemble command').toBeDefined();
    const assembleArgs = assembleLine!.trim().split(/\s+/);
    const assembled = await runMain(assembleMain, assembleArgs.slice(-2), {
      repoRoot: repo.root,
      specRoot: specRoot(repo)
    });
    expectOk(assembled);
    const completed = await runFinalize(repo);
    expectOk(completed);

    // Missing-draft case: the body file is removed and evidence stays
    // unstamped, so no assemble command can close it here.
    fs.rmSync(bodyPath);
    writeUnstampedEvidence(repo, 'site-1', 'page-01', '\n' + draftBody.trimStart(), { slug: 'page-01' });
    const missing = await runFinalize(repo);
    expect(missing.code).toBe(1);
    expect(missing.stderr).toContain('EVIDENCE_UNSTAMPED');
    expect(missing.stderr).toContain('bodies' + path.sep + 'page-01.body.md');
    expect(missing.stderr).toContain('site-1/page-01');
    expect(missing.stderr).not.toContain('assemble-page.ts');
    expect(missing.stderr).not.toContain('batch-lane.ts rewrite');
  });

  // assembly-brief-recorded: when the stale evidence records the brief the
  // page last assembled with, the printed assemble command uses that brief,
  // not the page brief — a swap-repaired page's command names the repair
  // brief, else it refuses the same way the review lane used to.
  test('the EVIDENCE_UNSTAMPED assemble command resolves the recorded brief', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writeAssemblyBrief(repo, 'site-1', 'page-01');
    const repairBriefPath = path.join(contentDir(repo, 'site-1'), 'briefs', 'repairs', 'page-01.json');
    fs.cpSync(
      path.join(contentDir(repo, 'site-1'), 'briefs', 'page-01.json'),
      repairBriefPath,
    );
    const draftBody = BODY + '\nSee [the fixture resource](https://d.example/fixture) before filing.\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, draftBody);
    const finalBody = '\n' + draftBody.trimStart();
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'meta-batch-slot-1',
      tool_use_id: 'batch-1:page-01',
      // The stamp's body hash is deliberately stale so the preflight halts;
      // the recorded brief is the resolution under test.
      generation: {
        source: 'session',
        session_id: 'meta-batch-slot-1',
        tool_use_id: 'batch-1:page-01',
        body_sha256: '0'.repeat(64),
        brief: 'briefs/repairs/page-01.json',
      },
    });
    writeContentManifest(repo, []);

    const halted = await runFinalize(repo);
    expect(halted.code).toBe(1);
    expect(halted.stderr).toContain('EVIDENCE_UNSTAMPED');
    const assembleLine = halted.stderr.split('\n').find((line) => line.includes('assemble-page.ts '));
    expect(assembleLine, 'halt prints the resolved assemble command').toBeDefined();
    expect(assembleLine).toContain('briefs' + path.sep + 'repairs' + path.sep + 'page-01.json');
    const assembleArgs = assembleLine!.trim().split(/\s+/);
    const assembled = await runMain(assembleMain, assembleArgs.slice(-2), {
      repoRoot: repo.root,
      specRoot: specRoot(repo)
    });
    expectOk(assembled);
    const completed = await runFinalize(repo);
    expectOk(completed);
  });

  test('AC6.1 a refusal recorded in evidence lands in refusals.json', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01', {
      refusals: [{
        page_slug: 'page-01',
        planned_anchor: 'Client Home',
        planned_position: 'body',
        planned_target_url: 'https://client.example/',
        reason: 'no_natural_host',
        candidate_section_excerpt: '',
        probe_response: null,
        weaver_recommended_action: 'Re-run link planning with this slug excluded.'
      }]
    });
    writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);
    const r = await runFinalize(repo);
    expectOk(r);
    const refusals = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals.json'), 'utf8')) as {
      refusals: { page_slug: string; reason: string; planned_target_url: string }[];
    };
    expect(refusals.refusals.length).toBe(1);
    expect(refusals.refusals[0].reason).toBe('no_natural_host');
    expect(refusals.refusals[0].planned_target_url).toBe('https://client.example/');
    const explained = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals-explained.md'), 'utf8');
    expect(explained).toBe(renderRefusals(refusals.refusals as Refusal[]));
  });

  test('R1.1 a client-link refusal matching the brief URL omits the client link from the manifest', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }, { slug: 'page-02', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR], 'page-02': [FIXTURE_DILUTOR] });
    // page-01: assembly left the client link out and recorded the refusal.
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nSee [Client Home](https://client.example/) for service.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01', {
      refusals: [{
        page_slug: 'page-01',
        planned_anchor: 'Client Home',
        planned_position: 'body',
        planned_target_url: 'https://client.example/',
        reason: 'no_natural_host',
        candidate_section_excerpt: 'Intro paragraph one.',
        probe_response: null,
        weaver_recommended_action: 'Re-run link planning with this slug excluded.'
      }]
    });
    writeEvidence(repo, 'site-1', 'page-02');
    writeContentManifest(repo, [pageUnit('site-1', 'page-01'), pageUnit('site-1', 'page-02')]);

    const r = await runFinalize(repo);
    expectOk(r);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { kind: string; target_url: string }[] }[];
    };
    const p1 = manifest.pages.find((p) => p.slug === 'page-01')!;
    expect(p1.links.some((l) => l.kind === 'client')).toBe(false);
    const p2 = manifest.pages.find((p) => p.slug === 'page-02')!;
    expect(p2.links.some((l) => l.kind === 'client' && l.target_url === 'https://client.example/')).toBe(true);
    const refusals = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals.json'), 'utf8')) as { refusals: { page_slug: string }[] };
    expect(refusals.refusals.map((entry) => entry.page_slug)).toEqual(['page-01']);
  });

  test('D7 the manifest records the emitted phrased anchor text, never the planning suggestion', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    // The writer phrased the partial_match anchor: the assembled body carries
    // the phrased text, which differs from both the page title and the brief's
    // planned anchor_text.
    const PHRASED = 'this Tucson plumbing crew';
    writePage(repo, 'site-1', 'page-01', 'article', BODY + '\nSee [' + PHRASED + '](https://client.example/) for service.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article', null, { ...CLIENT_LINK, anchor_type: 'partial_match' });
    writeEvidence(repo, 'site-1', 'page-01');
    writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);
    const planPath = path.join(contentDir(repo, 'site-1'), 'link-plan.json');
    const planBytesBefore = fs.readFileSync(planPath);

    const r = await runFinalize(repo);
    expectOk(r);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { kind: string; anchor_text: string; target_url: string }[] }[];
    };
    const p1 = manifest.pages.find((p) => p.slug === 'page-01')!;
    const clientLinks = p1.links.filter((l) => l.kind === 'client');
    expect(clientLinks).toEqual([
      { kind: 'client', anchor_text: PHRASED, anchor_type: 'partial_match', target_url: 'https://client.example/', position: 'body' }
    ]);
    expect(fs.readFileSync(planPath)).toEqual(planBytesBefore);
  });

  test('AC6.2 skips a site with no page evidence and writes nothing for it', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeSitemap(repo, 'site-2', pages);
    writeLinkPlan(repo, 'site-2', pages);
    writeDilutors(repo, 'site-2', { 'page-01': [FIXTURE_DILUTOR] });
    writePage(repo, 'site-2', 'page-01', 'article', BODY);
    writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);

    const r = await runFinalize(repo);
    expectOk(r);
    const dir2 = contentDir(repo, 'site-2');
    expect(fs.existsSync(path.join(dir2, 'weave-manifest.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir2, 'refusals.json'))).toBe(false);
    expect(fs.existsSync(path.join(dir2, 'refusals-explained.md'))).toBe(false);
    expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'))).toBe(true);
  });

  test('AC6.3 a valid choice swaps dilutors; a rerun applies nothing new', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }, { slug: 'page-02', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: OLD_URL, title: 'Old Resource' }],
      'page-02': [{ url: OLD_URL, title: 'Old Resource' }]
    });
    const body = 'Intro.\n\nSee [Old Resource](' + OLD_URL + ') here.\n';
    const p1 = writePage(repo, 'site-1', 'page-01', 'article', body);
    const p2 = writePage(repo, 'site-1', 'page-02', 'article', body);
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02']);
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea(dilutorIdea('idea-d1'))])],
        gate_intent: null
      }
    ]);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: [
        { slug: 'page-01', body_sha256: pageBodySha256(p1) },
        { slug: 'page-02', body_sha256: pageBodySha256(p2) }
      ],
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    writeContentManifest(repo, []);

    const planPath = path.join(contentDir(repo, 'site-1'), 'link-plan.json');
    const planBytesBefore = fs.readFileSync(planPath);
    const r = await runFinalize(repo);
    expectOk(r);
    // The plan file is read-only for this stage: bytes are identical before
    // and after finalize, swaps included.
    expect(fs.readFileSync(planPath)).toEqual(planBytesBefore);
    const dilutorsPath = path.join(contentDir(repo, 'site-1'), 'dilutors.json');
    const dilutors = JSON.parse(fs.readFileSync(dilutorsPath, 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    for (const page of dilutors.pages) {
      expect(page.dilutors.map((d) => d.url)).toEqual([NEW_A]);
    }
    const outcomes = outcomesFor(repo);
    expect(outcomes.get('idea-d1')).toMatchObject({ status: 'pending' });

    const planBytes = fs.readFileSync(planPath);
    const dilutorBytes = fs.readFileSync(dilutorsPath);
    const rerun = await runFinalize(repo);
    expectOk(rerun);
    expect(fs.readFileSync(planPath)).toEqual(planBytes);
    expect(fs.readFileSync(dilutorsPath)).toEqual(dilutorBytes);
  });

  test('AC6.4 a valid null choice rejects NO_REPLACEMENT_CHOSEN; invalid choice untouched', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [{ url: OLD_URL, title: 'Old Resource' }] });
    const body = 'Intro.\n\nSee [Old Resource](' + OLD_URL + ') here.\n';
    const p1 = writePage(repo, 'site-1', 'page-01', 'article', body);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    writeEvidence(repo, 'site-1', 'page-01');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea(dilutorIdea('idea-null')), pendingIdea(dilutorIdea('idea-bad'))])],
        gate_intent: null
      }
    ]);
    const pageBytes = fs.readFileSync(p1);
    const dilutorsPath = path.join(contentDir(repo, 'site-1'), 'dilutors.json');
    const dilutorsBytes = fs.readFileSync(dilutorsPath);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-null', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-null',
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: [{ slug: 'page-01', body_sha256: pageBodySha256(p1) }],
      dilutor_url: null,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const badChoicePath = writeChoice(repo, 'site-1', 'cycle-1', 'idea-bad', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-bad',
      candidate_urls: [NEW_B, NEW_A],
      judged_sources: [{ slug: 'page-01', body_sha256: pageBodySha256(p1) }],
      dilutor_url: NEW_B,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const badBytes = fs.readFileSync(badChoicePath);
    writeContentManifest(repo, []);

    const r = await runFinalize(repo);
    expectOk(r);
    const outcomes = outcomesFor(repo);
    expect(outcomes.get('idea-null')).toMatchObject({ status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN' });
    expect(outcomes.get('idea-bad')).toMatchObject({ status: 'pending' });
    expect(fs.readFileSync(p1)).toEqual(pageBytes);
    expect(fs.readFileSync(dilutorsPath)).toEqual(dilutorsBytes);
    expect(fs.readFileSync(badChoicePath)).toEqual(badBytes);
  });

  // withdrawn-dilutor-drop criterion 9: finalize applies the drop before
  // building the manifest — the URL leaves every dilutors row carrying it
  // (the row survives empty), the outcome records dilutor_url: null, and
  // neither the manifest links nor placed_dilutor_urls name the withdrawn
  // URL. The drop fires identically for an empty candidate list with no
  // choice file, a valid null choice even while live candidates remain
  // (the design's second correction), and a stored NO_REPLACEMENT_CHOSEN
  // rejection on the withdrawn URL (criterion 4's open-cycle arm).
  test.each(['empty', 'null-choice', 'stored-reject'])('criterion 9 (%s): finalize applies the drop on a never-deployed site — outcome, rows and manifest lose the withdrawn URL', async (mode) => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }, { slug: 'page-02', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    // page-01's row holds only W and empties; page-02 carries W beside a
    // surviving URL. The drop scopes to every row carrying the URL, never
    // to the idea's judged_sources alone.
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: OLD_URL, title: 'Old Resource' }],
      'page-02': [{ url: OLD_URL, title: 'Old Resource' }, { url: NEW_A, title: 'New Resource' }]
    });
    const body = 'Intro.\n\nSee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writePage(repo, 'site-1', 'page-02', 'article', body + '\nAlso [New Resource](' + NEW_A + ').\n');
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02']);
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea({
          kind: 'dilutor_refresh', idea_id: 'idea-drop', replace_url: OLD_URL,
          candidate_urls: mode === 'empty' ? [] : [NEW_B], slugs: ['page-01', 'page-02']
        })])],
        gate_intent: null
      }
    ]);
    // withdrawn_dilutors makes the replace_url withdrawn: in the empty mode
    // no fitting replacement was named network-wide; in the other modes the
    // choice exists or existed but the withdrawal owns the outcome.
    const ledgerFile = path.join(repo.control, 'ledger.json');
    writeJson(ledgerFile, {
      ...(JSON.parse(fs.readFileSync(ledgerFile, 'utf8')) as Record<string, unknown>),
      withdrawn_dilutors: [{ url: OLD_URL, withdrawn_at: '2026-09-02T12:00:00Z', cycle_id: 'cycle-1' }]
    });
    if (mode === 'null-choice') {
      writeChoice(repo, 'site-1', 'cycle-1', 'idea-drop', {
        cycle_id: 'cycle-1',
        idea_id: 'idea-drop',
        candidate_urls: [NEW_B],
        judged_sources: ['page-01', 'page-02'].map((slug) => ({
          slug,
          body_sha256: pageBodySha256(path.join(contentDir(repo, 'site-1'), 'pages', slug + '.md'))
        })),
        dilutor_url: null,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
    }
    if (mode === 'stored-reject') {
      const stored = JSON.parse(fs.readFileSync(ledgerFile, 'utf8')) as {
        update_cycles: { sites: { ideas: { outcome: Record<string, unknown> }[] }[] }[]
      };
      stored.update_cycles[0].sites[0].ideas[0].outcome = {
        status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'previous choice chose null'
      };
      writeJson(ledgerFile, stored);
    }
    writeContentManifest(repo, []);

    const r = await runFinalize(repo);
    expectOk(r);
    const outcomes = outcomesFor(repo);
    expect(outcomes.get('idea-drop')).toMatchObject({
      status: 'applied',
      slugs: ['page-01', 'page-02'],
      dilutor_url: null
    });
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[]
    };
    expect(dilutors.pages.find((page) => page.slug === 'page-01')!.dilutors).toEqual([]);
    expect(dilutors.pages.find((page) => page.slug === 'page-02')!.dilutors.map((entry) => entry.url)).toEqual([NEW_A]);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { target_url: string }[] }[];
      placed_dilutor_urls: { url: string }[]
    };
    for (const page of manifest.pages) {
      expect(page.links.some((link) => link.target_url === OLD_URL), page.slug + ' links').toBe(false);
    }
    expect(manifest.placed_dilutor_urls.some((entry) => entry.url === OLD_URL)).toBe(false);
    // A rerun is a no-op: the applied null record is terminal.
    const dilutorsBytes = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'));
    const r2 = await runFinalize(repo);
    expectOk(r2);
    expect(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'))).toEqual(dilutorsBytes);
    expect(outcomesFor(repo).get('idea-drop')).toMatchObject({ status: 'applied', dilutor_url: null });
  });

  test('AC6.5 page ideas apply, reject SOURCE_CHANGED, or stay pending; dilutor applies after repair', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [
      { slug: 'page-01', page_kind: 'article' },
      { slug: 'page-02', page_kind: 'article' },
      { slug: 'page-03', page_kind: 'article' }
    ];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR], 'page-02': [FIXTURE_DILUTOR], 'page-03': [FIXTURE_DILUTOR] });
    const bound1 = pageBodySha256(writePage(repo, 'site-1', 'page-01', 'article', BODY));
    const bound2 = pageBodySha256(writePage(repo, 'site-1', 'page-02', 'article', BODY));
    const bound3 = pageBodySha256(writePage(repo, 'site-1', 'page-03', 'article', BODY));
    // p2 body changes after its bound hash was taken: the assembly-refused case.
    writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nPost-prep edit paragraph.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article', { cycle_id: 'cycle-1', ideas: [], bound_body_sha256: bound1 });
    writeBrief(repo, 'site-1', 'page-02', 'article', { cycle_id: 'cycle-1', ideas: [], bound_body_sha256: bound2 });
    writeBrief(repo, 'site-1', 'page-03', 'article', { cycle_id: 'cycle-1', ideas: [], bound_body_sha256: bound3 });
    writeEvidence(repo, 'site-1', 'page-01', { cycleId: 'cycle-1', ideaIds: ['idea-applied'] });
    writeEvidence(repo, 'site-1', 'page-03');
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02', 'page-03']);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea(refreshIdea('idea-applied', 'page-01', bound1)),
          pendingIdea(refreshIdea('idea-changed', 'page-02', bound2)),
          pendingIdea(refreshIdea('idea-pending', 'page-03', bound3)),
          pendingIdea(dilutorIdea('idea-d1'))
        ])],
        gate_intent: null
      }
    ]);
    writeContentManifest(repo, []);

    const r = await runFinalize(repo);
    expectOk(r);
    const outcomes = outcomesFor(repo);
    expect(outcomes.get('idea-applied')).toMatchObject({ status: 'applied', slugs: ['page-01'], dilutor_url: null });
    expect(outcomes.get('idea-changed')).toMatchObject({ status: 'rejected', reason: 'SOURCE_CHANGED' });
    expect(outcomes.get('idea-pending')).toMatchObject({ status: 'pending' });
    expect(outcomes.get('idea-d1')).toMatchObject({ status: 'pending' });
  });

  test('AC6.5 a dilutor idea is applied with slugs and URL once every source body links it', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [{ url: NEW_A, title: 'New Resource' }] });
    const swappedBody = 'Intro.\n\nSee [New Resource](' + NEW_A + ') here.\n';
    const p1 = writePage(repo, 'site-1', 'page-01', 'article', swappedBody);
    writeWeaveManifest(repo, 'site-1', ['page-01']);
    writeEvidence(repo, 'site-1', 'page-01');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [pendingIdea(dilutorIdea('idea-d1'))])],
        gate_intent: null
      }
    ]);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: [{ slug: 'page-01', body_sha256: pageBodySha256(p1) }],
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    writeContentManifest(repo, []);

    const r = await runFinalize(repo);
    expectOk(r);
    expect(outcomesFor(repo).get('idea-d1')).toMatchObject({
      status: 'applied',
      slugs: ['page-01'],
      dilutor_url: NEW_A
    });
  });

  test('R2.2 two spanning dilutor ideas: two choice units, finalize applies both swaps, shared page carries both URLs', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const OLD2_URL = 'https://old.example/res-2';
    const sitePages = Array.from({ length: 15 }, (_, i) => ({
      slug: 'page-' + String(i + 1).padStart(2, '0'),
      page_kind: 'article'
    }));
    writeSitemap(repo, 'site-1', sitePages);
    writeLinkPlan(repo, 'site-1', sitePages);
    writeJson(path.join(repo.artifact, 'site-1', '01-persona/persona.json'), { ...PERSONA, editorial_identity: IDENTITY });
    writeJson(path.join(repo.artifact, 'site-1', '02-schema/schema.json'), { pages: {} });
    writeDirectionForSite(repo.artifact, 'site-1');
    const inD1 = (slug: string) => slug <= 'page-08';
    const inD2 = (slug: string) => slug >= 'page-08';
    writeDilutors(repo, 'site-1', Object.fromEntries(sitePages.map((p) => {
      const dilutors = [];
      if (inD1(p.slug)) dilutors.push({ url: OLD_URL, title: 'Old Resource' });
      if (inD2(p.slug)) dilutors.push({ url: OLD2_URL, title: 'Old Resource Two' });
      return [p.slug, dilutors];
    })));
    for (const p of sitePages) {
      const links = [];
      if (inD1(p.slug)) links.push('See [Old Resource](' + OLD_URL + ') here.');
      if (inD2(p.slug)) links.push('Also [Old Two](' + OLD2_URL + ') there.');
      writePage(repo, 'site-1', p.slug, 'article', 'Intro.\n\n' + links.join('\n\n') + '\n');
      writeEvidence(repo, 'site-1', p.slug);
    }
    writeWeaveManifest(repo, 'site-1', sitePages.map((p) => p.slug));
    writePools(repo);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] }),
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d2', replace_url: OLD2_URL, candidate_urls: [NEW_B, NEW_A] })
        ])],
        gate_intent: null
      }
    ]);

    const prep = await runPrep(repo);
    expectOk(prep);
    const manifest = readManifest(repo);
    const choiceUnits = manifest.units.filter((u) => u.unit_type === 'dilutor_choice');
    expect(choiceUnits.length).toBe(2);
    expect(new Set(choiceUnits.map((u) => u.unit_id))).toEqual(new Set([
      'site-1/dilutor-choice-cycle-1-idea-d1',
      'site-1/dilutor-choice-cycle-1-idea-d2'
    ]));
    const idea1Sources = ['page-01', 'page-02', 'page-03', 'page-04', 'page-05', 'page-06', 'page-07', 'page-08'];
    const idea2Sources = ['page-08', 'page-09', 'page-10', 'page-11', 'page-12', 'page-13', 'page-14', 'page-15'];
    const brief1 = JSON.parse(fs.readFileSync(path.join(
      repo.artifact, 'site-1/04-content/briefs/dilutor-choice-cycle-1-idea-d1.json'
    ), 'utf8')) as { update: { sources: { slug: string }[] } };
    const brief2 = JSON.parse(fs.readFileSync(path.join(
      repo.artifact, 'site-1/04-content/briefs/dilutor-choice-cycle-1-idea-d2.json'
    ), 'utf8')) as { update: { sources: { slug: string }[] } };
    expect(brief1.update.sources.map((s) => s.slug)).toEqual(idea1Sources);
    expect(brief2.update.sources.map((s) => s.slug)).toEqual(idea2Sources);

    const hashOf = (slug: string) => pageBodySha256(path.join(contentDir(repo, 'site-1'), 'pages', slug + '.md'));
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: idea1Sources.map((slug) => ({ slug, body_sha256: hashOf(slug) })),
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d2', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d2',
      candidate_urls: [NEW_B, NEW_A],
      judged_sources: idea2Sources.map((slug) => ({ slug, body_sha256: hashOf(slug) })),
      dilutor_url: NEW_B,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });

    const fin = await runFinalize(repo);
    expectOk(fin);
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[];
    };
    const urlsOf = (slug: string) => dilutors.pages.find((p) => p.slug === slug)!.dilutors.map((d) => d.url);
    expect(urlsOf('page-08')).toEqual([NEW_A, NEW_B]);
    expect(urlsOf('page-01')).toEqual([NEW_A]);
    expect(urlsOf('page-15')).toEqual([NEW_B]);
    // Bodies are untouched by finalize: page-08 still links both replace_urls.
    const body8 = parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'page-08.md'), 'utf8')).body;
    expect(bodyLinks(body8).filter((l) => l.target_url === OLD_URL).length).toBe(1);
    expect(bodyLinks(body8).filter((l) => l.target_url === OLD2_URL).length).toBe(1);
    const outcomes = outcomesFor(repo);
    expect(outcomes.get('idea-d1')).toMatchObject({ status: 'pending' });
    expect(outcomes.get('idea-d2')).toMatchObject({ status: 'pending' });
  });

  test('AC6.5 all outcome writes go through updateNetworkLedger; no direct ledger write', () => {
    const source = fs.readFileSync(FINALIZE, 'utf8');
    expect(source).toContain('updateNetworkLedger');
    expect(source).not.toContain('ledger.json');
    const suspicious = source
      .split('\n')
      .filter((line) => /writeFileSync|renameSync|atomicWrite/.test(line))
      .filter((line) => /ledger|Ledger/.test(line));
    expect(suspicious).toEqual([]);
  });
});

// content-prune-replan: finalize admits only keep-set slugs — sitemap slugs
// plus pending non-rejected new_article effective slugs. Stray evidence is
// never assembled, never collects refusals and never reaches the weave
// manifest.
describe('content-prune finalize', () => {
  function strayRefusal(slug: string): Record<string, unknown> {
    return {
      page_slug: slug,
      planned_anchor: 'Client Home',
      planned_position: 'body',
      planned_target_url: 'https://client.example/',
      reason: 'no_natural_host',
      candidate_section_excerpt: '',
      probe_response: null,
      weaver_recommended_action: 'Re-run link planning with this slug excluded.'
    };
  }

  test('C5: stray evidence outside the keep-set is neither assembled nor reported', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    // Stray 1: an unstamped evidence file for a non-sitemap slug with no body
    // draft, carrying a refusal. The old assembly loop halts on it.
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'ghost.json'), {
      _schema_version: '1.0.0',
      slug: 'ghost',
      meta_description: 'Description for ghost',
      anchor_judgments_body_sha256: hash('ghost'),
      anchor_judgments: [],
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'meta-batch-slot-1',
      tool_use_id: 'batch-1:ghost',
      refusals: [strayRefusal('ghost')]
    });
    // Stray 2: a stamped evidence file plus page for a non-sitemap slug — the
    // old extras append listed it and collected its refusal.
    writePage(repo, 'site-1', 'ghost2', 'article', BODY);
    writeEvidence(repo, 'site-1', 'ghost2', { refusals: [strayRefusal('ghost2')] });
    writeContentManifest(repo, [pageUnit('site-1', 'page-01')]);

    const r = await runFinalize(repo);
    expectOk(r);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string }[];
    };
    expect(validateManifest(manifest), JSON.stringify(validateManifest.errors)).toBe(true);
    expect(manifest.pages.map((p) => p.slug)).toEqual(['page-01']);
    const refusals = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals.json'), 'utf8')) as {
      refusals: unknown[];
    };
    expect(refusals.refusals).toEqual([]);
    expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), 'pages', 'ghost.md'))).toBe(false);
  });

  test('C5: a pending non-sitemap new_article slug orders after sitemap pages', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR] });
    writeJson(path.join(repo.artifact, 'site-1', '01-persona/persona.json'), { ...PERSONA, editorial_identity: IDENTITY });
    writeJson(path.join(repo.artifact, 'site-1', '02-schema/schema.json'), { pages: {} });
    writeDirectionForSite(repo.artifact, 'site-1');
    writePools(repo);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          {
            idea: {
              kind: 'new_article',
              idea_id: 'idea-new',
              subject: 'tankless water heaters',
              title: 'Fresh Post',
              slug: 'fresh-post',
              page_kind: 'article',
              group: 'Pipes',
              rationale: 'fresh'
            },
            outcome: { status: 'pending' },
            planned_slug: 'fresh-post'
          }
        ])],
        gate_intent: null
      }
    ]);
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writePage(repo, 'site-1', 'fresh-post', 'article', BODY);
    writeBrief(repo, 'site-1', 'fresh-post', 'article');
    writeEvidence(repo, 'site-1', 'fresh-post');
    // A stray slug no pending idea names: dropped by the keep-set filter.
    writePage(repo, 'site-1', 'not-kept', 'article', BODY);
    writeEvidence(repo, 'site-1', 'not-kept');
    writeContentManifest(repo, [pageUnit('site-1', 'page-01'), pageUnit('site-1', 'fresh-post')]);

    const r = await runFinalize(repo);
    expectOk(r);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string }[];
    };
    expect(manifest.pages.map((p) => p.slug)).toEqual(['page-01', 'fresh-post']);

    const prep = await runPrep(repo);
    expectOk(prep);
    for (const rel of ['pages/fresh-post.md', 'evidence/fresh-post.json']) {
      expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), rel)), rel + ' pruned').toBe(true);
    }
    expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), 'pages', 'not-kept.md'))).toBe(false);
    expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), 'evidence', 'not-kept.json'))).toBe(false);
  });

  test('C7: a sitemap-appended new_article is listed and survives prep pending and applied', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    const pages = [{ slug: 'page-01', page_kind: 'article' }, { slug: 'fresh-post', page_kind: 'article' }];
    writeSitemap(repo, 'site-1', pages);
    writeLinkPlan(repo, 'site-1', pages);
    writeDilutors(repo, 'site-1', { 'page-01': [FIXTURE_DILUTOR], 'fresh-post': [FIXTURE_DILUTOR] });
    writeJson(path.join(repo.artifact, 'site-1', '01-persona/persona.json'), { ...PERSONA, editorial_identity: IDENTITY });
    writeJson(path.join(repo.artifact, 'site-1', '02-schema/schema.json'), { pages: {} });
    writeDirectionForSite(repo.artifact, 'site-1');
    writePools(repo);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          {
            idea: {
              kind: 'new_article',
              idea_id: 'idea-new',
              subject: 'tankless water heaters',
              title: 'Fresh Post',
              slug: 'fresh-post',
              page_kind: 'article',
              group: 'Pipes',
              rationale: 'fresh'
            },
            outcome: { status: 'pending' },
            planned_slug: 'fresh-post'
          }
        ])],
        gate_intent: null
      }
    ]);
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writePage(repo, 'site-1', 'fresh-post', 'article', BODY);
    writeBrief(repo, 'site-1', 'fresh-post', 'article');
    writeEvidence(repo, 'site-1', 'fresh-post', { cycleId: 'cycle-1', ideaIds: ['idea-new'] });
    writeContentManifest(repo, [pageUnit('site-1', 'page-01'), pageUnit('site-1', 'fresh-post')]);

    const whilePending = await runPrep(repo);
    expectOk(whilePending);
    for (const rel of ['pages/fresh-post.md', 'evidence/fresh-post.json']) {
      expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), rel)), rel + ' pruned while pending').toBe(true);
    }

    const r = await runFinalize(repo);
    expectOk(r);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string }[];
    };
    expect(manifest.pages.map((p) => p.slug)).toEqual(['page-01', 'fresh-post']);
    expect(outcomesFor(repo).get('idea-new')).toMatchObject({ status: 'applied', slugs: ['fresh-post'] });

    const afterApplied = await runPrep(repo);
    expectOk(afterApplied);
    for (const rel of ['pages/fresh-post.md', 'evidence/fresh-post.json']) {
      expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), rel)), rel + ' pruned after applied').toBe(true);
    }
  });
});

// finalize-no-clock: finalize writes no clock into the per-site files, so a
// rerun with unchanged inputs produces byte-identical bytes and an unchanged
// weave_manifest build-input hash, and a one-site edit touches no other site
// (#860: the stamped manifest is hashed raw into every site's build inputs).
describe('clock-free finalize', () => {
  afterEach(() => setSystemTime());

  const SITE_FILES = ['weave-manifest.json', 'refusals.json', 'refusals-explained.md'] as const;

  function siteFiles(repo: RepoFixture, siteId: string): Map<string, Buffer> {
    const dir = contentDir(repo, siteId);
    const out = new Map<string, Buffer>();
    for (const name of SITE_FILES) {
      const file = path.join(dir, name);
      if (fs.existsSync(file)) out.set(name, fs.readFileSync(file));
    }
    return out;
  }

  async function weaveManifestHash(repo: RepoFixture, siteId: string): Promise<string> {
    return (await currentBuildInputHashes(path.join(repo.artifact, siteId))).weave_manifest;
  }

  // One article per site; site-1's page links the fixture dilutor so its
  // manifest carries a placed_dilutor_urls row.
  function writeStableRepo(): RepoFixture {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) {
      const pages = [{ slug: 'page-01', page_kind: 'article' }];
      writeSitemap(repo, siteId, pages);
      writeLinkPlan(repo, siteId, pages);
      writeDilutors(repo, siteId, { 'page-01': [FIXTURE_DILUTOR] });
      writePage(repo, siteId, 'page-01', 'article',
        BODY + '\nSee [the fixture resource](https://d.example/fixture) before filing.\n');
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'page-01');
    }
    writeContentManifest(repo, [pageUnit('site-1', 'page-01'), pageUnit('site-2', 'page-01')]);
    return repo;
  }

  test('criterion 1: a second finalize at a later clock leaves every site byte-identical with an unchanged weave_manifest hash', async () => {
    const repo = writeStableRepo();

    setSystemTime(new Date('2026-11-23T10:00:00Z'));
    const first = await runFinalize(repo);
    expectOk(first);
    const before = new Map(await Promise.all(['site-1', 'site-2'].map(async (siteId) =>
      [siteId, { files: siteFiles(repo, siteId), hash: await weaveManifestHash(repo, siteId) }] as const
    )));
    for (const siteId of ['site-1', 'site-2']) {
      expect(before.get(siteId)!.files.size, siteId + ' outputs written').toBe(SITE_FILES.length);
    }

    setSystemTime(new Date('2026-11-24T10:00:00Z'));
    const second = await runFinalize(repo);
    expectOk(second);

    for (const siteId of ['site-1', 'site-2']) {
      const after = { files: siteFiles(repo, siteId), hash: await weaveManifestHash(repo, siteId) };
      const prior = before.get(siteId)!;
      for (const name of SITE_FILES) {
        expect(after.files.get(name)?.equals(prior.files.get(name)!), siteId + '/' + name + ' changed between runs').toBe(true);
      }
      expect(after.hash, siteId + ' weave_manifest input hash changed').toBe(prior.hash);
    }
  });

  test('criterion 2: a re-assembled page through assemble-page.ts changes only its own site', async () => {
    const repo = writeStableRepo();

    setSystemTime(new Date('2026-11-23T10:00:00Z'));
    const first = await runFinalize(repo);
    expectOk(first);
    const site1ManifestBefore = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'));
    const site2Before = { files: siteFiles(repo, 'site-2'), hash: await weaveManifestHash(repo, 'site-2') };

    // Re-assemble site-1/page-01 from a changed body between the two runs.
    const draftBody = '\nA revised intro paragraph.\n\nSee [the fixture resource](https://d.example/fixture) before filing.\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, draftBody);
    writeAssemblyBrief(repo, 'site-1', 'page-01');
    writeUnstampedEvidence(repo, 'site-1', 'page-01', draftBody, { slug: 'page-01' });
    const assembled = await runMain(assembleMain, [path.join(contentDir(repo, 'site-1'), 'briefs', 'page-01.json'), bodyPath], {
      repoRoot: repo.root,
      specRoot: specRoot(repo)
    });
    expectOk(assembled);

    setSystemTime(new Date('2026-11-24T10:00:00Z'));
    const second = await runFinalize(repo);
    expectOk(second);

    // The edited page lands: site-1's manifest carries the new body hash.
    const site1ManifestAfter = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'));
    expect(site1ManifestAfter.equals(site1ManifestBefore), 'site-1 weave-manifest.json unchanged after its page was re-assembled').toBe(false);

    // No other site moved: site-2's three files and input hash are untouched.
    const site2After = { files: siteFiles(repo, 'site-2'), hash: await weaveManifestHash(repo, 'site-2') };
    for (const name of SITE_FILES) {
      expect(site2After.files.get(name)?.equals(site2Before.files.get(name)!), 'site-2/' + name + ' changed').toBe(true);
    }
    expect(site2After.hash, 'site-2 weave_manifest input hash changed').toBe(site2Before.hash);
  });
});
