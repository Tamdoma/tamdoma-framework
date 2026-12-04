/**
 * run-satellite-cadence-capture.ts — bounded cadence capture (leaf
 * cadence-capture). Restores the committed pilot-trials snapshot into a
 * disposable consumer, drives the deterministic network-plan and content
 * stages through content-verify, assembles a labelled synthetic
 * live-equivalent state (deployed snapshot + live ledger, no deploy), runs
 * the real admin cadence entry with no config alias and no canned ideas,
 * then the update run's append/swap planning, and stops pending
 * network-human-gate — before any purchase, DNS or deploy call.
 *
 * usage: run-satellite-cadence-capture.ts [--evidence-dir <dir>]
 *        run-satellite-cadence-capture.ts --from-stage <name> [--evidence-dir <dir>]
 *        run-satellite-cadence-capture.ts --plant canned|alias|pool [--evidence-dir <dir>]
 *
 * --plant seeds the named banned file after materialize so the broken case
 * is a one-command live proof: the capture fails by name before any launch.
 */
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import {
  launchSkillSession,
  type GateRecord,
  type SessionRecord,
  type SkillLaunch,
} from './lib/session-trace';
import {
  createReplayConsumer,
  offlineLedgerInitSpawn,
  readTrapHits,
  readTrapHitsArmed,
  type ReplayConsumer,
} from './lib/satellite-replay-consumer';
import {
  checkLogin,
  restoreSnapshot,
  trialEnv,
} from './lib/satellite-trial';
import {
  applyConsumerEnv,
  advanceChecked,
  advanceOrdinary,
  bootstrapWorkspaceState,
  consumerPaths,
  enterBlueprint,
  readPinnedTier,
  readWorkspacePhase,
  releaseLease,
  repoRel,
  runBun,
  runGatePhase,
  skillPrompt,
  writeAuditEvidence,
  type BatchChunkJob,
  type ConsumerPaths,
} from './run-satellite-live-replay';
import {
  checkpoint,
  compareCheckpoints,
  type ReplayCtx,
  type ReplayReceipt,
} from './run-satellite-update-replay';
import type { OfflineCloudflare } from '../../skills/dev-cf-pages-deploy/test/offline-cloudflare/index';
import { parseBlueprintPhases } from '../../hooks/infrastructure/phase-actor';
import { publishSnapshot } from '../../workspaces/seo/satellite-network/lib/deployed-snapshot';
import { reviewEnvelopePath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { updateNetworkLedger } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { NetworkLedger, SatelliteNetworkConfig, SiteLedger } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import type { UpdateCycle } from '../../workspaces/seo/satellite-network/lib/update-cycle';
import { buildRecordFileHash, currentBuildInputHashes, writeBuildRecord } from '../../skills/_shared/libraries/build-record';
import { treeHash } from '../../skills/_shared/libraries/tree-hash';
import { sha256, stableJsonForHash } from '../../hooks/infrastructure/hash-canonical';
import { sealSkippedReview } from './lib/skipped-review-seal';

const ROOT = path.resolve(import.meta.dir, '..', '..', '..');
const BLUEPRINT = 'satellite-network-v2';
const WORKSPACE = 'seo';
const SNAPSHOT_DIR = path.join(ROOT, '.claude', 'workflow', 'scripts', 'fixtures', 'pilot-trials', 'snapshot');
const PILOT_ABOUT_TITLES = path.join(ROOT, '.claude', 'workflow', 'scripts', 'fixtures', 'pilot-trials', 'about-titles-research.json');
const CAPTURE_DIR_REL = path.join('.temp', 'hook-capture');

const INIT_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/init.ts';
const PLAN_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts';
const BUILD_POOLS_SCRIPT = '.claude/skills/arch-discover-providers/scripts/build-pools.ts';
const PREP_SKILL = 'write-satellite-content';
const REVIEW_SKILL = 'write-review-copy';
const RESEARCH_SKILL = 'arch-discover-providers';
const CADENCE_SKILL = 'admin-satellite-publish-cadence';
const CONTENT_GATE_SKILL = 'write-satellite-content';
const REVIEW_GATE_SKILL = 'test-audit-satellite-network';
const BATCH_WORKER_SKILL = 'write-satellite-batch';
const SLOT_POOL_PATH = '.claude/skills/_shared/constants/batch-slot-pool.json';

// Pool group whose pin matches the batch worker's: its member slots are the
// only dispatches the slot-worker-pin gate admits for that worker.
function slotMembersFor(consumerRoot: string, workerSkill: string): string[] {
  const file = path.join(consumerRoot, SLOT_POOL_PATH);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    groups?: { model?: unknown; effort?: unknown; members?: unknown }[];
  };
  const pin = readPinnedTier(consumerRoot, workerSkill);
  const group = (parsed.groups ?? []).find((g) => g.model === pin.model && g.effort === pin.effort);
  const members = group !== undefined && Array.isArray(group.members) ? group.members : [];
  if (members.length < 1) throw new Error('batch slot pool has no group for ' + pin.model + '/' + pin.effort + ': ' + file);
  return members.filter((member): member is string => typeof member === 'string');
}
const FINALIZE_SCRIPT = '.claude/skills/write-satellite-content/scripts/finalize-network.ts';
const PHOTO_GATE_SCRIPT = '.claude/skills/dev-render-satellite/scripts/photo-gate.ts';
const DESIGN_PREP_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/design-prep.ts';
const ENTER_BLUEPRINT_SCRIPT = '.claude/workflow/scripts/enter-blueprint.ts';
const VERIFY_SCRIPT = '.claude/skills/write-satellite-content/scripts/verify-network.ts';
const BUILD_SCRIPT = '.claude/skills/dev-render-satellite/scripts/run-sites.ts';
const REVIEW_PREP_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts';
const REVIEW_VERIFY_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts';
const CONTENT_MANIFEST = '_content-manifest.yaml';
const REVIEW_MANIFEST = '08-review/review-manifest.yaml';
const AUDIT_LIGHTHOUSE_VERSION = '12.4.0';
const AUDIT_EXIFTOOL_VERSION = '13.10';

export const LOCAL_BOUNDARY = 'network-human-gate';
export const SESSION_ROLES = ['setup', 'cadence', 'update'] as const;
export type SessionRole = (typeof SESSION_ROLES)[number];

// ---------------------------------------------------------------------------
// Pure/testable pieces
// ---------------------------------------------------------------------------

export class SeamViolation extends Error {}

// Criterion 4 guard: the named replay seams fail the capture by name.
// controlRoot is the consumer's network control dir; the canned dir sits
// beside it (canonical engine) and the alias plus the retired approved-pool
// envelopes sit inside it.
export function assertNoReplaySeams(controlRoot: string): void {
  const alias = path.join(controlRoot, 'network-config.json');
  if (fs.existsSync(alias)) {
    throw new SeamViolation('config alias present in consumer: ' + alias);
  }
  const pools = ['approved-authority-pool.json', 'approved-dilutor-pool.json']
    .map((pool) => path.join(controlRoot, pool))
    .filter((planted) => fs.existsSync(planted));
  if (pools.length > 0) {
    throw new SeamViolation('approved pool present in consumer: ' + pools.join(', '));
  }
  const canned = path.join(path.dirname(controlRoot), 'canned-llm-output');
  if (fs.existsSync(canned)) {
    const files = (fs.readdirSync(canned, { recursive: true }) as string[])
      .filter((rel) => rel.endsWith('.json'));
    if (files.length > 0) {
      throw new SeamViolation('canned ideas present in consumer: ' + path.join(canned, files.sort()[0]));
    }
  }
}

