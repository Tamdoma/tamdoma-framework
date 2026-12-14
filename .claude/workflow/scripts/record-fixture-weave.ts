#!/usr/bin/env bun
/**
 * RECORD FIXTURE WEAVE - re-records named content units of the checked-in
 * satellite fixture network (sites/<site>/04-content) through real
 * write-satellite-batch sessions inside a scratch consumer built from this
 * worktree's committed HEAD, the way record-satellite-write-stage.ts records
 * the Summit fixture.
 *
 * Usage:
 *   bun .claude/workflow/scripts/record-fixture-weave.ts \
 *     --grant "<approved literal>" --units site-N/<slug>[,site-M/<slug>|site-M/chrome]... \
 *     --max-sessions <n>
 *
 * A named page slug is re-recorded in create mode: an open update cycle plus a
 * removed weave-manifest makes the real prepare-briefs.ts emit every sitemap
 * unit, batch-lane reconcile --retire removes the unnamed ones, and one batch
 * session per emitted handoff writes the named units. A named 'chrome' unit plants a
 * deterministic nav-label defect that the real verify flags into the chrome
 * repair bucket, then the real repair lane rewrites chrome.json. Real
 * finalize-network.ts runs, then the real content-verify copy cycle: collect,
 * one copy-verdict judgment session, rerun, at most one repair round and one
 * recheck session. Recording meta lands under the touched sites' 04-content,
 * then the scratch consumer and its ~/.claude.json trust keys are removed.
 *
 * Exits 2 on usage (missing/wrong --grant, missing --units, a unit that is
 * neither a page in the site's sitemap nor its chrome unit, a missing or
 * invalid --max-sessions), 1 on any run failure after removing the scratch
 * consumer and trust keys.
 */

