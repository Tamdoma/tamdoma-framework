import { afterEach, expect, test } from 'bun:test';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import {
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
} from '../scripts/content-weaver-contract';
import { main as assembleMain } from '../scripts/assemble-page';
import { main as finalizeMain } from '../scripts/finalize-network';
import { main as prepMain } from '../scripts/prepare-briefs';
import { main as verifyMain } from '../scripts/verify-network';
import { runMain } from './run-in-process';
import { writeDirectionForSite } from './direction-fixture';
import { resetWorkspaceCache } from '../../../hooks/infrastructure/paths';
import { sealSkippedReview } from '../../../workflow/scripts/lib/skipped-review-seal';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SKILL_SCRIPTS = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts');
const PREP = path.join(SKILL_SCRIPTS, 'prepare-briefs.ts');
const ASSEMBLE = path.join(SKILL_SCRIPTS, 'assemble-page.ts');
const FINALIZE = path.join(SKILL_SCRIPTS, 'finalize-network.ts');
const VERIFY = path.join(SKILL_SCRIPTS, 'verify-network.ts');
// The criterion-9 gate greps this directory for provider token literals, so
// this test builds them by concatenation (and avoids the words in names) or the
// grep would match the test itself.
const BANNED_ENV_API_KEY = 'ANTHROP' + 'IC_API_KEY';
const BANNED_TOKENS = ['LLM_' + 'PRO' + 'VIDER', 'LLM_' + 'CAP' + 'TURE'];

const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'negative-test-2026-01';
// The plan-fixed identity every prep brief and persona fixture carries now
// that page-brief.schema.json requires it.
const IDENTITY = {
  identity_id: 'ed-01',
  site_reason: 'fixture site reason',
  topic_focus: 'fixture topic focus',
  research_method: 'fixture research method',
  voice: 'fixture voice'
};
const CLIENT_URL = 'https://client.example/';
const DILUTOR = { url: 'https://dilutor.example/drain-care', title: 'Drain Care Basics' };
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
const CLIENT_ANCHOR = 'Client Home';

const tmpRoots: string[] = [];

afterEach(() => {
  while (tmpRoots.length > 0) fs.rmSync(tmpRoots.pop()!, { recursive: true, force: true });
});

function writeJson(file: string, value: unknown): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

function writeFile(file: string, content: string): void {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, content);
}

// One content-verify phase entry: the seo workspace selector plus the
// workspace state whose blueprint/binding/phase/index/entered_at identify
// the cycle verify gates on.
function seedPhaseEntry(repo: RepoFixture): void {
  const rootState = path.join(repo.root, '.spec', 'orchestrator', 'state.md');
  writeFile(rootState, '---\nworkspace: seo\n---\n');
  const wsState = path.join(repo.root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
  const fields: Record<string, string> = {
    mode: 'blueprint',
    blueprint: 'satellite-network-v2',
    phase: 'content-verify',
    current_phase_index: '7',
    phase_entered_at: '1000',
    blueprint_bindings: '{"network_id":"' + NETWORK_ID + '"}',
    selected_extension_ids: '[]'
  };
  const lines = Object.entries(fields).map(([key, value]) => key + ': ' + value);
  writeFile(wsState, '---\n' + lines.join('\n') + '\n---\n\n# state\n');
  resetWorkspaceCache();
}

interface RepoFixture {
  root: string;
  control: string;
  artifact: string;
}

function makeRepo(): RepoFixture {
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'content-batch-negative-')));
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
  const workerSkillDir = path.join(root, '.claude/skills/write-satellite-batch');
  fs.mkdirSync(workerSkillDir, { recursive: true });
  fs.writeFileSync(path.join(workerSkillDir, 'SKILL.md'),
    '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
  const repo = { root, control, artifact };
  // copy-judgment-bound: the copy gate binds its cycle to the content-verify
  // phase entry, so every fixture seeds the workspace state the entry read
  // resolves against.
  seedPhaseEntry(repo);
  return repo;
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

// Shape-valid chrome.json for the verify chrome gate. The fixture sitemap
// has only a home page and articles, so sectionRoots is empty and nav_labels
// must be too. Every string embeds the site id like chromeJsonFixture.
function chromeJsonFor(siteId: string): Record<string, unknown> {
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    nav_routes: [],
    nav_labels: {},
    menu_label: 'Menu ' + siteId,
    not_found: { heading: 'Not found ' + siteId, body: 'Missing page copy for ' + siteId + '.', return_link: 'Return ' + siteId },
    footer_line: 'Footer line for ' + siteId + '.'
  };
}