// The synthetic live-equivalent ledger update: real deploy flips each site
// to live with a configured domain; drip stays pending so the cadence entry
// classifies the sites eligible. The label rides on deliverables because
// phase_log.event_type is a closed enum in the ledger schema.
export function syntheticLedgerUpdate(
  ledger: NetworkLedger,
  siteId: string,
  distHash: string,
  now: string,
  inputHash = '',
  dripState: 'pending' | 'paused' = 'pending',
): NetworkLedger {
  const site = ledger.sites.find((entry) => entry.site_id === siteId);
  if (site === undefined) throw new Error('syntheticLedgerUpdate: no site ' + siteId);
  site.current_state = 'live';
  site.drip_state = dripState;
  site.drip_last_run_ts = null;
  if (site.domain !== null) site.domain.status = 'configured';
  ledger.phase_log.push({
    phase: '09-deploy',
    site_id: siteId,
    started_at: now,
    completed_at: now,
    status: 'completed',
    input_hash: inputHash,
    output_hash: distHash,
    deliverables: ['synthetic-deploy/' + siteId],
    error: null,
  });
  return ledger;
}

export interface OutcomeRecord { kind: 'committed' | 'refused' | 'failed' | 'not_run' | 'planned' | 'no_update_target'; detail: string; cycle_id?: string }

export function buildVerdict(input: {
  revision: string;
  command: string;
  engineInvocation: string;
  cadenceOutcome: OutcomeRecord;
  updateOutcome: OutcomeRecord;
  boundary: string;
  sessionsByRole: Record<SessionRole, number>;
  syntheticFiles: string[];
  trapHits: number;
}): {
  revision: string; date: string; command: string; engine_invocation: string;
  cadence_outcome: OutcomeRecord; update_outcome: OutcomeRecord; boundary: string;
  sessions_by_role: Record<SessionRole, number>; synthetic_files: string[]; trap_hits: number;
} {
  return {
    revision: input.revision,
    date: new Date().toISOString(),
    command: input.command,
    engine_invocation: input.engineInvocation,
    cadence_outcome: input.cadenceOutcome,
    update_outcome: input.updateOutcome,
    boundary: input.boundary,
    sessions_by_role: input.sessionsByRole,
    synthetic_files: input.syntheticFiles,
    trap_hits: input.trapHits,
  };
}

export interface CaptureStage { name: string; guard: boolean }
export const STAGES: readonly CaptureStage[] = [
  { name: 'materialize', guard: true },
  { name: 'content-build', guard: true },
  { name: 'live-equivalent', guard: true },
  { name: 'cadence', guard: true },
  { name: 'update-run', guard: true },
  { name: 'final', guard: false },
];

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