import { writeBatchParent } from './lib/batch-parent';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { execFileSync } from 'node:child_process';
import {
  checkChildTier,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from './lib/session-trace';
import {
  createReplayConsumer,
  type ReplayConsumer,
} from './lib/satellite-replay-consumer';
import {
  advanceChecked,
  advanceOrdinary,
  applyConsumerEnv,
  bootstrapWorkspaceState,
  consumerPaths,
  enterBlueprint,
  launchChecked,
  releaseLease,
  repoRel,
  runBatchChunk,
  runBun,
  runRepairSession,
  skillPrompt,
  spawnBun,
  watchDispatchCapture,
  readPinnedTier,
  slotGroupMembers,
  type BatchChunkJob,
  type BatchChunkSeams,
  type ConsumerPaths,
} from './run-satellite-live-replay';
import { sealSkippedReview } from './lib/skipped-review-seal';
// Workspace and skill modules load lazily through ROOT: the test copies this
// script into a scratch checkout where only workflow paths exist, so these
// cannot be static imports.
type FixtureRunner = typeof import('../../workspaces/seo/satellite-network/test/run-fixture-network');
type UpdateCycleLib = typeof import('../../workspaces/seo/satellite-network/lib/update-cycle');
type SatelliteLedger = typeof import('../../workspaces/seo/satellite-network/scripts/satellite-ledger');
type WeaveContract = typeof import('../../skills/write-satellite-content/scripts/content-weaver-contract');
type CycleSite = import('../../workspaces/seo/satellite-network/lib/update-cycle').CycleSite;
type ClaimBinding = import('../../skills/write-satellite-content/scripts/content-weaver-contract').ClaimBinding;
type TopicBinding = import('../../skills/write-satellite-content/scripts/content-weaver-contract').TopicBinding;
type ProvidersDossier = import('../../skills/write-satellite-content/scripts/content-weaver-contract').ProvidersDossier;
type DirectionDoc = import('../../skills/write-satellite-content/scripts/editorial-direction').DirectionDoc;

async function loadModule<T>(rel: string): Promise<T> {
  return (await import(path.join(ROOT, rel))) as T;
}

const RUNNER_REL = '.claude/workspaces/seo/satellite-network/test/run-fixture-network.ts';

// Workspace libs sit next to the runner outside the test dir; resolve them
// from the runner's real path so a symlinked test checkout lands on the same
// files.
const runnerSibling = (rel: string): Promise<string> =>
  Promise.resolve(path.join(path.dirname(fs.realpathSync(path.join(ROOT, RUNNER_REL))), rel));

const fixtureRunner = (): Promise<FixtureRunner> =>
  loadModule(RUNNER_REL);
const updateCycleLib = async (): Promise<UpdateCycleLib> =>
  (await import(await runnerSibling('../lib/update-cycle.ts'))) as UpdateCycleLib;
const satelliteLedger = async (): Promise<SatelliteLedger> =>
  (await import(await runnerSibling('../scripts/satellite-ledger.ts'))) as SatelliteLedger;
const weaveContract = (): Promise<WeaveContract> =>
  loadModule('.claude/skills/write-satellite-content/scripts/content-weaver-contract.ts');

const ROOT: string = path.resolve(__dirname, '../../..');
export const NETWORK_ID = 'fixture-network-2026-q1';
export const FIXTURE_ROOT: string = path.join(ROOT, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network');
export const GRANT = 'fixture-weave re-record under the 2026-11-11 operator grant';
export const captureCommand = (maxSessions: number): string[] =>
  ['bun', '.claude/workflow/scripts/record-fixture-weave.ts', '--grant', GRANT, '--max-sessions', String(maxSessions)];

const PREP_SCRIPT = '.claude/skills/write-satellite-content/scripts/prepare-briefs.ts';
const DIRECTION_CHECK = '.claude/skills/write-satellite-content/scripts/check-editorial-direction.ts';
const FINALIZE_SCRIPT = '.claude/skills/write-satellite-content/scripts/finalize-network.ts';
const VERIFY_SCRIPT = '.claude/skills/write-satellite-content/scripts/verify-network.ts';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const CONTENT_MANIFEST = '_content-manifest.yaml';
const CONTENT_LOG_DIR = '.spec/writing/logs/write-satellite-batch';
const GATE_SKILL = 'write-satellite-content';
const CAPTURE_DIR_REL = '.temp/hook-capture';
const BLUEPRINT = 'satellite-network-v2';
const STRIPPED_SESSION_ENV: string[] = ['CLAUDE_CODE_SUBAGENT_MODEL', 'CLAUDE_CODE_SUBAGENT_MODEL_FORCE', 'CLAUDE_CODE_EFFORT_LEVEL'];
const DISPATCH_BIND_TIMEOUT_MS = 900_000;
// Grant bounds (grants[2], 2026-11-06): at most 24 sessions per run, of
// which at most 2 are copy-cycle judgment. Create, mechanical and copy repair
// sessions share one batch-type pool; the counters are asserted before every
// launch so an over-budget run aborts instead of launching.
const MAX_COPY_JUDGMENT_SESSIONS = 2;
const MAX_BATCH_SESSIONS = 22;
const MAX_INVOCATION_SESSIONS = MAX_BATCH_SESSIONS + MAX_COPY_JUDGMENT_SESSIONS;

let SCRATCH_ROOT: string;
let EVIDENCE_DIR: string;

// Every create launch passes guardBatch inside the launch seam, so the
// session limit trips at the actual launch: a run needing n+1 sessions
// launches exactly n.
const batchSeams = (budget: SessionBudget): BatchChunkSeams => ({
  launch: async (job) => {
    guardBatch(budget);
    return import('./lib/session-trace').then((m) => m.launchSkillSessionAsync(job.launch));
  },
  watchDispatch: (_job, watch) => watchDispatchCapture({ ...watch, timeoutMs: DISPATCH_BIND_TIMEOUT_MS }),
  release: releaseLease,
});

class UsageError extends Error {}

function fail(message: string): never {
  throw new Error('[record-fixture-weave] ' + message);
}

function usageFail(message: string): never {
  throw new UsageError('[record-fixture-weave] ' + message);
}

function log(message: string): void {
  console.log('[record-fixture-weave] ' + message);
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function writeJson(absPath: string, value: unknown): void {
  writeText(absPath, JSON.stringify(value, null, 2) + '\n');
}

function readJson<T>(absPath: string): T {
  return JSON.parse(fs.readFileSync(absPath, 'utf8')) as T;
}

const sha256File = (p: string): string => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');

// ---------- unit parsing ----------

export interface UnitSpec { siteId: string; slug: string } // slug 'chrome' names the site's chrome unit

const UNIT_PATTERN = /^(site-[1-4])\/([a-z0-9-]+)$/;

export function parseArgs(argv: string[]): { units: UnitSpec[]; maxSessions: number } {
  const grantIdx = argv.indexOf('--grant');
  const unitsIdx = argv.indexOf('--units');
  const maxIdx = argv.indexOf('--max-sessions');
  if (grantIdx === -1 || argv[grantIdx + 1] !== GRANT) {
    usageFail('usage: record-fixture-weave.ts --grant "<approved literal>" --units site-N/<slug>[,site-M/<slug>|site-M/chrome]... --max-sessions <n>');
  }
  const rawMax = maxIdx === -1 ? undefined : argv[maxIdx + 1];
  if (rawMax === undefined || !/^\d+$/.test(rawMax) || Number(rawMax) < 1 || Number(rawMax) > MAX_INVOCATION_SESSIONS) {
    usageFail('--max-sessions requires a whole number of sessions from 1 to ' + MAX_INVOCATION_SESSIONS);
  }
  const maxSessions = Number(rawMax);
  if (unitsIdx === -1 || argv[unitsIdx + 1] === undefined || argv[unitsIdx + 1] === '') {
    usageFail('--units requires a comma list of site-N/<slug> or site-N/chrome');
  }
  const units: UnitSpec[] = [];
  for (const token of argv[unitsIdx + 1].split(',')) {
    const m = UNIT_PATTERN.exec(token);
    if (m === null) usageFail('unit ' + JSON.stringify(token) + ' is not site-N/<slug> or site-N/chrome');
    const slug = m[2];
    if (slug !== 'chrome') {
      const page = path.join(FIXTURE_ROOT, 'sites', m[1], '04-content', 'pages', slug + '.md');
      if (!fs.existsSync(page)) usageFail('unit ' + token + ': no recorded page ' + m[1] + '/04-content/pages/' + slug + '.md');
    }
    units.push({ siteId: m[1], slug });
  }
  if (units.length === 0) usageFail('--units lists no units');
  return { units, maxSessions };
}

// ---------- evidence synthesis (unnamed units keep recorded bytes) ----------

interface ManifestPageEntry {
  slug: string;
  kind: string;
  generation: { source: string; session_id?: string; tool_use_id?: string; body_sha256: string };
  links: { kind: string; anchor_text: string; anchor_type: string; target_url: string; position: string }[];
  anchor_judgments_body_sha256: string;
  anchor_judgments: unknown[];
}

interface WeaveManifest {
  _schema_version: string;
  site_id: string;
  placed_dilutor_urls: { site_id: string; page_slug: string; url: string }[];
  pages: ManifestPageEntry[];
}

const sha256Text = (text: string): string => crypto.createHash('sha256').update(text).digest('hex');

// Bindings for every dossier fact, rating, review count and ranking-evidence
// row of every provider in the site's geography: candidate bindings are cheap
// (coverage only needs the printed number's own binding to resolve and be
// covered), so synthesize all and let verify's claim-binding check report
// any recorded body they no longer cover as a baseline finding.
function synthesizedBindings(dossier: ProvidersDossier, targetCity: string): { bindings: ClaimBinding[]; geography: ProvidersDossier['geographies'][number] | null } {
  const geography = dossier.geographies.find((g) => g.target_city === targetCity) ?? null;
  if (geography === null) return { bindings: [], geography };
  const bindings: ClaimBinding[] = [];
  for (const provider of geography.providers) {
    const push = (kind: ClaimBinding['dossier_ref']['kind'], key: string, source_url: string, observed_at: string, claim: string): void => {
      bindings.push({ claim, provider: provider.name, dossier_ref: { kind, key }, source_url, observed_at });
    };
    for (const fact of provider.facts) push('fact', fact.claim, fact.source_url, fact.observed_at, fact.claim);
    if (provider.google_rating != null) push('google_rating', 'google_rating', provider.google_rating.source_url, provider.google_rating.observed_at, 'Google rating ' + String(provider.google_rating.value));
    if (provider.google_review_count != null) push('google_review_count', 'google_review_count', provider.google_review_count.source_url, provider.google_review_count.observed_at, String(provider.google_review_count.value) + ' Google reviews');
  }
  for (const entry of geography.ranking.evidence) {
    bindings.push({ claim: geography.ranking.criterion + ' ' + String(entry.value), provider: entry.provider, dossier_ref: { kind: 'ranking_evidence', key: geography.ranking.criterion }, source_url: entry.source_url, observed_at: entry.observed_at });
  }
  return { bindings, geography };
}

// Evidence for one unnamed page, derived from the recorded weave-manifest
// entry plus the recorded page bytes. It exists so the real finalize rebuilds
// the manifest over the whole keep-set and the real verify checks the page
// against a generation stamp; named units' evidence comes from the session,
// never from this function.
export async function synthesizeEvidence(input: {
  siteRootAbs: string;
  slug: string;
  entry: ManifestPageEntry;
  dossier: ProvidersDossier;
  targetCity: string;
}): Promise<Record<string, unknown>> {
  const contract = await weaveContract();
  const pagePath = path.join(input.siteRootAbs, '04-content', 'pages', input.slug + '.md');
  const doc = contract.parseMarkdownDocument(fs.readFileSync(pagePath, 'utf8'));
  const bodyHash = sha256Text(doc.body);
  const meta = typeof doc.frontmatter.meta_description === 'string' && doc.frontmatter.meta_description.length > 0
    ? doc.frontmatter.meta_description
    : fail('synthesize evidence: ' + input.slug + ' page frontmatter has no meta_description');
  const { bindings } = synthesizedBindings(input.dossier, input.targetCity);
  const topicBindings: TopicBinding[] = [];
  contract.assertTopicBindings(topicBindings, [], doc.body);
  if (input.entry.generation.body_sha256 !== bodyHash) {
    fail('synthesize evidence: ' + input.slug + ' recorded body hash differs from manifest generation stamp');
  }
  if (input.entry.anchor_judgments_body_sha256 !== bodyHash) {
    fail('synthesize evidence: ' + input.slug + ' recorded body hash differs from manifest anchor-judgments hash');
  }
  return {
    _schema_version: '1.0.0',
    slug: input.slug,
    meta_description: meta,
    anchor_judgments_body_sha256: bodyHash,
    anchor_judgments: input.entry.anchor_judgments,
    claim_bindings: bindings,
    topic_bindings: topicBindings,
    applied_ideas: [],
    generation: {
      source: 'session',
      session_id: input.entry.generation.session_id ?? 'fixture-recorded',
      tool_use_id: input.entry.generation.tool_use_id ?? 'fixture-recorded',
      body_sha256: bodyHash,
    },
  };
}

// Deterministic editorial direction per named site (prep route's direction
// step, recorder-owned like buildChrome in the Summit recorder): persona
// fields supply reader purpose and facts, and intents mix the identity text
// in so no two sites share a normalized sequence.
export function buildDirection(siteId: string, persona: { editorial_identity?: { site_reason?: string; topic_focus?: string; research_method?: string } }, pageKinds: string[]): DirectionDoc {
  const identity = persona.editorial_identity ?? {};
  const reason = identity.site_reason ?? fail('buildDirection: ' + siteId + ' persona has no editorial_identity.site_reason');
  const focus = identity.topic_focus ?? fail('buildDirection: ' + siteId + ' persona has no editorial_identity.topic_focus');
  const method = identity.research_method ?? fail('buildDirection: ' + siteId + ' persona has no editorial_identity.research_method');
  const section_intents: Record<string, string[]> = {};
  for (const kind of [...pageKinds].sort()) {
    section_intents[kind] = [
      'Serve the reader whose need this ' + kind + ' page answers under: ' + reason,
      'Stay inside the coverage: ' + focus,
      'State only what the method supports: ' + method,
    ];
  }
  return {
    _schema_version: '1.0.0',
    site_id: siteId,
    reader_purpose: 'Readers checking the coverage this site promises: ' + focus,
    required_facts: [focus, method],
    section_intents,
  };
}

// ---------- manifest post-merge ----------

// finalize's rebuilt manifest takes named units' entries verbatim; unnamed
// entries and the timestamps of already-placed dilutor rows restore the
// recorded bytes so the weave manifest changes only in the named units'
// entries.
export function mergeManifest(recorded: WeaveManifest, finalized: WeaveManifest, namedSlugs: ReadonlySet<string>): WeaveManifest {
  const recordedBySlug = new Map(recorded.pages.map((p) => [p.slug, p]));
  const pages = finalized.pages.map((p) => namedSlugs.has(p.slug) ? p : (recordedBySlug.get(p.slug) ?? fail('merge: finalized page ' + p.slug + ' not in recorded manifest')));
  for (const slug of recordedBySlug.keys()) {
    if (!finalized.pages.some((p) => p.slug === slug)) fail('merge: recorded page ' + slug + ' dropped by finalize');
  }
  // placed_dilutor_urls rows are per-page facts: unnamed slugs' rows are
  // recorded bytes (the regenerated dilutor set differs from the recorded
  // one); named slugs' rows are the session's and come from finalize.
  const placed: WeaveManifest['placed_dilutor_urls'] = [];
  const emittedNamed = new Set<string>();
  const namedRows = finalized.placed_dilutor_urls.filter((r) => namedSlugs.has(r.page_slug));
  for (const row of recorded.placed_dilutor_urls) {
    if (namedSlugs.has(row.page_slug)) {
      if (!emittedNamed.has(row.page_slug)) {
        emittedNamed.add(row.page_slug);
        placed.push(...namedRows.filter((r) => r.page_slug === row.page_slug));
      }
    } else {
      placed.push(row);
    }
  }
  for (const row of namedRows) {
    if (!emittedNamed.has(row.page_slug)) {
      emittedNamed.add(row.page_slug);
      placed.push(row);
    }
  }
  return { ...finalized, pages, placed_dilutor_urls: placed };
}

// ---------- copy verdict cycle ----------

interface RepairEntry { unit_id: string; kind: string; items: string[] }

export interface CopyFinding {
  finding: string;
  reference?: number;
  pages: { site_id: string; slug: string; passage: string; direction?: string }[];
}

export function scopeCopyReview(entries: readonly RepairEntry[], findings: readonly CopyFinding[], namedUnits: ReadonlySet<string>): { entries: RepairEntry[]; carried: CopyFinding[] } {
  const citedUnits: Set<string> = new Set(findings.flatMap((finding) => finding.pages.map((page) => page.site_id + '/' + page.slug)));
  return {
    entries: entries.flatMap((entry): RepairEntry[] => {
      const items: string[] = entry.items.filter((item) => !item.startsWith('cross_site_copy_review:') || !citedUnits.has(entry.unit_id) || namedUnits.has(entry.unit_id));
      return items.length === 0 ? [] : [{ ...entry, items }];
    }),
    carried: findings.filter((finding) => !finding.pages.some((page) => namedUnits.has(page.site_id + '/' + page.slug))),
  };
}

interface VerifyRound {
  kind: 'accepted' | 'repairs' | 'verdict_needed';
  entries: RepairEntry[];
  gateId: string;
}

function readEnvelope(repairsAbs: string): { repairs?: { unit_id?: unknown; kind?: unknown; items?: unknown }[] } {
  return JSON.parse(fs.readFileSync(repairsAbs, 'utf8')) as { repairs?: { unit_id?: unknown; kind?: unknown; items?: unknown }[] };
}

function repairEntries(repairsAbs: string): RepairEntry[] {
  return (readEnvelope(repairsAbs).repairs ?? []).map((r) => ({
    unit_id: String(r.unit_id),
    kind: typeof r.kind === 'string' ? r.kind : '',
    items: Array.isArray(r.items) ? r.items.map((i) => String(i)) : [],
  }));
}

// One verify-network invocation on its own gate handoff: exit 0 means the
// script emitted repairs (possibly an empty envelope = accepted); exit 1
// naming COPY_VERDICT_* opens the judgment step; anything else halts.
function runVerifyRound(consumer: ReplayConsumer, paths: ConsumerPaths, gateId: string, repairsAbs: string): VerifyRound {
  const handoffAbs = path.join(paths.handoffDir, gateId + '.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1',
    id: gateId,
    skill: GATE_SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'content-verify',
    inputs: {
      mode: 'verify',
      network_id: NETWORK_ID,
      network_root: paths.networkOut,
    },
    verified_inputs: ['network_root'],
    outputs: {
      report_dir: path.dirname(repairsAbs),
      log_path: repoRel(consumer.root, path.join(paths.controlRoot, 'content-verify', gateId + '.log.json')),
    },
    user_confirmation: { proceed: true },
  });
  fs.rmSync(repairsAbs, { force: true });
  const run = spawnBun([VERIFY_SCRIPT, NETWORK_ID, handoffAbs], consumer.root);
  if (run.code === 0) {
    if (!fs.existsSync(repairsAbs)) fail('verify ' + gateId + ' exited 0 but wrote no repairs.json');
    return { kind: 'repairs', entries: repairEntries(repairsAbs), gateId };
  }
  const text = run.stderr + run.stdout;
  if (/COPY_VERDICT_(MISSING|STALE|INVALID)/.test(text)) return { kind: 'verdict_needed', entries: [], gateId };
  fail('verify ' + gateId + ' exited ' + run.code + ': ' + text.slice(-1500));
}

// ---------- sessions ----------

interface SessionBudget {
  launched: number;
  maxSessions: number;
  batchLaunches: number;
  batchMax: number;
  judgmentSessions: number;
}

function guardBatch(budget: SessionBudget): void {
  if (budget.batchLaunches >= budget.batchMax) {
    fail('session guard: batch session ' + (budget.batchLaunches + 1) + ' exceeds budget ' + budget.batchMax);
  }
  if (budget.launched + 1 > budget.maxSessions) {
    fail('session guard: session ' + (budget.launched + 1) + ' exceeds --max-sessions ' + budget.maxSessions);
  }
  budget.batchLaunches += 1;
  budget.launched += 1;
}

async function judgmentSession(consumer: ReplayConsumer, paths: ConsumerPaths, handoffId: string, gateId: string, namedUnits: ReadonlySet<string>, budget: SessionBudget, sessions: SessionRecord[]): Promise<SkillDispatchRecord> {
  if (budget.judgmentSessions >= MAX_COPY_JUDGMENT_SESSIONS) {
    fail('session guard: copy judgment session ' + (budget.judgmentSessions + 1) + ' exceeds bound ' + MAX_COPY_JUDGMENT_SESSIONS);
  }
  const pin = readPinnedTier(consumer.root, GATE_SKILL);
  const handoffAbs = path.join(paths.handoffDir, handoffId + '.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1',
    id: handoffId,
    skill: GATE_SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'content-verify',
    objective: 'Run the verify route judgment step for network ' + NETWORK_ID + ': read seo/satellite-network/' + NETWORK_ID + '/00-network/copy-evidence.json and subroutines/shared/cross-site-copy-rule.md, then write 00-network/copy-verdict.json binding the evidence_sha256 exactly as subroutines/phases/verify.md step 3 specifies. The initial judgment covers every collected page. This recorder writes only inputs.recorder_named_units; findings citing no named unit are carried unchanged. On recheck, omit those carried findings and recheck only recorded findings citing a named unit, judging changed named pages against all peers as context.',
    session_run: { model: pin.model, effort: pin.effort },
    inputs: {
      mode: 'verify',
      network_id: NETWORK_ID,
      network_root: paths.networkOut,
      network_config_path: repoRel(consumer.root, paths.configPath),
      providers_path: repoRel(consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json')),
      gate_handoff_path: repoRel(consumer.root, path.join(paths.handoffDir, gateId + '.json')),
      recorder_named_units: [...namedUnits],
      copy_evidence_path: 'seo/satellite-network/' + NETWORK_ID + '/00-network/copy-evidence.json',
      copy_verdict_path: 'seo/satellite-network/' + NETWORK_ID + '/00-network/copy-verdict.json',
    },
    verified_inputs: ['network_root', 'network_config_path', 'providers_path', 'gate_handoff_path', 'copy_evidence_path'],
    outputs: {
      deliverable_dir: paths.networkOut + '/00-network',
      log_path: repoRel(consumer.root, path.join(paths.wsSpec, 'logs', 'writing', GATE_SKILL, new Date().toISOString().slice(0, 10) + '-' + handoffId + '.md')),
    },
  });
  if (budget.launched + 1 > budget.maxSessions) {
    fail('session guard: session ' + (budget.launched + 1) + ' exceeds --max-sessions ' + budget.maxSessions);
  }
  budget.launched += 1;
  const record = await launchChecked({
    consumer: consumer.root,
    prompt: skillPrompt(GATE_SKILL, path.relative(consumer.root, handoffAbs)),
    model: pin.model,
    effort: pin.effort,
  });
  releaseLease(consumer.root);
  budget.judgmentSessions += 1;
  sessions.push(record);
  const dispatch = record.dispatches.find((d) => d.skill === GATE_SKILL);
  if (dispatch === undefined) fail(handoffId + ': no ' + GATE_SKILL + ' dispatch captured');
  return dispatch;
}

// ---------- batch handoff emission ----------

// batch-lane create over the reconciled manifest emits one handoff per batch
// of at most units_per_batch named units, so a site can span several handoffs.
function emitCreateRound(consumer: ReplayConsumer, paths: ConsumerPaths, round: number): string[] {
  const manifestAbs = path.join(paths.artifactRoot, CONTENT_MANIFEST);
  const assignmentsAbs = path.join(paths.artifactRoot, '_batch-assignments.yaml');
  const roundDir = path.join(paths.controlRoot, 'content-handoffs', 'round-' + round);
  fs.mkdirSync(roundDir, { recursive: true });
  const objectiveAbs = path.join(roundDir, 'objective.md');
  writeText(objectiveAbs, 'Write each unit body and evidence draft per its spec_path brief, then run assemble-page.ts for page units.\n');
  const logDir = path.join(consumer.root, CONTENT_LOG_DIR);
  fs.mkdirSync(logDir, { recursive: true });
  runBun([
    BATCH_LANE, 'create', manifestAbs, assignmentsAbs, roundDir,
    'content-' + NETWORK_ID, String(round), objectiveAbs, logDir,
    writeBatchParent(consumer.root, BLUEPRINT, 'content-writing'), 'write-satellite-batch',
  ], consumer.root, 'batch-lane create round-' + round);
  return fs.readdirSync(roundDir).filter((file) => file.endsWith('.json')).sort().map((file) => path.join(roundDir, file));
}

// ---------- recording ----------

function copyIfExists(src: string, dest: string): void {
  if (fs.existsSync(src)) {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
  }
}

function sessionCostUsd(consumer: ReplayConsumer, session: SessionRecord): number {
  const result = readJson<{ total_cost_usd?: unknown }>(path.join(consumer.root, CAPTURE_DIR_REL, 'result-' + session.session_id + '.json'));
  if (typeof result.total_cost_usd !== 'number') fail('result file for session ' + session.session_id + ' carries no numeric total_cost_usd');
  return result.total_cost_usd;
}

function readTranscript(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

interface TierRecord { pass: boolean; failure: string | null; model: string; effort: string }

function tierCheck(dispatch: SkillDispatchRecord, expected: { model: string; effort: string }): TierRecord {
  const verdict = checkChildTier(
    dispatch,
    { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) },
    expected,
  );
  return { pass: verdict.pass, failure: verdict.failure, ...expected };
}

// ---------- fixture hashing for the byte guard ----------

function hashTree(rootAbs: string): Map<string, string> {
  const out = new Map<string, string>();
  const walk = (dir: string): void => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(p);
      else if (entry.isFile()) out.set(path.relative(rootAbs, p), sha256File(p));
    }
  };
  walk(rootAbs);
  return out;
}