function writeLedger(repo: RepoFixture, siteIds: string[]): void {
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
    update_cycles: []
  });
}

interface PageSpec {
  slug: string;
  page_kind: string;
  display_title: string;
}

function writeSite(repo: RepoFixture, siteId: string, sitePages: PageSpec[]): void {
  const root = path.join(repo.artifact, siteId);
  writeJson(path.join(root, '01-persona/persona.json'), { ...PERSONA, editorial_identity: IDENTITY });
  writeJson(path.join(root, '02-schema/schema.json'), { pages: {} });
  writeJson(path.join(root, '03-ia/sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: 'info_or_blog',
    niche: 'plumbing',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed',
    pages: sitePages.map((p) => p.page_kind === 'home'
      ? { url_path: '/', slug: p.slug, page_kind: p.page_kind, parent_url_path: null, display_title: p.display_title, depth: 0 }
      : { url_path: '/' + p.slug, slug: p.slug, page_kind: p.page_kind, parent_url_path: '/', display_title: p.display_title, depth: 1 })
  });
  writeJson(path.join(root, '04-content/link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: CLIENT_URL,
    site_placement: 'footer',
    total_pages: sitePages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: sitePages.map((p) => ({
      slug: p.slug,
      page_kind: p.page_kind,
      client_link: {
        url: CLIENT_URL,
        anchor_type: 'branded',
        anchor_text: CLIENT_ANCHOR,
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
    dilutor_count_range: { min: 1, max: 1 },
    pages: sitePages.map((p) => ({
      slug: p.slug,
      dilutors: [{ ...DILUTOR, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }]
    }))
  });
  writeJson(path.join(root, '04-content/chrome.json'), chromeJsonFor(siteId));
  writeDirectionForSite(repo.artifact, siteId);
}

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
    client: { name: 'Client Co', website: CLIENT_URL },
    geographies: []
  });
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

const SCRIPT_MAINS: [string, (args: string[]) => number | Promise<number>][] = [
  [PREP, prepMain],
  [ASSEMBLE, assembleMain],
  [FINALIZE, finalizeMain],
  [VERIFY, verifyMain]
];

// In-process equivalent of the old Bun.spawnSync + scrubbedEnv: runMain binds
// the fixture root/spec root and the env override keeps the banned provider
// key absent for the call's duration, same as the deleted env entry did.
async function runScript(repo: RepoFixture, script: string, args: string[]): Promise<RunResult> {
  const entry = SCRIPT_MAINS.find(([p]) => p === script);
  if (!entry) throw new Error('unknown script: ' + script);
  return runMain(entry[1], args, {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec'),
    env: { [BANNED_ENV_API_KEY]: undefined }
  });
}

function expectOk(r: RunResult): void {
  expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
}

// The content-verify gate accepts only behind a bound copy verdict: a run
// that exits on a missing verdict gets one hand-written pass verdict bound
// to the collected evidence hash and one rerun.
async function runVerify(repo: RepoFixture, args: string[]): Promise<RunResult> {
  const first = await runScript(repo, VERIFY, args);
  if (first.code !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(first.stderr)) {
    const evidencePath = path.join(repo.artifact, '00-network', 'copy-evidence.json');
    const doc = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as { evidence_sha256?: string };
    writeJson(path.join(repo.artifact, '00-network', 'copy-verdict.json'), {
      _schema_version: '1.0.0',
      verdict: 'pass',
      bound_evidence_sha256: doc.evidence_sha256,
      provenance: 'hand-written',
      findings: []
    });
    return runScript(repo, VERIFY, args);
  }
  return first;
}

// Clean recorded-style prose: no banned token, no multi-word capital run.
function bodyFor(slug: string): string {
  return [
    'This page explains how a homeowner in town keeps drains clear through each season.',
    'Grease belongs in the trash, never in the sink, since it hardens as water cools.',
    'A mesh strainer in the shower catches hair before it mats deep in the pipe.',
    'When flow slows, a plunger often clears the clog within a few firm strokes.',
    'The [drain care basics](' + DILUTOR.url + ') page lists the same steps in order.',
    'Page marker ' + slug + ' closes this short guide to steady drains.'
  ].join('\n\n') + '\n';
}

function sha256hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

// Worker role: bodies plus evidence drafts. The fixture site's placement is
// footer, so the writer emits no client link and the drafts judge the one
// dilutor link.
function actAsWorker(repo: RepoFixture, siteId: string, sitePages: PageSpec[]): void {
  const content = path.join(repo.artifact, siteId, '04-content');
  for (const p of sitePages) {
    const body = bodyFor(p.slug);
    fs.mkdirSync(path.join(content, 'bodies'), { recursive: true });
    fs.writeFileSync(path.join(content, 'bodies', p.slug + '.body.md'), body);
    // Same final-body convention the batch SKILL instructs: serialize/parse round-trip.
    const finalBody = parseMarkdownDocument(serializeMarkdownDocument({ slug: p.slug }, body)).body;
    const judgedHash = sha256(finalBody);
    writeJson(path.join(content, 'evidence', p.slug + '.json'), {
      _schema_version: '1.0.0',
      slug: p.slug,
      meta_description: 'A short guide to steady drains for ' + p.slug + '.',
      anchor_judgments_body_sha256: judgedHash,
      anchor_judgments: [{
        anchor_text: 'drain care basics',
        target_url: DILUTOR.url,
        verdict: 'YES',
        rationale: 'The anchor names the linked guide.',
        session_id: 'session-test',
        tool_use_id: 'toolu_test'
      }],
      applied_ideas: [],
      session_id: 'session-test',
      tool_use_id: 'toolu_test'
    });
  }
}

function writeGateHandoff(repo: RepoFixture): string {
  const runDir = path.join(repo.root, 'verify-run-1');
  fs.mkdirSync(runDir, { recursive: true });
  const handoffPath = path.join(repo.root, 'gate-handoff.json');
  writeJson(handoffPath, { id: 'gate-1', outputs: { run_dir: 'verify-run-1' } });
  return handoffPath;
}

test('full lane passes with no API key and a throwing fetch trap recording zero calls', async () => {
  const repo = makeRepo();
  const sitePages: PageSpec[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Drain Notes' },
    { slug: 'drains-101', page_kind: 'article', display_title: 'Drains 101' }
  ];
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1']);
  writeSite(repo, 'site-1', sitePages);
  writePools(repo);

  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = ((..._args: unknown[]) => {
    calls += 1;
    throw new Error('FETCH_TRAP');
  }) as typeof fetch;
  try {
    expectOk(await runScript(repo, PREP, [NETWORK_ID]));
    actAsWorker(repo, 'site-1', sitePages);
    for (const p of sitePages) {
      const content = path.join(repo.artifact, 'site-1', '04-content');
      expectOk(await runScript(repo, ASSEMBLE, [
        path.join(content, 'briefs', p.slug + '.json'),
        path.join(content, 'bodies', p.slug + '.body.md')
      ]));
    }
    expectOk(await runScript(repo, FINALIZE, [NETWORK_ID]));
    // Clean flow: the lane dispatches no live copy review, so the skipped
    // review seals after finalize for verify's review floor (plan D14).
    sealSkippedReview({ networkRoot: repo.artifact, label: 'content-batch-negative-clean-lane', cwd: repo.root });
    const gateHandoff = writeGateHandoff(repo);
    expectOk(await runVerify(repo, [NETWORK_ID, gateHandoff]));
  } finally {
    globalThis.fetch = realFetch;
  }
  expect(calls).toBe(0);

  const manifest = JSON.parse(fs.readFileSync(
    path.join(repo.artifact, 'site-1', '04-content/weave-manifest.json'), 'utf8'
  )) as { pages: unknown[] };
  expect(manifest.pages.length).toBe(2);
  const repairs = JSON.parse(fs.readFileSync(
    path.join(repo.root, 'verify-run-1/repairs.json'), 'utf8'
  )) as { repairs: unknown[] };
  expect(repairs.repairs).toEqual([]);
});

test('lane scripts contain no network or API-key references', () => {
  const files = [
    'prepare-briefs.ts',
    'assemble-page.ts',
    'finalize-network.ts',
    'verify-network.ts',
    'content-weaver-contract.ts',
    'update-units.ts'
  ];
  for (const file of files) {
    const source = fs.readFileSync(path.join(SKILL_SCRIPTS, file), 'utf8');
    const banned = new RegExp('fetch\\s*\\(|' + [BANNED_ENV_API_KEY, ...BANNED_TOKENS].join('|'));
    expect(source, file).not.toMatch(banned);
  }
});

test('missing recorded body fails with a named code and generates nothing', async () => {
  const repo = makeRepo();
  const sitePages: PageSpec[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Drain Notes' },
    { slug: 'drains-101', page_kind: 'article', display_title: 'Drains 101' }
  ];
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1']);
  writeSite(repo, 'site-1', sitePages);
  writePools(repo);
  expectOk(await runScript(repo, PREP, [NETWORK_ID]));

  const content = path.join(repo.artifact, 'site-1', '04-content');
  const r = await runScript(repo, ASSEMBLE, [
    path.join(content, 'briefs/drains-101.json'),
    path.join(content, 'bodies/drains-101.body.md')
  ]);
  expect(r.code).not.toBe(0);
  expect(r.stderr + r.stdout).toContain('INPUT_MISSING');
  expect(fs.existsSync(path.join(content, 'pages/drains-101.md'))).toBe(false);
  expect(fs.existsSync(path.join(content, 'evidence/drains-101.json'))).toBe(false);
});

test('unmapped finding leaves no repairs envelope for the run', async () => {
  const repo = makeRepo();
  const sitePages: PageSpec[] = [
    { slug: 'home', page_kind: 'home', display_title: 'Drain Notes' },
    { slug: 'drains-101', page_kind: 'article', display_title: 'Drains 101' }
  ];
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1']);
  writeSite(repo, 'site-1', sitePages);
  writePools(repo);
  expectOk(await runScript(repo, PREP, [NETWORK_ID]));
  actAsWorker(repo, 'site-1', sitePages);
  const content = path.join(repo.artifact, 'site-1', '04-content');
  for (const p of sitePages) {
    expectOk(await runScript(repo, ASSEMBLE, [
      path.join(content, 'briefs', p.slug + '.json'),
      path.join(content, 'bodies', p.slug + '.body.md')
    ]));
  }
  expectOk(await runScript(repo, FINALIZE, [NETWORK_ID]));

  // Manifest lists the page but the file is gone: page_unreadable is unmapped.
  fs.rmSync(path.join(content, 'pages/drains-101.md'));
  const gateHandoff = writeGateHandoff(repo);
  const r = await runScript(repo, VERIFY, [NETWORK_ID, gateHandoff]);
  expect(r.code).not.toBe(0);
  expect(r.stderr + r.stdout).toContain('UNMAPPABLE_FINDING');
  expect(r.stderr + r.stdout).toContain('page_unreadable');
  expect(fs.existsSync(path.join(repo.root, 'verify-run-1/repairs.json'))).toBe(false);
});

test('HALT leaves neither findings nor repairs for the run', async () => {
  const repo = makeRepo();
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1']);
  const gateHandoff = writeGateHandoff(repo);
  const r = await runScript(repo, VERIFY, ['nonexistent-network', gateHandoff]);
  expect(r.code).not.toBe(0);
  expect(fs.existsSync(path.join(repo.root, 'verify-run-1/repairs.json'))).toBe(false);
  expect(fs.existsSync(path.join(repo.root, 'verify-run-1/findings.json'))).toBe(false);
});