function fail(message: string): never {
  throw new Error('cadence-capture: ' + message);
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

export function captureNetworkFiles(
  paths: Pick<ConsumerPaths, 'controlRoot' | 'artifactRoot'>,
  outDir: string,
): void {
  fs.mkdirSync(outDir, { recursive: true });
  fs.cpSync(paths.controlRoot, path.join(outDir, 'control'), { recursive: true });
  fs.cpSync(paths.artifactRoot, path.join(outDir, 'sites'), { recursive: true });
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function today(): string {
  return new Date().toISOString().slice(0, 10);
}

interface RoleSession extends SessionRecord { role: SessionRole }

interface RunState {
  consumer: ReplayConsumer;
  network_id: string | null;
  stages: Record<string, 'completed' | 'failed' | 'skipped'>;
  sessions: RoleSession[];
  stage_error?: string;
  attempt?: number;
}

function statePath(evidenceDir: string): string {
  return path.join(evidenceDir, 'run-state.json');
}

function writeState(evidenceDir: string, state: RunState): void {
  writeJson(statePath(evidenceDir), state);
}

function readState(evidenceDir: string): RunState | null {
  const file = statePath(evidenceDir);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8')) as RunState;
}

// The capture ctx narrows ReplayCtx: everything the checkpoint machinery
// reads (consumer, evidenceDir, networkId) plus stubs for the fields only
// the replay's own deploy/seam paths touch. The seam paths are never read;
// no deploy stage exists in this driver.
interface CaptureCtx {
  consumer: ReplayConsumer;
  evidenceDir: string;
  networkId: string;
  sessions: RoleSession[];
  gates: GateRecord[];
  attempt: number;
}

// A resumed attempt keeps its own numbered log path: reusing the previous
// attempt's path would overwrite that attempt's evidence, and posttool
// credits only a log written after its dispatch opened.
function sessionLogName(ctx: CaptureCtx, label: string): string {
  return today() + '-' + label + (ctx.attempt > 1 ? '-r' + String(ctx.attempt) : '') + '.md';
}

const STUB_SEAM: OfflineCloudflare = {
  bin_dir: path.join(os.tmpdir(), 'cadence-capture-no-seam'),
  wrangler_path: '',
  wrangler_hidden_path: '',
  preload_path: '',
  calls_path: '',
  state_path: '',
  controls_path: '',
};

function asReplayCtx(ctx: CaptureCtx): ReplayCtx {
  return {
    consumer: ctx.consumer,
    seam: STUB_SEAM,
    evidenceDir: ctx.evidenceDir,
    receipt: { gate_authorization: { kind: 'operator_launched_test_run', started_at: new Date().toISOString(), revision: ctx.consumer.revision }, criteria: [] } as ReplayReceipt,
    networkId: ctx.networkId,
    configPath: '',
    hosting: { config: null, label: null, hostname: null },
    sessions: ctx.sessions,
    gates: ctx.gates,
    scriptEnv: 'live',
  } as ReplayCtx;
}

function runScript(ctx: CaptureCtx, rel: string, args: string[], label: string, extraArgv: string[] = [], extraEnv?: Record<string, string>): void {
  runBun([...extraArgv, rel, ...args], ctx.consumer.root, label, extraEnv);
}

function runNpm(argv: string[], cwd: string): { code: number; stderr: string } {
  const result = Bun.spawnSync(['npm', ...argv], { cwd, stdout: 'pipe', stderr: 'pipe' });
  return { code: result.exitCode ?? -1, stderr: result.stderr.toString() };
}

async function launchSkill(ctx: CaptureCtx, role: SessionRole, skill: string, args: string): Promise<SessionRecord> {
  const pin = readPinnedTier(ctx.consumer.root, skill);
  const record = await launchSkillSession({ consumer: ctx.consumer.root, prompt: skillPrompt(skill, args), model: pin.model, effort: pin.effort })
    .catch((error: unknown) => {
      throw new Error((error as Error).message + ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript under ~/.claude/projects/)');
    })
    .finally(() => releaseLease(ctx.consumer.root));
  ctx.sessions.push({ ...record, role });
  return record;
}

function ledgerPathFor(paths: ConsumerPaths): string {
  return path.join(paths.controlRoot, 'ledger.json');
}

function readLedger(paths: ConsumerPaths): NetworkLedger | null {
  const file = ledgerPathFor(paths);
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as NetworkLedger) : null;
}

function affectedIds(paths: ConsumerPaths): string[] {
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  const cycles = (readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  if (last === null) return config.sites.map((site) => site.site_id);
  const open = new Set(last.sites.filter((site) => site.state === 'open').map((site) => site.site_id));
  return config.sites.map((site) => site.site_id).filter((id) => open.has(id));
}

function processedSiteIds(paths: ConsumerPaths): string[] {
  const ledger = readLedger(paths);
  if (ledger === null) return [];
  // pending/active take the full engine path; paused sites still enter the
  // cycle as typed_empty bundles, so the cadence checkpoint must include them.
  return ledger.sites
    .filter((site) => (site.current_state === 'live' || site.current_state === 'handed_off')
      && (site.drip_state === 'pending' || site.drip_state === 'active' || site.drip_state === 'paused'))
    .map((site) => site.site_id);
}

// Prep writes chrome.json for every config site, so its dispatched unit ids
// are every config site_id, not only the ledger-live subset.
function processedOrConfiguredSiteIds(paths: ConsumerPaths): string[] {
  if (!fs.existsSync(paths.configPath)) return [];
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  return config.sites.map((site) => site.site_id).sort();
}

// One handoff-shaped session phase: write the handoff, launch, posttool
// completion advances the blueprint phase (checked after).
async function runSessionPhase(
  ctx: CaptureCtx,
  role: SessionRole,
  paths: ConsumerPaths,
  input: {
    phaseName: string;
    skill: string;
    handoffId: string;
    objective: string;
    inputs: Record<string, unknown>;
    verifiedInputs: string[];
    outputs: Record<string, unknown>;
    nextPhase: string;
    extra?: Record<string, unknown>;
  },
): Promise<SessionRecord> {
  const handoffAbs = path.join(paths.handoffDir, input.handoffId + '.json');
  writeJson(handoffAbs, {
    $schema: 'handoff-v1',
    id: input.handoffId,
    skill: input.skill,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: input.phaseName,
    objective: input.objective,
    session_run: readPinnedTier(ctx.consumer.root, input.skill),
    inputs: input.inputs,
    verified_inputs: input.verifiedInputs,
    outputs: input.outputs,
    ...(input.extra ?? {}),
  });
  const record = await launchSkill(ctx, role, input.skill, path.relative(ctx.consumer.root, handoffAbs));
  const dispatch = record.dispatches.find((d) => d.skill === input.skill);
  if (!dispatch) throw new Error(input.phaseName + ': no ' + input.skill + ' dispatch captured');
  const after = readWorkspacePhase(paths);
  if (after.phase !== input.nextPhase) {
    throw new Error(input.phaseName + ' completion did not reach ' + input.nextPhase + ' (state says ' + after.phase + ')');
  }
  return record;
}

// The outcome store never deletes records: a unit whose recorded
// artifact_revision drifts from the bytes on disk (a sibling worker's
// shared-file rewrite, or a retry under the same attempt_id that the
// store dedups away) stays stale forever and fails manifest coverage on
// every resume. A batch drive first drops every record whose recorded
// hashes no longer match the files, so coverage names exactly the
// genuinely redeliverable units — the same verdict the evaluator reaches,
// made durable. Then, for each pending handoff about to re-dispatch, its
// own attempt records are dropped too: the store's per-attempt_id
// idempotence would otherwise ignore the retry and keep the pre-retry
// hashes.
function dropStaleOutcomeRecords(consumerRoot: string, manifestRel: string): void {
  const manifestAbs = path.join(consumerRoot, manifestRel.replace(/^\/+/, ''));
  const storeAbs = path.join(path.dirname(manifestAbs), 'unit-outcomes.json');
  if (!fs.existsSync(storeAbs)) return;
  const store = JSON.parse(fs.readFileSync(storeAbs, 'utf8')) as {
    requests?: Record<string, { units?: Record<string, { attempt_id?: string; attempts?: { attempt_id?: string }[]; artifact_revision?: Record<string, string> }> }>;
  };
  const fresh = (record: { artifact_revision?: Record<string, string> }): boolean =>
    Object.entries(record.artifact_revision ?? {}).every(([declared, hash]) => {
      const file = path.join(consumerRoot, declared.replace(/^\/+/, ''));
      return fs.existsSync(file) && sha256File(file) === hash;
    });
  let changed = false;
  for (const request of Object.values(store.requests ?? {})) {
    for (const [unitId, record] of Object.entries(request.units ?? {})) {
      if (!fresh(record)) {
        delete request.units![unitId];
        changed = true;
      }
    }
  }
  if (changed) fs.writeFileSync(storeAbs, JSON.stringify(store, null, 2) + '\n');
}

function dropStaleUnitRecords(consumerRoot: string, handoffDirAbs: string, handoffFile: string): void {
  const handoff = JSON.parse(fs.readFileSync(path.join(handoffDirAbs, handoffFile), 'utf8')) as {
    id?: unknown;
    inputs?: { manifest_path?: unknown };
  };
  const attemptId = typeof handoff.id === 'string' ? handoff.id : null;
  const manifestField = handoff.inputs?.manifest_path;
  if (attemptId === null || typeof manifestField !== 'string') return;
  const manifestAbs = path.join(consumerRoot, manifestField.replace(/^\/+/, ''));
  const storeAbs = path.join(path.dirname(manifestAbs), 'unit-outcomes.json');
  if (!fs.existsSync(storeAbs)) return;
  const store = JSON.parse(fs.readFileSync(storeAbs, 'utf8')) as {
    requests?: Record<string, { units?: Record<string, { attempt_id?: string; attempts?: { attempt_id?: string }[] }> }>;
  };
  let changed = false;
  for (const request of Object.values(store.requests ?? {})) {
    for (const [unitId, record] of Object.entries(request.units ?? {})) {
      const seen = record.attempt_id === attemptId
        || (record.attempts ?? []).some((attempt) => attempt.attempt_id === attemptId);
      if (seen) {
        delete request.units![unitId];
        changed = true;
      }
    }
  }
  if (changed) fs.writeFileSync(storeAbs, JSON.stringify(store, null, 2) + '\n');
}

// Chunked slot-session batch drive (live-replay's runBatchPhase shape).
async function runBatchPhase(
  ctx: CaptureCtx,
  role: SessionRole,
  paths: ConsumerPaths,
  phaseName: string,
  handoffDirAbs: string,
  manifestRel: string,
  closeTo: string,
): Promise<void> {
  const handoffFiles = fs.existsSync(handoffDirAbs)
    ? fs.readdirSync(handoffDirAbs).filter((f) => f.endsWith('.json')).sort()
    : [];
  if (handoffFiles.length === 0) {
    throw new Error(phaseName + ': no batch handoffs under ' + handoffDirAbs);
  }
  dropStaleOutcomeRecords(ctx.consumer.root, manifestRel);
  // Handoffs that finished an earlier attempt hold a DONE log at their
  // declared log_path. A handoff whose DONE log survived while one of its
  // units was dropped must lose the log too: posttool credits only a log
  // written after its dispatch opened, so the survivor is never the
  // re-dispatch's evidence, and dropping it keeps a crashed re-dispatch
  // from leaving a misleading DONE beside the dropped outcome records.
  const outcomeStoreAbs = path.join(path.dirname(path.join(ctx.consumer.root, manifestRel)), 'unit-outcomes.json');
  const outcomeUnits = fs.existsSync(outcomeStoreAbs)
    ? (JSON.parse(fs.readFileSync(outcomeStoreAbs, 'utf8')) as {
        requests?: Record<string, { units?: Record<string, unknown> }>;
      }).requests ?? {}
    : {};
  const recordedUnits = new Set(Object.values(outcomeUnits).flatMap((r) => Object.keys(r.units ?? {})));
  for (const file of handoffFiles) {
    const handoff = JSON.parse(fs.readFileSync(path.join(handoffDirAbs, file), 'utf8')) as {
      work?: { items?: { unit_id?: unknown }[] };
      outputs?: { log_path?: unknown };
    };
    const declared = handoff.outputs?.log_path;
    if (typeof declared !== 'string') continue;
    const logAbs = path.join(ctx.consumer.root, declared.replace(/^\/+/, ''));
    const done = fs.existsSync(logAbs) && /^result:[ \t]*DONE/m.test(fs.readFileSync(logAbs, 'utf8'));
    const ownsUnrecorded = (handoff.work?.items ?? []).some((item) =>
      typeof item.unit_id === 'string' && !recordedUnits.has(item.unit_id));
    if (done && ownsUnrecorded) fs.rmSync(logAbs);
  }
  const pendingFiles = handoffFiles.filter((file) => {
    const handoff = JSON.parse(fs.readFileSync(path.join(handoffDirAbs, file), 'utf8')) as {
      outputs?: { log_path?: unknown };
    };
    const declared = handoff.outputs?.log_path;
    if (typeof declared !== 'string') return true;
    const logAbs = path.join(ctx.consumer.root, declared.replace(/^\/+/, ''));
    return !(fs.existsSync(logAbs) && /^result:[ \t]*DONE/m.test(fs.readFileSync(logAbs, 'utf8')));
  });
  for (const file of pendingFiles) dropStaleUnitRecords(ctx.consumer.root, handoffDirAbs, file);
  if (pendingFiles.length === 0) {
    advanceChecked(ctx.consumer.root, phaseName, '--manifest', manifestRel, closeTo);
    return;
  }
  const files = pendingFiles;
  // The slot-worker-pin gate refuses a slot whose pin differs from the
  // worker skill's, so batch handoffs dispatch over the pool group whose
  // pin matches the batch worker's, not slot-1's group.
  const slotMembers = slotMembersFor(ctx.consumer.root, BATCH_WORKER_SKILL);
  const jobs: BatchChunkJob[] = files.map((file, i) => {
    const slot = slotMembers[i % slotMembers.length];
    const pin = readPinnedTier(ctx.consumer.root, slot);
    const handoffRel = path.relative(ctx.consumer.root, path.join(handoffDirAbs, file));
    return {
      slot,
      handoff_rel: handoffRel,
      launch: { consumer: ctx.consumer.root, prompt: skillPrompt(slot, handoffRel), model: pin.model, effort: pin.effort } satisfies SkillLaunch,
    };
  });
  const records: SessionRecord[] = [];
  for (const job of jobs) {
    // The forked worker binds its agent_id at Skill posttool, which fires
    // when the worker finishes: hold the lease for the whole session rather
    // than watching for an early bind, then release for the next job.
    try {
      records.push(await launchSkillSession(job.launch));
    } finally {
      releaseLease(ctx.consumer.root);
    }
  }
  ctx.sessions.push(...records.map((record) => ({ ...record, role })));
  records.forEach((record, i) => {
    const slot = slotMembers[i % slotMembers.length];
    const dispatch = record.dispatches.find((d) => d.skill === slot);
    if (!dispatch) {
      throw new Error(phaseName + ': session ' + record.session_id + ' captured no ' + slot + ' dispatch');
    }
  });
  advanceChecked(ctx.consumer.root, phaseName, '--manifest', manifestRel, closeTo);
}

// ---------------------------------------------------------------------------
// Stages
// ---------------------------------------------------------------------------

function networkIdFromSnapshot(consumerRoot: string): string {
  const dir = path.join(consumerRoot, '.spec', 'workspaces', WORKSPACE, 'satellite-network');
  const ids = fs.existsSync(dir)
    ? fs.readdirSync(dir).filter((entry) => fs.existsSync(path.join(dir, entry, 'satellite-network-config.json')))
    : [];
  if (ids.length !== 1) fail('snapshot restored ' + ids.length + ' networks, expected exactly 1 under ' + dir);
  return ids[0];
}

function stageMaterialize(ctx: CaptureCtx, plant: 'canned' | 'alias' | 'pool' | null): void {
  for (const rel of (fs.readdirSync(ctx.consumer.root, { recursive: true }) as string[])
    .filter((entry) => path.basename(entry).startsWith('.env'))) {
    fs.rmSync(path.join(ctx.consumer.root, rel));
  }
  restoreSnapshot(ctx.consumer.root, SNAPSHOT_DIR);
  ctx.networkId = networkIdFromSnapshot(ctx.consumer.root);
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  // The first plan draws every site fresh, so their About titles freeze first.
  // research-worker-commands binding decision 3: the framework fixture input
  // is staged under the consumer root before the script call.
  const titlesScratch = path.join(ctx.consumer.root, '.temp', 'cadence-capture', 'about-titles-research.json');
  fs.mkdirSync(path.dirname(titlesScratch), { recursive: true });
  fs.copyFileSync(PILOT_ABOUT_TITLES, titlesScratch);
  runScript(ctx, BUILD_POOLS_SCRIPT, ['--about-titles', titlesScratch, '--network-config', paths.configPath, '--output-dir', path.join(paths.artifactRoot, '00-network')], 'build-pools-about-titles');
  if (plant === 'alias') {
    fs.copyFileSync(paths.configPath, path.join(paths.controlRoot, 'network-config.json'));
  } else if (plant === 'canned') {
    const canned = path.join(path.dirname(paths.controlRoot), 'canned-llm-output');
    writeJson(path.join(canned, 'deadbeef' + '0'.repeat(56) + '.json'), { prompt_template: 'planted', suggestions: [] });
  } else if (plant === 'pool') {
    writeJson(path.join(paths.controlRoot, 'approved-authority-pool.json'), { _schema_version: '1.0.0', entries: [] });
  }
  // The guard precedes even the login probe: criterion 4 is failure by name
  // before ANY launch, and checkLogin is itself a claude -p call.
  assertNoReplaySeams(paths.controlRoot);
  applyConsumerEnv(ctx.consumer);
  checkLogin(ctx.consumer.root, trialEnv(process.env, { consumerRoot: ctx.consumer.root, trapLogPath: ctx.consumer.trap_log_path }));
  fs.mkdirSync(path.join(ctx.consumer.root, CAPTURE_DIR_REL), { recursive: true });
}

async function stageContentBuild(ctx: CaptureCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  bootstrapWorkspaceState(paths); // idempotent: snapshot state files already exist
  // The stage resumes at whichever blueprint phase the last attempt reached;
  // an earlier attempt's partial advance is left in place and skipped over.
  const at = readWorkspacePhase(paths);
  const reached = ['network-plan', 'content-prep', 'content-writing', 'content-finalize', 'content-review', 'content-verify', 'network-photo-gate'];
  const atIndex = reached.indexOf(at.phase);
  if (atIndex === -1) {
    throw new Error('content-build resume at unexpected workspace phase ' + at.phase);
  }

  if (atIndex <= 0) {
    // Deterministic plan step (brief's run-satellite-live-replay.ts:1195).
    runScript(ctx, PLAN_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'network-plan');
    advanceOrdinary(ctx.consumer.root, 'network-plan', 'content-prep');
  }

  if (atIndex <= 1) {
    const providersRel = repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json'));
    if (!fs.existsSync(path.join(ctx.consumer.root, providersRel.slice(1)))) {
      throw new Error('content-prep handoff input missing: ' + providersRel);
    }
    await runSessionPhase(ctx, 'setup', paths, {
      phaseName: 'content-prep',
      skill: PREP_SKILL,
      handoffId: 'capture-content-prep-' + String(ctx.attempt),
      objective: 'Run the prep route for network ' + ctx.networkId + ': prepare-briefs.ts, then one chrome.json per site from persona editorial_identity plus sitemap display titles.',
      inputs: {
        mode: 'prep',
        network_id: ctx.networkId,
        network_config_path: repoRel(ctx.consumer.root, paths.configPath),
        network_root: paths.networkOut,
        providers_path: providersRel,
      },
      verifiedInputs: ['network_config_path', 'network_root', 'providers_path'],
      outputs: {
        deliverable_dir: repoRel(ctx.consumer.root, paths.artifactRoot),
        log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, sessionLogName(ctx, 'capture-content-prep'))),
      },
      // The prep worker reports log-facts units prepare-briefs plus one
      // chrome-<site> per site; the completion check requires the dispatched
      // unit ids, so the handoff declares them.
      extra: {
        work: {
          items: [
            { unit_id: 'prepare-briefs' },
            ...processedOrConfiguredSiteIds(paths).map((siteId) => ({ unit_id: 'chrome-' + siteId })),
          ],
        },
      },
      nextPhase: 'content-writing',
    });
  }

  if (atIndex <= 2) {
    await runBatchPhase(
      ctx, 'setup', paths, 'content-writing',
      path.join(paths.controlRoot, 'content-handoffs', 'round-1'),
      paths.networkOut + '/' + CONTENT_MANIFEST,
      'content-finalize',
    );
  }

  if (atIndex <= 3) {
    runScript(ctx, FINALIZE_SCRIPT, [ctx.networkId], 'content-finalize');
    advanceOrdinary(ctx.consumer.root, 'content-finalize', 'content-review');
  }

  if (atIndex <= 4) {
    // content-review: real review session on the blueprint's phase inputs
    // (live-replay's drive — update-replay skips this; the brief's content
    // stages follow the live route).
    const reviewPhase = (parseBlueprintPhases(WORKSPACE + '/' + BLUEPRINT) ?? fail('cannot parse ' + WORKSPACE + '/' + BLUEPRINT))
      .find((phase) => phase.name === 'content-review') ?? fail(BLUEPRINT + ' has no content-review phase');
    const writerHandoffDir = path.join(paths.controlRoot, 'content-handoffs', 'round-1');
    const writerHandoffFile = fs.readdirSync(writerHandoffDir).filter((f) => f.endsWith('.json')).sort()[0]
      ?? fail('content-review: no writer handoff under ' + writerHandoffDir);
    const reviewHandoffAbs = path.join(paths.handoffDir, 'capture-content-review-' + String(ctx.attempt) + '.json');
    const reviewInputs: Record<string, unknown> = {
      ...reviewPhase.inputs,
      previous_phase_handoff_path: repoRel(ctx.consumer.root, path.join(writerHandoffDir, writerHandoffFile)),
      phase_handoff_path: repoRel(ctx.consumer.root, reviewHandoffAbs),
    };
    const reviewPin = readPinnedTier(ctx.consumer.root, REVIEW_SKILL);
    writeJson(reviewHandoffAbs, {
      $schema: 'handoff-v1',
      id: 'capture-content-review-' + String(ctx.attempt),
      skill: REVIEW_SKILL,
      mode: 'blueprint',
      blueprint: BLUEPRINT,
      phase: 'content-review',
      route: reviewPhase.route,
      objective: 'Review the finished satellite copy for network ' + ctx.networkId + ' against each site editorial_identity and fix concrete defects in place.',
      session_run: reviewPin,
      inputs: reviewInputs,
      verified_inputs: Object.keys(reviewInputs).filter((key) => key.endsWith('_path')),
      outputs: {
        deliverable_dir: paths.networkOut + '/',
        log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', REVIEW_SKILL, sessionLogName(ctx, 'capture-content-review'))),
      },
    });
    const reviewRecord = await launchSkill(ctx, 'setup', REVIEW_SKILL, path.relative(ctx.consumer.root, reviewHandoffAbs));
    if (!reviewRecord.dispatches.some((d) => d.skill === REVIEW_SKILL)) {
      throw new Error('content-review: no ' + REVIEW_SKILL + ' dispatch captured');
    }
    const afterReview = readWorkspacePhase(paths);
    if (afterReview.phase !== 'content-verify') {
      throw new Error('content-review completion did not advance to content-verify (state says ' + afterReview.phase + ')');
    }
  }

  if (atIndex <= 5) {
    const install = runNpm(['exec', '--', 'playwright', 'install', 'chromium'], ctx.consumer.root);
    if (install.code !== 0) {
      throw new Error('playwright install chromium failed (exit ' + install.code + '): ' + install.stderr.slice(0, 1000));
    }

    const reviewDir = path.join(paths.controlRoot, 'content-verify');
    const contentGate = runGatePhase(ctx.consumer, paths, {
      networkId: ctx.networkId,
      phaseName: 'content-verify',
      gateSkill: CONTENT_GATE_SKILL,
      gateScript: VERIFY_SCRIPT,
      gateId: 'content-verify-gate-capture-1',
      scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
      scriptLogRel: null,
      receiptRepairsAbs: path.join(reviewDir, 'repairs.accepted.content-verify-gate-capture-1.json'),
      receiptLogRel: repoRel(ctx.consumer.root, path.join(reviewDir, 'content-verify-gate-capture-1.log.json')),
    }, []);
    if (contentGate.repairUnitIds.length !== 0) {
      throw new Error('content-verify did not accept on the first pass: ' + JSON.stringify(contentGate.repairUnitIds));
    }
    ctx.gates.push({
      gate_handoff_id: contentGate.id,
      repairs_path: contentGate.repairsPath,
      repairs_sha256: sha256File(contentGate.repairsPath),
      repair_unit_ids: contentGate.repairUnitIds,
      accepted: true,
    });
    advanceChecked(ctx.consumer.root, 'content-verify', '--gate-handoff', contentGate.handoffRel, 'network-photo-gate');
  }
}

