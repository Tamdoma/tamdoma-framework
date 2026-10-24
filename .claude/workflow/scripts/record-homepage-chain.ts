#!/usr/bin/env bun
/**
 * RECORD HOMEPAGE CHAIN - runs the one granted two-site paid run inside a
 * replay consumer and writes the homepage-chain spine recordings (plan
 * D1-D8/U3).
 *
 * The committed homepage-chain seed (fixture-network/homepage-chain/seed) is
 * placed in a consumer built from this worktree's committed HEAD and entered
 * at network-homepage-design. W1 plans directions, W2 writes display copy
 * (two write-satellite-content sessions side by side), W3 designs site-1 on a
 * slot while site-2 gets the planted look-alike (lib/homepage-lookalike.ts),
 * W4 builds + reviews + verifies into the site-2 design-review-request, W5
 * repairs site-2, and W6 rebuilds + re-reviews into both manifests'
 * acceptance. Every launch wave is spend-gated (USD 15 cap plus a
 * ledger-vs-result-files tamper check) and every dispatch is tier-checked.
 * The run root plus its ~/.claude.json trust keys are removed on success and
 * failure.
 *
 * Usage: bun .claude/workflow/scripts/record-homepage-chain.ts
 *          --grant "G23: the two-site rerun replacing failed G22 under per-session working roots and the sampled-route contrast check (operator, 2026-10-24)"
 * A refused or failed run exits non-zero after removing its run root and
 * trust keys; usage errors exit 2.
 */

import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  checkChildTier,
  launchSkillSessionAsync,
  type SessionRecord,
  type SkillDispatchRecord,
  type TranscriptEntry,
} from './lib/session-trace';
import {
  acceptConsumerTrust,
  createReplayConsumer,
  readTrapHits,
  type ReplayConsumer,
} from './lib/satellite-replay-consumer';
import {
  advanceChecked,
  advanceOrdinary,
  applyConsumerEnv,
  bootstrapWorkspaceState,
  consumerPaths,
  readPinnedTier,
  releaseLease,
  repoRel,
  runBatchChunk,
  runBun,
  runGatePhase,
  spawnBun,
  skillPrompt,
  watchDispatchCapture,
  writeAuditEvidence,
  type BatchChunkJob,
  type BatchChunkSeams,
  type BatchDispatchWatch,
  type ConsumerPaths,
  type PhaseEvent,
} from './run-satellite-live-replay';
import { instantiatePlantedLookalike, ensurePlantedPhotoSlots } from './lib/homepage-lookalike';
import { loadDesignFacts } from '../../skills/dev-render-satellite/scripts/homepage-design-render';
import { rebuildSessionBodies } from '../../workspaces/seo/satellite-network/lib/session-bodies';

const ROOT: string = path.resolve(__dirname, '../../..');
export const CHAIN_ROOT: string = path.join(ROOT, '.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain');
export const SEED_ROOT: string = path.join(CHAIN_ROOT, 'seed');
export const PLANTED_ROOT: string = path.join(CHAIN_ROOT, 'planted');
export const RECORDINGS_ROOT: string = path.join(CHAIN_ROOT, 'recordings');

const BLUEPRINT = 'satellite-network-v2';
const ENTER_BLUEPRINT = '.claude/workflow/scripts/enter-blueprint.ts';
const DESIGN_PREP_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/design-prep.ts';
const RECORD_DESIGN_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/record-design-step.ts';
const BUILD_SCRIPT = '.claude/skills/dev-render-satellite/scripts/run-sites.ts';
const REVIEW_PREP_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts';
const REVIEW_VERIFY_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts';
const UNIT_OUTCOMES_MODULE = '.claude/skills/_shared/scripts/unit-outcomes.ts';
const DESIGN_MANIFEST_REL = '00-network/homepage-design-manifest.yaml';
const REVIEW_MANIFEST_REL = '08-review/review-manifest.yaml';
const DISPATCH_MANIFEST_REL = '08-review/_dispatch-manifest.yaml';
const DESIGN_PHASE = 'network-homepage-design';
const REVIEW_PHASE = 'network-rendered-review';
const VERIFY_PHASE = 'network-review-verify';
const DESIGN_SKILL = 'design-satellite-homepage';
const CONTENT_SKILL = 'write-satellite-content';
const REVIEW_BATCH_SKILL = 'test-rendered-satellite-batch';
const REVIEW_GATE_SKILL = 'test-audit-satellite-network';
const SITE1 = 'site-1';
const SITE2 = 'site-2';
// The expected child tier per worker skill, matching each skill's own
// frontmatter pin. Design/review workers are forked opus/medium; the content
// worker is sonnet/high. Dispatches invoke the handoff's named skill directly
// (record-satellite-write-stage precedent) — pooled slots only render
// batch:-frontmatter workers and design-satellite-homepage has none.
const SKILL_TIER: Record<string, Tier> = {
  'design-satellite-homepage': { model: 'claude-opus-5-5', effort: 'medium' },
  'test-rendered-satellite-batch': { model: 'claude-opus-5-5', effort: 'medium' },
  'write-satellite-content': { model: 'claude-sonnet-5-5', effort: 'high' },
};
const STRIPPED_SESSION_ENV: string[] = ['CLAUDE_CODE_SUBAGENT_MODEL', 'CLAUDE_CODE_SUBAGENT_MODEL_FORCE', 'CLAUDE_CODE_EFFORT_LEVEL'];
const SPEND_LIMIT_USD = 15;
const GRANT_LITERAL = 'G23: the two-site rerun replacing failed G22 under per-session working roots and the sampled-route contrast check (operator, 2026-10-24)';
const CAPTURE_COMMAND: string[] = ['bun', '.claude/workflow/scripts/record-homepage-chain.ts'];
const CONSUMER_PLACEHOLDER = '{{CONSUMER_ROOT}}';
const AUDIT_LIGHTHOUSE_VERSION = '12.4.0';
const AUDIT_EXIFTOOL_VERSION = '13.10';
const USAGE =
  'usage: record-homepage-chain.ts --grant "' + GRANT_LITERAL + '" [--keep-root]';

interface SeedConfig { network_id: string; sites: { site_id: string }[] }
const SEED_CONFIG: SeedConfig = JSON.parse(fs.readFileSync(path.join(SEED_ROOT, 'control', 'satellite-network-config.json'), 'utf8')) as SeedConfig;
export const NETWORK_ID: string = SEED_CONFIG.network_id;
const SITE_IDS: string[] = SEED_CONFIG.sites.map((site) => site.site_id);

interface Tier { model: string; effort: string }

interface TierRecord { pass: boolean; failure: string | null; model: string; effort: string }

const BLOCKED_DISPATCH_HINT = ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript under ~/.claude/projects/)';
// Forked slots bind agent_id at worker completion; the default dispatch watch
// is too short for a design/review child (record-satellite-write-stage's fix).
const DISPATCH_BIND_TIMEOUT_MS: number = 900_000;
const BIND_SEAMS: BatchChunkSeams = {
  launch: (job) => launchSkillSessionAsync(job.launch).then((handle) => ({
    done: handle.done.catch((error: unknown) => {
      throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
    }),
  })).catch((error: unknown) => {
    throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
  }),
  // Each session's capture dir is its own working root's .temp/hook-capture
  // (TAMDOMA_CAPTURE_DIR keys off the launch cwd), not consumer.root's.
  watchDispatch: (job, watch) => watchDispatchCapture({
    ...watch,
    captureDir: sessionCaptureDir(job.launch.consumer),
    knownPretools: new Set(),
    timeoutMs: DISPATCH_BIND_TIMEOUT_MS,
  }),
  release: releaseLease,
};

let RUN_ROOT = '';
let SPEND_PATH = '';

class UsageError extends Error {}

function fail(message: string): never {
  throw new Error('[record-homepage-chain] ' + message);
}

function usageFail(message: string): never {
  throw new UsageError('[record-homepage-chain] ' + message);
}