// ---------- main record attempt ----------

interface CycleSeed { cycleId: string; sites: string[] }

async function seedCycle(paths: ConsumerPaths, namedSites: string[], config: { sites: { site_id: string; site_type: string }[] }, networkRel: string): Promise<CycleSeed> {
  const { openUpdateCycle, addOpenCycleSite } = await updateCycleLib();
  const { updateNetworkLedger } = await satelliteLedger();
  const cycleId = 'fixture-weave-rerecord-' + new Date().toISOString().replace(/[:.]/g, '-');
  const ledgerAbs = path.join(paths.controlRoot, 'ledger.json');
  if (!fs.existsSync(ledgerAbs)) {
    // The real upstream seeds this ledger via execNetworkInit; a stubbed
    // consumer still needs a schema-valid base for the cycle append.
    const now = new Date().toISOString();
    writeJson(ledgerAbs, {
      _schema_version: '0.4.0',
      network_id: NETWORK_ID,
      config_hash: sha256File(paths.configPath),
      current_state: 'live',
      created_at: now,
      updated_at: now,
      sites: config.sites.map((s) => ({
        site_id: s.site_id,
        site_type: s.site_type,
        current_state: 'live',
        artifact_root: networkRel + '/' + s.site_id,
        domain: null,
        drip_state: 'archived',
        drip_last_run_ts: null,
        last_updated_at: now,
      })),
      phase_log: [],
      drip_history: null,
      teardown: null,
      indexing: null,
      operator_intents: null,
    });
  }
  await updateNetworkLedger(ledgerAbs, (current) => {
    let next = openUpdateCycle(current, { cycle_id: cycleId, opened_at: new Date().toISOString(), sites: [], gate_intent: null });
    for (const siteId of namedSites) {
      const site: CycleSite = {
        site_id: siteId,
        suggestions_sha256: sha256Text('fixture-weave-recorder:' + cycleId + ':' + siteId),
        ideas: [],
        state: 'open',
        baseline: 'none',
      };
      next = addOpenCycleSite(next, cycleId, site);
    }
    return next;
  });
  return { cycleId, sites: namedSites };
}