// The leaf's novel stage: everything below is synthetic and labelled. The
// dev-source pass renders real dist trees; build records, deployed
// snapshots and the ledger's live mutation are then written directly —
// deploy, purchase and DNS never run.
async function stageLiveEquivalent(ctx: CaptureCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  runScript(ctx, PHOTO_GATE_SCRIPT, ['--network', ctx.networkId, '--reply', 'skip'], 'network-photo-gate');
  advanceOrdinary(ctx.consumer.root, 'network-photo-gate', 'network-homepage-design');
  // Design lane skipped: no paid dispatch in capture. Prep's emitted
  // handoffs are replay artifacts; the lane closes at network-build.
  runScript(ctx, DESIGN_PREP_SCRIPT, [ctx.networkId], 'network-homepage-design prep');
  runBun([ENTER_BLUEPRINT_SCRIPT, BLUEPRINT, '--bind', 'network_id=' + ctx.networkId, '--at', 'network-build'], ctx.consumer.root, 'enter-blueprint --at network-build');
  runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--dev-source'], 'network-build dev-source pass');
  advanceOrdinary(ctx.consumer.root, 'network-build', 'review-prep');

  const now = new Date().toISOString();
  const labelled: { path: string; reason: string }[] = [];
  const configPath = paths.configPath;
  const config = JSON.parse(fs.readFileSync(configPath, 'utf8')) as SatelliteNetworkConfig;

  const specRoot = paths.specRoot;
  const priorSpecRoot = process.env.TAMDOMA_TEST_SPEC_ROOT;
  process.env.TAMDOMA_TEST_SPEC_ROOT = specRoot;
  try {
    for (const site of config.sites) {
      const siteId = site.site_id;
      const siteRoot = path.join(paths.artifactRoot, siteId);
      const dist = path.join(siteRoot, '07-build', 'dist');
      if (!fs.existsSync(dist)) fail('live-equivalent: dev-source build produced no dist at ' + dist);
      const distHash = await treeHash(dist, []);
      await writeBuildRecord(siteRoot, {
        _schema_version: '1.0.0',
        site_id: siteId,
        renderer_version: 'synthetic-devsource',
        site_url: 'https://' + (site.domain?.preferred_name ?? siteId) + '/',
        dist_tree_hash: distHash,
        input_hashes: await currentBuildInputHashes(siteRoot),
      });
      const buildHash = await buildRecordFileHash(siteRoot);
      await publishSnapshot(ctx.networkId, siteId, siteRoot, {
        revision: buildHash,
        dist_tree_hash: distHash,
        version_id: null,
        deployed_at: now,
      });
      // Engine-classification boundary: the engine drafts article pages for
      // every non-partner_business site and asserts a topic_hub group. A site
      // whose sitemap carries none cannot be drafted today (the recorded
      // upstream refusal); marking it paused is the designed operator state
      // for "site live, drip not requested" and still lands it in the cycle
      // as a typed_empty bundle. Draftable sites stay pending.
      const sitemap = JSON.parse(fs.readFileSync(path.join(siteRoot, '03-ia', 'sitemap.json'), 'utf8')) as {
        pages?: { page_kind?: string; group?: string }[];
      };
      const draftable = site.site_type === 'partner_business'
        || (sitemap.pages ?? []).some((page) => page.page_kind === 'topic_hub' && typeof page.group === 'string' && page.group.length > 0);
      const dripState = draftable ? 'pending' as const : 'paused' as const;
      labelled.push({ path: 'seo/satellite-network/' + ctx.networkId + '/' + siteId + '/07-build/build-record.json', reason: 'synthetic build record' });
      labelled.push({ path: '.spec/workspaces/seo/satellite-network/' + ctx.networkId + '/deployed/' + siteId, reason: 'synthetic deployed snapshot' });
      await updateNetworkLedger(ledgerPathFor(paths), (ledger) => syntheticLedgerUpdate(ledger, siteId, distHash, now, buildHash, dripState));
      if (!draftable) {
        labelled.push({ path: '.spec/workspaces/seo/satellite-network/' + ctx.networkId + '/ledger.json#sites/' + siteId + '/drip_state', reason: 'synthetic pause: ' + site.site_type + ' site has no topic_hub group; engine article-draft path would refuse (recorded upstream defect)' });
      }
    }
    await updateNetworkLedger(ledgerPathFor(paths), (ledger) => {
      ledger.current_state = 'live';
      ledger.updated_at = now;
      ledger.config_hash = sha256(stableJsonForHash(config as never));
      return ledger;
    });
  } finally {
    if (priorSpecRoot === undefined) delete process.env.TAMDOMA_TEST_SPEC_ROOT;
    else process.env.TAMDOMA_TEST_SPEC_ROOT = priorSpecRoot;
  }
  labelled.push({ path: '.spec/workspaces/seo/satellite-network/' + ctx.networkId + '/ledger.json', reason: 'sites live with pending drip; labelled 09-deploy phase-log rows; config_hash refreshed' });
  writeJson(path.join(ctx.consumer.root, 'synthetic-inputs.json'), { label: 'synthetic', files: labelled });
}