function log(message: string): void {
  console.log('[record-homepage-chain] ' + message);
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

// ---------------------------------------------------------------------------
// Test seams (committed record-homepage-chain.test.ts)
// ---------------------------------------------------------------------------

// The grant literal is the run's only authorization: absent --grant, an empty
// value or any other literal refuses before any consumer work.
export function parseGrantFlag(argv: string[]): string {
  const index = argv.indexOf('--grant');
  if (index === -1) usageFail('missing --grant; ' + USAGE);
  const value = argv[index + 1];
  if (value === undefined || value === '') usageFail('--grant takes the run literal; ' + USAGE);
  if (value !== GRANT_LITERAL) usageFail('grant literal mismatch; this command runs only under: ' + GRANT_LITERAL);
  return value;
}

// The paid run's source_revision must be the committed tree: any uncommitted
// change refuses before a consumer is ever built (createReplayConsumer's own
// DirtyWorktreeError is the same rule one step later).
export function runPreflight(sourceRoot: string): void {
  const status = execFileSync('git', ['status', '--porcelain'], { cwd: sourceRoot, encoding: 'utf8' });
  if (status !== '') fail('source worktree is dirty; commit or stash before the paid run:\n' + status);
}

// Spend gate: actual = the sum of total_cost_usd over every result-<id>.json
// the session launcher wrote under each session's capture dir; recorded =
// the ledger's cumulative. ok=false when the ledger records less than the
// result files prove (the tamper line).
export function spendGate(captureDirs: string[], spendLedgerPath: string): { ok: boolean; actual: number; recorded: number } {
  const resultSum = (captureDir: string): number => fs.existsSync(captureDir)
    ? fs.readdirSync(captureDir)
      .filter((file) => /^result-.+\.json$/.test(file))
      .reduce((sum, file) => {
        const result = readJson<{ total_cost_usd?: unknown }>(path.join(captureDir, file));
        if (typeof result.total_cost_usd !== 'number') fail('result file carries no numeric total_cost_usd: ' + file);
        return sum + result.total_cost_usd;
      }, 0)
    : 0;
  const actual = captureDirs.reduce((sum, dir) => sum + resultSum(dir), 0);
  const ledger = fs.existsSync(spendLedgerPath)
    ? readJson<{ cumulative?: unknown }>(spendLedgerPath)
    : {};
  const recorded = typeof ledger.cumulative === 'number' ? ledger.cumulative : 0;
  // Round actual before comparing: the ledger stores the rounded cumulative,
  // so the raw result-file sum (0.40767840000000005) reads below itself.
  const roundedActual = Math.round(actual * 1e6) / 1e6;
  return {
    ok: recorded + 1e-9 >= roundedActual,
    actual: roundedActual,
    recorded,
  };
}

// ---------------------------------------------------------------------------
// Consumer setup
// ---------------------------------------------------------------------------

// Seed layout: seed/control -> the workspace control root, seed/00-network
// plus seed/sites/<site> -> the artifact root (consumer seo/satellite-network/<id>).
function placeSeed(paths: ConsumerPaths): void {
  fs.cpSync(path.join(SEED_ROOT, 'control'), paths.controlRoot, { recursive: true });
  fs.cpSync(path.join(SEED_ROOT, '00-network'), path.join(paths.artifactRoot, '00-network'), { recursive: true });
  for (const siteDir of fs.readdirSync(path.join(SEED_ROOT, 'sites'))) {
    fs.cpSync(path.join(SEED_ROOT, 'sites', siteDir), path.join(paths.artifactRoot, siteDir), { recursive: true });
    // The committed 04-content carries no bodies/ staging (the weave never
    // recorded it); rebuild each bound session body so run-sites'
    // assertBodyBindings sees the bound network.
    rebuildSessionBodies(path.join(paths.artifactRoot, siteDir, '04-content'));
  }
}

function clearSessionEnv(): void {
  for (const key of STRIPPED_SESSION_ENV) delete process.env[key];
}

function claudeVersion(): string {
  return execFileSync('claude', ['--version'], { encoding: 'utf8' }).trim();
}

function readTranscript(transcriptPath: string): TranscriptEntry[] {
  return fs.readFileSync(transcriptPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function tierCheck(dispatch: SkillDispatchRecord, expected: Tier): TierRecord {
  const verdict = checkChildTier(
    dispatch,
    { path: dispatch.child_transcript_path, entries: readTranscript(dispatch.child_transcript_path) },
    expected,
  );
  return { pass: verdict.pass, failure: verdict.failure, ...expected };
}

// ---------------------------------------------------------------------------
// Spend ledger (criterion 2j): the gate reads result files plus the ledger
// before every launch wave; after each wave it records the wave's added spend
// and the recomputed cumulative.
// ---------------------------------------------------------------------------

interface SpendLedger { rounds: { wave: string; added: number }[]; cumulative: number }

function readSpend(): SpendLedger {
  return fs.existsSync(SPEND_PATH) ? readJson<SpendLedger>(SPEND_PATH) : { rounds: [], cumulative: 0 };
}

function spendBeforeWave(wave: string): void {
  const verdict = spendGate([...SESSION_ROOTS].map(sessionCaptureDir), SPEND_PATH);
  if (!verdict.ok) {
    fail('spend ledger ' + verdict.recorded + ' is below the result-file sum ' + verdict.actual + ' before ' + wave);
  }
  if (verdict.actual > SPEND_LIMIT_USD) {
    fail('spend ' + verdict.actual + ' passed USD ' + SPEND_LIMIT_USD + ' before ' + wave);
  }
  log('spend before ' + wave + ': ' + verdict.actual + ' (cap ' + SPEND_LIMIT_USD + ')');
}

function settleWave(wave: string): void {
  const verdict = spendGate([...SESSION_ROOTS].map(sessionCaptureDir), SPEND_PATH);
  const ledger = readSpend();
  const added = Math.max(0, Math.round((verdict.actual - ledger.cumulative) * 1e6) / 1e6);
  ledger.rounds.push({ wave, added });
  ledger.cumulative = verdict.actual;
  writeJson(SPEND_PATH, ledger);
}

// ---------------------------------------------------------------------------
// Launch waves. runBatchChunk covers the sequential slot waves; W2's two
// display-copy sessions launch side by side (the wave's own shape): each
// launcher holds the session lease only until its dispatch binds.
// ---------------------------------------------------------------------------

// The handoff declares its worker; the job dispatches that skill directly and
// asserts the skill's frontmatter pin equals the expected tier for it.
// Criterion 1's "own working root": each session runs cwd=<sessionRoot>, a
// fresh dir under the run root whose top level links into the consumer (so
// repo-relative paths, the shared .spec lane state and the artifact tree all
// resolve into the run) except .temp, which is a real dir: hook captures,
// result files and scratch writes land per session. Trust is pre-accepted
// per root; cleanup strips every projects[] key under RUN_ROOT.
export function buildSessionRoot(consumer: ReplayConsumer, runRoot: string, label: string): string {
  const sessionsRoot = path.join(runRoot, 'sessions');
  fs.mkdirSync(sessionsRoot, { recursive: true });
  const root = fs.mkdtempSync(path.join(sessionsRoot, label + '-'));
  for (const entry of fs.readdirSync(consumer.root)) {
    if (entry === '.temp') continue;
    fs.symlinkSync(path.join(consumer.root, entry), path.join(root, entry));
  }
  fs.mkdirSync(path.join(root, '.temp', 'hook-capture'), { recursive: true });
  return root;
}

const SESSION_ROOTS = new Set<string>();
function sessionCaptureDir(root: string): string {
  return path.join(root, '.temp', 'hook-capture');
}

function workerJob(consumer: ReplayConsumer, handoffAbs: string, wave: string): BatchChunkJob {
  const skill = String(readHandoff(handoffAbs).skill ?? '');
  const expected = SKILL_TIER[skill];
  if (expected === undefined) fail('handoff names an untracked worker skill ' + skill + ': ' + handoffAbs);
  const pin = readPinnedTier(consumer.root, skill);
  if (pin.model !== expected.model || pin.effort !== expected.effort) {
    fail('skill ' + skill + ' pins ' + pin.model + '/' + pin.effort + ', expected ' + expected.model + '/' + expected.effort);
  }
  const handoffRel = path.relative(consumer.root, handoffAbs);
  const sessionRoot = buildSessionRoot(consumer, RUN_ROOT, wave + '-' + path.basename(handoffAbs, '.json'));
  acceptConsumerTrust(sessionRoot);
  SESSION_ROOTS.add(sessionRoot);
  return {
    slot: skill,
    handoff_rel: handoffRel,
    launch: { consumer: sessionRoot, prompt: skillPrompt(skill, handoffRel), model: pin.model, effort: pin.effort },
  };
}

function expectedFor(job: BatchChunkJob): Tier {
  return SKILL_TIER[job.slot] as Tier;
}

// Side-by-side wave (W2 only): launch each session, bind its dispatch and
// release the lease between binds, then settle them all. A launch, bind or
// settle failure stops the run — the grant forbids relaunches.
async function runSideBySide(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  jobs: BatchChunkJob[],
): Promise<SessionRecord[]> {
  const pending: { done: Promise<SessionRecord> }[] = [];
  for (const job of jobs) {
    const watch: BatchDispatchWatch = {
      slot: job.slot,
      handoff_rel: job.handoff_rel,
      captureDir: sessionCaptureDir(job.launch.consumer),
      knownPretools: new Set(),
      hookStateFile: paths.hookStateFile,
      phaseName: DESIGN_PHASE,
      timeoutMs: DISPATCH_BIND_TIMEOUT_MS,
    };
    const handle = await BIND_SEAMS.launch(job);
    pending.push({ done: handle.done });
    const outcome: unknown = await Promise.race([
      BIND_SEAMS.watchDispatch(job, watch),
      handle.done.then((): string => 'ended', (error: unknown) => error),
    ]);
    BIND_SEAMS.release(consumer.root);
    if (outcome !== null) {
      const settled = await Promise.allSettled(pending.map((entry) => entry.done));
      for (const result of settled) if (result.status === 'rejected') log('side-by-side sibling failure: ' + String(result.reason));
      throw outcome instanceof Error
        ? outcome
        : new Error('session ended before its ' + job.slot + ' dispatch was captured');
    }
  }
  const settled = await Promise.allSettled(pending.map((entry) => entry.done));
  const records: SessionRecord[] = [];
  let firstError: unknown = null;
  for (const result of settled) {
    if (result.status === 'fulfilled') records.push(result.value);
    else if (firstError === null) firstError = result.reason;
  }
  if (firstError !== null) throw firstError;
  return records;
}

function checkWaveTiers(jobs: BatchChunkJob[], records: SessionRecord[]): void {
  const expectedByHandoff = new Map(jobs.map((job) => [job.handoff_rel, expectedFor(job)]));
  for (const record of records) {
    const dispatch = record.dispatches.find((entry) => expectedByHandoff.has(entry.handoff_path));
    if (dispatch === undefined) fail('session ' + record.session_id + ' captured no dispatch for its wave');
    const expected = expectedByHandoff.get(dispatch.handoff_path) as Tier;
    const check = tierCheck(dispatch, expected);
    if (!check.pass) fail('child tier check failed for ' + dispatch.skill + ': ' + JSON.stringify(check));
  }
}

// ---------------------------------------------------------------------------
// Design prep + step recording (mirrors runDesignPhase's readPrep/recordStep)
// ---------------------------------------------------------------------------

interface DesignPrep {
  needs_display_copy: string[];
  needs_photo_gate: string[];
  design_handoffs: string[];
  network_plan_handoff: string | null;
  display_copy_handoffs: string[];
  blocked: string[];
}

interface DesignHandoffDoc {
  id?: string;
  skill?: string;
  inputs?: { repair?: unknown };
  outputs?: { log_path?: unknown };
  work?: { items?: { unit_id?: unknown; path?: unknown }[] };
}

function designPaths(paths: ConsumerPaths): { net00: string; handoffsDir: string; displayCopyDir: string } {
  const net00 = path.join(paths.artifactRoot, '00-network');
  return { net00, handoffsDir: path.join(net00, 'homepage-design-handoffs'), displayCopyDir: path.join(net00, 'display-copy-handoffs') };
}

function readPrep(paths: ConsumerPaths): DesignPrep {
  return readJson<DesignPrep>(path.join(paths.artifactRoot, '00-network', 'homepage-design-prep.json'));
}

function runPrep(consumer: ReplayConsumer, paths: ConsumerPaths, runId: string): DesignPrep {
  runBun([DESIGN_PREP_SCRIPT, NETWORK_ID], consumer.root, 'design-prep ' + runId);
  return readPrep(paths);
}

function readHandoff(abs: string): DesignHandoffDoc {
  return readJson<DesignHandoffDoc>(abs);
}

// record-design-step appends one spend row per settled dispatch; the planted
// unit was never dispatched (no effort-evidence record exists for it), so its
// row is written directly with planted:true and session/agent ids null.
function recordStep(consumer: ReplayConsumer, paths: ConsumerPaths, handoffAbs: string, step: 'plan' | 'design' | 'repair' | 'display-copy'): void {
  const doc = readHandoff(handoffAbs);
  const site = String(doc.work?.items?.[0]?.unit_id ?? '-');
  const manifestAbs = path.join(paths.artifactRoot, site, '05-design-system', 'homepage-design', 'manifest.json');
  const siteRevision = site !== '-' && fs.existsSync(manifestAbs)
    ? readJson<{ revision?: unknown }>(manifestAbs).revision
    : undefined;
  const idTail = /-(\d+)$/.exec(String(doc.id ?? ''))?.[1];
  const revision = typeof siteRevision === 'number' ? String(siteRevision) : (idTail ?? 'null');
  runBun(
    [RECORD_DESIGN_SCRIPT, '--handoff', handoffAbs, '--step', step, '--site', site, '--revision', revision, '--network', NETWORK_ID],
    consumer.root,
    'record-design-step ' + step + ' ' + site,
  );
}

function recordPlantedStep(consumer: ReplayConsumer, paths: ConsumerPaths, handoffAbs: string): void {
  const doc = readHandoff(handoffAbs);
  const site = String(doc.work?.items?.[0]?.unit_id ?? SITE2);
  const manifestAbs = path.join(paths.artifactRoot, site, '05-design-system', 'homepage-design', 'manifest.json');
  const revision = fs.existsSync(manifestAbs) ? readJson<{ revision?: unknown }>(manifestAbs).revision ?? null : null;
  const row = {
    site,
    step: 'design',
    revision,
    total_cost_usd: 0,
    elapsed_ms: null,
    session_id: null,
    agent_id: null,
    handoff_path: repoRel(consumer.root, handoffAbs),
    planted: true,
  };
  const logPath = path.join(paths.artifactRoot, '00-network', 'homepage-design-log.jsonl');
  fs.mkdirSync(path.dirname(logPath), { recursive: true });
  fs.appendFileSync(logPath, JSON.stringify(row) + '\n');
}

// ---------------------------------------------------------------------------
// The planted unit (plan D6/D7): instantiate the look-alike, write the log the
// handoff declares, record its outcome through evaluateAttempt inside the
// consumer (its path resolution reads repoRoot()), then close the phase.
// ---------------------------------------------------------------------------

async function plantSite2(paths: ConsumerPaths): Promise<void> {
  const srcDesignDir = path.join(paths.artifactRoot, SITE1, '05-design-system', 'homepage-design');
  const dstDesignDir = path.join(paths.artifactRoot, SITE2, '05-design-system', 'homepage-design');
  const palette = readJson<Record<string, unknown>>(path.join(PLANTED_ROOT, 'palette.json'));
  const committedRemap = readJson<Record<string, string>>(path.join(PLANTED_ROOT, 'bindings.json'));
  // Photo bindings need placed assets, not just remapped names: plant the
  // missing slots on site-2 (generated jpg + photos.json entry) so the run
  // holds whichever {{photo.*}} the site-1 model bound (G15).
  const plantedPhotos = await ensurePlantedPhotoSlots({
    siteRoot: path.join(paths.artifactRoot, SITE2),
    srcDesignDir,
    bindingRemap: committedRemap,
  });
  if (plantedPhotos.planted.length > 0) {
    log('planted site-2 photo slots: ' + JSON.stringify(plantedPhotos.planted));
  }
  const facts = loadDesignFacts(path.join(paths.artifactRoot, SITE2), SITE2);
  const result = instantiatePlantedLookalike({
    srcDesignDir,
    dstDesignDir,
    paletteOverride: palette,
    revision: 1,
    bindingRemap: plantedPhotos.remap,
    precondition: {
      copyGroupIds: facts.copySections,
      displayLineCount: facts.lines.length,
      hasDisplay: facts.hasDisplay === true,
      navIds: new Set(facts.navEntries.map((entry) => entry.id)),
      routeSlugs: new Set(Object.keys(facts.routePaths)),
      photoSlots: new Set(Object.keys(facts.photoSlots)),
    },
  });
  log('planted site-2 look-alike: ' + result.written.length + ' files from site-1');
  // Snapshot the planted tree now: W5's repair rewrites designDir(SITE2), so
  // copying at writeRecordingSet time would record the repaired revision.
  snapshotDesignDir(dstDesignDir, 's3-site-2-planted');
}

// Stage-boundary design snapshots: a recording carries the design dir the
// way the stage left it, not the post-W6 live dir (whose manifest holds the
// verify-written acceptance). Snapshots land under <runRoot>/snapshots/.
function snapshotDesignDir(designDir: string, stage: string): void {
  const dest = stageSnapshotDir(stage);
  fs.rmSync(dest, { recursive: true, force: true });
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.cpSync(designDir, dest, { recursive: true });
}

function stageSnapshotDir(stage: string): string {
  return path.join(RUN_ROOT, 'snapshots', stage);
}

// ---------------------------------------------------------------------------
// Operator direction 2026-10-24 (G17 postmortem): the run must not depend on
// the model authoring contrast-clean CSS first try. Design sessions self-check
// with the audited build's rendered-contrast leg before they write their log
// (feedback, not a rule); when a session could not render, an audited-build
// contrast halt on a designed site's homepage routes into that site's one
// design repair instead of killing the run.
// ---------------------------------------------------------------------------

const SELF_CHECK_MARKER = '<!-- injected-by-record-homepage-chain -->';
const LINE_BOUND_MARKER = '<!-- injected-line-bound-by-record-homepage-chain -->';
const CONTRAST_CHECK_SCRIPT = '.claude/workflow/scripts/check-homepage-contrast.ts';
const LINE_CHECK_SCRIPT = '.claude/workflow/scripts/check-homepage-line-bindings.ts';
const DESIGN_SUBROUTINE_RELS = [
  '.claude/skills/design-satellite-homepage/subroutines/units/site-design.md',
  '.claude/skills/design-satellite-homepage/subroutines/repairs/site-design-repair.md',
];

// Appends the self-check to the consumer's copy of the design subroutines, so
// every design or repair session this run dispatches runs it before its log.
// Committed skill files are untouched; the injection is run-local.
export function injectDesignSelfCheck(consumer: ReplayConsumer): void {
  const block = [
    '',
    SELF_CHECK_MARKER,
    '## Rendered contrast self-check',
    '',
    'Before writing the log, run the audited build\'s rendered-contrast leg on your homepage:',
    '',
    '```bash',
    'bun ' + path.join(consumer.root, CONTRAST_CHECK_SCRIPT) + ' --network ' + NETWORK_ID + ' --site <unit site_id>',
    '```',
    '',
    'Exit 0: pass. Exit 1: fix `home.css` against the printed findings (JSON) and rerun until it passes;',
    'fix only colours/carrier pairings, never weaken a check. Exit 3: the check could not render on this',
    'host — record the stderr line in your log findings and finish; the audited build is the fallback.',
    '',
  ].join('\n');
  for (const rel of DESIGN_SUBROUTINE_RELS) {
    const abs = path.join(consumer.root, rel);
    const text = fs.readFileSync(abs, 'utf8');
    if (text.includes(SELF_CHECK_MARKER)) continue;
    fs.writeFileSync(abs, text.replace(/\s*$/, '') + block);
  }
}

// Operator direction 2026-10-24 (G19 postmortem): the planted look-alike dies
// whenever site-1's authored home.html binds a {{display.line.<n>}} beyond
// site-2's display lines — a pairing the model cannot know while authoring.
// After W2 both home-display.json files exist, so every design/repair session
// this run dispatches self-checks its bindings against both sites' line
// counts and fixes out-of-range ones before logging (feedback, not a rule).
// Appended to the consumer's subroutine copies under the line-bound marker;
// committed skill files stay untouched.
export function injectDisplayLineBound(consumer: ReplayConsumer, artifactRoot: string): void {
  const displayFor = (site: string): string =>
    path.join(artifactRoot, site, '04-content', 'home-display.json');
  const block = [
    '',
    LINE_BOUND_MARKER,
    '## Display line bound',
    '',
    'This run plants your design onto the sibling site verbatim. Only bind `{{display.line.<n>}}`',
    'indexes that exist in both your unit\'s `home_display_path` and the sibling site\'s display JSON.',
    'Before writing the log, verify every display.line binding resolves under both:',
    '',
    '```bash',
    'bun ' + path.join(consumer.root, LINE_CHECK_SCRIPT)
      + ' --html <output_dir>/home.html'
      + ' --display <unit home_display_path>'
      + ' --display <sibling home_display_path>',
    '```',
    '',
    'Exit 0: pass. Exit 1: a {{display.line.<n>}} exceeds a display\'s lines[] count — edit `home.html` to',
    'bind only lines present under both files, then rerun. Exit 3: unreadable input — finish anyway;',
    'the build halts an unresolvable binding. Sibling display path this run:',
    '',
    '- `site-1` ↔ `site-2`: `' + displayFor(SITE1) + '` / `' + displayFor(SITE2) + '`',
    '',
  ].join('\n');
  for (const rel of DESIGN_SUBROUTINE_RELS) {
    const abs = path.join(consumer.root, rel);
    const text = fs.readFileSync(abs, 'utf8');
    if (text.includes(LINE_BOUND_MARKER)) continue;
    fs.writeFileSync(abs, text.replace(/\s*$/, '') + block);
  }
}

interface AuditContrastHalt { site: string; homepageFindings: unknown[] }

// Parses `HALT NETWORK_BUILD_FAILED site=<id>: <json>` stderr from the audited
// build and keeps only findings on the homepage route. Non-contrast stderr
// returns null so every other failure propagates unchanged.
export function parseAuditContrastHalt(stderr: string): AuditContrastHalt | null {
  const match = /HALT NETWORK_BUILD_FAILED site=(\S+):/.exec(stderr);
  if (match === null) return null;
  const brace = stderr.indexOf('{', match.index + match[0].length);
  if (brace === -1) return null;
  let parsed: { findings?: unknown };
  try {
    parsed = JSON.parse(stderr.slice(brace)) as { findings?: unknown };
  } catch {
    return null;
  }
  if (!Array.isArray(parsed.findings)) return null;
  const homepageFindings = parsed.findings.filter((finding) => {
    if (typeof finding !== 'object' || finding === null) return false;
    const row = finding as { route?: unknown; measuredRatio?: unknown };
    return typeof row.measuredRatio === 'number' && (row.route === 'index' || row.route === '/');
  });
  return homepageFindings.length === 0 ? null : { site: match[1], homepageFindings };
}

// Driver-side probe on an already-rendered dist (the dev-source pass built
// site-1 by the time the audited pass audits site-2 first). Returns the
// process exit code: 0 clean, 1 contrast findings, 3 could not measure.
function probeHomepageContrast(consumer: ReplayConsumer, paths: ConsumerPaths, site: string): number {
  const result = spawnBun([
    CONTRAST_CHECK_SCRIPT,
    '--dist', path.join(paths.artifactRoot, site, '07-build', 'dist'),
    '--tokens', path.join(paths.artifactRoot, site, '05-design-system', 'tokens.yaml'),
  ], consumer.root);
  if (result.stdout.trim() !== '') log('contrast probe ' + site + ': ' + result.stdout.trim().split('\n').pop());
  return result.code;
}

// Routes a designed site's homepage contrast halt into its one design repair
// (the manifest's repairs_used is the real allowance state). A halt on the
// planted site-2 probes site-1's dist: when site-1's authored CSS carries the
// same defect, site-1 takes the repair and site-2 is re-planted from it; when
// site-1's dist is clean the defect belongs to the planted palette and the
// halt propagates, never repaired around.
async function routeContrastRepair(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  waves: Record<string, WaveRecord>,
  handoffsDir: string,
  halt: AuditContrastHalt,
): Promise<boolean> {
  let site = halt.site;
  let replantSite2 = false;
  if (site === SITE2) {
    const probe = probeHomepageContrast(consumer, paths, SITE1);
    if (probe !== 1) {
      log('audited-build contrast halt stays planted-only (site-1 probe exit ' + probe + '); the halt propagates');
      return false;
    }
    log('audited-build contrast halt on planted site-2 traced to site-1\'s authored CSS; routing the repair to site-1');
    site = SITE1;
    replantSite2 = true;
  }
  const manifestAbs = path.join(paths.artifactRoot, site, '05-design-system', 'homepage-design', 'manifest.json');
  const manifest = fs.existsSync(manifestAbs) ? readJson<{ repairs_used?: unknown }>(manifestAbs) : null;
  if (manifest === null || manifest.repairs_used === 1) {
    log('audited-build contrast halt on ' + site + ' is not routable (no repair allowance left); the halt propagates');
    return false;
  }
  const requestAbs = path.join(paths.artifactRoot, site, '05-design-system', 'design-review-request.json');
  writeJson(requestAbs, {
    reasons: ['rendered contrast below WCAG AA on the homepage under the audited build: ' + JSON.stringify(halt.homepageFindings)],
    pairs: [],
    source: 'network-build-contrast',
  });
  enterAtDesignPhase(consumer, 'enter-blueprint --at ' + DESIGN_PHASE + ' (contrast repair)');
  const prep = runPrep(consumer, paths, 'contrast-repair');
  const expected = new Set([site + '.json']);
  if (prep.design_handoffs.length !== 1 || !prep.design_handoffs.every((file) => expected.has(file))
    || prep.needs_display_copy.length > 0 || prep.needs_photo_gate.length > 0 || prep.blocked.length > 0) {
    fail('prep contrast-repair emitted ' + JSON.stringify(prep) + ', expected only ' + site + '.json');
  }
  const abs = path.join(handoffsDir, site + '.json');
  const jobs = [workerJob(consumer, abs, 'W-contrast')];
  waves['W-contrast'] = { sessions: await runBatchChunk(consumer, paths, DESIGN_PHASE, jobs, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[DESIGN_SKILL] as Tier };
  checkWaveTiers(jobs, waves['W-contrast'].sessions);
  recordStep(consumer, paths, abs, 'repair');
  closeDesignPhase(consumer, paths, 'contrast repair wave for ' + site);
  settleWave('W-contrast');
  if (replantSite2) {
    await plantSite2(paths);
    log('re-planted site-2 look-alike from repaired site-1');
  }
  return true;
}

// The planted unit's own log: log-facts contract shape, result done for unit
// site-2 — the honest record a dispatched worker would have written, minus
// the session that never ran (the jsonl spend row carries planted: true).
function writePlantedLog(consumer: ReplayConsumer, handoffAbs: string): string {
  const doc = readHandoff(handoffAbs);
  const logRel = doc.outputs?.log_path;
  if (typeof logRel !== 'string' || logRel === '') fail('planted handoff declares no outputs.log_path: ' + handoffAbs);
  const unitPath = String(doc.work?.items?.[0]?.path ?? '');
  const lines = [
    '---',
    'skill: ' + DESIGN_SKILL,
    'result: DONE',
    'coverage: complete',
    'units:',
    '  - unit_id: ' + SITE2,
    '    result: done',
    '    kind: planted',
    '    outputs: [' + JSON.stringify(unitPath) + ']',
    '    findings: []',
    '---',
    '',
    '# planted site-2 homepage design',
    '',
    'site-2 was never dispatched: its homepage design is the planted look-alike',
    'instantiated from site-1 by lib/homepage-lookalike.ts under palette override',
    'planted/palette.json (plan D6/D7).',
    '',
  ];
  const logAbs = path.join(consumer.root, logRel.replace(/^\/+/, ''));
  writeText(logAbs, lines.join('\n'));
  return logAbs;
}

// evaluateAttempt must resolve declared paths against the consumer root, so
// it runs as a consumer-cwd subprocess; the reply reports whether the unit
// holds a complete, current record.
function evaluatePlanted(consumer: ReplayConsumer, handoffAbs: string, logAbs: string): 'complete' | 'other' {
  const manifestDirAbs = path.join(consumer.root, 'seo', 'satellite-network', NETWORK_ID, '00-network');
  const code =
    'const m=await import(' + JSON.stringify('file://' + path.join(consumer.root, UNIT_OUTCOMES_MODULE)) + ');' +
    'm.evaluateAttempt(' + JSON.stringify(handoffAbs) + ',' + JSON.stringify(logAbs) + ');' +
    'const s=m.readOutcomes(' + JSON.stringify(manifestDirAbs) + ');' +
    'const live=Object.values(s.requests).flatMap((r)=>Object.values(r.units)).find((u)=>u.unit_id===' + JSON.stringify(SITE2) + '&&u.current===true);' +
    'process.stdout.write(JSON.stringify({disposition:live===undefined?null:live.disposition}));';
  const result = runBun(['-e', code], consumer.root, 'evaluateAttempt planted ' + SITE2);
  const lastLine = result.stdout.trim().split('\n').pop() ?? '';
  try {
    const parsed = JSON.parse(lastLine) as { disposition?: string | null };
    return parsed.disposition === 'complete' ? 'complete' : 'other';
  } catch {
    return 'other';
  }
}

// Phase close after a design wave. advance-phase --manifest is the honest
// close; when the outcome path cannot produce a complete record for the
// planted unit the plan's D7 fallback is the in-process advancePhase, with
// the refusal logged. A refusal for any other reason propagates.
function closeDesignPhase(consumer: ReplayConsumer, paths: ConsumerPaths, reason: string): void {
  try {
    advanceChecked(consumer.root, DESIGN_PHASE, '--manifest', paths.networkOut + '/' + DESIGN_MANIFEST_REL, 'network-build');
  } catch (error) {
    if (!(error instanceof Error) || !error.message.includes('missing unit outputs')) throw error;
    log('manifest close refused (' + reason + '): ' + error.message.split('\n').pop() + ' — advanceOrdinary fallback (plan D7)');
    advanceOrdinary(consumer.root, DESIGN_PHASE, 'network-build');
  }
}

// ---------------------------------------------------------------------------
// Cleanup: drop the run root and every ~/.claude.json projects key under it,
// on success AND failure, then assert both absences (record-satellite-write-stage shape).
// ---------------------------------------------------------------------------

function removeTrustKeys(): void {
  const store = path.join(os.homedir(), '.claude.json');
  const data = readJson<{ projects?: Record<string, unknown> }>(store);
  const kept = Object.entries(data.projects ?? {}).filter(([key]) => key !== RUN_ROOT && !key.startsWith(RUN_ROOT + path.sep));
  writeText(store, JSON.stringify({ ...data, projects: Object.fromEntries(kept) }, null, 2) + '\n');
}

function cleanup(): void {
  fs.rmSync(RUN_ROOT, { recursive: true, force: true });
  const store = path.join(os.homedir(), '.claude.json');
  if (fs.existsSync(store)) removeTrustKeys();
  const remaining = fs.existsSync(store)
    ? Object.keys(readJson<{ projects?: Record<string, unknown> }>(store).projects ?? {})
      .filter((key) => key === RUN_ROOT || key.startsWith(RUN_ROOT + path.sep)).length
    : 0;
  log('cleanup check: test ! -e ' + RUN_ROOT + ' -> ' + (fs.existsSync(RUN_ROOT) ? 'FAIL (exists)' : 'ok (absent)'));
  log('cleanup check: ~/.claude.json projects keys under ' + RUN_ROOT + ' -> ' + remaining);
  if (fs.existsSync(RUN_ROOT) || remaining !== 0) fail('cleanup incomplete');
}

// ---------------------------------------------------------------------------
// Recordings (plan D8). Design dirs copy raw (the spine byte-compares them);
// everything else rewrites the scratch consumer root to {{CONSUMER_ROOT}}.
// ---------------------------------------------------------------------------

function rewriteConsumerPaths(text: string, consumerRoot: string): string {
  return text.split(consumerRoot).join(CONSUMER_PLACEHOLDER);
}

function copyRewritten(src: string, dest: string, consumerRoot: string): void {
  writeText(dest, rewriteConsumerPaths(fs.readFileSync(src, 'utf8'), consumerRoot));
}

function sessionCostUsd(session: SessionRecord): number {
  const result = readJson<{ total_cost_usd?: unknown }>(path.join(sessionCaptureDir(session.cwd), 'result-' + session.session_id + '.json'));
  if (typeof result.total_cost_usd !== 'number') fail('result file for session ' + session.session_id + ' carries no numeric total_cost_usd');
  return result.total_cost_usd;
}

export interface WaveRecord { sessions: SessionRecord[]; expectedTierFor: (handoffRel: string) => Tier }

// Per-dispatch transcripts + captures, one dispatch-N dir each, the
// record-satellite-write-stage shape. Captures live under each session's own
// working root (session.cwd/.temp/hook-capture).
function writeDispatchDirs(destDir: string, wave: WaveRecord): void {
  let index = 0;
  for (const session of wave.sessions) {
    const captureDir = sessionCaptureDir(session.cwd);
    for (const dispatch of session.dispatches) {
      index += 1;
      const dir = path.join(destDir, 'dispatch-' + index);
      writeJson(path.join(dir, 'session.json'), {
        argv: session.argv,
        cwd: session.cwd,
        session_id: session.session_id,
        dispatch,
        tier_check: tierCheck(dispatch, wave.expectedTierFor(dispatch.handoff_path)),
      });
      fs.copyFileSync(dispatch.child_transcript_path, path.join(dir, 'transcript.jsonl'));
      for (const name of [
        'pretool-' + dispatch.tool_use_id + '.json',
        'posttool-' + dispatch.tool_use_id + '.json',
        'subagentstop-' + dispatch.agent_id + '.json',
      ]) {
        fs.copyFileSync(path.join(captureDir, name), path.join(dir, name));
      }
    }
  }
}

function writeMeta(destDir: string, input: {
  caseName: string;
  wave: string;
  sessions: SessionRecord[];
}): void {
  writeJson(path.join(destDir, 'meta.json'), {
    case: input.caseName,
    capture_command: CAPTURE_COMMAND,
    claude_version: claudeVersion(),
    source_revision: execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim(),
    recorded_at_utc: new Date().toISOString(),
    grant: GRANT_LITERAL,
    total_cost_usd: input.sessions.reduce((sum, session) => sum + sessionCostUsd(session), 0),
    session_ids: input.sessions.map((session) => session.session_id),
    wave: input.wave,
  });
}

// The negative pass's artifacts are snapshotted into round1Dir right after
// gate 1: W5 consumes the request file and W6 overwrites findings, site
// reviews and repairs, so the recordings read the snapshots, not the lanes.
export interface Round1Snapshot { findings: string | null; reviews: Record<string, string>; request: string }

// Copies gate-1's negative-pass artifacts into round1Dir, which need not
// exist yet (G11): findings may be absent, the request and both reviews are
// always present after a passing gate.
export function snapshotRound1(artifactRoot: string, round1Dir: string): Round1Snapshot {
  fs.mkdirSync(round1Dir, { recursive: true });
  const findingsAbs = path.join(artifactRoot, '08-review', 'variety-findings.json');
  const requestAbs = path.join(artifactRoot, SITE2, '05-design-system', 'design-review-request.json');
  const round1: Round1Snapshot = {
    findings: fs.existsSync(findingsAbs) ? path.join(round1Dir, 'variety-findings.json') : null,
    reviews: {},
    request: path.join(round1Dir, 'design-review-request.json'),
  };
  if (round1.findings !== null) fs.copyFileSync(findingsAbs, round1.findings);
  for (const site of SITE_IDS) {
    const reviewAbs = path.join(artifactRoot, site, '08-review', 'site-review.json');
    round1.reviews[site] = path.join(round1Dir, 'site-review-' + site + '.json');
    fs.copyFileSync(reviewAbs, round1.reviews[site]);
  }
  fs.copyFileSync(requestAbs, round1.request);
  return round1;
}

export function writeRecordingSet(input: {
  consumer: ReplayConsumer;
  paths: ConsumerPaths;
  waves: Record<string, WaveRecord>;
  reviewGate1RepairsAbs: string;
  reviewGate2RepairsAbs: string;
  round1: Round1Snapshot;
  designSnapshotsAbs: { site1: string; planted: string; repair: string };
  out: { recordingsRoot: string; plantedRoot: string; spendPath: string };
}): void {
  const { consumer, paths, waves, out } = input;
  const reviewDirOf = (site: string): string => path.join(paths.artifactRoot, site, '08-review');
  // Copy into a sibling and swap in, so a mid-copy failure keeps the last
  // landed recordings instead of a half-written tree.
  const staged = out.recordingsRoot + '.next';
  fs.rmSync(staged, { recursive: true, force: true });
  const RECORDINGS_ROOT = staged;

  // s1-display-copy: both sites' home-display.json plus the W2 sessions,
  // laid out per site under 04-content/ the way the spine executor reads it.
  const s1 = path.join(RECORDINGS_ROOT, 's1-display-copy');
  for (const site of SITE_IDS) {
    copyRewritten(path.join(paths.artifactRoot, site, '04-content', 'home-display.json'), path.join(s1, site, '04-content', 'home-display.json'), consumer.root);
  }
  writeDispatchDirs(s1, waves.W2);
  writeMeta(s1, { caseName: 's1-display-copy', wave: 'W2', sessions: waves.W2.sessions });

  // s2-network-design-plan: the directions file the W1 session wrote plus the
  // renderer-upgrade pin design-prep emits, which the build pass consumes.
  const s2 = path.join(RECORDINGS_ROOT, 's2-network-design-plan');
  copyRewritten(path.join(paths.artifactRoot, '00-network', 'homepage-directions.json'), path.join(s2, 'homepage-directions.json'), consumer.root);
  copyRewritten(path.join(paths.artifactRoot, '00-network', 'renderer-upgrade.json'), path.join(s2, 'renderer-upgrade.json'), consumer.root);
  writeDispatchDirs(s2, waves.W1);
  writeMeta(s2, { caseName: 's2-network-design-plan', wave: 'W1', sessions: waves.W1.sessions });

  // s3 site designs: the stage-boundary snapshots (the spine byte-compares
  // them); the live dirs now carry the post-W6 acceptance the stages never
  // saw (review finding B-F1).
  const s3a = path.join(RECORDINGS_ROOT, 's3-site-1-design');
  fs.cpSync(input.designSnapshotsAbs.site1, path.join(s3a, 'homepage-design'), { recursive: true });
  writeDispatchDirs(s3a, waves.W3);
  writeMeta(s3a, { caseName: 's3-site-1-design', wave: 'W3', sessions: waves.W3.sessions });

  const s3b = path.join(RECORDINGS_ROOT, 's3-site-2-planted');
  fs.cpSync(input.designSnapshotsAbs.planted, path.join(s3b, 'homepage-design'), { recursive: true });
  fs.copyFileSync(path.join(out.plantedRoot, 'palette.json'), path.join(s3b, 'palette.json'));
  fs.copyFileSync(path.join(out.plantedRoot, 'PLANTED.md'), path.join(s3b, 'PLANTED.md'));
  writeText(path.join(s3b, 'spec-note.md'), [
    '# planted spec note',
    '',
    'site-2 was never dispatched: this design dir was instantiated from',
    'site-1 by instantiatePlantedLookalike under planted/palette.json,',
    'revision 1, repairs_used 0, acceptance null (plan D6).',
    '',
  ].join('\n'));
  writeMeta(s3b, { caseName: 's3-site-2-planted', wave: 'W3', sessions: [] });

  // r4-site-2-repair: the repaired design (its stage-time snapshot, before
  // the accept gate wrote acceptance) plus the request that ordered it.
  const r4 = path.join(RECORDINGS_ROOT, 'r4-site-2-repair');
  fs.cpSync(input.designSnapshotsAbs.repair, path.join(r4, 'homepage-design'), { recursive: true });
  copyRewritten(input.round1.request, path.join(r4, 'design-review-request.json'), consumer.root);
  writeDispatchDirs(r4, waves.W5);
  writeMeta(r4, { caseName: 'r4-site-2-repair', wave: 'W5', sessions: waves.W5.sessions });

  // s5 review passes: findings, both site reviews, the gate envelopes, and
  // the request file the negative pass emitted.
  const s5n = path.join(RECORDINGS_ROOT, 's5-review-negative');
  if (input.round1.findings !== null) {
    copyRewritten(input.round1.findings, path.join(s5n, 'variety-findings.json'), consumer.root);
  }
  for (const site of SITE_IDS) {
    copyRewritten(input.round1.reviews[site], path.join(s5n, site, 'site-review.json'), consumer.root);
  }
  copyRewritten(input.reviewGate1RepairsAbs, path.join(s5n, 'repairs.json'), consumer.root);
  copyRewritten(input.round1.request, path.join(s5n, 'design-review-request.json'), consumer.root);
  writeDispatchDirs(s5n, waves.W4);
  writeMeta(s5n, { caseName: 's5-review-negative', wave: 'W4', sessions: waves.W4.sessions });

  const s5a = path.join(RECORDINGS_ROOT, 's5-review-accept');
  copyRewritten(path.join(paths.artifactRoot, '08-review', 'variety-findings.json'), path.join(s5a, 'variety-findings.json'), consumer.root);
  for (const site of SITE_IDS) {
    copyRewritten(path.join(reviewDirOf(site), 'site-review.json'), path.join(s5a, site, 'site-review.json'), consumer.root);
  }
  copyRewritten(input.reviewGate2RepairsAbs, path.join(s5a, 'repairs.json'), consumer.root);
  writeDispatchDirs(s5a, waves.W6);
  writeMeta(s5a, { caseName: 's5-review-accept', wave: 'W6', sessions: waves.W6.sessions });

  fs.copyFileSync(out.spendPath, path.join(RECORDINGS_ROOT, 'spend.json'));
  fs.rmSync(out.recordingsRoot, { recursive: true, force: true });
  fs.renameSync(staged, out.recordingsRoot);
  log('recordings written to ' + path.relative(ROOT, out.recordingsRoot));
}

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

// prepare-rendered-review prints the batch-lane create output: absolute
// handoff paths, one per line after the summary. Older contract guesses
// printed repo-rooted /seo/... lines; accept both, resolving the repo-rooted
// form against the consumer root and passing absolute paths through.
export function reviewHandoffs(stdout: string, consumer: ReplayConsumer): string[] {
  return stdout.split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('/') && line.endsWith('.json'))
    .map((line) => line.startsWith(consumer.root + '/') ? line : path.join(consumer.root, line.slice(1)));
}

// The review-phase manifest advance reads _dispatch-manifest.yaml when the
// batch wave wrote one, else the review-manifest the prep emitted; the
// returned path is repo-rooted because phase-advance consumes handoff-style
// paths.
export function reviewManifestRel(artifactRoot: string, networkOut: string): string {
  return networkOut + '/' + (fs.existsSync(path.join(artifactRoot, DISPATCH_MANIFEST_REL)) ? DISPATCH_MANIFEST_REL : REVIEW_MANIFEST_REL);
}

function assertDesignRequest(paths: ConsumerPaths): void {
  const requestAbs = path.join(paths.artifactRoot, SITE2, '05-design-system', 'design-review-request.json');
  if (!fs.existsSync(requestAbs)) {
    fail('verify emitted no ' + SITE2 + '/05-design-system/design-review-request.json');
  }
  const request = readJson<{ source?: unknown; pairs?: unknown }>(requestAbs);
  const pairs = Array.isArray(request.pairs) ? request.pairs : [];
  const namesPlantedPair = pairs.some((pair) => Array.isArray(pair) && pair.length === 2
    && pair.includes(SITE1) && pair.includes(SITE2));
  if (request.source !== 'homepage-variety' || !namesPlantedPair) {
    fail('design-review-request does not name the planted pair [' + SITE1 + ', ' + SITE2 + ']: ' + JSON.stringify(request));
  }
}

export function assertAcceptance(paths: ConsumerPaths): void {
  for (const site of SITE_IDS) {
    const manifestAbs = path.join(paths.artifactRoot, site, '05-design-system', 'homepage-design', 'manifest.json');
    const manifest = readJson<{ acceptance?: unknown }>(manifestAbs);
    if (manifest.acceptance === null || manifest.acceptance === undefined) {
      fail('acceptance missing on ' + site + ' design manifest after the accept gate');
    }
  }
}

function npmInstallChromium(consumer: ReplayConsumer): void {
  const result = Bun.spawnSync(['npm', 'exec', '--', 'playwright', 'install', 'chromium'], {
    cwd: consumer.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env },
  });
  if (result.exitCode !== 0) {
    fail('playwright install chromium failed (exit ' + result.exitCode + '): ' + result.stderr.toString().slice(0, 1000));
  }
}

function enterAtDesignPhase(consumer: ReplayConsumer, label: string): void {
  runBun([ENTER_BLUEPRINT, BLUEPRINT, '--bind', 'network_id=' + NETWORK_ID, '--at', DESIGN_PHASE], consumer.root, label);
}

async function recordAttempt(startedAt: number): Promise<void> {
  const evidenceDir = path.join(RUN_ROOT, 'evidence');
  const consumer: ReplayConsumer = await createReplayConsumer(evidenceDir);
  applyConsumerEnv(consumer);
  clearSessionEnv(); // consumer.env carries the launcher's copies; delete after applyConsumerEnv
  delete process.env.SATELLITE_REVIEW_CAPTURE_STUB; // the review passes capture through the real browser
  SPEND_PATH = path.join(RUN_ROOT, 'spend.json');

  const paths: ConsumerPaths = consumerPaths(consumer.root, NETWORK_ID);
  bootstrapWorkspaceState(paths);
  placeSeed(paths);
  injectDesignSelfCheck(consumer);
  enterAtDesignPhase(consumer, 'enter-blueprint --at ' + DESIGN_PHASE);

  const waves: Record<string, WaveRecord> = {};
  const { handoffsDir, displayCopyDir, net00 } = designPaths(paths);

  const phaseEvents: PhaseEvent[] = [];

  // W1: directions absent → prep run 1 emits only the network-plan handoff.
  spendBeforeWave('W1');
  const prep1 = runPrep(consumer, paths, 'run1');
  if (prep1.network_plan_handoff === null) fail('prep run1 emitted no network-plan handoff: ' + JSON.stringify(prep1));
  const planAbs = path.join(handoffsDir, prep1.network_plan_handoff);
  const w1Jobs = [workerJob(consumer, planAbs, 'W1')];
  waves.W1 = { sessions: await runBatchChunk(consumer, paths, DESIGN_PHASE, w1Jobs, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[DESIGN_SKILL] as Tier };
  checkWaveTiers(w1Jobs, waves.W1.sessions);
  recordStep(consumer, paths, planAbs, 'plan');
  const parkedDir = path.join(net00, 'homepage-design-handoffs-dispatched');
  fs.mkdirSync(parkedDir, { recursive: true });
  fs.renameSync(planAbs, path.join(parkedDir, prep1.network_plan_handoff));
  settleWave('W1');

  // W2: sites lack home-display.json → prep emits one display-copy handoff
  // per site; both write-satellite-content sessions launch side by side.
  spendBeforeWave('W2');
  const prep2 = runPrep(consumer, paths, 'run2');
  if (prep2.display_copy_handoffs.length === 0) fail('prep run2 emitted no display-copy handoffs: ' + JSON.stringify(prep2));
  const copyAbsList = prep2.display_copy_handoffs.map((file) => path.join(displayCopyDir, file)).sort();
  const w2Jobs = copyAbsList.map((abs) => workerJob(consumer, abs, 'W2'));
  waves.W2 = { sessions: await runSideBySide(consumer, paths, w2Jobs), expectedTierFor: () => SKILL_TIER[CONTENT_SKILL] as Tier };
  checkWaveTiers(w2Jobs, waves.W2.sessions);
  for (const abs of copyAbsList) recordStep(consumer, paths, abs, 'display-copy');
  settleWave('W2');

  // Both home-display.json files exist now — inject the display-line bound
  // before W3 dispatches the design session (G19 postmortem).
  injectDisplayLineBound(consumer, paths.artifactRoot);

  // W3: prep emits one design handoff per site. site-1 dispatches on the
  // design slot; site-2 is never dispatched — the planted look-alike is
  // instantiated from site-1 and its outcome recorded honestly.
  // Chromium must exist before the design session so its injected
  // contrast self-check can render (blepsis's managed render path); the
  // later review captures reuse the same install.
  npmInstallChromium(consumer);
  spendBeforeWave('W3');
  const prep3 = runPrep(consumer, paths, 'run3');
  const site1File = prep3.design_handoffs.find((file) => file === SITE1 + '.json');
  const site2File = prep3.design_handoffs.find((file) => file === SITE2 + '.json');
  if (site1File === undefined || site2File === undefined) {
    fail('prep run3 emitted ' + JSON.stringify(prep3.design_handoffs) + ', expected both site handoffs');
  }
  const site1Abs = path.join(handoffsDir, site1File);
  const site2Abs = path.join(handoffsDir, site2File);
  const w3Jobs = [workerJob(consumer, site1Abs, 'W3')];
  waves.W3 = { sessions: await runBatchChunk(consumer, paths, DESIGN_PHASE, w3Jobs, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[DESIGN_SKILL] as Tier };
  checkWaveTiers(w3Jobs, waves.W3.sessions);
  recordStep(consumer, paths, site1Abs, 'design');
  // Stage-boundary snapshot (review F1): the W6 accept gate writes
  // acceptance into this dir later; s3-site-1-design records it as it stood.
  snapshotDesignDir(path.join(paths.artifactRoot, SITE1, '05-design-system', 'homepage-design'), 's3-site-1-design');
  await plantSite2(paths);
  const plantedLogAbs = writePlantedLog(consumer, site2Abs);
  const plantedOutcome = evaluatePlanted(consumer, site2Abs, plantedLogAbs);
  if (plantedOutcome !== 'complete') {
    log('evaluateAttempt produced no complete current record for unit ' + SITE2 + ' (planted); advanceOrdinary fallback armed (plan D7)');
  }
  recordPlantedStep(consumer, paths, site2Abs);
  closeDesignPhase(consumer, paths, 'planted unit ' + SITE2 + ' outcome ' + plantedOutcome);
  settleWave('W3');

  // Build, two passes (live-replay shape): --dev-source dists feed the audit
  // evidence sample; the audited pass runs with that evidence plus the
  // renderer upgrade pin design-prep wrote. Tool version pins stay set
  // through the review-verify gates (pre-flight pins; deleted at the end).
  // The planted copy can carry bindings site-1's sitemap resolved but
  // site-2's does not; the binding halt writes binding-repair.json, and the
  // designed repair wave (re-enter the phase, dispatch the repair handoff)
  // heals the markers before the real passes.
  const devBuild1 = spawnBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--dev-source'], consumer.root);
  if (devBuild1.code !== 0) {
    const bindingRepairs = SITE_IDS
      .map((site) => ({
        site,
        abs: path.join(paths.artifactRoot, site, '05-design-system', 'homepage-design', 'binding-repair.json'),
      }))
      .filter((entry) => fs.existsSync(entry.abs));
    // A planted binding-repair.json means the precondition failed to catch a
    // site-2-only binding: the repair contract would write repairs_used 1 and
    // spend site-2's one variety allowance, so the run stops and reports.
    const plantedRepair = bindingRepairs.find((entry) => entry.site === SITE2);
    if (plantedRepair !== undefined) {
      fail('planted site-2 design produced binding-repair.json (precondition must catch this before a repair spends the variety allowance): '
        + fs.readFileSync(plantedRepair.abs, 'utf8').slice(0, 500));
    }
    if (!devBuild1.stderr.includes('NETWORK_BUILD_FAILED') || bindingRepairs.length === 0) {
      fail('network-build dev-source pass failed (exit ' + devBuild1.code + '): ' + devBuild1.stderr.slice(0, 2000));
    }
    log('binding repair required: ' + JSON.stringify(bindingRepairs.map((entry) => ({ site: entry.site, binding: readJson<{ binding?: unknown }>(entry.abs).binding }))));

    // W-binding: the binding-repair wave, same lane shape as W5. prep emits
    // one design repair handoff per site holding binding-repair.json.
    spendBeforeWave('W-binding');
    enterAtDesignPhase(consumer, 'enter-blueprint --at ' + DESIGN_PHASE + ' (binding repair)');
    const prepBind = runPrep(consumer, paths, 'binding-repair');
    if (prepBind.needs_photo_gate.length > 0 || prepBind.needs_display_copy.length > 0 || prepBind.blocked.length > 0) {
      fail('prep binding-repair emitted a non-repair need: ' + JSON.stringify(prepBind));
    }
    const expected = new Set(bindingRepairs.map((entry) => entry.site + '.json'));
    if (prepBind.design_handoffs.length !== expected.size || !prepBind.design_handoffs.every((file) => expected.has(file))) {
      fail('prep binding-repair emitted ' + JSON.stringify(prepBind.design_handoffs) + ', expected ' + JSON.stringify([...expected]));
    }
    const wBindJobs = prepBind.design_handoffs.map((file) => workerJob(consumer, path.join(handoffsDir, file), 'W-binding'));
    waves['W-binding'] = { sessions: await runBatchChunk(consumer, paths, DESIGN_PHASE, wBindJobs, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[DESIGN_SKILL] as Tier };
    checkWaveTiers(wBindJobs, waves['W-binding'].sessions);
    for (const file of prepBind.design_handoffs) recordStep(consumer, paths, path.join(handoffsDir, file), 'repair');
    closeDesignPhase(consumer, paths, 'binding repair wave');
    settleWave('W-binding');
    runBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--dev-source'], consumer.root, 'network-build dev-source pass (after binding repair)');
  }
  const auditEvidenceDir = await writeAuditEvidence(consumer, paths, NETWORK_ID, evidenceDir);
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
  const upgradePath = path.join(net00, 'renderer-upgrade.json');
  let audited = spawnBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--audit-evidence-dir', auditEvidenceDir, '--upgrade', upgradePath], consumer.root);
  if (audited.code !== 0) {
    // Operator direction 2026-10-24: a homepage contrast halt on a designed
    // site (or on site-2 tracing to site-1's authored CSS) routes into the
    // site's one repair, then the audited pass retries once.
    const contrast = parseAuditContrastHalt(audited.stderr);
    if (contrast === null || !(await routeContrastRepair(consumer, paths, waves, handoffsDir, contrast))) {
      fail('network-build audited pass failed (exit ' + audited.code + '): ' + audited.stderr.slice(0, 2000));
    }
    audited = spawnBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--audit-evidence-dir', auditEvidenceDir, '--upgrade', upgradePath], consumer.root);
    if (audited.code !== 0) {
      fail('network-build audited pass failed after the contrast repair (exit ' + audited.code + '): ' + audited.stderr.slice(0, 2000));
    }
  }
  advanceOrdinary(consumer.root, 'network-build', 'review-prep');
  advanceOrdinary(consumer.root, 'review-prep', REVIEW_PHASE);

  // W4: real captures, the review batch wave, then the verify gate that must
  // emit site-2's design-review-request naming the planted pair.
  spendBeforeWave('W4');
  const prepReview1 = runBun([REVIEW_PREP_SCRIPT, NETWORK_ID], consumer.root, 'prepare-rendered-review wave1');
  const reviewJobs1 = reviewHandoffs(prepReview1.stdout, consumer)
    .map((abs) => workerJob(consumer, abs, 'W4'));
  if (reviewJobs1.length === 0) fail('prepare-rendered-review wave1 emitted no handoffs');
  waves.W4 = { sessions: await runBatchChunk(consumer, paths, REVIEW_PHASE, reviewJobs1, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[REVIEW_BATCH_SKILL] as Tier };
  checkWaveTiers(reviewJobs1, waves.W4.sessions);
  const reviewManifest1 = reviewManifestRel(paths.artifactRoot, paths.networkOut);
  advanceChecked(consumer.root, REVIEW_PHASE, '--manifest', reviewManifest1, VERIFY_PHASE);
  const gate1 = runGatePhase(consumer, paths, {
    networkId: NETWORK_ID,
    phaseName: VERIFY_PHASE,
    gateSkill: REVIEW_GATE_SKILL,
    gateScript: REVIEW_VERIFY_SCRIPT,
    gateId: 'network-review-verify-gate-1',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: repoRel(consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-1.log.json')),
    receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-1.json'),
    receiptLogRel: repoRel(consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-1.log.json')),
  }, phaseEvents);
  assertDesignRequest(paths);
  // Snapshot the negative pass's artifacts now that the gate wrote them:
  // W5 consumes the request file and W6 rewrites findings, site reviews and
  // repairs, so the recordings read the snapshots, not the lanes.
  const round1 = snapshotRound1(paths.artifactRoot, path.join(RUN_ROOT, 'round1'));
  settleWave('W4');

  // W5: re-enter the design phase; prep consumes the review request and emits
  // the site-2 repair handoff, dispatched on a design slot.
  spendBeforeWave('W5');
  enterAtDesignPhase(consumer, 'enter-blueprint --at ' + DESIGN_PHASE + ' (repair)');
  const prep4 = runPrep(consumer, paths, 'run4');
  const repairFile = prep4.design_handoffs.find((file) => file === SITE2 + '.json');
  if (repairFile === undefined || prep4.design_handoffs.length !== 1) {
    fail('prep run4 emitted ' + JSON.stringify(prep4.design_handoffs) + ', expected only the ' + SITE2 + ' repair handoff');
  }
  const repairAbs = path.join(handoffsDir, repairFile);
  const w5Jobs = [workerJob(consumer, repairAbs, 'W5')];
  waves.W5 = { sessions: await runBatchChunk(consumer, paths, DESIGN_PHASE, w5Jobs, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[DESIGN_SKILL] as Tier };
  checkWaveTiers(w5Jobs, waves.W5.sessions);
  recordStep(consumer, paths, repairAbs, 'repair');
  // Same stage-boundary rule: the accept gate writes acceptance into the
  // repaired dir after W6; r4 records the post-repair pre-acceptance state.
  snapshotDesignDir(path.join(paths.artifactRoot, SITE2, '05-design-system', 'homepage-design'), 'r4-site-2-repair');
  closeDesignPhase(consumer, paths, 'repair wave for ' + SITE2);
  settleWave('W5');

  // Rebuild both sites (same two passes), then recapture: the request
  // fingerprint changes with the fresh dist hashes, so both sites recapture.
  runBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--dev-source'], consumer.root, 'network-build dev-source pass 2');
  const auditEvidenceDir2 = await writeAuditEvidence(consumer, paths, NETWORK_ID, evidenceDir);
  runBun([BUILD_SCRIPT, '--network', NETWORK_ID, '--audit-evidence-dir', auditEvidenceDir2, '--upgrade', upgradePath], consumer.root, 'network-build audited pass 2');
  advanceOrdinary(consumer.root, 'network-build', 'review-prep');
  advanceOrdinary(consumer.root, 'review-prep', REVIEW_PHASE);

  // W6: second review wave + the accept gate; both manifests must carry
  // acceptance before the phase closes on the gate handoff.
  spendBeforeWave('W6');
  const prepReview2 = runBun([REVIEW_PREP_SCRIPT, NETWORK_ID], consumer.root, 'prepare-rendered-review wave2');
  const reviewJobs2 = reviewHandoffs(prepReview2.stdout, consumer)
    .map((abs) => workerJob(consumer, abs, 'W6'));
  if (reviewJobs2.length === 0) fail('prepare-rendered-review wave2 emitted no handoffs');
  waves.W6 = { sessions: await runBatchChunk(consumer, paths, REVIEW_PHASE, reviewJobs2, BIND_SEAMS), expectedTierFor: () => SKILL_TIER[REVIEW_BATCH_SKILL] as Tier };
  checkWaveTiers(reviewJobs2, waves.W6.sessions);
  const reviewManifest2 = reviewManifestRel(paths.artifactRoot, paths.networkOut);
  advanceChecked(consumer.root, REVIEW_PHASE, '--manifest', reviewManifest2, VERIFY_PHASE);
  const gate2 = runGatePhase(consumer, paths, {
    networkId: NETWORK_ID,
    phaseName: VERIFY_PHASE,
    gateSkill: REVIEW_GATE_SKILL,
    gateScript: REVIEW_VERIFY_SCRIPT,
    gateId: 'network-review-verify-gate-2',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: repoRel(consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-2.log.json')),
    receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-2.json'),
    receiptLogRel: repoRel(consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-2.log.json')),
  }, phaseEvents);
  if (gate2.repairUnitIds.length !== 0) fail('verify did not accept; repairs for ' + JSON.stringify(gate2.repairUnitIds));
  assertAcceptance(paths);
  advanceChecked(consumer.root, VERIFY_PHASE, '--gate-handoff', gate2.handoffRel, 'network-human-gate');
  settleWave('W6');

  delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;

  // Zero trap hits is the pass state: a hit means a paid API call left a bun
  // subprocess and the run is invalid.
  const trapHits = await readTrapHits(consumer);
  if (trapHits.length > 0) fail('fetch trap recorded ' + trapHits.length + ' api.anthropic.com hit(s): ' + JSON.stringify(trapHits));

  writeRecordingSet({
    consumer,
    paths,
    waves,
    reviewGate1RepairsAbs: gate1.repairsPath,
    reviewGate2RepairsAbs: gate2.repairsPath,
    round1,
    designSnapshotsAbs: {
      site1: stageSnapshotDir('s3-site-1-design'),
      planted: stageSnapshotDir('s3-site-2-planted'),
      repair: stageSnapshotDir('r4-site-2-repair'),
    },
    out: { recordingsRoot: RECORDINGS_ROOT, plantedRoot: PLANTED_ROOT, spendPath: SPEND_PATH },
  });
  log('wall time so far: ' + Math.round((Date.now() - startedAt) / 1000) + 's');
}

async function record(): Promise<void> {
  const argv = process.argv.slice(2);
  const grant = parseGrantFlag(argv);
  const keepRoot = argv.includes('--keep-root');
  runPreflight(ROOT);
  const startedAt = Date.now();
  RUN_ROOT = fs.mkdtempSync(path.join(os.tmpdir(), 'homepage-variety-run-'));
  log('run root: ' + RUN_ROOT + ' (grant: ' + grant + ')');
  try {
    await recordAttempt(startedAt);
  } catch (error) {
    try {
      if (keepRoot) {
        log('--keep-root: run root kept for inspection: ' + RUN_ROOT);
      } else {
        cleanup();
      }
    } catch (cleanupError) {
      throw new AggregateError([error, cleanupError], 'Homepage chain recording and cleanup failed');
    }
    throw error;
  }
  if (keepRoot) {
    log('--keep-root: run root kept as run evidence: ' + RUN_ROOT);
  } else {
    cleanup();
  }
  log('wall time: ' + Math.round((Date.now() - startedAt) / 1000) + 's');
}

if (import.meta.main) {
  try {
    await record();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(message.startsWith('[record-homepage-chain]') ? message : '[record-homepage-chain] ' + message);
    if (error instanceof UsageError) console.error(USAGE);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}