async function recordAttempt(startedAt: number, units: UnitSpec[], maxSessions: number): Promise<void> {
  const namedSites = [...new Set(units.map((u) => u.siteId))];
  const namedPageUnits = new Set(units.filter((u) => u.slug !== 'chrome').map((u) => u.siteId + '/' + u.slug));
  const namedChromeSites = new Set(units.filter((u) => u.slug === 'chrome').map((u) => u.siteId));
  const snapshot = new Map<string, Map<string, string>>();
  for (const siteId of namedSites) {
    snapshot.set(siteId, hashTree(path.join(FIXTURE_ROOT, 'sites', siteId)));
  }

  const consumer: ReplayConsumer = await createReplayConsumer(EVIDENCE_DIR);
  applyConsumerEnv(consumer);
  for (const key of STRIPPED_SESSION_ENV) delete process.env[key];
  const paths: ConsumerPaths = consumerPaths(consumer.root, NETWORK_ID);
  // In-process spec-path resolution and every upstream exec call must follow
  // the consumer roots from here on.
  process.env.TAMDOMA_TEST_SPEC_ROOT = paths.specRoot;
  process.chdir(consumer.root);
  const batchPin = readPinnedTier(consumer.root, 'write-satellite-batch');
  const gatePin = readPinnedTier(consumer.root, GATE_SKILL);
  const models = [...new Set([batchPin.model, gatePin.model])];
  writeJson(path.join(consumer.root, '.claude', 'settings.json'), {
    ...readJson<Record<string, unknown>>(path.join(consumer.root, '.claude', 'settings.json')),
    availableModels: models,
  });

  // Upstream: real fixture producers rebuild the plan inside the consumer,
  // then the recorded 04-content lands per execWeaveCopy.
  const runner = await fixtureRunner();
  const ctx: import('../../workspaces/seo/satellite-network/test/run-fixture-network').Ctx = {
    runRoot: consumer.root,
    artifactRoot: paths.artifactRoot,
    controlRoot: paths.controlRoot,
    report: [],
  };
  fs.mkdirSync(paths.controlRoot, { recursive: true });
  fs.mkdirSync(paths.artifactRoot, { recursive: true });
  fs.copyFileSync(path.join(FIXTURE_ROOT, 'control', 'satellite-network-config.json'), paths.configPath);
  for (const rel of walkRel(path.join(FIXTURE_ROOT, '00-network'))) {
    const dest = path.join(paths.artifactRoot, '00-network', rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(FIXTURE_ROOT, '00-network', rel), dest);
  }
  await runner.execNetworkInit(ctx);
  await runner.execProviderBuild(ctx);
  await runner.execPoolBuild(ctx);
  await runner.execNetworkPlan(ctx);
  await runner.execPersonas(ctx);
  await runner.execSitemaps(ctx);
  // execWeaveCopy is the recorded-content handoff in the real runner; the
  // recorder also seeds the checked-in tree directly so a stubbed upstream
  // still leaves the same on-disk state.
  await runner.execWeaveCopy(ctx);
  for (const rel of walkRel(path.join(FIXTURE_ROOT, 'sites'))) {
    const dest = path.join(paths.artifactRoot, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(FIXTURE_ROOT, 'sites', rel), dest);
  }
  // execWeaveCopy's other half under a stubbed upstream: derive the writer
  // bodies staging the weave never recorded. It is byte-stable on the
  // committed manifests (no fixture page carries a body-position client
  // link), so a real upstream leaves the same state either way — and the
  // review lane's record scan needs the staging to exist at all.
  const { rebuildSessionBodies } = await import(await runnerSibling('../lib/session-bodies.ts'));
  for (const site of readJson<{ sites: { site_id: string }[] }>(paths.configPath).sites) {
    const contentAbs = path.join(paths.artifactRoot, site.site_id, '04-content');
    if (fs.existsSync(path.join(contentAbs, 'weave-manifest.json'))) rebuildSessionBodies(contentAbs);
  }
  for (const siteId of namedSites) {
    copyIfExists(
      path.join(FIXTURE_ROOT, 'sites', siteId, '07-build', 'build-record.json'),
      path.join(paths.artifactRoot, siteId, '07-build', 'build-record.json'),
    );
  }

  const config = readJson<{ sites: { site_id: string; site_type: string; target_city?: string }[]; per_site_overrides?: { site_id: string; overrides?: Record<string, unknown> }[]; client: { name: string; website: string; primary_site?: string } }>(paths.configPath);
  const cycle = await seedCycle(paths, namedSites, config, 'seo/satellite-network/' + NETWORK_ID);
  const allowedUnit = (id: string): boolean => namedPageUnits.has(id) || (namedChromeSites.has(id.split('/')[0]) && id === id.split('/')[0] + '/chrome');
  const findingCode = (entry: RepairEntry): string[] => {
    const codes: string[] = entry.items.map((item) => item.split(':')[0].trim()).filter((c) => c !== '');
    if (codes.length === 0 && entry.kind !== '') codes.push(entry.kind);
    return codes;
  };
  bootstrapWorkspaceState(paths);
  enterBlueprint(consumer.root, NETWORK_ID);
  const prepPhases: [string, string][] = [
    ['foundation-init', 'network-research'],
    ['network-research', 'network-plan'],
    ['network-plan', 'content-prep'],
  ];
  for (const [from, to] of prepPhases) {
    advanceOrdinary(consumer.root, from, to);
  }

  // D1: open update cycle per named site + deleted weave-manifest => the real
  // prepare-briefs emits every sitemap unit in create mode.
  const recordedManifests = new Map<string, WeaveManifest>();
  for (const siteId of namedSites) {
    const manifestAbs = path.join(paths.artifactRoot, siteId, '04-content', 'weave-manifest.json');
    if (fs.existsSync(manifestAbs)) {
      recordedManifests.set(siteId, readJson<WeaveManifest>(manifestAbs));
      fs.rmSync(manifestAbs);
    }
    const sitemapAbs = path.join(paths.artifactRoot, siteId, '03-ia', 'sitemap.json');
    const personaAbs = path.join(paths.artifactRoot, siteId, '01-persona', 'persona.json');
    if (fs.existsSync(sitemapAbs) && fs.existsSync(personaAbs)) {
      const sitemap = readJson<{ pages: { page_kind: string }[] }>(sitemapAbs);
      const persona = readJson<{ editorial_identity?: { site_reason?: string; topic_focus?: string; research_method?: string } }>(personaAbs);
      writeJson(
        path.join(paths.artifactRoot, siteId, '04-content', 'editorial-direction.json'),
        buildDirection(siteId, persona, [...new Set(sitemap.pages.map((p) => p.page_kind))]),
      );
    }
  }

  runBun([PREP_SCRIPT, NETWORK_ID], consumer.root, 'prepare-briefs');
  runBun([DIRECTION_CHECK, paths.configPath, paths.networkOut, NETWORK_ID], consumer.root, 'check-editorial-direction');
  advanceOrdinary(consumer.root, 'content-prep', 'content-writing');

  // Retire every emitted unit the operator did not name, then emit the
  // named-only handoffs of round 2.
  const manifestAbs = path.join(paths.artifactRoot, CONTENT_MANIFEST);
  const manifestYaml = fs.existsSync(manifestAbs)
    ? (await import('js-yaml')).load(fs.readFileSync(manifestAbs, 'utf8')) as { units?: { unit_id?: unknown }[] }
    : { units: [] };
  const emittedIds = (manifestYaml.units ?? []).map((u) => String(u.unit_id));
  const retire = emittedIds.filter((id) => !namedPageUnits.has(id));
  if (retire.length > 0) {
    runBun([
      BATCH_LANE, 'reconcile', manifestAbs, path.join(paths.artifactRoot, '_batch-assignments.yaml'),
      '--skill', 'write-satellite-batch', '--retire', retire.join(','),
    ], consumer.root, 'batch-lane reconcile');
  }
  const handoffFiles = emitCreateRound(consumer, paths, 2);
  const budget: SessionBudget = {
    launched: 0,
    maxSessions,
    batchLaunches: 0,
    batchMax: MAX_BATCH_SESSIONS,
    judgmentSessions: 0,
  };
  for (const file of handoffFiles) {
    const doc = readJson<{ work?: { items?: { unit_id?: unknown }[] } }>(file);
    const ids = (doc.work?.items ?? []).map((item) => String(item.unit_id));
    if (!ids.every((id) => namedPageUnits.has(id))) {
      fail('handoff ' + file + ' holds unnamed units: ' + JSON.stringify(ids));
    }
  }

  const members = slotGroupMembers(consumer.root, 'write-satellite-batch');
  const jobs: BatchChunkJob[] = handoffFiles.map((file, i) => {
    const slot = members[i % members.length];
    const pin = readPinnedTier(consumer.root, slot);
    return {
      slot,
      handoff_rel: path.relative(consumer.root, file),
      launch: { consumer: consumer.root, prompt: skillPrompt(slot, path.relative(consumer.root, file)), model: pin.model, effort: pin.effort },
    };
  });
  // reconcile --retire physically removes every retired unit's output and
  // spec files; restore the unnamed units' recorded 04-content bytes from the
  // fixture so finalize and verify see the full keep-set.
  for (const siteId of namedSites) {
    const fixtureContent = path.join(FIXTURE_ROOT, 'sites', siteId, '04-content');
    const siteContent = path.join(paths.artifactRoot, siteId, '04-content');
    const namedSlugs = new Set(units.filter((u) => u.siteId === siteId && u.slug !== 'chrome').map((u) => u.slug));
    const recorded = recordedManifests.get(siteId);
    if (recorded !== undefined) {
      for (const entry of recorded.pages) {
        if (namedSlugs.has(entry.slug)) continue;
        copyIfExists(path.join(fixtureContent, 'pages', entry.slug + '.md'), path.join(siteContent, 'pages', entry.slug + '.md'));
        copyIfExists(path.join(fixtureContent, 'briefs', entry.slug + '.json'), path.join(siteContent, 'briefs', entry.slug + '.json'));
        copyIfExists(path.join(fixtureContent, 'bodies', entry.slug + '.body.md'), path.join(siteContent, 'bodies', entry.slug + '.body.md'));
      }
    }
    if (!namedChromeSites.has(siteId)) {
      copyIfExists(path.join(fixtureContent, 'chrome.json'), path.join(siteContent, 'chrome.json'));
    }
    writeJson(path.join(siteContent, 'weave-manifest.json'), recordedManifests.get(siteId) as WeaveManifest);
  }

  // Evidence for every unnamed keep-set page so baseline and final verify
  // check the same recorded bodies with the same reconstructed evidence.
  const contract = await weaveContract();
  const dossier = contract.loadProvidersDossier(path.join(paths.artifactRoot, '00-network', 'providers.json'));
  for (const siteId of namedSites) {
    const siteRootAbs = path.join(paths.artifactRoot, siteId);
    const cfgSite = config.sites.find((s) => s.site_id === siteId);
    const override = config.per_site_overrides?.find((o) => o.site_id === siteId)?.overrides;
    const targetCity = (override?.target_city as string | undefined) ?? cfgSite?.target_city;
    if (typeof targetCity !== 'string') fail('config site ' + siteId + ' has no target_city');
    const manifest = recordedManifests.get(siteId) ?? fail('evidence synthesis: ' + siteId + ' has no recorded manifest to rebuild keep-set evidence from');
    const namedSlugs = new Set(units.filter((u) => u.siteId === siteId && u.slug !== 'chrome').map((u) => u.slug));
    for (const entry of manifest.pages) {
      if (namedSlugs.has(entry.slug)) continue;
      const evidence = await synthesizeEvidence({
        siteRootAbs,
        slug: entry.slug,
        entry,
        dossier,
        targetCity,
      });
      writeJson(path.join(siteRootAbs, '04-content', 'evidence', entry.slug + '.json'), evidence);
    }
  }

  runBun([
    '.claude/workflow/scripts/enter-blueprint.ts', BLUEPRINT,
    '--bind', 'network_id=' + NETWORK_ID, '--at', 'content-review',
  ], consumer.root, 'enter baseline content-review');
  await sealSkippedReview({ networkRoot: paths.artifactRoot, label: 'weave-baseline', cwd: consumer.root });
  advanceOrdinary(consumer.root, 'content-review', 'content-verify');
  const baselineRound: VerifyRound = runVerifyRound(
    consumer, paths, 'content-verify-baseline', path.join(paths.artifactRoot, '08-review', 'baseline', 'repairs.json'),
  );
  const baseline: Map<string, Set<string>> = new Map();
  for (const entry of baselineRound.entries) {
    if (allowedUnit(entry.unit_id)) continue;
    const codes: Set<string> = baseline.get(entry.unit_id) ?? new Set<string>();
    for (const code of findingCode(entry)) codes.add(code);
    baseline.set(entry.unit_id, codes);
  }
  // A chrome-only run names no page unit, so round 2 emits no handoff and
  // content-writing admits no record its manifest gate could close on.
  // Chrome is written by the planted defect plus the verify repair wave, so
  // such a run skips content-writing and re-enters at content-review the way
  // the baseline does.
  const writesPages: boolean = jobs.length > 0;
  const sessions: SessionRecord[] = [];
  if (writesPages) {
    enterBlueprint(consumer.root, NETWORK_ID);
    for (const [from, to] of [...prepPhases, ['content-prep', 'content-writing']] as [string, string][]) {
      advanceOrdinary(consumer.root, from, to);
    }
    sessions.push(...await runBatchChunk(consumer, paths, 'content-writing', jobs, batchSeams(budget)));
    advanceChecked(consumer.root, 'content-writing', '--manifest', paths.networkOut + '/' + CONTENT_MANIFEST, 'content-finalize');
  }

  const finalizeContent = (): void => {
    runBun([FINALIZE_SCRIPT, NETWORK_ID], consumer.root, 'finalize-network');
    for (const siteId of namedSites) {
      const manifestPath: string = path.join(paths.artifactRoot, siteId, '04-content', 'weave-manifest.json');
      const namedSlugs: Set<string> = new Set(units.filter((unit) => unit.siteId === siteId && unit.slug !== 'chrome').map((unit) => unit.slug));
      const merged: WeaveManifest = mergeManifest(recordedManifests.get(siteId) as WeaveManifest, readJson<WeaveManifest>(manifestPath), namedSlugs);
      writeJson(manifestPath, merged);
    }
  };
  finalizeContent();
  if (writesPages) {
    advanceOrdinary(consumer.root, 'content-finalize', 'content-review');
  } else {
    runBun([
      '.claude/workflow/scripts/enter-blueprint.ts', BLUEPRINT,
      '--bind', 'network_id=' + NETWORK_ID, '--at', 'content-review',
    ], consumer.root, 'enter chrome-only content-review');
  }
  await sealSkippedReview({ networkRoot: paths.artifactRoot, label: 'weave-verify', cwd: consumer.root });
  advanceOrdinary(consumer.root, 'content-review', 'content-verify');

  // Chrome units: deterministic defect the real verify must flag into the
  // site/chrome repair bucket.
  const planted: { siteId: string; field: string; before_sha256: string; after_sha256: string }[] = [];
  for (const siteId of namedChromeSites) {
    const chromeAbs = path.join(paths.artifactRoot, siteId, '04-content', 'chrome.json');
    const before = sha256File(chromeAbs);
    const chrome = readJson<{ nav_labels: Record<string, string> }>(chromeAbs);
    const route = Object.keys(chrome.nav_labels).sort()[0];
    if (route === undefined) fail('chrome plant: ' + siteId + ' chrome.json has no nav_labels');
    chrome.nav_labels[route] = '';
    writeJson(chromeAbs, chrome);
    planted.push({ siteId, field: 'nav_labels:' + route, before_sha256: before, after_sha256: sha256File(chromeAbs) });
  }

  const repairsAbs = path.join(paths.artifactRoot, '08-review', 'repairs.json');
  const assertUnnamedPagesUnchanged = (): void => {
    for (const site of config.sites) {
      const fixturePages: string = path.join(FIXTURE_ROOT, 'sites', site.site_id, '04-content', 'pages');
      for (const rel of walkRel(fixturePages)) {
        const unit: string = site.site_id + '/' + path.basename(rel, '.md');
        if (!namedPageUnits.has(unit) && sha256File(path.join(fixturePages, rel)) !== sha256File(path.join(paths.artifactRoot, site.site_id, '04-content', 'pages', rel))) {
          fail('unnamed page changed in consumer: ' + unit);
        }
      }
    }
  };
  const checkOutsideBaseline = (entries: RepairEntry[]): void => {
    const novel: { unit_id: string; code: string }[] = [];
    for (const entry of entries) {
      if (allowedUnit(entry.unit_id)) continue;
      const set = baseline.get(entry.unit_id);
      for (const code of findingCode(entry)) {
        if (set === undefined || !set.has(code)) novel.push({ unit_id: entry.unit_id, code });
      }
    }
    if (novel.length > 0) fail('new findings outside named units: ' + JSON.stringify(novel));
  };

  let mechanicalRepairs = 0;
  let copyRepairs = 0;
  let gateSeq = 0;
  const nextGate = (): string => 'content-verify-gate-' + (++gateSeq);

  const runRepairWave = async (unitIds: string[], gateId: string, repairRound: number, copyRouted: boolean): Promise<void> => {
    const bad = unitIds.filter((id) => !allowedUnit(id));
    if (bad.length > 0) fail('verify findings outside named units: ' + JSON.stringify(bad));
    // batch-lane repair routes every repair on a batch group into its
    // handoff; feed it an envelope holding only the named units so baseline
    // findings never reach a repair session.
    const namedAbs = path.join(paths.artifactRoot, '08-review', 'repairs.named-' + repairRound + '.json');
    const envelope = readEnvelope(repairsAbs);
    writeJson(namedAbs, {
      ...envelope,
      repairs: (envelope.repairs ?? []).filter((entry) => allowedUnit(String(entry.unit_id))),
    });
    const roundDir = path.join(paths.controlRoot, 'content-handoffs', 'round-' + repairRound);
    fs.mkdirSync(path.join(consumer.root, CONTENT_LOG_DIR), { recursive: true });
    const out = runBun([
      BATCH_LANE, 'repair', repoRel(consumer.root, namedAbs), roundDir,
      'content-' + NETWORK_ID, String(repairRound),
      path.join(paths.controlRoot, 'content-handoffs', 'round-2', 'objective.md'),
      path.join(consumer.root, CONTENT_LOG_DIR),
      writeBatchParent(consumer.root, BLUEPRINT, 'content-writing'), 'write-satellite-batch',
      repoRel(consumer.root, path.join(paths.handoffDir, gateId + '.json')),
    ], consumer.root, 'batch-lane repair');
    const repairFiles = out.stdout.split('\n').map((l) => l.trim()).filter((l) => l.endsWith('.json'));
    for (const file of repairFiles) {
      const doc = readJson<{ work?: { items?: { unit_id?: unknown }[] } }>(file);
      const ids = (doc.work?.items ?? []).map((item) => String(item.unit_id));
      const outside = ids.filter((id) => !allowedUnit(id));
      if (outside.length > 0) fail('repair handoff ' + file + ' holds units outside named set: ' + JSON.stringify(outside));
      // Grant: sessions count against the run's batch-type bound. A
      // mechanical wave emits one handoff per units_per_batch slice, so a site
      // with more findings than one slice repairs in several sessions.
      guardBatch(budget);
      await runRepairSession(consumer, 'content-verify', file, [], sessions);
    }
    if (repairFiles.length === 0) fail('batch-lane repair emitted no handoffs for ' + JSON.stringify(unitIds));
    finalizeContent();
  };

  // Copy cycle: collect -> repairs or verdict -> judgment -> recheck, bounded.
  const carriedCopyFindings: Map<string, CopyFinding> = new Map();
  let round: VerifyRound = runVerifyRound(consumer, paths, nextGate(), repairsAbs);
  for (;;) {
    assertUnnamedPagesUnchanged();
    const copyFindings: CopyFinding[] = round.entries.some((entry) => entry.items.some((item) => item.startsWith('cross_site_copy_review:')))
      ? readJson<{ findings: CopyFinding[] }>(path.join(paths.artifactRoot, '00-network', 'copy-verdict.json')).findings
      : [];
    const scoped: ReturnType<typeof scopeCopyReview> = scopeCopyReview(round.entries, copyFindings, namedPageUnits);
    for (const finding of scoped.carried) carriedCopyFindings.set(JSON.stringify(finding), finding);
    const namedPending = scoped.entries.filter((e) => allowedUnit(e.unit_id)).map((e) => e.unit_id);
    // Gate after repair: a novel outside finding co-attributed with a named
    // unit (cross-site rules flag every member) clears when the named unit's
    // repair lands, so the refusal runs only once no named repair is pending.
    if (namedPending.length === 0) checkOutsideBaseline(scoped.entries);
    if (round.kind === 'verdict_needed' || (namedPending.length === 0 && budget.judgmentSessions === 0)) {
      await judgmentSession(consumer, paths, 'content-verify-copy-judgment-' + gateSeq, round.gateId, namedPageUnits, budget, sessions);
      round = runVerifyRound(consumer, paths, nextGate(), repairsAbs);
      continue;
    }
    if (namedPending.length === 0) break; // accepted: only baseline residue outside named units
    const copyRouted = namedPending.length > 0 && budget.judgmentSessions > 0;
    const repairRound = 3 + mechanicalRepairs + copyRepairs;
    if (copyRouted) copyRepairs += 1; else mechanicalRepairs += 1;
    await runRepairWave(namedPending, round.gateId, repairRound, copyRouted);
    // A body-changing repair leaves the initial weave-verify seal stale:
    // verify's review-due halt keys entries on the page-file body hash, so
    // re-seal before the rerun exactly as the harness skipped the initial
    // review. The whole-lane seal is already cheap and idempotent — it
    // rewrites entries with the current hashes through the same proof chain.
    await sealSkippedReview({ networkRoot: paths.artifactRoot, label: 'weave-repair-' + repairRound, cwd: consumer.root });
    round = runVerifyRound(consumer, paths, nextGate(), repairsAbs);
  }
  log('verify accepted after ' + gateSeq + ' gate round(s), ' + sessions.length + ' session(s)');

  // Tier checks for every captured dispatch.
  for (const session of sessions) {
    for (const dispatch of session.dispatches) {
      const expected = dispatch.skill === GATE_SKILL ? gatePin : batchPin;
      const check = tierCheck(dispatch, expected);
      if (!check.pass) fail('child tier check failed for ' + dispatch.skill + ': ' + JSON.stringify(check));
    }
  }

  // Write-back: named units' bytes plus merged manifests and meta, then the
  // byte-diff guard over every touched site.
  const totalCost = sessions.reduce((sum, s) => sum + sessionCostUsd(consumer, s), 0);
  for (const siteId of namedSites) {
    const siteContent = path.join(paths.artifactRoot, siteId, '04-content');
    const fixtureContent = path.join(FIXTURE_ROOT, 'sites', siteId, '04-content');
    const namedSlugs = new Set(units.filter((u) => u.siteId === siteId && u.slug !== 'chrome').map((u) => u.slug));
    const finalizedManifest = readJson<WeaveManifest>(path.join(siteContent, 'weave-manifest.json'));
    const merged = mergeManifest(recordedManifests.get(siteId) as WeaveManifest, finalizedManifest, namedSlugs);
    writeJson(path.join(fixtureContent, 'weave-manifest.json'), merged);
    for (const slug of namedSlugs) {
      copyIfExists(path.join(siteContent, 'pages', slug + '.md'), path.join(fixtureContent, 'pages', slug + '.md'));
      copyIfExists(path.join(siteContent, 'briefs', slug + '.json'), path.join(fixtureContent, 'briefs', slug + '.json'));
      copyIfExists(path.join(siteContent, 'evidence', slug + '.json'), path.join(fixtureContent, 'evidence', slug + '.json'));
    }
    if (namedChromeSites.has(siteId)) {
      copyIfExists(path.join(siteContent, 'chrome.json'), path.join(fixtureContent, 'chrome.json'));
    }
    // refusals*: restore recorded when the refusal sets match (byte-stable);
    // a real new refusal lands both consumer files and is named in meta.
    const refusalsConsumer = path.join(siteContent, 'refusals.json');
    const refusalsFixture = path.join(fixtureContent, 'refusals.json');
    if (fs.existsSync(refusalsConsumer) && fs.existsSync(refusalsFixture)) {
      const a = readJson<{ refusals: unknown[] }>(refusalsFixture);
      const b = readJson<{ refusals: unknown[] }>(refusalsConsumer);
      if (JSON.stringify(a.refusals) !== JSON.stringify(b.refusals)) {
        copyIfExists(refusalsConsumer, refusalsFixture);
        copyIfExists(path.join(siteContent, 'refusals-explained.md'), path.join(fixtureContent, 'refusals-explained.md'));
      }
    }
    writeJson(path.join(fixtureContent, 'recording-meta.json'), {
      capture_command: captureCommand(maxSessions),
      grant: GRANT,
      source_revision: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8', cwd: ROOT }).trim(),
      consumer_revision: consumer.revision,
      recorded_at_utc: new Date().toISOString(),
      cycle_id: cycle.cycleId,
      units: units.filter((u) => u.siteId === siteId).map((u) => u.slug),
      model: { batch: batchPin, verify_judgment: gatePin },
      available_models: models,
      sessions: sessions.map((s) => ({
        session_id: s.session_id,
        argv: s.argv,
        dispatches: s.dispatches.map((d) => ({ skill: d.skill, tool_use_id: d.tool_use_id })),
      })),
      total_cost_usd: totalCost,
      planted_chrome_defects: planted.filter((p) => p.siteId === siteId),
      verify_gate_rounds: gateSeq,
      copy_judgment_sessions: budget.judgmentSessions,
      verify_baseline_findings: Object.fromEntries([...baseline.entries()].filter(([unit]) => unit.split('/')[0] === siteId).map(([unit, codes]) => [unit, [...codes].sort()])),
      carried_copy_findings: [...carriedCopyFindings.values()],
      wall_seconds: Math.round((Date.now() - startedAt) / 1000),
    });
  }

  // Byte guard: nothing outside the allowed write set may differ.
  for (const siteId of namedSites) {
    const before = snapshot.get(siteId) as Map<string, string>;
    const after = hashTree(path.join(FIXTURE_ROOT, 'sites', siteId));
    const allowed = new Set<string>([
      '04-content/weave-manifest.json',
      '04-content/recording-meta.json',
      '04-content/refusals.json',
      '04-content/refusals-explained.md',
    ]);
    for (const u of units.filter((u) => u.siteId === siteId)) {
      if (u.slug === 'chrome') allowed.add('04-content/chrome.json');
      else {
        allowed.add('04-content/pages/' + u.slug + '.md');
        allowed.add('04-content/briefs/' + u.slug + '.json');
        allowed.add('04-content/evidence/' + u.slug + '.json');
      }
    }
    const diffs = [...after.entries()].filter(([rel, hash]) => before.get(rel) !== hash && !allowed.has(rel)).map(([rel]) => rel);
    const forbiddenMissing = [...before.keys()].filter((rel) => !after.has(rel));
    if (diffs.length > 0 || forbiddenMissing.length > 0) {
      fail('byte guard: fixture changed outside named units: ' + JSON.stringify({ changed: diffs, removed: forbiddenMissing }));
    }
  }
  log('recording written under ' + path.relative(ROOT, FIXTURE_ROOT) + '/sites/ for ' + namedSites.join(', '));
}