async function stageCadence(ctx: CaptureCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const intended = processedSiteIds(paths);
  const replay = asReplayCtx(ctx);
  const before = await checkpoint(replay, 'before-cadence', intended);
  const ledgerBefore = readLedger(paths);
  writeJson(path.join(ctx.evidenceDir, 'cycle', 'ledger.before.json'), ledgerBefore);

  await launchSkill(ctx, 'cadence', CADENCE_SKILL, '');

  const after = await checkpoint(replay, 'after-cadence', intended);
  const violations = compareCheckpoints(before, after, 'cadence');
  const ledgerAfter = readLedger(paths);
  writeJson(path.join(ctx.evidenceDir, 'cycle', 'ledger.after.json'), ledgerAfter);

  const logFile = path.join(paths.controlRoot, 'drip-cadence.log.jsonl');
  if (fs.existsSync(logFile)) fs.copyFileSync(logFile, path.join(ctx.evidenceDir, 'cycle', 'drip-cadence.log.jsonl'));
  const proposal = path.join(paths.controlRoot, 'drip-proposal.json');
  if (fs.existsSync(proposal)) {
    fs.mkdirSync(path.join(ctx.evidenceDir, 'cycle'), { recursive: true });
    fs.copyFileSync(proposal, path.join(ctx.evidenceDir, 'cycle', 'drip-proposal.json'));
  }
  const statusHtml = path.join(paths.artifactRoot, 'STATUS.html');
  if (fs.existsSync(statusHtml)) fs.copyFileSync(statusHtml, path.join(ctx.evidenceDir, 'cycle', 'STATUS.html'));

  const cycles = (ledgerAfter?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  const outcome: OutcomeRecord = last === null
    ? { kind: 'refused', detail: 'no update_cycles entry appended; engine log ' + (fs.existsSync(logFile) ? 'drip-cadence.log.jsonl' : 'absent') }
    : { kind: 'committed', detail: 'cycle ' + last.cycle_id + ' members ' + last.sites.map((site) => site.site_id).join(','), cycle_id: last.cycle_id };
  writeJson(path.join(ctx.evidenceDir, 'cycle', 'cadence-outcome.json'), { outcome, checkpoint_violations: violations });
}

async function stageUpdateRun(ctx: CaptureCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  // The update cycle re-walks the blueprint from foundation-init, so a
  // fresh entry rewinds the phase pointer; the research handoff's presence
  // marks a cycle already entered, where the workspace phase is the resume
  // point (live-equivalent's review-prep and update's own review-prep are
  // otherwise indistinguishable).
  const entered = fs.existsSync(path.join(paths.handoffDir, 'capture-network-research-update.json'));
  if (!entered) {
    enterBlueprint(ctx.consumer.root, ctx.networkId);
  }
  const at = readWorkspacePhase(paths);
  const updateReached = ['foundation-init', 'network-research', 'network-plan', 'content-prep', 'content-writing', 'content-finalize', 'content-review', 'content-verify', 'network-photo-gate', 'network-homepage-design', 'network-build', 'review-prep', 'network-rendered-review', 'network-review-verify', LOCAL_BOUNDARY];
  const atIndex = updateReached.indexOf(at.phase);
  if (atIndex === -1) {
    throw new Error('update-run resume at unexpected workspace phase ' + at.phase);
  }
  if (atIndex <= 0) {
    const spawn = offlineLedgerInitSpawn(ctx.consumer.root, paths.configPath);
    runScript(ctx, INIT_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot, '--handoff-network-id', ctx.networkId], 'foundation-init', spawn.argv, spawn.env);
    advanceOrdinary(ctx.consumer.root, 'foundation-init', 'network-research');
  }
  if (atIndex <= 1) {
  await runSessionPhase(ctx, 'update', paths, {
    phaseName: 'network-research',
    skill: RESEARCH_SKILL,
    handoffId: 'capture-network-research-update',
    objective: 'Replay the recorded search outputs already in output_path through the finalize subroutines for network ' + ctx.networkId + ' (update cycle): run finalize/build-providers-file then finalize/build-pools-file with the handoff inputs, verify providers.json plus pools/ and citations.json, and write the execution log. Do not run WebSearch: the recorded outputs are the replay inputs.',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      output_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      min_providers: 8,
      operator_ranking: JSON.parse(fs.readFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), 'utf8')) as unknown,
    },
    verifiedInputs: ['network_config_path', 'output_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'architecture', RESEARCH_SKILL, sessionLogName(ctx, 'capture-research-update'))),
    },
    nextPhase: 'network-plan',
  });
  }

  if (atIndex <= 2) {
    runScript(ctx, PLAN_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'network-plan');
    advanceOrdinary(ctx.consumer.root, 'network-plan', 'content-prep');
  }

  if (atIndex <= 3) {
  const providersRel = repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json'));
  await runSessionPhase(ctx, 'update', paths, {
    phaseName: 'content-prep',
    skill: PREP_SKILL,
    handoffId: 'capture-content-prep-update',
    objective: 'Run the prep route for network ' + ctx.networkId + ' (update cycle): prepare-briefs.ts, then one chrome.json per site from persona editorial_identity plus sitemap display titles.',
    inputs: {
      mode: 'prep',
      network_id: ctx.networkId,
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      network_root: paths.networkOut,
      providers_path: providersRel,
    },
    verifiedInputs: ['network_config_path', 'network_root', 'providers_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, paths.artifactRoot),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, sessionLogName(ctx, 'capture-content-prep-update'))),
    },
    extra: {
      work: {
        items: [
          { unit_id: 'prepare-briefs' },
          ...processedOrConfiguredSiteIds(paths).map((siteId) => ({ unit_id: 'chrome-' + siteId })),
        ],
      },
    },
    nextPhase: 'content-writing',
  });
  }

  if (atIndex <= 4) {
    const handoffRoot = path.join(paths.controlRoot, 'content-handoffs');
    const rounds = fs.existsSync(handoffRoot) ? fs.readdirSync(handoffRoot).filter((dir) => /^round-\d+$/.test(dir)).sort() : [];
    const newest = rounds.length === 0 ? null : rounds[rounds.length - 1];
    if (newest === null) fail('update-run: no content-handoffs/round-N after content-prep');
    await runBatchPhase(
      ctx, 'update', paths, 'content-writing',
      path.join(handoffRoot, newest),
      paths.networkOut + '/' + CONTENT_MANIFEST,
      'content-finalize',
    );
  }

  if (atIndex <= 5) {
    runScript(ctx, FINALIZE_SCRIPT, [ctx.networkId], 'content-finalize');
    advanceOrdinary(ctx.consumer.root, 'content-finalize', 'content-review');
  }
  if (atIndex <= 6) {
    // The capture skips the live review for cost, so the seal stands in once
    // per entry into the skip block (D11).
    sealSkippedReview({ networkRoot: paths.artifactRoot, label: 'cadence-capture-update', cwd: ctx.consumer.root });
    advanceOrdinary(ctx.consumer.root, 'content-review', 'content-verify');
  }

  if (atIndex <= 7) {
  const reviewDir = path.join(paths.controlRoot, 'content-verify');
  const contentGate = runGatePhase(ctx.consumer, paths, {
    networkId: ctx.networkId,
    phaseName: 'content-verify',
    gateSkill: CONTENT_GATE_SKILL,
    gateScript: VERIFY_SCRIPT,
    gateId: 'content-verify-gate-update',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: null,
    receiptRepairsAbs: path.join(reviewDir, 'repairs.accepted.content-verify-gate-update.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(reviewDir, 'content-verify-gate-update.log.json')),
  }, []);
  if (contentGate.repairUnitIds.length !== 0) {
    throw new Error('update content-verify did not accept: ' + JSON.stringify(contentGate.repairUnitIds));
  }
  ctx.gates.push({
    gate_handoff_id: contentGate.id,
    repairs_path: contentGate.repairsPath,
    repairs_sha256: sha256File(contentGate.repairsPath),
    repair_unit_ids: contentGate.repairUnitIds,
    accepted: true,
  });
  advanceChecked(ctx.consumer.root, 'content-verify', '--gate-handoff', contentGate.handoffRel, 'network-photo-gate');
  }

  if (atIndex <= 8) {
    runScript(ctx, PHOTO_GATE_SCRIPT, ['--network', ctx.networkId, '--reply', 'skip'], 'network-photo-gate');
    advanceOrdinary(ctx.consumer.root, 'network-photo-gate', 'network-homepage-design');
  }

  if (atIndex <= 9) {
    // Design lane skipped: no paid dispatch in capture.
    runScript(ctx, DESIGN_PREP_SCRIPT, [ctx.networkId], 'network-homepage-design prep');
    runBun([ENTER_BLUEPRINT_SCRIPT, BLUEPRINT, '--bind', 'network_id=' + ctx.networkId, '--at', 'network-build'], ctx.consumer.root, 'enter-blueprint --at network-build');
  }

  if (atIndex <= 10) {
    runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--dev-source'], 'network-build dev-source pass');
    const auditEvidenceDir = await writeAuditEvidence(ctx.consumer, paths, ctx.networkId, ctx.evidenceDir);
    process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
    process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
    try {
      runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--audit-evidence-dir', auditEvidenceDir], 'network-build');
    } finally {
      delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
      delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
    }
    advanceOrdinary(ctx.consumer.root, 'network-build', 'review-prep');
  }

  if (atIndex <= 11) {
    runScript(ctx, REVIEW_PREP_SCRIPT, [ctx.networkId], 'review-prep');
    advanceOrdinary(ctx.consumer.root, 'review-prep', 'network-rendered-review');
  }
  if (atIndex <= 12) {
    await runBatchPhase(
      ctx, 'update', paths, 'network-rendered-review',
      path.join(paths.artifactRoot, '08-review', 'handoffs'),
      paths.networkOut + '/' + REVIEW_MANIFEST,
      'network-review-verify',
    );
  }
  if (atIndex <= 13) {
    const reviewGate = runGatePhase(ctx.consumer, paths, {
      networkId: ctx.networkId,
      phaseName: 'network-review-verify',
      gateSkill: REVIEW_GATE_SKILL,
      gateScript: REVIEW_VERIFY_SCRIPT,
      gateId: 'network-review-verify-gate-update',
      scriptRepairsAbs: reviewEnvelopePath(paths.artifactRoot),
      canonicalEnvelope: true,
      scriptLogRel: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-update.log.json')),
      receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-update.json'),
      receiptLogRel: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-update.log.json')),
    }, []);
    if (reviewGate.repairUnitIds.length !== 0) {
      throw new Error('network-review-verify did not accept: ' + JSON.stringify(reviewGate.repairUnitIds));
    }
    ctx.gates.push({
      gate_handoff_id: reviewGate.id,
      repairs_path: reviewGate.repairsPath,
      repairs_sha256: sha256File(reviewGate.repairsPath),
      repair_unit_ids: reviewGate.repairUnitIds,
      accepted: true,
    });
    advanceChecked(ctx.consumer.root, 'network-review-verify', '--gate-handoff', reviewGate.handoffRel, LOCAL_BOUNDARY);
  }

  const atGate = readWorkspacePhase(paths);
  if (atGate.phase !== LOCAL_BOUNDARY) {
    throw new Error('expected pending ' + LOCAL_BOUNDARY + '; state says ' + atGate.phase);
  }

  // Update-plan evidence: ledger, sitemaps (appended pages), link plans and
  // the bound proposal the cycle consumed.
  const outDir = path.join(ctx.evidenceDir, 'update-plan');
  writeJson(path.join(outDir, 'ledger.after.json'), readLedger(paths));
  const consumedProposal = path.join(paths.controlRoot, 'drip-proposal.json');
  if (fs.existsSync(consumedProposal)) {
    fs.mkdirSync(outDir, { recursive: true });
    fs.copyFileSync(consumedProposal, path.join(outDir, 'drip-proposal.json'));
  }
  for (const siteId of affectedIds(paths)) {
    const siteRoot = path.join(paths.artifactRoot, siteId);
    for (const rel of ['03-ia/sitemap.json', '04-content/link-plan.json']) {
      const abs = path.join(siteRoot, rel);
      if (fs.existsSync(abs)) {
        fs.mkdirSync(path.join(outDir, siteId), { recursive: true });
        fs.copyFileSync(abs, path.join(outDir, siteId, path.basename(rel)));
      }
    }
  }
  const pools = path.join(paths.artifactRoot, '00-network', 'pool-observations.json');
  if (fs.existsSync(pools)) fs.copyFileSync(pools, path.join(outDir, 'pool-observations.json'));
  fs.copyFileSync(paths.wsStatePath, path.join(outDir, 'workspace-state.md'));
}

