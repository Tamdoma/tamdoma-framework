import { afterEach, describe, expect, test } from 'bun:test';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import * as yaml from 'js-yaml';
import Ajv2020 from 'ajv/dist/2020';
import {
  BODY_LINK_SENTINEL,
  bodyLinks,
  injectClientLink,
  parseMarkdownDocument,
  serializeMarkdownDocument,
  sha256,
  type AnchorJudgment,
  type LinkPlanPage,
} from '../scripts/content-weaver-contract';
import { aboutSentences, main as verifyMain, normalizeSentence } from '../scripts/verify-network';
import { main as assembleMain } from '../scripts/assemble-page';
import { main as finalizeMain } from '../scripts/finalize-network';
import { main as batchLaneMain } from '../../_shared/scripts/batch-lane';
import { main as prepareBriefsMain } from '../scripts/prepare-briefs';
import { buildProviders, type NetworkConfig, type ObservationsFile, type ProvidersFile } from '../../arch-discover-providers/scripts/build-providers';
import { renderSites } from '../../dev-render-satellite/scripts/render-sites';
import { SITE_PACKAGE_DIR } from '../../_shared/libraries/site-design';
import { activateRunRoot, copyTree, linkOrSandboxClaude, writeHomeDisplay, type RunRoot } from '../../dev-render-satellite/test/fixture-ctx';
import { CHAIN_SITE_PACKAGES } from '../../../workspaces/seo/satellite-network/test/run-fixture-network';
import { parse as parseHtml } from 'node-html-parser';
import { runMain } from './run-in-process';
import { mutateHookStateStrict, type SkillDispatch } from '../../../hooks/infrastructure/hook-state';
import { readLogFacts } from '../../../hooks/infrastructure/log-facts';
import { normalizeRepoRelative, resetWorkspaceCache } from '../../../hooks/infrastructure/paths';
import { completeDispatchResult } from '../../../hooks/posttool/skill-completion';
import type { ParsedHandoff } from '../../../hooks/types';
import { checkChromeRepeat } from '../../test-audit-satellite-network/scripts/chrome-repeat';
import { FINDING_RECORDS } from '../scripts/finding-records';
import type { Payload } from '../../test-audit-satellite-network/scripts/audit-core';
import { isNetworkLedgerSchemaValid } from '../../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { configHash, pagesHash } from '../../arch-plan-satellite-network/scripts/dilutor-contract';
import { defaultDirection, writeDirection, writeDirectionForSite } from './direction-fixture';
import { sealSkippedReview } from '../../../workflow/scripts/lib/skipped-review-seal';
import { synthesizeEvidence } from '../../../workflow/scripts/record-fixture-weave';

const WORKTREE = path.resolve(import.meta.dir, '..', '..', '..', '..');
const SCRIPTS = path.join(WORKTREE, '.claude/skills/write-satellite-content/scripts');
const VERIFY = path.join(SCRIPTS, 'verify-network.ts');
const FINALIZE = path.join(SCRIPTS, 'finalize-network.ts');
const ASSEMBLE = path.join(SCRIPTS, 'assemble-page.ts');
const GATE_REPAIRS = path.join(WORKTREE, '.claude/skills/_shared/scripts/gate-repairs.ts');
const BATCH_LANE = path.join(WORKTREE, '.claude/skills/_shared/scripts/batch-lane.ts');
const FIXTURE_CONFIG = path.join(
  WORKTREE,
  '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json'
);
const NETWORK_ID = 'verify-test-2026-01';
const ajv = new Ajv2020({ allErrors: true, strict: false });
const validateBriefSchema = ajv.compile(
  JSON.parse(
    fs.readFileSync(path.join(WORKTREE, '.claude/skills/write-satellite-content/data/page-brief.schema.json'), 'utf8')
  ) as object
);
const CLIENT = { url: 'https://client.example/', anchor_type: 'branded', anchor_text: 'Client Home', position: 'body' } as const;
const CLIENT_LINK_MD = '[Client Home](https://client.example/)';
const OLD_URL = 'https://old.example/res';
const OLD2_URL = 'https://old.example/res-2';
const NEW_A = 'https://new.example/a';
const NEW_B = 'https://new.example/b';
// The plan-fixed identity every prep brief and persona fixture carries now
// that page-brief.schema.json requires it.
const IDENTITY = {
  identity_id: 'ed-01',
  site_reason: 'fixture site reason',
  topic_focus: 'fixture topic focus',
  research_method: 'fixture research method',
  voice: 'fixture voice'
};
// The brief fields editorial-direction adds: one direction slice per page
// kind plus the persona voice fields prepare-briefs copies through.
const BRIEF_VOICE = {
  tone_of_voice: 'Fixture Journal sounds steady and plain, with grounded explanations for readers.',
  temperament: 'neutral',
  writing_instructions: 'Write as Fixture Journal: favor grounded explanations, calm confidence and concrete details without sounding salesy or overloading copy.',
  voice_seed: {
    sentence_length_band: { min: 7, max: 24, target_mean: 13, target_variance: 3 },
    formality: 3,
    clause_depth_target: 1
  }
};
function briefDirection(kind: string): Record<string, unknown> {
  return {
    reader_purpose: 'A fixture reader planning ' + kind + ' work can judge the options.',
    required_facts: ['the fixture ' + kind + ' pricing range'],
    section_intents: [
      'open on the reader problem ' + kind + ' poses',
      'show the evidence gathered for ' + kind,
      'close on the next step a reader takes'
    ]
  };
}
const BODY = 'intro paragraph one.\n\nmiddle paragraph two.\n';
const LINKED_BODY = BODY + '\n' + CLIENT_LINK_MD + '\n';
// Cross-site fixtures: the copy floor compares every kind verbatim, so
// multi-site tests that do not exercise copy give each site its own prose.
const siteBody = (siteId: string, slug: string): string =>
  'opening notes for ' + siteId + ' ' + slug + '.\n\nclosing notes for ' + siteId + ' ' + slug + '.\n';
const siteLinkedBody = (siteId: string, slug: string): string =>
  siteBody(siteId, slug) + '\nSee ' + CLIENT_LINK_MD + ' on ' + siteId + ' ' + slug + '.\n';
const FOOTER = '<footer><a href="https://client.example/">Client Home</a></footer>';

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
  const root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'verify-network-')));
  tmpRoots.push(root);
  const control = path.join(root, '.spec/workspaces/seo/satellite-network', NETWORK_ID);
  const artifact = path.join(root, 'seo/satellite-network', NETWORK_ID);
  fs.mkdirSync(control, { recursive: true });
  fs.mkdirSync(artifact, { recursive: true });
  const repo = { root, control, artifact };
  // copy-judgment-bound: the copy gate binds its cycle to the content-verify
  // phase entry, so every fixture seeds the workspace state the entry read
  // resolves against.
  seedPhaseEntry(repo);
  return repo;
}

// One content-verify phase entry: the seo workspace selector plus the
// workspace state whose blueprint/binding/phase/index/entered_at identify
// the cycle. enteredAt distinguishes entries; a second value is a new
// entry. Fields overrideable for mismatch cases.
function seedPhaseEntry(repo: RepoFixture, enteredAt = 1000, fields: Record<string, string> = {}): void {
  const rootState = path.join(repo.root, '.spec', 'orchestrator', 'state.md');
  writeFile(rootState, '---\nworkspace: seo\n---\n');
  const wsState = path.join(repo.root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
  const base: Record<string, string> = {
    mode: 'blueprint',
    blueprint: 'satellite-network-v2',
    phase: 'content-verify',
    current_phase_index: '7',
    phase_entered_at: String(enteredAt),
    blueprint_bindings: '{"network_id":"' + NETWORK_ID + '"}',
    selected_extension_ids: '[]'
  };
  const merged = { ...base, ...fields };
  const lines = Object.entries(merged).map(([key, value]) => key + ': ' + value);
  writeFile(wsState, '---\n' + lines.join('\n') + '\n---\n\n# state\n');
  resetWorkspaceCache();
}

function wsStatePath(repo: RepoFixture): string {
  return path.join(repo.root, '.spec', 'workspaces', 'seo', 'orchestrator', 'state.md');
}

function copyStatePath(repo: RepoFixture): string {
  return path.join(repo.artifact, '00-network', 'copy-judgment-state.json');
}

function readCopyState(repo: RepoFixture): Record<string, unknown> | null {
  const file = copyStatePath(repo);
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown> : null;
}

// The judged entry the cycle baseline and changed-page rule compare: the
// collected page record minus body_sha256.
function judgedEntries(repo: RepoFixture): Record<string, Record<string, unknown>> {
  const doc = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as {
    sites: { site_id: string; pages: ({ slug: string } & Record<string, unknown>)[] }[];
  };
  const out: Record<string, Record<string, unknown>> = {};
  for (const site of doc.sites) {
    for (const page of site.pages) {
      const { body_sha256: _drop, ...judged } = page;
      out[site.site_id + '/' + page.slug] = judged;
    }
  }
  return out;
}

// A baseline = the evidence sites array with body_sha256 stripped per page.
function baselineFromEvidence(repo: RepoFixture): unknown {
  const doc = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as {
    sites: { site_id: string; pages: Record<string, unknown>[] }[];
  };
  return doc.sites.map((site) => ({
    ...site,
    pages: site.pages.map(({ body_sha256: _drop, ...judged }) => judged)
  }));
}

function cycleEntry(repo: RepoFixture): Record<string, unknown> {
  return {
    blueprint: 'satellite-network-v2',
    phase: 'content-verify',
    current_phase_index: 7,
    phase_entered_at: 1000,
    network_id: NETWORK_ID
  };
}

function writeCopyState(repo: RepoFixture, state: Record<string, unknown>): void {
  writeJson(copyStatePath(repo), { _schema_version: '1.0.0', entry: cycleEntry(repo), ...state });
}

function writeDecisions(repo: RepoFixture, decisions: Record<string, unknown>[]): string {
  const file = path.join(repo.control, 'verify', 'decisions.json');
  writeJson(file, { decisions });
  return file;
}

function contentDir(repo: RepoFixture, siteId: string): string {
  return path.join(repo.artifact, siteId, '04-content');
}

function writeConfig(repo: RepoFixture, siteIds: string[], suppliedFacts?: Record<string, Record<string, string>>, targetCity = 'Tucson'): void {
  const template = JSON.parse(fs.readFileSync(FIXTURE_CONFIG, 'utf8')) as Record<string, unknown>;
  const siteTemplate = (template.sites as Record<string, unknown>[])[0];
  writeJson(path.join(repo.control, 'satellite-network-config.json'), {
    ...template,
    network_id: NETWORK_ID,
    sites: siteIds.map((id) => ({
      ...siteTemplate,
      site_id: id,
      target_city: targetCity,
      domain: { mode: 'new', preferred_name: id.replace('-', '') + '.example' },
      ...(suppliedFacts?.[id] === undefined ? {} : { supplied_facts: suppliedFacts[id] })
    })),
    per_site_overrides: []
  });
}

// recorded-fit-pages: the staged ledgers stand in for planned networks; a
// completed network-plan entry keeps the openers' fit binding on the
// recorded sitemaps (plan D9).
const PLAN_COMPLETED_ENTRY = {
  site_id: null, phase: 'network-plan', status: 'completed',
  started_at: '2026-09-01T00:00:00Z', completed_at: '2026-09-01T00:00:00Z',
  input_hash: hash('plan-input'), output_hash: hash('plan-output'), deliverables: [], error: null
};

function writeLedger(repo: RepoFixture, siteIds: string[], cycles: unknown[] | null, copyRepairs?: Record<string, unknown[]>, states?: Record<string, string>): void {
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
      current_state: states?.[id] ?? 'built',
      artifact_root: 'seo/satellite-network/' + NETWORK_ID + '/' + id,
      domain: { mode: 'new', name: id.replace('-', '') + '.example', status: 'purchased' },
      drip_state: 'pending',
      drip_last_run_ts: null,
      last_updated_at: '2026-09-01T00:00:00Z',
      ...(copyRepairs?.[id] === undefined ? {} : { copy_repairs: copyRepairs[id] })
    })),
    // recorded-fit-pages: a live ledger carries the completed plan marker, so
    // the openers' fit binding selects the recorded sitemap pages.
    phase_log: [PLAN_COMPLETED_ENTRY],
    drip_history: null,
    teardown: null,
    indexing: null,
    operator_intents: null,
    update_cycles: cycles
  });
}

function cycleSite(siteId: string, ideas: Record<string, unknown>[], state = 'open'): Record<string, unknown> {
  return {
    site_id: siteId,
    state,
    suggestions_sha256: hash('suggestions-' + siteId),
    baseline_revision: hash('rev-' + siteId),
    baseline_dist_tree_hash: hash('dist-' + siteId),
    ideas
  };
}

function pendingIdea(idea: Record<string, unknown>): Record<string, unknown> {
  return { idea, outcome: { status: 'pending' }, planned_slug: null };
}

function writeProviders(repo: RepoFixture, geographies: unknown[] = [], clientName = 'Client Co'): void {
  writeJson(path.join(repo.artifact, '00-network/providers.json'), {
    _schema_version: '1.0.0',
    network_id: NETWORK_ID,
    active: geographies.length > 0,
    client: { name: clientName, website: 'https://client.example/' },
    geographies
  });
}

function writeBriefWith(repo: RepoFixture, siteId: string, slug: string, kind: string, extra: Record<string, unknown>): void {
  writeJson(path.join(contentDir(repo, siteId), 'briefs', slug + '.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug,
    page_kind: kind,
    url_path: '/' + slug,
    title: slug,
    schema_payload_path: '02-schema/schema.json',
    client_link: CLIENT,
    dilutors: [],
    proper_noun_allowlist: [],
    provider_context: null,
    editorial_identity: IDENTITY,
    direction: briefDirection(kind),
    ...BRIEF_VOICE,
    ...extra
  });
}

function writePage(repo: RepoFixture, siteId: string, slug: string, kind: string, body: string, frontmatter: Record<string, unknown> = {}): string {
  const pagePath = path.join(contentDir(repo, siteId), 'pages', slug + '.md');
  writeFile(
    pagePath,
    serializeMarkdownDocument({
      slug,
      kind,
      _schema_version: '2.0.0',
      title: slug,
      meta_description: 'Description for ' + slug + ' on ' + siteId,
      schema_payload_path: '02-schema/schema.json',
      url_path: '/' + slug,
      _weaver_seed: 'seed',
      _weaver_skill_version: '0.1.0',
      _weave_run_id: 'run-1',
      ...frontmatter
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

function pageHash(repo: RepoFixture, siteId: string, slug: string): string {
  return sha256(parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, siteId), 'pages', slug + '.md'), 'utf8')).body);
}

interface EvidenceOpts {
  bodyHash?: string;
  judgmentsHash?: string;
  judgments?: AnchorJudgment[];
  claimBindings?: unknown;
  noGeneration?: boolean;
  topicBindings?: unknown;
  cycleId?: string;
  ideaIds?: string[];
  refusals?: unknown[];
  disclaimerSentences?: string[];
  quotations?: string[];
  metaDescription?: string;
}

function writeEvidence(repo: RepoFixture, siteId: string, slug: string, opts: EvidenceOpts = {}): void {
  const body = parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, siteId), 'pages', slug + '.md'), 'utf8')).body;
  const bodyHash = opts.bodyHash ?? sha256(body);
  writeJson(path.join(contentDir(repo, siteId), 'evidence', slug + '.json'), {
    _schema_version: '1.0.0',
    slug,
    meta_description: opts.metaDescription === undefined ? 'Description for ' + slug : opts.metaDescription,
    anchor_judgments_body_sha256: opts.judgmentsHash ?? bodyHash,
    anchor_judgments: opts.judgments ?? judgmentsFor(body),
    claim_bindings: opts.claimBindings ?? [],
    ...(opts.topicBindings === undefined ? {} : { topic_bindings: opts.topicBindings }),
    applied_ideas: (opts.ideaIds ?? []).map((idea_id) => ({ cycle_id: opts.cycleId ?? 'cycle-1', idea_id })),
    session_id: 'session-1',
    tool_use_id: 'toolu-1',
    ...(opts.noGeneration ? {} : { generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: bodyHash } }),
    ...(opts.refusals === undefined ? {} : { refusals: opts.refusals }),
    ...(opts.disclaimerSentences === undefined ? {} : {
      disclaimer_sentences: opts.disclaimerSentences,
      disclaimer_body_sha256: bodyHash
    }),
    ...(opts.quotations === undefined ? {} : { quotations: opts.quotations })
  });
}

function writeBrief(repo: RepoFixture, siteId: string, slug: string, kind: string, clientLink: typeof CLIENT | null = null, suppliedFacts?: Record<string, string>): void {
  writeJson(path.join(contentDir(repo, siteId), 'briefs', slug + '.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    slug,
    page_kind: kind,
    url_path: '/' + slug,
    title: slug,
    schema_payload_path: '02-schema/schema.json',
    ...(clientLink === null ? {} : { client_link: clientLink }),
    client_url: CLIENT.url,
    dilutors: [],
    proper_noun_allowlist: [],
    provider_context: null,
    editorial_identity: IDENTITY,
    direction: briefDirection(kind),
    ...BRIEF_VOICE,
    ...(suppliedFacts === undefined ? {} : { supplied_facts: suppliedFacts })
  });
}

// A persona that passes arch-define-entity/data/persona.schema.json, which
// verify's persona loader enforces for every affected site.
function writePersona(repo: RepoFixture, siteId: string): void {
  writeJson(path.join(repo.artifact, siteId, '01-persona', 'persona.json'), {
    _schema_version: '1.1.0',
    persona_id: '53ce30a66442f058',
    business_name: 'Fixture Journal',
    brand_archetype: 'editorial',
    temperament: 'neutral',
    tone_of_voice: 'Fixture Journal sounds steady and plain, with grounded explanations for readers.',
    writing_instructions: 'Write as Fixture Journal: favor grounded explanations, calm confidence and concrete details without sounding salesy or overloading copy.',
    voice_seed: {
      sentence_length_band: { min: 7, max: 24, target_mean: 13, target_variance: 3 },
      formality: 3,
      signature_transitions: ['in practical terms, the evidence points to', 'on the ground, the choice often turns on', 'for day to day decisions, the next point is', 'when comparing options, the useful distinction is', 'with that context, the local signal is', 'from the reader side, the service angle is', 'after the basics, the working test is'],
      banned_transitions: ['in conclusion, it goes without saying', 'in a world where, readers should remember', 'at the end of the day, this solution unlocks', 'the key takeaway is, one must consider', 'worth noting, this cannot be ignored', 'needless to say, this is a game changer', 'it is important to mention, there are many factors'],
      sensory_preference: 'mixed',
      clause_depth_target: 1
    },
    editorial_identity: IDENTITY
  });
}

// Verify's chrome gate halts when an affected site has no chrome.json, so
// every site with a weave manifest also gets a sitemap and a valid chrome
// file. Both default to an info_or_blog site with a topic_hub root at
// /topics plus the about utility root; tests overwrite the chrome file for
// invalid cases.
function writeSitemap(repo: RepoFixture, siteId: string, siteType: string, roots: { url_path: string; slug: string; page_kind: string; display_title: string; noindex?: boolean; parent_url_path?: string; topic_slug?: string; question_text?: string; providers?: string[]; subject?: string; contact_pair?: { field_profile: string; layout: string } }[]): void {
  writeJson(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), {
    _schema_version: '0.1.0',
    site_id: siteId,
    site_type: siteType,
    niche: 'fixture',
    geography: { city: 'Tucson', region: 'AZ', country: 'US' },
    seed: 'seed-' + siteId,
    pages: [
      { url_path: '/', slug: 'home', page_kind: 'home', parent_url_path: null, display_title: 'Home', depth: 0 },
      ...roots.map((r) => ({
        url_path: r.url_path,
        slug: r.slug,
        page_kind: r.page_kind,
        parent_url_path: r.parent_url_path ?? '/',
        display_title: r.display_title,
        depth: r.url_path.split('/').length - 1,
        ...(r.noindex === undefined ? {} : { noindex: r.noindex }),
        ...(r.topic_slug === undefined ? {} : { topic_slug: r.topic_slug }),
        ...(r.question_text === undefined ? {} : { question_text: r.question_text }),
        ...(r.providers === undefined ? {} : { providers: r.providers }),
        ...(r.subject === undefined ? {} : { subject: r.subject }),
        ...(r.contact_pair === undefined ? {} : { contact_pair: r.contact_pair })
      }))
    ]
  });
}

function writeChrome(repo: RepoFixture, siteId: string, overrides: Record<string, unknown> = {}): void {
  const doc: Record<string, unknown> = {
    _schema_version: '1.0.0',
    site_id: siteId,
    // Label fields (nav_labels:* and not_found.return_link) may not repeat
    // across sites at any word count, so both embed the site id; short prose
    // (menu_label, heading, body, footer_line) stays shared and exempt.
    nav_labels: { '/topics': 'Topics ' + siteId, '/about': 'About ' + siteId },
    menu_label: 'Menu',
    not_found: { heading: 'Nothing here', body: 'The page moved.', return_link: 'Back to the start ' + siteId },
    footer_line: 'Written locally.',
    ...overrides
  };
  // nav_routes tracks the (possibly overridden) label keys so every fixture
  // stays a valid selection; tests override nav_routes to diverge, or pass
  // nav_routes: null to emit the pre-selection shape.
  if (doc.nav_routes === undefined) {
    doc.nav_routes = Object.keys(doc.nav_labels as Record<string, string>);
  } else if (doc.nav_routes === null) {
    delete doc.nav_routes;
  }
  writeJson(path.join(contentDir(repo, siteId), 'chrome.json'), doc);
}

function writeChromeRaw(repo: RepoFixture, siteId: string, content: string): void {
  writeFile(path.join(contentDir(repo, siteId), 'chrome.json'), content);
}

interface ManifestPageSpec {
  slug: string;
  kind: string;
  bodyHash?: string;
  judgmentsHash?: string;
  judgments?: AnchorJudgment[];
  links?: Record<string, unknown>[];
}

function writeWeaveManifest(repo: RepoFixture, siteId: string, pages: ManifestPageSpec[], placedDilutorUrls: { site_id: string; page_slug: string; url: string; iso_timestamp: string }[] = []): void {
  const siteRoot = path.join(repo.artifact, siteId);
  if (!fs.existsSync(path.join(siteRoot, '03-ia', 'sitemap.json'))) {
    writeSitemap(repo, siteId, 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' }
    ]);
  }
  if (!fs.existsSync(path.join(contentDir(repo, siteId), 'chrome.json'))) {
    writeChrome(repo, siteId);
  }
  if (!fs.existsSync(path.join(siteRoot, '01-persona', 'persona.json'))) {
    writePersona(repo, siteId);
  }
  writeJson(path.join(contentDir(repo, siteId), 'weave-manifest.json'), {
    _schema_version: '1.0.0',
    site_id: siteId,
    placed_dilutor_urls: placedDilutorUrls,
    pages: pages.map((p) => {
      const pageFile = path.join(contentDir(repo, siteId), 'pages', p.slug + '.md');
      const body = fs.existsSync(pageFile) ? parseMarkdownDocument(fs.readFileSync(pageFile, 'utf8')).body : '';
      const h = fs.existsSync(pageFile) ? sha256(body) : hash('absent-' + p.slug);
      return {
        slug: p.slug,
        kind: p.kind,
        generation: { source: 'session', session_id: 'session-1', tool_use_id: 'toolu-1', body_sha256: p.bodyHash ?? h },
        links: p.links ?? [],
        anchor_judgments_body_sha256: p.judgmentsHash ?? h,
        anchor_judgments: p.judgments ?? judgmentsFor(body)
      };
    })
  });
}

function writeContentManifest(repo: RepoFixture, units: Record<string, unknown>[]): string {
  const file = path.join(repo.artifact, '_content-manifest.yaml');
  writeFile(file, yaml.dump({
    blueprint: 'satellite-network-v2',
    output_dir: '/seo/satellite-network/' + NETWORK_ID,
    units_per_batch: 8,
    units
  }));
  return file;
}

// A 0.2.0 link plan: footer placements carry a footer-position link on every
// page (renderer-owned), rank/home carry the single body link on linkedSlug.
function writeLinkPlan(
  repo: RepoFixture,
  siteId: string,
  placement: 'footer' | 'rank' | 'home',
  pages: { slug: string; page_kind?: string }[],
  linkedSlug?: string
): void {
  writeJson(path.join(contentDir(repo, siteId), 'link-plan.json'), {
    schema_version: '0.2.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    client_url: CLIENT.url,
    site_placement: placement,
    ...(placement === 'rank' ? { rank_topn_slug: linkedSlug } : {}),
    total_pages: pages.length,
    anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
    pages: pages.map((page) => ({
      slug: page.slug,
      page_kind: page.page_kind ?? 'article',
      ...(placement === 'footer'
        ? { client_link: { ...CLIENT, position: 'footer' } }
        : page.slug === linkedSlug
          ? { client_link: CLIENT }
          : {}),
      cross_links: []
    }))
  });
}

// write-network-link-plan/dilutors.schema.json: range min >= 1 and every page
// entry carries at least one fresh, verified dilutor.
// Dilutors carrier rows and ledger outcomes, file scope: 'dilutor page
// groups' and the withdrawn-drop proofs both read them.
function carrierRows(repo: RepoFixture, siteId: string): Set<string> {
  const file = JSON.parse(fs.readFileSync(path.join(contentDir(repo, siteId), 'dilutors.json'), 'utf8')) as {
    pages: { dilutors: { url: string }[] }[]
  };
  return new Set(file.pages.flatMap((page) => page.dilutors.map((dilutor) => dilutor.url)));
}

function ledgerOutcome(repo: RepoFixture, ideaId: string): Record<string, unknown> {
  const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
    update_cycles: { sites: { site_id: string; ideas: { idea: { idea_id: string }; outcome: Record<string, unknown> }[] }[] }[]
  };
  return ledger.update_cycles[ledger.update_cycles.length - 1].sites
    .flatMap((site) => site.ideas)
    .find((entry) => entry.idea.idea_id === ideaId)!.outcome;
}

function writeDilutors(repo: RepoFixture, siteId: string, bySlug: Record<string, { url: string; title: string }[]>): void {
  writeJson(path.join(contentDir(repo, siteId), 'dilutors.json'), {
    schema_version: '0.1.0',
    site_id: siteId,
    mode: 'production',
    generated_at: '2026-09-01T00:00:00Z',
    dilutor_count_range: { min: 1, max: 10 },
    pages: Object.entries(bySlug).map(([slug, dilutors]) => ({
      slug,
      dilutors: dilutors.map((dilutor) => ({ ...dilutor, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }))
    }))
  });
}

// The page under test stays dilutor-free; the site's about page holds the
// one dilutor a valid dilutors.json requires.
const ABOUT_DILUTOR = { about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }] };

function writeChoice(repo: RepoFixture, siteId: string, cycleId: string, ideaId: string, choice: Record<string, unknown>): string {
  const file = path.join(contentDir(repo, siteId), 'update-choices', cycleId, ideaId + '.json');
  writeJson(file, choice);
  return file;
}

function writeGateHandoff(repo: RepoFixture, id = 'gate-1'): string {
  const file = path.join(repo.control, 'verify', 'handoff.json');
  writeJson(file, {
    $schema: 'handoff-v1',
    id,
    phase: 'content-verify',
    blueprint: 'satellite-network-v2',
    outputs: { log_path: '/.spec/workspaces/seo/satellite-network/' + NETWORK_ID + '/verify/verify.log' }
  });
  return file;
}

function repairsPath(repo: RepoFixture): string {
  return path.join(repo.control, 'verify', 'gate-1', 'repairs.json');
}

function findingsPath(repo: RepoFixture): string {
  return path.join(repo.control, 'verify', 'gate-1', 'findings.json');
}

interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

// In-process dispatch by script path constant; the keys are the same paths
// the spawned CLI runs used.
const PREPARE = path.join(SCRIPTS, 'prepare-briefs.ts');

const SCRIPT_MAINS: Record<string, (args: string[]) => number | Promise<number>> = {
  [VERIFY]: verifyMain,
  [ASSEMBLE]: assembleMain,
  [FINALIZE]: finalizeMain,
  [BATCH_LANE]: batchLaneMain,
  [PREPARE]: prepareBriefsMain
};

function runScript(repo: RepoFixture, script: string, args: string[]): Promise<RunResult> {
  const main = SCRIPT_MAINS[script];
  if (main === undefined) throw new Error('no in-process main for ' + script);
  return runMain(main, args, {
    repoRoot: repo.root,
    specRoot: path.join(repo.root, '.spec')
  });
}

function runVerifyOnce(repo: RepoFixture, handoffArg: string, decisionsPath?: string): Promise<RunResult> {
  return runScript(repo, VERIFY, [NETWORK_ID, handoffArg, ...(decisionsPath === undefined ? [] : [decisionsPath])]);
}

function copyEvidencePath(repo: RepoFixture): string {
  return path.join(repo.artifact, '00-network', 'copy-evidence.json');
}

function copyVerdictPath(repo: RepoFixture): string {
  return path.join(repo.artifact, '00-network', 'copy-verdict.json');
}

// Hand-written verdict in the shape the verify session writes: the bound
// hash is copied from the collected evidence file, so the verdict is bound
// to the current compared bodies.
function writeVerdict(repo: RepoFixture, verdict: 'pass' | 'findings', findings: unknown[], boundSha256?: string): void {
  let bound = boundSha256 ?? '0'.repeat(64);
  if (boundSha256 === undefined && fs.existsSync(copyEvidencePath(repo))) {
    const doc = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as { evidence_sha256?: string };
    if (typeof doc.evidence_sha256 === 'string') bound = doc.evidence_sha256;
  }
  writeJson(copyVerdictPath(repo), {
    _schema_version: '1.0.0',
    verdict,
    bound_evidence_sha256: bound,
    provenance: 'hand-written',
    findings
  });
}

// The gate accepts only behind a verdict bound to the collected evidence:
// a run that exits on a missing or stale verdict gets one hand-written pass
// verdict (the shape phases/verify.md tells the session to write) and one
// rerun. Other exits return unchanged.
async function runVerify(repo: RepoFixture, handoffArg: string): Promise<RunResult> {
  const first = await runVerifyOnce(repo, handoffArg);
  if (first.code !== 0 && /VERIFY_COPY_VERDICT_(MISSING|STALE|INVALID)/.test(first.stderr)) {
    writeVerdict(repo, 'pass', []);
    return runVerifyOnce(repo, handoffArg);
  }
  return first;
}

// The one real CLI run kept for verify-network (runner-tests D8): AC7.1's
// first verify still boots the script as a child process.
function runVerifyCli(repo: RepoFixture, handoffArg: string): RunResult {
  const proc = Bun.spawnSync([process.execPath, VERIFY, NETWORK_ID, handoffArg], {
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

function readRepairs(repo: RepoFixture): { blueprint: string; output_dir: string; units_per_batch: number; gate_handoff_id: string; repairs: Record<string, unknown>[] } {
  return JSON.parse(fs.readFileSync(repairsPath(repo), 'utf8'));
}

function readEnvelope(repo: RepoFixture): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(repairsPath(repo), 'utf8')) as Record<string, unknown>;
}

function repairSpecAbs(repo: RepoFixture, entry: Record<string, unknown>): string {
  return path.join(repo.root, String(entry.spec_path));
}

// One writer per page and site: every page gets the fixture spine
// (brief, evidence, manifest row, footer link plan).
function headingSite(repo: RepoFixture, siteId: string, bodies: Record<string, string>): void {
  writeLinkPlan(repo, siteId, 'footer', Object.keys(bodies).map((slug) => ({ slug })));
  for (const [slug, body] of Object.entries(bodies)) {
    writePage(repo, siteId, slug, 'article', body);
    writeBrief(repo, siteId, slug, 'article');
    writeEvidence(repo, siteId, slug);
  }
  writeWeaveManifest(repo, siteId, Object.keys(bodies).map((slug) => ({ slug, kind: 'article' })));
}

describe('verify-network', () => {
  test('AC7.1 full pass writes repairs: []; a content finding writes one repair entry for that page', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nThe Acme Consortium matters.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const failRun = runVerifyCli(repo, handoff);
    expect(failRun.code, 'exit ' + failRun.code + ': ' + failRun.stderr + failRun.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.blueprint).toBe('satellite-network-v2');
    expect(envelope.output_dir).toBe('/seo/satellite-network/' + NETWORK_ID);
    expect(envelope.units_per_batch).toBe(8);
    expect(envelope.gate_handoff_id).toBe('gate-1');
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/page-02');
    expect(entry.kind).toBe('paragraphs');
    expect(entry.group).toBe('site-1');
    expect(entry.path).toBe('site-1/04-content/pages/page-02.md');
    expect(entry.evidence_path).toBe('seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-02.json');
    expect((entry.items as string[]).some((item) => item.startsWith('unknown_proper_noun:'))).toBe(true);
    const spec = repairSpecAbs(repo, entry);
    expect(fs.existsSync(spec), 'repair brief written at spec_path').toBe(true);
    const repairBrief = JSON.parse(fs.readFileSync(spec, 'utf8')) as Record<string, unknown>;
    expect(repairBrief.slug).toBe('page-02');
    expect(repairBrief.site_id).toBe('site-1');
    // The page repair brief of a page the plan leaves unlinked carries no
    // client link either: verify never invents one.
    expect('client_link' in repairBrief).toBe(false);
    expect('update' in repairBrief).toBe(false);

    // Fix the flagged paragraph plus fresh judgments, then verify passes.
    const cleanBody = BODY + '\nplain details paragraph.\n';
    writePage(repo, 'site-1', 'page-02', 'article', cleanBody);
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const passRun = await runVerify(repo, handoff);
    expect(passRun.code, 'exit ' + passRun.code + ': ' + passRun.stderr + passRun.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  // content-length-caps D1: verify flags only an absent or empty evidence
  // meta_description; a long one carries no finding.
  test('a long evidence meta_description verifies clean; an empty or absent one is schema-invalid evidence', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }, { slug: 'page-03' }], 'page-01');
    const longDescription = 'Description for page-01 written long enough to clear the old one-hundred-eighty character cap with several real clauses kept so the search snippet still carries the page argument in full.';
    expect(longDescription.length).toBeGreaterThan(180);
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-02', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-03', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-02', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-03', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01', { metaDescription: longDescription });
    writeEvidence(repo, 'site-1', 'page-02', { metaDescription: '' });
    writeEvidence(repo, 'site-1', 'page-03');
    // page-03 loses its evidence meta_description outright after writeEvidence.
    const page3EvidencePath = path.join(contentDir(repo, 'site-1'), 'evidence', 'page-03.json');
    const page3Evidence = JSON.parse(fs.readFileSync(page3EvidencePath, 'utf8')) as Record<string, unknown>;
    delete page3Evidence.meta_description;
    writeJson(page3EvidencePath, page3Evidence);
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' },
      { slug: 'page-03', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-01'), 'page-01 long description emits nothing').toBeUndefined();
    for (const slug of ['page-02', 'page-03']) {
      const entry = envelope.repairs.find((e) => e.unit_id === 'site-1/' + slug) as Record<string, unknown> | undefined;
      expect(entry, slug + ' repair entry').not.toBeUndefined();
      expect(entry!.kind).toBe('links');
      expect((entry!.items as string[]).some((item) => item.startsWith('evidence_missing:'))).toBe(true);
    }
  });

  // #368: a finalized page whose body carries h1s emits one body_h1 item per
  // h1 in a paragraphs repair; h2-and-deeper headings and a '#' inside a code
  // fence emit nothing, and once the h1 lines are deleted the page verifies
  // clean.
  test('body_h1 finding: one item per h1, none for h2/fence, clean after deletion', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }, { slug: 'page-03' }], 'page-01');
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-02', 'article');
    const h1Body = 'intro paragraph one.\n\n# page two title\n\nmiddle paragraph two.\n\n## a section\n\nmore text.\n\n# nested heading\n\nclosing paragraph.\n';
    const cleanBody = 'intro paragraph one.\n\n## a section\n\nmore text.\n\n### deep heading\n\n```\n# not a heading\n```\n\nclosing paragraph.\n';
    // within-site-heading-floor: page-03's headings differ from page-02's so
    // the within-site floor never joins this test's incidental fixtures; the
    // rewrite below still lands cleanBody on page-02 with no repeat partner.
    const cleanBodyPage3 = 'intro paragraph one.\n\n## a closing section\n\nmore text.\n\n### a deeper heading\n\n```\n# not a heading\n```\n\nclosing paragraph.\n';
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-02', 'article', h1Body);
    writePage(repo, 'site-1', 'page-03', 'article', cleanBodyPage3);
    writeBrief(repo, 'site-1', 'page-03', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeEvidence(repo, 'site-1', 'page-03');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' },
      { slug: 'page-03', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    const h1Entry = envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-02') as Record<string, unknown> | undefined;
    expect(h1Entry, 'page-02 repair entry').not.toBeUndefined();
    expect(h1Entry!.kind).toBe('paragraphs');
    // doc.body is the assembled-page canonical form with a leading newline,
    // so the two h1s sit at body lines 4 and 12 (findBodyH1s is 1-based).
    expect(h1Entry!.items).toEqual(['body_h1: body line 4 page two title', 'body_h1: body line 12 nested heading']);
    expect(envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-03'), 'page-03 emits nothing').toBeUndefined();
    expect(envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-01'), 'page-01 emits nothing').toBeUndefined();
    // The repair brief the paragraphs worker reads is written at spec_path.
    expect(fs.existsSync(repairSpecAbs(repo, h1Entry!)), 'repair brief written at spec_path').toBe(true);

    // Deleting the h1 lines and restamping makes the page verify clean.
    writePage(repo, 'site-1', 'page-02', 'article', cleanBody);
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' },
      { slug: 'page-03', kind: 'article' }
    ]);
    const rerun = await runVerify(repo, handoff);
    expect(rerun.code, 'rerun: ' + rerun.code + ': ' + rerun.stderr + rerun.stdout).toBe(0);
    const rerunEnvelope = readRepairs(repo);
    expect(rerunEnvelope.repairs.find((entry) => entry.unit_id === 'site-1/page-02'), 'page-02 clean after deletion').toBeUndefined();
    expect(rerunEnvelope.repairs).toEqual([]);
  });

  test('AC7.2 a finding with no mapped kind blocks: no envelope, error names the finding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    // Manifest lists a page whose file was never written: no repair kind covers it.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-03', kind: 'article', bodyHash: hash('ghost'), judgmentsHash: hash('ghost'), judgments: [], links: [] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/page-03');
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
  });

  test('AC7.3 missing weave-manifest halts with no repairs file; missing handoff exits nonzero', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code).toBe(1);
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
    expect(fs.existsSync(findingsPath(repo))).toBe(false);

    const missingHandoff = await runVerify(repo, path.join(repo.control, 'verify', 'nope.json'));
    expect(missingHandoff.code).not.toBe(0);
    expect(missingHandoff.stderr).toContain('VERIFY_GATE_HANDOFF');
  });

  test('AC7.4 unknown proper noun plus stale judgments is one paragraphs entry; repair, finalize, verify rerun clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeDilutors(repo, 'site-1', ABOUT_DILUTOR);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    // page-01 is a current sitemap page so finalize's keep-set admits it.
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
    ]);
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeContentManifest(repo, [{
      unit_id: 'site-1/page-01',
      unit_type: 'article',
      group: 'site-1',
      path: 'site-1/04-content/pages/page-01.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/page-01.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-01.json',
      status: 'pending'
    }]);
    const handoff = writeGateHandoff(repo);

    // Corrupt: an unknown proper noun lands in the body; generation stays current but the
    // judgment hash still covers the clean body (stale anchor judgments).
    const staleHash = hash('clean-body');
    const flaggedBody = BODY + '\nThe Acme Consortium matters.\n\n' + CLIENT_LINK_MD + '\n';
    writePage(repo, 'site-1', 'page-01', 'article', flaggedBody);
    const cur = pageHash(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-01', { bodyHash: cur, judgmentsHash: staleHash });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', bodyHash: cur, judgmentsHash: staleHash }]);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/page-01');
    expect(entry.kind).toBe('paragraphs');
    expect(entry.unit_type).toBe('article');
    const items = entry.items as string[];
    expect(items.length).toBe(3);
    expect(items.some((item) => item.startsWith('unknown_proper_noun:'))).toBe(true);
    expect(items.filter((item) => item.startsWith('anchor_judgment_body_mismatch:')).length).toBe(2);

    // One repair: the worker resolves every item in draft form (injection
    // re-runs through assembly), records fresh judgments, and assembly runs
    // against the repair brief under briefs/repairs/.
    const spec = repairSpecAbs(repo, entry);
    const repairBrief = JSON.parse(fs.readFileSync(spec, 'utf8')) as { slug: string };
    const draft = 'intro paragraph one.\n\nmiddle paragraph two.\n\ndetails on service.\n\n' + BODY_LINK_SENTINEL + '\n';
    const planPage: LinkPlanPage = { slug: 'page-01', page_kind: 'article', client_link: CLIENT, cross_links: [] };
    const injected = injectClientLink(draft, planPage).body;
    const finalBody = '\n' + injected.trimStart();
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', repairBrief.slug + '.body.md');
    writeFile(bodyPath, draft);
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-2',
      tool_use_id: 'toolu-2'
    });
    const asm = await runScript(repo, ASSEMBLE, [spec, bodyPath]);
    expect(asm.code, 'assembly: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK page-01');

    const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
    expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);
    const rerun = await runVerify(repo, handoff);
    expect(rerun.code, 'rerun: ' + rerun.stderr + rerun.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  // #289 F1, criterion 1: the assigned parenthesized dilutor URL must survive
  // real assembly, finalization and network verification — the manifest
  // handoff, not just the claim-binding helpers. Synthetic case, labelled.
  test('a parenthesized dilutor URL survives assembly, finalize and verify end to end', async () => {
    const PAREN_URL = 'https://en.wikipedia.org/wiki/Eastside_(King_County,_Washington)';
    const PAREN_DILUTOR = { url: PAREN_URL, title: 'Eastside' };
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeDilutors(repo, 'site-1', { 'page-01': [PAREN_DILUTOR] });
    writeBriefWith(repo, 'site-1', 'page-01', 'article', {
      client_url: CLIENT.url,
      dilutors: [PAREN_DILUTOR],
      editorial_identity: IDENTITY
    });
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
    ]);
    writeChrome(repo, 'site-1');
    writePersona(repo, 'site-1');
    const sessionBody = 'intro paragraph one.\n\nSee [the Eastside guide](' + PAREN_URL + ') for context.\n\n' + BODY_LINK_SENTINEL + '\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, sessionBody);
    const planPage: LinkPlanPage = { slug: 'page-01', page_kind: 'article', client_link: CLIENT, cross_links: [] };
    const injected = injectClientLink(sessionBody, planPage).body;
    const finalBody = parseMarkdownDocument(serializeMarkdownDocument({ slug: 'page-01' }, injected)).body;
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });

    const asm = await runScript(repo, ASSEMBLE, [
      path.join(contentDir(repo, 'site-1'), 'briefs', 'page-01.json'),
      bodyPath
    ]);
    expect(asm.code, 'assembly: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK page-01');

    writeContentManifest(repo, [{
      unit_id: 'site-1/page-01',
      unit_type: 'article',
      group: 'site-1',
      path: 'site-1/04-content/pages/page-01.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/page-01.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-01.json',
      status: 'pending'
    }]);
    const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
    expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);

    // Finalization rebuilt the manifest from the plan and written body: the
    // dilutor entry must carry the full untruncated URL and emitted anchor.
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: Record<string, string>[] }[];
      placed_dilutor_urls: { url: string }[];
    };
    const entry = manifest.pages.find((page) => page.slug === 'page-01');
    expect(entry).toBeDefined();
    expect(entry!.links).toContainEqual({
      kind: 'dilutor',
      anchor_text: 'the Eastside guide',
      anchor_type: 'dilutor',
      target_url: PAREN_URL,
      position: 'dilutor'
    });
    expect(manifest.placed_dilutor_urls.map((placed) => placed.url)).toEqual([PAREN_URL]);

    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'verify: ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('a topic_hub missing a child link fails; linked and childless hubs pass', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/lone-hub', slug: 'lone-hub', page_kind: 'topic_hub', display_title: 'Lone Hub' },
      { url_path: '/topics/child-a', slug: 'child-a', page_kind: 'article', display_title: 'Child A', parent_url_path: '/topics' },
      { url_path: '/topics/child-b', slug: 'child-b', page_kind: 'article', display_title: 'Child B', parent_url_path: '/topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' }
    ]);
    writeChrome(repo, 'site-1', { nav_labels: { '/topics': 'Topics', '/lone-hub': 'Lone Hub', '/about': 'About' } });
    const hubBody = 'intro paragraph one.\n\nSee [the first child page](/topics/child-a) here.\n';
    const slugs = ['topics', 'lone-hub', 'child-a', 'child-b'];
    writeLinkPlan(repo, 'site-1', 'footer', slugs.map((slug) => ({ slug })));
    writePage(repo, 'site-1', 'topics', 'topic_hub', hubBody);
    writePage(repo, 'site-1', 'lone-hub', 'topic_hub', BODY);
    writePage(repo, 'site-1', 'child-a', 'article', BODY);
    writePage(repo, 'site-1', 'child-b', 'article', BODY);
    for (const slug of slugs) {
      writeBrief(repo, 'site-1', slug, slug.endsWith('hub') || slug === 'topics' ? 'topic_hub' : 'article');
      writeEvidence(repo, 'site-1', slug);
    }
    writeWeaveManifest(repo, 'site-1', slugs.map((slug) => ({
      slug,
      kind: slug === 'topics' || slug === 'lone-hub' ? 'topic_hub' : 'article'
    })));
    const handoff = writeGateHandoff(repo);

    const failRun = await runVerify(repo, handoff);
    expect(failRun.code, 'exit ' + failRun.code + ': ' + failRun.stderr + failRun.stdout).toBe(0);
    const entries = readRepairs(repo).repairs;
    const entry = entries.find((e) => e.unit_id === 'site-1/topics');
    expect(entry, 'topics repair entry present; got ' + entries.map((e) => e.unit_id).join(',')).toBeDefined();
    expect(entry.unit_id).toBe('site-1/topics');
    expect(entry.kind).toBe('links');
    expect(entry.unit_type).toBe('topic_hub');
    expect((entry.items as string[]).some((item) => item === 'hub_child_link_missing: topics -> child-b /topics/child-b')).toBe(true);

    // satellite-writer-contract: the check asks only that every child is
    // linked — a child linked twice, with an anchor that is not its title,
    // still verifies.
    const linkedBody = 'intro paragraph one.\n\nSee [the first child page](/topics/child-a) here.\n\nMore on [cooling in the neighborhood](/topics/child-a) too.\n\nThen [the second child page](/topics/child-b) too.\n';
    writePage(repo, 'site-1', 'topics', 'topic_hub', linkedBody);
    writeEvidence(repo, 'site-1', 'topics');
    writeWeaveManifest(repo, 'site-1', slugs.map((slug) => ({
      slug,
      kind: slug === 'topics' || slug === 'lone-hub' ? 'topic_hub' : 'article'
    })));
    const passRun = await runVerify(repo, handoff);
    expect(passRun.code, 'verify: ' + passRun.stderr + passRun.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('an added child flags the parent hub and the repair brief lists current sitemap children', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    // Site-1 info_or_blog: /topics topic_hub plus woven child-a; the update
    // added child-c to the sitemap (and manifest as a page unit target).
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/topics/child-a', slug: 'child-a', page_kind: 'article', display_title: 'Child A', parent_url_path: '/topics' },
      { url_path: '/topics/child-c', slug: 'child-c', page_kind: 'article', display_title: 'Child C', parent_url_path: '/topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' }
    ]);
    // Site-2 local_qa: /pipes topic_cluster plus woven question-a; the update
    // added question-b to the sitemap.
    writeSitemap(repo, 'site-2', 'local_qa', [
      { url_path: '/pipes', slug: 'pipes', page_kind: 'topic_cluster', display_title: 'Pipes', topic_slug: 'pipes' },
      { url_path: '/pipes/question-a', slug: 'question-a', page_kind: 'question_detail', display_title: 'Question A', parent_url_path: '/pipes', question_text: 'Question A?' },
      { url_path: '/pipes/question-b', slug: 'question-b', page_kind: 'question_detail', display_title: 'Question B', parent_url_path: '/pipes', question_text: 'Question B?' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' }
    ]);
    const staleChildren = [{ slug: 'child-a', title: 'Child A', url: '/topics/child-a' }];
    const staleCluster = [{ slug: 'question-a', title: 'Question A', url: '/pipes/question-a' }];
    const linkA = '[the first child page](/topics/child-a)';
    const linkQ = '[the first question](/pipes/question-a)';
    writeLinkPlan(repo, 'site-1', 'footer', ['topics', 'child-a'].map((slug) => ({ slug })));
    writeLinkPlan(repo, 'site-2', 'footer', ['pipes', 'question-a'].map((slug) => ({ slug })));
    writePage(repo, 'site-1', 'topics', 'topic_hub', 'site-1 hub notes.\n\nSee ' + linkA + ' here.\n');
    writePage(repo, 'site-1', 'child-a', 'article', siteBody('site-1', 'child-a'));
    writePage(repo, 'site-2', 'pipes', 'topic_cluster', 'site-2 cluster notes.\n\nSee ' + linkQ + ' here.\n');
    writePage(repo, 'site-2', 'question-a', 'question_detail', siteBody('site-2', 'question-a'));
    writeBriefWith(repo, 'site-1', 'topics', 'topic_hub', { children: staleChildren });
    writeBrief(repo, 'site-1', 'child-a', 'article');
    writeBriefWith(repo, 'site-2', 'pipes', 'topic_cluster', { children: staleCluster });
    writeBrief(repo, 'site-2', 'question-a', 'question_detail');
    for (const [siteId, slug] of [['site-1', 'topics'], ['site-1', 'child-a'], ['site-2', 'pipes'], ['site-2', 'question-a']] as const) {
      writeEvidence(repo, siteId, slug);
    }
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'topics', kind: 'topic_hub' },
      { slug: 'child-a', kind: 'article' }
    ]);
    writeWeaveManifest(repo, 'site-2', [
      { slug: 'pipes', kind: 'topic_cluster' },
      { slug: 'question-a', kind: 'question_detail' }
    ]);
    writeChrome(repo, 'site-1', { nav_labels: { '/topics': 'Topics site-1', '/about': 'About site-1' } });
    writeChrome(repo, 'site-2', { nav_labels: { '/pipes': 'Pipes site-2', '/about': 'About site-2' } });
    writeLedger(repo, ['site-1', 'site-2'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          cycleSite('site-1', [
            pendingIdea({ kind: 'new_article', idea_id: 'idea-n1', slug: 'child-c', page_kind: 'article', subject: 'child c', title: 'Child C', group: 'Topics', rationale: 'new' })
          ]),
          cycleSite('site-2', [
            pendingIdea({ kind: 'new_article', idea_id: 'idea-n2', slug: 'question-b', page_kind: 'article', subject: 'question b', title: 'Question B', group: 'Pipes', rationale: 'new' })
          ])
        ],
        gate_intent: null
      }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'verify: ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const hubEntry = repairs.find((e) => e.unit_id === 'site-1/topics')!;
    expect(hubEntry, 'hub repair entry present').toBeDefined();
    expect((hubEntry.items as string[]).some((item) => item === 'hub_child_link_missing: topics -> child-c /topics/child-c')).toBe(true);
    const hubBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, hubEntry), 'utf8')) as { children?: { slug: string; title: string; url: string }[] };
    expect(hubBrief.children).toEqual([
      { slug: 'child-a', title: 'Child A', url: '/topics/child-a' },
      { slug: 'child-c', title: 'Child C', url: '/topics/child-c' }
    ]);
    const clusterEntry = repairs.find((e) => e.unit_id === 'site-2/pipes')!;
    expect(clusterEntry, 'cluster repair entry present').toBeDefined();
    expect((clusterEntry.items as string[]).some((item) => item === 'hub_child_link_missing: pipes -> question-b /pipes/question-b')).toBe(true);
    const clusterBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, clusterEntry), 'utf8')) as { children?: { slug: string; title: string; url: string }[] };
    expect(clusterBrief.children).toEqual([
      { slug: 'question-a', title: 'Question A', url: '/pipes/question-a' },
      { slug: 'question-b', title: 'Question B', url: '/pipes/question-b' }
    ]);

    // Criterion 3's other half: a repaired body that links the added child
    // passes verify for both hub kinds. Rewrite the bodies, refresh
    // evidence and manifest hashes, and rerun the same gate.
    writePage(repo, 'site-1', 'topics', 'topic_hub', 'site-1 hub notes.\n\nSee ' + linkA + ' here.\n\nAlso [the new child page](/topics/child-c).\n');
    writePage(repo, 'site-2', 'pipes', 'topic_cluster', 'site-2 cluster notes.\n\nSee ' + linkQ + ' here.\n\nAlso [the new question](/pipes/question-b).\n');
    writeEvidence(repo, 'site-1', 'topics');
    writeEvidence(repo, 'site-2', 'pipes');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'topics', kind: 'topic_hub' },
      { slug: 'child-a', kind: 'article' }
    ]);
    writeWeaveManifest(repo, 'site-2', [
      { slug: 'pipes', kind: 'topic_cluster' },
      { slug: 'question-a', kind: 'question_detail' }
    ]);
    const rerun = await runVerify(repo, handoff);
    expect(rerun.code, 'verify rerun: ' + rerun.stderr + rerun.stdout).toBe(0);
    const rerunUnits = new Set(readRepairs(repo).repairs.map((e) => e.unit_id));
    expect(rerunUnits.has('site-1/topics')).toBe(false);
    expect(rerunUnits.has('site-2/pipes')).toBe(false);
  });

  // #289 F1: the recorded writer run's own brief/body/evidence through all
  // three stages, per the design's real producer case. Real recording inputs,
  // copied unmodified from the satellite-write recording.
  test('the recorded writer bodies assemble, finalize and verify clean on the real inputs', async () => {
    const rec = path.join(WORKTREE, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/recording');
    const REC_CLIENT_URL = 'https://hollowbrookpt.example/';
    const REC_DILUTORS = {
      about: { url: 'https://www.nia.nih.gov/health/exercise-and-physical-activity', title: 'National Institute on Aging: exercise and physical activity' },
      'walking-back-after-a-knee-injury': { url: 'https://www.cdc.gov/falls/', title: 'CDC: preventing falls among older adults' }
    };
    const recSlugs = ['home', 'about', 'contact', 'walking-back-after-a-knee-injury'];
    const repo = makeRepo();
    writeConfig(repo, ['site-1'], { 'site-1': { author_name: 'Mara Ellison' } });
    writeLedger(repo, ['site-1'], null);
    writeJson(path.join(repo.artifact, '00-network/providers.json'), {
      _schema_version: '1.0.0',
      network_id: NETWORK_ID,
      active: false,
      client: { name: 'Hollow Brook Physical Therapy', website: REC_CLIENT_URL },
      geographies: []
    });
    // The recorded article evidence carries topic_bindings; verify needs the
    // same facts file the recording's prep ran with so the bound id resolves
    // and the CDC publisher joins the page's proper-noun allowlist.
    writeFile(
      path.join(repo.artifact, '00-network', 'topic-facts.json'),
      fs.readFileSync(path.join(WORKTREE, '.claude/hooks/tests/fixtures/client-voice-spine/satellite-write/seed/artifact/00-network/topic-facts.json'), 'utf8'),
    );
    writeJson(path.join(contentDir(repo, 'site-1'), 'link-plan.json'), {
      schema_version: '0.2.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      client_url: REC_CLIENT_URL,
      site_placement: 'home',
      total_pages: recSlugs.length,
      anchor_summary: { branded: 1, partial_match: 0, naked: 0, exact_match: 0 },
      pages: recSlugs.map((slug) => ({
        slug,
        page_kind: slug === 'walking-back-after-a-knee-injury' ? 'article' : slug,
        ...(slug === 'home'
          ? { client_link: { url: REC_CLIENT_URL, anchor_type: 'branded', anchor_text: 'Hollow Brook Physical Therapy', position: 'body' } }
          : {}),
        cross_links: []
      }))
    });
    writeJson(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), {
      schema_version: '0.1.0',
      site_id: 'site-1',
      mode: 'production',
      generated_at: '2026-09-01T00:00:00Z',
      dilutor_count_range: { min: 1, max: 10 },
      pages: Object.entries(REC_DILUTORS).map(([slug, dilutor]) => ({
        slug,
        dilutors: [{ ...dilutor, source: 'fresh', verified_at: '2026-09-01T00:00:00Z' }]
      }))
    });
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/contact', slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { url_path: '/walking-back-after-a-knee-injury', slug: 'walking-back-after-a-knee-injury', page_kind: 'article', display_title: 'Walking back after a knee injury' }
    ]);
    writeChrome(repo, 'site-1', { nav_labels: { '/about': 'About' } });
    writePersona(repo, 'site-1');
    for (const slug of recSlugs) {
      const dir = contentDir(repo, 'site-1');
      writeFile(path.join(dir, 'briefs', slug + '.json'), fs.readFileSync(path.join(rec, 'briefs', slug + '.json'), 'utf8'));
      writeFile(path.join(dir, 'evidence', slug + '.json'), fs.readFileSync(path.join(rec, 'evidence', slug + '.json'), 'utf8'));
      const bodyPath = path.join(dir, 'bodies', slug + '.body.md');
      writeFile(bodyPath, fs.readFileSync(path.join(rec, 'bodies', slug + '.body.md'), 'utf8'));
      const asm = await runScript(repo, ASSEMBLE, [path.join(dir, 'briefs', slug + '.json'), bodyPath]);
      expect(asm.code, 'assembly ' + slug + ': ' + asm.stderr + asm.stdout).toBe(0);
      expect(asm.stdout).toContain('ASSEMBLY_OK ' + slug);
    }

    writeContentManifest(repo, recSlugs.map((slug) => ({
      unit_id: 'site-1/' + slug,
      unit_type: slug === 'walking-back-after-a-knee-injury' ? 'article' : slug,
      group: 'site-1',
      path: 'site-1/04-content/pages/' + slug + '.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/' + slug + '.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/' + slug + '.json',
      status: 'pending'
    })));
    const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
    expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);

    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: Record<string, string>[] }[];
      placed_dilutor_urls: { page_slug: string; url: string }[];
    };
    for (const [slug, dilutor] of Object.entries(REC_DILUTORS)) {
      const entry = manifest.pages.find((page) => page.slug === slug);
      expect(entry).toBeDefined();
      expect(entry!.links).toContainEqual({
        kind: 'dilutor',
        anchor_text: bodyLinks(parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', slug + '.md'), 'utf8')).body).find((link) => link.target_url === dilutor.url)!.anchor_text,
        anchor_type: 'dilutor',
        target_url: dilutor.url,
        position: 'dilutor'
      });
    }
    expect(new Set(manifest.placed_dilutor_urls.map((placed) => placed.url))).toEqual(
      new Set(Object.values(REC_DILUTORS).map((dilutor) => dilutor.url))
    );

    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'verify: ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('R1.1 a refused client link assembles, finalizes without it, and verifies clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writeDilutors(repo, 'site-1', ABOUT_DILUTOR);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
    ]);
    writeChrome(repo, 'site-1');
    writePersona(repo, 'site-1');
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, BODY);
    const refusal = {
      page_slug: 'page-01',
      planned_anchor: 'Client Home',
      planned_position: 'body',
      planned_target_url: CLIENT.url,
      reason: 'no_natural_host',
      candidate_section_excerpt: 'intro paragraph one.',
      probe_response: null,
      weaver_recommended_action: 'Re-run link planning with this slug excluded.'
    };
    // The draft the worker wrote: no client link in the body, refusal recorded.
    const finalBody = parseMarkdownDocument(serializeMarkdownDocument({ slug: 'page-01' }, BODY)).body;
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: [],
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1',
      refusals: [refusal]
    });
    const spec = path.join(contentDir(repo, 'site-1'), 'briefs', 'page-01.json');

    const asm = await runScript(repo, ASSEMBLE, [spec, bodyPath]);
    expect(asm.code, 'assembly: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK page-01');
    const writtenBody = parseMarkdownDocument(
      fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'page-01.md'), 'utf8')
    ).body;
    expect(writtenBody).not.toContain(CLIENT.url);

    writeContentManifest(repo, [{
      unit_id: 'site-1/page-01',
      unit_type: 'article',
      group: 'site-1',
      path: 'site-1/04-content/pages/page-01.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/page-01.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-01.json',
      status: 'pending'
    }]);
    const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
    expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { kind: string; target_url: string }[] }[];
    };
    expect(manifest.pages[0].links.some((link) => link.kind === 'client')).toBe(false);
    const refusals = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'refusals.json'), 'utf8')) as {
      refusals: { planned_target_url: string }[];
    };
    expect(refusals.refusals.length).toBe(1);
    expect(refusals.refusals[0].planned_target_url).toBe(CLIENT.url);

    const handoff = writeGateHandoff(repo);
    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('R1.2 a NO verdict with a matching recorded refusal verifies clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    const noJudgment: AnchorJudgment = {
      anchor_text: 'Client Home',
      target_url: CLIENT.url,
      verdict: 'NO',
      rationale: 'Anchor truly incompatible.',
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    };
    writeEvidence(repo, 'site-1', 'page-01', {
      judgments: [noJudgment],
      refusals: [{
        page_slug: 'page-01',
        planned_anchor: 'Client Home',
        planned_position: 'footer',
        planned_target_url: CLIENT.url,
        reason: 'anchor_text_mismatch',
        candidate_section_excerpt: '',
        probe_response: 'Anchor truly incompatible.',
        weaver_recommended_action: 'Re-run link planning with a topically compatible body-link target.'
      }]
    });
    // Finalize omitted the client link because the refusal targets its URL.
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [noJudgment], links: [] }]);
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('R1.2 a bare NO verdict with no matching refusal still flags anchor_text_mismatch', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    const noJudgment: AnchorJudgment = {
      anchor_text: 'Client Home',
      target_url: CLIENT.url,
      verdict: 'NO',
      rationale: 'Anchor truly incompatible.',
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    };
    writeEvidence(repo, 'site-1', 'page-01', { judgments: [noJudgment] });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [noJudgment] }]);
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-01');
    expect(repairs[0].unit_type).toBe('article');
    expect(repairs[0].kind).toBe('links');
    expect((repairs[0].items as string[]).some((item) => item === 'anchor_text_mismatch: Client Home -> ' + CLIENT.url)).toBe(true);
  });

  test('AC7.5 update findings: pending idea, stale choice file, unswapped dilutor link', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }], 'page-02');
    const dilutorBody = 'intro.\n\nsee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', dilutorBody);
    writePage(repo, 'site-1', 'page-02', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeBrief(repo, 'site-1', 'page-02', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', links: [
        { kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'footer' },
        { kind: 'dilutor', anchor_text: 'Old Resource', anchor_type: 'dilutor', target_url: OLD_URL, position: 'dilutor' }
      ] },
      { slug: 'page-02', kind: 'article' }
    ]);
    const bound = pageHash(repo, 'site-1', 'page-02');
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'refresh', idea_id: 'idea-r1', slug: 'page-02', source_body_sha256: bound, angle: 'seasonal', rationale: 'stale' }),
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] }),
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-d2', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] }, outcome: { status: 'applied', slugs: ['page-01'], dilutor_url: NEW_A }, planned_slug: null }
        ])],
        gate_intent: null
      }
    ]);
    // idea-d1 has a choice file with swapped candidate order: invalid.
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: [NEW_B, NEW_A],
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
      dilutor_url: NEW_B,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(3);

    const pending = repairs.find((e) => e.unit_id === 'site-1/page-02')!;
    expect(pending.kind).toBe('paragraphs');
    expect(pending.unit_type).toBe('article');
    expect(pending.evidence_path).toBe('seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-02.json');
    expect((pending.items as string[]).some((item) => item === 'update_idea_pending: idea-r1')).toBe(true);
    const pendingBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, pending), 'utf8')) as {
      update: { cycle_id: string; ideas: { idea: { idea_id: string } }[]; bound_body_sha256: string; sources: { slug: string }[] };
    };
    expect(pendingBrief.update.cycle_id).toBe('cycle-1');
    expect(pendingBrief.update.ideas.map((i) => i.idea.idea_id)).toEqual(['idea-r1']);
    expect(pendingBrief.update.bound_body_sha256).toBe(pageHash(repo, 'site-1', 'page-02'));
    expect(pendingBrief.update.sources[0].slug).toBe('page-02');

    const stale = repairs.find((e) => e.unit_id === 'site-1/dilutor-choice-cycle-1-idea-d1')!;
    expect(stale.kind).toBe('links');
    expect(stale.unit_type).toBe('dilutor_choice');
    expect(stale.path).toBe('site-1/04-content/update-choices/cycle-1/idea-d1.json');
    expect(stale.evidence_path).toBe('seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/update-choices/cycle-1/idea-d1.json');
    expect((stale.items as string[]).some((item) => item.startsWith('dilutor_choice_stale:'))).toBe(true);
    const choiceBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, stale), 'utf8')) as {
      update: { cycle_id: string; bound_body_sha256: string | null; sources: { slug: string; body: string }[] };
    };
    // Dilutor-choice repair briefs carry no client link (D6).
    expect('client_link' in choiceBrief).toBe(false);
    expect(choiceBrief.update.cycle_id).toBe('cycle-1');
    expect(choiceBrief.update.bound_body_sha256).toBe(null);
    expect(choiceBrief.update.sources.map((s) => s.slug)).toEqual(['page-01']);
    expect(choiceBrief.update.sources[0].body).toContain(OLD_URL);

    const swap = repairs.find((e) => e.unit_id === 'site-1/page-01')!;
    expect(swap.kind).toBe('links');
    expect(swap.unit_type).toBe('article');
    expect((swap.items as string[]).some((item) => item === 'dilutor_swap_pending: ' + OLD_URL + ' -> ' + NEW_A)).toBe(true);
    const swapBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, swap), 'utf8')) as {
      update: { ideas: { idea: { idea_id: string }; outcome: { status: string } }[]; sources: { slug: string; body: string }[] };
    };
    const swapIdea = swapBrief.update.ideas.find((i) => i.idea.idea_id === 'idea-d2')!;
    expect(swapIdea.outcome.status).toBe('applied');
    expect(swapBrief.update.sources[0].body).toContain(OLD_URL);
  });

  test('R2.2 swap repairs for spanning ideas chunk at eight units per batch', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    const inD1 = (slug: string) => slug <= 'page-08';
    const inD2 = (slug: string) => slug >= 'page-08';
    const slugs = Array.from({ length: 15 }, (_, i) => 'page-' + String(i + 1).padStart(2, '0'));
    writeLinkPlan(repo, 'site-1', 'footer', slugs.map((slug) => ({ slug })));
    for (const slug of slugs) {
      const links = [];
      if (inD1(slug)) links.push('see [Old Resource](' + OLD_URL + ') here.');
      if (inD2(slug)) links.push('also [Old Two](' + OLD2_URL + ') there.');
      const body = 'intro paragraph one.\n\n' + links.join('\n\n') + '\n';
      writePage(repo, 'site-1', slug, 'article', body);
      writeBrief(repo, 'site-1', slug, 'article');
      writeEvidence(repo, 'site-1', slug);
    }
    writeWeaveManifest(repo, 'site-1', slugs.map((slug) => ({
      slug,
      kind: 'article',
      links: [
        ...(inD1(slug) ? [{ kind: 'dilutor', anchor_text: 'Old Resource', anchor_type: 'dilutor', target_url: OLD_URL, position: 'dilutor' }] : []),
        ...(inD2(slug) ? [{ kind: 'dilutor', anchor_text: 'Old Two', anchor_type: 'dilutor', target_url: OLD2_URL, position: 'dilutor' }] : [])
      ]
    })));
    // Post-finalize shape: both swaps applied to the plan files, bodies not
    // yet rewritten by the repair pass.
    const d1 = Array.from({ length: 8 }, (_, i) => 'page-' + String(i + 1).padStart(2, '0'));
    const d2 = Array.from({ length: 8 }, (_, i) => 'page-' + String(i + 8).padStart(2, '0'));
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] }, outcome: { status: 'applied', slugs: d1, dilutor_url: NEW_A }, planned_slug: null },
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-d2', replace_url: OLD2_URL, candidate_urls: [NEW_B, NEW_A] }, outcome: { status: 'applied', slugs: d2, dilutor_url: NEW_B }, planned_slug: null }
        ])],
        gate_intent: null
      }
    ]);
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.units_per_batch).toBe(8);
    expect(envelope.repairs.length).toBe(15);
    expect(envelope.repairs.every((e) => e.group === 'site-1')).toBe(true);
    expect(envelope.repairs.every((e) => e.kind === 'links')).toBe(true);
    const shared = envelope.repairs.find((e) => e.unit_id === 'site-1/page-08')!;
    expect(shared.items as string[]).toContain('dilutor_swap_pending: ' + OLD_URL + ' -> ' + NEW_A);
    expect(shared.items as string[]).toContain('dilutor_swap_pending: ' + OLD2_URL + ' -> ' + NEW_B);
    // The shared page's repair brief carries both applied ideas so assembly's
    // per-idea swap check can see them.
    const sharedBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, shared), 'utf8')) as {
      update: { ideas: { idea: { idea_id: string } }[] };
    };
    expect(sharedBrief.update.ideas.map((i) => i.idea.idea_id).sort()).toEqual(['idea-d1', 'idea-d2']);

    // Drive the real repair chunking: batch-lane repair partitions the 15
    // site-1 repairs into two batches capped at eight. The worker's SKILL.md
    // stub carries the pin that resolves its pool group.
    writeJson(path.join(repo.root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
      session_max_claims: 5,
      groups: [
        { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
        { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
      ]
    });
    writeFile(path.join(repo.root, '.claude/skills/write-satellite-batch/SKILL.md'),
      '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
    const objective = path.join(repo.control, 'verify', 'objective.txt');
    writeFile(objective, 'Repair each unit per its spec_path brief.\n');
    const handoffDir = path.join(repo.control, 'repair-handoffs');
    const repairRun = await runScript(repo, BATCH_LANE, [
      'repair', repairsPath(repo), handoffDir, 'content-' + NETWORK_ID, '1',
      objective, '.spec/writing/logs/write-satellite-batch', 'content-writing', 'write-satellite-batch', handoff
    ]);
    expect(repairRun.code, 'batch-lane repair: ' + repairRun.stderr + repairRun.stdout).toBe(0);
    const handoffs = fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json')).sort();
    expect(handoffs.length).toBe(2);
    const itemCounts = handoffs.map((f) =>
      (JSON.parse(fs.readFileSync(path.join(handoffDir, f), 'utf8')) as { work: { items: unknown[] } }).work.items.length
    ).sort();
    expect(itemCounts).toEqual([7, 8]);
  });

  test('AC3.2 an unplanned absolute link on a committed page maps to a links repair', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    const body = BODY + '\nRead [another guide](https://other.example/x) here.\n\n' + FOOTER + '\n';
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-01');
    expect(repairs[0].kind).toBe('links');
    expect(repairs[0].items as string[]).toContain('outbound_link_unplanned: https://other.example/x');
  });

  test('D10.1 authored client-link checks follow site_placement: home, rank and footer sites pass clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
    writeProviders(repo);
    // Home: exactly one client-domain link in the homepage body, none elsewhere.
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'index', page_kind: 'home' }, { slug: 'about-us' }], 'index');
    writePage(repo, 'site-1', 'index', 'home', siteLinkedBody('site-1', 'index'));
    writePage(repo, 'site-1', 'about-us', 'article', siteBody('site-1', 'about-us'));
    // Rank: exactly one on the planned top-N page, none elsewhere.
    writeLinkPlan(repo, 'site-2', 'rank', [{ slug: 'top-5' }, { slug: 'runner-up' }], 'top-5');
    writePage(repo, 'site-2', 'top-5', 'article', siteLinkedBody('site-2', 'top-5'));
    writePage(repo, 'site-2', 'runner-up', 'article', siteBody('site-2', 'runner-up'));
    // Footer: no authored client link anywhere; the renderer owns it.
    writeLinkPlan(repo, 'site-3', 'footer', [{ slug: 'page-01' }, { slug: 'page-02' }]);
    writePage(repo, 'site-3', 'page-01', 'article', siteBody('site-3', 'page-01'));
    writePage(repo, 'site-3', 'page-02', 'article', siteBody('site-3', 'page-02'));
    for (const site of ['site-1', 'site-2', 'site-3']) {
      for (const slug of (site === 'site-1' ? ['index', 'about-us'] : site === 'site-2' ? ['top-5', 'runner-up'] : ['page-01', 'page-02'])) {
        writeEvidence(repo, site, slug);
      }
    }
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'index', kind: 'home' },
      { slug: 'about-us', kind: 'article' }
    ]);
    writeWeaveManifest(repo, 'site-2', [
      { slug: 'top-5', kind: 'article' },
      { slug: 'runner-up', kind: 'article' }
    ]);
    writeWeaveManifest(repo, 'site-3', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    const vlog = path.join(repo.root, '.spec/workspaces/seo/satellite-network', NETWORK_ID, 'verify/verify.log');
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout + (fs.existsSync(vlog) ? fs.readFileSync(vlog, 'utf8') : '')).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('AC3.2 a committed binding with no dossier entry maps to claim_binding_unknown_fact', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01', {
      claimBindings: [{
        claim: 'Something',
        provider: 'Nobody',
        dossier_ref: { kind: 'fact', key: 'not a dossier claim' },
        source_url: 'https://s.example/x',
        observed_at: '2026-09-01'
      }]
    });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].kind).toBe('links');
    expect((repairs[0].items as string[]).some((item) => item.startsWith('claim_binding_unknown_fact:'))).toBe(true);
  });

  test('D10.2 a rank page without a client-domain link fails even with a recorded no_natural_host refusal', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'rank', [{ slug: 'top-5' }, { slug: 'runner-up' }], 'top-5');
    writePage(repo, 'site-1', 'top-5', 'article', BODY);
    writePage(repo, 'site-1', 'runner-up', 'article', BODY);
    // The draft records the assembly-style refusal; verify maps the missing
    // authored link to a failure anyway, never an explained refusal.
    writeEvidence(repo, 'site-1', 'top-5', {
      refusals: [{
        page_slug: 'top-5',
        planned_anchor: CLIENT.anchor_text,
        planned_position: 'body',
        planned_target_url: CLIENT.url,
        reason: 'no_natural_host',
        candidate_section_excerpt: 'intro paragraph one.',
        probe_response: null,
        weaver_recommended_action: 'Re-run link planning with this slug excluded.'
      }]
    });
    writeEvidence(repo, 'site-1', 'runner-up');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'top-5', kind: 'article' },
      { slug: 'runner-up', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/top-5');
    expect(repairs[0].kind).toBe('links');
    expect((repairs[0].items as string[]).some((item) => item.startsWith('client_link_missing:'))).toBe(true);
  });

  test('AC3.2 a stale generation hash fails before link and binding checks', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    const body = BODY + '\nRead [another guide](https://other.example/x) here.\n\n' + FOOTER + '\n';
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    const fresh = pageHash(repo, 'site-1', 'page-01');
    const stale = hash('stale-body');
    writeEvidence(repo, 'site-1', 'page-01', { bodyHash: stale, judgmentsHash: fresh });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', bodyHash: stale, judgmentsHash: fresh }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    const items = repairs[0].items as string[];
    expect(items).toEqual([
      'body_hash_mismatch: evidence body_sha256 stale: body=' + fresh,
      'body_hash_mismatch: manifest body_sha256 stale: body=' + fresh
    ]);
  });

  // The #800 sibling write can rot the evidence stamp while the weave
  // manifest stays current; the stale committed stamp still gates the
  // dependent binding and link checks on that body (D12).
  test('AC3.2 an evidence-only stale generation hash still gates dependent checks', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    const body = BODY + '\nRead [another guide](https://other.example/x) here.\n\n' + FOOTER + '\n';
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    const fresh = pageHash(repo, 'site-1', 'page-01');
    const stale = hash('stale-body');
    writeEvidence(repo, 'site-1', 'page-01', { bodyHash: stale, judgmentsHash: fresh });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', bodyHash: fresh, judgmentsHash: fresh }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    const items = repairs[0].items as string[];
    expect(items).toEqual(['body_hash_mismatch: evidence body_sha256 stale: body=' + fresh]);
  });

  // A hand-written evidence file is schema-valid but carries no assembly
  // stamp; verify flags it as a links repair instead of letting finalize
  // crash on the missing generation field.
  test('an unstamped evidence file maps to a links repair', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    const bodyHash = pageHash(repo, 'site-1', 'page-01');
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: bodyHash,
      anchor_judgments: judgmentsFor(LINKED_BODY),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].kind).toBe('links');
    const items = repairs[0].items as string[];
    expect(items).toContain('generation_missing: page-01');
  });

  test('QK-O1 the client-item link verifies only on the planned top-N page', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    // 0.2.0 rank plan names the planned top-N page; briefs carry it through
    // planned_topn_slug and verify checks the authored link per placement.
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'best-tucson-hvac', page_kind: 'topn_list' },
      { slug: 'second-topn' },
      { slug: 'no-brief-topn' }
    ], 'best-tucson-hvac');
    writeProviders(repo, [{
      target_city: 'Tucson',
      providers: [
        { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: { value: 5, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] },
        { name: 'Rival Air', website: sourced('https://rival.example/'), city: sourced('Tucson'), google_rating: { value: 4, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] }
      ],
      ranking: {
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 5, source_url: 'https://phx.example/x', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 4, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    }]);
    const topnBody = 'Methodology: ranked by Google rating.\n\n1. [Client Co](' + CLIENT.url + ') leads.\n\n2. Rival Air follows.\n';
    // Planned page: the brief records its slug, so item 1 keeps the client link.
    writePage(repo, 'site-1', 'best-tucson-hvac', 'topn_list', topnBody);
    writeBriefWith(repo, 'site-1', 'best-tucson-hvac', 'topn_list', { planned_topn_slug: 'best-tucson-hvac' });
    writeEvidence(repo, 'site-1', 'best-tucson-hvac');
    // Same body on a second top-N page whose plan names a different slug.
    writePage(repo, 'site-1', 'second-topn', 'topn_list', topnBody);
    writeBriefWith(repo, 'site-1', 'second-topn', 'topn_list', { planned_topn_slug: 'best-tucson-hvac' });
    writeEvidence(repo, 'site-1', 'second-topn');
    // Same body on a top-N page with no brief at all: closed default.
    writePage(repo, 'site-1', 'no-brief-topn', 'topn_list', topnBody);
    writeEvidence(repo, 'site-1', 'no-brief-topn');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'best-tucson-hvac', kind: 'topn_list' },
      { slug: 'second-topn', kind: 'topn_list' },
      { slug: 'no-brief-topn', kind: 'topn_list' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id).sort()).toEqual(['site-1/no-brief-topn', 'site-1/second-topn']);
    for (const entry of repairs) {
      expect(entry.kind).toBe('links');
      expect((entry.items as string[]).some((item) => item === 'client_link_misplaced: rank item 1')).toBe(true);
    }
    // The repair brief for second-topn inherits the prep brief's planned slug.
    const second = repairs.find((entry) => entry.unit_id === 'site-1/second-topn')!;

    const repairBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, second), 'utf8')) as Record<string, unknown>;
    expect(repairBrief.planned_topn_slug).toBe('best-tucson-hvac');
  });

  test('earned-rank: a client link verifies in the client\'s own ranked item, and items before it stay closed', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const rating = (value: number) => ({ value, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'best-tucson-hvac', page_kind: 'topn_list' },
      { slug: 'second-topn' }
    ], 'best-tucson-hvac');
    writeProviders(repo, [{
      target_city: 'Tucson',
      providers: [
        { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: rating(3), google_review_count: null, google_business_profile: null, facts: [] },
        { name: 'Rival Air', website: sourced('https://rival.example/'), city: sourced('Tucson'), google_rating: rating(5), google_review_count: null, google_business_profile: null, facts: [] },
        { name: 'Beta Hydro', website: sourced('https://beta.example/'), city: sourced('Tucson'), google_rating: rating(4), google_review_count: null, google_business_profile: null, facts: [] }
      ],
      ranking: {
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 3, source_url: 'https://phx.example/x', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 5, source_url: 'https://phx.example/x', observed_at: '2026-09-01' },
          { provider: 'Beta Hydro', value: 4, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }
        ],
        order: ['Rival Air', 'Beta Hydro', 'Client Co']
      }
    }]);
    // The client ranks third; the planned page links it in item 3 and passes.
    const good = 'Methodology: ranked by Google rating.\n\n1. Rival Air leads.\n2. Beta Hydro follows.\n3. [Client Co](' + CLIENT.url + ') takes third.\n';
    writePage(repo, 'site-1', 'best-tucson-hvac', 'topn_list', good);
    writeBriefWith(repo, 'site-1', 'best-tucson-hvac', 'topn_list', { planned_topn_slug: 'best-tucson-hvac' });
    writeEvidence(repo, 'site-1', 'best-tucson-hvac');
    // A non-planned top-N page carrying the same item-3 link is misplaced.
    writePage(repo, 'site-1', 'second-topn', 'topn_list', good);
    writeBriefWith(repo, 'site-1', 'second-topn', 'topn_list', { planned_topn_slug: 'best-tucson-hvac' });
    writeEvidence(repo, 'site-1', 'second-topn');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'best-tucson-hvac', kind: 'topn_list' },
      { slug: 'second-topn', kind: 'topn_list' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/second-topn']);
    expect((repairs[0].items as string[]).some((item) => item === 'client_link_misplaced: rank item 3')).toBe(true);
  });

  // satellite-writer-contract: approved links stand inside rank items — the
  // recorded provider profile at item 2, an assigned dilutor at item 3 — and
  // a plain-text address is prose; the page verifies with no repair.
  test('a topn page carrying a profile link, a dilutor link inside rank items and a plain-text URL verifies clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const rating = (value: number, url = 'https://phx.example/x') => ({ value, source_url: url, observed_at: '2026-09-01' });
    const CLIENT_GBP = 'https://www.google.com/maps/place/Client+Co';
    const RIVAL_GBP = 'https://www.google.com/maps/place/Rival+Air';
    const BETA_GBP = 'https://www.google.com/maps/place/Beta+Hydro';
    const DILUTOR = { url: 'https://field-guides.example/seasonal-service', title: 'Seasonal service checklist' };
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'best-tucson-hvac', page_kind: 'topn_list' }
    ], 'best-tucson-hvac');
    writeProviders(repo, [{
      target_city: 'Tucson',
      providers: [
        { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: rating(5, CLIENT_GBP), google_review_count: null, google_business_profile: sourced(CLIENT_GBP), facts: [] },
        { name: 'Rival Air', website: sourced('https://rival.example/'), city: sourced('Tucson'), google_rating: rating(4, RIVAL_GBP), google_review_count: null, google_business_profile: sourced(RIVAL_GBP), facts: [] },
        { name: 'Beta Hydro', website: sourced('https://beta.example/'), city: sourced('Tucson'), google_rating: rating(3, BETA_GBP), google_review_count: null, google_business_profile: sourced(BETA_GBP), facts: [] }
      ],
      ranking: {
        criterion: 'google_rating',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 5, source_url: CLIENT_GBP, observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 4, source_url: RIVAL_GBP, observed_at: '2026-09-01' },
          { provider: 'Beta Hydro', value: 3, source_url: BETA_GBP, observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air', 'Beta Hydro']
      }
    }]);
    const body = [
      'Methodology: ranked by Google rating.',
      '',
      '1. [Client Co](' + CLIENT.url + ') leads.',
      '2. [Rival Air](' + RIVAL_GBP + ') follows.',
      '3. Beta Hydro posts steady crews; see [a field guide](' + DILUTOR.url + ').',
      '',
      'Field notes at https://notes.example/ for later.'
    ].join('\n');
    writePage(repo, 'site-1', 'best-tucson-hvac', 'topn_list', body);
    writeBriefWith(repo, 'site-1', 'best-tucson-hvac', 'topn_list', { planned_topn_slug: 'best-tucson-hvac', dilutors: [DILUTOR] });
    writeDilutors(repo, 'site-1', { 'best-tucson-hvac': [DILUTOR] });
    writeEvidence(repo, 'site-1', 'best-tucson-hvac');
    writeWeaveManifest(repo, 'site-1', [
      {
        slug: 'best-tucson-hvac',
        kind: 'topn_list',
        links: [
          { kind: 'client', anchor_text: 'Client Co', anchor_type: 'branded', target_url: CLIENT.url, position: 'body' },
          { kind: 'dilutor', anchor_text: 'a field guide', anchor_type: 'dilutor', target_url: DILUTOR.url, position: 'dilutor' }
        ]
      }
    ], [{ site_id: 'site-1', page_slug: 'best-tucson-hvac', url: DILUTOR.url, iso_timestamp: '2026-09-01T00:00:00Z' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('saved evidence belonging to another page repairs as evidence_slug_mismatch', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    // The recorded slug belongs to another unit: verify still refuses it
    // (assembly's draft-slug compare is gone; this saved-evidence check stays).
    const evidencePath = path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json');
    const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as Record<string, unknown>;
    evidence.slug = 'other-page';
    writeJson(evidencePath, evidence);
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/page-01']);
    expect((repairs[0].items as string[]).some((item) => item === 'evidence_slug_mismatch: other-page')).toBe(true);
  });

  // The #800 overwrite writes a whole schema-valid sibling evidence file:
  // slug, generation hash and judgments all belong to another page. Its
  // foreign judgment list must not displace the recipient's manifest
  // judgments, so no anchor_judgment finding can appear beside the
  // slug/hash findings.
  test('a sibling evidence overwrite emits slug and hash findings, never a judgment finding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    const foreignBody = 'Foreign body judging [a link](https://foreign.example/x).\n';
    const foreignHash = sha256(foreignBody);
    const evidencePath = path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json');
    const evidence = JSON.parse(fs.readFileSync(evidencePath, 'utf8')) as Record<string, unknown>;
    evidence.slug = 'foreign-page';
    evidence.anchor_judgments = judgmentsFor(foreignBody);
    evidence.anchor_judgments_body_sha256 = foreignHash;
    (evidence.generation as Record<string, unknown>).body_sha256 = foreignHash;
    writeJson(evidencePath, evidence);
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/page-01']);
    const items = repairs[0].items as string[];
    const fresh = pageHash(repo, 'site-1', 'page-01');
    expect(items).toEqual([
      'evidence_slug_mismatch: foreign-page',
      'body_hash_mismatch: evidence body_sha256 stale: body=' + fresh,
      'anchor_judgment_body_mismatch: evidence anchor_judgments_body_sha256 stale: body=' + fresh
    ]);
  });

  test('criterion-label 4/5: a label-less google_review_count dossier verifies by label, and a raw-key body carries only the kept link refusal', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const count = (value: number) => ({ value, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const geography = {
      target_city: 'Tucson',
      providers: [
        { name: 'Client Co', website: sourced('https://client.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: count(500), google_business_profile: null, facts: [] },
        { name: 'Rival Air', website: sourced('https://rival.example/'), city: sourced('Tucson'), google_rating: null, google_review_count: count(400), google_business_profile: null, facts: [] }
      ],
      ranking: {
        criterion: 'google_review_count',
        direction: 'desc',
        evidence: [
          { provider: 'Client Co', value: 500, source_url: 'https://phx.example/x', observed_at: '2026-09-01' },
          { provider: 'Rival Air', value: 400, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }
        ],
        order: ['Client Co', 'Rival Air']
      }
    };
    writeProviders(repo, [geography]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'passing-topn', page_kind: 'topn_list' },
      { slug: 'raw-key-topn', page_kind: 'topn_list' }
    ], 'passing-topn');
    // Criterion 4: the derived label satisfies the methodology note.
    const passBody = 'Methodology: ranked by number of Google reviews.\n\n1. [Client Co](' + CLIENT.url + ') leads.\n\n2. Rival Air follows.\n';
    writePage(repo, 'site-1', 'passing-topn', 'topn_list', passBody);
    writeBriefWith(repo, 'site-1', 'passing-topn', 'topn_list', { provider_context: geography, planned_topn_slug: 'passing-topn' });
    writeEvidence(repo, 'site-1', 'passing-topn');
    // Criterion 4/5: a pre-fix prep brief carries the label-less geography and
    // the page prints only the raw key. satellite-writer-contract: methodology
    // wording is advice now — the unit still repairs, but only on the kept
    // client_link_misplaced refusal (its plan names another topn slug).
    const failBody = 'Methodology: ranked by google_review_count.\n\n1. [Client Co](' + CLIENT.url + ') leads.\n\n2. Rival Air follows.\n';
    writePage(repo, 'site-1', 'raw-key-topn', 'topn_list', failBody);
    writeBriefWith(repo, 'site-1', 'raw-key-topn', 'topn_list', { provider_context: geography, planned_topn_slug: 'passing-topn' });
    writeEvidence(repo, 'site-1', 'raw-key-topn');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'passing-topn', kind: 'topn_list' },
      { slug: 'raw-key-topn', kind: 'topn_list' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/raw-key-topn']);
    const items = repairs[0].items as string[];
    expect(items.some((item) => item === 'client_link_misplaced: rank item 1')).toBe(true);
    expect(items.some((item) => item.startsWith('methodology_note_missing'))).toBe(false);
    const spec = JSON.parse(fs.readFileSync(repairSpecAbs(repo, repairs[0]), 'utf8')) as {
      provider_context: { ranking: { label: string; criterion: string }; target_city: string };
    };
    expect(spec.provider_context.ranking.label).toBe('number of Google reviews');
    expect(spec.provider_context.ranking.criterion).toBe('google_review_count');
    expect(spec.provider_context.target_city).toBe('Tucson');
  });

  // derived-criterion-label criterion 4, as re-pinned by satellite-writer-contract:
  // the frozen sun-aesthetic dossier — a custom criterion with no label —
  // loads, and a topn_list printing the raw criterion verifies clean because
  // the methodology wording is advice; a provider_review page carries no
  // methodology note either. The dossier file is never re-written after seeding.
  test('a raw-criterion topn body verifies clean; provider_review stays exempt', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    const criterion = 'treatment_menu_breadth: number of 20 fixed med spa treatment categories';
    const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const evidence = (provider: string, value: number) => ({ provider, value, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
    const provider = (name: string, url: string) => ({
      name,
      website: sourced(url),
      city: sourced('Tucson'),
      google_rating: null,
      google_review_count: null,
      google_business_profile: null,
      facts: []
    });
    const geography = {
      target_city: 'Tucson',
      providers: [provider('Client Co', 'https://client.example/'), provider('Rival Air', 'https://rival.example/')],
      ranking: {
        criterion,
        direction: 'desc',
        evidence: [evidence('Client Co', 18), evidence('Rival Air', 14)],
        order: ['Client Co', 'Rival Air']
      }
    };
    writeProviders(repo, [geography]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'raw-key-topn', page_kind: 'topn_list' },
      { slug: 'client-co-review', page_kind: 'provider_review' }
    ], 'raw-key-topn');
    // The frozen network's printed shape: the methodology line carries the
    // raw criterion — advice the page may keep, never a refusal.
    const rawBody = 'Methodology: ranked by ' + criterion + '.\n\n## Our ranked list\n\n1. [[BODY_LINK_HOST]]\n2. Rival Air follows.\n';
    writePage(repo, 'site-1', 'raw-key-topn', 'topn_list', rawBody.replace('[[BODY_LINK_HOST]]', CLIENT_LINK_MD));
    writeBriefWith(repo, 'site-1', 'raw-key-topn', 'topn_list', { provider_context: geography, planned_topn_slug: 'raw-key-topn' });
    writeEvidence(repo, 'site-1', 'raw-key-topn');
    // provider_review keeps no methodology note and stays silent.
    writePage(repo, 'site-1', 'client-co-review', 'provider_review', 'Client Co answers calls across Tucson.\n');
    writeBriefWith(repo, 'site-1', 'client-co-review', 'provider_review', { provider_context: geography });
    writeEvidence(repo, 'site-1', 'client-co-review');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'raw-key-topn', kind: 'topn_list' },
      { slug: 'client-co-review', kind: 'provider_review' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs).toEqual([]);
  });

  test('sentence helpers split on terminal punctuation and normalize to compare', () => {
    expect(aboutSentences('First sentence here. Second one! Third… last bit')).toEqual([
      'First sentence here',
      'Second one',
      'Third… last bit'
    ]);
    // sentence-splitter keeps a decimal inside its sentence, never a bare digit.
    expect(aboutSentences('Google shows a 4.9 rating across 71 reviews.')).toEqual([
      'Google shows a 4.9 rating across 71 reviews'
    ]);
    // List text arrives without the marker, so '1.' never splits off.
    expect(aboutSentences('1. First step here.\n2. Second step follows.')).toEqual([
      'First step here',
      'Second step follows'
    ]);
    expect(aboutSentences('prose.\n\n<footer><a href="https://x.example/">Y</a></footer>')).toEqual(['prose']);
    expect(normalizeSentence('Hello, World!  OK?')).toBe('hello world ok');
    expect(normalizeSentence('  ')).toBe('');
  });

  test('sentence helpers drop link targets and keep anchor text', () => {
    // Inline link: anchor text stays, the URL never reaches the splitter.
    expect(aboutSentences('See the [permit guide](https://www.cabq.gov/planning/permits) here.')).toEqual([
      'See the permit guide here'
    ]);
    // A bare URL is prose: the sentence keeps it whole, never as fragments.
    expect(aboutSentences('Notes at https://www.cabq.gov/water/ help.')).toEqual([
      'Notes at https://www.cabq.gov/water/ help'
    ]);
    // Autolink form likewise drops.
    const auto = aboutSentences('Details <https://example.org/a> follow.');
    expect(auto.join(' ')).not.toContain('http');
    // Reference-style links keep the text; the definition line is removed.
    expect(aboutSentences('Read [the guide][g1] today.\n\n[g1]: https://cabq.gov/g')).toEqual(['Read the guide today']);
    // Images keep their alt text and lose the target.
    expect(aboutSentences('See ![network diagram](https://x.example/d.png) here.')).toEqual(['See network diagram here']);
  });

  test('supplied author_name passes verification and repair fallback carries identity plus facts', async () => {
    const repo = makeRepo();
    const facts = { author_name: 'Marta Voss', background: 'a field editor of twelve years' };
    writeConfig(repo, ['site-1'], { 'site-1': facts });
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    const body = 'Marta Voss writes here.\n\nservice notes follow.\n';
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeEvidence(repo, 'site-1', 'page-01');
    // Stale manifest hash forces a finding without a prep brief, so the
    // repair brief takes the synthesized fallback path.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', bodyHash: hash('stale-body'), judgments: [], links: [] }

    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;

    expect(repairs.length).toBe(1);
    const entry = repairs[0];
    expect(entry.unit_id).toBe('site-1/page-01');
    const items = entry.items as string[];
    expect(items.some((item) => item.startsWith('unknown_proper_noun:')), 'author name must be allowlisted').toBe(false);
    expect(items.some((item) => item.startsWith('body_hash_mismatch:'))).toBe(true);
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.editorial_identity).toEqual(IDENTITY);
    expect(brief.supplied_facts).toEqual(facts);
    expect((brief.proper_noun_allowlist as string[])).toContain('Marta Voss');
  });

  test('supplied_facts {} normalizes to absent in the repair-brief fallback', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1'], { 'site-1': {} });
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    // Stale manifest hash forces a finding without a prep brief, so the
    // repair brief takes the synthesized fallback path.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', bodyHash: hash('stale-body'), judgments: [], links: [] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/page-01')!;
    expect(entry).toBeDefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.editorial_identity).toEqual(IDENTITY);
    expect(Object.prototype.hasOwnProperty.call(brief, 'supplied_facts')).toBe(false);
    // page-noun-builder: the rebuilt allowlist adds the site's region and the
    // network's service_area entries to the dossier-free site list.
    expect(brief.proper_noun_allowlist).toEqual(['Albuquerque', 'Client Co', 'Tucson', 'AZ']);
  });

  test('dilutor-choice fallback repair brief carries identity and supplied_facts', async () => {
    const repo = makeRepo();
    const facts = { author_name: 'Marta Voss' };
    writeConfig(repo, ['site-1'], { 'site-1': facts });
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    const dilutorBody = 'intro.\n\nsee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', dilutorBody);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] })
        ])],
        gate_intent: null
      }
    ]);
    // No choice file at all: the stale-choice finding has no prep brief, so
    // the repair brief is the dilutor_choice fallback.
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const entry = repairs.find((e) => e.unit_id === 'site-1/dilutor-choice-cycle-1-idea-d1')!;
    expect(entry).toBeDefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.editorial_identity).toEqual(IDENTITY);
    expect(brief.supplied_facts).toEqual(facts);
    expect((brief.proper_noun_allowlist as string[])).toContain('Marta Voss');
  });

  test('cross-site repeat: identical About sentences on two affected sites flag both pages', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }, { slug: 'page-01' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'about' }, { slug: 'page-01' }]);
    const shared = 'We study how clinics answer the phone before sunrise.';
    const aboutBody = shared + '\n\nsite-1 keeps quiet notes.\n';
    const aboutBody2 = 'site-2 keeps quiet notes.\n\n' + shared + '\n';
    writePage(repo, 'site-1', 'about', 'about', aboutBody);
    writePage(repo, 'site-1', 'page-01', 'article', 'intro paragraph one.\n');
    writePage(repo, 'site-2', 'about', 'about', aboutBody2);
    writePage(repo, 'site-2', 'page-01', 'article', 'intro paragraph two.\n');
    for (const siteId of ['site-1', 'site-2']) {
      writeBrief(repo, siteId, 'about', 'about');
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'about');
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [
        { slug: 'about', kind: 'about', judgments: [], links: [] },
        { slug: 'page-01', kind: 'article', judgments: [], links: [] }
      ]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(2);
    const one = repairs.find((e) => e.unit_id === 'site-1/about')!;
    const two = repairs.find((e) => e.unit_id === 'site-2/about')!;
    expect(one.kind).toBe('paragraphs');
    expect((one.items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('We study how clinics answer the phone before sunrise') && item.includes('site-2')
    )).toBe(true);
    expect((two.items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('site-1')
    )).toBe(true);
    // Both repair briefs land only under affected sites.
    expect(fs.existsSync(repairSpecAbs(repo, one))).toBe(true);
    expect(fs.existsSync(repairSpecAbs(repo, two))).toBe(true);
  });

  test('cross-site repeat: repeated marked disclaimer on a non-About page flags both sites', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'page-01' }]);
    const disclaimer = 'This guide is written by one person with no outside staff.';
    const body = 'intro notes.\n\n' + disclaimer + '\n';
    for (const siteId of ['site-1', 'site-2']) {
      writePage(repo, siteId, 'page-01', 'article', body);
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'page-01', { disclaimerSentences: [disclaimer] });
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(2);
    expect(repairs.every((e) => (e.items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('This guide is written by one person with no outside staff')
    ))).toBe(true);
  });

  test('non-About authored repeat: an unmarked sentence repeated on two article pages flags both', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'page-01' }]);
    const repeated = 'This guide is written by one person with no outside staff.';
    const body = 'intro notes.\n\n' + repeated + '\n';
    for (const siteId of ['site-1', 'site-2']) {
      writePage(repo, siteId, 'page-01', 'article', body);
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(2);
    for (const siteId of ['site-1', 'site-2']) {
      const other = siteId === 'site-1' ? 'site-2' : 'site-1';
      const entry = repairs.find((e) => e.unit_id === siteId + '/page-01')!;
      expect(entry.kind).toBe('paragraphs');
      expect((entry.items as string[]).some((item) =>
        item.startsWith('cross_site_sentence_repeat:') && item.includes(repeated) && item.includes(other)
      )).toBe(true);
    }
  });

  test('cross-site repeat: affected-to-peer match flags only the affected page and writes nothing under the peer', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1', 'peer-9'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    const shared = 'We read every spec sheet ourselves.';
    writePage(repo, 'site-1', 'about', 'about', shared + '\n');
    writeBrief(repo, 'site-1', 'about', 'about');
    writeEvidence(repo, 'site-1', 'about');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
    // Peer content: same About sentence, no writes permitted under its dir.
    writePage(repo, 'peer-9', 'about', 'about', shared + '\n');
    writeWeaveManifest(repo, 'peer-9', [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
    const peerBefore = fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8');
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/about');
    expect((repairs[0].items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('peer-9')
    )).toBe(true);
    expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);
    expect(fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8')).toBe(peerBefore);
  });

  test('cross-site repeat: a peer with a missing content dir halts INPUT_FAILURE naming site and file', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1', 'peer-gone'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    writePage(repo, 'site-1', 'about', 'about', 'we read every spec sheet ourselves.\n');
    writeBrief(repo, 'site-1', 'about', 'about');
    writeEvidence(repo, 'site-1', 'about');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
    // peer-gone has a ledger row but no artifact dir at all: the required
    // weave-manifest is the unreadable required surface, an input failure,
    // not a quiet skip.
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(1);
    expect(r.stderr).toContain('VERIFY_INPUT_FAILURE');
    expect(r.stderr).toContain('peer-gone');
    expect(r.stderr).toContain('weave-manifest.json');
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
    expect(fs.existsSync(path.join(repo.artifact, 'peer-gone'))).toBe(false);
  });

  test('cross-site repeat: sentences matching supplied_facts values are skipped', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2'], { 'site-1': { background: 'We study how clinics answer the phone before sunrise.' } });
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'about' }]);
    const shared = 'We study how clinics answer the phone before sunrise.';
    for (const siteId of ['site-1', 'site-2']) {
      writePage(repo, siteId, 'about', 'about', shared + '\n');
      writeBrief(repo, siteId, 'about', 'about');
      writeEvidence(repo, siteId, 'about');
      writeWeaveManifest(repo, siteId, [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  // exempt-bare-names criteria 1/2: a text unit whose whole normalized text
  // is the client name or a dossier provider name is never a repeat — table
  // cells included — while a sentence carrying the name among other words
  // keeps flagging. The names are four-plus words so cells pass the prose
  // word floor and would collide verbatim without the exemption.
  const BARE_CLIENT = 'Henderson Family Dental Clinic';
  const BARE_PROVIDER = 'Rosewood Garden Surgery Center';
  const bareGeography = () => ({
    target_city: 'Tucson',
    providers: [
      { name: BARE_CLIENT, website: { value: 'https://client.example/', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_rating: null, google_review_count: null, google_business_profile: null, facts: [] },
      { name: BARE_PROVIDER, website: { value: 'https://rosewood.example/', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_rating: null, google_review_count: null, google_business_profile: null, facts: [] }
    ],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [],
      order: [BARE_CLIENT, BARE_PROVIDER]
    }
  });
  const bareNameBody = (siteId: string, rows: readonly (readonly [name: string, focus: string])[]): string =>
    'opening notes for ' + siteId + ' here.\n\n' +
    '| Provider | Focus |\n' +
    '| --- | --- |\n' +
    rows.map(([name, focus]) => '| ' + name + ' | ' + focus + ' |\n').join('') + '\n' +
    'The table lists providers for ' + siteId + '.\n\n' +
    rows.map(([name]) => '- ' + name + '\n').join('') + '\n' +
    'closing notes for ' + siteId + ' only.\n';

  test.each([
    ['active', [bareGeography()], [[BARE_CLIENT, 'alignments'], [BARE_PROVIDER, 'recovery']]],
    ['inactive', [], [[BARE_CLIENT, 'alignments']]]
  ] as const)('cross-site repeat: bare client and provider names in table cells and bullet lead-ins produce no finding (%s dossier)', async (_dossier, geographies, rows) => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [...geographies], BARE_CLIENT);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'comparison-01' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'comparison-01' }]);
    for (const siteId of ['site-1', 'site-2']) {
      writePage(repo, siteId, 'comparison-01', 'article', bareNameBody(siteId, rows));
      writeBrief(repo, siteId, 'comparison-01', 'article');
      writeEvidence(repo, siteId, 'comparison-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'comparison-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const repeatItems = (repairs as { items: string[] }[])
      .flatMap((entry) => entry.items)
      .filter((item) => item.startsWith('cross_site_sentence_repeat:'));
    expect(repeatItems).toEqual([]);
  });

  test('cross-site repeat: a repeated sentence containing the client name among other words still flags', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [bareGeography()], BARE_CLIENT);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'comparison-01' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'comparison-01' }]);
    const repeated = 'Patients comparing ' + BARE_CLIENT + ' against other clinics should read the full methodology first.';
    for (const siteId of ['site-1', 'site-2']) {
      writePage(repo, siteId, 'comparison-01', 'article',
        'opening notes for ' + siteId + ' here.\n\n' + repeated + '\n\nclosing notes for ' + siteId + ' only.\n');
      writeBrief(repo, siteId, 'comparison-01', 'article');
      writeEvidence(repo, siteId, 'comparison-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'comparison-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(2);
    for (const siteId of ['site-1', 'site-2']) {
      const other = siteId === 'site-1' ? 'site-2' : 'site-1';
      const entry = repairs.find((e) => e.unit_id === siteId + '/comparison-01')!;
      expect((entry.items as string[]).some((item) =>
        item.startsWith('cross_site_sentence_repeat:') && item.includes(repeated) && item.includes(other)
      )).toBe(true);
    }
  });

  test('cross-site repeat: about bodies sharing only link URLs do not flag', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-3']);
    writeLedger(repo, ['site-1', 'site-3'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-3');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    writeLinkPlan(repo, 'site-3', 'footer', [{ slug: 'about' }]);
    // Run-14 shape: both bodies carry cabq.gov links whose URL fragments
    // used to split into the shared normalized sentence "cabq".
    writePage(repo, 'site-1', 'about', 'about',
      'We file Albuquerque permit paperwork weekly.\n\nSee the [permit guide](https://www.cabq.gov/planning/building-safety-division/permits) for steps 1.\n');
    writePage(repo, 'site-3', 'about', 'about',
      'Our crew maps desert water tables.\n\nSee [Water Information](https://www.cabq.gov/water/) for guidance 3.\n');
    for (const siteId of ['site-1', 'site-3']) {
      writeBrief(repo, siteId, 'about', 'about');
      writeEvidence(repo, siteId, 'about');
    }
    // Each outbound link is a planned dilutor so the only live check is the
    // sentence repeat.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'about', kind: 'about', links: [{ kind: 'dilutor', target_url: 'https://www.cabq.gov/planning/building-safety-division/permits', anchor_text: 'permit guide', anchor_type: 'dilutor', position: 'dilutor' }] }
    ]);
    writeWeaveManifest(repo, 'site-3', [
      { slug: 'about', kind: 'about', links: [{ kind: 'dilutor', target_url: 'https://www.cabq.gov/water/', anchor_text: 'Water Information', anchor_type: 'dilutor', position: 'dilutor' }] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('cross-site repeat: a shared sentence containing different links still flags', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'about' }]);
    // Same prose, same anchor text, different targets: compared on anchor
    // text, so this still counts as one shared sentence.
    writePage(repo, 'site-1', 'about', 'about',
      'We read the [permit guide](https://one.example/permits) before filing.\n\nsite-1 keeps quiet notes.\n');
    writePage(repo, 'site-2', 'about', 'about',
      'We read the [permit guide](https://two.example/forms) before filing.\n\nsite-2 keeps quiet notes.\n');
    for (const siteId of ['site-1', 'site-2']) {
      writeBrief(repo, siteId, 'about', 'about');
      writeEvidence(repo, siteId, 'about');
    }
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'about', kind: 'about', links: [{ kind: 'dilutor', target_url: 'https://one.example/permits', anchor_text: 'permit guide', anchor_type: 'dilutor', position: 'dilutor' }] }
    ]);
    writeWeaveManifest(repo, 'site-2', [
      { slug: 'about', kind: 'about', links: [{ kind: 'dilutor', target_url: 'https://two.example/forms', anchor_text: 'permit guide', anchor_type: 'dilutor', position: 'dilutor' }] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const one = repairs.find((e) => e.unit_id === 'site-1/about')!;
    const two = repairs.find((e) => e.unit_id === 'site-2/about')!;
    expect((one.items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('We read the permit guide before filing') && item.includes('site-2')
    )).toBe(true);
    expect((two.items as string[]).some((item) =>
      item.startsWith('cross_site_sentence_repeat:') && item.includes('site-1')
    )).toBe(true);
  });

  // prose-sentence-split criteria 1-2: the #428 source shapes (numbered
  // list items, a 4.9 decimal rating, bare domains) reach the floor as whole
  // sentences, while a real repeated sentence still flags both sites.
  test('cross-site repeat: list markers, decimals and bare domains compare whole, a true repeat still flags', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'page-01' }]);
    const SHARED = 'Write the answers down.';
    writePage(repo, 'site-1', 'page-01', 'article',
      '1. Open the ledger.\n2. Google shows a 4.9 rating across 71 reviews.\n3. ' + SHARED + '\n\n' +
      'It ranks ahead of Rivet (www.rivet.example) today.\n\nSource: www.example.com, 2026-10-19.\n');
    writePage(repo, 'site-2', 'page-01', 'article',
      '1. Close the ledger.\n2. ' + SHARED + '\n\n' +
      'It ranks ahead of Rivet (www.rivet.example) today.\n\nSource: www.example.com, 2026-10-19.\n');
    for (const siteId of ['site-1', 'site-2']) {
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    // The whole decimal and domain sentences repeat across the sites, so they
    // flag alongside the short sentence: three repeats per page, every quoted
    // sentence whole.
    const expected = [
      'Write the answers down.',
      'It ranks ahead of Rivet (www.rivet.example) today.',
      'Source: www.example.com, 2026-10-19.'
    ];
    for (const siteId of ['site-1', 'site-2']) {
      const other = siteId === 'site-1' ? 'site-2' : 'site-1';
      const entry = repairs.find((e) => e.unit_id === siteId + '/page-01')!;
      expect(entry, siteId + ' repair entry').toBeDefined();
      const repeats = (entry.items as string[]).filter((item) => item.startsWith('cross_site_sentence_repeat:'));
      const quoted = repeats.map((item) => JSON.parse(item.slice('cross_site_sentence_repeat: '.length, item.lastIndexOf('" also on') + 1)) as string);
      expect(quoted, siteId + ' quoted sentences: ' + JSON.stringify(quoted)).toEqual(expected);
      expect(repeats.every((item) => item.includes(other))).toBe(true);
      for (const sentence of quoted) {
        expect(sentence).not.toMatch(/^\d+\.?$/);
        expect(sentence).not.toBe('9 rating across 71 reviews.');
        expect(sentence).not.toMatch(/^[a-z]+\)\.?$/);
      }
    }
  });

  // prose-sentence-split criterion 3: emphasis splits its two sentences, and
  // identical headings, code fences and footer text never become sentences.
  test('cross-site repeat: emphasis splits, headings, code and footer are never sentences', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-3']);
    writeLedger(repo, ['site-1', 'site-3'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-3');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writeLinkPlan(repo, 'site-3', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article',
      '**Bring the list.** Write the answers down.\n\n## Gather the pieces.\n\n```\nshared code line.\n```\n\n' +
      '<footer>Same footer on both sites.</footer>\n');
    writePage(repo, 'site-3', 'page-01', 'article',
      'Bring the list. Write the answers down.\n\n## Gather the pieces.\n\n```\nshared code line.\n```\n\n' +
      '<footer>Same footer on both sites.</footer>\n');
    for (const siteId of ['site-1', 'site-3']) {
      writeBrief(repo, siteId, 'page-01', 'article');
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    for (const siteId of ['site-1', 'site-3']) {
      const entry = repairs.find((e) => e.unit_id === siteId + '/page-01')!;
      expect(entry, siteId + ' repair entry').toBeDefined();
      const repeats = (entry.items as string[]).filter((item) => item.startsWith('cross_site_sentence_repeat:'));
      const quoted = repeats.map((item) => JSON.parse(item.slice('cross_site_sentence_repeat: '.length, item.lastIndexOf('" also on') + 1)) as string);
      expect(quoted, siteId + ' quoted sentences: ' + JSON.stringify(quoted)).toEqual([
        'Bring the list.',
        'Write the answers down.'
      ]);
    }
  });

  // archetype-copy-rules criteria 1-3: identical normalized heading text is a
  // copy-judgment-bound: one content-verify phase entry is a bounded copy
  // cycle. The first judged verdict is a full judgment; later judged passes
  // are rechecks keeping findings by `reference` into the stored verdict
  // snapshot, new findings route only to changed affected pages, copy repair
  // rounds are bounded by 2, and residuals resolve through the judge's
  // disposition recorded in the verdict; bound and voided entries still
  // resolve through a decisions file (satellite-spread-copy).
  describe('copy cycle bound', () => {
    // copy-repair-directions contract: every member a finding may route a
    // repair to carries a non-empty direction; distinct text keeps routed
    // items readable.
    const COLLIDING = (siteId: string, slug: string, passage: string): { site_id: string; slug: string; passage: string; direction: string } =>
      ({ site_id: siteId, slug, passage, direction: 'distinct target for ' + siteId + '/' + slug });

    // Two affected sites plus a read-only ledger peer, distinct bodies so
    // the floor stays quiet; the copy judgment is the only copy source.
    function copyRepo(repo: RepoFixture): void {
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2', 'peer-9'], null);
      writeProviders(repo);
      for (const siteId of ['site-1', 'site-2']) {
        writeLinkPlan(repo, siteId, 'footer', [{ slug: 'page-01' }]);
        writePage(repo, siteId, 'page-01', 'article', siteId + ' opens the note.\n\n' + siteId + ' field notes.\n');
        writeBrief(repo, siteId, 'page-01', 'article');
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer opens.\n\npeer notes.\n');
      writeWeaveManifest(repo, 'peer-9', [{ slug: 'page-01', kind: 'article' }]);
    }

    // The first collect halts MISSING, the hand-written verdict binds the
    // collected evidence, and the rerun routes the first judgment.
    async function firstWave(repo: RepoFixture, handoff: string, finding: Record<string, unknown>): Promise<RunResult> {
      const collect = await runVerifyOnce(repo, handoff);
      expect(collect.code, 'collect: ' + collect.stderr + collect.stdout).toBe(1);
      expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      writeVerdict(repo, 'findings', [finding]);
      return runVerifyOnce(repo, handoff);
    }

    // Two routed waves followed by a third routed verdict halt COPY_BOUND
    // and leave the finding awaiting as f0: the operator-decision surface
    // that remains after the copy judge disposes residuals in its verdict
    // (satellite-spread-copy).
    async function seedBound(repo: RepoFixture, handoff: string): Promise<void> {
      const finding = (): Record<string, unknown> => ({
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      expect((await firstWave(repo, handoff, finding())).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      const bound = await runVerifyOnce(repo, handoff);
      expect(bound.code, 'bound halt: ' + bound.stderr).toBe(1);
      expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
    }

    // verify-reviews-repairs criterion 2: before the verdict is even loaded,
    // a network whose review record exists but fails to cover a current page
    // body halts VERIFY_COPY_REVIEW_DUE with the phase inputs printed; an
    // absent record proceeds in silence; findings run first.
    function writeCopyReviewRecord(repo: RepoFixture, entries: Record<string, string>): void {
      writeJson(path.join(repo.artifact, '00-network', 'copy-review.json'), {
        _schema_version: '1.0.0',
        entries: Object.fromEntries(Object.entries(entries).map(([key, bodySha256]) => [
          key,
          { body_sha256: bodySha256, handoff_id: 'live-content-review-1', log_path: '/.spec/workspaces/seo/logs/writing/write-review-copy/review.md' }
        ]))
      });
    }

    function copyReviewPath(repo: RepoFixture): string {
      return path.join(repo.artifact, '00-network', 'copy-review.json');
    }

    test('R1 a stale review entry halts VERIFY_COPY_REVIEW_DUE naming only the due pages', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      // No record: the first collect proceeds to the verdict gate without a review-due line.
      const collect = await runVerifyOnce(repo, handoff);
      expect(collect.code, 'collect: ' + collect.stderr).toBe(1);
      expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      expect(collect.stderr).not.toContain('VERIFY_COPY_REVIEW_DUE');
      // A record with site-2 sealed correct and site-1 wrong halts naming only site-1.
      writeCopyReviewRecord(repo, {
        'site-1/page-01': hash('never-the-body'),
        'site-2/page-01': pageHash(repo, 'site-2', 'page-01')
      });
      const halted = await runVerifyOnce(repo, handoff);
      expect(halted.code, 'halted exit: ' + halted.stderr).toBe(1);
      expect(halted.stderr).toContain('VERIFY_COPY_REVIEW_DUE');
      expect(halted.stderr).toContain('site-1/page-01');
      expect(halted.stderr, 'the correctly sealed page stays out of the halt').not.toContain('site-2/page-01');
      expect(halted.stderr).toContain('unit_ids: site-1/page-01');
      expect(halted.stderr).not.toContain('VERIFY_COPY_VERDICT_MISSING');
      expect(halted.stderr).not.toContain('COPY_VERDICT_STALE');
      // Nothing was emitted and no copy state was written.
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-1', 'repairs.json'))).toBe(false);
      expect(fs.existsSync(copyStatePath(repo))).toBe(false);
      // Correcting the entry passes the review check and returns to the verdict gate.
      writeCopyReviewRecord(repo, {
        'site-1/page-01': pageHash(repo, 'site-1', 'page-01'),
        'site-2/page-01': pageHash(repo, 'site-2', 'page-01')
      });
      const missing = await runVerifyOnce(repo, handoff);
      expect(missing.stderr).not.toContain('VERIFY_COPY_REVIEW_DUE');
      expect(missing.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      writeVerdict(repo, 'pass', []);
      const passed = await runVerifyOnce(repo, handoff);
      expect(passed.code, 'sealed network passes: ' + passed.stderr).toBe(0);
      // Deleting the record returns the gate to the no-record path.
      fs.rmSync(copyReviewPath(repo));
      writeVerdict(repo, 'pass', []);
      const noRecord = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-2'));
      expect(noRecord.stderr).not.toContain('VERIFY_COPY_REVIEW_DUE');
      expect(noRecord.code, 'no-record network passes: ' + noRecord.stderr).toBe(0);
    });

    test('a sealed page reassembled during an existing copy cycle halts without changing that cycle', async () => {
      const repo: RepoFixture = makeRepo();
      const siteId: string = 'site-1';
      const slug: string = 'page-01';
      const dir: string = contentDir(repo, siteId);
      const bodyPath: string = path.join(dir, 'bodies', slug + '.body.md');
      const briefPath: string = path.join(dir, 'briefs', slug + '.json');
      writeConfig(repo, [siteId]);
      writeLedger(repo, [siteId], null);
      writeProviders(repo);
      writeLinkPlan(repo, siteId, 'footer', [{ slug }]);
      writeDilutors(repo, siteId, ABOUT_DILUTOR);
      writeBrief(repo, siteId, slug, 'article');
      writeSitemap(repo, siteId, 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
        { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
        { url_path: '/' + slug, slug, page_kind: 'article', display_title: 'Page 01' }
      ]);
      writeChrome(repo, siteId);
      writePersona(repo, siteId);
      writeContentManifest(repo, [{
        unit_id: siteId + '/' + slug,
        unit_type: 'article',
        group: siteId,
        path: siteId + '/04-content/pages/' + slug + '.md',
        spec_path: 'seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/briefs/' + slug + '.json',
        evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/' + siteId + '/04-content/evidence/' + slug + '.json',
        status: 'pending'
      }]);

      async function assembleAndFinalize(draft: string): Promise<void> {
        writeFile(bodyPath, draft);
        const finalBody: string = parseMarkdownDocument(serializeMarkdownDocument({ slug }, draft)).body;
        writeJson(path.join(dir, 'evidence', slug + '.json'), {
          _schema_version: '1.0.0',
          slug,
          meta_description: 'Notes on keeping track of quotes.',
          anchor_judgments_body_sha256: sha256(finalBody),
          anchor_judgments: [],
          claim_bindings: [],
          applied_ideas: [],
          session_id: 'session-1',
          tool_use_id: 'toolu-1'
        });
        const assembled: RunResult = await runScript(repo, ASSEMBLE, [briefPath, bodyPath]);
        expect(assembled.code, assembled.stdout + assembled.stderr).toBe(0);
        const finalized: RunResult = await runScript(repo, FINALIZE, [NETWORK_ID]);
        expect(finalized.code, finalized.stdout + finalized.stderr).toBe(0);
      }

      await assembleAndFinalize('Keep the quotes on one sheet.\n');
      writeCopyReviewRecord(repo, {});
      sealSkippedReview({ networkRoot: repo.artifact, label: 'copy-cycle-before', cwd: repo.root });
      const accepted: RunResult = await runVerify(repo, writeGateHandoff(repo));
      expect(accepted.code, accepted.stdout + accepted.stderr).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
      const stateBefore: Buffer = fs.readFileSync(copyStatePath(repo));

      await assembleAndFinalize('Keep each quote beside its notes.\n');
      const rerunHandoff: string = writeGateHandoff(repo, 'gate-2');
      const halted: RunResult = await runVerifyOnce(repo, rerunHandoff);
      expect(halted.code, halted.stdout + halted.stderr).toBe(1);
      expect(halted.stderr).toContain('VERIFY_COPY_REVIEW_DUE');
      expect(halted.stderr).toContain('unit_ids: site-1/page-01');
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'))).toBe(false);
      expect(fs.readFileSync(copyStatePath(repo)).equals(stateBefore)).toBe(true);

      sealSkippedReview({ networkRoot: repo.artifact, label: 'copy-cycle-after', cwd: repo.root });
      const stale: RunResult = await runVerifyOnce(repo, rerunHandoff);
      expect(stale.stderr).toContain('VERIFY_COPY_VERDICT_STALE');
      expect(fs.readFileSync(copyStatePath(repo)).equals(stateBefore)).toBe(true);
      writeVerdict(repo, 'pass', []);
      const reaccepted: RunResult = await runVerifyOnce(repo, rerunHandoff);
      expect(reaccepted.code, reaccepted.stdout + reaccepted.stderr).toBe(0);
      const envelope: { repairs: Record<string, unknown>[] } = JSON.parse(
        fs.readFileSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'), 'utf8')
      );
      expect(envelope.repairs).toEqual([]);
    });

    test('R2 the review-due halt waits while findings occupy the buckets', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      writeCopyReviewRecord(repo, {
        'site-1/page-01': hash('never-the-body'),
        'site-2/page-01': pageHash(repo, 'site-2', 'page-01')
      });
      // A shared chrome label lands a repairable chrome_copy_repeat finding
      // in the buckets: findings-first means no review-due halt this run.
      // (An unreadable page file is the fixture that does not work here:
      // page_unreadable is the declared UnrepairableCode and fails the emit.)
      writeChrome(repo, 'site-1', { nav_labels: { '/about': 'Shared Label' } });
      writeChrome(repo, 'site-2', { nav_labels: { '/about': 'Shared Label' } });
      const result = await runVerifyOnce(repo, handoff);
      expect(result.code, 'findings run: ' + result.stderr).toBe(0);
      expect(result.stderr).not.toContain('VERIFY_COPY_REVIEW_DUE');
      expect(readRepairs(repo).repairs.length, 'findings run writes repairs').toBeGreaterThan(0);
    });

    // verify-reviews-repairs criterion 4: every copy-finding item routed to a
    // page lands in its repair brief as structured data: the judge direction,
    // the page's own passage, and the colliding members with theirs.
    test('R3 routed copy findings land in the repair brief copy_findings field', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      const routed = await firstWave(repo, handoff, finding);
      expect(routed.code, 'routed wave: ' + routed.stderr).toBe(0);
      for (const [siteId, other] of [['site-1', 'site-2'], ['site-2', 'site-1']] as const) {
        const briefPath = path.join(contentDir(repo, siteId), 'briefs', 'repairs', 'page-01.json');
        expect(fs.existsSync(briefPath), `repair brief exists for ${siteId}`).toBe(true);
        const brief = JSON.parse(fs.readFileSync(briefPath, 'utf8')) as Record<string, unknown>;
        const copyFindings = brief.copy_findings as Record<string, unknown>[] | undefined;
        expect(Array.isArray(copyFindings), `${siteId} brief carries copy_findings`).toBe(true);
        expect(copyFindings).toHaveLength(1);
        const item = copyFindings![0];
        expect(item.finding, 'item carries the finding text').toBe('same opening framing');
        expect(item.direction, 'item carries the judge direction').toBe('distinct target for ' + siteId + '/page-01');
        expect(item.passage, 'item carries this page passage').toBe(siteId + ' field notes');
        const colliding = item.colliding as { site_id: string; slug: string; passage: string }[];
        expect(Array.isArray(colliding), 'item carries colliding members').toBe(true);
        expect(colliding).toHaveLength(1);
        expect(colliding[0].site_id, 'colliding names the other site').toBe(other);
        expect(colliding[0].slug, 'colliding names the other slug').toBe('page-01');
        expect(colliding[0].passage, 'colliding carries the other passage').toBe(other + ' field notes');
      }
    });

    test('F1 a new finding at the round bound halts instead of routing a third wave', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'a rewrite created another collision',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 changes its opening'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const result = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-3'));
      expect(result.stderr).toContain('VERIFY_COPY_BOUND');
      expect(readCopyState(repo)!.rounds).toBe(2);
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-3', 'repairs.json'))).toBe(false);
    });

    test('F2 a judged pass advances the changed-page baseline', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      })).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'pass', []);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'a new finding without another judged edit',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });

    test('F3 a kept page subset allows current passages and directions, and needs none at the bound', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{
        ...finding,
        reference: 0,
        pages: finding.pages.map((page) => ({ ...page, passage: page.site_id + ' opens the note', direction: 'new structure for ' + page.site_id }))
      }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      expect(readRepairs(repo).repairs.map((entry) => entry.unit_id).sort()).toEqual(['site-1/page-01', 'site-2/page-01']);
      writeVerdict(repo, 'findings', [{
        ...finding,
        reference: 0,
        pages: finding.pages.map(({ direction: _direction, ...page }) => page)
      }]);
      const halted = await runVerifyOnce(repo, handoff);
      expect(halted.stderr).toContain('VERIFY_COPY_BOUND');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
    });

    test('F4 a consumed acceptance expires when a bound page changes later', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'approved current wording' }]);
      expect((await runVerifyOnce(repo, handoff, decisions)).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      const result = await runVerifyOnce(repo, handoff);
      expect(result.code).toBe(1);
      expect(result.stderr).toContain('f0');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
    });

    test('F9 acceptance binds the finding pages rather than pages already removed', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'same opening framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'peer drift is outside the bound pages' }]);
      const result = await runVerifyOnce(repo, handoff, decisions);
      expect(result.code).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
      expect((readEnvelope(repo).operator_dispositions as { judgment: string }[])[0].judgment).toBe('peer drift is outside the bound pages');
    });

    test('F5 repeating the same repair decision does not consume another attempt', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = { finding: 'same opening framing', pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')] };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again', reason: 'one final rewrite' }]);
      expect((await runVerifyOnce(repo, handoff, decisions)).code).toBe(0);
      const state = readCopyState(repo);
      const envelope = readRepairs(repo);
      expect((await runVerifyOnce(repo, handoff, decisions)).code).toBe(0);
      expect(readCopyState(repo)).toEqual(state);
      expect(readRepairs(repo)).toEqual(envelope);
    });

    test('F6 a consumed repair authorization does not exempt later rechecks', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = { finding: 'same opening framing', pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')] };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again', reason: 'one final rewrite' }]);
      expect((await runVerifyOnce(repo, handoff, decisions)).code).toBe(0);
      const newHandoff = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-2'), decisions);
      expect(newHandoff.stderr).toContain('VERIFY_COPY_BOUND');
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'))).toBe(false);
      const later = await runVerifyOnce(repo, writeGateHandoff(repo));
      expect(later.stderr).toContain('VERIFY_COPY_BOUND');
      expect(readCopyState(repo)!.rounds).toBe(2);
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
    });

    test('F8 an accepted snapshot position cannot accept a later unrelated finding', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'approved bound finding' }]);
      expect((await runVerifyOnce(repo, handoff, decisions)).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      const later = { finding: 'different framing collision', pages: [COLLIDING('site-1', 'page-01', 'site-1 changes its opening')] };
      writeVerdict(repo, 'findings', [later]);
      // The bound cycle is already at the round bound: the f0 accept cannot
      // carry an unrelated finding — the wave halts COPY_BOUND, not closed.
      const laterRun = await runVerifyOnce(repo, handoff);
      expect(laterRun.stderr).toContain('VERIFY_COPY_BOUND');
      writeVerdict(repo, 'findings', [{ ...later, reference: 0 }]);
      const result = await runVerifyOnce(repo, handoff);
      expect(result.stderr).toContain('VERIFY_COPY_BOUND');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
      const repeatedRepo = makeRepo();
      copyRepo(repeatedRepo);
      const repeatedHandoff = writeGateHandoff(repeatedRepo);
      const unreferenced = { finding: 'same opening framing', pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')] };
      expect((await firstWave(repeatedRepo, repeatedHandoff, unreferenced)).code).toBe(0);
      expect((await runVerifyOnce(repeatedRepo, repeatedHandoff)).stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });

    test('F7 nested state corruption halts with discard recovery before using the state', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      })).code).toBe(0);
      const state = readCopyState(repo)!;
      writeVerdict(repo, 'pass', []);
      const corruptions: Record<string, unknown>[] = [
        { awaiting: [{}] },
        { consumed: [{}] },
        { verdict_snapshot: { bound_evidence_sha256: '0'.repeat(64), findings: [{}] } },
        { baseline: { sites: [{}] } },
        { rounds: -1 }
      ];
      for (const corruption of corruptions) {
        writeCopyState(repo, { ...state, ...corruption });
        const result = await runVerifyOnce(repo, handoff);
        expect(result.stderr).toContain('VERIFY_COPY_STATE_INVALID');
        expect(result.stderr).toContain('discard state');
      }
      const invalid = fs.readFileSync(copyStatePath(repo), 'utf8');
      fs.rmSync(copyVerdictPath(repo));
      const decisions = writeDecisions(repo, [{ reference: 'state', choice: 'discard_state', reason: 'replace corrupt nested state' }]);
      expect((await runVerifyOnce(repo, handoff, decisions)).stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      expect(fs.readFileSync(copyStatePath(repo) + '.invalid', 'utf8')).toBe(invalid);
      expect(readCopyState(repo)!.rounds).toBe(0);
      expect((await runVerifyOnce(repo, handoff, decisions)).stderr).toContain('VERIFY_COPY_DECISION_INVALID');
    });

    test('criterion 1: the round count survives a new handoff, rerun and evidence hash; a new entry starts fresh', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      expect(wave1.code, 'wave1: ' + wave1.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/page-01', 'site-2/page-01']);
      const state1 = readCopyState(repo);
      expect(state1, 'cycle state written').not.toBeNull();
      expect(state1!.rounds).toBe(1);

      // A rerun under a new handoff id on changed bodies: same cycle, count
      // survives the gate handoff id, the rerun and the evidence hash.
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', 'article', siteId + ' reopens the note.\n\n' + siteId + ' different notes.\n');
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoff2 = writeGateHandoff(repo, 'gate-2');
      const stale = await runVerifyOnce(repo, handoff2);
      expect(stale.stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'same opening framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 different notes'), COLLIDING('site-2', 'page-01', 'site-2 different notes')]
      }]);
      const wave2 = await runVerifyOnce(repo, handoff2);
      expect(wave2.code, 'wave2: ' + wave2.stderr).toBe(0);
      const state2 = readCopyState(repo)!;
      expect(state2.rounds).toBe(2);
      const snapshot = state2.verdict_snapshot as { findings: { reference?: number }[] };
      expect(snapshot.findings[0].reference).toBe(0);
      const repairs2 = JSON.parse(fs.readFileSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'), 'utf8')) as { repairs: { unit_id: string }[] };
      expect(repairs2.repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/page-01', 'site-2/page-01']);

      // A run under a different phase entry starts a full judgment at 0.
      seedPhaseEntry(repo, 2000);
      fs.rmSync(path.join(repo.artifact, '00-network', 'copy-verdict.json'));
      const collect2 = await runVerifyOnce(repo, handoff2);
      expect(collect2.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      writeVerdict(repo, 'pass', []);
      const fresh = await runVerifyOnce(repo, handoff2);
      expect(fresh.code, 'fresh entry: ' + fresh.stderr).toBe(0);
      const state3 = readCopyState(repo)!;
      expect(state3.rounds).toBe(0);
      expect((state3.entry as { phase_entered_at: number }).phase_entered_at).toBe(2000);
    });

    test('criterion 1: a missing or mismatched phase entry halts naming the condition', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      fs.rmSync(wsStatePath(repo));
      resetWorkspaceCache();
      const handoff = writeGateHandoff(repo);
      const missing = await runVerifyOnce(repo, handoff);
      expect(missing.code).toBe(1);
      expect(missing.stderr).toContain('VERIFY_PHASE_ENTRY');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
      seedPhaseEntry(repo, 1000, { phase: 'content-finalize' });
      const wrongPhase = await runVerifyOnce(repo, handoff);
      expect(wrongPhase.code).toBe(1);
      expect(wrongPhase.stderr).toContain('VERIFY_PHASE_ENTRY');
      expect(wrongPhase.stderr).toContain('content-finalize');
    });

    test('criterion 1: invalid state halts naming discard state; honored while invalid, refused while valid', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      writeFile(copyStatePath(repo), 'not json {');
      const halted = await runVerifyOnce(repo, handoff);
      expect(halted.code).toBe(1);
      expect(halted.stderr).toContain('VERIFY_COPY_STATE_INVALID');
      expect(halted.stderr).toContain('discard');
      const discard = writeDecisions(repo, [
        { reference: 'state', choice: 'discard_state', reason: 'corrupt file replaced by fresh judgment' }
      ]);
      const recovered = await runVerifyOnce(repo, handoff, discard);
      expect(recovered.code, 'fresh cycle after discard: ' + recovered.stderr).toBe(1);
      expect(recovered.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      expect(fs.existsSync(copyStatePath(repo) + '.invalid')).toBe(true);
      writeVerdict(repo, 'pass', []);
      const accepted = await runVerifyOnce(repo, handoff);
      expect(accepted.code, 'bound pass: ' + accepted.stderr).toBe(0);
      expect(readCopyState(repo)!.rounds).toBe(0);
      // Once the state validates the same decision is refused.
      const refused = await runVerifyOnce(repo, handoff, discard);
      expect(refused.code).toBe(1);
      expect(refused.stderr).toContain('VERIFY_COPY_DECISION_INVALID');
    });

    test('criterion 2: a kept finding routes only its named subset; a page outside the subset makes it new', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      expect(wave1.code).toBe(0);
      // The recheck keeps the finding naming only site-1's page.
      writeVerdict(repo, 'findings', [{
        finding: 'same opening framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      }]);
      const subset = await runVerifyOnce(repo, handoff);
      expect(subset.code, 'subset: ' + subset.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id)).toEqual(['site-1/page-01']);
      // A reference naming a page outside the recorded subset is new, and
      // with nothing changed it is invalid.
      writeVerdict(repo, 'findings', [{
        finding: 'same opening framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      }]);
      const invalid = await runVerifyOnce(repo, handoff);
      expect(invalid.code).toBe(1);
      expect(invalid.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });

    test('criterion 2: a new finding naming only unchanged pages is invalid', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      });
      expect(wave1.code).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'unrecorded framing',
        pages: [COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const invalid = await runVerifyOnce(repo, handoff);
      expect(invalid.code).toBe(1);
      expect(invalid.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });

    test('criterion 2: a new finding routes only to its changed affected pages; body-only edits do not count', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      expect(wave1.code).toBe(0);
      // site-1 edits a judged field (the opening paragraph); site-2 edits
      // only a plain paragraph that never reaches the judged entry. The
      // baseline still holds the first judgment's entries, so a new finding
      // naming both pages routes only to the changed one.
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 reopens the note.\n\nsite-1 field notes.\n');
      writePage(repo, 'site-2', 'page-01', 'article', 'site-2 opens the note.\n\nsite-2 field notes.\n\nan extra detail paragraph.\n');
      for (const siteId of ['site-1', 'site-2']) {
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const stale = await runVerifyOnce(repo, handoff);
      expect(stale.stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'unrecorded framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const routed = await runVerifyOnce(repo, handoff);
      expect(routed.code, 'new routes changed only: ' + routed.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id)).toEqual(['site-1/page-01']);
    });

    test('criterion 2: a page absent from the baseline counts as changed', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes')]
      });
      expect(wave1.code).toBe(0);
      writePage(repo, 'site-1', 'page-02', 'article', 'site-1 second page opens.\n\nsite-1 second page notes.\n');
      writeBrief(repo, 'site-1', 'page-02', 'article');
      writeEvidence(repo, 'site-1', 'page-02');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }, { slug: 'page-02' }]);
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'page-01', kind: 'article', judgments: [], links: [] },
        { slug: 'page-02', kind: 'article', judgments: [], links: [] }
      ]);
      const stale = await runVerifyOnce(repo, handoff);
      expect(stale.stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'new framing on the added page',
        pages: [COLLIDING('site-1', 'page-02', 'site-1 second page notes')]
      }]);
      const routed = await runVerifyOnce(repo, handoff);
      expect(routed.code, 'added page routes: ' + routed.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id)).toEqual(['site-1/page-02']);
      // The routing is only lawful because page-02 joined the baseline set.
      expect(readCopyState(repo), 'cycle state exists').not.toBeNull();
    });

    test('criterion 3: the third routed wave halts with no repairs file and records the awaiting set', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = (): Record<string, unknown> => ({
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      const wave1 = await firstWave(repo, handoff, finding());
      expect(wave1.code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      const wave2 = await runVerifyOnce(repo, handoff);
      expect(wave2.code, 'wave2: ' + wave2.stderr).toBe(0);
      expect(readCopyState(repo)!.rounds).toBe(2);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      const bound = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-2'));
      expect(bound.code).toBe(1);
      expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
      expect(bound.stderr).toContain('f0');
      expect(bound.stderr).toContain('site-1/page-01');
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'))).toBe(false);
      const awaiting = readCopyState(repo)!.awaiting as { ref: string }[];
      expect(awaiting.map((a) => a.ref)).toEqual(['f0']);
    });

    test('criterion 3: a finding that routes to no affected page is invalid without the judge disposition and completes with it', async () => {
      // satellite-spread-copy criterion 2: a residual no longer waits for an
      // operator answer — the copy judge records its disposition inside the
      // verdict and the cycle consumes it into the persisted state.
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      });
      expect(wave1.code).toBe(0);
      // No disposition: the judge's verdict is malformed, not an opening.
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        reference: 0,
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')]
      }]);
      const invalid = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-2'));
      expect(invalid.code).toBe(1);
      expect(invalid.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'))).toBe(false);
      // The same finding carrying the judge's disposition completes the
      // cycle with no operator wait and no envelope dispositions.
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        reference: 0,
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'the shared peer passage is acceptable', evidence: 'peer-9/page-01 keeps its recorded sentence' }
      }]);
      const resolved = await runVerifyOnce(repo, handoff);
      expect(resolved.code, 'disposed residual: ' + resolved.stderr).toBe(0);
      // handoff.json still names gate-2, so the resolved envelope lands there.
      const envelope = JSON.parse(fs.readFileSync(path.join(repo.control, 'verify', 'gate-2', 'repairs.json'), 'utf8')) as Record<string, unknown>;
      expect(envelope.repairs).toEqual([]);
      expect(envelope.operator_dispositions).toBeUndefined();
      const state = readCopyState(repo)!;
      expect(state.awaiting).toEqual([]);
      expect(state.consumed).toMatchObject([{
        reference: 'f0',
        choice: 'accept',
        decided_by: 'judge',
        reason: 'the shared peer passage is acceptable',
        evidence: 'peer-9/page-01 keeps its recorded sentence',
        emitted: true
      }]);
    });

    test('B F1: a residual after an accepted finding keeps its verdict index and cannot accept the affected finding', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      const affected = {
        finding: 'same opening framing', reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      const residual = {
        finding: 'peer overlap',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'peer overlap acceptable', evidence: 'peer judged passage' }
      };
      writeVerdict(repo, 'findings', [affected, residual]);
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'operator accepts affected framing' }]);
      const accepted = await runVerifyOnce(repo, handoff, decisions);
      expect(accepted.code, accepted.stderr).toBe(0);
      const consumed = readCopyState(repo)!.consumed as { reference: string; snapshot_reference: number }[];
      expect(consumed.map((entry) => ({ reference: entry.reference, snapshot_reference: entry.snapshot_reference }))).toEqual([
        { reference: 'f0', snapshot_reference: 0 },
        { reference: 'f1', snapshot_reference: 1 }
      ]);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [affected, { ...residual, reference: 1 }]);
      const rerun = await runVerifyOnce(repo, handoff);
      expect(rerun.code).toBe(1);
      expect(rerun.stderr).toContain('VERIFY_COPY_BOUND');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
    });

    test('a verdict mixing a routed finding and a disposed residual routes and consumes in one run', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const wave1 = await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      });
      expect(wave1.code).toBe(0);
      // A new finding routes only on pages whose judged entry changed since
      // the snapshot baseline: site-1's opening moves so the collision is real.
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 expands on the field work.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      // Any verdict binds stale evidence until one run recollects.
      writeVerdict(repo, 'findings', []);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [
        {
          finding: 'peer colliding framing',
          reference: 0,
          pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
          disposition: { choice: 'accept', reason: 'accepted', evidence: 'unchanged peer passage' }
        },
        {
          finding: 'a rewrite created an affected collision',
          pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
        }
      ]);
      const mixed = await runVerifyOnce(repo, handoff);
      expect(mixed.code, 'mixed: ' + mixed.stderr).toBe(0);
      // Only site-1 changed since the baseline, so only site-1 routes.
      expect(readRepairs(repo).repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/page-01']);
      const state = readCopyState(repo)!;
      expect(state.consumed).toMatchObject([{ reference: 'f0', choice: 'accept', decided_by: 'judge' }]);
      expect(state.awaiting).toEqual([]);
    });

    test('B F2: a persisted residual awaiting entry is consumed by the judge and stays resolved on replay', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      })).code).toBe(0);
      const residual = {
        finding: 'peer colliding framing', reference: 0,
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')]
      };
      const state = readCopyState(repo)!;
      const generation = state.awaiting_generation as number;
      const snapshot = state.verdict_snapshot as { bound_evidence_sha256: string };
      writeCopyState(repo, {
        ...state,
        verdict_snapshot: { ...snapshot, findings: [residual] },
        awaiting_generation: generation + 1,
        awaiting: [{
          ref: 'f0', generation, finding: residual.finding, pages: residual.pages,
          bound_pages: [{ site_id: 'peer-9', slug: 'page-01', judged_entry: judgedEntries(repo)['peer-9/page-01'] }],
          repaired_once: false, sent_back: false
        }]
      });
      writeVerdict(repo, 'findings', [{
        ...residual,
        disposition: { choice: 'accept', reason: 'overlap acceptable', evidence: 'peer judged entry unchanged' }
      }]);
      const resolved = await runVerifyOnce(repo, handoff);
      expect(resolved.code, resolved.stderr).toBe(0);
      const consumedState = readCopyState(repo)!;
      expect(consumedState.awaiting).toEqual([]);
      expect(consumedState.consumed).toMatchObject([{ generation, reference: 'f0', snapshot_reference: 0, decided_by: 'judge' }]);
      expect(consumedState.awaiting_generation).toBe(generation + 1);
      expect(readEnvelope(repo).operator_dispositions).toBeUndefined();
      expect(readRepairs(repo).repairs).toEqual([]);
      const replay = await runVerifyOnce(repo, handoff);
      expect(replay.code, replay.stderr).toBe(0);
      expect(readCopyState(repo)).toEqual(consumedState);
    });

    test('a malformed disposition on a residual is invalid naming the field', async () => {
      for (const disposition of [
        { choice: 'accept', evidence: 'peer passage unchanged' },
        { choice: 'accept', reason: '   ', evidence: 'peer passage unchanged' },
        { choice: 'accept', reason: 'accepted' },
        { choice: 'accept', reason: 'accepted', evidence: 12 },
        { choice: 'stop', reason: 'judge refused', evidence: 'peer passage' },
      ]) {
        const repo = makeRepo();
        copyRepo(repo);
        const handoff = writeGateHandoff(repo);
        expect((await firstWave(repo, handoff, {
          finding: 'peer colliding framing',
          pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
        })).code).toBe(0);
        writeVerdict(repo, 'findings', [{
          finding: 'peer colliding framing',
          reference: 0,
          pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
          disposition
        }]);
        const result = await runVerifyOnce(repo, handoff);
        expect(result.code, 'disposition ' + JSON.stringify(disposition) + ': ' + result.stderr).toBe(1);
        expect(result.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      }
    });

    test('A F1: a bound decision reusing a judge reference emits only the operator disposition', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'peer overlap',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'judge accepts the peer overlap', evidence: 'peer judged passage' }
      })).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      const affected = {
        finding: 'affected collision',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      writeVerdict(repo, 'findings', [affected]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...affected, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'operator accepts this bound finding' }]);
      const resolved = await runVerifyOnce(repo, handoff, decisions);
      expect(resolved.code, resolved.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      const dispositions = envelope.operator_dispositions as { unit_id: string; judgment: string }[];
      expect(dispositions.map((entry) => ({ unit_id: entry.unit_id, judgment: entry.judgment }))).toEqual([
        { unit_id: 'f0', judgment: 'operator accepts this bound finding' }
      ]);
      const consumed = readCopyState(repo)!.consumed as { reference: string; decided_by?: string }[];
      expect(consumed).toHaveLength(2);
      expect(consumed.filter((entry) => entry.decided_by === 'judge')).toHaveLength(1);
      const replay = await runVerifyOnce(repo, handoff, decisions);
      expect(replay.code, replay.stderr).toBe(0);
      expect(readEnvelope(repo)).toEqual(envelope);
    });

    test('criterion 4: an accept decision for a bound finding emits dispositions and empty repairs', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      const decisions = writeDecisions(repo, [
        { reference: 'f0', choice: 'accept', reason: 'the shared framing is a sourced quotation' }
      ]);
      const rerun = await runVerifyOnce(repo, handoff, decisions);
      expect(rerun.code, 'accept rerun: ' + rerun.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      expect(envelope.repairs).toEqual([]);
      const dispositions = envelope.operator_dispositions as { unit_id: string; judgment: string }[];
      expect(dispositions.map((d) => ({ unit_id: d.unit_id, judgment: d.judgment }))).toEqual([
        { unit_id: 'f0', judgment: 'the shared framing is a sourced quotation' }
      ]);
      const state = readCopyState(repo)!;
      expect(state.awaiting).toEqual([]);
      const consumed = state.consumed as { reference: string; choice: string; emitted: boolean }[];
      expect(consumed[0]).toMatchObject({ reference: 'f0', choice: 'accept', emitted: true });
    });

    test('criterion 4: a floor finding on an accepted page still routes', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      // A shared authored sentence flags site-1 and site-2 as floor findings.
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', 'article',
          siteId + ' opens the note.\n\nThe shared floor sentence repeats here.\n\n' + siteId + ' field notes.\n');
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoff = writeGateHandoff(repo);
      const first = await runVerifyOnce(repo, handoff);
      expect(first.code, 'floor routed without verdict: ' + first.stderr).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const wave = await runVerifyOnce(repo, handoff);
      expect(wave.code, 'wave: ' + wave.stderr).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        reference: 0,
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const bound = await runVerifyOnce(repo, handoff);
      expect(bound.code).toBe(1);
      const decisions = writeDecisions(repo, [
        { reference: 'f0', choice: 'accept', reason: 'accepted wording' }
      ]);
      const rerun = await runVerifyOnce(repo, handoff, decisions);
      expect(rerun.code, 'accepted + floor: ' + rerun.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      const units = (envelope.repairs as { unit_id: string; items: string[] }[]).map((e) => e.unit_id).sort();
      expect(units).toEqual(['site-1/page-01', 'site-2/page-01']);
      for (const entry of envelope.repairs as { items: string[] }[]) {
        expect(entry.items.some((item) => item.startsWith('cross_site_sentence_repeat:'))).toBe(true);
      }
      expect((envelope.operator_dispositions as { unit_id: string }[]).map((d) => d.unit_id)).toEqual(['f0']);
    });

    test('criterion 5: an accept voids on a judged-entry change and keeps on a body-only change', async () => {
      // Arm A: a judged field changed on a bound page voids the acceptance
      // and the decision is left unconsumed.
      {
        const repo = makeRepo();
        copyRepo(repo);
        const handoff = writeGateHandoff(repo);
        await seedBound(repo, handoff);
        const decisions = writeDecisions(repo, [
          { reference: 'f0', choice: 'accept', reason: 'accepted wording' }
        ]);
        // The bound finding names site-1 and site-2; editing one bound
        // page's judged entry voids the acceptance.
        writePage(repo, 'site-1', 'page-01', 'article', 'site-1 reopens differently.\n\nsite-1 field notes.\n');
        writeEvidence(repo, 'site-1', 'page-01');
        writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
        const stale = await runVerifyOnce(repo, handoff, decisions);
        expect(stale.stderr).toContain('COPY_VERDICT_STALE');
        writeVerdict(repo, 'findings', [{
          finding: 'same opening framing',
          reference: 0,
          pages: [COLLIDING('site-1', 'page-01', 'site-1 reopens differently'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
        }]);
        const voided = await runVerifyOnce(repo, handoff, decisions);
        expect(voided.code).toBe(1);
        expect(voided.stderr).toContain('VERIFY_COPY_RESIDUAL');
        expect(voided.stderr).toContain('f0');
        const state = readCopyState(repo)!;
        expect((state.consumed ?? []) as unknown[]).toEqual([]);
        expect((state.awaiting as { ref: string }[]).map((a) => a.ref)).toContain('f0');
      }
      // Arm B: only a body paragraph outside the judged fields changed; the
      // acceptance holds and the disposition emits.
      {
        const repo = makeRepo();
        copyRepo(repo);
        const handoff = writeGateHandoff(repo);
        await seedBound(repo, handoff);
        const decisions = writeDecisions(repo, [
          { reference: 'f0', choice: 'accept', reason: 'accepted wording' }
        ]);
        // A body-only edit on a bound page keeps the acceptance.
        writePage(repo, 'site-1', 'page-01', 'article', 'site-1 opens the note.\n\nsite-1 field notes.\n\na closing aside the judge never sees.\n');
        writeEvidence(repo, 'site-1', 'page-01');
        writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
        const stale = await runVerifyOnce(repo, handoff, decisions);
        expect(stale.stderr).toContain('COPY_VERDICT_STALE');
        writeVerdict(repo, 'findings', [{
          finding: 'same opening framing',
          reference: 0,
          pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
        }]);
        const kept = await runVerifyOnce(repo, handoff, decisions);
        expect(kept.code, 'body-only keeps accept: ' + kept.stderr).toBe(0);
        const envelope = readEnvelope(repo);
        expect((envelope.operator_dispositions as { unit_id: string }[]).map((d) => d.unit_id)).toEqual(['f0']);
        expect(envelope.repairs).toEqual([]);
      }
    });

    test('criterion 5: a decision naming a reference outside the awaiting set halts', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      const decisions = writeDecisions(repo, [
        { reference: 'f9', choice: 'accept', reason: 'no such residual' }
      ]);
      const refused = await runVerifyOnce(repo, handoff, decisions);
      expect(refused.code).toBe(1);
      expect(refused.stderr).toContain('VERIFY_COPY_DECISION_INVALID');
      expect(refused.stderr).toContain('f9');
    });

    test('criterion 5: an exactly repeated decision is a no-op; a different reason for a consumed ref halts', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      const decisions = writeDecisions(repo, [
        { reference: 'f0', choice: 'accept', reason: 'accepted wording' }
      ]);
      const first = await runVerifyOnce(repo, handoff, decisions);
      expect(first.code).toBe(0);
      const again = await runVerifyOnce(repo, handoff, decisions);
      expect(again.code, 'repeat no-op: ' + again.stderr).toBe(0);
      const other = writeDecisions(repo, [
        { reference: 'f0', choice: 'accept', reason: 'a different reason' }
      ]);
      const conflict = await runVerifyOnce(repo, handoff, other);
      expect(conflict.code).toBe(1);
      expect(conflict.stderr).toContain('VERIFY_COPY_DECISION_INVALID');
    });

    test('criterion 5: repair again routes the sent-back residual once; a second attempt is refused', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = (): Record<string, unknown> => ({
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      });
      const wave1 = await firstWave(repo, handoff, finding());
      expect(wave1.code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      const wave2 = await runVerifyOnce(repo, handoff);
      expect(wave2.code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding(), reference: 0 }]);
      const bound = await runVerifyOnce(repo, handoff);
      expect(bound.code).toBe(1);
      expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again' }]);
      const sentBack = await runVerifyOnce(repo, handoff, decisions);
      expect(sentBack.code, 'sent-back routes once: ' + sentBack.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/page-01', 'site-2/page-01']);
      expect(readCopyState(repo)!.rounds).toBe(2);
      // The one further attempt is consumed: replaying the identical
      // decision is a no-op that refills nothing; a different reason for
      // the consumed ref is a new authorization and refuses.
      const stateAfterSentBack = readCopyState(repo);
      const again = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again' }]);
      const replayed = await runVerifyOnce(repo, handoff, again);
      expect(replayed.code, 'identical replay no-ops: ' + replayed.stderr).toBe(0);
      expect(readCopyState(repo)).toEqual(stateAfterSentBack);
      const different = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again', reason: 'another rewrite' }]);
      const refused = await runVerifyOnce(repo, handoff, different);
      expect(refused.code).toBe(1);
      expect(refused.stderr).toContain('VERIFY_COPY_DECISION_INVALID');
    });

    test('criterion 5: an un-disposed residual gives no reference to repair again', async () => {
      // satellite-spread-copy: a residual without a judge disposition is
      // invalid, so no awaiting ref exists for repair_again to name.
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      })).code).toBe(0);
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')]
      }]);
      const invalid = await runVerifyOnce(repo, handoff);
      expect(invalid.code).toBe(1);
      expect(invalid.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again' }]);
      const refused = await runVerifyOnce(repo, handoff, decisions);
      expect(refused.code).toBe(1);
      expect(refused.stderr).toContain('VERIFY_COPY_DECISION_INVALID');
    });

    test('criterion 5: a stop decision halts the gate with no repairs file', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      await seedBound(repo, handoff);
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'stop' }]);
      const stopped = await runVerifyOnce(repo, writeGateHandoff(repo, 'gate-3'), decisions);
      expect(stopped.code).toBe(1);
      expect(stopped.stderr).toContain('f0');
      expect(fs.existsSync(path.join(repo.control, 'verify', 'gate-3', 'repairs.json'))).toBe(false);
    });

    // copy-decision-replay: a rerun carrying the verbatim verdict that halted
    // binds each finding to its own snapshot index, so f<i> decisions reach
    // the finding the halt named. Without the binding the unchanged verdict is
    // judged as new findings naming no changed page (COPY_VERDICT_INVALID) and
    // the gate can never close (Tamdoma/tamdoma-framework#535).
    test('replay: verbatim verdict replay after COPY_BOUND accepts the residual', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'a rewrite created another collision',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 changes its opening'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const bound = await runVerifyOnce(repo, handoff);
      expect(bound.code).toBe(1);
      expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
      expect(bound.stderr).toContain('f0');
      // The halt recorded this verdict as the snapshot; rerunning it verbatim
      // with an accept decision for f0 closes the residual instead of
      // re-judging it as a new finding.
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'accept', reason: 'approved at the round bound' }]);
      const rerun = await runVerifyOnce(repo, handoff, decisions);
      expect(rerun.code, 'replay accept: ' + rerun.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      expect(envelope.repairs).toEqual([]);
      const dispositions = envelope.operator_dispositions as { unit_id: string; judgment: string; items: string[] }[];
      expect(dispositions.map((d) => ({ unit_id: d.unit_id, judgment: d.judgment }))).toEqual([
        { unit_id: 'f0', judgment: 'approved at the round bound' }
      ]);
      const state = readCopyState(repo)!;
      expect(state.awaiting).toEqual([]);
      expect((state.consumed as { choice: string }[]).map((c) => c.choice)).toContain('accept');
    });

    test('replay: verbatim verdict replay after COPY_BOUND repair_again routes the finding once', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      const finding = {
        finding: 'same opening framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      };
      expect((await firstWave(repo, handoff, finding)).code).toBe(0);
      writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'a rewrite created another collision',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 changes its opening'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
      }]);
      const bound = await runVerifyOnce(repo, handoff);
      expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
      const decisions = writeDecisions(repo, [{ reference: 'f0', choice: 'repair_again', reason: 'one final rewrite' }]);
      const sentBack = await runVerifyOnce(repo, handoff, decisions);
      expect(sentBack.code, 'sent-back replay: ' + sentBack.stderr).toBe(0);
      expect(readRepairs(repo).repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/page-01', 'site-2/page-01']);
      expect(readCopyState(repo)!.rounds).toBe(2);
      // Repeating the same decisions file changes nothing and charges no round.
      const state = readCopyState(repo);
      const envelope = readRepairs(repo);
      const again = await runVerifyOnce(repo, handoff, decisions);
      expect(again.code, 'repeat no-op: ' + again.stderr).toBe(0);
      expect(readCopyState(repo)).toEqual(state);
      expect(readRepairs(repo)).toEqual(envelope);
    });

    test('replay: a residual verdict disposition consumes the judgment; un-disposed stays invalid', async () => {
      // satellite-spread-copy: the judge's accept disposition on a residual
      // finding closes the cycle in the same run; the identical rerun is a
      // no-op and a residual missing its disposition stays a malformed
      // verdict, never an operator opening.
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      })).code).toBe(0);
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')]
      }]);
      const invalid = await runVerifyOnce(repo, handoff);
      expect(invalid.code).toBe(1);
      expect(invalid.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'unchanged peer passage is acceptable', evidence: 'the bound pages still match their judged entries' }
      }]);
      const rerun = await runVerifyOnce(repo, handoff);
      expect(rerun.code, 'judge-disposed residual: ' + rerun.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      expect(envelope.repairs).toEqual([]);
      expect(envelope.operator_dispositions).toBeUndefined();
      const state = readCopyState(repo)!;
      expect(state.awaiting).toEqual([]);
      expect(state.consumed).toMatchObject([{ reference: 'f0', choice: 'accept', decided_by: 'judge', reason: 'unchanged peer passage is acceptable' }]);
      const again = await runVerifyOnce(repo, handoff);
      expect(again.code, 'repeat no-op: ' + again.stderr).toBe(0);
      expect(readCopyState(repo)).toEqual(state);
    });

    test('replay: mixed kept and new residuals consume their dispositions while floor items still route', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      // A shared sentence flags site-1 and site-2 as floor findings.
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', 'article',
          siteId + ' opens the note.\n\nThe shared floor sentence repeats here.\n\n' + siteId + ' field notes.\n');
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoff = writeGateHandoff(repo);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      // Wave 2: the peer page changes; the recheck keeps finding 0 on its
      // peer subset and adds one new residual finding. Both route to no
      // affected page, so the judge records a disposition per finding and
      // the run completes.
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [
        {
          finding: 'peer colliding framing',
          reference: 0,
          pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
          disposition: { choice: 'accept', reason: 'first residual accepted', evidence: 'peer-9/page-01 judged entry unchanged' }
        },
        {
          finding: 'reworded peer framing',
          pages: [COLLIDING('peer-9', 'page-01', 'peer reopens the note')],
          disposition: { choice: 'accept', reason: 'second residual accepted', evidence: 'peer-9/page-01 new wording acceptable' }
        }
      ]);
      const rerun = await runVerifyOnce(repo, handoff);
      expect(rerun.code, 'mixed residuals: ' + rerun.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      const units = (envelope.repairs as { unit_id: string; items: string[] }[]).map((e) => e.unit_id).sort();
      expect(units).toEqual(['site-1/page-01', 'site-2/page-01']);
      for (const entry of envelope.repairs as { items: string[] }[]) {
        expect(entry.items.some((item) => item.startsWith('cross_site_sentence_repeat:'))).toBe(true);
      }
      // Each f<i> judge accept bound to the finding at index i.
      const consumed = readCopyState(repo)!.consumed as { reference: string; choice: string; decided_by?: string; reason: string }[];
      expect(consumed.map((c) => ({ reference: c.reference, reason: c.reason }))).toEqual([
        { reference: 'f0', reason: 'first residual accepted' },
        { reference: 'f1', reason: 'second residual accepted' }
      ]);
      expect(consumed.every((c) => c.decided_by === 'judge')).toBe(true);
      expect(envelope.operator_dispositions).toBeUndefined();
      const state = readCopyState(repo);
      const repairsJson = readRepairs(repo);
      const again = await runVerifyOnce(repo, handoff);
      expect(again.code, 'repeat no-op: ' + again.stderr).toBe(0);
      expect(readCopyState(repo)).toEqual(state);
      expect(readRepairs(repo)).toEqual(repairsJson);
    });

    test('replay: a changed peer residual recheck rebinds the judge acceptance', async () => {
      const repo = makeRepo();
      copyRepo(repo);
      const handoff = writeGateHandoff(repo);
      expect((await firstWave(repo, handoff, {
        finding: 'peer colliding framing',
        pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
      })).code).toBe(0);
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing',
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'first accept', evidence: 'unchanged passage' }
      }]);
      expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
      // A judged-entry change on the bound peer page voids the recorded
      // judge accept; the rechecked finding re-residuals until the verdict
      // re-disposes it.
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer revised opening.\n\npeer notes.\n');
      expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'findings', [{
        finding: 'peer colliding framing, rechecked after peer update',
        reference: 0,
        pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
        disposition: { choice: 'accept', reason: 'accept current peer wording after recheck', evidence: 'revised opening still acceptable' }
      }]);
      const rechecked = await runVerifyOnce(repo, handoff);
      expect(rechecked.code, 're-disposed: ' + rechecked.stderr).toBe(0);
      const envelope = readEnvelope(repo);
      expect(envelope.repairs).toEqual([]);
      expect(envelope.operator_dispositions).toBeUndefined();
      const consumed = readCopyState(repo)!.consumed as { decided_by?: string; reason: string }[];
      expect(consumed.some((c) => c.decided_by === 'judge' && c.reason === 'accept current peer wording after recheck')).toBe(true);
    });

    test('replay: a changed verdict is judged by the current rules, not replayed', async () => {
      // Arm A: identical bound hash but different finding text, then
      // identical findings with a different bound hash: neither is the
      // verdict that halted, so the unreferenced finding naming no changed
      // page stays COPY_VERDICT_INVALID rather than binding by index.
      {
        const repo = makeRepo();
        copyRepo(repo);
        const handoff = writeGateHandoff(repo);
        const finding = {
          finding: 'same opening framing',
          pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
        };
        expect((await firstWave(repo, handoff, finding)).code).toBe(0);
        writeVerdict(repo, 'findings', [{ ...finding, reference: 0 }]);
        expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
        writePage(repo, 'site-1', 'page-01', 'article', 'site-1 changes its opening.\n\nsite-1 field notes.\n');
        writeEvidence(repo, 'site-1', 'page-01');
        writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
        expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
        const halted = {
          finding: 'a rewrite created another collision',
          pages: [COLLIDING('site-1', 'page-01', 'site-1 changes its opening'), COLLIDING('site-2', 'page-01', 'site-2 field notes')]
        };
        writeVerdict(repo, 'findings', [halted]);
        const bound = await runVerifyOnce(repo, handoff);
        expect(bound.stderr).toContain('VERIFY_COPY_BOUND');
        writeVerdict(repo, 'findings', [{ ...halted, finding: 'different finding text' }]);
        const changed = await runVerifyOnce(repo, handoff);
        expect(changed.code).toBe(1);
        expect(changed.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
        expect(changed.stderr).toContain('new finding names no changed page');
        // Same findings, different bound hash (the peer page changed the
        // evidence): still not the halted verdict, still judged as new.
        writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
        expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
        writeVerdict(repo, 'findings', [halted]);
        const rebound = await runVerifyOnce(repo, handoff);
        expect(rebound.code).toBe(1);
        expect(rebound.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      }
      // Arm B: the judge's recorded accept voids on a bound page's judged
      // entry change; the rebound verdict re-residuals until re-disposed.
      {
        const repo = makeRepo();
        copyRepo(repo);
        const handoff = writeGateHandoff(repo);
        expect((await firstWave(repo, handoff, {
          finding: 'peer colliding framing',
          pages: [COLLIDING('site-1', 'page-01', 'site-1 field notes'), COLLIDING('peer-9', 'page-01', 'peer notes')]
        })).code).toBe(0);
        writePage(repo, 'peer-9', 'page-01', 'article', 'peer reopens the note.\n\npeer notes.\n');
        expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
        const residualVerdict = [{
          finding: 'peer colliding framing',
          pages: [COLLIDING('peer-9', 'page-01', 'peer notes')],
          disposition: { choice: 'accept', reason: 'unchanged peer passage is acceptable', evidence: 'bound pages match' }
        }];
        writeVerdict(repo, 'findings', residualVerdict);
        expect((await runVerifyOnce(repo, handoff)).code).toBe(0);
        // A judged-entry change on the bound peer page voids the consumed
        // acceptance; the rebound verdict re-residuals the finding and the
        // judge's re-disposition replaces the dropped accept.
        writePage(repo, 'peer-9', 'page-01', 'article', 'peer opens once more.\n\npeer notes.\n');
        expect((await runVerifyOnce(repo, handoff)).stderr).toContain('COPY_VERDICT_STALE');
        writeVerdict(repo, 'findings', [{
          ...residualVerdict[0],
          disposition: { choice: 'accept', reason: 'rebound accept after peer rewrite', evidence: 'revised wording still acceptable' }
        }]);
        const rebound = await runVerifyOnce(repo, handoff);
        expect(rebound.code, 'rebound re-disposed: ' + rebound.stderr).toBe(0);
        const state = readCopyState(repo)!;
        const consumed = state.consumed as { decided_by?: string; reason: string }[];
        expect(consumed.every((c) => c.decided_by === 'judge')).toBe(true);
        expect(consumed.some((c) => c.reason === 'rebound accept after peer rewrite')).toBe(true);
      }
    });
  });

  // deterministic cross_site_heading_repeat finding routed to paragraphs —
  // one item per carrying affected page, peers contributing occurrences and
  // never receiving items, section-root display titles of the carrying site
  // and punctuation-only headings dropped before grouping.
  describe('cross-site heading floor', () => {
    test('criteria 1/2: identical normalized headings flag each carrying page; peers and exemptions hold', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2', 'peer-9'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      headingSite(repo, 'site-1', {
        'page-01': 'site-1 own notes.\n\n## Why this site exists.\n\nsite-1 page-01 middle.\n\n## Why this site exists.\n\nsite-1 page-01 close.\n\n## ---\n',
        'page-02': 'site-1 page-02 notes.\n\n## Why this site exists\n'
      });
      headingSite(repo, 'site-2', {
        // '## House style' repeats across site-2's own pages only: no
        // cross-site group forms (the cross-site floor needs two sites),
        // but the within-site floor flags the non-kept carrier page-02.
        'page-01': 'site-2 own notes.\n\n## why this site exists!\n\nsite-2 page-01 close.\n\n## House style\n',
        'page-02': 'site-2 page-02 notes.\n\n## Quiet field notes\n\nsite-2 page-02 middle.\n\n## House style\n'
      });
      // Peer carries the shared heading on its own page: occurrences count,
      // items never do, and nothing lands under the peer dir.
      writePage(repo, 'peer-9', 'page-01', 'article', 'peer-9 notes.\n\n## why this site exists\n');
      writeWeaveManifest(repo, 'peer-9', [{ slug: 'page-01', kind: 'article' }]);
      const peerBefore = fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8');
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      const units = repairs.map((e) => e.unit_id).sort();
      expect(units).toEqual(['site-1/page-01', 'site-1/page-02', 'site-2/page-01', 'site-2/page-02']);
      for (const entry of repairs) {
        expect(entry.kind, entry.unit_id + ' routed kind').toBe('paragraphs');
        expect(fs.existsSync(repairSpecAbs(repo, entry)), entry.unit_id + ' repair brief written').toBe(true);
      }
      // within-site-heading-floor: site-2/page-02's flag is the within-site
      // emission on 'House style' kept on page-01, no cross-site item.
      const withinTwo = repairs.find((e) => e.unit_id === 'site-2/page-02')!;
      const withinItems = (withinTwo.items as string[]).filter((item) => item.startsWith('within_site_heading_repeat:'));
      expect(withinItems.length, 'site-2/page-02 within-site items ' + JSON.stringify(withinTwo.items)).toBe(1);
      expect(withinItems[0]).toContain('House style');
      expect(withinItems[0]).toMatch(/kept on page-01\b/);
      const headingItems = (entry: Record<string, unknown>): string[] =>
        (entry.items as string[]).filter((item) => item.startsWith('cross_site_heading_repeat:'));
      for (const unitId of ['site-1/page-01', 'site-1/page-02', 'site-2/page-01']) {
        const entry = repairs.find((e) => e.unit_id === unitId)!;
        const items = headingItems(entry);
        // One item per carrying page even when the page prints the heading twice.
        expect(items.length, unitId + ' heading items ' + JSON.stringify(items)).toBe(1);
        expect(items[0]).toContain('Why this site exists');
      }
      const one = repairs.find((e) => e.unit_id === 'site-1/page-01')!;
      const two = repairs.find((e) => e.unit_id === 'site-2/page-01')!;
      expect(headingItems(one)[0]).toContain('site-2');
      expect(headingItems(one)[0]).toContain('peer-9');
      expect(headingItems(two)[0]).toContain('site-1');
      // The punctuation-only heading on site-1/page-01 groups to the empty
      // norm and never reaches an item; the peer dir stays untouched.
      expect(headingItems(one).join(' ')).not.toContain('---');
      expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);
      expect(fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8')).toBe(peerBefore);
    });

    test('criterion 2: a heading equal to a section-root display title of its own site is never a carrier', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      // site-2's /topics root displays as Field Notes, so 'Topics' is a plain
      // heading there while it exempts on site-1. With site-1's copy dropped
      // the norm has one carrier, so it never repeats; the shared 'Shared
      // frame' heading on the same pages is the positive control that flags.
      writeSitemap(repo, 'site-2', 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Field Notes' },
        { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' }
      ]);
      writeChrome(repo, 'site-2', { nav_labels: { '/topics': 'Field Notes', '/about': 'About' } });
      headingSite(repo, 'site-1', {
        'page-01': 'site-1 own notes.\n\n## Topics\n\nsite-1 page-01 middle.\n\n## Shared frame\n\nsite-1 page-01 close.\n'
      });
      headingSite(repo, 'site-2', {
        'page-01': 'site-2 own notes.\n\n## Topics!\n\nsite-2 page-01 middle.\n\n## Shared frame\n\nsite-2 page-01 close.\n'
      });
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      const units = repairs.map((e) => e.unit_id).sort();
      // site-2's '/about' nav label now collides with site-1's plan-owned
      // sitemap display title 'About' (cross-source comparison): the chrome
      // side is the only carrier, so a chrome unit joins the heading units.
      expect(units).toEqual(['site-1/page-01', 'site-2/chrome', 'site-2/page-01']);
      for (const entry of repairs.filter((e) => e.unit_type === 'page')) {
        const items = (entry.items as string[]).filter((item) => item.startsWith('cross_site_heading_repeat:'));
        expect(items.length, entry.unit_id + ' heading items ' + JSON.stringify(items)).toBe(1);
        expect(items[0]).toContain('Shared frame');
        expect(items.join(' '), entry.unit_id + ' exempt heading never named').not.toContain('Topics');
      }
    });

    test('criterion 3: a heading repair clears through the normal verdict-refresh protocol', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      headingSite(repo, 'site-1', {
        'page-01': 'site-1 own notes.\n\n## Why this site exists\n\nsite-1 page-01 close.\n'
      });
      headingSite(repo, 'site-2', {
        'page-01': 'site-2 own notes.\n\n## why this site exists\n\nsite-2 page-01 close.\n'
      });
      const handoff = writeGateHandoff(repo);

      const first = await runVerify(repo, handoff);
      expect(first.code, 'exit ' + first.code + ': ' + first.stderr + first.stdout).toBe(0);
      expect(readRepairs(repo).repairs.length).toBe(2);
      // The verify session judges and binds a pass verdict to this evidence;
      // the heading repair then rewrites site-1's heading to unique text.
      writeVerdict(repo, 'pass', []);
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 own notes.\n\n## What this journal covers\n\nsite-1 page-01 close.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
      const stale = await runVerifyOnce(repo, handoff);
      expect(stale.code, 'stale exit ' + stale.code + ': ' + stale.stderr + stale.stdout).toBe(1);
      expect(stale.stderr).toContain('COPY_VERDICT_STALE');
      writeVerdict(repo, 'pass', []);
      const clear = await runVerifyOnce(repo, handoff);
      expect(clear.code, 'clear exit ' + clear.code + ': ' + clear.stderr + clear.stdout).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
    });
  });

  // within-site-heading-floor (brief within-site-heading-floor): an exact
  // normalized heading repeated across distinct pages of one site emits
  // within_site_heading_repeat on every non-kept writable carrier page,
  // kind paragraphs, naming the kept page — a read-only page first, else
  // the first carrier in manifest order. Section-root titles and headings
  // that are only a recorded business name are exempt; a repeat inside one
  // page alone never groups.
  describe('within-site heading floor', () => {
    test('criterion 1: three writable pages carrying one heading flag the two non-kept pages, nothing on the base', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      headingSite(repo, 'site-1', {
        'page-01': 'site-1 page-01 opens here.\n\n## Questions readers bring\n\nsite-1 page-01 closes.\n',
        'page-02': 'site-1 page-02 opens here.\n\n## Questions readers bring\n\nsite-1 page-02 closes.\n',
        'page-03': 'site-1 page-03 opens here.\n\n## Questions readers bring\n\nsite-1 page-03 closes.\n'
      });
      // site-2 is the distinct-text control: no within-site repeat, and the
      // shared heading inside one site alone never joins a cross-site group.
      headingSite(repo, 'site-2', {
        'page-01': 'site-2 own notes.\n\n## Notes for this site readers\n\nsite-2 page-01 closes.\n'
      });
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      expect(repairs.map((entry) => entry.unit_id).sort(), 'within-site carrier units').toEqual(['site-1/page-02', 'site-1/page-03']);
      const withinItems = (entry: Record<string, unknown>): string[] =>
        (entry.items as string[]).filter((item) => item.startsWith('within_site_heading_repeat:'));
      for (const unitId of ['site-1/page-02', 'site-1/page-03']) {
        const entry = repairs.find((e) => e.unit_id === unitId)!;
        expect(entry.kind, unitId + ' routed kind').toBe('paragraphs');
        const items = withinItems(entry);
        expect(items.length, unitId + ' one within-site item ' + JSON.stringify(items)).toBe(1);
        expect(items[0], unitId + ' names the heading').toContain('Questions readers bring');
        expect(items[0], unitId + ' names the kept page').toMatch(/kept on page-01\b/);
        // No within-site finding names a cross-site peer shape: the single
        // site-2 heading never joins anything.
        expect((entry.items as string[]).some((item) => item.startsWith('cross_site_heading_repeat:'))).toBe(false);
        expect(fs.existsSync(repairSpecAbs(repo, entry)), unitId + ' repair brief written').toBe(true);
        const spec = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as { remedies?: { code: string; remedy: string }[] };
        const remedy = (spec.remedies ?? []).find((row) => row.code === 'within_site_heading_repeat');
        expect(remedy, unitId + ' remedy recorded in the repair brief').toBeDefined();
      }
      expect(repairs.find((entry) => entry.unit_id === 'site-1/page-01'), 'kept page emits nothing').toBeUndefined();
    });

    test('criterion 2: a read-only page of a cycle site is the keeper and every writable carrier is flagged', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      // page-01 and page-03 are cycle-written (carriers); page-02 carries
      // the heading read-only and is NOT first in manifest order, so a
      // fallback-only keeper (first carrier) flags page-01 wrongly.
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        gate_intent: null,
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'refresh', idea_id: 'idea-1', slug: 'page-01', source_body_sha256: sha256('site-1-page-01'), angle: 'a', rationale: 'r' }),
          pendingIdea({ kind: 'refresh', idea_id: 'idea-2', slug: 'page-03', source_body_sha256: sha256('site-1-page-03'), angle: 'a', rationale: 'r' })
        ])]
      }], undefined, { 'site-1': 'live' });
      writeProviders(repo);
      for (const slug of ['page-01', 'page-02', 'page-03']) {
        writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }, { slug: 'page-02' }, { slug: 'page-03' }]);
        writePage(repo, 'site-1', slug, 'article',
          'site-1 ' + slug + ' opens here.\n\n## What local notes cover\n\nsite-1 ' + slug + ' closes.\n');
        writeBrief(repo, 'site-1', slug, 'article');
        writeEvidence(repo, 'site-1', slug);
        writeJson(path.join(repo.artifact, 'site-1', '02-schema', 'schema.json'), {
          _schema_version: '0.1.0', site_id: 'site-1',
          pages: { 'page-01': { payload: { '@type': 'Article' } }, 'page-02': { payload: { '@type': 'Article' } }, 'page-03': { payload: { '@type': 'Article' } } }
        });
      }
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'page-01', kind: 'article' },
        { slug: 'page-02', kind: 'article' },
        { slug: 'page-03', kind: 'article' }
      ]);
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      const withinItems = (entry: Record<string, unknown>): string[] =>
        (entry.items as string[]).filter((item) => item.startsWith('within_site_heading_repeat:'));
      for (const unitId of ['site-1/page-01', 'site-1/page-03']) {
        const entry = repairs.find((e) => e.unit_id === unitId)!;
        expect(entry, unitId + ' flagged').toBeDefined();
        const items = withinItems(entry);
        expect(items.length, unitId + ' one within-site item ' + JSON.stringify(items)).toBe(1);
        expect(items[0], unitId + ' the read-only page is the keeper').toMatch(/kept on page-02\b/);
      }
      // The read-only keeper page never carries a within-site item itself.
      const keeperEntry = repairs.find((entry) => entry.unit_id === 'site-1/page-02');
      expect(keeperEntry === undefined || withinItems(keeperEntry).length === 0, 'keeper never flagged').toBe(true);
    });

    test('criterion 3: one-page repeats, section-root titles and bare business names never emit; the cross-site bare-name heading stays silent too', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo, [bareGeography()], BARE_CLIENT);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      // site-1: one heading repeated twice inside page-01 alone, plus the
      // section-root title (default sitemap's topic_hub displays 'Topics')
      // repeated across two pages, plus the bare provider name as a heading
      // repeated across two pages. None may emit.
      headingSite(repo, 'site-1', {
        'page-01': 'site-1 page-01 opens.\n\n## Only this page repeats\n\nsite-1 middle notes.\n\n## Only this page repeats\n\n## Topics\n\n## ' + BARE_PROVIDER + '\n\nsite-1 page-01 closes.\n',
        'page-02': 'site-1 page-02 opens.\n\n## Topics\n\nsite-1 page-02 middle.\n\n## ' + BARE_PROVIDER + '\n\nsite-1 page-02 closes.\n'
      });
      // site-2 carries the same bare-name heading: the cross-site floor
      // exempts it too, so no cross_site_heading_repeat survives either.
      headingSite(repo, 'site-2', {
        'page-01': 'site-2 own notes.\n\n## ' + BARE_PROVIDER + '\n\nsite-2 page-01 closes.\n'
      });
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      const allItems = repairs.flatMap((entry) => entry.items as string[]);
      expect(allItems.filter((item) => item.startsWith('within_site_heading_repeat:')), 'no within-site items ' + JSON.stringify(allItems)).toEqual([]);
      expect(allItems.filter((item) => item.startsWith('cross_site_heading_repeat:') && item.includes(BARE_PROVIDER)), 'bare-name heading never a cross-site repeat').toEqual([]);
    });
  });

  // heading-floor-scale (network-spread): the floor exercised at the #530
  // network size — every config site affected, bodies carrying the verbatim
  // heading table — plus the empty-affected and missing-body edges criterion
  // 2 names. Paraphrase-class headings stay planted as non-flagging controls.
  describe('heading floor at network scale', () => {
    // The #530 table verbatim, exact repeats only. The single-site
    // "…in this section/topic" headings and site-10's own heading carry no
    // cross-site norm and flag nothing.
    const HEADINGS_BY_SITE: Record<string, string[]> = {
      'site-1': ['What we cover'],
      'site-2': ['About this site', 'Where to go next', 'Where to start', 'Pages in this section'],
      'site-3': ['Where to go from here', 'Where to begin', 'Guides in this topic'],
      'site-4': ['What we cover', 'About this site', 'Where to go from here', 'Where to start', 'Pages in this section', 'What you will find here'],
      'site-5': ['About this site', 'Where to go next'],
      'site-6': ['What we cover', 'About this site', 'Where to go next', 'What you will find here'],
      'site-7': ['What we cover', 'About this site'],
      'site-8': ['What we cover'],
      'site-9': ['What we cover', 'Where to begin', 'Questions in this topic'],
      'site-10': ['Own closing notes']
    };
    const CARRIERS: Record<string, string[]> = {};
    for (const [siteId, headings] of Object.entries(HEADINGS_BY_SITE)) {
      for (const heading of headings) {
        if (!(heading in CARRIERS)) CARRIERS[heading] = [];
        CARRIERS[heading].push(siteId);
      }
    }
    const headingBody = (siteId: string, headings: string[]): string =>
      headings
        .map((heading, index) =>
          (index === 0 ? siteId + ' own opening notes.\n\n' : '') +
          '## ' + heading + '\n\n' + siteId + ' notes under ' + heading.toLowerCase() + '.\n\n'
        )
        .join('');

    test('criterion 1: the #530 heading table across 10 affected sites flags every carrier page naming the other carriers', async () => {
      const repo = makeRepo();
      const siteIds = Object.keys(HEADINGS_BY_SITE);
      writeConfig(repo, siteIds);
      writeLedger(repo, siteIds, null);
      writeProviders(repo);
      for (const [siteId, headings] of Object.entries(HEADINGS_BY_SITE)) {
        headingSite(repo, siteId, { home: headingBody(siteId, headings) });
      }
      const handoff = writeGateHandoff(repo);

      const r = runVerifyCli(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      // All ten config sites verified as affected: the collected evidence
      // carries them all, none read-only.
      const evidence = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as {
        sites: { site_id: string; read_only: boolean; pages: { slug: string; headings: string[] }[] }[];
      };
      expect(evidence.sites.map((site) => site.site_id)).toEqual(siteIds);
      expect(evidence.sites.every((site) => !site.read_only)).toBe(true);
      const repairs = readRepairs(repo).repairs;
      const expectedUnits = siteIds
        .filter((siteId) => HEADINGS_BY_SITE[siteId].some((heading) => CARRIERS[heading].length > 1))
        .map((siteId) => siteId + '/home')
        .sort();
      expect(repairs.map((entry) => entry.unit_id).sort(), 'carrier units').toEqual(expectedUnits);
      let headingItemCount = 0;
      for (const entry of repairs) {
        expect(entry.kind, entry.unit_id + ' routed kind').toBe('paragraphs');
        expect(fs.existsSync(repairSpecAbs(repo, entry)), entry.unit_id + ' repair brief written').toBe(true);
        const siteId = String(entry.unit_id).split('/')[0];
        const expected = HEADINGS_BY_SITE[siteId].filter((heading) => CARRIERS[heading].length > 1).length;
        const seen: Record<string, string[]> = {};
        for (const item of entry.items as string[]) {
          expect(item, entry.unit_id + ' item is the heading floor').toContain('cross_site_heading_repeat:');
          const match = /^cross_site_heading_repeat: "(.*)" also on (.+)$/.exec(item);
          expect(match, entry.unit_id + ' item shape ' + item).not.toBeNull();
          seen[match![1]] = match![2].split(', ');
          headingItemCount++;
        }
        const rows = Object.entries(CARRIERS).filter(([heading, sites]) => sites.includes(siteId) && sites.length > 1);
        for (const [heading, others] of rows) {
          expect(seen[heading], entry.unit_id + ' carries ' + heading).toEqual(others.filter((id) => id !== siteId).sort());
        }
        expect(Object.keys(seen).length, entry.unit_id + ' heading item count').toBe(expected);
      }
      expect(headingItemCount, 'one item per affected carrier page per repeat').toBe(24);
    });

    test('criterion 2: an all-deployed cycle leaves the affected set empty and the copy gate stands down', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [
          { site_id: 'site-1', state: 'deployed', suggestions_sha256: hash('suggestions-site-1'), baseline: 'none', ideas: [] },
          { site_id: 'site-2', state: 'deployed', suggestions_sha256: hash('suggestions-site-2'), baseline: 'none', ideas: [] }
        ],
        gate_intent: null
      }]);
      writeProviders(repo);
      // Positive control: the shared heading would flag if the gate ran.
      headingSite(repo, 'site-1', { home: 'site-1 own notes.\n\n## What we cover\n\nsite-1 close.\n' });
      headingSite(repo, 'site-2', { home: 'site-2 own notes.\n\n## What we cover\n\nsite-2 close.\n' });
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
      expect(fs.existsSync(copyEvidencePath(repo)), 'no affected sites: evidence never collected').toBe(false);
      expect(fs.existsSync(copyStatePath(repo)), 'no affected sites: no copy cycle state').toBe(false);
    });

    test('criterion 2: an affected carrier whose body file is missing gets page_unreadable, which emit reports unmappable', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo);
      // The carrier page exists in the link plan and manifest but never on
      // disk: today's contract is the page_unreadable finding, which emit
      // cannot map to a repair kind.
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'home' }]);
      writeWeaveManifest(repo, 'site-1', [{ slug: 'home', kind: 'article' }]);
      headingSite(repo, 'site-2', { home: 'site-2 own notes.\n\n## What we cover\n\nsite-2 close.\n' });
      const handoff = writeGateHandoff(repo);

      const r = await runVerifyOnce(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(1);
      expect(r.stderr).toContain('UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/home');
      const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as {
        findings: { unit_id: string; items: string[] }[];
      };
      expect(doc.findings.map((unit) => unit.unit_id)).toEqual(['site-1/home']);
      expect(doc.findings[0].items.some((item) => item.startsWith('page_unreadable:'))).toBe(true);
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
    });

    test('criterion 2: a peer with missing content halts INPUT_FAILURE and receives no repair', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1', 'peer-9'], null);
      writeProviders(repo);
      headingSite(repo, 'site-1', { home: 'site-1 own notes.\n\n## Shared frame\n\nsite-1 close.\n' });
      // The peer's manifest row names a page that never landed. A compared
      // site's required surface that is unreadable is a failure naming site
      // and file, not a quieter surface.
      writeWeaveManifest(repo, 'peer-9', [{ slug: 'home', kind: 'article' }]);
      const peerBefore = fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8');
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(1);
      expect(r.stderr).toContain('VERIFY_INPUT_FAILURE');
      expect(r.stderr).toContain('peer-9');
      expect(r.stderr).toContain('pages' + path.sep + 'home.md');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
      expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);
      expect(fs.readFileSync(path.join(contentDir(repo, 'peer-9'), 'weave-manifest.json'), 'utf8')).toBe(peerBefore);
    });
  });

  test('D10.3 authored-link negatives: extra body link, client citation, link-less home, second rank item', async () => {
    const repo = makeRepo();
    const sites = ['site-4', 'site-5', 'site-2', 'site-1'];
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    // Footer site carrying an extra client link in body copy.
    writeLinkPlan(repo, 'site-4', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-4', 'page-01', 'article', siteLinkedBody('site-4', 'page-01'));
    // Footer site citing the client domain: bare URLs count.
    writeLinkPlan(repo, 'site-5', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-5', 'page-01', 'article', siteBody('site-5', 'page-01') + '\nSource: [press](' + 'https' + '://' + 'client.example' + '/press), 2026-09-01\n');
    // Rank site with a second client-domain link on another ranked item and a
    // repeated link on the planned page; a subdomain link also counts.
    const twoLinks = 'first [Client Home](' + 'https' + '://' + 'client.example' + '/) here.\n\n' +
      'again [Client Home](' + 'https' + '://' + 'www.client.example' + '/x) there.\n';
    writeLinkPlan(repo, 'site-2', 'rank', [{ slug: 'top-5' }, { slug: 'runner-up' }], 'top-5');
    writePage(repo, 'site-2', 'top-5', 'article', twoLinks);
    writePage(repo, 'site-2', 'runner-up', 'article', siteLinkedBody('site-2', 'runner-up'));
    // Home site whose homepage carries no link at all.
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'index', page_kind: 'home' }, { slug: 'about-us' }], 'index');
    writePage(repo, 'site-1', 'index', 'home', siteBody('site-1', 'index'));
    writePage(repo, 'site-1', 'about-us', 'article', siteBody('site-1', 'about-us'));
    for (const entry of [
      ['site-4', 'page-01'], ['site-5', 'page-01'],
      ['site-2', 'top-5'], ['site-2', 'runner-up'],
      ['site-1', 'index'], ['site-1', 'about-us']
    ] as const) {
      writeEvidence(repo, entry[0], entry[1]);
    }
    writeWeaveManifest(repo, 'site-4', [{ slug: 'page-01', kind: 'article' }]);
    writeWeaveManifest(repo, 'site-5', [{ slug: 'page-01', kind: 'article' }]);
    writeWeaveManifest(repo, 'site-2', [
      { slug: 'top-5', kind: 'article' },
      { slug: 'runner-up', kind: 'article' }
    ]);
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'index', kind: 'home' },
      { slug: 'about-us', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length, JSON.stringify(repairs.map((x) => [x.unit_id, x.items]))).toBe(5);
    for (const unit of ['site-4/page-01', 'site-5/page-01', 'site-2/top-5', 'site-2/runner-up']) {
      const entry = repairs.find((repair) => repair.unit_id === unit)!;
      expect(entry.kind).toBe('links');
      expect((entry.items as string[]).some((item) => item.startsWith('client_link_extra:')), unit + ' items: ' + JSON.stringify(entry.items)).toBe(true);
    }
    const home = repairs.find((repair) => repair.unit_id === 'site-1/index')!;
    expect(home.kind).toBe('links');
    expect((home.items as string[]).some((item) => item.startsWith('client_link_missing:'))).toBe(true);
  });

  test('D6-verify the script never invents a footer client link', () => {
    // The literal is built without the literal so the plan-closing grep stays
    // clean (2026-09-27 self-match lesson).
    const source = fs.readFileSync(VERIFY, 'utf8');
    const footerLiteral = 'position' + ': ' + "'footer' }";
    expect(source).not.toContain('client_link: {');
    expect(source).not.toContain(footerLiteral);
  });

  test('AC7.6 the content-verify route row exists with the six repair kinds', () => {
    const source = fs.readFileSync(GATE_REPAIRS, 'utf8');
    expect(source).toContain("'content-verify': ['paragraphs', 'review', 'links', 'chrome', 'display', 'cross_site_copy_review']");
  });

  test('chrome gate: missing chrome.json halts with VERIFY_CHROME_MISSING naming the file', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    fs.rmSync(path.join(contentDir(repo, 'site-1'), 'chrome.json'));
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code).toBe(1);
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
    const log = fs.readFileSync(path.join(repo.control, 'verify', 'verify.log'), 'utf8');
    expect(log).toContain('VERIFY_CHROME_MISSING: ' + path.join(contentDir(repo, 'site-1'), 'chrome.json'));
  });

  test('chrome gate: every invalid shape emits one site/chrome repair routed kind chrome with a full brief', async () => {
    const variants: { name: string; write: () => void; match: RegExp }[] = [];
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const chromeFile = path.join(contentDir(repo, 'site-1'), 'chrome.json');
    const valid = fs.readFileSync(chromeFile, 'utf8');
    const mutate = (patch: (doc: Record<string, unknown>) => void): void => {
      const doc = JSON.parse(valid) as Record<string, unknown>;
      patch(doc);
      writeJson(chromeFile, doc);
    };
    variants.push(
      { name: 'unparseable', write: () => writeChromeRaw(repo, 'site-1', '{ not json'), match: /site-1/ },
      { name: 'shape', write: () => mutate((d) => { delete d.nav_labels; }), match: /site-1 - nav_labels/ },
      { name: 'root without label', write: () => mutate((d) => { d.nav_labels = { '/about': 'About' }; d.nav_routes = ['/topics', '/about']; }), match: /site-1 \/topics nav_labels:\/topics/ },
      { name: 'nav_routes route outside sitemap', write: () => mutate((d) => { d.nav_routes = ['/topics', '/about', '/ghost']; (d.nav_labels as Record<string, string>)['/ghost'] = 'Ghost'; }), match: /site-1 \/ghost nav_routes:\/ghost/ },
      { name: 'nav_routes duplicate', write: () => mutate((d) => { d.nav_routes = ['/topics', '/about', '/about']; }), match: /site-1 \/about nav_routes:\/about/ },
      { name: 'nav_routes missing', write: () => mutate((d) => { delete d.nav_routes; }), match: /nav_routes/ },
      { name: 'label for non-root', write: () => mutate((d) => { (d.nav_labels as Record<string, string>)['/missing'] = 'Ghost'; }), match: /site-1 \/missing nav_labels:\/missing/ },
      { name: 'non-string label', write: () => mutate((d) => { (d.nav_labels as Record<string, unknown>)['/topics'] = 42; }), match: /site-1 \/topics \/topics: expected string, got number/ },
      { name: 'blank required field', write: () => mutate((d) => { d.footer_line = '   '; }), match: /site-1 - footer_line: blank/ }
    );
    const handoff = writeGateHandoff(repo);

    for (const variant of variants) {
      variant.write();
      const r = await runVerify(repo, handoff);
      expect(r.code, variant.name + ' exit: ' + r.stderr).toBe(0);
      const repairs = readRepairs(repo).repairs;
      expect(repairs.length, variant.name + ': one bucket').toBe(1);
      const entry = repairs[0];
      expect(entry.unit_id).toBe('site-1/chrome');
      expect(entry.kind).toBe('chrome');
      expect(entry.unit_type).toBe('chrome');
      expect(entry.path).toBe('site-1/04-content/chrome.json');
      expect(entry.spec_path).toBe('seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/repairs/chrome.json');
      expect(entry.evidence_path).toBe('seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/chrome.json');
      const items = entry.items as string[];
      expect(items.length).toBe(1);
      expect(items[0], variant.name + ': item detail').toMatch(new RegExp('chrome_copy_invalid: .*' + variant.match.source));
    }

    const spec = path.join(repo.artifact, 'site-1', '04-content', 'briefs', 'repairs', 'chrome.json');
    const brief = JSON.parse(fs.readFileSync(spec, 'utf8')) as Record<string, unknown>;
    expect(brief.site_id).toBe('site-1');
    expect(brief.editorial_identity).toEqual(IDENTITY);
    expect(brief.section_roots).toEqual([
      { route: '/topics', kind: 'topic_hub', display_title: 'Topics' },
      { route: '/about', kind: 'about', display_title: 'About' }
    ]);
    // The chrome repair brief carries no label constraints: the writer's
    // label rule lives in its injected context (chrome-copy-instruction).
    expect('label_constraints' in brief).toBe(false);
  });

  test('chrome gate: a nav_routes omission the home body does not link is not refused', async () => {
    // rendered-reachability: the markdown section-root check is deleted;
    // reachability is judged on rendered pages by the save check and the
    // audit, so an unlinked section root omitted from nav_routes must pass
    // content verify.
    const stageSite = (repo: RepoFixture, homeBody: string): void => {
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePage(repo, 'site-1', 'home', 'home', homeBody);
      writePage(repo, 'site-1', 'topics', 'topic_hub', BODY);
      writePage(repo, 'site-1', 'about', 'about', BODY);
      writeEvidence(repo, 'site-1', 'home');
      writeEvidence(repo, 'site-1', 'topics');
      writeEvidence(repo, 'site-1', 'about');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'home' }, { slug: 'topics' }, { slug: 'about' }]);
      writeChrome(repo, 'site-1', { nav_labels: { '/topics': 'Topics' }, nav_routes: ['/topics'] });
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'home', kind: 'home' },
        { slug: 'topics', kind: 'topic_hub' },
        { slug: 'about', kind: 'about' }
      ]);
    };

    const unlinked = makeRepo();
    stageSite(unlinked, 'A plain landing page that does not point at the about page.');
    const handoff = writeGateHandoff(unlinked);
    const r = await runVerify(unlinked, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr).toBe(0);
    const chromeRepairs = readRepairs(unlinked).repairs.filter((entry) => entry.unit_id === 'site-1/chrome');
    expect(chromeRepairs, JSON.stringify(chromeRepairs)).toHaveLength(0);
  });

  test('chrome gate: four sites sharing only not_found.body flag it, repair rewrites just that field', async () => {
    const repo = makeRepo();
    const sites = ['site-1', 'site-2', 'site-3', 'site-4'];
    const sharedBody = 'The page you wanted has moved somewhere else.';
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    for (const siteId of sites) {
      writeLinkPlan(repo, siteId, 'footer', [{ slug: 'page-01' }]);
      writePage(repo, siteId, 'page-01', 'article', siteBody(siteId, 'page-01'));
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
      // Every other field stays short but distinct per site so the only
      // repeat finding names not_found.body and the post-repair audit check
      // (which compares all strings, not just 4+ word ones) passes clean.
      writeChrome(repo, siteId, {
        nav_labels: { '/topics': 'Topics ' + siteId, '/about': 'About ' + siteId },
        menu_label: 'Menu ' + siteId,
        not_found: { heading: 'Nothing here ' + siteId, body: sharedBody, return_link: 'Back to the start ' + siteId },
        footer_line: 'Written locally at ' + siteId + '.'
      });
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length, JSON.stringify(repairs.map((x) => [x.unit_id, x.items]))).toBe(4);
    for (const siteId of sites) {
      const entry = repairs.find((repair) => repair.unit_id === siteId + '/chrome')!;
      expect(entry.kind).toBe('chrome');
      const items = entry.items as string[];
      expect(items.length, siteId + ' items: ' + JSON.stringify(items)).toBe(3);
      for (const item of items) {
        expect(item).toMatch(/^chrome_copy_repeat: site-\d not_found\.body repeats site-\d not_found\.body: /);
      }
      const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
      expect(brief.colliding_fields).toEqual(['not_found.body']);
      const peerStrings = brief.peer_strings as { site_id: string; field: string; value: string }[];
      expect(peerStrings.length).toBe(3);
      for (const peer of peerStrings) {
        expect(peer.site_id).not.toBe(siteId);
        expect(sites).toContain(peer.site_id);
        expect(peer.field).toBe('not_found.body');
        expect(peer.value).toBe(sharedBody);
      }
    }

    // Simulated worker repair: rewrite only the named field per site; every
    // other chrome string stays byte-identical to the pre-repair file.
    const before = new Map(sites.map((siteId) => [
      siteId,
      JSON.parse(fs.readFileSync(path.join(contentDir(repo, siteId), 'chrome.json'), 'utf8')) as Record<string, unknown>
    ]));
    const strip = (doc: Record<string, unknown>): Record<string, unknown> => ({
      ...doc,
      not_found: { ...(doc.not_found as Record<string, unknown>), body: '<rewritten>' }
    });
    for (const siteId of sites) {
      const file = path.join(contentDir(repo, siteId), 'chrome.json');
      const chrome = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
      (chrome.not_found as Record<string, unknown>).body = 'Distinct not-found copy that only ' + siteId + ' carries.';
      writeJson(file, chrome);
      expect(strip(chrome)).toEqual(strip(before.get(siteId)!));
    }
    // The real audit check over the four sites passes after the repair.
    const payload = (siteId: string): Payload => ({
      _schema_version: '3.1.0',
      site_id: siteId,
      audit_run_id: 'audit-1',
      source_artifact_hashes: { dist_tree_hash: 'x', image_manifest_hash: 'x', link_plan_hash: 'x', persona_hash: 'x' },
      content_shingles: [],
      structural_digests: [],
      url_slugs: [],
      photo_hashes: [],
      archetype: 'x',
      voice_seed: 'x',
      design_system_slug: 'x'
    });
    checkChromeRepeat(
      sites.map((siteId) => path.join(repo.artifact, siteId, '08-audit', 'per-site-comparison-payload.json')),
      sites.map(payload)
    );
  });

  test('chrome gate: sites sharing only short prose strings produce no chrome_copy_repeat items', async () => {
    const repo = makeRepo();
    const sites = ['site-1', 'site-2', 'site-3'];
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    // Default chrome shares the menu_label, the 1-3 word not_found prose and
    // the footer_line; all are under the four-word prose floor and none are
    // label fields.
    for (const siteId of sites) {
      writeLinkPlan(repo, siteId, 'footer', [{ slug: 'page-01' }]);
      writePage(repo, siteId, 'page-01', 'article', siteBody(siteId, 'page-01'));
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('chrome gate: a shared short nav label and return_link flag per affected site naming the label fields', async () => {
    const repo = makeRepo();
    const sites = ['site-1', 'site-2'];
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    for (const siteId of sites) {
      writeLinkPlan(repo, siteId, 'footer', [{ slug: 'page-01' }]);
      writePage(repo, siteId, 'page-01', 'article', siteBody(siteId, 'page-01'));
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
      // nav_labels:* and not_found.return_link repeat at any word count.
      writeChrome(repo, siteId, {
        nav_labels: { '/topics': 'Topics ' + siteId, '/about': 'About' },
        not_found: { heading: 'Nothing here ' + siteId, body: 'The page moved.', return_link: 'Home' }
      });
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const chromeRepairs = repairs.filter((entry) => entry.unit_type === 'chrome');
    expect(chromeRepairs.length, JSON.stringify(repairs.map((x) => [x.unit_id, x.items]))).toBe(2);
    for (const siteId of sites) {
      const entry = chromeRepairs.find((repair) => repair.unit_id === siteId + '/chrome')!;
      expect(entry, siteId + ' chrome repair').toBeDefined();
      expect(entry.kind).toBe('chrome');
      const items = entry.items as string[];
      const peer = sites.find((id) => id !== siteId)!;
      expect(items.some((item) =>
        item === 'chrome_copy_repeat: ' + siteId + ' nav_labels:/about repeats ' + peer + ' nav_labels:/about: "About"'
      ), siteId + ' items: ' + JSON.stringify(items)).toBe(true);
      expect(items.some((item) =>
        item === 'chrome_copy_repeat: ' + siteId + ' not_found.return_link repeats ' + peer + ' not_found.return_link: "Home"'
      ), siteId + ' items: ' + JSON.stringify(items)).toBe(true);
      const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
      expect(brief.colliding_fields).toEqual(expect.arrayContaining(['nav_labels:/about', 'not_found.return_link']));
      const peerStrings = brief.peer_strings as { site_id: string; field: string; value: string }[];
      expect(peerStrings.every((peer) => peer.site_id !== siteId)).toBe(true);
      expect(peerStrings.map((peer) => peer.field)).toEqual(expect.arrayContaining(['nav_labels:/about', 'not_found.return_link']));
    }
  });

  test('chrome gate: a label used twice on one site is not a finding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01'));
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    // site-1 reuses one label on two of its own routes: a site is never its
    // own peer, so the intra-site duplicate is not a cross-site repeat.
    writeChrome(repo, 'site-1', {
      nav_labels: { '/topics': 'Shared Label', '/about': 'Shared Label' }
    });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('chrome gate: a shared label with a read-only peer flags only the affected site', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1', 'peer-9'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01'));
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeChrome(repo, 'site-1', {
      nav_labels: { '/topics': 'Topics site-1', '/about': 'Shared Label' }
    });
    // The read-only ledger peer contributes chrome strings but is not an
    // affected site, so it never receives the chrome_copy_repeat item.
    writePage(repo, 'peer-9', 'page-01', 'article', 'peer-9 body text stands alone.\n');
    writeWeaveManifest(repo, 'peer-9', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    writeChrome(repo, 'peer-9', {
      nav_labels: { '/topics': 'Peer Topics', '/about': 'Shared Label' }
    });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const chromeRepairs = repairs.filter((entry) => entry.unit_type === 'chrome');
    expect(chromeRepairs.length, JSON.stringify(repairs.map((x) => [x.unit_id, x.items]))).toBe(1);
    const entry = chromeRepairs[0];
    expect(entry.unit_id).toBe('site-1/chrome');
    const items = entry.items as string[];
    expect(items).toEqual([
      'chrome_copy_repeat: site-1 nav_labels:/about repeats peer-9 nav_labels:/about: "Shared Label"'
    ]);
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.colliding_fields).toEqual(['nav_labels:/about']);
    const peerStrings = brief.peer_strings as { site_id: string; field: string; value: string }[];
    expect(peerStrings).toEqual([{ site_id: 'peer-9', field: 'nav_labels:/about', value: 'Shared Label' }]);
  });

  test('chrome gate: ten distinct label sets pass; one repeat flags the pair only', async () => {
    const repo = makeRepo();
    const sites = Array.from({ length: 10 }, (_, i) => 'site-' + (i + 1));
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    for (const siteId of sites) {
      writeLinkPlan(repo, siteId, 'footer', [{ slug: 'page-01' }]);
      writePage(repo, siteId, 'page-01', 'article', siteBody(siteId, 'page-01'));
      writeEvidence(repo, siteId, 'page-01');
      writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);

    // One label repeats between site-3 and site-7; every other label field on
    // every site stays distinct, so only that pair is flagged.
    writeChrome(repo, 'site-7', {
      nav_labels: { '/topics': 'Topics site-7', '/about': 'About site-3' }
    });
    const repeat = await runVerify(repo, handoff);
    expect(repeat.code, 'exit ' + repeat.code + ': ' + repeat.stderr + repeat.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length, JSON.stringify(repairs.map((x) => [x.unit_id, x.items]))).toBe(2);
    const units = repairs.map((entry) => entry.unit_id).sort();
    expect(units).toEqual(['site-3/chrome', 'site-7/chrome']);
    for (const siteId of ['site-3', 'site-7']) {
      const entry = repairs.find((repair) => repair.unit_id === siteId + '/chrome')!;
      const peer = siteId === 'site-3' ? 'site-7' : 'site-3';
      const items = entry.items as string[];
      expect(items).toEqual([
        'chrome_copy_repeat: ' + siteId + ' nav_labels:/about repeats ' + peer + ' nav_labels:/about: "About site-3"'
      ]);
      const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
      expect(brief.colliding_fields).toEqual(['nav_labels:/about']);
      const peerStrings = brief.peer_strings as { site_id: string; field: string; value: string }[];
      expect(peerStrings).toEqual([{ site_id: peer, field: 'nav_labels:/about', value: 'About site-3' }]);
    }
  });

  test('D6b a page naming its own title subject verifies clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article',
      'notes on Custom Shower Systems And Body Sprays for the site.\n\nplain upkeep notes follow.\n');
    writeBriefWith(repo, 'site-1', 'page-01', 'article', { title: 'Custom Shower Systems And Body Sprays' });
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('D6b a foreign name absent from the page allowlist still fails', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article',
      'notes on Custom Shower Systems And Body Sprays for the site.\n\na crew copied Copper Canyon Fixtures notes here.\n');
    writeBriefWith(repo, 'site-1', 'page-01', 'article', { title: 'Custom Shower Systems And Body Sprays' });
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-01');
    const items = repairs[0].items as string[];
    expect(items).toEqual(['unknown_proper_noun: paragraph-2: Copper Canyon Fixtures']);
  });

  // page-noun-builder criterion 1: the page's assigned dilutor title runs
  // and the recorded citation publisher of its dilutor URLs pass verify;
  // a sibling page's dilutor alone never admits a name, and nothing is
  // guessed from a URL host.
  test('page-noun-builder: dilutor publisher names pass on their own page only', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }, { slug: 'page-02' }]);
    const kffUrl = 'https://kffhealthnews.org/story-1';
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: kffUrl, title: 'Cleveland Clinic Treatment Guide' }],
      'page-02': [{ url: 'https://nih.gov/page-02', title: 'NIH Story Page' }]
    });
    writeJson(path.join(repo.artifact, '00-network/citations.json'), {
      _schema_version: '1.0.0',
      citations: [
        { url: kffUrl, title: 'KFF Story', publisher: 'KFF Health News', source_url: kffUrl, observed_at: '2026-09-01' },
        { url: 'https://nih.gov/page-02', title: 'NIH Story Page', publisher: 'Sibling Publisher House', source_url: 'https://nih.gov/page-02', observed_at: '2026-09-01' }
      ]
    });
    writePage(repo, 'site-1', 'page-01', 'article',
      'notes on Cleveland Clinic work here.\n\nKFF Health News reported the change.\n');
    writePage(repo, 'site-1', 'page-02', 'article',
      'a crew copied KFF Health News notes here.\n\nplain closing notes follow.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-02');
    expect((repairs[0].items as string[]).some((item) => item.includes('KFF Health News'))).toBe(true);
  });

  // page-noun-builder criterion 2: the site's recorded region and the
  // network's service_area entries pass verify; a place absent from every
  // allowed input still fails (pools stay out by design).
  test('page-noun-builder: service-area and region names pass; unrecorded places still fail', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }, { slug: 'page-02' }]);
    writePage(repo, 'site-1', 'page-01', 'article',
      'notes on Albuquerque Journal coverage here.\n\nplain upkeep notes follow.\n');
    writePage(repo, 'site-1', 'page-02', 'article',
      'a crew copied Grand Junction Ledger notes here.\n\nplain closing notes follow.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-02');
    expect((repairs[0].items as string[]).some((item) => item.includes('Grand Junction Ledger'))).toBe(true);
  });

  // page-noun-builder criterion 4: verify and assembly share the one noun
  // scan, which does not judge heading lines; the same name in prose still
  // fails.
  test('page-noun-builder: a proper noun inside a heading line is not judged', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article',
      'intro notes.\n\n## Acme Consortium Checklist\n\nplain closing notes follow.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  // page-noun-builder criterion 3: repairBrief overwrites the copied prep
  // brief's stale proper_noun_allowlist with the rebuilt one, so a repair
  // rerun sees the same allowlist the live check used.
  test('page-noun-builder: a repair brief rewrites the stale allowlist with dilutor and region names', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    const kffUrl = 'https://kffhealthnews.org/story-1';
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: kffUrl, title: 'Cleveland Clinic Treatment Guide' }]
    });
    writeJson(path.join(repo.artifact, '00-network/citations.json'), {
      _schema_version: '1.0.0',
      citations: [
        { url: kffUrl, title: 'KFF Story', publisher: 'KFF Health News', source_url: kffUrl, observed_at: '2026-09-01' }
      ]
    });
    writePage(repo, 'site-1', 'page-01', 'article',
      'intro notes.\n\na crew copied Acme Consortium notes here.\n');
    // Stale prep brief: the allowlist prep wrote before the new inputs.
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    const entry = repairs[0];
    expect(entry.unit_id).toBe('site-1/page-01');
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as { proper_noun_allowlist: string[] };
    expect(brief.proper_noun_allowlist).toContain('Cleveland Clinic');
    expect(brief.proper_noun_allowlist).toContain('KFF Health News');
    expect(brief.proper_noun_allowlist).toContain('Albuquerque');
    expect(brief.proper_noun_allowlist).not.toEqual([]);
  });

  test('D6b sibling isolation: a title subject passes on its own page and fails on another', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-a' }, { slug: 'page-b' }]);
    writePage(repo, 'site-1', 'page-a', 'article',
      'notes on Alpha Plumbing Services for the site.\n\nplain upkeep notes follow.\n');
    writePage(repo, 'site-1', 'page-b', 'article',
      'a crew copied Alpha Plumbing Services notes here.\n\nplain closing notes follow.\n');
    writeBriefWith(repo, 'site-1', 'page-a', 'article', { title: 'Alpha Plumbing Services' });
    writeBriefWith(repo, 'site-1', 'page-b', 'article', { title: 'everyday drain upkeep guide' });
    writeEvidence(repo, 'site-1', 'page-a');
    writeEvidence(repo, 'site-1', 'page-b');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-a', kind: 'article' },
      { slug: 'page-b', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-b');
    const items = repairs[0].items as string[];
    expect(items.some((item) => item.startsWith('unknown_proper_noun:') && item.includes('Alpha Plumbing Services'))).toBe(true);
  });

  // network-copy-review: the floor compares authored sentences on every page
  // kind, the session judges the collected evidence, and acceptance requires
  // a verdict bound to the current bodies.
  describe('network copy review', () => {
    const TWO_SITE_ARTICLE = (shared: string): string =>
      'intro notes.\n\n' + shared + '\n';

    function twoSiteArticles(repo: RepoFixture, shared: string, kind = 'article'): void {
      writeConfig(repo, ['site-1', 'site-2']);
      writeLedger(repo, ['site-1', 'site-2'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writePersona(repo, 'site-2');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
      writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'page-01' }]);
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', kind, TWO_SITE_ARTICLE(shared));
        writeBrief(repo, siteId, 'page-01', kind);
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind, judgments: [], links: [] }]);
      }
    }

    test('copy exemptions: a repeated verified quotation or required factual passage emits no repair; a topic-term-only repeat does', async () => {
      // Repo A: a repeated sentence marked as a verified quotation, and one
      // bound as a required factual passage, both pass. The two repeated
      // passages are distinct so each exemption arm is exercised alone.
      const repoA = makeRepo();
      const quoted = 'A certified instructor reviewed this material.';
      const passage = 'Falls are the leading cause of injury for adults 65 and older.';
      twoSiteArticles(repoA, 'unused fixture body');
      writeTopicFacts(repoA, [
        { site_id: 'site-1', slug: 'page-01', page_kind: 'article', display_title: 'Page 01', facts: [TOPIC_FACT] },
        { site_id: 'site-2', slug: 'page-01', page_kind: 'article', display_title: 'Page 01', facts: [TOPIC_FACT] }
      ]);
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repoA, siteId, 'page-01', 'article', siteId + ' opens this note.\n\n' + quoted + '\n\n' + passage + '\n');
        writeEvidence(repoA, siteId, 'page-01', {
          quotations: [quoted],
          topicBindings: [{ fact_id: TOPIC_FACT.id, passage }]
        });
        writeWeaveManifest(repoA, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoffA = writeGateHandoff(repoA);
      const rA = await runVerify(repoA, handoffA);
      expect(rA.code, 'repoA exit ' + rA.code + ': ' + rA.stderr + rA.stdout).toBe(0);
      expect(readRepairs(repoA).repairs).toEqual([]);

      // Repo B: the same surface but the shared sentence only names the
      // provider and a topic term; no evidence marks it, so it flags.
      const repoB = makeRepo();
      const topicSentence = 'Client Co keeps Tucson drains clear.';
      twoSiteArticles(repoB, 'unused fixture body');
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repoB, siteId, 'page-01', 'article', siteId + ' opens this note.\n\n' + topicSentence + '\n');
        writeEvidence(repoB, siteId, 'page-01');
        writeWeaveManifest(repoB, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoffB = writeGateHandoff(repoB);
      const rB = await runVerify(repoB, handoffB);
      expect(rB.code, 'repoB exit ' + rB.code + ': ' + rB.stderr + rB.stdout).toBe(0);
      const repairsB = readRepairs(repoB).repairs;
      expect(repairsB.length).toBe(2);
      expect(repairsB.every((e) => e.kind === 'paragraphs')).toBe(true);
      expect(repairsB.every((e) =>
        (e.items as string[]).some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes(topicSentence))
      )).toBe(true);
    });

    test('copy evidence file: headings, opening paragraph, client-mention passages and heading sequence per page kind', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1', 'peer-9'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
      const aboutBody = 'We file Albuquerque permits weekly.\n\n## How we read specs\n\nNotes on Client Co filings.\n\n### What we keep\n\nclosing notes.\n';
      writePage(repo, 'site-1', 'about', 'about', aboutBody);
      writeBrief(repo, 'site-1', 'about', 'about');
      writeEvidence(repo, 'site-1', 'about');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
      writePage(repo, 'peer-9', 'about', 'about', 'peer intro.\n\n## Peer heading\n\npeer notes.\n');
      writeWeaveManifest(repo, 'peer-9', [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
      const handoff = writeGateHandoff(repo);

      const r = await runVerifyOnce(repo, handoff);
      expect(r.code, 'collect run: ' + r.stderr + r.stdout).toBe(1);
      expect(r.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');

      const file = copyEvidencePath(repo);
      expect(fs.existsSync(file), 'copy evidence written on collect').toBe(true);
      const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as {
        sites: {
          site_id: string;
          read_only: boolean;
          pages: {
            slug: string;
            kind: string;
            headings: string[];
            opening_paragraph: string;
            client_mentions: string[];
            heading_sequence: number[];
          }[];
        }[];
      };
      const site1 = doc.sites.find((s) => s.site_id === 'site-1')!;
      expect(site1.read_only).toBe(false);
      const about = site1.pages.find((p) => p.slug === 'about')!;
      expect(about.kind).toBe('about');
      expect(about.headings).toEqual(['How we read specs', 'What we keep']);
      expect(about.heading_sequence).toEqual([2, 3]);
      expect(about.opening_paragraph).toContain('We file Albuquerque permits weekly');
      expect(about.client_mentions.length).toBe(1);
      expect(about.client_mentions[0]).toContain('Client Co');
      const peer = doc.sites.find((s) => s.site_id === 'peer-9')!;
      expect(peer.read_only).toBe(true);
      expect(peer.pages[0].headings).toEqual(['Peer heading']);
    });

    test('copy verdict routing: findings route to affected pages naming both passages, never to read-only peers', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1', 'peer-9'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'p1' }, { slug: 'p2' }]);
      writePage(repo, 'site-1', 'p1', 'article', 'site-1 intro.\n\nsite-1 keeps field notes.\n');
      writePage(repo, 'site-1', 'p2', 'article', 'site-1 second page.\n\nsite-1 closes quietly.\n');
      writeBrief(repo, 'site-1', 'p1', 'article');
      writeBrief(repo, 'site-1', 'p2', 'article');
      writeEvidence(repo, 'site-1', 'p1');
      writeEvidence(repo, 'site-1', 'p2');
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'p1', kind: 'article', judgments: [], links: [] },
        { slug: 'p2', kind: 'article', judgments: [], links: [] }
      ]);
      writePage(repo, 'peer-9', 'q1', 'article', 'peer keeps field notes.\n');
      writePage(repo, 'peer-9', 'q2', 'article', 'peer second page.\n');
      writeWeaveManifest(repo, 'peer-9', [
        { slug: 'q1', kind: 'article', judgments: [], links: [] },
        { slug: 'q2', kind: 'article', judgments: [], links: [] }
      ]);
      const handoff = writeGateHandoff(repo);

      const collect = await runVerifyOnce(repo, handoff);
      expect(collect.code, 'collect: ' + collect.stderr).toBe(1);
      expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');

      writeVerdict(repo, 'findings', [
        {
          finding: 'same opening framing',
          pages: [
            { site_id: 'site-1', slug: 'p1', passage: 'site-1 keeps field notes', direction: 'lead with the field log' },
            { site_id: 'site-1', slug: 'p2', passage: 'site-1 second page', direction: 'open on the quiet close' },
            { site_id: 'peer-9', slug: 'q1', passage: 'peer keeps field notes' }
          ]
        }
      ]);
      const r = await runVerifyOnce(repo, handoff);
      expect(r.code, 'route run: ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      const units = repairs.map((e) => e.unit_id).sort();
      expect(units).toEqual(['site-1/p1', 'site-1/p2']);
      for (const entry of repairs) {
        expect(entry.kind).toBe('paragraphs');
        expect((entry.items as string[]).some((item) =>
          item.startsWith('cross_site_copy_review:') && item.includes('same opening framing') && item.includes('peer-9')
        )).toBe(true);
      }
      const p1Item = (repairs.find((e) => e.unit_id === 'site-1/p1')!.items as string[]).find((i) => i.startsWith('cross_site_copy_review:'))!;
      expect(p1Item).toContain('site-1 keeps field notes');
      expect(p1Item).toContain('peer keeps field notes');
      // Read-only peer: no repair, nothing written under the peer dir.
      expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);

      // A finding naming a page absent from the collected evidence is invalid.
      writeVerdict(repo, 'findings', [
        { finding: 'ghost', pages: [{ site_id: 'site-1', slug: 'missing', passage: 'x' }] }
      ]);
      const bad = await runVerifyOnce(repo, handoff);
      expect(bad.code).toBe(1);
      expect(bad.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
    });

    // copy-repair-directions (criterion 1): a member routed a copy repair
    // needs a non-empty direction; missing, whitespace-only or non-string
    // directions reject COPY_VERDICT_INVALID naming the page, before any
    // repairs.json or repair brief is written.
    test('copy verdict direction: a routed page without a non-empty direction is invalid naming the page', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'p1' }, { slug: 'p2' }]);
      writePage(repo, 'site-1', 'p1', 'article', 'site-1 intro.\n\nsite-1 keeps field notes.\n');
      writePage(repo, 'site-1', 'p2', 'article', 'site-1 second page.\n\nsite-1 closes quietly.\n');
      writeBrief(repo, 'site-1', 'p1', 'article');
      writeBrief(repo, 'site-1', 'p2', 'article');
      writeEvidence(repo, 'site-1', 'p1');
      writeEvidence(repo, 'site-1', 'p2');
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'p1', kind: 'article', judgments: [], links: [] },
        { slug: 'p2', kind: 'article', judgments: [], links: [] }
      ]);
      const handoff = writeGateHandoff(repo);

      const collect = await runVerifyOnce(repo, handoff);
      expect(collect.code, 'collect: ' + collect.stderr).toBe(1);
      expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');

      const finding = {
        finding: 'same opening framing',
        pages: [
          { site_id: 'site-1', slug: 'p1', passage: 'site-1 keeps field notes' },
          { site_id: 'site-1', slug: 'p2', passage: 'site-1 closes quietly' }
        ]
      };
      writeVerdict(repo, 'findings', [finding]);
      const missing = await runVerifyOnce(repo, handoff);
      expect(missing.code, 'missing direction: ' + missing.stderr).toBe(1);
      expect(missing.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      expect(missing.stderr).toContain('site-1/p1');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);
      expect(fs.existsSync(path.join(contentDir(repo, 'site-1'), 'briefs', 'repairs'))).toBe(false);

      writeVerdict(repo, 'findings', [{
        ...finding,
        pages: [
          { site_id: 'site-1', slug: 'p1', passage: 'site-1 keeps field notes', direction: '   ' },
          { site_id: 'site-1', slug: 'p2', passage: 'site-1 closes quietly', direction: 'lead with the permit story' }
        ]
      }]);
      const blank = await runVerifyOnce(repo, handoff);
      expect(blank.code, 'blank direction: ' + blank.stderr).toBe(1);
      expect(blank.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');
      expect(blank.stderr).toContain('site-1/p1');

      writeVerdict(repo, 'findings', [{
        ...finding,
        pages: [
          { site_id: 'site-1', slug: 'p1', passage: 'site-1 keeps field notes', direction: 5 },
          { site_id: 'site-1', slug: 'p2', passage: 'site-1 closes quietly', direction: 'lead with the permit story' }
        ]
      }]);
      const wrongShape = await runVerifyOnce(repo, handoff);
      expect(wrongShape.code, 'non-string direction: ' + wrongShape.stderr).toBe(1);
      expect(wrongShape.stderr).toContain('VERIFY_COPY_VERDICT_INVALID');

      writeVerdict(repo, 'pass', []);
      const pass = await runVerifyOnce(repo, handoff);
      expect(pass.code, 'bound pass: ' + pass.stderr + pass.stdout).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
    });

    // copy-repair-directions (criteria 1-2): a verdict giving every routed
    // page a direction is accepted and each routed item carries that page's
    // direction verbatim beside the colliding-passage detail; a read-only
    // peer member receives no repair and needs no direction.
    test('copy verdict direction: routed items carry the page direction verbatim beside the passage detail', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1', 'peer-9'], null);
      writeProviders(repo);
      writePersona(repo, 'site-1');
      writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'p1' }, { slug: 'p2' }]);
      writePage(repo, 'site-1', 'p1', 'article', 'site-1 intro.\n\nsite-1 keeps field notes.\n');
      writePage(repo, 'site-1', 'p2', 'article', 'site-1 second page.\n\nsite-1 closes quietly.\n');
      writeBrief(repo, 'site-1', 'p1', 'article');
      writeBrief(repo, 'site-1', 'p2', 'article');
      writeEvidence(repo, 'site-1', 'p1');
      writeEvidence(repo, 'site-1', 'p2');
      writeWeaveManifest(repo, 'site-1', [
        { slug: 'p1', kind: 'article', judgments: [], links: [] },
        { slug: 'p2', kind: 'article', judgments: [], links: [] }
      ]);
      writePage(repo, 'peer-9', 'q1', 'article', 'peer keeps field notes.\n');
      writeWeaveManifest(repo, 'peer-9', [{ slug: 'q1', kind: 'article', judgments: [], links: [] }]);
      const handoff = writeGateHandoff(repo);

      const collect = await runVerifyOnce(repo, handoff);
      expect(collect.code, 'collect: ' + collect.stderr).toBe(1);
      expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');

      const p1Direction = 'Open with the inspector\'s "one visit" story; avoid the Reading-on lead and any questions-list frame';
      const p2Direction = 'Use the ranked checklist shape from the permit file; avoid narrative openings';
      writeVerdict(repo, 'findings', [{
        finding: 'same opening framing',
        pages: [
          { site_id: 'site-1', slug: 'p1', passage: 'site-1 keeps field notes', direction: p1Direction },
          { site_id: 'site-1', slug: 'p2', passage: 'site-1 closes quietly', direction: p2Direction },
          { site_id: 'peer-9', slug: 'q1', passage: 'peer keeps field notes' }
        ]
      }]);
      const r = await runVerifyOnce(repo, handoff);
      expect(r.code, 'route run: ' + r.stderr + r.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;
      expect(repairs.map((e) => e.unit_id).sort()).toEqual(['site-1/p1', 'site-1/p2']);
      const itemOf = (unitId: string): string =>
        (repairs.find((e) => e.unit_id === unitId)!.items as string[])
          .find((i) => i.startsWith('cross_site_copy_review:'))!;
      const p1Item = itemOf('site-1/p1');
      const p2Item = itemOf('site-1/p2');
      expect(p1Item).toContain('site-1 keeps field notes');
      expect(p1Item).toContain(p1Direction);
      expect(p1Item).not.toContain(p2Direction);
      expect(p2Item).toContain('site-1 closes quietly');
      expect(p2Item).toContain(p2Direction);
      expect(p2Item).not.toContain(p1Direction);
      expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);
    });

    // copy-repair-limit: a legacy copy_repairs row is inert. A page named by a
    // new copy finding on a changed body gets a paragraphs repair instead of
    // the old VERIFY_COPY_REPAIR_LIMIT halt, the fail verdict writes no rows,
    // and the rowed ledger still passes the ledger schema.
    test('copy repair ledger rows are inert: recorded page repairs again, no rows written, ledger validates', async () => {
      const repo = makeRepo();
      const repeated = 'This guide is written by one person with no outside staff.';
      twoSiteArticles(repo, repeated);
      // site-1/page-01 carries a row recorded against a different body.
      const legacyRow = {
        slug: 'page-01',
        finding: 'cross_site_sentence_repeat: earlier framing',
        body_sha256: hash('older-body')
      };
      writeLedger(repo, ['site-1', 'site-2'], null, { 'site-1': [legacyRow] });
      for (const siteId of ['site-1', 'site-2']) {
        writeEvidence(repo, siteId, 'page-01');
      }
      const handoff = writeGateHandoff(repo);

      const r = await runVerify(repo, handoff);
      expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
      expect(r.stderr).not.toContain('VERIFY_COPY_REPAIR_LIMIT');
      const repairs = readRepairs(repo).repairs;
      const entry = repairs.find((e) => e.unit_id === 'site-1/page-01');
      expect(entry, 'a repair exists for the recorded page').toBeDefined();
      expect(entry!.kind).toBe('paragraphs');
      expect(repairs.length).toBe(2);

      // The fail verdict with copy findings writes no copy_repairs rows.
      const ledger = JSON.parse(
        fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')
      ) as { sites: { site_id: string; copy_repairs?: unknown[] }[] };
      expect(ledger.sites.find((s) => s.site_id === 'site-1')!.copy_repairs).toEqual([legacyRow]);
      expect(ledger.sites.find((s) => s.site_id === 'site-2')!.copy_repairs).toBeUndefined();

      // The rowed ledger still passes the ledger schema.
      expect(isNetworkLedgerSchemaValid(ledger)).toBe(true);
    });

    test('copy factual passage: a bound passage exempts every sentence', async () => {
      const repo = makeRepo();
      const passage = 'The report records one inspection per month. The schedule covers the whole year.';
      twoSiteArticles(repo, passage);
      writeTopicFacts(repo, ['site-1', 'site-2'].map((siteId) => ({
        site_id: siteId,
        slug: 'page-01',
        page_kind: 'article',
        display_title: 'Page 01',
        facts: [{ ...TOPIC_FACT, excerpt: passage }]
      })));
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', 'article', siteId + ' opening.\n\n' + passage + '\n');
        writeEvidence(repo, siteId, 'page-01', {
          topicBindings: [{ fact_id: TOPIC_FACT.id, passage }]
        });
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
      }
      const result = await runVerify(repo, writeGateHandoff(repo));
      expect(result.code, result.stderr).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
    });

    test('copy short authored repeat: three-word prose routes paragraphs repairs', async () => {
      const repo = makeRepo();
      const repeated = 'Compare written estimates.';
      twoSiteArticles(repo, repeated);
      for (const siteId of ['site-1', 'site-2']) {
        writePage(repo, siteId, 'page-01', 'article', siteId + ' opening.\n\n' + repeated + '\n');
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
      }
      const result = await runVerify(repo, writeGateHandoff(repo));
      expect(result.code, result.stderr).toBe(0);
      const repairs = readRepairs(repo).repairs;
      expect(repairs.length).toBe(2);
      for (const repair of repairs) {
        expect(repair.kind).toBe('paragraphs');
        expect((repair.items as string[]).some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes(repeated))).toBe(true);
      }
    });

    test('copy verdict body binding: middle edits stale affected and read-only peer verdicts', async () => {
      for (const peer of [false, true]) {
        const repo = makeRepo();
        twoSiteArticles(repo, 'unused fixture body');
        if (peer) writeConfig(repo, ['site-1']);
        for (const siteId of ['site-1', 'site-2']) {
          writePage(repo, siteId, 'page-01', 'article', siteId + ' opening.\n\nOriginal middle notes for ' + siteId + '.\n');
          writeEvidence(repo, siteId, 'page-01');
          writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article' }]);
        }
        const handoff = writeGateHandoff(repo);
        const collect = await runVerifyOnce(repo, handoff);
        expect(collect.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
        writeVerdict(repo, 'pass', []);
        const accepted = await runVerifyOnce(repo, handoff);
        expect(accepted.code, accepted.stderr).toBe(0);
        expect(readRepairs(repo).repairs).toEqual([]);

        const changedSite = peer ? 'site-2' : 'site-1';
        writePage(repo, changedSite, 'page-01', 'article', changedSite + ' opening.\n\nRewritten middle copy for ' + changedSite + '.\n');
        writeEvidence(repo, changedSite, 'page-01');
        writeWeaveManifest(repo, changedSite, [{ slug: 'page-01', kind: 'article' }]);
        const stale = await runVerifyOnce(repo, handoff);
        expect(stale.code, stale.stderr).toBe(1);
        expect(stale.stderr).toContain('VERIFY_COPY_VERDICT_STALE');
      }
    });

    test('copy verdict gate: missing or stale verdict refuses acceptance; a bound pass verdict accepts', async () => {
      const repo = makeRepo();
      twoSiteArticles(repo, 'distinct per site');
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 intro.\n\nsite-1 own notes.\n');
      writePage(repo, 'site-2', 'page-01', 'article', 'site-2 intro.\n\nsite-2 own notes.\n');
      for (const siteId of ['site-1', 'site-2']) {
        writeEvidence(repo, siteId, 'page-01');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      }
      const handoff = writeGateHandoff(repo);

      const missing = await runVerifyOnce(repo, handoff);
      expect(missing.code).toBe(1);
      expect(missing.stderr).toContain('VERIFY_COPY_VERDICT_MISSING');
      expect(fs.existsSync(repairsPath(repo))).toBe(false);

      writeVerdict(repo, 'pass', [], '0'.repeat(64));
      const stale = await runVerifyOnce(repo, handoff);
      expect(stale.code).toBe(1);
      expect(stale.stderr).toContain('VERIFY_COPY_VERDICT_STALE');

      writeVerdict(repo, 'pass', []);
      const pass = await runVerifyOnce(repo, handoff);
      expect(pass.code, 'bound pass: ' + pass.stderr + pass.stdout).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);

      // A repaired page stales the bound verdict again.
      writePage(repo, 'site-1', 'page-01', 'article', 'site-1 rewritten.\n\nfresh notes.\n');
      writeEvidence(repo, 'site-1', 'page-01');
      writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
      const staleAfterRepair = await runVerifyOnce(repo, handoff);
      expect(staleAfterRepair.code).toBe(1);
      expect(staleAfterRepair.stderr).toContain('VERIFY_COPY_VERDICT_STALE');
    });
  });
});

test('completed verification with content findings reports DONE execution', async () => {
  const repo = makeRepo();
  writeConfig(repo, ['site-1']);
  writeLedger(repo, ['site-1'], null);
  writeProviders(repo);
  writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }], 'page-01');
  writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
  writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nThe Acme Consortium matters.\n');
  writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
  writeBrief(repo, 'site-1', 'page-02', 'article');
  writeEvidence(repo, 'site-1', 'page-01');
  writeEvidence(repo, 'site-1', 'page-02');
  writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }, { slug: 'page-02', kind: 'article' }]);
  const r = await runVerify(repo, writeGateHandoff(repo));
  expect(r.code, r.stderr).toBe(0);
  expect(readRepairs(repo).repairs).toHaveLength(1);
  expect(readLogFacts(path.join(repo.control, 'verify/verify.log'), null).outcome).toBe('DONE');
});

describe('predeploy dilutor swap on --at content-review (criterion 4)', () => {
  test('F2: dilutor swap repairs a failed replacement while preserving the first outcome', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeDilutors(repo, 'site-1', { 'page-01': [{ url: NEW_A, title: 'Resource' }] });
    const body: string = BODY + '\n' + CLIENT_LINK_MD + '\n\nSee [Resource](' + NEW_A + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', body);
    writeBriefWith(repo, 'site-1', 'page-01', 'article', {
      dilutors: [{ url: OLD_URL, title: 'Resource' }],
      client_url: CLIENT.url, editorial_identity: IDENTITY
    });
    writeEvidence(repo, 'site-1', 'page-01', { ideaIds: ['first'], cycleId: 'cycle-1' });
    writeWeaveManifest(repo, 'site-1', [{
      slug: 'page-01', kind: 'article', links: [
        { kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'body' },
        { kind: 'dilutor', anchor_text: 'Resource', anchor_type: 'dilutor', target_url: NEW_A, position: 'dilutor' }
      ]
    }]);
    const first = {
      idea: { kind: 'dilutor_refresh', idea_id: 'first', replace_url: OLD_URL, candidate_urls: [NEW_A] },
      outcome: { status: 'applied', slugs: ['page-01'], dilutor_url: NEW_A }, planned_slug: null
    };
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1', opened_at: '2026-09-02T00:00:00Z', gate_intent: null,
      sites: [{
        site_id: 'site-1', state: 'open', baseline: 'none', suggestions_sha256: hash('suggestions'),
        ideas: [first, pendingIdea({ kind: 'dilutor_refresh', idea_id: 'second', replace_url: NEW_A, candidate_urls: [NEW_B] })]
      }]
    }]);
    writeChoice(repo, 'site-1', 'cycle-1', 'second', {
      cycle_id: 'cycle-1', idea_id: 'second', candidate_urls: [NEW_B],
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
      dilutor_url: NEW_B, session_id: 'session-2', tool_use_id: 'toolu-2'
    });
    const handoff: string = writeGateHandoff(repo);
    const before = await runVerify(repo, handoff);
    expect(before.code, before.stderr).toBe(0);
    const unit = readRepairs(repo).repairs.find((entry) => entry.unit_id === 'site-1/page-01')!;
    const swapped: string = '\n' + body.replace(NEW_A, NEW_B).trimStart();
    const bodyPath: string = path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md');
    writeFile(bodyPath, swapped);
    writeEvidence(repo, 'site-1', 'page-01', {
      bodyHash: sha256(swapped), judgmentsHash: sha256(swapped), judgments: judgmentsFor(swapped),
      ideaIds: ['first', 'second'], cycleId: 'cycle-1'
    });
    const assembled = await runScript(repo, ASSEMBLE, [repairSpecAbs(repo, unit), bodyPath]);
    expect(assembled.code, assembled.stdout + assembled.stderr).toBe(0);
    const after = await runVerify(repo, handoff);
    expect(after.code, after.stderr).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
      update_cycles: { sites: { ideas: { outcome: { status: string; dilutor_url: string } }[] }[] }[];
    };
    expect(ledger.update_cycles[0].sites[0].ideas[0]).toEqual(first);
    expect(ledger.update_cycles[0].sites[0].ideas[1].outcome).toEqual({ status: 'applied', slugs: ['page-01'], dilutor_url: NEW_B });
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[];
    };
    expect(dilutors.pages.find((page) => page.slug === 'page-01')!.dilutors.map((entry) => entry.url)).toEqual([NEW_B]);
    const finalBody: string = parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'page-01.md'), 'utf8')).body;
    expect(finalBody).toBe(swapped);
  });

  test('dilutor swap repair chain: choice unit -> swap repair on real assemble -> applied outcome, no finalize', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    // The placed URL lives in dilutors.json like every real placement does;
    // the repair brief reads it from there, not the saved brief.
    writeDilutors(repo, 'site-1', { ...ABOUT_DILUTOR, 'page-01': [{ url: OLD_URL, title: 'Old Resource' }] });
    const pageBody = BODY + '\n' + CLIENT_LINK_MD + '\n\nSee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', pageBody);
    // The prep brief carries the old dilutor like a real post-finalize brief,
    // so assembly's swapMap can rewrite it to the chosen URL.
    writeBriefWith(repo, 'site-1', 'page-01', 'article', {
      dilutors: [{ url: OLD_URL, title: 'Old Resource' }],
      client_link: CLIENT,
      client_url: CLIENT.url,
      editorial_identity: IDENTITY
    });
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [
      {
        slug: 'page-01', kind: 'article', links: [
          { kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'body' },
          { kind: 'dilutor', anchor_text: 'Old Resource', anchor_type: 'dilutor', target_url: OLD_URL, position: 'dilutor' }
        ]
      }
    ]);
    // The opener's entry: never-deployed baseline form, pending
    // dilutor_refresh, no choice file yet.
    const entry = {
      site_id: 'site-1',
      state: 'open',
      suggestions_sha256: hash('suggestions-site-1'),
      baseline: 'none',
      ideas: [pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] })]
    };
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [entry],
      gate_intent: null
    }]);
    const handoff = writeGateHandoff(repo);

    // Pass 1: no valid choice file -> the dilutor_choice repair unit is the
    // only finding.
    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'verify pass 1: ' + v1.stderr + v1.stdout).toBe(0);
    const repairs1 = readRepairs(repo).repairs;
    expect(repairs1.length).toBe(1);
    const choiceUnit = repairs1[0];
    expect(choiceUnit.unit_type).toBe('dilutor_choice');
    expect(choiceUnit.kind).toBe('links');
    expect((choiceUnit.items as string[]).some((item) => item.startsWith('dilutor_choice_stale:'))).toBe(true);

    // The choice worker writes the choice file judged on the pre-swap body.
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-d1',
      candidate_urls: [NEW_A, NEW_B],
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
      dilutor_url: NEW_A,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });

    // Pass 2: valid choice -> page repair for the swap; the repair brief
    // carries the idea projected as applied so assembly runs its swap path.
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'verify pass 2: ' + v2.stderr + v2.stdout).toBe(0);
    const repairs2 = readRepairs(repo).repairs;
    const swapUnit = repairs2.find((e) => e.unit_id === 'site-1/page-01');
    expect(swapUnit, JSON.stringify(repairs2.map((e) => e.unit_id))).toBeDefined();
    expect(swapUnit!.kind).toBe('links');
    expect((swapUnit!.items as string[]).some((item) => item === 'dilutor_swap_pending: ' + OLD_URL + ' -> ' + NEW_A)).toBe(true);
    const swapBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, swapUnit!), 'utf8')) as {
      update: {
        bound_body_sha256: string;
        ideas: { idea: { idea_id: string }; outcome: { status: string; slugs?: string[]; dilutor_url?: string } }[];
        sources: { slug: string; body: string }[];
      };
    };
    const projected = swapBrief.update.ideas.find((i) => i.idea.idea_id === 'idea-d1')!;
    expect(projected.outcome.status).toBe('applied');
    expect(projected.outcome.dilutor_url).toBe(NEW_A);
    expect(projected.outcome.slugs).toEqual(['page-01']);
    expect(swapBrief.update.bound_body_sha256).toBe(pageHash(repo, 'site-1', 'page-01'));
    expect(swapBrief.update.sources[0].body).toContain(OLD_URL);

    // The swap repair writes the fully-swapped body (no injection: the swap
    // path keeps the live client link) and evidence that evidences the idea.
    // The final body hash covers '\n' + body.trimStart() exactly as the swap
    // path computes it.
    const sessionBody = pageBody.replace(OLD_URL, NEW_A).replace('Old Resource', 'New Resource');
    const expectedFinal = '\n' + sessionBody.trimStart();
    writeFile(path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md'), sessionBody);
    writeEvidence(repo, 'site-1', 'page-01', {
      bodyHash: sha256(expectedFinal),
      judgmentsHash: sha256(expectedFinal),
      judgments: judgmentsFor(expectedFinal),
      ideaIds: ['idea-d1'],
      cycleId: 'cycle-1'
    });

    const asm = await runScript(repo, ASSEMBLE, [repairSpecAbs(repo, swapUnit!), path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md')]);
    expect(asm.code, 'assemble: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK page-01');
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      placed_dilutor_urls: { page_slug: string; url: string }[];
      pages: { slug: string; links: { target_url: string }[] }[];
    };
    const row = manifest.pages.find((page) => page.slug === 'page-01')!;
    expect(row.links.some((link) => link.target_url === NEW_A)).toBe(true);
    expect(row.links.every((link) => link.target_url !== OLD_URL)).toBe(true);
    expect(manifest.placed_dilutor_urls.some((placed) => placed.page_slug === 'page-01' && placed.url === NEW_A)).toBe(true);

    // Pass 3: verify records the applied outcome, writes the dilutors.json
    // swap, and reports an empty repair envelope.
    const v3 = await runVerify(repo, handoff);
    expect(v3.code, 'verify pass 3: ' + v3.stderr + v3.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);

    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
      update_cycles: { sites: { site_id: string; ideas: { idea: { idea_id: string }; outcome: { status: string; slugs?: string[]; dilutor_url?: string } }[] }[] }[];
    };
    const outcome = ledger.update_cycles[0].sites[0].ideas[0].outcome;
    expect(outcome.status).toBe('applied');
    expect(outcome.slugs).toEqual(['page-01']);
    expect(outcome.dilutor_url).toBe(NEW_A);

    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[];
    };
    expect(dilutors.pages.some((page) => page.slug === 'page-01' && page.dilutors.some((d) => d.url === NEW_A))).toBe(true);

    const finalBody = parseMarkdownDocument(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'page-01.md'), 'utf8')).body;
    expect(finalBody).toContain(NEW_A);
    expect(finalBody).not.toContain(OLD_URL);
    expect(bodyLinks(finalBody).filter((link) => link.target_url === NEW_A).length).toBe(1);
  });
});

// home-display sidecar (home-display-copy): verify checks each field with the
// content lane's proper-noun and claim rule, emits a display-kind repair when
// a field fails, and leaves sites without the file byte-identical.
describe('home-display', () => {
  // Tucson dossier matching the fixture's site target_city.
  const DISPLAY_GEO = {
    target_city: 'Tucson',
    providers: [{
      name: 'Client Co',
      website: { value: 'https://client.example/', source_url: 'https://dossier.example/client', observed_at: '2026-09-01' },
      city: { value: 'Tucson', source_url: 'https://dossier.example/client-city', observed_at: '2026-09-01' },
      google_rating: { value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' },
      google_review_count: null,
      google_business_profile: null,
      facts: [{ claim: 'Serves Tucson homes since 2019', source_url: 'https://dossier.example/client-fact', observed_at: '2026-09-01' }]
    }],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      label: 'top rated',
      order: ['Client Co'],
      evidence: [{ provider: 'Client Co', value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' }]
    }
  };

  const RATING_BINDING = {
    claim: 'rated 4.9',
    provider: 'Client Co',
    dossier_ref: { kind: 'google_rating', key: 'google_rating' },
    source_url: 'https://dossier.example/client-rating',
    observed_at: '2026-09-01'
  };

  function writeDisplay(repo: RepoFixture, siteId: string, value: unknown): void {
    writeJson(path.join(contentDir(repo, siteId), 'home-display.json'), value);
  }

  function passSite(repo: RepoFixture): void {
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo, [DISPLAY_GEO]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
  }

  test('a sourced valid sidecar emits no display finding and writes only it under 04-content', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Plain help for Tucson homes', claims: [] },
      lines: [{ text: 'Rated 4.9 by Tucson reviewers', claims: [RATING_BINDING] }]
    });
    const handoff = writeGateHandoff(repo);
    const before = fs.readdirSync(contentDir(repo, 'site-1')).sort();
    const bytes = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'home-display.json'));
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
    expect(fs.readdirSync(contentDir(repo, 'site-1')).sort()).toEqual(before);
    expect(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'home-display.json'))).toEqual(bytes);
  });

  test('an unknown proper noun in the headline emits a display-kind repair naming the field and term', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Trust Acme Consolidated for care', claims: [] },
      lines: []
    });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/home-display');
    expect(entry.kind).toBe('display');
    expect(entry.path).toBe('site-1/04-content/home-display.json');
    expect((entry.items as string[]).some((item) =>
      item.startsWith('unknown_proper_noun:') && item.includes('headline') && item.includes('Acme Consolidated')
    )).toBe(true);
    const spec = repairSpecAbs(repo, entry);
    expect(fs.existsSync(spec), 'display repair brief written at spec_path').toBe(true);
    const brief = JSON.parse(fs.readFileSync(spec, 'utf8')) as Record<string, unknown>;
    expect(brief.site_id).toBe('site-1');
    expect(brief.provider_context).not.toBeNull();
    expect(Array.isArray(brief.proper_noun_allowlist)).toBe(true);
  });

  test('a printed dossier number with no binding emits claim_binding_missing on the field', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Plain help for Tucson homes', claims: [] },
      lines: [{ text: 'Rated 4.9 by local reviewers', claims: [] }]
    });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs[0];
    expect(entry.kind).toBe('display');
    expect((entry.items as string[]).some((item) =>
      item.startsWith('claim_binding_missing:') && item.includes('lines[0]')
    )).toBe(true);
  });

  test('a binding whose fact the dossier does not know emits claim_binding_unknown_fact', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Plain help for Tucson homes', claims: [] },
      lines: [{
        text: 'Serving Tucson for 2019 years',
        claims: [{
          claim: 'serving since 2019',
          provider: 'Client Co',
          dossier_ref: { kind: 'fact', key: 'Invented fact no dossier carries' },
          source_url: 'https://dossier.example/client-fact',
          observed_at: '2026-09-01'
        }]
      }]
    });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs[0];
    expect(entry.kind).toBe('display');
    expect((entry.items as string[]).some((item) => item.startsWith('claim_binding_unknown_fact:'))).toBe(true);
  });

  test('a malformed sidecar emits home_display_invalid', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeDisplay(repo, 'site-1', { schema_version: 2, headline: { text: 'x', claims: [] }, lines: [] });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs[0];
    expect(entry.kind).toBe('display');
    expect((entry.items as string[]).some((item) => item.startsWith('home_display_invalid:'))).toBe(true);
  });

  test('a site with no sidecar verifies exactly as before and ignores other JSON under 04-content', async () => {
    const repo = makeRepo();
    passSite(repo);
    writeJson(path.join(contentDir(repo, 'site-1'), 'unrelated.json'), { note: 'not part of the lane' });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  // page-noun-builder criterion 3 (review-B F2): the display check admits
  // the home page's dilutor title runs, matching-URL citation publishers,
  // and the site/network region names — the same records the page readers
  // use — and the display repair brief carries the same rebuilt allowlist.
  test('display check and repair brief share the page readers\' new allowlist inputs', async () => {
    const repo = makeRepo();
    passSite(repo);
    const kffUrl = 'https://kffhealthnews.org/story-1';
    writeDilutors(repo, 'site-1', {
      home: [{ url: kffUrl, title: 'Cleveland Clinic Treatment Guide' }],
      'page-01': [{ url: 'https://nih.gov/page-01', title: 'NIH Story Page' }]
    });
    writeJson(path.join(repo.artifact, '00-network/citations.json'), {
      _schema_version: '1.0.0',
      citations: [
        { url: kffUrl, title: 'KFF Story', publisher: 'KFF Health News', source_url: kffUrl, observed_at: '2026-09-01' },
        { url: 'https://nih.gov/page-01', title: 'NIH Story Page', publisher: 'Sibling Publisher House', source_url: 'https://nih.gov/page-01', observed_at: '2026-09-01' }
      ]
    });
    // Leg 1: a field naming the new inputs passes the display check.
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Cleveland Clinic notes for Tucson homes', claims: [] },
      lines: [{ text: 'KFF Health News covers Albuquerque care', claims: [] }]
    });
    let handoff = writeGateHandoff(repo);
    let r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
    // Leg 2: a publisher recorded for a non-home dilutor is rejected, and
    // the written display repair brief carries the same rebuilt allowlist.
    writeDisplay(repo, 'site-1', {
      schema_version: 1,
      headline: { text: 'Sibling Publisher House reports', claims: [] },
      lines: []
    });
    handoff = writeGateHandoff(repo);
    r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.kind === 'display')!;
    expect(entry).toBeDefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as { proper_noun_allowlist: string[] };
    for (const name of ['Cleveland Clinic', 'KFF Health News', 'Albuquerque', 'AZ']) {
      expect(brief.proper_noun_allowlist).toContain(name);
    }
    expect(brief.proper_noun_allowlist).not.toContain('Sibling Publisher House');
  });
});

// topic-facts-writing criteria 1/2/3/8: verify's checkPage reruns the shared
// binding check against 00-network/topic-facts.json, joins the supplied
// publishers on the page allowlist, and every topic-page repair brief
// carries the facts plus the evidence's bindings.
const CDC = 'Centers for Disease Control and Prevention';
const TOPIC_FACT = {
  id: '0123456789abcdef',
  excerpt: 'Falls are the leading cause of injury for adults 65 and older.',
  source_url: 'https://www.cdc.gov/falls/',
  publisher: CDC,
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

function writeTopicBrief(repo: RepoFixture, slug: string, withFacts: boolean): void {
  writeJson(path.join(contentDir(repo, 'site-1'), 'briefs', slug + '.json'), {
    _schema_version: '1.0.0',
    site_id: 'site-1',
    slug,
    page_kind: 'article',
    url_path: '/' + slug,
    title: slug,
    schema_payload_path: '02-schema/schema.json',
    dilutors: [],
    proper_noun_allowlist: [],
    provider_context: null,
    editorial_identity: IDENTITY,
    ...(withFacts ? { topic_facts: [TOPIC_FACT] } : {}),
  });
}

describe('topic-facts verify', () => {
  test('a binding naming an unsupplied fact id maps to a links repair carrying topic_facts and topic_bindings', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [TOPIC_FACT] }]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'falls-info' }]);
    writePage(repo, 'site-1', 'falls-info', 'article', BODY);
    writeTopicBrief(repo, 'falls-info', true);
    writeEvidence(repo, 'site-1', 'falls-info', {
      topicBindings: [{ fact_id: '9999999999999999', passage: 'intro paragraph one.' }],
    });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'falls-info', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/falls-info');
    expect(entry.kind).toBe('links');
    expect((entry.items as string[]).some((item) => item.startsWith('topic_binding_unknown_fact:'))).toBe(true);
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.topic_facts, 'copy path rides the prep brief').toEqual([TOPIC_FACT]);
    expect(brief.topic_bindings, 'repair brief attaches the evidence bindings').toEqual([{ fact_id: '9999999999999999', passage: 'intro paragraph one.' }]);
  });

  test('a bound passage absent from the body maps to a links repair; the rebuilt brief reloads facts and bindings', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [TOPIC_FACT] }]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'falls-info' }]);
    writePage(repo, 'site-1', 'falls-info', 'article', BODY);
    // No briefs/<slug>.json: the reconstruction branch rebuilds the brief.
    writeEvidence(repo, 'site-1', 'falls-info', {
      topicBindings: [{ fact_id: TOPIC_FACT.id, passage: 'Falls never happen in Summit.' }],
    });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'falls-info', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.kind).toBe('links');
    expect((entry.items as string[]).some((item) => item.startsWith('topic_binding_passage_absent:'))).toBe(true);
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry), 'utf8')) as Record<string, unknown>;
    expect(brief.topic_facts, 'reconstruction reloads 00-network facts').toEqual([TOPIC_FACT]);
    expect(brief.topic_bindings).toEqual([{ fact_id: TOPIC_FACT.id, passage: 'Falls never happen in Summit.' }]);
  });

  test('a present non-array topic_bindings is schema-invalid evidence', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [TOPIC_FACT] }]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'falls-info' }]);
    writePage(repo, 'site-1', 'falls-info', 'article', BODY);
    writeEvidence(repo, 'site-1', 'falls-info', { topicBindings: 'stale' });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'falls-info', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs[0];
    expect((entry.items as string[]).some((item) => item.startsWith('evidence_missing:'))).toBe(true);
  });

  test('the supplied publisher unlisted passes verify; an unsupplied name still fails unknown_proper_noun', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [TOPIC_FACT] }]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'falls-info' }, { slug: 'other-page' }]);
    writePage(repo, 'site-1', 'falls-info', 'article', BODY + '\nThe ' + CDC + ' reports that falls are the leading cause of injury for adults 65 and older.\n');
    writePage(repo, 'site-1', 'other-page', 'article', BODY + '\nDr. John Smith reviewed the page.\n');
    writeTopicBrief(repo, 'falls-info', true);
    writeEvidence(repo, 'site-1', 'falls-info');
    writeEvidence(repo, 'site-1', 'other-page');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'falls-info', kind: 'article' }, { slug: 'other-page', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/other-page');
    expect((entry.items as string[]).some((item) => item.startsWith('unknown_proper_noun:'))).toBe(true);
  });

  // excerpt-allowlist-names criterion 3 (verify leg): a page whose body
  // repeats the brands printed inside its own sourced excerpt clears the
  // proper-noun scan from the one rebuilt allowlist, while an unsourced
  // two-word name still maps to a paragraphs repair.
  const FILLER_FACT = {
    id: 'fedcba9876543210',
    excerpt: 'There are many different brands of lip fillers, including Juvederm®, Restylane® and Perlane®.',
    source_url: 'https://www.cdc.gov/falls/',
    publisher: 'Publisher Weekly',
    observed_at: '2026-10-23T00:00:00Z',
    capture_sha256: 'b'.repeat(64),
  };

  function writeFillerRepo(body: string): { repo: RepoFixture; handoff: string } {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeTopicFacts(repo, [{ site_id: 'site-1', slug: 'falls-info', page_kind: 'article', display_title: 'Falls Info', facts: [FILLER_FACT] }]);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'falls-info' }]);
    writePage(repo, 'site-1', 'falls-info', 'article', body);
    writeTopicBrief(repo, 'falls-info', true);
    // Prep would embed this page's own facts in the brief; writeTopicBrief
    // hardcodes TOPIC_FACT, so the brief is corrected to FILLER_FACT the way
    // real prep writes it. Verify's scan reads 00-network either way.
    const briefPath = path.join(contentDir(repo, 'site-1'), 'briefs', 'falls-info.json');
    writeJson(briefPath, { ...(JSON.parse(fs.readFileSync(briefPath, 'utf8')) as Record<string, unknown>), topic_facts: [FILLER_FACT] });
    writeEvidence(repo, 'site-1', 'falls-info');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'falls-info', kind: 'article' }]);
    return { repo, handoff: writeGateHandoff(repo) };
  }

  test('a page repeating its excerpt brands produces no unknown_proper_noun finding', async () => {
    const { repo, handoff } = writeFillerRepo(BODY + '\nJuvederm, Restylane and Perlane are compared by licensed injectors.\n');
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    const flagged = envelope.repairs.filter((entry) =>
      (entry.items as string[]).some((item) => item.startsWith('unknown_proper_noun:')));
    expect(flagged, JSON.stringify(envelope.repairs)).toEqual([]);
  });

  test('the same page naming an unsourced two-word name maps to unknown_proper_noun', async () => {
    const { repo, handoff } = writeFillerRepo(BODY + '\nJuvederm, Restylane and Perlane are compared by licensed injectors.\n\nInvented Health Group reviewed the fillers.\n');
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    const entry = envelope.repairs.find((e) =>
      (e.items as string[]).some((item) => item.startsWith('unknown_proper_noun:')));
    expect(entry, 'a repair carries the unknown noun').not.toBeUndefined();
    expect((entry!.items as string[]).some((item) => item.includes('Invented Health Group'))).toBe(true);
  });
});

// editorial-direction criterion 3: a paragraphs repair input for a page
// carries that page's direction slice and the persona voice fields verbatim
// from the brief verify copied.
describe('paragraphs repair carries the page direction', () => {
  // page-brief-construction: a saved brief is a snapshot. Fields the one
  // construction no longer writes never reach the repair brief, which still
  // validates under the kept schema keys it does carry.
  test('a repair for a contact page drops fields the construction does not write and still validates', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'contact' }], 'contact');
    writePage(repo, 'site-1', 'contact', 'contact', BODY + '\nThe Acme Consortium matters.\n');
    writeBriefWith(repo, 'site-1', 'contact', 'contact', {
      contact_form_fact: 'The page renders a contact form whose messages are not delivered.',
      bogus_planner_field: true
    });
    writeEvidence(repo, 'site-1', 'contact');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'contact', kind: 'contact' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    const entry = envelope.repairs.find((e) => e.unit_id === 'site-1/contact');
    expect(entry, 'a repair entry for the contact page exists').not.toBeUndefined();
    const spec = repairSpecAbs(repo, entry!);
    const repairBrief = JSON.parse(fs.readFileSync(spec, 'utf8')) as Record<string, unknown>;
    expect('contact_form_fact' in repairBrief, 'dropped field stays out').toBe(false);
    expect('bogus_planner_field' in repairBrief, 'unknown stored field stays out').toBe(false);
    expect(validateBriefSchema(repairBrief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  // form-topic-silence criterion 1: repairBrief spreads the stored prep
  // brief, so a pre-removal contact brief that still carries
  // contact_form_fact survives into the repair spec and validates under the
  // kept optional schema key.
  test('repair spec carries the direction file and persona voice fields, not the saved brief copies', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', BODY + '\nThe Acme Consortium matters.\n');
    // The saved brief's direction slice is stale by construction; the repair
    // brief must read the current direction file, not the snapshot.
    writeBriefWith(repo, 'site-1', 'page-01', 'article', { direction: briefDirection('stale-slice') });
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const direction = defaultDirection('site-1', ['article'], {
      reader_purpose: 'A fresh reader purpose from the current direction file.'
    });
    writeDirection(repo.artifact, 'site-1', direction);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    const entry = envelope.repairs.find((e) => e.unit_id === 'site-1/page-01');
    expect(entry, 'a paragraphs repair entry exists').not.toBeUndefined();
    expect(entry!.kind).toBe('paragraphs');
    const spec = repairSpecAbs(repo, entry!);
    const repairBrief = JSON.parse(fs.readFileSync(spec, 'utf8')) as Record<string, unknown>;
    expect(repairBrief.direction, 'repair brief direction from the current file').toEqual({
      reader_purpose: direction.reader_purpose,
      required_facts: direction.required_facts,
      section_intents: direction.section_intents.article
    });
    expect(repairBrief.tone_of_voice).toBe(BRIEF_VOICE.tone_of_voice);
    expect(repairBrief.temperament).toBe(BRIEF_VOICE.temperament);
    expect(repairBrief.writing_instructions).toBe(BRIEF_VOICE.writing_instructions);
    expect(repairBrief.voice_seed).toEqual(BRIEF_VOICE.voice_seed);
  });
});

// dilutor overlap (brief done-criteria 6-7): after the per-site loop and its
// dilutor applies, a clean run whose saved dilutors.json files put one URL on
// more than three sites halts DILUTOR_SITE_OVERLAP unless every never-deployed
// non-keeper holds a pending repair idea; deployed-only overlap logs and
// passes; the rebalance opener's idea drives the existing swap repair chain
// until the carrier count drops to the cap.
describe('dilutor overlap', () => {
  const U_OVER = 'https://shared.example/over';
  const SWAP_NEW = 'https://new.example/swap';

  // A full-content affected site on one page. linkUrl embeds the site id in
  // the link sentence so cross-site copy-repeat never flags the carriers;
  // the prep brief carries the dilutor like a real post-finalize brief, so
  // assembly's swap path rewrites it to the chosen URL.
  function contentSite(repo: RepoFixture, siteId: string, linkUrl: string | null): void {
    writeLinkPlan(repo, siteId, 'home', [{ slug: 'page-01' }], 'page-01');
    const linkLine = linkUrl === null ? '' : '\nSee [Shared ' + siteId + '](' + linkUrl + ') on ' + siteId + '.\n';
    writePage(repo, siteId, 'page-01', 'article', siteLinkedBody(siteId, 'page-01') + linkLine);
    writeBriefWith(repo, siteId, 'page-01', 'article', linkUrl === null ? {} : {
      dilutors: [{ url: linkUrl, title: 'Shared ' + siteId }]
    });
    writeEvidence(repo, siteId, 'page-01');
    writeWeaveManifest(repo, siteId, [{
      slug: 'page-01',
      kind: 'article',
      links: [
        { kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'body' },
        ...(linkUrl === null ? [] : [{ kind: 'dilutor', anchor_text: 'Shared ' + siteId, anchor_type: 'dilutor', target_url: linkUrl, position: 'dilutor' }])
      ]
    }]);
  }

  const U_ENTRY = { url: U_OVER, title: 'Shared' };

  function openEntry(siteId: string, ideas: Record<string, unknown>[]): Record<string, unknown> {
    return { site_id: siteId, state: 'open', suggestions_sha256: hash('suggestions-' + siteId), baseline: 'none', ideas };
  }

  function deployedEntry(repo: RepoFixture, siteIds: string[]): void {
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as Record<string, unknown>;
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      // recorded-fit-pages: merge, not replace — the plan marker must survive
      // for the opener fit binding (plan D9).
      phase_log: [PLAN_COMPLETED_ENTRY, ...siteIds.map((id) => ({
        site_id: id,
        phase: '09-deploy',
        status: 'completed',
        started_at: '2026-09-01T00:00:00Z',
        completed_at: '2026-09-01T00:00:00Z',
        input_hash: hash('in-' + id),
        output_hash: hash('out-' + id),
        deliverables: [],
        error: null
      }))]
    });
  }

  function verifyLog(repo: RepoFixture): string {
    const file = path.join(repo.control, 'verify', 'verify.log');
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  }

  test('criterion 6: a clean run halts VERIFY_DILUTOR_SITE_OVERLAP for affected and peer never-deployed non-keepers, naming carriers and the remedy', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3', 'site-4', 'site-5']);
    // site-1..4 hold open no-baseline entries (affected); site-5 is a peer.
    // site-4's rejected idea for the same URL flips the remedy to widen-fit.
    writeLedger(repo, ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'], [{
      cycle_id: 'rebalance-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        openEntry('site-1', []),
        openEntry('site-2', []),
        openEntry('site-3', []),
        openEntry('site-4', [{
          idea: { kind: 'dilutor_refresh', idea_id: 'site-dilutor-old', replace_url: U_OVER, candidate_urls: [NEW_A] },
          outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'chose null' },
          planned_slug: null
        }])
      ],
      gate_intent: null
    }]);
    writeProviders(repo);
    for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
      contentSite(repo, siteId, U_OVER);
      writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
    }
    // The peer non-keeper: a saved dilutors.json on a compared peer, so it
    // also holds the manifest row and page the comparison requires.
    writePage(repo, 'site-5', 'page-01', 'article', 'site-5 page-01 text stands alone.\n');
    writeWeaveManifest(repo, 'site-5', [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
    writeDilutors(repo, 'site-5', { 'page-01': [U_ENTRY] });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'stderr: ' + r.stderr).toBe(1);
    expect(r.stderr).toContain('VERIFY_DILUTOR_SITE_OVERLAP');
    expect(r.stderr).toContain(U_OVER);
    expect(r.stderr).toContain('site-4');
    expect(r.stderr).toContain('site-5');
    expect(r.stderr).toContain('rebalance-dilutors.ts');
    expect(r.stderr).toContain('widen fit');
    const sidecar = fs.readFileSync(path.join(repo.control, 'verify', 'verify.log') + '.facts.yaml', 'utf8');
    expect(sidecar).toContain('result: FAILED');
    expect(sidecar).toContain('halt: VERIFY_DILUTOR_SITE_OVERLAP');
    const log = verifyLog(repo);
    expect(log.startsWith('---')).toBe(false);
    expect(log).toContain('halt_detail: VERIFY_DILUTOR_SITE_OVERLAP');
    expect(log).toContain('dilutor_overlap: ' + U_OVER);
    expect(log).toContain('non-keepers site-4 site-5');
  });

  test('criterion 6: pending repair ideas let the run reach the existing update findings instead of the halt', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, [{
      cycle_id: 'rebalance-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: siteIds.map((id) => openEntry(id,
        ['site-4', 'site-5'].includes(id)
          ? [pendingIdea({ kind: 'dilutor_refresh', idea_id: 'site-dilutor-' + id, replace_url: U_OVER, candidate_urls: [SWAP_NEW] })]
          : []
      )),
      gate_intent: null
    }]);
    writeProviders(repo);
    for (const siteId of siteIds) {
      contentSite(repo, siteId, U_OVER);
      writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'stderr: ' + r.stderr).toBe(0);
    expect(r.stderr).not.toContain('DILUTOR_SITE_OVERLAP');
    const repairs = readRepairs(repo).repairs;
    expect(repairs.some((entry) => String(entry.unit_id).includes('dilutor-choice'))).toBe(true);
    expect(verifyLog(repo)).toContain('dilutor_overlap: ' + U_OVER);
  });

  test('criterion 6: an over-cap URL on deployed sites only passes and still logs the dilutor_overlap line', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, null);
    deployedEntry(repo, ['site-1', 'site-2', 'site-3', 'site-4']);
    writeProviders(repo);
    for (const siteId of siteIds) {
      contentSite(repo, siteId, U_OVER);
    }
    for (const siteId of ['site-1', 'site-2', 'site-3', 'site-4']) {
      writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
    }
    // site-5 has no dilutors.json at all: a site without the file carries nothing.
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'stderr: ' + r.stderr).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
    const log = verifyLog(repo);
    expect(log).toContain('dilutor_overlap: ' + U_OVER);
    expect(log).toContain('non-keepers site-4');
  });

  test('criterion 6: findings run first, so an over-cap network with a page finding emits repairs and never halts', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, null);
    writeProviders(repo);
    for (const siteId of siteIds) {
      contentSite(repo, siteId, U_OVER);
      writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
    }
    // A deliberate content finding on site-1 keeps buckets non-empty.
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01') + '\nThe Acme Consortium matters.\n');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'stderr: ' + r.stderr).toBe(0);
    expect(r.stderr).not.toContain('DILUTOR_SITE_OVERLAP');
    expect(readRepairs(repo).repairs.length).toBeGreaterThan(0);
    expect(verifyLog(repo)).toContain('dilutor_overlap: ' + U_OVER);
  });

  // criterion 7: the rebalance opener's idea drives the existing choice ->
  // swap repair -> applied chain until the URL drops to the cap and the halt
  // clears.
  test('criterion 7: rebalance idea, hand-written choice, real swap assembly, applied outcome, no overlap halt', async () => {
    const repo = makeRepo();
    const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
    writeConfig(repo, siteIds);
    writeLedger(repo, siteIds, null);
    writeProviders(repo);
    for (const siteId of siteIds) {
      // The default chrome selects /topics and /about, so the explicit
      // sitemap (needed for the eligibility binding) keeps those roots.
      writeSitemap(repo, siteId, 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
        { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
        { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
      ]);
      contentSite(repo, siteId, U_OVER);
      writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
    }
    // The fit binding the opener asserts: every sitemap page gets a row;
    // site-4's citing page is eligible for the replacement candidate.
    writeJson(path.join(repo.artifact, '00-network', 'citations.json'), [
      { url: U_OVER, title: 'Shared' },
      { url: SWAP_NEW, title: 'Swap' },
      { url: NEW_A, title: 'A' }
    ]);
    const configRaw = JSON.parse(fs.readFileSync(path.join(repo.control, 'satellite-network-config.json'), 'utf8')) as Record<string, unknown>;
    const pagesHashInput = siteIds.map((siteId) => {
      const sitemap = JSON.parse(fs.readFileSync(path.join(repo.artifact, siteId, '03-ia', 'sitemap.json'), 'utf8')) as { pages: { slug: string; display_title: string; page_kind: string }[] };
      return { site_id: siteId, sitemap: { pages: sitemap.pages } };
    });
    writeJson(path.join(repo.artifact, '00-network', 'dilutor-eligibility.json'), {
      schema_version: '1.0.0',
      network_id: NETWORK_ID,
      generated_at: '2026-09-01T00:00:00Z',
      binding: {
        config_sha256: configHash(configRaw),
        pages_sha256: pagesHash(pagesHashInput as never),
        citations_sha256: sha256(fs.readFileSync(path.join(repo.artifact, '00-network', 'citations.json')))
      },
      pages: siteIds.flatMap((siteId) => [
        { site_id: siteId, slug: 'home', eligible: [NEW_A] },
        { site_id: siteId, slug: 'topics', eligible: [NEW_A] },
        { site_id: siteId, slug: 'about', eligible: [NEW_A] },
        { site_id: siteId, slug: 'page-01', eligible: siteId === 'site-4' ? [U_OVER, SWAP_NEW] : [U_OVER, NEW_A] }
      ])
    });
    const handoff = writeGateHandoff(repo);

    // The opener writes one pending idea on the never-deployed non-keeper.
    const { main: rebalanceMain } = await import('../scripts/rebalance-dilutors');
    const opened = await runMain(rebalanceMain, [NETWORK_ID], { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
    expect(opened.code, opened.stderr).toBe(0);
    const ledgerAfterOpen = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
      update_cycles: { cycle_id: string; sites: { site_id: string; ideas: { idea: { idea_id: string; replace_url: string; candidate_urls: string[] }; outcome: { status: string } }[] }[] }[]
    };
    const cycle = ledgerAfterOpen.update_cycles[0];
    const site4 = cycle.sites.find((site) => site.site_id === 'site-4')!;
    expect(site4.ideas.length).toBe(1);
    const idea = site4.ideas[0].idea;
    expect(idea.replace_url).toBe(U_OVER);
    expect(idea.candidate_urls).toEqual([SWAP_NEW]);

    // Pass 1: no choice file -> the dilutor_choice repair unit is the only
    // finding, and the pending idea shields the run from the overlap halt.
    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'verify pass 1: ' + v1.stderr + v1.stdout).toBe(0);
    const repairs1 = readRepairs(repo).repairs;
    expect(repairs1.some((entry) => entry.unit_type === 'dilutor_choice')).toBe(true);
    expect(v1.stderr).not.toContain('DILUTOR_SITE_OVERLAP');

    // The choice worker records the swap target for site-4/page-01.
    writeChoice(repo, 'site-4', cycle.cycle_id, idea.idea_id, {
      cycle_id: cycle.cycle_id,
      idea_id: idea.idea_id,
      candidate_urls: idea.candidate_urls,
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-4', 'page-01') }],
      dilutor_url: SWAP_NEW,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });

    // Pass 2: page repair for the pending swap.
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'verify pass 2: ' + v2.stderr + v2.stdout).toBe(0);
    const repairs2 = readRepairs(repo).repairs;
    const swapUnit = repairs2.find((entry) => entry.unit_id === 'site-4/page-01');
    expect(swapUnit, JSON.stringify(repairs2.map((entry) => entry.unit_id))).toBeDefined();
    expect((swapUnit!.items as string[]).some((item) => item.startsWith('dilutor_swap_pending: ' + U_OVER + ' -> ' + SWAP_NEW))).toBe(true);

    // The swap repair body replaces the URL and renames the anchor; the
    // evidence binds the assembled body's hashes as the chain test does.
    const preBody = fs.readFileSync(path.join(contentDir(repo, 'site-4'), 'pages', 'page-01.md'), 'utf8');
    const sessionBody = parseMarkdownDocument(preBody).body
      .replace(U_OVER, SWAP_NEW)
      .replace('Shared site-4', 'Swapped Resource');
    const expectedFinal = '\n' + sessionBody.trimStart();
    writeFile(path.join(contentDir(repo, 'site-4'), 'bodies', 'page-01.body.md'), sessionBody);
    writeEvidence(repo, 'site-4', 'page-01', {
      bodyHash: sha256(expectedFinal),
      judgmentsHash: sha256(expectedFinal),
      judgments: judgmentsFor(expectedFinal),
      ideaIds: [idea.idea_id],
      cycleId: cycle.cycle_id
    });
    const asm = await runScript(repo, ASSEMBLE, [repairSpecAbs(repo, swapUnit!), path.join(contentDir(repo, 'site-4'), 'bodies', 'page-01.body.md')]);
    expect(asm.code, 'assemble: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK page-01');

    // Pass 3: the swap applied, site-4 dropped the URL (three carriers left),
    // no overlap halt and no repairs.
    const v3 = await runVerify(repo, handoff);
    expect(v3.code, 'verify pass 3: ' + v3.stderr + v3.stdout).toBe(0);
    expect(v3.stderr).not.toContain('DILUTOR_SITE_OVERLAP');
    expect(readRepairs(repo).repairs).toEqual([]);
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
      update_cycles: { sites: { site_id: string; ideas: { outcome: { status: string; slugs?: string[]; dilutor_url?: string | null } }[] }[] }[]
    };
    const outcome = ledger.update_cycles[0].sites.find((site) => site.site_id === 'site-4')!.ideas[0].outcome;
    expect(outcome.status).toBe('applied');
    expect(outcome.dilutor_url).toBe(SWAP_NEW);
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-4'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[]
    };
    const urls = new Set(dilutors.pages.flatMap((page) => page.dilutors.map((d) => d.url)));
    expect(urls.has(U_OVER)).toBe(false);
    expect(urls.has(SWAP_NEW)).toBe(true);
  });

  // dilutor-page-groups criterion 4: through the real finalize-then-verify
  // path the site stays an over-cap carrier while any group of the URL is
  // unresolved and stops being one after every group applies.
  describe('dilutor page groups', () => {
    const NEW_C = 'https://new.example/c';

    interface GroupPageSpec {
      slug: string;
      bodyUrl: string;
      rowUrl: string;
      manifestUrl: string;
    }

    // One affected site whose pages each cite the over-cap URL in
    // dilutors.json; bodies may already link a swapped URL. Client link on
    // page-01 matches the link plan's 'home' placement.
    function groupSite(repo: RepoFixture, siteId: string, specs: GroupPageSpec[]): void {
      writeSitemap(repo, siteId, 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
        { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
        ...specs.map((spec) => ({ url_path: '/' + spec.slug, slug: spec.slug, page_kind: 'article', display_title: spec.slug }))
      ]);
      writeLinkPlan(repo, siteId, 'home', specs.map((spec) => ({ slug: spec.slug })), 'page-01');
      const dilutorRows: Record<string, { url: string; title: string }[]> = {};
      const manifestPages: ManifestPageSpec[] = [];
      for (const spec of specs) {
        const linkLine = '\nSee [Shared](' + spec.bodyUrl + ') on page.\n';
        const body = spec.slug === 'page-01'
          ? siteLinkedBody(siteId, spec.slug) + linkLine
          : siteBody(siteId, spec.slug) + linkLine;
        writePage(repo, siteId, spec.slug, 'article', body);
        writeBrief(repo, siteId, spec.slug, 'article');
        writeEvidence(repo, siteId, spec.slug);
        dilutorRows[spec.slug] = [{ url: spec.rowUrl, title: 'Shared' }];
        manifestPages.push({
          slug: spec.slug,
          kind: 'article',
          links: [
            ...(spec.slug === 'page-01' ? [{ kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'body' }] : []),
            { kind: 'dilutor', anchor_text: 'Shared', anchor_type: 'dilutor', target_url: spec.manifestUrl, position: 'dilutor' }
          ]
        });
      }
      writeDilutors(repo, siteId, dilutorRows);
      writeWeaveManifest(repo, siteId, manifestPages);
    }

    function groupedIdea(ideaId: string, slugs: string[], candidate: string): Record<string, unknown> {
      return { kind: 'dilutor_refresh', idea_id: ideaId, replace_url: U_OVER, candidate_urls: [candidate], slugs };
    }

    function appliedEntry(ideaId: string, slugs: string[], dilutorUrl: string): Record<string, unknown> {
      return {
        idea: groupedIdea(ideaId, slugs, dilutorUrl),
        outcome: { status: 'applied', slugs, dilutor_url: dilutorUrl },
        planned_slug: null
      };
    }

    function carrierRows(repo: RepoFixture, siteId: string): Set<string> {
      const file = JSON.parse(fs.readFileSync(path.join(contentDir(repo, siteId), 'dilutors.json'), 'utf8')) as {
        pages: { dilutors: { url: string }[] }[]
      };
      return new Set(file.pages.flatMap((page) => page.dilutors.map((dilutor) => dilutor.url)));
    }

    function ledgerOutcome(repo: RepoFixture, ideaId: string): Record<string, unknown> {
      const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as {
        update_cycles: { sites: { site_id: string; ideas: { idea: { idea_id: string }; outcome: Record<string, unknown> }[] }[] }[]
      };
      return ledger.update_cycles[ledger.update_cycles.length - 1].sites
        .flatMap((site) => site.ideas)
        .find((entry) => entry.idea.idea_id === ideaId)!.outcome;
    }

    test('criterion 4: the site stays a carrier while a group is unresolved and drains after every group applies', async () => {
      const repo = makeRepo();
      const siteIds = ['site-1', 'site-2', 'site-3', 'site-4'];
      writeConfig(repo, siteIds);
      writeProviders(repo);
      // Four pages cite U_OVER on site-4: g1 already applied, g2 and g4 hold
      // valid choices, g3's choice was judged on a membership outside its
      // group so it stays unresolved.
      writeLedger(repo, siteIds, [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [openEntry('site-4', [
          appliedEntry('idea-g1', ['page-01'], NEW_A),
          pendingIdea(groupedIdea('idea-g2', ['page-02'], NEW_B)),
          pendingIdea(groupedIdea('idea-g3', ['page-03'], NEW_C)),
          pendingIdea(groupedIdea('idea-g4', ['page-04'], NEW_C))
        ])],
        gate_intent: null
      }]);
      groupSite(repo, 'site-4', [
        { slug: 'page-01', bodyUrl: NEW_A, rowUrl: NEW_A, manifestUrl: NEW_A },
        { slug: 'page-02', bodyUrl: NEW_B, rowUrl: U_OVER, manifestUrl: NEW_B },
        { slug: 'page-03', bodyUrl: NEW_C, rowUrl: U_OVER, manifestUrl: NEW_C },
        { slug: 'page-04', bodyUrl: NEW_C, rowUrl: U_OVER, manifestUrl: NEW_C }
      ]);
      for (const siteId of ['site-1', 'site-2', 'site-3']) {
        writePage(repo, siteId, 'page-01', 'article', siteId + ' page-01 text stands alone.\n');
        writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', judgments: [], links: [] }]);
        writeDilutors(repo, siteId, { 'page-01': [U_ENTRY] });
      }
      for (const ideaId of ['idea-g2', 'idea-g3', 'idea-g4']) {
        const judged: { slug: string; body_sha256: string }[] =
          ideaId === 'idea-g3'
            // Judged on page-03 AND page-04 while the idea declares only
            // page-03: membership outside the group makes it stale.
            ? [
              { slug: 'page-03', body_sha256: sha256('stale-judged-p3') },
              { slug: 'page-04', body_sha256: sha256('stale-judged-p4') }
            ]
            : [{ slug: ideaId === 'idea-g2' ? 'page-02' : 'page-04', body_sha256: sha256('orig-' + ideaId) }];
        writeChoice(repo, 'site-4', 'cycle-1', ideaId, {
          cycle_id: 'cycle-1',
          idea_id: ideaId,
          candidate_urls: [ideaId === 'idea-g2' ? NEW_B : NEW_C],
          judged_sources: judged,
          dilutor_url: ideaId === 'idea-g2' ? NEW_B : NEW_C,
          session_id: 'session-1',
          tool_use_id: 'toolu-1'
        });
      }
      writeContentManifest(repo, []);
      const handoff = writeGateHandoff(repo);

      const finalized = await runScript(repo, FINALIZE, [NETWORK_ID]);
      expect(finalized.code, 'finalize: ' + finalized.stderr + finalized.stdout).toBe(0);
      // g2 and g4 applied; g3 stays pending because its judged membership
      // names page-04, which its group does not declare.
      expect(ledgerOutcome(repo, 'idea-g2')).toMatchObject({ status: 'applied', slugs: ['page-02'] });
      expect(ledgerOutcome(repo, 'idea-g4')).toMatchObject({ status: 'applied', slugs: ['page-04'] });
      expect(ledgerOutcome(repo, 'idea-g3')).toMatchObject({ status: 'pending' });
      // The rogue member's row is untouched.
      expect(carrierRows(repo, 'site-4').has(U_OVER)).toBe(true);

      const v1 = await runVerify(repo, handoff);
      expect(v1.code, 'verify pass 1: ' + v1.stderr + v1.stdout).toBe(0);
      // While idea-g3 is unresolved site-4 still carries U_OVER past the cap.
      const log1 = verifyLog(repo);
      expect(log1).toContain('dilutor_overlap: ' + U_OVER);
      expect(log1).toContain('site-4');
      // The stale choice repair brief scopes sources to the declared group.
      const stale = readRepairs(repo).repairs.find((entry) => entry.unit_id === 'site-4/dilutor-choice-cycle-1-idea-g3')!;
      const staleBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, stale), 'utf8')) as {
        update: { sources: { slug: string }[] }
      };
      expect(staleBrief.update.sources.map((source) => source.slug)).toEqual(['page-03']);

      // The re-judged choice names only its group; the swap resolves.
      writeChoice(repo, 'site-4', 'cycle-1', 'idea-g3', {
        cycle_id: 'cycle-1',
        idea_id: 'idea-g3',
        candidate_urls: [NEW_C],
        judged_sources: [{ slug: 'page-03', body_sha256: sha256('orig-idea-g3') }],
        dilutor_url: NEW_C,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      const finalized2 = await runScript(repo, FINALIZE, [NETWORK_ID]);
      expect(finalized2.code, 'finalize 2: ' + finalized2.stderr + finalized2.stdout).toBe(0);
      expect(ledgerOutcome(repo, 'idea-g3')).toMatchObject({ status: 'applied', slugs: ['page-03'] });
      expect(carrierRows(repo, 'site-4').has(U_OVER)).toBe(false);

      const v2 = await runVerify(repo, handoff);
      expect(v2.code, 'verify pass 2: ' + v2.stderr + v2.stdout).toBe(0);
      expect(verifyLog(repo)).not.toContain('dilutor_overlap: ' + U_OVER);
    });

    test('criterion 4: page repair membership and stale-choice sources scope to the declared group', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeProviders(repo);
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [openEntry('site-1', [
          pendingIdea(groupedIdea('idea-g1', ['page-01'], NEW_A)),
          pendingIdea(groupedIdea('idea-g2', ['page-02'], NEW_B)),
          appliedEntry('idea-g3', ['page-02'], NEW_C)
        ])],
        gate_intent: null
      }]);
      groupSite(repo, 'site-1', [
        { slug: 'page-01', bodyUrl: U_OVER, rowUrl: U_OVER, manifestUrl: U_OVER },
        { slug: 'page-02', bodyUrl: U_OVER, rowUrl: U_OVER, manifestUrl: U_OVER }
      ]);
      const handoff = writeGateHandoff(repo);

      const v = await runVerify(repo, handoff);
      expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
      const repairs = readRepairs(repo).repairs;

      // Each pending group's stale-choice repair brief carries only its own
      // member's body.
      for (const [ideaId, slug] of [['idea-g1', 'page-01'], ['idea-g2', 'page-02']] as const) {
        const unit = repairs.find((entry) => entry.unit_id === 'site-1/dilutor-choice-cycle-1-' + ideaId)!;
        const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, unit), 'utf8')) as {
          update: { sources: { slug: string }[] }
        };
        expect(brief.update.sources.map((source) => source.slug), ideaId).toEqual([slug]);
      }

      // page-02's swap repair brief carries only ideas naming page-02:
      // its own pending group and the applied one, never page-01's.
      const pageRepair = repairs.find((entry) => entry.unit_id === 'site-1/page-02')!;
      const pageBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, pageRepair), 'utf8')) as {
        update: { ideas: { idea: { idea_id: string } }[] }
      };
      expect(pageBrief.update.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-g2', 'idea-g3']);
    });

    test('criterion 4: a null choice rejects only its group while a sibling group swap lands', async () => {
      const repo = makeRepo();
      writeConfig(repo, ['site-1']);
      writeProviders(repo);
      writeLedger(repo, ['site-1'], [{
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [openEntry('site-1', [
          pendingIdea(groupedIdea('idea-g1', ['page-01'], NEW_A)),
          pendingIdea(groupedIdea('idea-g2', ['page-02'], NEW_B)),
          pendingIdea(groupedIdea('idea-g3', ['page-03'], NEW_C))
        ])],
        gate_intent: null
      }]);
      groupSite(repo, 'site-1', [
        { slug: 'page-01', bodyUrl: U_OVER, rowUrl: U_OVER, manifestUrl: U_OVER },
        { slug: 'page-02', bodyUrl: NEW_B, rowUrl: U_OVER, manifestUrl: NEW_B },
        { slug: 'page-03', bodyUrl: NEW_C, rowUrl: U_OVER, manifestUrl: NEW_C }
      ]);
      writeChoice(repo, 'site-1', 'cycle-1', 'idea-g1', {
        cycle_id: 'cycle-1',
        idea_id: 'idea-g1',
        candidate_urls: [NEW_A],
        judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
        dilutor_url: null,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      writeChoice(repo, 'site-1', 'cycle-1', 'idea-g2', {
        cycle_id: 'cycle-1',
        idea_id: 'idea-g2',
        candidate_urls: [NEW_B],
        judged_sources: [{ slug: 'page-02', body_sha256: sha256('orig-g2') }],
        dilutor_url: NEW_B,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      // idea-g3 was judged on a membership outside its declared group.
      writeChoice(repo, 'site-1', 'cycle-1', 'idea-g3', {
        cycle_id: 'cycle-1',
        idea_id: 'idea-g3',
        candidate_urls: [NEW_C],
        judged_sources: [
          { slug: 'page-03', body_sha256: sha256('stale-judged-p3') },
          { slug: 'page-02', body_sha256: sha256('stale-judged-p2') }
        ],
        dilutor_url: NEW_C,
        session_id: 'session-1',
        tool_use_id: 'toolu-1'
      });
      const handoff = writeGateHandoff(repo);

      const v = await runVerify(repo, handoff);
      expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
      // The null choice rejects only idea-g1; the sibling swap applies.
      expect(ledgerOutcome(repo, 'idea-g1')).toMatchObject({ status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN' });
      expect(ledgerOutcome(repo, 'idea-g2')).toMatchObject({ status: 'applied', slugs: ['page-02'], dilutor_url: NEW_B });
      // idea-g3's out-of-group membership keeps it pending, and page-03's
      // row is never swapped by a choice that does not declare it.
      expect(ledgerOutcome(repo, 'idea-g3')).toMatchObject({ status: 'pending' });
      const rows = carrierRows(repo, 'site-1');
      expect(rows.has(NEW_B)).toBe(true);
      expect(rows.has(NEW_C)).toBe(false);
      expect(rows.has(U_OVER)).toBe(true);
    });
  });
});

// ranked-window-assignment: the window rides the brief, assembly and verify
// run the same check, and a legacy brief-less page is judged against the one
// deterministic network-wide assignment instead of its own printed run.
// withdrawn-link-halt: a written body still linking a ledger-withdrawn URL
// halts VERIFY_WITHDRAWN_DILUTOR_LINK once no repair finding remains, unless
// this run emits an actionable dilutor_choice_stale or dilutor_swap_pending
// covering that (site, page, URL). Peers are read but never repaired; the
// remedy is the predeploy opener on never-deployed and deployed sites alike.
// ranked-window-assignment: the window rides the brief, assembly and verify
// run the same check, and a legacy brief-less page is judged against the one
// deterministic network-wide assignment instead of its own printed run.
// withdrawn-link-halt: a written body still linking a ledger-withdrawn URL
// halts VERIFY_WITHDRAWN_DILUTOR_LINK once no repair finding remains, unless
// this run emits an actionable dilutor_choice_stale or dilutor_swap_pending
// covering that (site, page, URL). Peers are read but never repaired; the
// remedy is the predeploy opener on never-deployed and deployed sites alike.
describe('withdrawn link halt', () => {
  const W = 'https://dead.example/withdrawn';
  const W2 = 'https://dead.example/withdrawn-2';
  const SWAP_W = 'https://dead.example/swap-w';
  const APPLIED_W = 'https://dead.example/applied-w';
  const NEW_CAND = 'https://new.example/cand';

  function writeWithdrawn(repo: RepoFixture, urls: string[]): void {
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as Record<string, unknown>;
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      withdrawn_dilutors: urls.map((url) => ({ url, withdrawn_at: '2026-10-02T00:00:00Z', cycle_id: null }))
    });
  }

  function deployedEntry(repo: RepoFixture, siteIds: string[]): void {
    const ledger = JSON.parse(fs.readFileSync(path.join(repo.control, 'ledger.json'), 'utf8')) as Record<string, unknown>;
    writeJson(path.join(repo.control, 'ledger.json'), {
      ...ledger,
      phase_log: [PLAN_COMPLETED_ENTRY, ...siteIds.map((id) => ({
        site_id: id,
        phase: '09-deploy',
        status: 'completed',
        started_at: '2026-09-01T00:00:00Z',
        completed_at: '2026-09-01T00:00:00Z',
        input_hash: hash('in-' + id),
        output_hash: hash('out-' + id),
        deliverables: [],
        error: null
      }))]
    });
  }

  function verifyLog(repo: RepoFixture): string {
    const file = path.join(repo.control, 'verify', 'verify.log');
    return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  }

  function linkBody(siteId: string, slug: string, url: string): string {
    return siteBody(siteId, slug) + '\nSee [old reference](' + url + ') on ' + siteId + ' ' + slug + '.\n';
  }

  // A compared peer with no link rows: manifest plus one plain body, the
  // minimum required surface. The linking shapes stay on peerPage.
  function peerShell(repo: RepoFixture, siteId: string): void {
    writePage(repo, siteId, 'page-01', 'article', siteId + ' notes stand alone.\n');
    writeWeaveManifest(repo, siteId, [{ slug: 'page-01', kind: 'article', links: [] }]);
  }

  // A peer's written page: manifest row plus body, nothing else. Peers are
  // read through the manifest and body files only.
  function peerPage(repo: RepoFixture, siteId: string, slug: string, url: string): void {
    writePage(repo, siteId, slug, 'article', linkBody(siteId, slug, url));
    writeWeaveManifest(repo, siteId, [{ slug, kind: 'article', links: [
      { kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: url, position: 'dilutor' }
    ] }]);
  }

  // One affected site whose named pages each link the withdrawn URL in the
  // body and carry the matching manifest dilutor row.
  function linkingSite(repo: RepoFixture, siteId: string, slugs: string[], url: string): void {
    writeLinkPlan(repo, siteId, 'footer', slugs.map((slug) => ({ slug })));
    for (const slug of slugs) {
      writePage(repo, siteId, slug, 'article', linkBody(siteId, slug, url));
      writeBrief(repo, siteId, slug, 'article');
      writeEvidence(repo, siteId, slug);
    }
    writeWeaveManifest(repo, siteId, slugs.map((slug) => ({
      slug,
      kind: 'article',
      links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: url, position: 'dilutor' }]
    })));
  }

  test('criterion 1: a body link to a withdrawn URL halts naming URL, site, pages and the predeploy remedy; peers are read-only; a manifest row without a body link is not a hit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-9']);
    writeProviders(repo);
    // site-1 is the only affected site; site-2 is a deployed-state entry and
    // site-9 has no cycle entry at all, so both are read-only peers.
    writeLedger(repo, ['site-1', 'site-2', 'site-9'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [cycleSite('site-1', []), cycleSite('site-2', [], 'deployed')],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01', 'page-02'], W);
    peerPage(repo, 'site-9', 'page-01', W);
    // page-02's body carries no W link while its manifest row still does: a
    // metadata-only citation is not evidence, but it is a repairable
    // link_target_missing finding, so the run also shows the
    // findings-first ordering.
    const page02 = fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'page-02.md'), 'utf8');
    writeFile(path.join(contentDir(repo, 'site-1'), 'pages', 'page-02.md'), page02.replace('See [old reference](' + W + ') on site-1 page-02.\n', ''));
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02'].map((slug) => ({
      slug,
      kind: 'article',
      links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }]
    })));
    const peerManifestBefore = fs.readFileSync(path.join(contentDir(repo, 'site-9'), 'weave-manifest.json'), 'utf8');
    const handoff = writeGateHandoff(repo);

    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'run 1: ' + v1.stderr + v1.stdout).toBe(0);
    expect(readRepairs(repo).repairs.some((entry) => entry.unit_id === 'site-1/page-02')).toBe(true);
    const log1 = verifyLog(repo);
    expect(log1).toContain('dilutor_withdrawn: ' + W);
    expect(log1).toContain('pages page-01');
    expect(log1).not.toContain('pages page-02');

    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02'].map((slug) => ({
      slug,
      kind: 'article',
      links: slug === 'page-01' ? [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }] : []
    })));
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(1);
    expect(v2.stderr).toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    expect(v2.stderr).toContain(W);
    expect(v2.stderr).toContain('site-1');
    expect(v2.stderr).toContain('page-01');
    expect(v2.stderr).toContain('site-9');
    expect(v2.stderr).toContain('predeploy-dilutor-swap.ts ' + NETWORK_ID + ' ' + W);
    expect(fs.existsSync(findingsPath(repo))).toBe(false);
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
    // The peer contributed to the halt but gained no artifacts.
    expect(fs.existsSync(path.join(contentDir(repo, 'site-9'), 'briefs'))).toBe(false);
    expect(fs.readFileSync(path.join(contentDir(repo, 'site-9'), 'weave-manifest.json'), 'utf8')).toBe(peerManifestBefore);
  });

  test('criterion 1: a deployed site\'s uncovered withdrawn link halts naming the swap command; its own pending idea gives no exemption', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', []),
        cycleSite('site-2', [pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-peer', replace_url: W, candidate_urls: [NEW_CAND] })], 'deployed')
      ],
      gate_intent: null
    }]);
    // site-2 is deployed (09-deploy entry): the remedy names the swap
    // command, and its recorded pending idea never became a repair for a
    // read-only site.
    deployedEntry(repo, ['site-2']);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01'));
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    peerPage(repo, 'site-2', 'page-01', W);
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(1);
    expect(v.stderr).toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    expect(v.stderr).toContain(W);
    expect(v.stderr).toContain('site-2');
    expect(v.stderr).toContain('predeploy-dilutor-swap.ts ' + NETWORK_ID + ' ' + W);
    expect(v.stderr).not.toContain('publish cadence');
  });

  test('criterion 2: an emitted actionable dilutor_choice_stale or dilutor_swap_pending covers the page and no withdrawal halt fires', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          // No choice file yet: the stale choice repair covers its group.
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-stale', replace_url: W, candidate_urls: [NEW_CAND], slugs: ['page-01'] }),
          // A valid unapplied choice on the same URL covers page-02's swap.
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-apply', replace_url: W, candidate_urls: [NEW_CAND], slugs: ['page-02'] })
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01', 'page-02'], W);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-apply', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-apply',
      candidate_urls: [NEW_CAND],
      judged_sources: [{ slug: 'page-02', body_sha256: pageHash(repo, 'site-1', 'page-02') }],
      dilutor_url: NEW_CAND,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    expect(v.stderr).not.toContain('WITHDRAWN');
    const repairs = readRepairs(repo).repairs;
    expect(repairs.some((entry) => entry.unit_type === 'dilutor_choice' && (entry.items as string[]).some((item) => item.startsWith('dilutor_choice_stale:')))).toBe(true);
    const swap = repairs.find((entry) => entry.unit_id === 'site-1/page-02');
    expect((swap!.items as string[]).some((item) => item === 'dilutor_swap_pending: ' + W + ' -> ' + NEW_CAND)).toBe(true);
    expect(verifyLog(repo)).not.toContain('dilutor_withdrawn: ' + W);
  });

  // withdrawn-dilutor-drop criterion 4 (open-cycle arm): the stored
  // rejection converts into the applied drop in the same verify run — the
  // idea records {status:'applied', slugs, dilutor_url: null}, the URL
  // leaves the dilutors row (kept empty) and the manifest, and the
  // still-linking page takes the outbound_link_unplanned repair instead of
  // halting.
  test('criterion 3: a refresh idea rejected NO_REPLACEMENT_CHOSEN on a withdrawn URL converts to the applied drop', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-rej', replace_url: W, candidate_urls: [NEW_CAND], slugs: ['page-01'] }, outcome: { status: 'rejected', reason: 'NO_REPLACEMENT_CHOSEN', detail: 'choice idea-rej chose null' }, planned_slug: null }
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01'], W);
    writeDilutors(repo, 'site-1', { 'page-01': [{ url: W, title: 'old reference' }] });
    const handoff = writeGateHandoff(repo);

    const v = await runVerify(repo, handoff);
    expect(v.code, 'verify: ' + v.stderr + v.stdout).toBe(0);
    expect(v.stderr).not.toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    const outcome = ledgerOutcome(repo, 'idea-rej');
    expect(outcome).toMatchObject({ status: 'applied', dilutor_url: null });
    expect(outcome.slugs).toEqual(['page-01']);
    // The dilutors row survives empty; the manifest link row is gone.
    expect(carrierRows(repo, 'site-1').has(W)).toBe(false);
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: unknown[] }[] };
    expect(dilutors.pages.find((page) => page.slug === 'page-01')!.dilutors).toEqual([]);
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as { pages: { slug: string; links: { target_url: string }[] }[] };
    expect(manifest.pages.find((page) => page.slug === 'page-01')!.links.some((link) => link.target_url === W)).toBe(false);
    // The still-linking body earns the outbound repair, not a halt.
    const repairs = readRepairs(repo).repairs;
    const repair = repairs.find((entry) => entry.unit_id === 'site-1/page-01');
    expect((repair!.items as string[]).some((item) => item === 'outbound_link_unplanned: ' + W)).toBe(true);
    // A settled re-verify with the link removed passes clean.
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01'));
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', links: [] }]);
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(0);
    expect(readRepairs(repo).repairs.length).toBe(0);
    expect(ledgerOutcome(repo, 'idea-rej')).toMatchObject({ status: 'applied', dilutor_url: null });
  });

  test('criterion 4: empty and all-withdrawn candidate lists drop; a tainted mixed list stays uncovered and halts once the other repairs settle', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-empty', replace_url: W, candidate_urls: [], slugs: ['page-01'] }),
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-tainted', replace_url: W, candidate_urls: [NEW_CAND, W2], slugs: ['page-02'] }),
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-selw', replace_url: W, candidate_urls: [SWAP_W], slugs: ['page-03'] }),
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-applied', replace_url: APPLIED_W, candidate_urls: [NEW_CAND], slugs: ['page-04'] }, outcome: { status: 'applied', slugs: ['page-04'], dilutor_url: APPLIED_W }, planned_slug: null }
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W, W2, SWAP_W, APPLIED_W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01', 'page-02', 'page-03'], W);
    writeLinkPlan(repo, 'site-1', 'footer', ['page-01', 'page-02', 'page-03', 'page-04', 'page-05'].map((slug) => ({ slug })));
    // page-04 still links the withdrawn URL its applied idea selected.
    writePage(repo, 'site-1', 'page-04', 'article', linkBody('site-1', 'page-04', APPLIED_W));
    writeBrief(repo, 'site-1', 'page-04', 'article');
    writeEvidence(repo, 'site-1', 'page-04');
    // page-05 carries the unrelated finding: a proper noun no fixture allowlists.
    writePage(repo, 'site-1', 'page-05', 'article', siteBody('site-1', 'page-05') + '\nThe Acme Consortium matters.\n');
    writeBrief(repo, 'site-1', 'page-05', 'article');
    writeEvidence(repo, 'site-1', 'page-05');
    writeWeaveManifest(repo, 'site-1', [
      ...['page-01', 'page-02', 'page-03'].map((slug) => ({
        slug,
        kind: 'article',
        links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }]
      })),
      { slug: 'page-04', kind: 'article', links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: APPLIED_W, position: 'dilutor' }] },
      { slug: 'page-05', kind: 'article', links: [] }
    ]);
    writeDilutors(repo, 'site-1', Object.fromEntries(['page-01', 'page-02', 'page-03'].map((slug) => [slug, [{ url: W, title: 'old reference' }]])));
    // idea-selw's only candidate is itself withdrawn: its clean-shaped
    // choice selecting the withdrawn URL is no valid non-withdrawn choice,
    // so the drop lane takes it like the empty list.
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-selw', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-selw',
      candidate_urls: [SWAP_W],
      judged_sources: [{ slug: 'page-03', body_sha256: pageHash(repo, 'site-1', 'page-03') }],
      dilutor_url: SWAP_W,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const handoff = writeGateHandoff(repo);

    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'run 1: ' + v1.stderr + v1.stdout).toBe(0);
    // The empty and all-withdrawn ideas resolve as applied drops in one run.
    expect(ledgerOutcome(repo, 'idea-empty')).toMatchObject({ status: 'applied', dilutor_url: null, slugs: ['page-01'] });
    expect(ledgerOutcome(repo, 'idea-selw')).toMatchObject({ status: 'applied', dilutor_url: null, slugs: ['page-03'] });
    // idea-tainted keeps a live candidate and stays pending, untouched.
    expect(ledgerOutcome(repo, 'idea-tainted').status).toBe('pending');
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    // The drop strips only the dropping ideas' own rows: page-01 and
    // page-03 lose W and their rows survive empty. The tainted idea's
    // page-02 row keeps W — page-02's exit is its own swap lane once the
    // list is cleaned, not the sibling drop's removal.
    for (const slug of ['page-01', 'page-03']) {
      expect(dilutors.pages.find((page) => page.slug === slug)!.dilutors.some((entry) => entry.url === W), slug + ' loses W').toBe(false);
    }
    expect(dilutors.pages.find((page) => page.slug === 'page-02')!.dilutors.some((entry) => entry.url === W), 'page-02 keeps W for its own swap').toBe(true);
    const repairs = readRepairs(repo).repairs;
    // The noun finding still emits; the dropped pages carry the outbound
    // repair; no stale choice and no swap pending items appear.
    expect(repairs.some((entry) => entry.unit_id === 'site-1/page-05' && (entry.items as string[]).some((item) => item.startsWith('unknown_proper_noun:')))).toBe(true);
    for (const slug of ['page-01', 'page-03']) {
      const entry = repairs.find((repair) => repair.unit_id === 'site-1/' + slug);
      expect((entry!.items as string[]).some((item) => item === 'outbound_link_unplanned: ' + W), slug + ' takes the outbound repair').toBe(true);
    }
    // page-02 never took the drop: W stays planned on its row and in its
    // manifest, so no unplanned-outbound item emits for it. Its still-
    // linking body stays uncovered and halts once the other repairs settle.
    const entry02 = repairs.find((repair) => repair.unit_id === 'site-1/page-02');
    expect(entry02 === undefined || !(entry02.items as string[]).some((item) => item === 'outbound_link_unplanned: ' + W), 'page-02 takes no outbound repair').toBe(true);
    const items = repairs.flatMap((entry) => entry.items as string[]);
    expect(items.some((item) => item.startsWith('dilutor_choice_stale:'))).toBe(false);
    expect(items.some((item) => item.startsWith('dilutor_swap_pending:'))).toBe(false);

    // Repairs settle: page-01/03/05 stop linking W / lose the noun; page-02
    // is not part of any drop and keeps its link, its row and its manifest.
    for (const slug of ['page-01', 'page-03']) {
      writePage(repo, 'site-1', slug, 'article', siteBody('site-1', slug));
      writeEvidence(repo, 'site-1', slug);
    }
    writePage(repo, 'site-1', 'page-05', 'article', siteBody('site-1', 'page-05'));
    writeEvidence(repo, 'site-1', 'page-05');
    // The run-2 manifest reflects what verify actually wrote: the dropped
    // pages lost their links, but page-02 was never in any drop's scope —
    // its manifest link to W survives into run 2 beside its row.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', links: [] },
      { slug: 'page-02', kind: 'article', links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }] },
      { slug: 'page-03', kind: 'article', links: [] },
      { slug: 'page-04', kind: 'article', links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: APPLIED_W, position: 'dilutor' }] },
      { slug: 'page-05', kind: 'article', links: [] }
    ]);
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(1);
    expect(v2.stderr).toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    // The tainted idea never covers page-02: once the repairs settle its
    // still-linking body halts, beside the applied-to-withdrawn page-04.
    expect(v2.stderr).toContain('page-02');
    expect(v2.stderr).toContain('page-04');
    expect(v2.stderr).not.toContain('page-01');
    expect(v2.stderr).not.toContain('page-03');
  });

  // review-A F1 reproduction: one withdrawn URL cited by two page groups of
  // one site, where the empty idea drops and the sibling holds a fitting
  // candidate beside a withdrawn one. The drop must not strip the sibling's
  // rows or manifest, and the sibling's swap must resolve applied when its
  // rewrite lands — never dead-ending in DILUTOR_SWAP_SOURCE_MISSING.
  test('mixed-fate sibling ideas: the drop strips only its own pages and the sibling swap resolves applied', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-empty', replace_url: W, candidate_urls: [], slugs: ['page-01'] }),
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-tainted', replace_url: W, candidate_urls: [NEW_CAND, W2], slugs: ['page-02'] })
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W, W2]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01', 'page-02'], W);
    writeLinkPlan(repo, 'site-1', 'footer', ['page-01', 'page-02'].map((slug) => ({ slug })));
    writeWeaveManifest(repo, 'site-1', ['page-01', 'page-02'].map((slug) => ({
      slug,
      kind: 'article',
      links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }]
    })));
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: W, title: 'old reference' }],
      'page-02': [{ url: W, title: 'old reference' }]
    });
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-tainted', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-tainted',
      candidate_urls: [NEW_CAND, W2],
      judged_sources: [{ slug: 'page-02', body_sha256: pageHash(repo, 'site-1', 'page-02') }],
      dilutor_url: NEW_CAND,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const handoff = writeGateHandoff(repo);

    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'run 1: ' + v1.stderr + v1.stdout).toBe(0);
    expect(ledgerOutcome(repo, 'idea-empty')).toMatchObject({ status: 'applied', dilutor_url: null, slugs: ['page-01'] });
    expect(ledgerOutcome(repo, 'idea-tainted').status).toBe('pending');
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    expect(dilutors.pages.find((page) => page.slug === 'page-01')!.dilutors).toEqual([]);
    expect(dilutors.pages.find((page) => page.slug === 'page-02')!.dilutors.map((entry) => entry.url)).toEqual([W]);
    // The sibling's manifest link survives the drop: page-02 keeps W
    // planned until its own swap lands.
    const manifest1 = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { target_url: string }[] }[];
    };
    expect(manifest1.pages.find((page) => page.slug === 'page-02')!.links.map((link) => link.target_url)).toEqual([W]);
    const repairs = readRepairs(repo).repairs;
    const dropRepair = repairs.find((entry) => entry.unit_id === 'site-1/page-01');
    expect((dropRepair!.items as string[]).some((item) => item === 'outbound_link_unplanned: ' + W)).toBe(true);
    const swapRepair = repairs.find((entry) => entry.unit_id === 'site-1/page-02');
    expect((swapRepair!.items as string[]).some((item) => item === 'dilutor_swap_pending: ' + W + ' -> ' + NEW_CAND)).toBe(true);
    expect((swapRepair!.items as string[]).some((item) => item.startsWith('outbound_link_unplanned:'))).toBe(false);

    // Both exits execute: page-01 drops the link, page-02 swaps it.
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01'));
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', links: [] },
      { slug: 'page-02', kind: 'article', links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }] }
    ]);
    const page02File = path.join(contentDir(repo, 'site-1'), 'pages', 'page-02.md');
    writeFile(page02File, fs.readFileSync(page02File, 'utf8').replace(W, NEW_CAND));
    writeEvidence(repo, 'site-1', 'page-02');
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(0);
    expect(v2.stderr).not.toContain('DILUTOR_SWAP_SOURCE_MISSING');
    expect(v2.stderr).not.toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    expect(ledgerOutcome(repo, 'idea-tainted')).toMatchObject({ status: 'applied', dilutor_url: NEW_CAND });
    const dilutors2 = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    expect(dilutors2.pages.find((page) => page.slug === 'page-02')!.dilutors.map((entry) => entry.url)).toEqual([NEW_CAND]);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('suppressed withdrawn swaps do not block unrelated repairs on their own pages', async () => {
    const repo: RepoFixture = makeRepo();
    const slugs: string[] = ['page-01', 'page-02'];
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-pending', replace_url: W, candidate_urls: [SWAP_W], slugs: ['page-01'] }),
          { idea: { kind: 'dilutor_refresh', idea_id: 'idea-applied', replace_url: W, candidate_urls: [SWAP_W], slugs: ['page-02'] }, outcome: { status: 'applied', slugs: ['page-02'], dilutor_url: SWAP_W }, planned_slug: null }
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W, SWAP_W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', slugs, W);
    writeDilutors(repo, 'site-1', Object.fromEntries(slugs.map((slug) => [slug, [{ url: W, title: 'old reference' }]])));
    for (const slug of slugs) {
      writeBriefWith(repo, 'site-1', slug, 'article', { client_link: undefined, client_url: CLIENT.url, dilutors: [{ url: W, title: 'old reference' }] });
      writePage(repo, 'site-1', slug, 'article', linkBody('site-1', slug, W) + '\nThe Acme Consortium matters.\n');
      writeEvidence(repo, 'site-1', slug);
    }
    writeWeaveManifest(repo, 'site-1', slugs.map((slug) => ({
      slug,
      kind: 'article',
      links: [{ kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' }]
    })));
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-pending', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-pending',
      candidate_urls: [SWAP_W],
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
      dilutor_url: SWAP_W,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });

    const verified = await runVerify(repo, writeGateHandoff(repo));
    expect(verified.code, verified.stderr + verified.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(2);
    for (const slug of slugs) {
      const entry = repairs.find((repair) => repair.unit_id === 'site-1/' + slug)!;
      const items: string[] = entry.items as string[];
      expect(items.some((item) => item.startsWith('unknown_proper_noun:'))).toBe(true);
      expect(items.some((item) => item.startsWith('dilutor_swap_pending:'))).toBe(false);
    }
    // withdrawn-dilutor-drop: the drop strips W from page-01's dilutors row
    // in this same run — a body still linking it is no longer assembly-legal,
    // which is exactly what the links repair exists to remove. The pre-leaf
    // assembly-of-the-withdrawn-link leg tested a legality that no longer
    // exists and is deleted with it. Page-02's row is outside the dropping
    // idea's scope: the applied-withdrawn idea's page keeps W until its own
    // exit, so the site-wide carrier set still names it.
    const rows = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as {
      pages: { slug: string; dilutors: { url: string }[] }[]
    };
    expect(rows.pages.find((page) => page.slug === 'page-01')!.dilutors.some((dilutor) => dilutor.url === W)).toBe(false);
    expect(rows.pages.find((page) => page.slug === 'page-02')!.dilutors.some((dilutor) => dilutor.url === W)).toBe(true);
  });

  // withdrawn-dilutor-drop criteria 2, 3 and 10: on a never-deployed site
  // one content-verify run performs the drop end to end — empty rows kept,
  // manifest/placed stripped, applied-null outcome — and emits the links
  // repair carrying outbound_link_unplanned in the same run; the repaired
  // page then verifies clean with one dilutor fewer and the applied-null
  // record is terminal (no new unit, no rewrite, no halt).
  test.each([false, true])('withdrawn drop end to end (finalize first: %s): one pass drops and repairs; the repaired pass verifies clean with one dilutor fewer', async (finalizeFirst) => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-drop', replace_url: W, candidate_urls: [], slugs: ['page-01'] })
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01'], W);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: W, title: 'old reference' }, { url: NEW_CAND, title: 'other reference' }]
    });
    writeWeaveManifest(repo, 'site-1', [{
      slug: 'page-01',
      kind: 'article',
      links: [
        { kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' },
        { kind: 'dilutor', anchor_text: 'other reference', anchor_type: 'dilutor', target_url: NEW_CAND, position: 'dilutor' }
      ]
    }], [{ site_id: 'site-1', page_slug: 'page-01', url: W, iso_timestamp: '2026-09-01T00:00:00Z' }]);
    // The second dilutor stays linked in the body so the page keeps one.
    writePage(repo, 'site-1', 'page-01', 'article', linkBody('site-1', 'page-01', W) + '\nSee [other reference](' + NEW_CAND + ') too.\n');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{
      slug: 'page-01',
      kind: 'article',
      links: [
        { kind: 'dilutor', anchor_text: 'old reference', anchor_type: 'dilutor', target_url: W, position: 'dilutor' },
        { kind: 'dilutor', anchor_text: 'other reference', anchor_type: 'dilutor', target_url: NEW_CAND, position: 'dilutor' }
      ]
    }], [{ site_id: 'site-1', page_slug: 'page-01', url: W, iso_timestamp: '2026-09-01T00:00:00Z' }]);
    const handoff = writeGateHandoff(repo);

    if (finalizeFirst) {
      // The deployed finalize → verify sequence of criterion 9: finalize
      // records the drop and strips the planning artifacts first, then the
      // next verify must still emit the removal repair for the still-linking
      // page. A recorded drop is never evidence the body stopped linking.
      writeSitemap(repo, 'site-1', 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
        { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
        { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
      ]);
      deployedEntry(repo, ['site-1']);
      writeContentManifest(repo, []);
      const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
      expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);
      expect(ledgerOutcome(repo, 'idea-drop')).toMatchObject({ status: 'applied', dilutor_url: null });
    }

    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'run 1: ' + v1.stderr + v1.stdout).toBe(0);
    expect(v1.stderr).not.toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    expect(ledgerOutcome(repo, 'idea-drop')).toMatchObject({ status: 'applied', dilutor_url: null, slugs: ['page-01'] });
    // Row kept, W gone, the other reference untouched.
    const dilutors = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    const row = dilutors.pages.find((page) => page.slug === 'page-01')!;
    expect(row.dilutors.map((entry) => entry.url)).toEqual([NEW_CAND]);
    // Manifest links and the placed record lose W.
    const manifest = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'weave-manifest.json'), 'utf8')) as {
      pages: { slug: string; links: { target_url: string }[] }[];
      placed_dilutor_urls: { url: string }[]
    };
    expect(manifest.pages[0].links.map((link) => link.target_url)).toEqual([NEW_CAND]);
    expect(manifest.placed_dilutor_urls.some((entry) => entry.url === W)).toBe(false);
    // The links repair carries the outbound item in the same run.
    const repairs = readRepairs(repo).repairs;
    expect(repairs.length).toBe(1);
    expect(repairs[0].unit_id).toBe('site-1/page-01');
    expect((repairs[0].items as string[]).some((item) => item === 'outbound_link_unplanned: ' + W)).toBe(true);

    // The repair executes: the body drops the W sentence, keeps the other
    // reference, and the next pass verifies clean with one dilutor fewer.
    writePage(repo, 'site-1', 'page-01', 'article', siteBody('site-1', 'page-01') + '\nSee [other reference](' + NEW_CAND + ') too.\n');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{
      slug: 'page-01',
      kind: 'article',
      links: [{ kind: 'dilutor', anchor_text: 'other reference', anchor_type: 'dilutor', target_url: NEW_CAND, position: 'dilutor' }]
    }]);
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(0);
    expect(readRepairs(repo).repairs.length).toBe(0);
    const dilutors2 = JSON.parse(fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')) as { pages: { slug: string; dilutors: { url: string }[] }[] };
    expect(dilutors2.pages.find((page) => page.slug === 'page-01')!.dilutors.map((entry) => entry.url)).toEqual([NEW_CAND]);
    expect(ledgerOutcome(repo, 'idea-drop')).toMatchObject({ status: 'applied', dilutor_url: null });
  });

  test('criterion 5: a pending idea exempts only its own group; a sibling linking the same withdrawn URL stays uncovered and halts after the swap settles', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeProviders(repo);
    writeLedger(repo, ['site-1', 'site-2'], [{
      cycle_id: 'cycle-1',
      opened_at: '2026-09-02T00:00:00Z',
      sites: [
        cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-g1', replace_url: W, candidate_urls: [NEW_CAND], slugs: ['page-01'] })
        ]),
        cycleSite('site-2', [], 'deployed')
      ],
      gate_intent: null
    }]);
    writeWithdrawn(repo, [W]);
    peerShell(repo, 'site-2');
    linkingSite(repo, 'site-1', ['page-01', 'page-02'], W);
    writeDilutors(repo, 'site-1', { 'page-01': [{ url: W, title: 'old reference' }] });
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-g1', {
      cycle_id: 'cycle-1',
      idea_id: 'idea-g1',
      candidate_urls: [NEW_CAND],
      judged_sources: [{ slug: 'page-01', body_sha256: pageHash(repo, 'site-1', 'page-01') }],
      dilutor_url: NEW_CAND,
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const handoff = writeGateHandoff(repo);

    const v1 = await runVerify(repo, handoff);
    expect(v1.code, 'run 1: ' + v1.stderr + v1.stdout).toBe(0);
    const repairs1 = readRepairs(repo).repairs;
    const swapUnit = repairs1.find((entry) => entry.unit_id === 'site-1/page-01');
    expect((swapUnit!.items as string[]).some((item) => item === 'dilutor_swap_pending: ' + W + ' -> ' + NEW_CAND)).toBe(true);
    expect(repairs1.some((entry) => entry.unit_id === 'site-1/page-02')).toBe(false);
    expect(verifyLog(repo)).toContain('dilutor_withdrawn: ' + W + ' site-1 pages page-02');

    // The page-01 swap lands the way the chain test's apply path does.
    const page01File = path.join(contentDir(repo, 'site-1'), 'pages', 'page-01.md');
    writeFile(page01File, fs.readFileSync(page01File, 'utf8').replace(W, NEW_CAND));
    writeEvidence(repo, 'site-1', 'page-01');
    const v2 = await runVerify(repo, handoff);
    expect(v2.code, 'run 2: ' + v2.stderr + v2.stdout).toBe(1);
    expect(v2.stderr).toContain('VERIFY_WITHDRAWN_DILUTOR_LINK');
    expect(v2.stderr).toContain(W);
    expect(v2.stderr).toContain('page-02');
    expect(v2.stderr).not.toContain('page-01');
  });
});

// ranked-window-assignment: the window rides the brief, assembly and verify
// run the same check, and a legacy brief-less page is judged against the one
// deterministic network-wide assignment instead of its own printed run.
describe('ranked window verification', () => {
  const ORDER8 = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air', 'Gale Air', 'Hale Air'];

  const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
  const geo8 = () => ({
    target_city: 'Tucson',
    providers: ORDER8.map((name, index) => ({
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
      evidence: ORDER8.map((provider, index) => ({ provider, value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' })),
      order: ORDER8
    }
  });

  // Every page gets its own trailing prose so the copy gate stays silent.
  const listRun = (start: number, names: string[], slug: string, clientLinked: number | null = null): string =>
    names.map((name, index) => {
      const rank = start + index;
      const text = clientLinked === rank ? '[Client Co](' + CLIENT.url + ')' : name;
      return rank + '. ' + text + ' holds its spot on ' + slug + '.';
    }).join('\n');

  test('excluding-window planned pages verify clean or repair on link placement; an in-list client repairs', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [geo8()]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'top-ok', page_kind: 'topn_list' },
      { slug: 'top-inlist', page_kind: 'topn_list' }
    ], 'top-ok');
    writeLinkPlan(repo, 'site-2', 'rank', [{ slug: 'top-ok2', page_kind: 'topn_list' }], 'top-ok2');
    writeSitemap(repo, 'site-1', 'review_or_comparison', [
      { url_path: '/top-ok', slug: 'top-ok', page_kind: 'topn_list', display_title: 'top-ok', providers: ORDER8 },
      { url_path: '/top-inlist', slug: 'top-inlist', page_kind: 'topn_list', display_title: 'top-inlist', providers: ORDER8 }
    ]);
    writeSitemap(repo, 'site-2', 'review_or_comparison', [
      { url_path: '/top-ok2', slug: 'top-ok2', page_kind: 'topn_list', display_title: 'top-ok2', providers: ORDER8 }
    ]);
    const okBody = 'Methodology: ranked by Google rating for top-ok.\n\n## The top-ok ranked list\n\n' + listRun(1, ORDER8.slice(0, 5), 'top-ok', 1) + '\n';
    writePage(repo, 'site-1', 'top-ok', 'topn_list', okBody);
    writeBriefWith(repo, 'site-1', 'top-ok', 'topn_list', { planned_topn_slug: 'top-ok', ranked_window: { start: 1, length: 5 } });
    writeEvidence(repo, 'site-1', 'top-ok');

    const inlistBody = 'Methodology: ranked by Google rating for top-inlist.\n\n## The top-inlist ranked list\n\n' +
      '5. Echo Air holds its spot on top-inlist.\n1. [Client Co](' + CLIENT.url + ') sits early on top-inlist.\n6. Fox Air holds its spot on top-inlist.\n7. Gale Air holds its spot on top-inlist.\n';
    writePage(repo, 'site-1', 'top-inlist', 'topn_list', inlistBody);
    writeBriefWith(repo, 'site-1', 'top-inlist', 'topn_list', { planned_topn_slug: 'top-ok', ranked_window: { start: 5, length: 4 } });
    writeEvidence(repo, 'site-1', 'top-inlist');

    const excludeBody = 'Methodology: ranked by Google rating, where [Client Co](' + CLIENT.url + ') leads the top-ok2 evidence.\n\n' +
      '## The top-ok2 ranked list\n\n' + listRun(4, ORDER8.slice(3, 8), 'top-ok2') + '\n';
    writePage(repo, 'site-2', 'top-ok2', 'topn_list', excludeBody);
    writeBriefWith(repo, 'site-2', 'top-ok2', 'topn_list', { planned_topn_slug: 'top-ok2', ranked_window: { start: 4, length: 5 } });
    writeEvidence(repo, 'site-2', 'top-ok2');

    writeWeaveManifest(repo, 'site-1', [
      { slug: 'top-ok', kind: 'topn_list' },
      { slug: 'top-inlist', kind: 'topn_list' }
    ]);
    writeWeaveManifest(repo, 'site-2', [{ slug: 'top-ok2', kind: 'topn_list' }]);
    writeChrome(repo, 'site-1', { nav_labels: { '/top-ok': 'Top Ok 1', '/top-inlist': 'Top Inlist 1' }, nav_routes: ['/top-ok', '/top-inlist'] });
    writeChrome(repo, 'site-2', { nav_labels: { '/top-ok2': 'Top Ok 2' }, nav_routes: ['/top-ok2'] });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/top-inlist']);
    expect(repairs[0].kind).toBe('links');
    const inlistItems = repairs[0].items as string[];
    expect(inlistItems.some((item) => item.startsWith('ranked_list_item_wrong_provider'))).toBe(true);

    // The same excluding window fails when the planned link paragraph drops
    // the ranking label.
    const labelless = 'Methodology: the top-ok2 evidence leads today.\n\n## The top-ok2 ranked list\n\n' + listRun(4, ORDER8.slice(3, 8), 'top-ok2') +
      '\n\nClient notes on [Client Co](' + CLIENT.url + ') crews for top-ok2.\n';
    writePage(repo, 'site-2', 'top-ok2', 'topn_list', labelless);
    writeEvidence(repo, 'site-2', 'top-ok2');
    writeWeaveManifest(repo, 'site-2', [{ slug: 'top-ok2', kind: 'topn_list' }]);
    const r2 = await runVerify(repo, handoff);
    expect(r2.code, 'exit ' + r2.code + ': ' + r2.stderr + r2.stdout).toBe(0);
    const repairs2 = readRepairs(repo).repairs;
        const labellessEntry = repairs2.find((entry) => entry.unit_id === 'site-2/top-ok2');
    expect(labellessEntry).toBeDefined();
    expect((labellessEntry!.items as string[]).some((item) => item.startsWith('ranked_list_client_link_wrong_item'))).toBe(true);
  });

  test('ranked verification keeps the planned non-homepage target in covering and excluding windows', async () => {
    const targetUrl: string = 'https://client.example/service/';
    for (const start of [1, 4]) {
      const repo: RepoFixture = makeRepo();
      const slug: string = 'top-target';
      writeConfig(repo, ['site-1']);
      writeLedger(repo, ['site-1'], null);
      writeProviders(repo, [geo8()]);
      writeLinkPlan(repo, 'site-1', 'rank', [{ slug, page_kind: 'topn_list' }], slug);
      const planFile: string = path.join(repo.artifact, 'site-1/04-content/link-plan.json');
      const plan: { client_url: string; pages: { client_link: { url: string } }[] } = JSON.parse(fs.readFileSync(planFile, 'utf8'));
      plan.client_url = targetUrl;
      plan.pages[0].client_link.url = targetUrl;
      writeJson(planFile, plan);
      writeSitemap(repo, 'site-1', 'review_or_comparison', [
        { url_path: '/' + slug, slug, page_kind: 'topn_list', display_title: slug, providers: ORDER8 }
      ]);
      const methodology: string = start === 1
        ? 'Methodology: ranked by Google rating.\n\n'
        : 'Methodology: ranked by Google rating, where [Client Co](' + targetUrl + ') leads.\n\n';
      const body: string = methodology + listRun(start, ORDER8.slice(start - 1, start + 4), slug, start === 1 ? 1 : null).replaceAll(CLIENT.url, targetUrl) + '\n';
      writePage(repo, 'site-1', slug, 'topn_list', body);
      writeBriefWith(repo, 'site-1', slug, 'topn_list', {
        planned_topn_slug: slug, ranked_window: { start, length: 5 },
        client_url: targetUrl, client_link: { ...CLIENT, url: targetUrl }
      });
      writeEvidence(repo, 'site-1', slug);
      writeWeaveManifest(repo, 'site-1', [{ slug, kind: 'topn_list' }]);
      writeChrome(repo, 'site-1', { nav_labels: { ['/top-target']: 'Target Ranking' }, nav_routes: ['/top-target'] });

      const result: Awaited<ReturnType<typeof runVerify>> = await runVerify(repo, writeGateHandoff(repo));
      expect(result.code, result.stdout + result.stderr).toBe(0);
      expect(readRepairs(repo).repairs).toEqual([]);
    }
  });

  test('a windowed brief whose body prints a different run repairs with expected start and length', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo, [geo8()]);
    writeLinkPlan(repo, 'site-1', 'rank', [{ slug: 'top-ok', page_kind: 'topn_list' }], 'top-ok');
    writeSitemap(repo, 'site-1', 'review_or_comparison', [
      { url_path: '/top-ok', slug: 'top-ok', page_kind: 'topn_list', display_title: 'top-ok', providers: ORDER8 }
    ]);
    const body = 'Methodology: ranked by Google rating for top-ok.\n\n## The top-ok ranked list\n\n' + listRun(1, ORDER8.slice(0, 3), 'top-ok', 1) + '\n';
    writePage(repo, 'site-1', 'top-ok', 'topn_list', body);
    writeBriefWith(repo, 'site-1', 'top-ok', 'topn_list', { planned_topn_slug: 'top-ok', ranked_window: { start: 4, length: 3 } });
    writeEvidence(repo, 'site-1', 'top-ok');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'top-ok', kind: 'topn_list' }]);
    writeChrome(repo, 'site-1', { nav_labels: { '/top-ok': 'Top Ok' }, nav_routes: ['/top-ok'] });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id)).toEqual(['site-1/top-ok']);
    expect(repairs[0].kind).toBe('links');
    const items = repairs[0].items as string[];
    const mismatch = items.find((item) => item.startsWith('ranked_list_window_mismatch'));
    expect(mismatch).toBeDefined();
    expect(mismatch).toContain('start 4');
    expect(mismatch).toContain('length 3');
    // The repair brief carries the window so the repair writer reprints it.
    const spec = JSON.parse(fs.readFileSync(repairSpecAbs(repo, repairs[0]), 'utf8')) as Record<string, unknown>;
    expect(spec.ranked_window).toEqual({ start: 4, length: 3 });
  });
});

describe('legacy ranked windows', () => {
  const ORDER8 = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air', 'Gale Air', 'Hale Air'];
  const sourced = (url: string) => ({ value: url, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
  const geo8 = () => ({
    target_city: 'Tucson',
    providers: ORDER8.map((name, index) => ({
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
      evidence: ORDER8.map((provider, index) => ({ provider, value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' })),
      order: ORDER8
    }
  });
  const rank1Body = (slug: string, linked: boolean) =>
    'Methodology: ranked by Google rating for ' + slug + '.\n\n## The ' + slug + ' ranked list\n\n' +
    '1. ' + (linked ? '[Client Co](' + CLIENT.url + ')' : 'Client Co') + ' leads ' + slug + '.\n' +
    '2. Rival Air follows on ' + slug + '.\n3. Beta Hydro closes ' + slug + '.\n';

  test('a pre-change network is checked against the network-wide assignment and its repair briefs carry windows', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [geo8()]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'top-a1', page_kind: 'topn_list' },
      { slug: 'top-a2', page_kind: 'topn_list' }
    ], 'top-a1');
    writeLinkPlan(repo, 'site-2', 'rank', [{ slug: 'top-b1', page_kind: 'topn_list' }], 'top-b1');
    writeSitemap(repo, 'site-1', 'review_or_comparison', [
      { url_path: '/top-a1', slug: 'top-a1', page_kind: 'topn_list', display_title: 'top-a1', providers: ORDER8 },
      { url_path: '/top-a2', slug: 'top-a2', page_kind: 'topn_list', display_title: 'top-a2', providers: ORDER8 }
    ]);
    writeSitemap(repo, 'site-2', 'review_or_comparison', [
      { url_path: '/top-b1', slug: 'top-b1', page_kind: 'topn_list', display_title: 'top-b1', providers: ORDER8 }
    ]);
    const pageA1 = writePage(repo, 'site-1', 'top-a1', 'topn_list', rank1Body('top-a1', true));
    const pageA2 = writePage(repo, 'site-1', 'top-a2', 'topn_list', rank1Body('top-a2', false));
    const pageB1 = writePage(repo, 'site-2', 'top-b1', 'topn_list', rank1Body('top-b1', true));
    writeBriefWith(repo, 'site-1', 'top-a1', 'topn_list', { planned_topn_slug: 'top-a1' });
    writeBriefWith(repo, 'site-1', 'top-a2', 'topn_list', { planned_topn_slug: 'top-a1' });
    writeEvidence(repo, 'site-1', 'top-a1');
    writeEvidence(repo, 'site-1', 'top-a2');
    writeEvidence(repo, 'site-2', 'top-b1');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'top-a1', kind: 'topn_list' },
      { slug: 'top-a2', kind: 'topn_list' }
    ]);
    writeWeaveManifest(repo, 'site-2', [{ slug: 'top-b1', kind: 'topn_list' }]);
    writeChrome(repo, 'site-1', { nav_labels: { '/top-a1': 'Top A One', '/top-a2': 'Top A Two' }, nav_routes: ['/top-a1', '/top-a2'] });
    writeChrome(repo, 'site-2', { nav_labels: { '/top-b1': 'Top B One' }, nav_routes: ['/top-b1'] });
    const handoff = writeGateHandoff(repo);

    const before = [pageA1, pageA2, pageB1].map((file) => fs.readFileSync(file, 'utf8'));
    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    // No committed body is rewritten outside the repair lane.
    [pageA1, pageA2, pageB1].forEach((file, index) => {
      expect(fs.readFileSync(file, 'utf8')).toBe(before[index]);
    });

    const repairs = readRepairs(repo).repairs;
    expect(repairs.map((entry) => entry.unit_id).sort()).toEqual(['site-1/top-a1', 'site-1/top-a2', 'site-2/top-b1']);
    for (const entry of repairs) expect(entry.kind, JSON.stringify(entry.items)).toBe('links');
    // The deterministic assignment under cover-all (#1008): every planned
    // page covers the client's rank 1 ({1,5}); the non-planned page takes the
    // first non-covering opening ({4,5}).
    const itemsFor = (unit: string) => repairs.find((entry) => entry.unit_id === unit)!.items as string[];
    expect(itemsFor('site-1/top-a1').some((item) => item.includes('start 1'))).toBe(true);
    expect(itemsFor('site-1/top-a1').some((item) => item.includes('length 5'))).toBe(true);
    expect(itemsFor('site-1/top-a2').some((item) => item.includes('start 4'))).toBe(true);
    expect(itemsFor('site-2/top-b1').some((item) => item.includes('expected start 1 length 5'))).toBe(true);
    expect(itemsFor('site-1/top-a1').every((item) => item.startsWith('ranked_list_window_mismatch'))).toBe(true);

    const specFor = (unit: string) => JSON.parse(
      fs.readFileSync(repairSpecAbs(repo, repairs.find((entry) => entry.unit_id === unit)!), 'utf8')
    ) as Record<string, unknown>;
    // The copied prep brief gains the assigned window.
    expect(specFor('site-1/top-a1').ranked_window).toEqual({ start: 1, length: 5 });
    expect(specFor('site-1/top-a2').ranked_window).toEqual({ start: 4, length: 5 });
    expect(specFor('site-1/top-a2').client_link).toBeUndefined();
    // The planned no-brief page gets a synthesized brief carrying the window
    // plus the client-link context the repair writer needs.
    const b1 = specFor('site-2/top-b1');
    expect(b1.ranked_window).toEqual({ start: 1, length: 5 });
    expect(b1.client_link).toEqual(CLIENT);
    expect(b1.client_url).toBe(CLIENT.url);
    expect(b1.client_name).toBe('Client Co');
    expect(b1.planned_topn_slug).toBe('top-b1');
  });
});

// ranked-row-data: a ranked row that is only the provider's dossier facts
// (name / name + own city / name + "based in" + own city) is data, not copy —
// the cross-site repeat floor stops flagging those rows while everything
// else keeps its authored treatment.
describe('ranked row data exclusion', () => {
  const ORDER6 = ['Client Co', 'Rival Air', 'Beta Hydro', 'Delta Air', 'Echo Air', 'Fox Air'];
  const sourced = (value: string) => ({ value, source_url: 'https://phx.example/x', observed_at: '2026-09-01' });
  const geo6 = (cities: Record<string, string> = {}) => ({
    target_city: 'Tucson',
    providers: ORDER6.map((name, index) => ({
      name,
      website: sourced('https://' + name.toLowerCase().replace(/ /g, '') + '.example/'),
      city: sourced(cities[name] ?? 'Tucson'),
      google_rating: { value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' },
      google_review_count: null,
      google_business_profile: null,
      facts: []
    })),
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      evidence: ORDER6.map((provider, index) => ({ provider, value: 5 - index * 0.1, source_url: 'https://phx.example/' + index, observed_at: '2026-09-01' })),
      order: ORDER6
    }
  });

  // A two-site network whose top-N pages carry the given list rows and an
  // optional authored prose tail (when shared, it must repeat verbatim).
  function twoRankedSites(
    repo: RepoFixture,
    rows: string[],
    opts: { prose?: string; article?: string; extraPages?: { slug: string; kind: string; body: string }[]; secondList?: string[] } = {}
  ): void {
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) {
      writeLinkPlan(repo, siteId, 'rank', [{ slug: 'top-a', page_kind: 'topn_list' }], 'top-a');
      writeSitemap(repo, siteId, 'review_or_comparison', [
        { url_path: '/top-a', slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A ' + siteId, providers: ORDER6 }
      ]);
      const numbered = rows.map((row, index) => (index + 1) + '. ' + row).join('\n');
      const second = opts.secondList === undefined ? '' : '\n\n' + opts.secondList.map((row, index) => (index + 1) + '. ' + row).join('\n') + '\n';
      const prose = opts.prose === undefined ? '' : '\n\n' + opts.prose + '\n';
      writePage(repo, siteId, 'top-a', 'topn_list',
        'Methodology: ranked by Google rating.\n\n## Ranked list\n\n' + numbered + '\n' + second + prose);
      writeBriefWith(repo, siteId, 'top-a', 'topn_list', { planned_topn_slug: 'top-a', ranked_window: { start: 1, length: Math.min(5, rows.length) } });
      writeEvidence(repo, siteId, 'top-a');
      const pages = [{ slug: 'top-a', kind: 'topn_list' }];
      for (const extra of opts.extraPages ?? []) {
        writePage(repo, siteId, extra.slug, extra.kind, extra.body);
        writeBriefWith(repo, siteId, extra.slug, extra.kind, {});
        writeEvidence(repo, siteId, extra.slug);
        pages.push({ slug: extra.slug, kind: extra.kind });
      }
      writeWeaveManifest(repo, siteId, pages);
    }
  }

  function repeatItems(repo: RepoFixture): string[] {
    return (readRepairs(repo).repairs as { items: string[] }[])
      .flatMap((entry) => entry.items)
      .filter((item) => item.startsWith('cross_site_sentence_repeat:'));
  }

  test('identical dossier rows on two sites produce no repeat finding; a bound verdict stays valid', async () => {
    const repo = makeRepo();
    writeProviders(repo, [geo6()]);
    twoRankedSites(repo, [
      'Client Co (Tucson)',
      'Rival Air (Tucson)',
      'Beta Hydro, based in Tucson',
      'Delta Air',
      'Echo Air (Tucson)'
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
    // The only repeats are the verbatim Methodology heading — authored and
    // still checked; every dossier row is data and produces none.
    const items = repeatItems(repo);
    expect(items.length).toBe(2);
    expect(items.every((item) => item.includes('Methodology'))).toBe(true);

    // DC6: the emitted evidence carries no data-row leakage and a verdict
    // bound to it accepts the identical next run.
    const evidence = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as {
      evidence_sha256: string;
      sites: { pages: { exempt_sentences: string[]; client_mentions: string[] }[] }[]
    };
    const pages = evidence.sites.flatMap((site) => site.pages);
    expect(pages.length).toBeGreaterThan(0);
    expect(pages.every((page) => page.exempt_sentences.every((norm) => !norm.includes('based in tucson')))).toBe(true);
    writeVerdict(repo, 'pass', []);
    const rerun = await runVerifyOnce(repo, handoff);
    expect(rerun.code, 'rerun: ' + rerun.stderr + rerun.stdout).toBe(0);
    expect(rerun.stderr).not.toContain('STALE');
  });

  test('a dotted-credential provider name is one data row', async () => {
    const repo = makeRepo();
    const dotted = geo6();
    const rename = (name: string) => name === 'Delta Air' ? 'Delta Air, M.D.' : name;
    writeProviders(repo, [{
      ...dotted,
      providers: dotted.providers.map((provider) => provider.name === 'Delta Air'
        ? { ...provider, name: 'Delta Air, M.D.' }
        : provider),
      ranking: {
        ...dotted.ranking,
        evidence: dotted.ranking.evidence.map((entry) => ({ ...entry, provider: rename(entry.provider) })),
        order: ORDER6.map(rename)
      }
    }]);
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    for (const siteId of ['site-1', 'site-2']) {
      writeLinkPlan(repo, siteId, 'rank', [{ slug: 'top-a', page_kind: 'topn_list' }], 'top-a');
      writeSitemap(repo, siteId, 'review_or_comparison', [
        { url_path: '/top-a', slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A ' + siteId, providers: ORDER6.map(rename) }
      ]);
      writePage(repo, siteId, 'top-a', 'topn_list',
        'Methodology: ranked by Google rating.\n\n## Ranked list\n\n' +
        '1. Client Co (Tucson)\n2. Rival Air (Tucson)\n3. Beta Hydro (Tucson)\n4. Delta Air, M.D. (Tucson)\n5. Echo Air (Tucson)\n\nquiet notes.\n');
      writeBriefWith(repo, siteId, 'top-a', 'topn_list', { planned_topn_slug: 'top-a', ranked_window: { start: 1, length: 5 } });
      writeEvidence(repo, siteId, 'top-a');
      writeWeaveManifest(repo, siteId, [{ slug: 'top-a', kind: 'topn_list' }]);
    }
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
    const items = repeatItems(repo);
    expect(items.every((item) => !item.includes('Delta Air'))).toBe(true);
  });

  test('authored rows, wrong city, blurbs, prose, other lists and elsewhere sentences still flag', async () => {
    const repo = makeRepo();
    writeProviders(repo, [geo6({ 'Echo Air': 'Phoenix' })]);
    const everywhere = 'Compare written estimates.';
    twoRankedSites(repo, [
      'Client Co (Tucson)',
      'Rival Air leads in Tucson',      // authored words → flagged
      'Beta Hydro (Phoenix)',            // not the provider's dossier city → flagged
      'Delta Air (Tucson) grows quiet crews.',  // blurb inside the item → flagged
      'Echo Air (Tucson)'                // dossier city Phoenix → flagged
    ], {
      prose: everywhere,                  // authored prose repeat → flagged
      secondList: ['Open weekday mornings'],  // another list → flagged
      extraPages: [{ slug: 'page-01', kind: 'article', body: 'intro.\n\nRival Air (Tucson)\n' }]  // same words off the list → flagged
    });
    const handoff = writeGateHandoff(repo);
    const r = await runVerify(repo, handoff);
    expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
    const items = repeatItems(repo);
    const needle = (text: string) => items.some((item) => item.includes(text));
    expect(needle('Rival Air leads in Tucson')).toBe(true);
    expect(needle('Beta Hydro (Phoenix)')).toBe(true);
    expect(needle('grows quiet crews')).toBe(true);
    expect(needle('Echo Air (Tucson)')).toBe(true);
    expect(needle(everywhere)).toBe(true);
    expect(needle('Open weekday mornings')).toBe(true);
    expect(needle('Rival Air (Tucson)')).toBe(true);
  });

  test('a page with no findable ranked list and a site with no geography behave as today', async () => {
    // no ranked list: identical authored rows stay copy.
    const repoNoList = makeRepo();
    writeProviders(repoNoList, [geo6()]);
    twoRankedSites(repoNoList, ['Intro paragraph notes'], { prose: 'Compare written estimates.' });
    // rows above form a single-item authored paragraph, no <ol> of providers.
    let r = await runVerify(repoNoList, writeGateHandoff(repoNoList));
    expect(r.code, 'no-list: ' + r.stderr + r.stdout).toBe(0);
    expect(repeatItems(repoNoList).some((item) => item.includes('Compare written estimates'))).toBe(true);

    // no geography: dossier rows flag like authored copy.
    const repoNoGeo = makeRepo();
    writeProviders(repoNoGeo, []);
    twoRankedSites(repoNoGeo, [
      'Client Co (Tucson)', 'Rival Air (Tucson)', 'Beta Hydro (Tucson)', 'Delta Air (Tucson)', 'Echo Air (Tucson)'
    ], { prose: 'quiet notes.' });
    r = await runVerify(repoNoGeo, writeGateHandoff(repoNoGeo));
    expect(r.code, 'no-geo: ' + r.stderr + r.stdout).toBe(0);
    expect(repeatItems(repoNoGeo).some((item) => item.includes('Client Co (Tucson)'))).toBe(true);
  });

  test('provider rows in article lists still repeat against read-only peers', async () => {
    const repo = makeRepo();
    writeProviders(repo, [geo6()]);
    const basedIn = 'Beta Hydro, based in Tucson';
    twoRankedSites(repo, [
      'Client Co (Tucson)', 'Rival Air (Tucson)', 'Beta Hydro (Tucson)', 'Delta Air (Tucson)', 'Echo Air (Tucson)'
    ], {
      extraPages: [{ slug: 'page-01', kind: 'article', body: 'Local providers to contact.\n\n1. Rival Air (Tucson)\n2. ' + basedIn + '\n' }]
    });
    writeLedger(repo, ['site-1', 'site-2'], [{ cycle_id: 'cycle-1', sites: [cycleSite('site-1', []), cycleSite('site-2', [], 'deployed')] }]);

    const result = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr + result.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs as { unit_id: string; items: string[] }[];
    const articleItems = repairs.filter((entry) => entry.unit_id === 'site-1/page-01').flatMap((entry) => entry.items);
    expect(articleItems.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('Rival Air (Tucson)'))).toBe(true);
    expect(articleItems.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes(basedIn))).toBe(true);
  });

  test('affected and read-only peer sites classify rows alike; a null-provider item stays checked', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], [{ cycle_id: 'cycle-1', sites: [cycleSite('site-1', []), cycleSite('site-2', [], 'deployed')] }]);
    writeProviders(repo, [geo6()]);
    for (const siteId of ['site-1', 'site-2']) {
      writeSitemap(repo, siteId, 'review_or_comparison', [
        { url_path: '/top-a', slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A ' + siteId, providers: ORDER6 }
      ]);
      writePage(repo, siteId, 'top-a', 'topn_list',
        'Methodology: ranked by Google rating.\n\n## Ranked list\n\n' +
        '1. Client Co (Tucson)\n2. Rival Air (Tucson)\n3. Beta Hydro (Tucson)\n4. Delta Air (Tucson)\n5. Echo Air (Tucson)\n6. Total 8 providers listed.\n');
      writeWeaveManifest(repo, siteId, [{ slug: 'top-a', kind: 'topn_list' }]);
    }
    writeLinkPlan(repo, 'site-1', 'rank', [{ slug: 'top-a', page_kind: 'topn_list' }], 'top-a');
    writeBriefWith(repo, 'site-1', 'top-a', 'topn_list', { planned_topn_slug: 'top-a', ranked_window: { start: 1, length: 5 } });
    writeEvidence(repo, 'site-1', 'top-a');
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
    const items = repeatItems(repo);
    // peer + affected data rows exclude alike → no finding for the five
    // dossier rows; the provider-less sixth row stays authored and flags.
    expect(items.some((item) => item.includes('Rival Air (Tucson)'))).toBe(false);
    expect(items.some((item) => item.includes('Total 8 providers'))).toBe(true);
    expect(fs.existsSync(path.join(contentDir(repo, 'site-2'), 'briefs'))).toBe(false);
  });

  // criterion 6: a stored verdict bound to pre-change evidence must stay
  // valid on the next verify run — the evidence file's exempt sentences and
  // client mentions are derived from the full collected list, data rows
  // included.
  test('a verdict bound before the change accepts the same run without rebinding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [geo6()]);
    for (const siteId of ['site-1', 'site-2']) {
      writeLinkPlan(repo, siteId, 'rank', [{ slug: 'top-a', page_kind: 'topn_list' }], 'top-a');
      writeSitemap(repo, siteId, 'review_or_comparison', [
        { url_path: '/top-a', slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A ' + siteId, providers: ORDER6 }
      ]);
      writePage(repo, siteId, 'top-a', 'topn_list',
        'Methodology: ranked by Google rating.\n\n## Ranked list\n\n' +
        '1. Client Co (Tucson)\n2. Rival Air (Tucson)\n3. Beta Hydro (Tucson)\n4. Delta Air\n5. Echo Air (Tucson)\n\nquiet ' + siteId + ' notes.\n');
      writeBriefWith(repo, siteId, 'top-a', 'topn_list', { planned_topn_slug: 'top-a', ranked_window: { start: 1, length: 5 } });
      // 'Rival Air (Tucson)' is bound as a quotation: an exempt data row.
      writeEvidence(repo, siteId, 'top-a', { quotations: ['Rival Air (Tucson)'] });
      writeWeaveManifest(repo, siteId, [{ slug: 'top-a', kind: 'topn_list' }]);
    }
    const handoff = writeGateHandoff(repo);

    // First run collects evidence; the verdict gate still needs one.
    const collect = await runVerifyOnce(repo, handoff);
    expect(collect.code, 'collect: ' + collect.stderr + collect.stdout).toBe(0);
    const baseline = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as {
      evidence_sha256: string;
      sites: { pages: { slug: string; client_mentions: string[]; exempt_sentences: string[] }[] }[];
    };
    const page = baseline.sites[0].pages[0];
    // Data rows still surface as client mentions and exempt sentences —
    // the pre-change evidence shape a stored verdict was bound to.
    expect(page.client_mentions).toContain('Client Co (Tucson)');
    expect(page.exempt_sentences).toContain('rival air tucson');

    // A verdict bound to that evidence accepts the next run unchanged —
    // no rebind, no STALE.
    writeVerdict(repo, 'pass', [], baseline.evidence_sha256);
    const accepted = await runVerifyOnce(repo, handoff);
    expect(accepted.code, 'accept: ' + accepted.stderr + accepted.stdout).toBe(0);
    expect(accepted.stderr).not.toContain('STALE');
    const after = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as { evidence_sha256: string; sites: unknown };
    expect(after.evidence_sha256).toBe(baseline.evidence_sha256);
    expect(after.sites).toEqual(baseline.sites);
    const verdict = JSON.parse(fs.readFileSync(copyVerdictPath(repo), 'utf8')) as { bound_evidence_sha256: string; provenance?: string };
    expect(verdict.bound_evidence_sha256).toBe(baseline.evidence_sha256);
    expect(verdict.provenance).toBe('hand-written');
  });

  // category-total-credit criterion 4: checkPage reaches the exemption through
  // runReviewPageChecks — a recorded excerpt whose only printed figure is the
  // admitted category total verifies without a claim item, while a
  // provider-owned 15 printed without its source is flagged.
});

// category-total-credit criterion 4: checkPage reaches the exemption through
// runReviewPageChecks — a recorded excerpt whose only printed figure is the
// admitted category total verifies without a claim item, while a
// provider-owned 15 printed without its source is flagged.
describe('category-total-credit through checkPage', () => {
  test('the recorded total-only excerpt verifies clean, the provider-owned 15 flags', async () => {
    const totalFixture = path.join(import.meta.dir, 'fixtures', 'category-total-credit');
    const dossier = JSON.parse(fs.readFileSync(path.join(totalFixture, '00-network/providers.json'), 'utf8')) as Record<string, unknown>;
    const geo = (dossier.geographies as Record<string, unknown>[]).find((g) => g.target_city === 'Greenwich Village');
    const excerptBody = fs.readFileSync(path.join(totalFixture, 'excerpts', 'testosterone-clinics-new-york-reviewed', '04.md'), 'utf8');
    const bindings = JSON.parse(fs.readFileSync(path.join(totalFixture, 'bindings', 'testosterone-clinics-new-york-reviewed.json'), 'utf8'));

    const repo = makeRepo();
    writeConfig(repo, ['site-1'], undefined, 'Greenwich Village');
    writeLedger(repo, ['site-1'], null);
    writeJson(path.join(repo.artifact, '00-network/providers.json'), dossier);
    writeLinkPlan(repo, 'site-1', 'footer', [
      { slug: 'page-01', page_kind: 'provider_review' },
      { slug: 'page-02', page_kind: 'provider_review' }
    ]);
    writeBriefWith(repo, 'site-1', 'page-01', 'provider_review', { provider_context: geo });
    writeBriefWith(repo, 'site-1', 'page-02', 'provider_review', { provider_context: geo });
    writePage(repo, 'site-1', 'page-01', 'provider_review', excerptBody);
    writePage(repo, 'site-1', 'page-02', 'provider_review', 'Apollo House offers 15 categories.\n');
    writeEvidence(repo, 'site-1', 'page-01', { claimBindings: bindings });
    writeEvidence(repo, 'site-1', 'page-02', { claimBindings: bindings });
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'provider_review' },
      { slug: 'page-02', kind: 'provider_review' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'run: ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-01'), 'total-only excerpt emits nothing').toBeUndefined();
    const flagged = envelope.repairs.find((entry) => entry.unit_id === 'site-1/page-02') as Record<string, unknown> | undefined;
    expect(flagged, 'provider-owned 15 flags a repair entry').not.toBeUndefined();
    expect(flagged!.items).toContain('claim_binding_wrong_provider: 15');
  });
});

// repair-brief-projection: the plan's client link carries planner-only
// body_link_planning; every page-style repair brief must carry only the
// four-field writer projection, and a composed brief the page schema refuses
// must halt the verifier before any write or dispatch.
describe('repair-brief-projection', () => {
  const BODY_LINK_PLANNING = {
    target_slug: 'best-tucson-hvac',
    suggested_anchor: 'Client Home',
    suggested_anchor_type: 'branded',
    context_hint: 'Place on the client item in the ranked list only.'
  };
  const RANKED_BODY = 'Methodology: ranked by Google rating.\n\n1. [Client Home](https://client.example/) leads.\n\n2. Rival Air follows.\n';
  const RANKED_GEO = () => ({
    target_city: 'Tucson',
    providers: [
      { name: 'Client Co', website: { value: 'https://client.example/', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_rating: { value: 5, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] },
      { name: 'Rival Air', website: { value: 'https://rival.example/', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_rating: { value: 4, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] }
    ],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      evidence: [
        { provider: 'Client Co', value: 5, source_url: 'https://phx.example/x', observed_at: '2026-09-01' },
        { provider: 'Rival Air', value: 4, source_url: 'https://phx.example/x', observed_at: '2026-09-01' }
      ],
      order: ['Client Co', 'Rival Air']
    }
  });
  const rankPlanPath = (repo: RepoFixture): string => path.join(contentDir(repo, 'site-1'), 'link-plan.json');
  const planPages = (repo: RepoFixture): { slug: string; client_link?: Record<string, unknown> }[] =>
    (JSON.parse(fs.readFileSync(rankPlanPath(repo), 'utf8')) as { pages: { slug: string; client_link?: Record<string, unknown> }[] }).pages;
  const writePlanPages = (repo: RepoFixture, mutate: (pages: { slug: string; client_link?: Record<string, unknown> }[]) => void): void => {
    const file = rankPlanPath(repo);
    const doc = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
    mutate(doc.pages as { slug: string; client_link?: Record<string, unknown> }[]);
    writeJson(file, doc);
  };
  const projected = (link: Record<string, unknown>): Record<string, unknown> => ({
    url: link.url, anchor_type: link.anchor_type, anchor_text: link.anchor_text, position: 'body'
  });

  test('a topn repair brief projects the plan client link and the emitted spec assembles, for copied and synthesized bases', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo, [RANKED_GEO()]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'best-tucson-hvac', page_kind: 'topn_list' },
      { slug: 'synth-topn', page_kind: 'topn_list' }
    ], 'best-tucson-hvac');
    // The real 0.2.0 rank plan carries planner-only body_link_planning on the
    // linked row; a writer-facing brief must never see it.
    writePlanPages(repo, (pages) => {
      const row = pages.find((page) => page.slug === 'best-tucson-hvac')!;
      row.client_link = { ...CLIENT, position: 'body', body_link_planning: BODY_LINK_PLANNING };
    });
    writePage(repo, 'site-1', 'best-tucson-hvac', 'topn_list', RANKED_BODY);
    writeBriefWith(repo, 'site-1', 'best-tucson-hvac', 'topn_list', { client_link: CLIENT, planned_topn_slug: 'best-tucson-hvac' });
    writeEvidence(repo, 'site-1', 'best-tucson-hvac');
    // synth-topn has no prep brief: the repair base is synthesized, its kind
    // and url come from the page frontmatter.
    writePage(repo, 'site-1', 'synth-topn', 'topn_list', RANKED_BODY);
    writeEvidence(repo, 'site-1', 'synth-topn');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'best-tucson-hvac', kind: 'topn_list' },
      { slug: 'synth-topn', kind: 'topn_list' }
    ]);
    // A real 1.1.0 persona identity carries about_title, which the page-brief
    // schema refuses; the synthesized base must project the five fields.
    const personaFile = path.join(repo.artifact, 'site-1', '01-persona', 'persona.json');
    const personaDoc = JSON.parse(fs.readFileSync(personaFile, 'utf8')) as { editorial_identity: Record<string, unknown> };
    personaDoc.editorial_identity = { ...IDENTITY, about_title: 'The Fixture Desk' };
    writeJson(personaFile, personaDoc);
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1', opened_at: '2026-09-02T00:00:00Z', gate_intent: null,
      sites: [cycleSite('site-1', [
        pendingIdea({ kind: 'refresh', idea_id: 'idea-r1', slug: 'best-tucson-hvac', source_body_sha256: pageHash(repo, 'site-1', 'best-tucson-hvac'), angle: 'seasonal', rationale: 'stale' }),
        pendingIdea({ kind: 'refresh', idea_id: 'idea-r2', slug: 'synth-topn', source_body_sha256: pageHash(repo, 'site-1', 'synth-topn'), angle: 'seasonal', rationale: 'stale' })
      ])]
    }]);
    const handoff = writeGateHandoff(repo);

    const first = await runVerify(repo, handoff);
    expect(first.code, 'verify: ' + first.stderr + first.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const copiedEntry = repairs.find((entry) => entry.unit_id === 'site-1/best-tucson-hvac')!;
    const synthEntry = repairs.find((entry) => entry.unit_id === 'site-1/synth-topn')!;
    expect(copiedEntry).toBeDefined();
    expect(synthEntry).toBeDefined();
    const copiedBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, copiedEntry), 'utf8')) as {
      client_link?: Record<string, unknown>;
      update?: { cycle_id: string; ideas: { idea: { idea_id: string } }[] };
    };
    // Copied base: the projection replaces the prep copy's link; planner
    // fields never reach the writer.
    expect(copiedBrief.client_link).toEqual(projected(CLIENT as unknown as Record<string, unknown>));
    expect('body_link_planning' in (copiedBrief.client_link ?? {})).toBe(false);
    expect(copiedBrief.update?.cycle_id).toBe('cycle-1');
    expect(copiedBrief.update?.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-r1']);
    expect(
      validateBriefSchema(copiedBrief),
      'copied repair brief: ' + JSON.stringify(validateBriefSchema.errors)
    ).toBe(true);
    // synth-topn's row carries no planned body link: the projection removes
    // the link entirely even though the update idea still repairs the page.
    const synthBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, synthEntry), 'utf8')) as Record<string, unknown>;
    expect('client_link' in synthBrief).toBe(false);
    expect(validateBriefSchema(synthBrief), 'synth brief: ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // The emitted spec path feeds the real assembler: a session body with
    // the sentinel plus evidence bound to the assembled body passes.
    const draft = RANKED_BODY.replace(CLIENT_LINK_MD, BODY_LINK_SENTINEL);
    const planPage: LinkPlanPage = { slug: 'best-tucson-hvac', page_kind: 'topn_list', client_link: CLIENT, cross_links: [] };
    const finalBody = '\n' + injectClientLink(draft, planPage).body.trimStart();
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'best-tucson-hvac.body.md');
    writeFile(bodyPath, draft);
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'best-tucson-hvac.json'), {
      _schema_version: '1.0.0',
      slug: 'best-tucson-hvac',
      meta_description: 'Description for best-tucson-hvac',
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'idea-r1' }],
      session_id: 'session-2',
      tool_use_id: 'toolu-2'
    });
    const asm = await runScript(repo, ASSEMBLE, [repairSpecAbs(repo, copiedEntry), bodyPath]);
    expect(asm.code, 'assembly: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK best-tucson-hvac');
    const writtenBody = parseMarkdownDocument(
      fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'best-tucson-hvac.md'), 'utf8')
    ).body;
    expect(writtenBody).toContain(CLIENT_LINK_MD);

    // Re-plan as if synth-topn were the planned page and its prep brief had
    // never been written: the synthesized base must carry the projected link
    // and pass the schema with the persona's full editorial identity.
    writeJson(rankPlanPath(repo), {
      ...(JSON.parse(fs.readFileSync(rankPlanPath(repo), 'utf8')) as Record<string, unknown>),
      rank_topn_slug: 'synth-topn',
      pages: planPages(repo).map((page) =>
        page.slug === 'best-tucson-hvac'
          ? (({ client_link: _dropped, ...rest }) => rest)(page)
          : page.slug === 'synth-topn'
            ? { ...page, client_link: { ...CLIENT, position: 'body', body_link_planning: { ...BODY_LINK_PLANNING, target_slug: 'synth-topn' } } }
            : page)
    });
    const second = await runVerify(repo, handoff);
    expect(second.code, 're-verify: ' + second.stderr + second.stdout).toBe(0);
    const synthEntry2 = readRepairs(repo).repairs.find((entry) => entry.unit_id === 'site-1/synth-topn')!;
    expect(synthEntry2).toBeDefined();
    const synthBrief2 = JSON.parse(fs.readFileSync(repairSpecAbs(repo, synthEntry2), 'utf8')) as {
      client_link?: Record<string, unknown>;
      editorial_identity?: Record<string, unknown>;
      update?: { cycle_id: string; ideas: { idea: { idea_id: string } }[] };
    };
    expect(synthBrief2.client_link).toEqual(projected(CLIENT as unknown as Record<string, unknown>));
    expect(synthBrief2.update?.cycle_id).toBe('cycle-1');
    expect(synthBrief2.update?.ideas.map((entry) => entry.idea.idea_id)).toEqual(['idea-r2']);
    expect(
      validateBriefSchema(synthBrief2),
      'synthesized repair brief: ' + JSON.stringify(validateBriefSchema.errors)
    ).toBe(true);
    // The schema pass implies the five-field identity projection:
    // about_title is gone but the writer-facing fields stay.
    expect(synthBrief2.editorial_identity).toEqual(IDENTITY);
    // The de-planned page loses its copied link on the same run.
    const copiedEntry2 = readRepairs(repo).repairs.find((entry) => entry.unit_id === 'site-1/best-tucson-hvac')!;
    const copiedBrief2 = JSON.parse(fs.readFileSync(repairSpecAbs(repo, copiedEntry2), 'utf8')) as Record<string, unknown>;
    expect('client_link' in copiedBrief2).toBe(false);
    expect(validateBriefSchema(copiedBrief2), 'de-planned brief: ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // The synthesized base assembles too: same sentinel draft flow.
    const synthDraft = RANKED_BODY.replace(CLIENT_LINK_MD, BODY_LINK_SENTINEL);
    const synthPlanPage: LinkPlanPage = { slug: 'synth-topn', page_kind: 'topn_list', client_link: CLIENT, cross_links: [] };
    const synthFinal = '\n' + injectClientLink(synthDraft, synthPlanPage).body.trimStart();
    const synthBodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', 'synth-topn.body.md');
    writeFile(synthBodyPath, synthDraft);
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'synth-topn.json'), {
      _schema_version: '1.0.0',
      slug: 'synth-topn',
      meta_description: 'Description for synth-topn',
      anchor_judgments_body_sha256: sha256(synthFinal),
      anchor_judgments: judgmentsFor(synthFinal),
      claim_bindings: [],
      applied_ideas: [{ cycle_id: 'cycle-1', idea_id: 'idea-r2' }],
      session_id: 'session-2',
      tool_use_id: 'toolu-2'
    });
    const asm2 = await runScript(repo, ASSEMBLE, [repairSpecAbs(repo, synthEntry2), synthBodyPath]);
    expect(asm2.code, 'synth assembly: ' + asm2.stderr + asm2.stdout).toBe(0);
    expect(asm2.stdout).toContain('ASSEMBLY_OK synth-topn');
    const synthWritten = parseMarkdownDocument(
      fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'pages', 'synth-topn.md'), 'utf8')
    ).body;
    expect(synthWritten).toContain(CLIENT_LINK_MD);
  });

  test('non-topn page repairs project a planned body link and drop stale copies for absent or footer placements', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'home', page_kind: 'home' }, { slug: 'page-02' }, { slug: 'page-03' }], 'home');
    writePlanPages(repo, (pages) => {
      pages.find((page) => page.slug === 'home')!.client_link = {
        ...CLIENT, position: 'body', body_link_planning: { ...BODY_LINK_PLANNING, target_slug: 'home' }
      };
      pages.find((page) => page.slug === 'page-03')!.client_link = { ...CLIENT, position: 'footer' };
    });
    // home: planned body link, no prep brief -> synthesized base carries the
    // projection. Its missing body link makes client_link_missing the finding.
    writePage(repo, 'site-1', 'home', 'home', 'intro.\n\nThe Acme Consortium matters.\n');
    writeEvidence(repo, 'site-1', 'home');
    // page-02/page-03: stale prep client_link must not survive; unplanned and
    // footer placements carry no link.
    writePage(repo, 'site-1', 'page-02', 'article', 'intro.\n\nThe Acme Consortium matters.\n');
    writeBriefWith(repo, 'site-1', 'page-02', 'article', { client_link: CLIENT });
    writeEvidence(repo, 'site-1', 'page-02');
    writePage(repo, 'site-1', 'page-03', 'article', 'intro.\n\nThe Acme Consortium matters.\n');
    writeBriefWith(repo, 'site-1', 'page-03', 'article', { client_link: CLIENT });
    writeEvidence(repo, 'site-1', 'page-03');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'home', kind: 'home' },
      { slug: 'page-02', kind: 'article' },
      { slug: 'page-03', kind: 'article' }
    ]);
    writeLedger(repo, ['site-1'], null);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'verify: ' + r.stderr + r.stdout).toBe(0);
    const repairs = readRepairs(repo).repairs;
    const homeEntry = repairs.find((entry) => entry.unit_id === 'site-1/home')!;
    const absentEntry = repairs.find((entry) => entry.unit_id === 'site-1/page-02')!;
    const footerEntry = repairs.find((entry) => entry.unit_id === 'site-1/page-03')!;
    for (const entry of [homeEntry, absentEntry, footerEntry]) expect(entry).toBeDefined();
    const homeBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, homeEntry), 'utf8')) as { client_link?: Record<string, unknown> };
    const absentBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, absentEntry), 'utf8')) as Record<string, unknown>;
    const footerBrief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, footerEntry), 'utf8')) as Record<string, unknown>;
    expect(homeBrief.client_link).toEqual(projected(CLIENT as unknown as Record<string, unknown>));
    expect('client_link' in absentBrief).toBe(false);
    expect('client_link' in footerBrief).toBe(false);
    for (const brief of [homeBrief, absentBrief, footerBrief]) {
      expect(validateBriefSchema(brief), 'repair brief: ' + JSON.stringify(validateBriefSchema.errors)).toBe(true);
    }
  });

  test('a schema-invalid composed repair brief halts verify before writing or dispatching any unit', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'bad slug' }, { slug: 'page-02' }]);
    // The manifest slug is legal there but the brief slug pattern refuses
    // it: the composed brief fails the page schema and must never reach
    // disk or the repairs envelope.
    writePage(repo, 'site-1', 'bad slug', 'article', 'intro.\n\nThe Acme Consortium matters.\n');
    writeEvidence(repo, 'site-1', 'bad slug');
    writePage(repo, 'site-1', 'page-02', 'article', 'intro.\n\nThe Acme Consortium matters.\n');
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'bad slug', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    writeLedger(repo, ['site-1'], null);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'verify: ' + r.stderr + r.stdout).toBe(1);
    expect(r.stderr).toContain('VERIFY_REPAIR_BRIEF_SCHEMA_INVALID');
    expect(r.stderr).toContain('site-1/bad slug');
    expect(r.stderr).toContain('briefs/repairs/bad slug.json');
    const repairSpec = path.join(repo.root, 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/repairs/page-01.json');
    expect(fs.existsSync(repairSpec), 'invalid payload never written').toBe(false);
    expect(fs.existsSync(path.join(repo.root, 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/repairs/page-02.json')), 'no brief written once one fails').toBe(false);
    expect(fs.existsSync(repairsPath(repo)), 'no repair unit dispatched').toBe(false);
    expect(fs.existsSync(findingsPath(repo)), 'no findings doc dispatched').toBe(false);
    const log = readLogFacts(path.join(repo.control, 'verify', 'verify.log'), null);
    expect(log.outcome).toBe('FAILED');
  });
});

// page-brief-construction: the repair brief reads the one construction over
// current records; the saved prep brief supplies only the ranked window.
describe('page-brief-construction', () => {
  test('a residual repair after a completed dilutor swap uses current dilutors', async () => {
    const repo: RepoFixture = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeDilutors(repo, 'site-1', {
      ...ABOUT_DILUTOR,
      'page-01': [{ url: OLD_URL, title: 'Resource' }]
    });
    const body: string = BODY + '\n' + CLIENT_LINK_MD + '\n\nSee [Resource](' + NEW_A + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', body);
    // A schema-valid stamp bound to a different body lands body-hash items,
    // so the residual repair unit exists under the shared content check too.
    writeEvidence(repo, 'site-1', 'page-01', {
      bodyHash: sha256('a body this evidence did not judge'), ideaIds: ['idea-d1'], cycleId: 'cycle-1'
    });
    writeWeaveManifest(repo, 'site-1', [{
      slug: 'page-01', kind: 'article', links: [
        { kind: 'client', anchor_text: CLIENT.anchor_text, anchor_type: 'branded', target_url: CLIENT.url, position: 'body' },
        { kind: 'dilutor', anchor_text: 'Resource', anchor_type: 'dilutor', target_url: NEW_A, position: 'dilutor' }
      ]
    }]);
    writeLedger(repo, ['site-1'], [{
      cycle_id: 'cycle-1', opened_at: '2026-09-02T00:00:00Z', gate_intent: null,
      sites: [cycleSite('site-1', [
        pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A] })
      ])]
    }]);
    writeChoice(repo, 'site-1', 'cycle-1', 'idea-d1', {
      cycle_id: 'cycle-1', idea_id: 'idea-d1', candidate_urls: [NEW_A],
      judged_sources: [{ slug: 'page-01', body_sha256: sha256(body.replace(NEW_A, OLD_URL)) }],
      dilutor_url: NEW_A, session_id: 'session-1', tool_use_id: 'toolu-1'
    });

    const result: { code: number; stdout: string; stderr: string } = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr + result.stdout).toBe(0);
    const current: { pages: { slug: string; dilutors: { url: string }[] }[] } = JSON.parse(
      fs.readFileSync(path.join(contentDir(repo, 'site-1'), 'dilutors.json'), 'utf8')
    );
    expect(current.pages.find((page) => page.slug === 'page-01')!.dilutors.map((dilutor) => dilutor.url)).toEqual([NEW_A]);
    const repair: ReturnType<typeof readRepairs>['repairs'][number] = readRepairs(repo).repairs.find((entry) => entry.unit_id === 'site-1/page-01')!;
    expect((repair.items as string[]).some((item) => item.startsWith('body_hash_mismatch:'))).toBe(true);
    const brief: { dilutors: { url: string; title: string }[] } = JSON.parse(fs.readFileSync(repairSpecAbs(repo, repair), 'utf8'));
    expect(brief.dilutors).toEqual([{ url: NEW_A, title: 'Resource' }]);
  });

  // Criterion 1: assigned dilutors reach a repair brief that has no saved
  // prep brief. Base code emits dilutors: [] there (RED at base).
  test('a synthesized page repair brief carries the page assigned dilutors', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }]);
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page One' }
    ]);
    writeDilutors(repo, 'site-1', {
      'page-01': [
        { url: 'https://dilutor.example/a', title: 'First Assigned' },
        { url: 'https://dilutor.example/b', title: 'Second Assigned' }
      ],
      about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }]
    });
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    // No briefs/page-01.json; the stale manifest hash forces the repair.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', bodyHash: hash('stale-body'), judgments: [], links: [] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/page-01');
    expect(entry, 'a repair entry for page-01 exists').not.toBeUndefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry!), 'utf8')) as Record<string, unknown>;
    expect(brief.dilutors).toEqual([
      { url: 'https://dilutor.example/a', title: 'First Assigned' },
      { url: 'https://dilutor.example/b', title: 'Second Assigned' }
    ]);
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  // Criteria 2 + 3: every shared field on a saved-brief page equals the value
  // the one construction gives from current records; a synthesized page and a
  // no-direction site show the same rule. The saved brief is planted stale so
  // the copy path fails at base (RED).
  test('repair briefs carry current record values for every page kind, saved brief or not', async () => {
    const repo = makeRepo();
    const FACTS = { author_name: 'Marta Voss' };
    writeConfig(repo, ['site-1', 'site-2'], { 'site-1': FACTS });
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    // site-1: a saved stale brief, a synthesized page, a hub with a child,
    // and a contact page whose sitemap row carries contact_pair.
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/topics/topic-child', slug: 'topic-child', page_kind: 'article', display_title: 'Topic Child', parent_url_path: '/topics' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page One', subject: 'Fixture Subject' },
      { url_path: '/page-02', slug: 'page-02', page_kind: 'article', display_title: 'Page Two' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/contact', slug: 'contact', page_kind: 'contact', display_title: 'Contact', contact_pair: { field_profile: 'basic', layout: 'stacked' } }
    ]);
    writeLinkPlan(repo, 'site-1', 'footer', [
      { slug: 'page-01' }, { slug: 'page-02' }, { slug: 'topics' }, { slug: 'topic-child' }, { slug: 'contact' }
    ]);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: 'https://dilutor.example/a', title: 'First Assigned' }],
      'page-02': [{ url: 'https://dilutor.example/b', title: 'Second Assigned' }],
      topics: [{ url: 'https://dilutor.example/t', title: 'Hub reference' }],
      'topic-child': [{ url: 'https://dilutor.example/c', title: 'Child reference' }],
      about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }],
      contact: [{ url: 'https://dilutor.example/k', title: 'Contact reference' }]
    });
    writeDirectionForSite(repo.artifact, 'site-1');
    const FINDING_BODY = BODY + '\nThe Acme Consortium matters.\n';
    for (const slug of ['page-01', 'page-02', 'topics', 'topic-child', 'contact']) {
      writePage(repo, 'site-1', slug, slug === 'topics' ? 'topic_hub' : slug === 'contact' ? 'contact' : 'article', FINDING_BODY);
      writeEvidence(repo, 'site-1', slug);
    }
    // The saved brief is stale on every field the repair must refresh.
    writeBriefWith(repo, 'site-1', 'page-01', 'article', {
      title: 'Old Title',
      subject: 'Stale Subject',
      dilutors: [{ url: 'https://stale.example/x', title: 'Stale' }],
      client_link: CLIENT,
      direction: briefDirection('stale-slice'),
      supplied_facts: { author_name: 'Stale Name' }
    });
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' },
      { slug: 'topics', kind: 'topic_hub' },
      { slug: 'topic-child', kind: 'article' },
      { slug: 'contact', kind: 'contact' }
    ]);
    // site-2: a synthesized page on a site with no direction file at all.
    writeSitemap(repo, 'site-2', 'info_or_blog', [
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-03', slug: 'page-03', page_kind: 'article', display_title: 'Page Three' }
    ]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'page-03' }]);
    writeDilutors(repo, 'site-2', {
      'page-03': [{ url: 'https://dilutor.example/c', title: 'Third Assigned' }],
      about: [{ url: 'https://dilutor.example/about2-ref', title: 'About two reference' }]
    });
    writePage(repo, 'site-2', 'page-03', 'article', FINDING_BODY);
    writeEvidence(repo, 'site-2', 'page-03');
    writeWeaveManifest(repo, 'site-2', [{ slug: 'page-03', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const briefFor = (unitId: string): Record<string, unknown> => {
      const entry = readRepairs(repo).repairs.find((e) => e.unit_id === unitId);
      expect(entry, 'a repair entry for ' + unitId + ' exists').not.toBeUndefined();
      return JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry!), 'utf8')) as Record<string, unknown>;
    };

    // Saved-brief page: every shared field is the construction's value from
    // current records, not the stale snapshot's.
    const p1 = briefFor('site-1/page-01');
    expect(p1.title).toBe('Page One');
    expect(p1.subject).toBe('Fixture Subject');
    expect(p1.page_kind).toBe('article');
    expect(p1.url_path).toBe('/page-01');
    expect(p1.dilutors).toEqual([{ url: 'https://dilutor.example/a', title: 'First Assigned' }]);
    expect(p1.client_url).toBe('https://client.example/');
    expect(p1.planned_topn_slug).toBe(null);
    expect(p1.provider_context).toBe(null);
    expect(p1.editorial_identity).toEqual(IDENTITY);
    const direction = defaultDirection('site-1', ['home', 'topic_hub', 'article', 'about', 'contact']);
    expect(p1.direction).toEqual({
      reader_purpose: direction.reader_purpose,
      required_facts: direction.required_facts,
      section_intents: direction.section_intents.article
    });
    expect(p1.tone_of_voice).toBe(BRIEF_VOICE.tone_of_voice);
    expect(p1.voice_seed).toEqual(BRIEF_VOICE.voice_seed);
    expect(p1.supplied_facts).toEqual(FACTS);
    expect('client_link' in p1, 'footer placement carries no writer link').toBe(false);
    expect(p1.proper_noun_allowlist).toContain('Marta Voss');
    expect(validateBriefSchema(p1), JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // Synthesized page: the same shared fields from the same records.
    const p2 = briefFor('site-1/page-02');
    expect(p2.title).toBe('Page Two');
    expect('subject' in p2).toBe(false);
    expect(p2.dilutors).toEqual([{ url: 'https://dilutor.example/b', title: 'Second Assigned' }]);
    expect(p2.client_url).toBe('https://client.example/');
    expect(p2.editorial_identity).toEqual(IDENTITY);
    expect((p2.direction as Record<string, unknown>).section_intents).toEqual(direction.section_intents.article);
    expect(p2.supplied_facts).toEqual(FACTS);
    expect(validateBriefSchema(p2), JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // Hub page: children come from the current sitemap.
    const hub = briefFor('site-1/topics');
    expect(hub.children).toEqual([{ slug: 'topic-child', title: 'Topic Child', url: '/topics/topic-child' }]);
    expect(validateBriefSchema(hub), JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // Contact page: contact_pair from the sitemap row.
    const contact = briefFor('site-1/contact');
    expect(contact.contact_pair).toEqual({ field_profile: 'basic', layout: 'stacked' });
    expect(validateBriefSchema(contact), JSON.stringify(validateBriefSchema.errors)).toBe(true);

    // No-direction site: the brief lands without the key and validates.
    const p3 = briefFor('site-2/page-03');
    expect('direction' in p3, 'no direction file means no direction key').toBe(false);
    expect(p3.dilutors).toEqual([{ url: 'https://dilutor.example/c', title: 'Third Assigned' }]);
    expect(validateBriefSchema(p3), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  // Criterion 3: the repair keeps the ranked window the saved brief fixed
  // instead of drawing a fresh assignment (GREEN at base; the temp edit
  // recorded in plan.md shows the assertion catches the wrong order).
  test('a topn repair keeps the saved brief ranked window over the run assignment', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo, [
      {
        target_city: 'Tucson',
        providers: [
          { name: 'Client Co', website: { value: 'https://client.example/', source_url: 'https://src.example/1', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://src.example/1', observed_at: '2026-09-01' }, google_rating: { value: 5, source_url: 'https://src.example/1', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] },
          { name: 'Rival Air', website: { value: 'https://rival.example/', source_url: 'https://src.example/2', observed_at: '2026-09-01' }, city: { value: 'Tucson', source_url: 'https://src.example/2', observed_at: '2026-09-01' }, google_rating: { value: 4, source_url: 'https://src.example/2', observed_at: '2026-09-01' }, google_review_count: null, google_business_profile: null, facts: [] }
        ],
        ranking: {
          criterion: 'google_rating',
          direction: 'desc',
          evidence: [
            { provider: 'Client Co', value: 5, source_url: 'https://src.example/1', observed_at: '2026-09-01' },
            { provider: 'Rival Air', value: 4, source_url: 'https://src.example/2', observed_at: '2026-09-01' }
          ],
          order: ['Client Co', 'Rival Air']
        }
      }
    ]);
    writeSitemap(repo, 'site-1', 'review_or_comparison', [
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/top-a', slug: 'top-a', page_kind: 'topn_list', display_title: 'Top A', providers: ['Client Co', 'Rival Air'] }
    ]);
    writeLinkPlan(repo, 'site-1', 'rank', [
      { slug: 'top-a', page_kind: 'topn_list' }
    ], 'top-a');
    writePage(repo, 'site-1', 'top-a', 'topn_list', BODY);
    writeBriefWith(repo, 'site-1', 'top-a', 'topn_list', {
      planned_topn_slug: 'top-a',
      ranked_window: { start: 2, length: 2 },
      client_link: CLIENT
    });
    writeEvidence(repo, 'site-1', 'top-a');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'top-a', kind: 'topn_list' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/top-a');
    expect(entry, 'a repair entry for top-a exists').not.toBeUndefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry!), 'utf8')) as Record<string, unknown>;
    // The planned-page assignment would draw {1,2}; the saved window wins.
    expect(brief.ranked_window).toEqual({ start: 2, length: 2 });
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  // Criterion 4: a dilutor-choice repair brief passes the page brief schema
  // even when the persona carries the real 1.1.0 about_title (RED at base:
  // the hand-built choice brief copies the whole identity object).
  test('a dilutor-choice repair brief validates against the page brief schema', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    const personaFile = path.join(repo.artifact, 'site-1', '01-persona', 'persona.json');
    const personaDoc = JSON.parse(fs.readFileSync(personaFile, 'utf8')) as { editorial_identity: Record<string, unknown> };
    personaDoc.editorial_identity = { ...IDENTITY, about_title: 'The Fixture Desk' };
    writeJson(personaFile, personaDoc);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page One' }
    ]);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: 'https://old.example/res', title: 'Old Resource' }],
      about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }]
    });
    const dilutorBody = 'intro.\n\nsee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', dilutorBody);
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] })
        ])],
        gate_intent: null
      }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/dilutor-choice-cycle-1-idea-d1');
    expect(entry, 'a choice repair entry exists').not.toBeUndefined();
    const brief = JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry!), 'utf8')) as Record<string, unknown>;
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
    expect(brief.editorial_identity).toEqual(IDENTITY);
    expect(brief.update).toMatchObject({ cycle_id: 'cycle-1', bound_body_sha256: null });
    const prepChoice: { title: string } = JSON.parse(fs.readFileSync(
      path.join(WORKTREE, '.claude/skills/write-satellite-content/test/fixtures/page-brief-baseline/site-2/dilutor-choice-cycle-1-idea-d1.json'),
      'utf8'
    ));
    expect(brief.title).toBe(prepChoice.title);
  });
});

// provider-ranking-contract criterion 2: a dossier built by the real
// producer with an unrated competitor must flow producer -> prepare-briefs
// -> assemble -> finalize -> verify -> render. The unrated provider stays a
// drawable zero-review profile read so the sitemap providers list keeps it
// listed; the assigned window that contains it prints it with no rating.
describe('provider-ranking chain', () => {
  const PRODUCER_FIXTURES = path.join(WORKTREE, '.claude/skills/arch-discover-providers/test/fixtures');
  const CHAIN_SEED_SITE = path.join(
    WORKTREE, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/seed/sites/site-2'
  );
  const UNRATED = 'Aurora Budget Plumbing';
  const TOPN_SLUG = 'water-heater-installers';

  // Real producer output, then the unrated provider becomes a drawable
  // zero-review read so the sitemap's providers field keeps it listed.
  const chainDossier = (): ProvidersFile => {
    const doc = buildProviders(
      JSON.parse(fs.readFileSync(path.join(PRODUCER_FIXTURES, 'observations-two-cities.json'), 'utf8')) as ObservationsFile,
      JSON.parse(fs.readFileSync(path.join(PRODUCER_FIXTURES, 'config-two-review-cities.json'), 'utf8')) as NetworkConfig,
      { minProviders: 12 }
    );
    const denver = doc.geographies.find((g) => g.target_city === 'Denver')!;
    const provider = denver.providers.find((p) => p.name === UNRATED)!;
    const gbpUrl = 'https://www.google.com/maps/place/Synthetic-aurora-budget-plumbing-denver';
    provider.maps_read = { url: gbpUrl, observed_at: '2026-09-22', outcome: 'profile' };
    provider.google_business_profile = { value: gbpUrl, source_url: gbpUrl, observed_at: '2026-09-22' };
    provider.google_review_count = { value: 0, source_url: gbpUrl, observed_at: '2026-09-22' };
    return doc;
  };

  const siteContent = (repo: RepoFixture, siteId: string): string => contentDir(repo, siteId);

  test('an unrated competitor flows dossier -> prep -> assembly -> verification -> render', async () => {
    const repo = makeRepo();
    // prep's fit probe resolves the worker's pool group from its SKILL.md
    // pin, so the tmp repo carries the same two-file batch-lane fixture the
    // prepare-briefs suite seeds.
    writeJson(path.join(repo.root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
      session_max_claims: 5,
      groups: [
        { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
        { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
      ]
    });
    writeFile(path.join(repo.root, '.claude/skills/write-satellite-batch/SKILL.md'),
      '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
    const dossier = chainDossier();
    const order = dossier.geographies.find((g) => g.target_city === 'Denver')!.ranking.order;
    // The unrated provider is a drawable zero-review profile read, so the
    // topn providers list the sitemap and the JSON-LD carry keeps it listed.
    const drawable = order;
    const windowItems = order.slice(7, 12);
    expect(windowItems[4]).toBe(UNRATED);

    writeConfig(repo, ['site-1'], undefined, 'Denver');
    // Denver geography plus a review site type: prep's pools resolve to
    // denver-co and the dossier geography match is on target_city.
    const configPath = path.join(repo.control, 'satellite-network-config.json');
    const configDoc = JSON.parse(fs.readFileSync(configPath, 'utf8')) as {
      sites: { site_id: string; region?: string; site_type?: string }[];
    };
    configDoc.sites[0].region = 'CO';
    configDoc.sites[0].site_type = 'review_or_comparison';
    writeJson(configPath, configDoc);
    writeLedger(repo, ['site-1'], null);
    const ledgerPath = path.join(repo.control, 'ledger.json');
    const ledgerDoc = JSON.parse(fs.readFileSync(ledgerPath, 'utf8')) as { sites: { site_type: string }[] };
    ledgerDoc.sites[0].site_type = 'review_or_comparison';
    writeJson(ledgerPath, ledgerDoc);
    writeJson(path.join(repo.artifact, '00-network/providers.json'), dossier);
    writePersona(repo, 'site-1');
    writeJson(path.join(repo.artifact, 'site-1', '02-schema', 'schema.json'), {
      _identity_binding_hash: hash('identity-site-1'),
      _schema_version: '1.0.0',
      pages: {},
      site_id: 'site-1',
      site_type: 'review_or_comparison'
    });
    writeSitemap(repo, 'site-1', 'review_or_comparison', [
      { url_path: '/' + TOPN_SLUG, slug: TOPN_SLUG, page_kind: 'topn_list', display_title: 'Water Heater Installers', providers: drawable },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/contact', slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { url_path: '/contact/thank-you', slug: 'thank-you', page_kind: 'thank_you', display_title: 'Thank you', parent_url_path: '/contact' }
    ]);
    const sitemapPath = path.join(repo.artifact, 'site-1', '03-ia', 'sitemap.json');
    const sitemapDoc = JSON.parse(fs.readFileSync(sitemapPath, 'utf8')) as { geography: Record<string, string> };
    sitemapDoc.geography = { city: 'Denver', region: 'CO', country: 'US' };
    writeJson(sitemapPath, sitemapDoc);
    // Verify demands every planned page woven; the plan lists only the page
    // under test, the same shape the happy path uses.
    writeLinkPlan(repo, 'site-1', 'footer', [
      { slug: TOPN_SLUG, page_kind: 'topn_list' }
    ]);
    const planPath = path.join(contentDir(repo, 'site-1'), 'link-plan.json');
    const planDoc = JSON.parse(fs.readFileSync(planPath, 'utf8')) as { client_url: string; pages: { client_link?: { url: string } }[] };
    planDoc.client_url = dossier.client.website;
    for (const page of planDoc.pages) {
      if (page.client_link !== undefined) page.client_link.url = dossier.client.website;
    }
    writeJson(planPath, planDoc);
    writeDilutors(repo, 'site-1', {
      [TOPN_SLUG]: [{ url: 'https://dilutor.example/installer-notes', title: 'Installer notes' }]
    });
    writeDirectionForSite(repo.artifact, 'site-1');
    writeChrome(repo, 'site-1', { nav_labels: { '/': 'Home site-1', ['/' + TOPN_SLUG]: 'Installers site-1' } });
    // Network pools for the Denver geography the smell gate scans.
    const pools = path.join(repo.artifact, '00-network/pools');
    writeJson(path.join(pools, 'name-topics.json'), { topics: ['Drain Notes', 'Pipe Guides'] });
    writeJson(path.join(pools, 'qa-questions.json'), {
      questions: [{ question: 'Why does water hammer happen?', slug: 'why-does-water-hammer-happen', group: 'Pipes' }]
    });
    writeJson(path.join(pools, 'qa-topics.json'), { topics: ['Pipe Repair'] });
    writeJson(path.join(pools, 'neighborhoods/denver-co.json'), { neighborhoods: ['Downtown', 'Capitol Hill', 'Five Points', 'Cherry Creek'] });
    writeJson(path.join(pools, 'qa-geo-scopes/denver-co.json'), { scopes: ['Citywide', 'Central'] });
    writeJson(path.join(pools, 'page-records.json'), { _schema_version: '1.0.0', records: [], sources: [] });
    fs.mkdirSync(path.join(pools, 'slug-pools'), { recursive: true });

    const prep = await runScript(repo, PREPARE, [NETWORK_ID]);
    expect(prep.code, 'prep: ' + prep.stderr + prep.stdout).toBe(0);

    const briefPath = path.join(contentDir(repo, 'site-1'), 'briefs', TOPN_SLUG + '.json');
    const brief = JSON.parse(fs.readFileSync(briefPath, 'utf8')) as {
      ranked_window?: { start: number; length: number };
      provider_context?: { ranking?: { order?: string[] } };
    };
    expect(brief.ranked_window).toEqual({ start: 8, length: 5 });
    expect(brief.provider_context?.ranking?.order).toEqual(order);

    const dilutorLink = '[Installer notes](https://dilutor.example/installer-notes)';
    const draftBody =
      'Methodology: ranked by Google rating.\n\n' +
      '## The ' + TOPN_SLUG + ' ranked list\n\n' +
      windowItems.map((name, index) => (8 + index) + '. ' + name).join('\n') + '\n\n' +
      'Reader notes at ' + dilutorLink + '.\n';
    const bodyPath = path.join(contentDir(repo, 'site-1'), 'bodies', TOPN_SLUG + '.body.md');
    writeFile(bodyPath, draftBody);
    const finalBody = '\n' + draftBody.trimStart();
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', TOPN_SLUG + '.json'), {
      _schema_version: '1.0.0',
      slug: TOPN_SLUG,
      meta_description: 'Water heater installers ranked for ' + TOPN_SLUG,
      anchor_judgments_body_sha256: sha256(finalBody),
      anchor_judgments: judgmentsFor(finalBody),
      claim_bindings: [],
      applied_ideas: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    const asm = await runScript(repo, ASSEMBLE, [briefPath, bodyPath]);
    expect(asm.code, 'assembly: ' + asm.stderr + asm.stdout).toBe(0);
    expect(asm.stdout).toContain('ASSEMBLY_OK ' + TOPN_SLUG);

    writeContentManifest(repo, [{
      unit_id: 'site-1/' + TOPN_SLUG,
      unit_type: 'topn_list',
      group: 'site-1',
      path: 'site-1/04-content/pages/' + TOPN_SLUG + '.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/' + TOPN_SLUG + '.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/' + TOPN_SLUG + '.json',
      status: 'pending'
    }]);
    const fin = await runScript(repo, FINALIZE, [NETWORK_ID]);
    expect(fin.code, 'finalize: ' + fin.stderr + fin.stdout).toBe(0);

    sealSkippedReview({ networkRoot: repo.artifact, label: 'verify-network-provider-ranking-chain', cwd: repo.root });
    const handoff = writeGateHandoff(repo);
    const verified = await runVerify(repo, handoff);
    expect(verified.code, 'verify: ' + verified.stderr + verified.stdout).toBe(0);

    // Render leg: graft the assembled page into the committed site-2 seed
    // (which ships a topn_list template) over the same artifact root, keep
    // the slug so every committed schema payload stays valid, and render
    // through the real package renderer.
    const siteRoot = path.join(repo.artifact, 'site-1');
    const contentRoot = siteContent(repo, 'site-1');
    const pageFile = fs.readFileSync(path.join(contentRoot, 'pages', TOPN_SLUG + '.md'), 'utf8');
    const evidenceFile = fs.readFileSync(path.join(contentRoot, 'evidence', TOPN_SLUG + '.json'), 'utf8');
    const bodyFile = fs.readFileSync(bodyPath, 'utf8');
    const manifestDoc = JSON.parse(fs.readFileSync(path.join(contentRoot, 'weave-manifest.json'), 'utf8')) as {
      pages: Record<string, unknown>[];
      placed_dilutor_urls: unknown[];
    };
    const graftEntry = manifestDoc.pages.find((page) => page.slug === TOPN_SLUG)!;
    copyTree(CHAIN_SEED_SITE, siteRoot);
    const seedManifestPath = path.join(siteRoot, '04-content', 'weave-manifest.json');
    const seedManifest = JSON.parse(fs.readFileSync(seedManifestPath, 'utf8')) as {
      pages: { slug: string }[] & Record<string, unknown>[];
      placed_dilutor_urls: unknown[];
    };
    const graftIndex = seedManifest.pages.findIndex((page) => page.slug === TOPN_SLUG);
    expect(graftIndex).toBeGreaterThanOrEqual(0);
    (seedManifest.pages as Record<string, unknown>[])[graftIndex] = graftEntry;
    writeJson(seedManifestPath, seedManifest);
    writeFile(path.join(siteRoot, '04-content', 'pages', TOPN_SLUG + '.md'), pageFile);
    writeFile(path.join(siteRoot, '04-content', 'evidence', TOPN_SLUG + '.json'), evidenceFile);
    writeFile(path.join(siteRoot, '04-content', 'bodies', TOPN_SLUG + '.body.md'), bodyFile);
    const graftSitemapPath = path.join(siteRoot, '03-ia', 'sitemap.json');
    const graftSitemap = JSON.parse(fs.readFileSync(graftSitemapPath, 'utf8')) as {
      pages: { slug: string; providers?: string[] }[];
    };
    graftSitemap.pages.find((page) => page.slug === TOPN_SLUG)!.providers = drawable;
    writeJson(graftSitemapPath, graftSitemap);
    copyTree(path.join(CHAIN_SITE_PACKAGES, 'site-2'), path.join(siteRoot, SITE_PACKAGE_DIR));
    fs.rmSync(path.join(siteRoot, '03-ia', 'chrome-plan.json'), { force: true });
    writeHomeDisplay(siteRoot);

    // The grafted tree is the render lane's final content, so the copy-review
    // floor over it needs sealed entries for every manifest page — but the
    // seed predates the evidence era and carries evidence for only one page.
    // Rebuild the missing files through the same synthesizeEvidence path the
    // weave recorder uses for recorded pages (recorded anchor judgments ride
    // verbatim out of the manifest entry), then reseal the lane. The seed's
    // home entry stamps judgments against an older body while the judgment
    // rows themselves match the committed bytes, so its copy carries the
    // current stamp.
    for (const page of seedManifest.pages as { slug: string }[]) {
      const evidenceAbs = path.join(siteRoot, '04-content', 'evidence', page.slug + '.json');
      if (fs.existsSync(evidenceAbs)) continue;
      const bodyHash = sha256(
        parseMarkdownDocument(fs.readFileSync(path.join(siteRoot, '04-content', 'pages', page.slug + '.md'), 'utf8')).body
      );
      const entry = { ...(page as object), anchor_judgments_body_sha256: bodyHash } as Parameters<typeof synthesizeEvidence>[0]['entry'];
      writeJson(evidenceAbs, await synthesizeEvidence({
        siteRootAbs: siteRoot,
        slug: page.slug,
        entry,
        dossier: dossier as unknown as Parameters<typeof synthesizeEvidence>[0]['dossier'],
        targetCity: 'Denver'
      }));
    }
    sealSkippedReview({ networkRoot: repo.artifact, label: 'verify-network-provider-ranking-chain-graft', cwd: repo.root });

    // Render resolves a few repo-root-relative .claude paths; link the one
    // skill tree it reads plus shared/node_modules. The fixture .claude
    // files prep needed stay real, so linkOrSandboxClaude cannot be used.
    fs.mkdirSync(path.join(repo.root, '.claude', 'skills'), { recursive: true });
    fs.symlinkSync(path.join(WORKTREE, '.claude', 'skills', 'dev-render-satellite'), path.join(repo.root, '.claude', 'skills', 'dev-render-satellite'), 'dir');
    fs.symlinkSync(path.join(WORKTREE, 'shared'), path.join(repo.root, 'shared'), 'dir');
    fs.symlinkSync(path.join(WORKTREE, 'node_modules'), path.join(repo.root, 'node_modules'), 'dir');
    const runRootCtx: RunRoot = {
      runRoot: repo.root,
      artifactRoot: repo.artifact,
      controlRoot: repo.control
    };
    const previousCwd = process.cwd();
    activateRunRoot(runRootCtx);
    const previousProjectDir = process.env.CLAUDE_PROJECT_DIR;
    const previousSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
    try {
      const summary = await renderSites(NETWORK_ID, undefined, { dev_source: true });
      expect(summary.sites.map((site) => site.siteId)).toContain('site-1');
    } finally {
      process.env.CLAUDE_PROJECT_DIR = previousProjectDir;
      process.env.TAMDOMA_TEST_SPEC_ROOT = previousSpecRoot;
      process.chdir(previousCwd);
      resetWorkspaceCache();
    }

    const distPage = path.join(repo.artifact, 'site-1', '07-build', 'dist', TOPN_SLUG, 'index.html');
    const html = fs.readFileSync(distPage, 'utf8');
    const list = parseHtml(html).querySelector('ol[start="8"]');
    expect(list, 'rendered ol start=8').not.toBeNull();
    const items = list!.querySelectorAll('li').map((li) => li.text.trim());
    expect(items.length).toBe(5);
    expect(items[4]).toContain(UNRATED);
    expect(items[4]).not.toMatch(/\d/);
    // The sitemap providers list surfaced in the page's JSON-LD keeps the
    // unrated competitor listed in its dossier position.
    const itemListMatch = html.match(/"ItemList"[^<]+/);
    expect(itemListMatch, 'JSON-LD ItemList').not.toBeNull();
    expect(itemListMatch![0]).toContain('"position":12,"name":"Aurora Budget Plumbing"');
  });
});

// finding-remedy-records: every repair brief carries `remedies`, the
// {code, remedy} pairs for its distinct emitted item codes in first-seen
// order, so the repair session resolves items without a doc list. The map's
// records are the single remedy source; chrome and display units attach
// theirs the same way.
describe('finding remedies on repair briefs', () => {
  const briefFor = (repo: RepoFixture, unitId: string): Record<string, unknown> => {
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === unitId);
    expect(entry, 'a repair entry for ' + unitId + ' exists').not.toBeUndefined();
    return JSON.parse(fs.readFileSync(repairSpecAbs(repo, entry!), 'utf8')) as Record<string, unknown>;
  };
  const remediesOf = (brief: Record<string, unknown>): { code: string; remedy: string }[] => {
    const remedies = brief.remedies;
    expect(Array.isArray(remedies), 'brief carries remedies').toBe(true);
    return remedies as { code: string; remedy: string }[];
  };
  const itemCodes = (repo: RepoFixture, unitId: string): string[] => {
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === unitId);
    return (entry!.items as string[]).map((item) => item.split(': ')[0]);
  };

  // Minimal dossier giving the display check a client name to allow: the
  // display fixture's unknown-proper-noun finding is the one code under test.
  const DISPLAY_GEO_FOR_REMEDIES = {
    target_city: 'Tucson',
    providers: [{
      name: 'Client Co',
      website: { value: 'https://client.example/', source_url: 'https://dossier.example/client', observed_at: '2026-09-01' },
      city: { value: 'Tucson', source_url: 'https://dossier.example/client-city', observed_at: '2026-09-01' },
      google_rating: { value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' },
      google_review_count: null,
      google_business_profile: null,
      facts: [{ claim: 'Serves Tucson homes since 2019', source_url: 'https://dossier.example/client-fact', observed_at: '2026-09-01' }]
    }],
    ranking: {
      criterion: 'google_rating',
      direction: 'desc',
      label: 'top rated',
      order: ['Client Co'],
      evidence: [{ provider: 'Client Co', value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' }]
    }
  };

  test('a copied page brief carries remedies covering its item codes in order, and validates', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nThe Acme Consortium matters.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = briefFor(repo, 'site-1/page-02');
    const codes = [...new Set(itemCodes(repo, 'site-1/page-02'))];
    expect(codes).toContain('unknown_proper_noun');
    const remedies = remediesOf(brief);
    expect(remedies.map((entry) => entry.code)).toEqual(codes);
    expect(remedies.every((entry) => entry.remedy.length > 0)).toBe(true);
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  test('a synthesized page brief carries remedies for the emitted codes', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }]);
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page One' }
    ]);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: 'https://dilutor.example/a', title: 'First Assigned' }],
      about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }]
    });
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    // No briefs/page-01.json; the stale manifest hash forces the repair.
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article', bodyHash: hash('stale-body'), judgments: [], links: [] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = briefFor(repo, 'site-1/page-01');
    const codes = [...new Set(itemCodes(repo, 'site-1/page-01'))];
    expect(codes).toContain('body_hash_mismatch');
    const remedies = remediesOf(brief);
    expect(remedies.map((entry) => entry.code)).toEqual(codes);
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  test('a chrome repair brief carries the chrome_copy_invalid remedy; a display brief carries its code', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'page-01' }]);
    writePage(repo, 'site-1', 'page-01', 'article', BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeChrome(repo, 'site-1', { footer_line: '   ' });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = briefFor(repo, 'site-1/chrome');
    const remedies = remediesOf(brief);
    expect(remedies.map((entry) => entry.code)).toEqual(['chrome_copy_invalid']);
    expect(remedies[0].remedy.length).toBeGreaterThan(0);

    const display = makeRepo();
    writeConfig(display, ['site-1']);
    writeLedger(display, ['site-1'], null);
    writeProviders(display, [DISPLAY_GEO_FOR_REMEDIES]);
    writeLinkPlan(display, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(display, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(display, 'site-1', 'page-01', 'article', CLIENT);
    writeEvidence(display, 'site-1', 'page-01');
    writeWeaveManifest(display, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeJson(path.join(contentDir(display, 'site-1'), 'home-display.json'), {
      schema_version: 1,
      headline: { text: 'Trust Acme Consolidated for care', claims: [] },
      lines: []
    });
    const dHandoff = writeGateHandoff(display);
    const dr = await runVerify(display, dHandoff);
    expect(dr.code, 'display exit ' + dr.code + ': ' + dr.stderr + dr.stdout).toBe(0);
    const dBrief = briefFor(display, 'site-1/home-display');
    const dRemedies = remediesOf(dBrief);
    expect(dRemedies.map((entry) => entry.code)).toEqual(['unknown_proper_noun']);
  });

  test('a dilutor-choice repair brief carries the dilutor_choice_stale remedy and validates', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page One' }
    ]);
    writeDilutors(repo, 'site-1', {
      'page-01': [{ url: 'https://old.example/res', title: 'Old Resource' }],
      about: [{ url: 'https://dilutor.example/about-ref', title: 'About reference' }]
    });
    const dilutorBody = 'intro.\n\nsee [Old Resource](' + OLD_URL + ') here.\n';
    writePage(repo, 'site-1', 'page-01', 'article', dilutorBody);
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeLedger(repo, ['site-1'], [
      {
        cycle_id: 'cycle-1',
        opened_at: '2026-09-02T00:00:00Z',
        sites: [cycleSite('site-1', [
          pendingIdea({ kind: 'dilutor_refresh', idea_id: 'idea-d1', replace_url: OLD_URL, candidate_urls: [NEW_A, NEW_B] })
        ])],
        gate_intent: null
      }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const brief = briefFor(repo, 'site-1/dilutor-choice-cycle-1-idea-d1');
    const remedies = remediesOf(brief);
    expect(remedies.map((entry) => entry.code)).toEqual(['dilutor_choice_stale']);
    expect(validateBriefSchema(brief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });

  // unit-complete-by-own-content criterion 4 (#800): evidence that fails the
  // shared content check cannot feed the granular downstream checks — a
  // schema-invalid placeholder is one evidence_missing item, and a stamped
  // file hashed against another body emits its own leg beside the manifest's.
  test('a schema-invalid placeholder evidence file is one evidence_missing item', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeJson(path.join(contentDir(repo, 'site-1'), 'evidence', 'page-01.json'), {
      _schema_version: '1.0.0',
      slug: 'page-01',
      meta_description: 'Description for page-01',
      anchor_judgments_body_sha256: sha256('placeholder body'),
      anchor_judgments: [],
      session_id: 'session-1',
      tool_use_id: 'toolu-1'
    });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/page-01');
    expect(entry, 'a repair entry for site-1/page-01 exists').not.toBeUndefined();
    const items = entry!.items as string[];
    expect(items.filter((item) => item.startsWith('evidence_missing:')).length).toBe(1);
    expect(itemCodes(repo, 'site-1/page-01')).not.toContain('generation_missing');
  });

  test('stamped evidence hashed against another body emits its own body-hash items beside the manifest leg', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    const otherHash = sha256('a body this evidence did not judge');
    writeEvidence(repo, 'site-1', 'page-01', { bodyHash: otherHash });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article', bodyHash: otherHash, judgmentsHash: otherHash }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const entry = readRepairs(repo).repairs.find((e) => e.unit_id === 'site-1/page-01');
    expect(entry, 'a repair entry for site-1/page-01 exists').not.toBeUndefined();
    const items = entry!.items as string[];
    const bodyItems = items.filter((item) => item.startsWith('body_hash_mismatch:'));
    expect(bodyItems.length).toBe(2);
    expect(bodyItems.some((item) => item.startsWith('body_hash_mismatch: manifest'))).toBe(true);
    const judgmentItems = items.filter((item) => item.startsWith('anchor_judgment_body_mismatch:'));
    expect(judgmentItems.length).toBe(2);
    expect(judgmentItems.some((item) => item.startsWith('anchor_judgment_body_mismatch: manifest'))).toBe(true);
  });

  test('an evidence file without generation lands a generation_missing remedy on the repair brief', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01', { noGeneration: true });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(itemCodes(repo, 'site-1/page-01')).toContain('generation_missing');
    expect(remediesOf(briefFor(repo, 'site-1/page-01'))).toContainEqual({
      code: 'generation_missing',
      remedy: FINDING_RECORDS.generation_missing.remedy,
    });
  });

  test('a stale non-array claim_bindings is schema-invalid evidence and lands an evidence_missing remedy', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01', { claimBindings: 'not-an-array' });
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    expect(itemCodes(repo, 'site-1/page-01')).toContain('evidence_missing');
    expect(itemCodes(repo, 'site-1/page-01')).not.toContain('claim_bindings_missing');
    expect(remediesOf(briefFor(repo, 'site-1/page-01'))).toContainEqual({
      code: 'evidence_missing',
      remedy: FINDING_RECORDS.evidence_missing.remedy,
    });
  });

  test('a page_unreadable item still emits verbatim with no mapped kind and no envelope', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-03', kind: 'article', bodyHash: hash('ghost'), judgmentsHash: hash('ghost'), judgments: [], links: [] }
    ]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code).toBe(1);
    expect(r.stderr).toContain('UNMAPPABLE_FINDING:content-verify:page_unreadable:site-1/page-03');
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
  });
});

// network-text-inventory: content verify reads one registered surface per
// compared site through the shared collector. Site modes come from the
// ledger row; every compared site owes its required surface; source
// families group by role rules; plan-owned and designer/photo lanes never
// carry a content-verify finding.
describe('network text inventory', () => {
  const REPEAT_SENTENCE = 'Nine tents stood in a row under the grey morning sky.';
  const REPEAT_HEADING = 'North Reach Field Notes';
  const REPEAT_META = 'Local care notes written for patient readers.';
  const REPEAT_LABEL = 'Contact';
  const DISPLAY_GEO = {
    target_city: 'Tucson',
    providers: [{
      name: 'Client Co',
      website: { value: 'https://client.example/', source_url: 'https://dossier.example/client', observed_at: '2026-09-01' },
      city: { value: 'Tucson', source_url: 'https://dossier.example/client-city', observed_at: '2026-09-01' },
      google_rating: { value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' },
      google_review_count: null,
      google_business_profile: null,
      facts: []
    }],
    ranking: {
      criterion: 'google_rating', direction: 'desc', label: 'top rated', order: ['Client Co'],
      evidence: [{ provider: 'Client Co', value: 4.9, source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01' }]
    }
  };

  // One compared site: the live-site renderer surface plus a body and any
  // per-test overrides. States are passed through the ledger row.
  function invSite(repo: RepoFixture, siteId: string, opts: {
    body?: string;
    slug?: string;
    meta?: string;
    evidenceMeta?: string;
    title?: string;
    chrome?: Record<string, unknown>;
    display?: Record<string, unknown>;
    packageChrome?: string;
    photos?: Record<string, unknown>[];
    displayTitle?: string;
  } = {}): void {
    const slug = opts.slug ?? 'page-01';
    const body = opts.body ?? ('opening notes for ' + siteId + ' page one.\n\nclosing notes for ' + siteId + ' here.\n');
    writeLinkPlan(repo, siteId, 'footer', [{ slug }]);
    writePage(repo, siteId, slug, 'article', body, {
      ...(opts.meta === undefined ? {} : { meta_description: opts.meta }),
      ...(opts.title === undefined ? {} : { title: opts.title })
    });
    writeBrief(repo, siteId, slug, 'article');
    writeEvidence(repo, siteId, slug, {
      ...(opts.meta === undefined ? {} : { metaDescription: opts.evidenceMeta ?? opts.meta })
    });
    writeWeaveManifest(repo, siteId, [{ slug, kind: 'article', judgments: [], links: [] }]);
    if (opts.displayTitle !== undefined) {
      writeSitemap(repo, siteId, 'info_or_blog', [
        { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics ' + siteId },
        { url_path: '/' + slug, slug, page_kind: 'article', display_title: opts.displayTitle }
      ]);
    }
    if (opts.chrome !== undefined) writeChrome(repo, siteId, opts.chrome);
    writeJson(path.join(repo.artifact, siteId, '02-schema', 'schema.json'), {
      _schema_version: '0.1.0', site_id: siteId, pages: { [slug]: { payload: { '@type': 'Article' } } }
    });
    if (opts.display !== undefined) writeJson(path.join(contentDir(repo, siteId), 'home-display.json'), opts.display);
    if (opts.packageChrome !== undefined) {
      const pkgDir = path.join(repo.artifact, siteId, '05-design-system', 'site-design');
      writeJson(path.join(pkgDir, 'manifest.json'), {
        manifest_version: 2, cycle: 1, revision: 1, repairs_used: 0, theme_mode: 'light',
        direction: 'ltr', palette: {}, fonts: [], acceptance: {},
        templates: { article: 'article.html' }, chrome: 'chrome.html',
        stylesheet: 'site.css', logo: 'logo.svg', mark: 'mark.svg'
      });
      writeFile(path.join(pkgDir, 'chrome.html'), opts.packageChrome);
      writeFile(path.join(pkgDir, 'article.html'), '<article>{{{body}}}</article>');
      writeFile(path.join(pkgDir, 'site.css'), 'body { margin: 0; }');
      writeFile(path.join(pkgDir, 'logo.svg'), '<svg><text>' + siteId + ' logo</text></svg>');
      writeFile(path.join(pkgDir, 'mark.svg'), '<svg></svg>');
    }
    if (opts.photos !== undefined) writeJson(path.join(repo.artifact, siteId, '06-images', 'photos.json'), { _schema_version: '1.0.0', entries: opts.photos, _content_hashes: {} });
  }

  const EVIDENCE_GOLDEN_SITES = [
    {
        "site_id": "site-1",
        "read_only": false,
        "pages": [
            {
                "slug": "about",
                "kind": "about",
                "body_sha256": "5b821261ae390e37bf657035e9238bba0823e080cd430806dca68154fa3a844d",
                "headings": [],
                "opening_paragraph": "we read every spec sheet ourselves.",
                "client_mentions": [],
                "heading_sequence": [],
                "exempt_sentences": []
            }
        ]
    },
    {
        "site_id": "site-2",
        "read_only": false,
        "pages": [
            {
                "slug": "about",
                "kind": "about",
                "body_sha256": "5dd18334f5b16d59febb2938356cf52be90a1471e1dd06f3629539552150028b",
                "headings": [],
                "opening_paragraph": "we log every fixture reading twice.",
                "client_mentions": [],
                "heading_sequence": [],
                "exempt_sentences": []
            }
        ]
    }
];

  function findUnit(findings: Record<string, unknown>[], unitId: string): Record<string, unknown> | undefined {
    return findings.find((unit) => unit.unit_id === unitId);
  }

  test('criterion 1: slim ten-site run flags shared sentence, heading and chrome on every writable carrier', async () => {
    const repo = makeRepo();
    const sites = ['site-1', 'site-2', 'site-3', 'site-4', 'site-5', 'site-6', 'site-7', 'site-8', 'site-9', 'site-10'];
    writeConfig(repo, sites);
    writeLedger(repo, sites, null);
    writeProviders(repo);
    for (const siteId of sites) {
      invSite(repo, siteId, { body: 'opening notes for ' + siteId + '.\n\n' + REPEAT_SENTENCE + '\n\n## ' + REPEAT_HEADING + '\n\nclose ' + siteId + '.\n' });
      writeChrome(repo, siteId, { footer_line: 'Serving homes with plain records every week.' });
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    for (const siteId of sites) {
      const page = findUnit(doc.findings, siteId + '/page-01')!;
      expect(page, siteId + ' page findings').toBeDefined();
      const items = page.items as string[];
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('Nine tents stood'))).toBe(true);
      expect(items.some((item) => item.startsWith('cross_site_heading_repeat:') && item.includes(REPEAT_HEADING))).toBe(true);
      const chrome = findUnit(doc.findings, siteId + '/chrome')!;
      expect((chrome.items as string[]).some((item) => item.startsWith('chrome_copy_repeat:'))).toBe(true);
    }
    const repairs = readRepairs(repo);
    expect(repairs.repairs.length).toBeGreaterThan(0);
    expect(repairs.repairs.every((entry) => (entry.unit_id as string).startsWith('site-'))).toBe(true);
  });

  test('criterion 2: inline code, raw HTML and table cells join; meta needs four words; list items have no minimum', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
    writeProviders(repo);
    invSite(repo, 'site-1', { meta: REPEAT_META,
      body: REPEAT_SENTENCE + '\n\n- ' + REPEAT_LABEL + '\n' });
    invSite(repo, 'site-2', { meta: REPEAT_META,
      body: 'See `' + REPEAT_SENTENCE + '` there.\n\n<div><p>' + REPEAT_SENTENCE + '</p></div>\n\n- ' + REPEAT_LABEL + '\n' });
    invSite(repo, 'site-3', { meta: 'Short meta note.',
      body: '| col |\n| --- |\n| ' + REPEAT_SENTENCE + ' |\n\n' + REPEAT_LABEL + ' plain.\n' });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    for (const siteId of ['site-1', 'site-2']) {
      const items = findUnit(doc.findings, siteId + '/page-01')!.items as string[];
      expect(items.some((item) => item.startsWith('meta_description_repeat:') && item.includes(REPEAT_META))).toBe(true);
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('Nine tents'))).toBe(true);
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('Contact'))).toBe(true);
    }
    const s3 = findUnit(doc.findings, 'site-3/page-01')!.items as string[];
    expect(s3.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('Nine tents'))).toBe(true);
    // site-3's 3-word meta joins nothing; site-3's plain 'Contact plain' list
    // text differs, and its non-list 'Contact' usage is a sentence under four
    // words so it never joins site-1/2's list item.
    expect(s3.some((item) => item.includes('meta_description_repeat'))).toBe(false);
  });

  test('criterion 3: one comparison covers body, display, package and alt text; only the colliding side flags', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3', 'site-7']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3', 'site-7'], null);
    writeProviders(repo, [DISPLAY_GEO]);
    invSite(repo, 'site-1', { body: 'site-1 opens here.\n\n## ' + REPEAT_HEADING + '\n\nsite-1 closes here.\n' });
    invSite(repo, 'site-2', {
      display: { schema_version: 1, headline: { text: REPEAT_HEADING, claims: [] }, lines: [] },
      packageChrome: '<header><p>{{site.nav}}</p></header>'
    });
    invSite(repo, 'site-3', { photos: [{ file: 'crew.jpg', page: 'home', placement: 'hero-image', target: 'hero', decorative: false, alt: REPEAT_HEADING }] });
    invSite(repo, 'site-7', { packageChrome: '<header><h1>' + REPEAT_HEADING + '</h1></header>' });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    const s1 = findUnit(doc.findings, 'site-1/page-01')!.items as string[];
    expect(s1.some((item) => item.startsWith('cross_site_heading_repeat:') && item.includes('site-2'))).toBe(true);
    const s2 = findUnit(doc.findings, 'site-2/home-display')!;
    expect(s2).toBeDefined();
    expect((s2.items as string[]).some((item) => item.startsWith('home_display_repeat:'))).toBe(true);
    // The design and photo lanes never carry a content-verify finding.
    expect(doc.findings.every((unit) => !(unit.unit_id as string).startsWith('site-7'))).toBe(true);
    expect(doc.findings.every((unit) => !(unit.unit_id as string).includes('photos'))).toBe(true);
    const repairs = readRepairs(repo).repairs;
    const displayRepair = repairs.find((entry) => entry.unit_id === 'site-2/home-display');
    expect(displayRepair, 'display repair emitted').toBeDefined();
    const spec = JSON.parse(fs.readFileSync(repairSpecAbs(repo, displayRepair!), 'utf8')) as {
      colliding_fields?: unknown; peer_strings?: unknown;
    };
    expect(spec.colliding_fields).toEqual(['headline']);
    expect(JSON.stringify(spec.peer_strings)).toContain('site-1');
  });

  test('photo inventory compares renderer-shaped alt entries as the only peer match', async () => {
    const repo: RepoFixture = makeRepo();
    const shared: string = 'crew gathers local notes';
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    invSite(repo, 'site-1', { body: 'site-1 opens here.\n\n## ' + shared + '\n', meta: 'first photo note' });
    invSite(repo, 'site-2', { meta: 'second photo note' });
    writeJson(path.join(repo.artifact, 'site-2', '06-images', 'photos.json'), {
      _schema_version: '1.0.0',
      entries: [{ file: 'crew.jpg', page: 'page-01', placement: 'hero-image', target: 'hero', decorative: false, alt: shared }],
      _content_hashes: {}
    });
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    const repairs: ReturnType<typeof readRepairs>['repairs'] = readRepairs(repo).repairs;
    const entry: ReturnType<typeof readRepairs>['repairs'][number] = repairs.find((repair) => repair.unit_id === 'site-1/page-01')!;
    expect(entry.items).toContain('cross_site_heading_repeat: "' + shared + '" also on site-2');
    expect(repairs.some((repair) => String(repair.unit_id).startsWith('site-2/'))).toBe(false);
  });

  test('retained drafts never replace assembled page text in the inventory', async () => {
    const repo: RepoFixture = makeRepo();
    const draft: string = 'For local records choose ' + BODY_LINK_SENTINEL + ' today.\n';
    const page: LinkPlanPage = { slug: 'page-01', page_kind: 'article', cross_links: [], client_link: { ...CLIENT, position: 'body' } };
    const final: string = injectClientLink(draft, page).body;
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    for (const siteId of ['site-1', 'site-2']) {
      invSite(repo, siteId, { body: final });
      writeLinkPlan(repo, siteId, 'home', [{ slug: 'page-01' }], 'page-01');
    }
    writeFile(path.join(contentDir(repo, 'site-1'), 'bodies', 'page-01.body.md'), draft);
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    const repairs: ReturnType<typeof readRepairs>['repairs'] = readRepairs(repo).repairs;
    for (const siteId of ['site-1', 'site-2']) {
      const entry: ReturnType<typeof readRepairs>['repairs'][number] = repairs.find((repair) => repair.unit_id === siteId + '/page-01')!;
      expect(entry.items).toContain('cross_site_sentence_repeat: "For local records choose Client Home today." also on ' + (siteId === 'site-1' ? 'site-2' : 'site-1'));
    }
  });

  test('inventory eligibility follows normalized role lengths across source families', async () => {
    const repo: RepoFixture = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    invSite(repo, 'site-1', {
      body: 'site-1 opens here.\n\n## call us\n\n## local notes\n\n## short alt\n\nkeep records.\n\nwell kept local records.\n\nsend notes home.\n',
      meta: 'well kept local records'
    });
    invSite(repo, 'site-2', {
      body: '<div><p>keep records.</p></div>\n\n| head |\n| --- |\n| well-kept local records |\n| send notes - home |\n',
      meta: 'well-kept local records',
      display: { schema_version: 1, headline: { text: 'site-2 unique headline', claims: [] }, lines: [{ text: 'local notes', claims: [] }] },
      packageChrome: '<header><a href="tel:5550100">call us</a></header>'
    });
    writeJson(path.join(repo.artifact, 'site-2', '06-images', 'photos.json'), {
      _schema_version: '1.0.0',
      entries: [{ file: 'crew.jpg', page: 'page-01', placement: 'hero-image', target: 'hero', decorative: false, alt: 'short alt' }],
      _content_hashes: {}
    });
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    const repairs: ReturnType<typeof readRepairs>['repairs'] = readRepairs(repo).repairs;
    for (const siteId of ['site-1', 'site-2']) {
      const entry: ReturnType<typeof readRepairs>['repairs'][number] = repairs.find((repair) => repair.unit_id === siteId + '/page-01')!;
      const items: string[] = entry.items as string[];
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('keep records.'))).toBe(true);
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('well kept local records'))).toBe(true);
      expect(items.some((item) => item.startsWith('meta_description_repeat:'))).toBe(true);
      expect(items.some((item) => item.startsWith('cross_site_heading_repeat:'))).toBe(false);
      expect(items.some((item) => item.startsWith('cross_site_sentence_repeat:') && item.includes('send notes'))).toBe(false);
    }
    expect(repairs.some((repair) => repair.unit_type === 'display')).toBe(false);
  });

  test('a partial factual display claim never exempts the surrounding authored copy', async () => {
    const repo: RepoFixture = makeRepo();
    const shared: string = 'choose our calm local service, rated 4.9';
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [DISPLAY_GEO]);
    invSite(repo, 'site-1', { body: 'site-1 opens here.\n\n## ' + shared + '\n' });
    invSite(repo, 'site-2', {
      packageChrome: '<header>{{site.nav}}</header>',
      display: { schema_version: 1, headline: { text: shared, claims: [{
        claim: 'rated 4.9', provider: 'Client Co',
        dossier_ref: { kind: 'google_rating', key: 'google_rating' },
        source_url: 'https://dossier.example/client-rating', observed_at: '2026-09-01'
      }] }, lines: [] }
    });
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    const repairs: ReturnType<typeof readRepairs>['repairs'] = readRepairs(repo).repairs;
    const body: ReturnType<typeof readRepairs>['repairs'][number] = repairs.find((repair) => repair.unit_id === 'site-1/page-01')!;
    expect((body.items as string[]).some((item) => item.startsWith('cross_site_heading_repeat:') && item.includes(shared))).toBe(true);
    const display: ReturnType<typeof readRepairs>['repairs'][number] = repairs.find((repair) => repair.unit_id === 'site-2/home-display')!;
    expect((display.items as string[]).some((item) => item.startsWith('home_display_repeat:'))).toBe(true);
  });

  test('a package-less peer display sidecar is outside the rendered comparison', async () => {
    const repo: RepoFixture = makeRepo();
    const shared: string = 'a calm place for local records';
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    invSite(repo, 'site-1', { body: 'site-1 opens here.\n\n## ' + shared + '\n', meta: 'first local note' });
    invSite(repo, 'site-2', {
      meta: 'second local note',
      display: { schema_version: 1, headline: { text: shared, claims: [] }, lines: [] }
    });
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    expect(readRepairs(repo).repairs).toEqual([]);
  });

  test('criterion 4: plan-owned text joins the comparison but never carries a finding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2', 'site-3']);
    writeLedger(repo, ['site-1', 'site-2', 'site-3'], null);
    writeProviders(repo);
    invSite(repo, 'site-1', { body: 'site-1 opens here.\n\n## ' + REPEAT_LABEL + '\n\nsite-1 closes here.\n' });
    invSite(repo, 'site-2', { title: REPEAT_LABEL });
    invSite(repo, 'site-3', { title: REPEAT_LABEL });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    const s1 = findUnit(doc.findings, 'site-1/page-01')!.items as string[];
    expect(s1.some((item) => item.startsWith('cross_site_heading_repeat:') && item.includes('Contact'))).toBe(true);
    expect(findUnit(doc.findings, 'site-2/page-01')).toBeUndefined();
    expect(findUnit(doc.findings, 'site-3/page-01')).toBeUndefined();
    const repairs = readRepairs(repo).repairs;
    expect(repairs.every((entry) => entry.unit_id === 'site-1/page-01')).toBe(true);
  });

  test('criterion 5: read-only and cycle-pages sites collide without carrying; archived sites are not compared', async () => {
    const repo = makeRepo();
    const sites = ['site-1', 'site-4', 'site-5', 'site-6', 'site-8', 'site-9'];
    writeConfig(repo, sites);
    writeLedger(repo, sites, [{
      cycle_id: 'cycle-1', opened_at: '2026-09-02T00:00:00Z', gate_intent: null,
      sites: [cycleSite('site-1', []), cycleSite('site-9', [pendingIdea({ kind: 'refresh', idea_id: 'idea-1', slug: 'page-01', source_body_sha256: sha256('site-9-page-01'), angle: 'a', rationale: 'r' })])]
    }], undefined, { 'site-4': 'live', 'site-5': 'archived', 'site-6': 'handed_off', 'site-9': 'live' });
    writeProviders(repo);
    for (const siteId of sites) {
      if (siteId === 'site-5') continue;
      const writable = siteId === 'site-1' || siteId === 'site-9';
      invSite(repo, siteId, {
        body: siteId + ' opens here.\n\n## ' + REPEAT_HEADING + '\n\n' + (writable ? REPEAT_SENTENCE : siteId + ' closes here.\n')
      });
      if (writable) writeChrome(repo, siteId, { footer_line: 'Serving homes with plain records every week.' });
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    // site-9 is live inside an open cycle: its cycle page carries findings;
    // its chrome does not (site-level, not cycle-written).
    const s9 = findUnit(doc.findings, 'site-9/page-01')!.items as string[];
    expect(s9.some((item) => item.includes('Nine tents'))).toBe(true);
    expect(s9.some((item) => item.includes(REPEAT_HEADING))).toBe(true);
    expect(findUnit(doc.findings, 'site-9/chrome')).toBeUndefined();
    // Read-only sites never carry: their collisions still arm the writable sites.
    for (const peer of ['site-4', 'site-6']) {
      expect(findUnit(doc.findings, peer + '/page-1'), peer + ' findings').toBeUndefined();
      expect(findUnit(doc.findings, peer + '/page-01'), peer + ' findings').toBeUndefined();
      expect(findUnit(doc.findings, peer + '/chrome'), peer + ' chrome findings').toBeUndefined();
    }
    const s1 = findUnit(doc.findings, 'site-1/page-01')!.items as string[];
    expect(s1.some((item) => item.startsWith('cross_site_heading_repeat:') && item.includes('site-4'))).toBe(true);
    expect(s1.some((item) => item.includes('site-6'))).toBe(true);
    expect(s1.some((item) => item.includes('site-9'))).toBe(true);
    const chrome = findUnit(doc.findings, 'site-1/chrome')!;
    expect((chrome.items as string[]).some((item) => item.includes('site-9'))).toBe(true);
    expect(doc.findings.every((unit) => !(unit.unit_id as string).includes('site-5'))).toBe(true);
    expect(s1.every((item) => !item.includes('site-5'))).toBe(true);
    expect(findUnit(doc.findings, 'site-5/chrome')).toBeUndefined();
  });

  test('criterion 6: a live peer missing schema.json halts INPUT_FAILURE; a non-live peer missing a body does too', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1', 'site-4', 'peer-9'], null, undefined, { 'site-4': 'live' });
    writeProviders(repo);
    invSite(repo, 'site-1');
    invSite(repo, 'site-4');
    fs.rmSync(path.join(repo.artifact, 'site-4', '02-schema'), { recursive: true });
    writeWeaveManifest(repo, 'peer-9', [{ slug: 'home', kind: 'article', judgments: [], links: [] }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(1);
    expect(r.stderr).toContain('VERIFY_INPUT_FAILURE');
    expect(r.stderr).toContain('site-4');
    expect(r.stderr).toContain('schema.json');
    expect(fs.existsSync(repairsPath(repo))).toBe(false);
    expect(fs.existsSync(path.join(contentDir(repo, 'peer-9'), 'briefs'))).toBe(false);
  });

  test('criterion 7: a display value repeated in a second rendered place is one entry and one finding', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo, [DISPLAY_GEO]);
    invSite(repo, 'site-1', {
      display: { schema_version: 1, headline: { text: 'Calm Help Rooms', claims: [] }, lines: [] },
      packageChrome: '<header><p>{{site.nav}}</p></header>',
      displayTitle: 'Calm Help Rooms'
    });
    invSite(repo, 'site-2', {
      display: { schema_version: 1, headline: { text: 'Calm Help Rooms', claims: [] }, lines: [] },
      packageChrome: '<header><p>{{site.nav}}</p></header>'
    });
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const doc = JSON.parse(fs.readFileSync(findingsPath(repo), 'utf8')) as { findings: { unit_id: string; items: string[] }[] };
    for (const siteId of ['site-1', 'site-2']) {
      const unit = findUnit(doc.findings, siteId + '/home-display')!;
      expect(unit).toBeDefined();
      const repeats = (unit.items as string[]).filter((item) => item.startsWith('home_display_repeat:'));
      expect(repeats.length).toBe(1);
      expect(repeats[0]).toContain('Calm Help Rooms');
    }
  });

  test('early inventory output identifies a compared source file and the build closing pass', async () => {
    const repo: RepoFixture = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    invSite(repo, 'site-1');
    const result: RunResult = await runVerify(repo, writeGateHandoff(repo));
    expect(result.code, result.stderr).toBe(0);
    const log: string = fs.readFileSync(path.join(repo.control, 'verify', 'verify.log'), 'utf8');
    const sources: string = log.split('\n').find((line) => line.startsWith('compared_sources:'))!;
    expect(sources).toContain('04-content/pages/page-01.md');
    expect(log).toContain('closing_comparison: build');
  });

  test('criterion 9: the run reports compared sources and never claims the network clean', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    invSite(repo, 'site-1');
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const log = fs.readFileSync(path.join(repo.control, 'verify', 'verify.log'), 'utf8');
    expect(log).toContain('compared_sources');
    expect(log).toContain('closing_comparison');
    expect(log.toLowerCase()).not.toContain('clean');
  });

  test('criterion 10: the evidence document for an unchanged site is byte-identical to the pre-change shape', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1', 'site-2']);
    writeLedger(repo, ['site-1', 'site-2'], null);
    writeProviders(repo);
    writePersona(repo, 'site-1');
    writePersona(repo, 'site-2');
    writeLinkPlan(repo, 'site-1', 'footer', [{ slug: 'about' }]);
    writeLinkPlan(repo, 'site-2', 'footer', [{ slug: 'about' }]);
    writePage(repo, 'site-1', 'about', 'about', 'we read every spec sheet ourselves.\n');
    writePage(repo, 'site-2', 'about', 'about', 'we log every fixture reading twice.\n');
    for (const siteId of ['site-1', 'site-2']) {
      writeBrief(repo, siteId, 'about', 'about');
      writeEvidence(repo, siteId, 'about');
      writeWeaveManifest(repo, siteId, [{ slug: 'about', kind: 'about', judgments: [], links: [] }]);
    }
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const evidence = JSON.parse(fs.readFileSync(copyEvidencePath(repo), 'utf8')) as { sites: unknown[] };
    expect(evidence.sites).toEqual(EVIDENCE_GOLDEN_SITES);
  });
});

// satellite-body-routes criteria 4-5: verify runs the same route-membership
// check the assembly pass runs, so a deployed network flags a body link
// whose path is not a sitemap url_path. The repair brief written for the
// finding lists the site's routes for the writer to copy exactly.
describe('internal body links resolve against the sitemap routes', () => {
  test('a trailing-slash body link names link_target_not_route and the repair brief lists routes', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writeDilutors(repo, 'site-1', ABOUT_DILUTOR);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writePage(repo, 'site-1', 'page-01', 'article', BODY + '\nSee [contact us](/contact/) for help.\n\n' + CLIENT_LINK_MD + '\n');
    writeEvidence(repo, 'site-1', 'page-01');
    writeSitemap(repo, 'site-1', 'info_or_blog', [
      { url_path: '/topics', slug: 'topics', page_kind: 'topic_hub', display_title: 'Topics' },
      { url_path: '/about', slug: 'about', page_kind: 'about', display_title: 'About' },
      { url_path: '/contact', slug: 'contact', page_kind: 'contact', display_title: 'Contact' },
      { url_path: '/page-01', slug: 'page-01', page_kind: 'article', display_title: 'Page 01' }
    ]);
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    writeContentManifest(repo, [{
      unit_id: 'site-1/page-01',
      unit_type: 'article',
      group: 'site-1',
      path: 'site-1/04-content/pages/page-01.md',
      spec_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/briefs/page-01.json',
      evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/site-1/04-content/evidence/page-01.json',
      status: 'pending'
    }]);
    const handoff = writeGateHandoff(repo);

    const r = await runVerify(repo, handoff);
    expect(r.code, 'exit ' + r.code + ': ' + r.stderr + r.stdout).toBe(0);
    const envelope = readRepairs(repo);
    expect(envelope.repairs.length).toBe(1);
    const entry = envelope.repairs[0];
    expect(entry.unit_id).toBe('site-1/page-01');
    expect(entry.kind).toBe('links');
    const items = entry.items as string[];
    expect(items.some((item) => item === 'link_target_not_route: /contact/ -> /contact')).toBe(true);

    // criterion 5, repair leg: the repair brief carries the site's routes.
    const spec = repairSpecAbs(repo, entry);
    const repairBrief = JSON.parse(fs.readFileSync(spec, 'utf8')) as {
      routes?: { slug: string; title: string; url_path: string }[];
    };
    expect(repairBrief.routes).toEqual([
      { slug: 'home', title: 'Home', url_path: '/' },
      { slug: 'topics', title: 'Topics', url_path: '/topics' },
      { slug: 'about', title: 'About', url_path: '/about' },
      { slug: 'contact', title: 'Contact', url_path: '/contact' },
      { slug: 'page-01', title: 'Page 01', url_path: '/page-01' }
    ]);
    expect(validateBriefSchema(repairBrief), JSON.stringify(validateBriefSchema.errors)).toBe(true);
  });
});

// script-outcome-sidecar: the script's outcome lives only in the sidecar; an
// agent-style edit of the log body cannot touch it. The chain is the real
// one: verify-network writes sidecar + frontmatter-less log, the agent edit
// appends residue-shaped text and a HALT line, and repair and completion
// still pass. Deleting the sidecar re-blocks the same edit in the repair lane.
describe('script-outcome-sidecar', () => {
  test('sidecar chain: verify writes the sidecar; an agent body edit cannot stop repair dispatch', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    writeProviders(repo);
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }, { slug: 'page-02' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writePage(repo, 'site-1', 'page-02', 'article', BODY + '\nThe Acme Consortium matters.\n');
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeBrief(repo, 'site-1', 'page-02', 'article');
    writeEvidence(repo, 'site-1', 'page-01');
    writeEvidence(repo, 'site-1', 'page-02');
    writeWeaveManifest(repo, 'site-1', [
      { slug: 'page-01', kind: 'article' },
      { slug: 'page-02', kind: 'article' }
    ]);
    const handoff = writeGateHandoff(repo);
    const gateHandoff: ParsedHandoff = {
      ...(JSON.parse(fs.readFileSync(handoff, 'utf8')) as Pick<ParsedHandoff, 'id' | 'blueprint' | 'phase' | 'outputs'>),
      skill: 'write-satellite-content',
      mode: 'blueprint',
      route: 'verify',
      inputs: {}
    };
    writeJson(handoff, gateHandoff);
    const openedAt: number = Date.now();

    const run = await runVerify(repo, handoff);
    expect(run.code, 'exit ' + run.code + ': ' + run.stderr + run.stdout).toBe(0);

    const logAbs = path.join(repo.control, 'verify', 'verify.log');
    const sidecarAbs = logAbs + '.facts.yaml';
    expect(fs.existsSync(logAbs), 'log written').toBe(true);
    expect(fs.existsSync(sidecarAbs), 'sidecar written beside the log').toBe(true);
    const logBytes = fs.readFileSync(logAbs, 'utf8');
    expect(logBytes.startsWith('---'), 'the log carries no facts frontmatter').toBe(false);
    const sidecarText = fs.readFileSync(sidecarAbs, 'utf8');
    expect(sidecarText).toContain('handoff_id: gate-1');
    expect(sidecarText).toContain('result: DONE');
    expect(sidecarText).toContain('coverage: complete');

    // The agent-style edit (#877): residue-shaped text plus a HALT line land
    // in the body the agent may write.
    fs.appendFileSync(logAbs, '\ncoverage:\n  residue: [verify did not recheck page-02]\nHALT: AGENT_REWRITE\n');
    expect(readRepairs(repo).repairs.length).toBe(1);

    // The real lane resolves the worker's pool group from its SKILL.md pin,
    // so the tmp repo carries the same two-file batch-lane fixture the other
    // repair runs in this file seed.
    writeJson(path.join(repo.root, '.claude/skills/_shared/constants/batch-slot-pool.json'), {
      session_max_claims: 5,
      groups: [
        { name: 'opus', model: 'claude-opus-5-5', effort: 'medium', members: ['meta-batch-slot-1'], capacity: 5 },
        { name: 'sonnet', model: 'claude-sonnet-5-5', effort: 'high', members: ['meta-batch-slot-6'], capacity: 5 }
      ]
    });
    writeFile(path.join(repo.root, '.claude/skills/write-satellite-batch/SKILL.md'),
      '---\nname: write-satellite-batch\ndescription: "Fixture batch worker"\nmodel: claude-sonnet-5-5\neffort: high\nargument-kind: handoff\noutput-type: log\n---\n\n# write-satellite-batch\n');
    const objective = path.join(repo.control, 'verify', 'objective.txt');
    writeFile(objective, 'Repair each unit per its spec_path brief.\n');
    const handoffDir = path.join(repo.control, 'repair-handoffs');
    const repairRun = await runScript(repo, BATCH_LANE, [
      'repair', repairsPath(repo), handoffDir, 'content-' + NETWORK_ID, '1',
      objective, '.spec/writing/logs/write-satellite-batch', 'content-writing', 'write-satellite-batch', handoff
    ]);
    expect(repairRun.code, 'batch-lane repair dispatches despite the body edit: ' + repairRun.stderr + repairRun.stdout).toBe(0);
    expect(fs.readdirSync(handoffDir).filter((f) => f.endsWith('.json')).length).toBeGreaterThan(0);

    const completion: RunResult = await runMain((): number => {
      const dispatch: SkillDispatch = {
        session_id: 'verify-sidecar-session',
        skill: gateHandoff.skill,
        handoff_path: handoff,
        log_path: gateHandoff.outputs.log_path,
        window_key: normalizeRepoRelative(handoff),
        opened_at: openedAt
      };
      mutateHookStateStrict((state) => {
        state.skill_dispatches = { ...state.skill_dispatches, [dispatch.window_key]: dispatch };
      });
      expect(completeDispatchResult(dispatch, { skillName: dispatch.skill, argsPath: handoff, handoff: gateHandoff }))
        .toMatchObject({ outcome: 'passed', log: dispatch.log_path });
      return 0;
    }, [], { repoRoot: repo.root, specRoot: path.join(repo.root, '.spec') });
    expect(completion.code, completion.stderr).toBe(0);

    // Negative control: with the sidecar deleted the same edited log is the
    // #877 failure shape again — the lane must refuse.
    fs.rmSync(sidecarAbs);
    const handoffDir2 = path.join(repo.control, 'repair-handoffs-negative');
    const refuseRun = await runScript(repo, BATCH_LANE, [
      'repair', repairsPath(repo), handoffDir2, 'content-' + NETWORK_ID, '1',
      objective, '.spec/writing/logs/write-satellite-batch', 'content-writing', 'write-satellite-batch', handoff
    ]);
    expect(refuseRun.code, 'without the sidecar the HALT body line must refuse: ' + refuseRun.stderr).toBe(1);
    expect(refuseRun.stderr).toContain('GATE_LOG_HALTED');
  });

  test('a halt verdict stamps facts.halt in the sidecar and the log carries no frontmatter', async () => {
    const repo = makeRepo();
    writeConfig(repo, ['site-1']);
    writeLedger(repo, ['site-1'], null);
    // No providers file: loadInputs halts VERIFY_PROVIDERS before any output.
    writeLinkPlan(repo, 'site-1', 'home', [{ slug: 'page-01' }], 'page-01');
    writePage(repo, 'site-1', 'page-01', 'article', LINKED_BODY);
    writeBrief(repo, 'site-1', 'page-01', 'article', CLIENT);
    writeEvidence(repo, 'site-1', 'page-01');
    writeWeaveManifest(repo, 'site-1', [{ slug: 'page-01', kind: 'article' }]);
    const handoff = writeGateHandoff(repo);

    const run = await runVerify(repo, handoff);
    expect(run.code, 'halt exits 1: ' + run.stdout).toBe(1);

    const logAbs = path.join(repo.control, 'verify', 'verify.log');
    const sidecarAbs = logAbs + '.facts.yaml';
    expect(fs.existsSync(sidecarAbs), 'sidecar written on a halt verdict').toBe(true);
    const sidecarText = fs.readFileSync(sidecarAbs, 'utf8');
    expect(sidecarText).toContain('result: FAILED');
    expect(sidecarText).toMatch(/^halt: VERIFY_PROVIDERS/m);
    const logBytes = fs.readFileSync(logAbs, 'utf8');
    expect(logBytes.startsWith('---'), 'the log carries no facts frontmatter').toBe(false);
    expect(logBytes).toContain('halt_detail: VERIFY_PROVIDERS');
  });

  test('sidecar: verify-network.ts holds no hand-written log frontmatter assembly', () => {
    const source = fs.readFileSync(VERIFY, 'utf8');
    expect(source.includes('writeFileSync(logAbs'), 'the script no longer assembles the log by hand').toBe(false);
  });
});