function walkRel(root: string, base = ''): string[] {
  if (!fs.existsSync(root)) return [];
  return fs.readdirSync(root, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(root, e.name);
    return e.isDirectory() ? walkRel(p, path.join(base, e.name)) : [path.join(base, e.name)];
  });
}

// ---------- cleanup ----------

function removeTrustKeys(): void {
  const store = path.join(os.homedir(), '.claude.json');
  const data = readJson<{ projects?: Record<string, unknown> }>(store);
  const kept = Object.entries(data.projects ?? {}).filter(([key]) => key !== SCRATCH_ROOT && !key.startsWith(SCRATCH_ROOT + path.sep));
  writeText(store, JSON.stringify({ ...data, projects: Object.fromEntries(kept) }, null, 2) + '\n');
}

function cleanup(): void {
  fs.rmSync(SCRATCH_ROOT, { recursive: true, force: true });
  const store = path.join(os.homedir(), '.claude.json');
  if (fs.existsSync(store)) removeTrustKeys();
  const remainingKeys = fs.existsSync(store)
    ? Object.keys(readJson<{ projects?: Record<string, unknown> }>(store).projects ?? {})
      .filter((key) => key === SCRATCH_ROOT || key.startsWith(SCRATCH_ROOT + path.sep)).length
    : 0;
  log('cleanup check: test ! -e ' + SCRATCH_ROOT + ' -> ' + (fs.existsSync(SCRATCH_ROOT) ? 'FAIL (exists)' : 'ok (absent)'));
  log('cleanup check: ~/.claude.json projects keys under ' + SCRATCH_ROOT + ' -> ' + remainingKeys);
  if (fs.existsSync(SCRATCH_ROOT) || remainingKeys !== 0) fail('cleanup incomplete');
}

export async function run(argv: string[]): Promise<number> {
  const { units, maxSessions } = parseArgs(argv);
  const startedAt = Date.now();
  SCRATCH_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'fixture-weave-record-'));
  EVIDENCE_DIR = path.join(SCRATCH_ROOT, 'consumer');
  log('scratch root: ' + SCRATCH_ROOT);
  try {
    await recordAttempt(startedAt, units, maxSessions);
  } catch (error) {
    try {
      cleanup();
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Recording and cleanup failed');
    }
    throw error;
  }
  cleanup();
  log('wall time: ' + Math.round((Date.now() - startedAt) / 1000) + 's');
  return 0;
}

if (import.meta.main) {
  run(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  }).catch((error) => {
    if (error instanceof UsageError) {
      process.stderr.write(error.message + '\n');
      process.exitCode = 2;
    } else {
      console.error(error);
      process.exitCode = 1;
    }
  });
}