function engineInvocation(consumerRoot: string): string {
  const skill = path.join(consumerRoot, '.claude', 'skills', CADENCE_SKILL, 'SKILL.md');
  const text = fs.existsSync(skill) ? fs.readFileSync(skill, 'utf8') : '';
  const line = text.split('\n').find((entry) => entry.includes('run-drip-cadence'));
  return (line ?? '').replace(/^\s*\d+\.\s*/, '').trim() || 'run-drip-cadence line absent from ' + skill;
}

async function stageFinal(ctx: CaptureCtx, state: RunState): Promise<number> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId ?? 'unknown');
  const boundary = fs.existsSync(paths.wsStatePath) ? readWorkspacePhase(paths).phase : 'unavailable';
  // A clean final read proves the trap was armed; a recorded stage error owns
  // the report, so the armed refusal never masks it.
  const trapHits = state.stage_error === undefined
    ? await readTrapHitsArmed(ctx.consumer)
    : await readTrapHits(ctx.consumer);
  const captureDir = path.join(ctx.consumer.root, CAPTURE_DIR_REL);
  const captureSessions = fs.existsSync(captureDir)
    ? fs.readdirSync(captureDir).filter((file) => /^result-.*\.json$/.test(file)).length
    : 0;

  const outcomeFile = path.join(ctx.evidenceDir, 'cycle', 'cadence-outcome.json');
  const cadenceOutcome: OutcomeRecord = fs.existsSync(outcomeFile)
    ? (JSON.parse(fs.readFileSync(outcomeFile, 'utf8')) as { outcome: OutcomeRecord }).outcome
    : { kind: 'not_run', detail: 'cadence stage ' + (state.stages.cadence ?? 'not reached') + (state.stage_error === undefined ? '' : ': ' + state.stage_error) };
  if (state.stage_error === undefined) {
    if (boundary !== LOCAL_BOUNDARY) {
      state.stage_error = 'final: expected pending ' + LOCAL_BOUNDARY + '; state says ' + boundary;
    } else if (!fs.existsSync(path.join(ctx.evidenceDir, 'update-plan', 'ledger.after.json'))) {
      state.stage_error = 'final: missing update-plan/ledger.after.json';
    }
  }
  const updateOutcome: OutcomeRecord = state.stages['update-run'] === 'completed'
    ? boundary === LOCAL_BOUNDARY
      ? { kind: 'planned', detail: 'update run reached ' + boundary }
      : { kind: 'no_update_target', detail: 'foundation-init HALT: no open cycle and every site terminal (refused cadence leaves the network complete)' }
    : { kind: 'not_run', detail: 'update-run stage ' + (state.stages['update-run'] ?? 'not reached') };

  const sessionsByRole = Object.fromEntries(SESSION_ROLES.map((role) => [role, ctx.sessions.filter((s) => s.role === role).length])) as Record<SessionRole, number>;
  const syntheticFile = path.join(ctx.consumer.root, 'synthetic-inputs.json');
  const syntheticFiles = fs.existsSync(syntheticFile)
    ? (JSON.parse(fs.readFileSync(syntheticFile, 'utf8')) as { files: { path: string }[] }).files.map((entry) => entry.path)
    : [];

  const verdict = buildVerdict({
    revision: ctx.consumer.revision,
    command: 'bun ' + path.relative(ROOT, path.resolve(import.meta.dir, 'run-satellite-cadence-capture.ts')),
    engineInvocation: engineInvocation(ctx.consumer.root),
    cadenceOutcome,
    updateOutcome,
    boundary,
    sessionsByRole,
    syntheticFiles,
    trapHits: trapHits.length,
  });
  writeJson(path.join(ctx.evidenceDir, 'verdict.json'), verdict);
  fs.writeFileSync(path.join(ctx.evidenceDir, 'verdict.md'), [
    '# Cadence capture verdict',
    '',
    '- revision: ' + verdict.revision,
    '- date: ' + verdict.date,
    '- command: ' + verdict.command,
    '- engine: ' + verdict.engine_invocation,
    '- cadence: ' + verdict.cadence_outcome.kind + ' — ' + verdict.cadence_outcome.detail,
    '- update: ' + verdict.update_outcome.kind + ' — ' + verdict.update_outcome.detail,
    '- boundary: ' + verdict.boundary + ' pending (declared ' + LOCAL_BOUNDARY + '; observed phase ' + boundary + ')',
    '- trap hits: ' + verdict.trap_hits,
    '',
  ].join('\n'));

  writeJson(path.join(ctx.evidenceDir, 'run-receipt.json'), {
    label: 'cadence-capture',
    source_revision: ctx.consumer.revision,
    boundary_declared: LOCAL_BOUNDARY,
    boundary_observed: boundary,
    trap_hits: trapHits,
    capture_session_results: captureSessions,
    stages: state.stages,
    stage_error: state.stage_error ?? null,
    sessions: ctx.sessions.map((record) => ({ ...record })),
    gates: ctx.gates,
  });
  return state.stage_error === undefined ? 0 : 1;
}

// ---------------------------------------------------------------------------
// Driver
// ---------------------------------------------------------------------------

const USAGE = [
  'usage: run-satellite-cadence-capture.ts [--evidence-dir <dir>]',
  '       run-satellite-cadence-capture.ts --from-stage <name> [--evidence-dir <dir>]',
  '       run-satellite-cadence-capture.ts --plant canned|alias|pool [--evidence-dir <dir>]',
].join('\n');

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help')) {
    console.log(USAGE);
    return;
  }
  const value = (flag: string): string | null => {
    const index = args.indexOf(flag);
    return index === -1 ? null : (args[index + 1] ?? null);
  };
  const evidenceArg = value('--evidence-dir');
  const fromStage = value('--from-stage');
  const plantArg = value('--plant');
  if (plantArg !== null && plantArg !== 'canned' && plantArg !== 'alias' && plantArg !== 'pool') fail('--plant takes canned|alias|pool');
  if (fromStage !== null && !STAGES.some((stage) => stage.name === fromStage)) {
    fail('unknown --from-stage ' + JSON.stringify(fromStage) + '\n' + USAGE);
  }

  const defaultDir = path.join(ROOT, '.temp', 'satellite-cadence-capture', new Date().toISOString().replace(/[-:.]/g, '') + '-' + crypto.randomBytes(3).toString('hex'));
  const evidenceDir = path.resolve(evidenceArg ?? defaultDir);
  fs.mkdirSync(evidenceDir, { recursive: true });

  let state = readState(evidenceDir);
  let consumer: ReplayConsumer;
  if (state === null) {
    consumer = await createReplayConsumer(evidenceDir);
    state = { consumer, network_id: null, stages: {}, sessions: [] };
  } else {
    consumer = state.consumer;
    if (!fs.existsSync(consumer.root)) fail('persisted consumer root missing: ' + consumer.root);
  }
  state.attempt = (state.attempt ?? 0) + 1;
  writeState(evidenceDir, state);
  const ctx: CaptureCtx = { consumer, evidenceDir, networkId: state.network_id ?? '', sessions: state.sessions, gates: [], attempt: state.attempt };

  const stageIndex = (name: string): number => STAGES.findIndex((stage) => stage.name === name);
  const startAt = fromStage === null ? 0 : stageIndex(fromStage);
  if (fromStage !== null) {
    // A resume reruns from the named stage: clear the recorded failure and
    // every downstream status so the loop does not skip straight to final.
    delete state.stage_error;
    for (const stage of STAGES.slice(startAt)) delete state.stages[stage.name];
  }
  let exitCode = 0;

  for (const stage of STAGES) {
    const index = stageIndex(stage.name);
    if (index < startAt) {
      if (state.stages[stage.name] === undefined) state.stages[stage.name] = 'skipped';
      continue;
    }
    if (state.stage_error !== undefined && stage.name !== 'final') {
      state.stages[stage.name] = 'skipped';
      continue;
    }
    const captureFiles: boolean = ctx.networkId !== '' && stage.name !== 'materialize' && stage.name !== 'final';
    const filesDir: string = path.join(evidenceDir, 'files', 'attempt-' + ctx.attempt, stage.name);
    try {
      if (captureFiles) {
        captureNetworkFiles(consumerPaths(ctx.consumer.root, ctx.networkId), path.join(filesDir, 'before'));
      }
      if (stage.guard && ctx.networkId !== '') {
        assertNoReplaySeams(consumerPaths(ctx.consumer.root, ctx.networkId).controlRoot);
      }
      switch (stage.name) {
        case 'materialize':
          stageMaterialize(ctx, plantArg);
          state.network_id = ctx.networkId;
          break;
        case 'content-build':
          await stageContentBuild(ctx);
          break;
        case 'live-equivalent':
          await stageLiveEquivalent(ctx);
          break;
        case 'cadence':
          await stageCadence(ctx);
          break;
        case 'update-run':
          try {
            await stageUpdateRun(ctx);
          } catch (error) {
            if (!(error instanceof Error && error.message.includes('NO_UPDATE_TARGET'))) throw error;
            state.stages[stage.name] = 'completed';
            writeState(evidenceDir, state);
            continue;
          }
          break;
        case 'final':
          exitCode = await stageFinal(ctx, state);
          state.stages[stage.name] = exitCode === 0 ? 'completed' : 'failed';
          writeState(evidenceDir, state);
          process.exitCode = exitCode;
          return;
      }
      state.stages[stage.name] = 'completed';
      writeState(evidenceDir, state);
    } catch (error) {
      state.stages[stage.name] = 'failed';
      state.stage_error = stage.name + ': ' + (error instanceof Error ? error.message : String(error));
      writeState(evidenceDir, state);
      if (stage.name === 'final') throw error;
    } finally {
      if (captureFiles) {
        captureNetworkFiles(consumerPaths(ctx.consumer.root, ctx.networkId), path.join(filesDir, 'after'));
      }
    }
  }
}

if (import.meta.main) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
}
