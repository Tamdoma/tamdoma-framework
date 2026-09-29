#!/usr/bin/env bun
/**
 * RUN SATELLITE UPDATE REPLAY - drives the update loop end to end on the
 * disposable consumer from live-replay's shared module: consumer setup, one
 * offline Cloudflare seam, the fixture network seeded with every domain mode
 * 'existing', the satellite-network-v2 first build entry-to-live (human gate
 * via the real approve script, adoption via dev-cf-domain-purchase, snapshot
 * publish via dev-cf-pages-deploy, no cycle entry closed), one site marked
 * handed off, then the cadence/update-cycle stages added by later units.
 *
 * Usage:
 *   bun run-satellite-update-replay.ts [--evidence-dir <dir>]
 *   bun run-satellite-update-replay.ts --from-stage <name> [--evidence-dir <dir>]
 *   bun run-satellite-update-replay.ts [--hosting-config <path> --hosting-label <label> --hostname <zone>]   (stored for the live step; offline stages ignore them)
 *   bun run-satellite-update-replay.ts --help
 *
 * Default evidence dir: .temp/satellite-update-replay/<committed HEAD>.
 * --from-stage resumes a failed run from that stage against the persisted
 * run state; an unknown name exits non-zero naming AC10. Any failed check
 * exits non-zero naming its criterion (AC1..AC11); the receipt at
 * <evidence>/receipt.json carries gate_authorization plus one row per
 * checked criterion.
 *
 * Seam coverage: sessions cannot inherit BUN_OPTIONS (the claude CLI is a
 * bun-compiled binary and would preload the trap into itself), so in
 * addition to seam bin_dir first on PATH the setup stage writes a "bun"
 * shim into that same bin_dir. Every PATH-resolved bun spawn inside a
 * worker session then runs with the trap preload and the seam preload,
 * which is the only way session-spawned scripts reach the seam (the N1
 * escape route).
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  launchSkillSession,
  type GateRecord,
  type SessionRecord,
  type SkillLaunch,
} from './lib/session-trace';
import {
  createReplayConsumer,
  seedFixtureNetwork,
  readTrapHits,
  DirtyWorktreeError,
  type ReplayConsumer,
} from './lib/satellite-replay-consumer';
import {
  installOfflineCloudflare,
  readOfflineCalls,
  readOfflineWorkers,
  setOfflineControls,
  type OfflineCloudflare,
  type OfflineControls,
  type OfflineWorkerRead,
  type OfflineWorld,
} from '../../skills/dev-cf-pages-deploy/test/offline-cloudflare/index';
import { treeHash, listFiles } from '../../skills/_shared/libraries/tree-hash';
import { stableJsonForHash } from '../../hooks/infrastructure/hash-canonical';
import type { CycleSite, UpdateCycle } from '../../workspaces/seo/satellite-network/lib/update-cycle';
import type { NetworkLedger, SatelliteNetworkConfig, SiteLedger } from '../../workspaces/seo/satellite-network/scripts/satellite-ledger';
import { sampledPageFiles } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { distRoute } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';

// ---------------------------------------------------------------------------
// Binding shapes
// ---------------------------------------------------------------------------

export interface CriterionRow { criterion: string; evidence: string }

export interface ReplayReceipt {
  gate_authorization: { kind: 'operator_launched_test_run'; started_at: string; revision: string };
  criteria: CriterionRow[];
  status?: 'complete' | 'failed';
  failure?: { criterion: string; stage: string; detail: string };
  final?: FinalRow[];
}

// Design "Checkpoints": the JSON file's exact shape. tree_hash /
// ledger_entry_sha256 / cycle_entry are null when the site root or its
// ledger row does not exist yet (pre-first-build checkpoints).
export interface CheckpointSite {
  site_id: string;
  tree_hash: string | null;             // site root excluding 09-maintenance/
  maintenance: Record<string, string>;  // relpath -> sha256 under 09-maintenance/
  ledger_entry_sha256: string | null;
  cycle_entry: CycleSite | null;        // entry in the newest cycle containing the site
}

export interface Checkpoint {
  label: string;
  intended_sites: string[];   // cadence: processed sites; else affectedSites read before the operation
  sites: CheckpointSite[];
}

export interface SiteDetail {
  ledger_entry: SiteLedger | null;
  cycle_id: string | null;
}

// checkpoint() returns this richer record for comparison; only the
// checkpoint member is written to disk (the replay never writes producer
// artifacts; evidence-dir JSON is the replay's own output). cycle_sites maps
// cycle_id -> member site ids; the cadence compare derives membership from
// the newest appended cycle (B1: processed non-members exist).
export interface CheckpointRun {
  checkpoint: Checkpoint;
  detail: Map<string, SiteDetail>;
  cycle_ids: string[];
  cycle_sites: Record<string, string[]>;
}

export type CompareKind = 'operation' | 'cadence';

interface RunState {
  consumer: ReplayConsumer;
  network_id: string | null;
  config_path: string | null;
  seam_root: string;
  hosting: { config: string | null; label: string | null; hostname: string | null };
}

export interface ReplayCtx {
  consumer: ReplayConsumer;
  seam: OfflineCloudflare;
  evidenceDir: string;
  receipt: ReplayReceipt;
  networkId: string;
  configPath: string;
  hosting: { config: string | null; label: string | null; hostname: string | null };
  sessions: SessionRecord[];
  gates: GateRecord[];
  scriptEnv: 'offline' | 'live';
}

interface Stage { name: string; run(ctx: ReplayCtx): Promise<void> }

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROOT = path.resolve(__dirname, '..', '..', '..');
const BLUEPRINT = 'satellite-network-v2';
const WORKSPACE = 'seo';
const MAINTENANCE_DIR = '09-maintenance';
const ADVANCE_PHASE = '.claude/workflow/scripts/advance-phase.ts';
const ENTER_BLUEPRINT = '.claude/workflow/scripts/enter-blueprint.ts';
const INIT_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/init.ts';
const PLAN_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts';
const PREP_SKILL = 'write-satellite-content';
const BANNED_TOKEN_REL = '.claude/skills/arch-differentiate-satellite-anatomy/data/llm-tic-bans.json';
const UNIVERSAL_BANS_REL = '.claude/skills/arch-define-entity/data/voice-pools/universal-bans.json';
const FINALIZE_SCRIPT = '.claude/skills/write-satellite-content/scripts/finalize-network.ts';
const PHOTO_GATE_SCRIPT = '.claude/skills/dev-render-satellite/scripts/photo-gate.ts';
const VERIFY_SCRIPT = '.claude/skills/write-satellite-content/scripts/verify-network.ts';
const BUILD_SCRIPT = '.claude/skills/dev-render-satellite/scripts/run-sites.ts';
const REVIEW_PREP_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts';
const REVIEW_VERIFY_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts';
const APPROVE_GATE = '.claude/skills/admin-satellite-approve/scripts/resolve-gate.ts';
const RELEASE_LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const SLOT_POOL_PATH = '.claude/skills/_shared/constants/batch-slot-pool.json';
const HOOK_STATE_MODULE = '.claude/hooks/infrastructure/hook-state.ts';
const RESEARCH_SKILL = 'arch-discover-providers';
const CONTENT_GATE_SKILL = 'write-satellite-content';
const REVIEW_GATE_SKILL = 'test-audit-satellite-network';
const PURCHASE_SKILL = 'dev-cf-domain-purchase';
const DEPLOY_SKILL = 'dev-cf-pages-deploy';
const HANDOFF_SKILL = 'admin-satellite-mark-handoff';
const CONTENT_MANIFEST = '_content-manifest.yaml';
const REVIEW_MANIFEST = '08-review/review-manifest.yaml';
const CAPTURE_DIR_REL = path.join('.temp', 'hook-capture');
const BATCH_LAUNCH_CONCURRENCY = 4;
const DISPATCH_WATCH_TIMEOUT_MS = 120_000;
const FIXTURE_CONFIG_REL = '.claude/workspaces/seo/satellite-network/test/fixture-network/control/satellite-network-config.json';
const OFFLINE_ACCOUNT_ID = 'cf-replay-offline-account';
const OFFLINE_ACCOUNT_ENV = 'SATELLITE_REPLAY_OFFLINE_ACCOUNT_ID';
const OFFLINE_TOKEN_ENV = 'SATELLITE_REPLAY_OFFLINE_API_TOKEN';
const OFFLINE_ZONE_NS = ['a.ns.cloudflare.com', 'b.ns.cloudflare.com'];
const AUDIT_LIGHTHOUSE_VERSION = '12.4.0';
const AUDIT_EXIFTOOL_VERSION = '13.10';
// Cadence-only write allowlist (brief criterion 3): the two ledger fields
// plus the two 09-maintenance/ files a processed site's cadence may touch;
// exactly one appended update_cycles entry is checked separately.
const CADENCE_LEDGER_FIELDS = ['drip_state', 'drip_last_run_ts'];
const CADENCE_MAINTENANCE_FILES = ['drip-suggestions.json', 'drip-history.json'];

const USAGE = [
  'usage: run-satellite-update-replay.ts [--evidence-dir <dir>]',
  '       run-satellite-update-replay.ts --from-stage <name> [--evidence-dir <dir>]',
  '       run-satellite-update-replay.ts [--hosting-config <path> --hosting-label <label> --hostname <zone>]',
  '       run-satellite-update-replay.ts --help',
  '',
  'Runs the satellite update-loop replay inside a disposable consumer built',
  'from committed HEAD: consumer + offline seam setup, fixture seed (all',
  'domain modes existing), first build entry-to-live, one handed-off site,',
  'then the cycle/reject/reconcile/live stages. --from-stage resumes from',
  'the named stage using the persisted run state (AC10).',
].join('\n');

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

function argValue(args: string[], flag: string): string | null {
  const index = args.indexOf(flag);
  return index === -1 ? null : (args[index + 1] ?? null);
}

function writeJson(absPath: string, value: unknown): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, JSON.stringify(value, null, 2) + '\n');
}

function writeText(absPath: string, content: string): void {
  fs.mkdirSync(path.dirname(absPath), { recursive: true });
  fs.writeFileSync(absPath, content);
}

function sha256File(absPath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(absPath)).digest('hex');
}

function sha256Text(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function nowIso(): string {
  return new Date().toISOString();
}

function today(): string {
  return nowIso().slice(0, 10);
}

function runGit(args: string[], cwd: string): string {
  return execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
}

function repoRel(consumerRoot: string, absPath: string): string {
  return '/' + path.relative(consumerRoot, absPath).split(path.sep).join('/');
}

// A check failure names its criterion, lands on the receipt via main's
// catch, and exits non-zero.
export class ReplayFailure extends Error {
  criterion: string;
  stage: string;
  constructor(criterion: string, stage: string, detail: string) {
    super('[' + criterion + '] ' + stage + ': ' + detail);
    this.name = 'replay-failure';
    this.criterion = criterion;
    this.stage = stage;
  }
}

let activeStage = 'cli';
function fail(criterion: string, detail: string): never {
  throw new ReplayFailure(criterion, activeStage, detail);
}

// Receipt rows append once per (criterion, evidence) pair; a resumed run
// re-appends nothing it already recorded.
function addCriterion(receipt: ReplayReceipt, criterion: string, evidence: string): void {
  if (receipt.criteria.some((row) => row.criterion === criterion && row.evidence === evidence)) return;
  receipt.criteria.push({ criterion, evidence });
}

// ---------------------------------------------------------------------------
// Process plumbing: consumer env, the BUN_OPTIONS trap+seam runner, sessions
// ---------------------------------------------------------------------------

interface SpawnResult { code: number; stdout: string; stderr: string }

// BUN_OPTIONS trap+seam env for driver-spawned bun script subprocesses;
// never applied to session spawns (the claude CLI is bun-compiled and would
// preload the trap into itself). The process env is post-applyConsumerEnv,
// so the offline account/token names ride along.
export function scriptSpawnEnv(consumer: ReplayConsumer, seam: OfflineCloudflare): Record<string, string> {
  const env: Record<string, string> = { ...process.env } as Record<string, string>;
  env.PATH = seam.bin_dir + path.delimiter + (process.env.PATH ?? '');
  env.BUN_OPTIONS = consumer.trap_preload_flag + ' --preload=' + seam.preload_path;
  return env;
}

function spawnBun(ctx: ReplayCtx, argv: string[]): SpawnResult {
  const result = Bun.spawnSync([process.execPath, ...argv], {
    cwd: ctx.consumer.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: ctx.scriptEnv === 'live' ? liveSpawnEnv(process.env, ctx.consumer, ctx.seam) : scriptSpawnEnv(ctx.consumer, ctx.seam),
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

function runBun(ctx: ReplayCtx, argv: string[], label: string): SpawnResult {
  const result = spawnBun(ctx, argv);
  if (result.code !== 0) {
    throw new Error(label + ' failed (exit ' + result.code + '): ' + result.stderr.slice(0, 2000));
  }
  return result;
}

// Repo-relative bun script entry (gate CLIs, ledger CLIs, phase scripts).
function runScript(ctx: ReplayCtx, relativeBunPath: string, args: string[], label?: string): SpawnResult {
  return runBun(ctx, [relativeBunPath, ...args], label ?? relativeBunPath);
}

function runNpm(ctx: ReplayCtx, argv: string[], extraEnv: Record<string, string>): SpawnResult {
  const result = Bun.spawnSync(['npm', ...argv], {
    cwd: ctx.consumer.root,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, ...extraEnv },
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

// The consumer env replaces process.env before any launchSkillSession call:
// stripped names are deleted outright, BUN_OPTIONS deleted defensively, the
// trap flag stays on consumer.trap_preload_flag for script spawns only.
// The seam bin_dir goes first on PATH so the wrangler and bun shims resolve
// inside sessions too.
function applyConsumerEnv(ctx: ReplayCtx): void {
  for (const key of ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS']) {
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(ctx.consumer.env)) {
    process.env[key] = value;
  }
  delete process.env.BUN_OPTIONS;
  process.env.PATH = ctx.seam.bin_dir + path.delimiter + (process.env.PATH ?? '');
  if (process.env.ANTHROPIC_API_KEY !== undefined) fail('AC2', 'ANTHROPIC_API_KEY present in session env');
}

// The session lease admits one orchestrating session per checkout: release
// after each dispatch binds (exit 0 whether held or not).
function releaseLease(ctx: ReplayCtx): void {
  const result = spawnBun(ctx, [RELEASE_LEASE_SCRIPT]);
  if (result.code !== 0) {
    throw new Error('release-session-lease failed (exit ' + result.code + '): ' + result.stderr.slice(0, 1000));
  }
}

function readPinnedTier(consumerRoot: string, skill: string): { model: string; effort: string } {
  const file = path.join(consumerRoot, '.claude', 'skills', skill, 'SKILL.md');
  if (!fs.existsSync(file)) throw new Error('missing SKILL.md for pin read: ' + file);
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  const end = lines.findIndex((line, i) => i > 0 && line === '---');
  const head = lines[0] === '---' && end > 0 ? lines.slice(1, end) : [];
  const valueOf = (key: string): string => {
    const line = head.find((l) => l.startsWith(key + ':'));
    const value = line?.slice(key.length + 1).trim();
    if (!value) throw new Error('skill ' + skill + ' frontmatter missing ' + key + ': ' + file);
    return value;
  };
  return { model: valueOf('model'), effort: valueOf('effort') };
}

export function slotPoolSize(consumerRoot: string): number {
  const file = path.join(consumerRoot, SLOT_POOL_PATH);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as {
    groups?: { name?: unknown; model?: unknown; effort?: unknown; members?: unknown }[];
  };
  const pin = readPinnedTier(consumerRoot, 'meta-batch-slot-1');
  const group = (parsed.groups ?? []).find((g) => g.model === pin.model && g.effort === pin.effort);
  const members = group !== undefined && Array.isArray(group.members) ? group.members : [];
  if (members.length < 1) throw new Error('batch slot pool has no group for ' + pin.model + '/' + pin.effort + ': ' + file);
  return members.length;
}

// Skill-dispatch args carry repo-relative handoff paths WITHOUT a leading
// slash (the one form both resolvers accept).
function skillPrompt(skill: string, args: string): string {
  return 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
}

const BLOCKED_DISPATCH_HINT = ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript under ~/.claude/projects/)';

async function launchChecked(launch: SkillLaunch): Promise<SessionRecord> {
  try {
    return await launchSkillSession(launch);
  } catch (error) {
    throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
  }
}

function launchCheckedAsync(launch: SkillLaunch): Promise<SessionRecord> {
  return launchSkillSession(launch).catch((error: unknown) => {
    throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
  });
}

// One session pinned to the skill's SKILL.md model/effort.
async function launchSkill(ctx: ReplayCtx, skill: string, args: string): Promise<SessionRecord> {
  const pin = readPinnedTier(ctx.consumer.root, skill);
  const record = await launchChecked({
    consumer: ctx.consumer.root,
    prompt: skillPrompt(skill, args),
    model: pin.model,
    effort: pin.effort,
  });
  ctx.sessions.push(record);
  return record;
}

// ---------------------------------------------------------------------------
// Consumer runtime paths and phase machinery (same drive as live-replay)
// ---------------------------------------------------------------------------

interface ConsumerPaths {
  specRoot: string;
  wsSpec: string;
  wsOrchestrator: string;
  handoffDir: string;
  hookStateFile: string;
  wsStatePath: string;
  controlRoot: string;
  artifactRoot: string;
  configPath: string;
  ledgerPath: string;
  networkOut: string;
}

function consumerPaths(consumerRoot: string, networkId: string): ConsumerPaths {
  const specRoot = path.join(consumerRoot, '.spec');
  const wsSpec = path.join(specRoot, 'workspaces', WORKSPACE);
  const wsOrchestrator = path.join(wsSpec, 'orchestrator');
  return {
    specRoot,
    wsSpec,
    wsOrchestrator,
    handoffDir: path.join(wsOrchestrator, 'handoffs'),
    hookStateFile: path.join(wsOrchestrator, '.hook-state.json'),
    wsStatePath: path.join(wsOrchestrator, 'state.md'),
    controlRoot: path.join(wsSpec, 'satellite-network', networkId),
    artifactRoot: path.join(consumerRoot, 'seo', 'satellite-network', networkId),
    configPath: path.join(wsSpec, 'satellite-network', networkId, 'satellite-network-config.json'),
    ledgerPath: path.join(wsSpec, 'satellite-network', networkId, 'ledger.json'),
    networkOut: '/seo/satellite-network/' + networkId,
  };
}

// Orchestrator state bootstrap: root state selects the seo workspace,
// workspace state plus handoffs dir exist for enter-blueprint, and git
// automation is disabled so no phase-advance commit fires in the consumer.
function bootstrapWorkspaceState(paths: ConsumerPaths): void {
  const now = nowIso();
  writeText(path.join(paths.specRoot, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "satellite-update-replay"',
    'last_updated: "' + now + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Update-replay consumer for the satellite-network-v2 route.',
    '',
  ].join('\n'));
  writeText(path.join(paths.specRoot, 'orchestrator', 'state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "satellite-update-replay"',
    'last_updated: "' + now + '"',
    'workspace: ' + WORKSPACE,
    '---',
    '',
    '# Orchestrator State',
    '',
  ].join('\n'));
  writeText(path.join(paths.specRoot, 'orchestrator', 'git-config.yaml'), 'git_automation:\n  enabled: false\n');
  fs.mkdirSync(paths.wsOrchestrator, { recursive: true });
  fs.mkdirSync(paths.handoffDir, { recursive: true });
}

function readWorkspacePhase(paths: ConsumerPaths): { phase: string; enteredAt: number } {
  const content = fs.readFileSync(paths.wsStatePath, 'utf8');
  const phase = /^phase:\s*(\S+)\s*$/m.exec(content)?.[1];
  const enteredAt = /^phase_entered_at:\s*(\d+)\s*$/m.exec(content)?.[1];
  if (phase === undefined || enteredAt === undefined) {
    throw new Error('workspace state missing phase or phase_entered_at: ' + paths.wsStatePath);
  }
  return { phase, enteredAt: Number(enteredAt) };
}

function mergeHookState(hookStateFile: string, merge: (state: Record<string, unknown>) => void): void {
  const state = fs.existsSync(hookStateFile)
    ? (JSON.parse(fs.readFileSync(hookStateFile, 'utf8')) as Record<string, unknown>)
    : {};
  merge(state);
  fs.mkdirSync(path.dirname(hookStateFile), { recursive: true });
  fs.writeFileSync(hookStateFile, JSON.stringify(state, null, 2), 'utf8');
}

function clearPendingLogReads(hookStateFile: string): void {
  if (!fs.existsSync(hookStateFile)) return;
  mergeHookState(hookStateFile, (state) => {
    delete state.pending_log_reads;
  });
}

function seedGateDispatchRecord(paths: ConsumerPaths, consumerRoot: string, seed: {
  id: string;
  skill: string;
  handoffAbs: string;
  logPathRel: string;
  openedAt: number;
  completedAt: number;
}): void {
  const key = repoRel(consumerRoot, seed.handoffAbs).slice(1);
  mergeHookState(paths.hookStateFile, (state) => {
    const records = (state.skill_dispatches ?? {}) as Record<string, unknown>;
    records[key] = {
      session_id: 'update-replay-driver',
      tool_use_id: 'tu-' + seed.id,
      skill: seed.skill,
      handoff_path: repoRel(consumerRoot, seed.handoffAbs),
      log_path: seed.logPathRel,
      window_key: key,
      opened_at: seed.openedAt,
      completed_at: seed.completedAt,
    };
    state.skill_dispatches = records;
  });
}

// The receipt's parent-entry command verbatim: bind network_id=<id>,
// plus --at only when a reject receipt names an entry phase (reenter).
function enterBlueprint(ctx: ReplayCtx, atPhase?: string): void {
  const args = [BLUEPRINT, '--bind', 'network_id=' + ctx.networkId];
  if (atPhase !== undefined) args.push('--at', atPhase);
  runScript(ctx, ENTER_BLUEPRINT, args, 'enter-blueprint' + (atPhase === undefined ? '' : ' --at ' + atPhase));
}

// Ordinary phases close on their completion via the same advancePhase() the
// posttool hook calls, run in a consumer-cwd subprocess so the consumer's
// own hook modules resolve its .spec state.
function advanceOrdinary(ctx: ReplayCtx, from: string, to: string): void {
  const code =
    'const m=await import(' + JSON.stringify('file://' + path.join(ctx.consumer.root, HOOK_STATE_MODULE)) + ');' +
    'const r=m.advancePhase();process.stdout.write(JSON.stringify(r));' +
    "if(r.status!=='advanced')process.exit(1);";
  const result = runBun(ctx, ['-e', code], 'advancePhase ' + from);
  const lastLine = result.stdout.trim().split('\n').pop() ?? '';
  const parsed = JSON.parse(lastLine) as { status: string; to?: string };
  if (parsed.to !== to) {
    throw new Error('advancePhase ' + from + ' advanced to ' + String(parsed.to) + ', expected ' + to);
  }
}

function advanceChecked(ctx: ReplayCtx, from: string, flag: '--manifest' | '--gate-handoff', arg: string, to: string): void {
  const result = runScript(ctx, ADVANCE_PHASE, ['--from', from, flag, arg], 'advance-phase ' + from);
  const line = result.stdout.trim().split('\n').pop() ?? '';
  if (!line.includes(from + ' -> ' + to)) {
    throw new Error('advance-phase ' + from + ' reported ' + JSON.stringify(line) + ', expected -> ' + to);
  }
}

// ---------------------------------------------------------------------------
// Batch dispatch: same chunked-lane drive as live-replay (in-order records,
// lease released after each dispatch binds).
// ---------------------------------------------------------------------------

export interface BatchDispatchWatch {
  slot: string;
  handoff_rel: string;
  captureDir: string;
  knownPretools: ReadonlySet<string>;
  hookStateFile: string;
  phaseName?: string;
  timeoutMs?: number;
  pollMs?: number;
}

function pretoolSnapshot(captureDir: string): Set<string> {
  return fs.existsSync(captureDir)
    ? new Set(fs.readdirSync(captureDir).filter((f) => f.startsWith('pretool-')))
    : new Set();
}

export async function watchDispatchCapture(watch: BatchDispatchWatch): Promise<null> {
  const deadline = Date.now() + (watch.timeoutMs ?? DISPATCH_WATCH_TIMEOUT_MS);
  const poll = watch.pollMs ?? 250;
  const label = (watch.phaseName ?? 'batch') + ' slot ' + watch.slot;
  let toolUseId: string | null = null;
  for (;;) {
    if (toolUseId === null && fs.existsSync(watch.captureDir)) {
      for (const file of fs.readdirSync(watch.captureDir).sort()) {
        if (!file.startsWith('pretool-') || watch.knownPretools.has(file)) continue;
        let input: unknown;
        try {
          input = (JSON.parse(fs.readFileSync(path.join(watch.captureDir, file), 'utf8')) as { tool_input?: unknown }).tool_input;
        } catch {
          continue;
        }
        if ((input as { skill?: unknown } | undefined)?.skill === watch.slot) {
          toolUseId = file.slice('pretool-'.length, -'.json'.length);
          break;
        }
      }
    } else if (fs.existsSync(watch.hookStateFile)) {
      const state = JSON.parse(fs.readFileSync(watch.hookStateFile, 'utf8')) as {
        skill_dispatches?: Record<string, { tool_use_id?: unknown; agent_id?: unknown }>;
      };
      const record = state.skill_dispatches?.[watch.handoff_rel];
      if (
        typeof record?.agent_id === 'string'
        && record.agent_id !== ''
        && (record.tool_use_id === undefined || record.tool_use_id === toolUseId)
      ) {
        return null;
      }
    }
    if (Date.now() > deadline) {
      throw new Error(label + (toolUseId === null
        ? ': no Skill dispatch capture within ' + (watch.timeoutMs ?? DISPATCH_WATCH_TIMEOUT_MS) + 'ms'
        : ': dispatch record never bound for tool_use_id ' + toolUseId));
    }
    await Bun.sleep(poll);
  }
}

export interface BatchChunkJob {
  slot: string;
  handoff_rel: string;
  launch: SkillLaunch;
}

async function runBatchPhase(
  ctx: ReplayCtx,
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
  const poolSize = slotPoolSize(ctx.consumer.root);
  const jobs: BatchChunkJob[] = handoffFiles.map((file, i) => {
    const slot = 'meta-batch-slot-' + ((i % poolSize) + 1);
    const pin = readPinnedTier(ctx.consumer.root, slot);
    const handoffRel = path.relative(ctx.consumer.root, path.join(handoffDirAbs, file));
    return {
      slot,
      handoff_rel: handoffRel,
      launch: { consumer: ctx.consumer.root, prompt: skillPrompt(slot, handoffRel), model: pin.model, effort: pin.effort },
    };
  });
  const captureDir = path.join(ctx.consumer.root, CAPTURE_DIR_REL);
  const records: SessionRecord[] = [];
  for (let start = 0; start < jobs.length; start += BATCH_LAUNCH_CONCURRENCY) {
    const chunk = jobs.slice(start, start + BATCH_LAUNCH_CONCURRENCY);
    const pending: Promise<SessionRecord>[] = [];
    let chunkError: unknown = null;
    for (const job of chunk) {
      const watch: BatchDispatchWatch = {
        slot: job.slot,
        handoff_rel: job.handoff_rel,
        captureDir,
        knownPretools: pretoolSnapshot(captureDir),
        hookStateFile: paths.hookStateFile,
        phaseName,
      };
      try {
        const done = launchCheckedAsync(job.launch);
        pending.push(done);
        const outcome: unknown = await Promise.race([
          watchDispatchCapture(watch),
          done.then((): string => 'ended', (error: unknown) => error),
        ]);
        if (outcome !== null) {
          throw outcome instanceof Error
            ? outcome
            : new Error(phaseName + ' slot ' + job.slot + ': session ended before its Skill dispatch was captured');
        }
      } catch (error) {
        chunkError = error;
      } finally {
        releaseLease(ctx);
      }
      if (chunkError !== null) break;
    }
    const settled = await Promise.allSettled(pending);
    if (chunkError !== null) throw chunkError;
    for (const result of settled) {
      if (result.status === 'rejected') throw result.reason;
      records.push(result.value);
    }
  }
  ctx.sessions.push(...records);
  records.forEach((record, i) => {
    const slot = 'meta-batch-slot-' + ((i % poolSize) + 1);
    const dispatch = record.dispatches.find((d) => d.skill === slot);
    if (!dispatch) {
      throw new Error(phaseName + ': session ' + record.session_id + ' captured no ' + slot + ' dispatch');
    }
  });
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, phaseName, '--manifest', manifestRel, closeTo);
}

// ---------------------------------------------------------------------------
// Gate runs: in-process gate script + seeded completion record for
// advance-phase --gate-handoff. A gate returning repairs fails the build:
// the update replay plants no fault (that is live-replay's brief).
// ---------------------------------------------------------------------------

interface GateRun {
  id: string;
  handoffRel: string;
  repairsPath: string;
  toolUseId: string;
  repairUnitIds: string[];
}

function readRepairs(repairsPath: string): { repairs?: { unit_id?: unknown }[] } {
  return JSON.parse(fs.readFileSync(repairsPath, 'utf8')) as { repairs?: { unit_id?: unknown }[] };
}

function runGatePhase(
  ctx: ReplayCtx,
  paths: ConsumerPaths,
  input: {
    networkId: string;
    phaseName: string;
    gateSkill: string;
    gateScript: string;
    gateId: string;
    scriptRepairsAbs: string;
    scriptLogRel: string | null;
    receiptRepairsAbs: string;
    receiptLogRel: string;
  },
): GateRun {
  const { enteredAt } = readWorkspacePhase(paths);
  const toolUseId = 'tu-' + input.gateId;
  const handoffAbs = path.join(paths.handoffDir, input.gateId + '.json');
  const handoffRel = repoRel(ctx.consumer.root, handoffAbs);
  writeJson(handoffAbs, {
    $schema: 'handoff-v1',
    id: input.gateId,
    skill: input.gateSkill,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: input.phaseName,
    inputs: {
      mode: 'verify',
      network_id: input.networkId,
      network_root: paths.networkOut,
    },
    verified_inputs: ['network_root'],
    outputs: {
      report_dir: path.dirname(input.scriptRepairsAbs),
      log_path: input.receiptLogRel,
    },
    user_confirmation: { proceed: true },
  });
  const openedAt = Math.max(Date.now(), enteredAt + 1);
  const run = spawnBun(ctx, [input.gateScript, input.networkId, handoffAbs]);
  const completedAt = Date.now();
  if (run.code !== 0) {
    writeJson(path.join(ctx.consumer.root, input.receiptLogRel.slice(1)), {
      status: 'failed', gate: input.phaseName, gate_handoff_id: input.gateId, error: run.stderr.slice(0, 500),
    });
    throw new Error(input.phaseName + ' gate ' + input.gateId + ' exited ' + run.code + ': ' + run.stderr.slice(0, 1500));
  }
  if (!fs.existsSync(input.scriptRepairsAbs)) {
    throw new Error(input.phaseName + ' gate ' + input.gateId + ' wrote no repairs.json at ' + input.scriptRepairsAbs);
  }
  fs.mkdirSync(path.dirname(input.receiptRepairsAbs), { recursive: true });
  fs.copyFileSync(input.scriptRepairsAbs, input.receiptRepairsAbs);
  const scriptLogAbs = input.scriptLogRel === null ? null : path.join(ctx.consumer.root, input.scriptLogRel.slice(1));
  const receiptLogAbs = path.join(ctx.consumer.root, input.receiptLogRel.slice(1));
  if (scriptLogAbs !== null && fs.existsSync(scriptLogAbs)) {
    if (scriptLogAbs !== receiptLogAbs) {
      fs.mkdirSync(path.dirname(receiptLogAbs), { recursive: true });
      fs.copyFileSync(scriptLogAbs, receiptLogAbs);
    }
  } else {
    writeJson(receiptLogAbs, {
      status: 'completed',
      gate: input.phaseName,
      gate_handoff_id: input.gateId,
      repairs: (readRepairs(input.scriptRepairsAbs).repairs ?? []).length,
    });
  }
  seedGateDispatchRecord(paths, ctx.consumer.root, {
    id: input.gateId, skill: input.gateSkill, handoffAbs,
    logPathRel: input.receiptLogRel, openedAt, completedAt,
  });
  const repairUnitIds = (readRepairs(input.scriptRepairsAbs).repairs ?? []).map((r) => String(r.unit_id));
  return {
    id: input.gateId,
    handoffRel,
    repairsPath: input.receiptRepairsAbs,
    toolUseId,
    repairUnitIds,
  };
}

function gateReceipt(run: GateRun, accepted: boolean): GateRecord {
  return {
    gate_handoff_id: run.id,
    repairs_path: run.repairsPath,
    repairs_sha256: sha256File(run.repairsPath),
    repair_unit_ids: run.repairUnitIds,
    accepted,
  };
}

// ---------------------------------------------------------------------------
// Audit evidence for network-build (live-replay's pass verbatim: recorded
// lighthouse/exiftool shapes, real contrast measurement on served dists)
// ---------------------------------------------------------------------------

interface ContrastPageEvidence { path: string; scheme: string; records: unknown[] }

async function measureContrastPages(consumerRoot: string, dist: string, sampled: string[], schemes: string[]): Promise<ContrastPageEvidence[]> {
  const server = await serveStatic(dist, null);
  try {
    const pages: ContrastPageEvidence[] = [];
    for (const file of sampled) {
      const route = distRoute(dist, file);
      const pagePath = slugForDistFile(dist, file);
      for (const scheme of schemes) {
        const proc = Bun.spawn(['node', path.join(consumerRoot, '.claude', 'browser-core', 'scripts', 'browser-core.mjs'),
          'extract_text_style_evidence', server.origin + route, '--color-scheme', scheme],
          { stdout: 'pipe', stderr: 'pipe' });
        const [stdout, stderr, code] = await Promise.all([
          new Response(proc.stdout).text(),
          new Response(proc.stderr).text(),
          proc.exited,
        ]);
        if (code !== 0) {
          throw new Error('contrast measurement failed for ' + route + ' [' + scheme + '] (exit ' + code + '): ' + stderr.slice(-800));
        }
        const payload = JSON.parse(stdout) as { records?: unknown };
        if (!Array.isArray(payload.records)) {
          throw new Error('contrast measurement returned no records array for ' + route + ' [' + scheme + ']');
        }
        pages.push({ path: pagePath, scheme, records: payload.records });
      }
    }
    return pages;
  } finally {
    await server.close();
  }
}

function slugForDistFile(dist: string, filePath: string): string {
  const rel = filePath.slice(dist.length + 1).replace(/\\/g, '/').replace(/\/index\.html$/, '').replace(/\.html$/, '');
  return rel === 'index' || rel.length === 0 ? 'index' : rel;
}

async function writeAuditEvidence(ctx: ReplayCtx, paths: ConsumerPaths): Promise<string> {
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  const outRoot = path.join(ctx.evidenceDir, 'audit-evidence');
  for (const site of config.sites) {
    const siteRoot = path.join(paths.artifactRoot, site.site_id);
    const dist = path.join(siteRoot, '07-build', 'dist');
    const sampled = sampledPageFiles(siteRoot, config as never);
    const tokens = fs.readFileSync(path.join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8');
    const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? 'light';
    const schemes = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
    const dir = path.join(outRoot, site.site_id);
    fs.mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, 'lighthouse.json'), {
      pages: sampled.map((file: string) => ({
        path: slugForDistFile(dist, file),
        scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 },
      })),
    });
    writeJson(path.join(dir, 'contrast.json'), {
      pages: await measureContrastPages(ctx.consumer.root, dist, sampled, schemes),
    });
    writeJson(path.join(dir, 'exiftool.json'), []);
  }
  return outRoot;
}

// ---------------------------------------------------------------------------
// Checkpoints (design "Checkpoints"; AC3 peer preservation)
// ---------------------------------------------------------------------------

function readLedger(paths: ConsumerPaths): NetworkLedger | null {
  if (!fs.existsSync(paths.ledgerPath)) return null;
  return JSON.parse(fs.readFileSync(paths.ledgerPath, 'utf8')) as NetworkLedger;
}

function ledgerSiteEntry(ledger: NetworkLedger | null, siteId: string): SiteLedger | null {
  return ledger?.sites.find((site) => site.site_id === siteId) ?? null;
}

// The site's entry in the newest cycle that contains it: a new cycle does
// not erase an untouched peer's record, so comparison needs the newest
// containing cycle, never just the last.
function cycleEntryFor(ledger: NetworkLedger | null, siteId: string): { cycle_id: string; entry: CycleSite } | null {
  const cycles = (ledger?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  for (let i = cycles.length - 1; i >= 0; i -= 1) {
    const entry = cycles[i].sites.find((site) => site.site_id === siteId);
    if (entry !== undefined) return { cycle_id: cycles[i].cycle_id, entry };
  }
  return null;
}

async function snapshotSite(paths: ConsumerPaths, siteId: string): Promise<{ site: CheckpointSite; detail: SiteDetail }> {
  const siteRoot = path.join(paths.artifactRoot, siteId);
  const maintenanceDir = path.join(siteRoot, MAINTENANCE_DIR);
  const ledger = readLedger(paths);
  const entry = ledgerSiteEntry(ledger, siteId);
  const cycle = cycleEntryFor(ledger, siteId);
  const tree_hash = fs.existsSync(siteRoot) ? await treeHash(siteRoot, [MAINTENANCE_DIR + '*']) : null;
  const maintenance: Record<string, string> = {};
  if (fs.existsSync(maintenanceDir)) {
    for (const file of await listFiles(maintenanceDir, [])) {
      const rel = path.relative(maintenanceDir, file).split(path.sep).join('/');
      maintenance[rel] = sha256File(file);
    }
  }
  return {
    site: {
      site_id: siteId,
      tree_hash,
      maintenance,
      ledger_entry_sha256: entry === null ? null : sha256Text(stableJsonForHash(entry as never)),
      cycle_entry: cycle === null ? null : cycle.entry,
    },
    detail: { ledger_entry: entry, cycle_id: cycle === null ? null : cycle.cycle_id },
  };
}

// checkpoint(): intended_sites must be read by the caller BEFORE the
// operation starts (cadence: processed sites; else affectedSites).
export async function checkpoint(ctx: ReplayCtx, label: string, intendedSites: string[]): Promise<CheckpointRun> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  const sites: CheckpointSite[] = [];
  const detail = new Map<string, SiteDetail>();
  for (const site of config.sites) {
    const snap = await snapshotSite(paths, site.site_id);
    sites.push(snap.site);
    detail.set(site.site_id, snap.detail);
  }
  const ledger = readLedger(paths);
  const ledgerCycles = (ledger?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const cycleIds = ledgerCycles.map((c) => c.cycle_id);
  const run: CheckpointRun = {
    checkpoint: { label, intended_sites: [...intendedSites], sites },
    detail,
    cycle_ids: cycleIds,
    cycle_sites: Object.fromEntries(ledgerCycles.map((c) => [c.cycle_id, c.sites.map((s) => s.site_id)])),
  };
  const checkpointDir = path.join(ctx.evidenceDir, 'checkpoints');
  writeJson(path.join(checkpointDir, label + '.json'), run.checkpoint);
  // Sidecar keeps the comparison inputs (raw ledger entries, containing
  // cycle id, cycle list) the serialized Checkpoint deliberately omits, so
  // a compare still works after a --from-stage resume in a new process.
  writeJson(path.join(checkpointDir, label + '.detail.json'), {
    cycle_ids: run.cycle_ids,
    cycle_sites: run.cycle_sites,
    sites: Object.fromEntries([...run.detail.entries()].map(([id, d]) => [id, d])),
  });
  return run;
}

// Reload a checkpoint written earlier (possibly in a prior process) for
// --from-stage resume compares.
export function loadCheckpointRun(evidenceDir: string, label: string): CheckpointRun {
  const dir = path.join(evidenceDir, 'checkpoints');
  const checkpoint = JSON.parse(fs.readFileSync(path.join(dir, label + '.json'), 'utf8')) as Checkpoint;
  const sidecar = JSON.parse(fs.readFileSync(path.join(dir, label + '.detail.json'), 'utf8')) as {
    cycle_ids: string[];
    cycle_sites?: Record<string, string[]>;
    sites: Record<string, SiteDetail>;
  };
  return { checkpoint, detail: new Map(Object.entries(sidecar.sites)), cycle_ids: sidecar.cycle_ids, cycle_sites: sidecar.cycle_sites ?? {} };
}

function siteDiffs(left: CheckpointSite, right: CheckpointSite): string[] {
  const diffs: string[] = [];
  if (left.tree_hash !== right.tree_hash) diffs.push('tree_hash');
  if (sha256Text(stableJsonForHash(left.maintenance as never)) !== sha256Text(stableJsonForHash(right.maintenance as never))) diffs.push('maintenance');
  if (left.ledger_entry_sha256 !== right.ledger_entry_sha256) diffs.push('ledger_entry');
  if (stableJsonForHash(left.cycle_entry as never) !== stableJsonForHash(right.cycle_entry as never)) diffs.push('cycle_entry');
  return diffs;
}

function stripFields<T>(value: T, fields: string[]): T {
  const clone = JSON.parse(JSON.stringify(value)) as Record<string, unknown>;
  for (const field of fields) delete clone[field];
  return clone as T;
}

// compareCheckpoints(): returns the violation list; empty means pass. Every
// failure is collected in one pass so an offline check reports all of them
// before any rebuild.
export function compareCheckpoints(before: CheckpointRun, after: CheckpointRun, kind: CompareKind): string[] {
  const violations: string[] = [];
  const beforeById = new Map(before.checkpoint.sites.map((site) => [site.site_id, site]));
  const afterById = new Map(after.checkpoint.sites.map((site) => [site.site_id, site]));
  const beforeIds = [...beforeById.keys()].sort();
  const afterIds = [...afterById.keys()].sort();
  if (stableJsonForHash(beforeIds as never) !== stableJsonForHash(afterIds as never)) {
    violations.push('site set changed: ' + beforeIds.join(',') + ' -> ' + afterIds.join(','));
  }
  const intended = new Set(after.checkpoint.intended_sites);
  for (const siteId of beforeIds) {
    const left = beforeById.get(siteId) as CheckpointSite;
    const right = afterById.get(siteId);
    if (right === undefined) {
      violations.push(siteId + ': missing after');
      continue;
    }
    if (!intended.has(siteId)) {
      for (const field of siteDiffs(left, right)) {
        violations.push(siteId + ': out-of-set ' + field + ' changed');
      }
      continue;
    }
    if (kind === 'operation') continue; // intended sites are the operation's targets
    // cadence: a processed site may move only its drip ledger fields and its
    // drip suggestions/history files. Members additionally hold a fresh entry
    // in the one appended cycle (a prior deployed entry is legal on cycle 2+);
    // processed non-members (handed_off, zero-idea) keep their entry bytes.
    if (left.tree_hash !== right.tree_hash) {
      violations.push(siteId + ': cadence changed the site tree outside ' + MAINTENANCE_DIR + '/');
    }
    const maintenanceChanged = [...new Set([...Object.keys(left.maintenance), ...Object.keys(right.maintenance)])]
      .filter((file) => left.maintenance[file] !== right.maintenance[file]);
    for (const file of maintenanceChanged.filter((file) => !CADENCE_MAINTENANCE_FILES.includes(file))) {
      violations.push(siteId + ': cadence changed maintenance file ' + file);
    }
    const leftLedger = before.detail.get(siteId)?.ledger_entry ?? null;
    const rightLedger = after.detail.get(siteId)?.ledger_entry ?? null;
    const leftStripped = leftLedger === null ? null : stripFields(leftLedger, CADENCE_LEDGER_FIELDS);
    const rightStripped = rightLedger === null ? null : stripFields(rightLedger, CADENCE_LEDGER_FIELDS);
    if (stableJsonForHash(leftStripped as never) !== stableJsonForHash(rightStripped as never)) {
      violations.push(siteId + ': cadence changed a non-drip ledger field');
    }
    const newestCycle = after.cycle_ids.length === 0 ? null : after.cycle_ids[after.cycle_ids.length - 1];
    const member = newestCycle !== null && (after.cycle_sites[newestCycle] ?? []).includes(siteId);
    if (member) {
      if (right.cycle_entry === null) {
        violations.push(siteId + ': cycle member holds no cycle entry');
      } else if (after.detail.get(siteId)?.cycle_id !== newestCycle) {
        violations.push(siteId + ': member entry is not in the newest cycle');
      }
    } else if (stableJsonForHash(left.cycle_entry as never) !== stableJsonForHash(right.cycle_entry as never)) {
      violations.push(siteId + ': non-member cycle entry changed during cadence');
    }
  }
  if (kind === 'cadence') {
    const newCycles = after.cycle_ids.filter((id) => !before.cycle_ids.includes(id));
    if (newCycles.length !== 1) {
      violations.push('cadence must append exactly one update_cycles entry, got ' + newCycles.length);
    }
  }
  return violations;
}

// ---------------------------------------------------------------------------
// Fixture config transform: every domain mode 'existing', one offline
// hosting-pool entry the seam's single account answers for.
// ---------------------------------------------------------------------------

function transformedFixtureConfig(): SatelliteNetworkConfig {
  const config = JSON.parse(fs.readFileSync(path.join(ROOT, FIXTURE_CONFIG_REL), 'utf8')) as SatelliteNetworkConfig;
  for (const site of config.sites) {
    site.domain = { ...site.domain, mode: 'existing' };
  }
  // B2b: quarter_length_days is the eligibility clock only; zeroing it keeps
  // cycle 2+ eligible after cycle 1 stamps drip_last_run_ts (speed override).
  if (config.drip_cadence !== undefined) {
    (config.drip_cadence as { quarter_length_days?: number }).quarter_length_days = 0;
  }
  config.infrastructure = {
    ...(config.infrastructure ?? {}),
    cf_hosting_pool: [{
      cf_hosting_label: 'cf-replay-offline',
      account_id: OFFLINE_ACCOUNT_ID,
      account_id_env: OFFLINE_ACCOUNT_ENV,
      api_token_env: OFFLINE_TOKEN_ENV,
    }],
  };
  return config;
}

// The seam preload cannot reach session-spawned bun scripts through
// BUN_OPTIONS (the claude CLI is bun-compiled and would preload the trap
// itself), so this shim makes every PATH-resolved bun spawn inside a
// session run with the trap preload and the seam preload. chmod 0755 after
// writeFile: PATH-spawned shims fail EACCES without it (2026-09-13 lesson).
function installBunShim(binDir: string): void {
  const shimPath = path.join(binDir, 'bun');
  writeText(shimPath, [
    '#!/bin/sh',
    '# update-replay seam coverage: inject trap+seam preloads into every',
    '# session-spawned bun process (driver spawns use process.execPath).',
    'real="$SATELLITE_REPLAY_REAL_BUN"',
    '[ -n "$real" ] || real=/usr/bin/bun',
    'exec "$real" --preload "$SATELLITE_REPLAY_TRAP_PRELOAD" --preload "$SATELLITE_REPLAY_SEAM_PRELOAD" "$@"',
    '',
  ].join('\n'));
  fs.chmodSync(shimPath, 0o755);
}

// ---------------------------------------------------------------------------
// Run-state persistence: resume state for --from-stage (AC10)
// ---------------------------------------------------------------------------

function statePath(evidenceDir: string): string {
  return path.join(evidenceDir, 'run-state.json');
}

function writeRunState(evidenceDir: string, state: RunState): void {
  writeJson(statePath(evidenceDir), state);
}

function readRunState(evidenceDir: string): RunState {
  const file = statePath(evidenceDir);
  if (!fs.existsSync(file)) {
    throw new Error('no persisted run state at ' + file + '; run without --from-stage first');
  }
  return JSON.parse(fs.readFileSync(file, 'utf8')) as RunState;
}

function seamFromState(state: RunState): OfflineCloudflare {
  const seam: OfflineCloudflare = {
    bin_dir: path.join(state.seam_root, 'bin'),
    preload_path: path.join(state.seam_root, 'preload.ts'),
    calls_path: path.join(state.seam_root, 'calls.jsonl'),
    state_path: path.join(state.seam_root, 'state.json'),
    controls_path: path.join(state.seam_root, 'controls.json'),
  };
  if (!fs.existsSync(seam.state_path)) {
    throw new Error('offline seam state missing at ' + seam.state_path + '; cannot resume');
  }
  return seam;
}

// ---------------------------------------------------------------------------
// Stages
// ---------------------------------------------------------------------------

// Env wiring shared by fresh runs and resumes: consumer env applied, the
// offline account/token env names the transformed config names, and the
// shim's preload locations.
function applyEnv(ctx: ReplayCtx): void {
  applyConsumerEnv(ctx);
  process.env[OFFLINE_ACCOUNT_ENV] = OFFLINE_ACCOUNT_ID;
  process.env[OFFLINE_TOKEN_ENV] = 'satellite-replay-offline-token';
  process.env.SATELLITE_REPLAY_SEAM_PRELOAD = ctx.seam.preload_path;
  process.env.SATELLITE_REPLAY_TRAP_PRELOAD = ctx.consumer.trap_preload_flag.replace(/^--preload=/, '');
  process.env.SATELLITE_REPLAY_REAL_BUN = process.execPath;
}

async function stageSetup(ctx: ReplayCtx): Promise<void> {
  applyEnv(ctx);
  addCriterion(ctx.receipt, 'AC1', 'consumer=' + ctx.consumer.root + ' revision=' + ctx.consumer.revision + ' seam bin_dir first on PATH, no ANTHROPIC_API_KEY');
}

function offlineControls(config: SatelliteNetworkConfig): OfflineControls {
  const liveness: Record<string, { status: number; html: string }> = {};
  for (const site of config.sites) {
    const name = site.domain.preferred_name;
    liveness[name] = { status: 200, html: '<html><head><title>' + name + '</title></head><body>' + name + '</body></html>' };
  }
  return { liveness, kill_parent_after: null };
}

function offlineWorld(config: SatelliteNetworkConfig): OfflineWorld {
  const template =
    (config.infrastructure?.cf_worker_name_template as string | undefined)
    ?? (config.infrastructure?.cf_pages_project_name_template as string | undefined)
    ?? '<network_id>-<site_id>';
  const render = (siteId: string): string =>
    template.replaceAll('<network_id>', config.network_id).replaceAll('<site_id>', siteId).toLowerCase();
  return {
    account_id: OFFLINE_ACCOUNT_ID,
    zones: config.sites.map((site) => ({ name: site.domain.preferred_name, name_servers: OFFLINE_ZONE_NS })),
    workers: config.sites.map((site) => ({ name: render(site.site_id), deployed_version_id: null })),
  };
}

async function stageSeed(ctx: ReplayCtx): Promise<void> {
  const config = transformedFixtureConfig();
  if (config.sites.some((site) => site.domain.mode !== 'existing')) {
    fail('AC1', 'fixture transform left a non-existing domain mode');
  }
  const seeded = await seedFixtureNetwork(ctx.consumer, config);
  ctx.networkId = seeded.network_id;
  ctx.configPath = seeded.config_path;
  addCriterion(ctx.receipt, 'AC1', 'seeded network_id=' + seeded.network_id + ' all domains mode=existing');
  writeJson(path.join(ctx.evidenceDir, 'seeded-config.json'), config);
}

function runInit(ctx: ReplayCtx, paths: ConsumerPaths): void {
  runScript(ctx, INIT_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot, '--handoff-network-id', ctx.networkId], 'foundation-init');
}

// One handoff-shaped session phase: write the handoff, launch the skill
// session, and let the posttool completion advance the phase (checked
// after). nextPhase null means the phase is the blueprint's last: it stays
// current after completion.
async function runSessionPhase(
  ctx: ReplayCtx,
  paths: ConsumerPaths,
  input: {
    phaseName: string;
    skill: string;
    handoffId: string;
    objective: string;
    inputs: Record<string, unknown>;
    verifiedInputs: string[];
    outputs: Record<string, unknown>;
    nextPhase: string | null;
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
  });
  const record = await launchSkill(ctx, input.skill, path.relative(ctx.consumer.root, handoffAbs));
  releaseLease(ctx);
  const dispatch = record.dispatches.find((d) => d.skill === input.skill);
  if (!dispatch) throw new Error(input.phaseName + ': no ' + input.skill + ' dispatch captured');
  const after = readWorkspacePhase(paths);
  const expected = input.nextPhase ?? input.phaseName;
  if (after.phase !== expected) {
    throw new Error(input.phaseName + ' completion did not reach ' + expected + ' (state says ' + after.phase + ')');
  }
  clearPendingLogReads(paths.hookStateFile);
  return record;
}

// affectedSites read against the consumer ledger (all config sites when no
// cycle exists; else the last cycle's open sites in config order).
function affectedIds(ctx: ReplayCtx): string[] {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  const ledger = readLedger(paths);
  const cycles = (ledger?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  if (last === null) return config.sites.map((site) => site.site_id);
  const openIds = new Set(last.sites.filter((site) => site.state === 'open').map((site) => site.site_id));
  return config.sites.map((site) => site.site_id).filter((id) => openIds.has(id));
}

// First build: satellite-network-v2 entry to live for every site. Same
// drive as live-replay (sessions via launchSkillSession, scripts via the
// BUN_OPTIONS runner, entry via enter-blueprint.ts) minus the planted
// fault and the E2E, plus the post-gate phases live-replay stops before.
async function stageFirstBuild(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  await checkpoint(ctx, 'before-first-build', affectedIds(ctx));
  bootstrapWorkspaceState(paths);
  enterBlueprint(ctx);

  runInit(ctx, paths);
  advanceOrdinary(ctx, 'foundation-init', 'network-research');

  await runSessionPhase(ctx, paths, {
    phaseName: 'network-research',
    skill: RESEARCH_SKILL,
    handoffId: 'replay-network-research-1',
    objective: 'Replay the recorded search outputs already in output_path (provider-observations.json, pool-observations.json) through the finalize subroutines for network ' + ctx.networkId + ': run finalize/build-providers-file then finalize/build-pools-file with the handoff inputs, verify providers.json plus pools/ and citations.json, and write the execution log. Do not run WebSearch: the search step outputs are the recorded replay inputs, and a fresh search cannot rank the fixture client.',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      output_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      min_providers: 8,
      operator_ranking: JSON.parse(fs.readFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), 'utf8')) as unknown,
    },
    verifiedInputs: ['network_config_path', 'output_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'architecture', RESEARCH_SKILL, today() + '-replay-network-research.md')),
    },
    nextPhase: 'network-plan',
  });

  runScript(ctx, PLAN_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'network-plan');
  advanceOrdinary(ctx, 'network-plan', 'content-prep');

  const prepProvidersRel = repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json'));
  for (const rel of [prepProvidersRel, '/' + BANNED_TOKEN_REL, '/' + UNIVERSAL_BANS_REL]) {
    if (!fs.existsSync(path.join(ctx.consumer.root, rel.slice(1)))) {
      throw new Error('content-prep handoff input missing: ' + rel);
    }
  }
  await runSessionPhase(ctx, paths, {
    phaseName: 'content-prep',
    skill: PREP_SKILL,
    handoffId: 'replay-content-prep-1',
    objective: 'Run the prep route for network ' + ctx.networkId + ': prepare-briefs.ts, then one chrome.json per site from persona editorial_identity plus sitemap display titles.',
    inputs: {
      mode: 'prep',
      network_id: ctx.networkId,
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      network_root: paths.networkOut,
      providers_path: prepProvidersRel,
      banned_token_path: '/' + BANNED_TOKEN_REL,
      universal_voice_bans_path: '/' + UNIVERSAL_BANS_REL,
    },
    verifiedInputs: ['network_config_path', 'network_root', 'providers_path', 'banned_token_path', 'universal_voice_bans_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, paths.artifactRoot),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, today() + '-replay-content-prep.md')),
    },
    nextPhase: 'content-writing',
  });

  await runBatchPhase(
    ctx, paths, 'content-writing',
    path.join(paths.controlRoot, 'content-handoffs', 'round-1'),
    paths.networkOut + '/' + CONTENT_MANIFEST,
    'content-finalize',
  );

  runScript(ctx, FINALIZE_SCRIPT, [ctx.networkId], 'content-finalize');
  advanceOrdinary(ctx, 'content-finalize', 'content-verify');

  // Chromium is needed by the contrast measurement and review-prep
  // captures; install before the first browser use.
  const install = runNpm(ctx, ['exec', '--', 'playwright', 'install', 'chromium'], {});
  if (install.code !== 0) {
    throw new Error('playwright install chromium failed (exit ' + install.code + '): ' + install.stderr.slice(0, 1000));
  }

  // content-verify: one accepted gate run closes the phase (the update
  // replay plants no fault).
  const reviewDir = path.join(paths.controlRoot, 'content-verify');
  const contentGate = runGatePhase(ctx, paths, {
    networkId: ctx.networkId,
    phaseName: 'content-verify',
    gateSkill: CONTENT_GATE_SKILL,
    gateScript: VERIFY_SCRIPT,
    gateId: 'content-verify-gate-1',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: null,
    receiptRepairsAbs: path.join(reviewDir, 'repairs.accepted.content-verify-gate-1.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(reviewDir, 'content-verify-gate-1.log.json')),
  });
  if (contentGate.repairUnitIds.length !== 0) {
    throw new Error('content-verify did not accept on the first pass: ' + JSON.stringify(contentGate.repairUnitIds));
  }
  ctx.gates.push(gateReceipt(contentGate, true));
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, 'content-verify', '--gate-handoff', contentGate.handoffRel, 'network-photo-gate');

  runScript(ctx, PHOTO_GATE_SCRIPT, ['--network', ctx.networkId, '--reply', 'skip'], 'network-photo-gate');
  advanceOrdinary(ctx, 'network-photo-gate', 'network-build');

  // Two-pass build: the dev-source pass renders dists for evidence
  // sampling, then the audited pass renders for real with that evidence.
  runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--dev-source'], 'network-build dev-source pass');
  const auditEvidenceDir = await writeAuditEvidence(ctx, paths);
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
  runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--audit-evidence-dir', auditEvidenceDir], 'network-build');
  advanceOrdinary(ctx, 'network-build', 'review-prep');

  runScript(ctx, REVIEW_PREP_SCRIPT, [ctx.networkId], 'review-prep');
  advanceOrdinary(ctx, 'review-prep', 'network-rendered-review');

  await runBatchPhase(
    ctx, paths, 'network-rendered-review',
    path.join(paths.artifactRoot, '08-review', 'handoffs'),
    paths.networkOut + '/' + REVIEW_MANIFEST,
    'network-review-verify',
  );

  const reviewGate = runGatePhase(ctx, paths, {
    networkId: ctx.networkId,
    phaseName: 'network-review-verify',
    gateSkill: REVIEW_GATE_SKILL,
    gateScript: REVIEW_VERIFY_SCRIPT,
    gateId: 'network-review-verify-gate-1',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-1.log.json')),
    receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-1.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-1.log.json')),
  });
  if (reviewGate.repairUnitIds.length !== 0) {
    throw new Error('network-review-verify did not accept: ' + JSON.stringify(reviewGate.repairUnitIds));
  }
  ctx.gates.push(gateReceipt(reviewGate, true));
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, 'network-review-verify', '--gate-handoff', reviewGate.handoffRel, 'network-human-gate');
  delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;

  const atGate = readWorkspacePhase(paths);
  if (atGate.phase !== 'network-human-gate') {
    throw new Error('expected pending network-human-gate; state says ' + atGate.phase);
  }

  // AC2: the human gate passes only through the real approve script. Every
  // domain is mode existing (adoption, no POST), so no spend caps.
  runScript(ctx, APPROVE_GATE, [ctx.networkId], 'admin-satellite-approve');
  const afterGate = readWorkspacePhase(paths);
  if (afterGate.phase !== 'per-site-domain-purchase') {
    throw new Error('approve did not advance to per-site-domain-purchase (state says ' + afterGate.phase + ')');
  }

  await runSessionPhase(ctx, paths, {
    phaseName: 'per-site-domain-purchase',
    skill: PURCHASE_SKILL,
    handoffId: 'replay-domain-purchase-1',
    objective: 'Run the per-network route for network ' + ctx.networkId + ': every site carries a planned existing-mode domain, so adopt each through prep/adopt-existing-zone (no registration POST, no spend).',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
    },
    verifiedInputs: ['network_config_path', 'ledger_path'],
    outputs: {
      log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'domain-purchase.log.json')),
    },
    nextPhase: 'network-deploy',
  });

  await runSessionPhase(ctx, paths, {
    phaseName: 'network-deploy',
    skill: DEPLOY_SKILL,
    handoffId: 'replay-network-deploy-1',
    objective: 'Run deploy_mode satellite-network for network ' + ctx.networkId + ': scripts/run-network.ts reconciles pending attempts, then deploys each domain-ready affected site and renders the final STATUS.',
    inputs: {
      deploy_mode: 'satellite-network',
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
      network_root: paths.networkOut,
    },
    verifiedInputs: ['network_config_path', 'ledger_path', 'network_root'],
    outputs: {
      log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'network-deploy.log.json')),
    },
    nextPhase: null,
  });

  // Proof of live: every site live, a snapshot publish per site, and no
  // cycle entry closed (no update_cycles before cadence 1).
  const ledger = readLedger(paths);
  if (ledger === null) fail('AC1', 'ledger missing after first build: ' + paths.ledgerPath);
  const notLive = (ledger as NetworkLedger).sites.filter((site) => site.current_state !== 'live').map((site) => site.site_id);
  if (notLive.length > 0) {
    fail('AC1', 'sites not live after first build: ' + notLive.join(','));
  }
  const cycles = ((ledger as NetworkLedger).update_cycles as UpdateCycle[] | null | undefined) ?? [];
  if (cycles.length > 0) {
    fail('AC1', 'first build closed cycle entries: ' + cycles.map((cycle) => cycle.cycle_id).join(','));
  }
  for (const site of (ledger as NetworkLedger).sites) {
    const snapshotDir = path.join(paths.specRoot, 'workspaces', 'seo', 'satellite-network', ctx.networkId, 'deployed', site.site_id);
    if (!fs.existsSync(snapshotDir)) {
      fail('AC1', 'no published snapshot for ' + site.site_id + ' at ' + snapshotDir);
    }
  }
  await checkpoint(ctx, 'after-first-build', affectedIds(ctx));
  addCriterion(ctx.receipt, 'AC1', 'first build live for every site (adoptExistingZone per site, snapshot published, no cycle entry closed); checkpoints before/after-first-build.json');
}

// N4/AC3: site-4 is marked handed_off by the real admin skill session after
// the first build reaches live; it must hold no cycle entry and take no
// write outside 09-maintenance/ from here on.
async function stageMarkHandoff(ctx: ReplayCtx): Promise<void> {
  const target = 'site-4';
  const before = await checkpoint(ctx, 'before-mark-handoff', [target]);
  await launchSkill(ctx, HANDOFF_SKILL, ctx.networkId + ' ' + target);
  releaseLease(ctx);
  const after = await checkpoint(ctx, 'after-mark-handoff', [target]);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) {
    fail('AC3', 'mark-handoff touched out-of-set sites: ' + peerViolations.join('; '));
  }
  const afterSite = after.checkpoint.sites.find((site) => site.site_id === target);
  const beforeSite = before.checkpoint.sites.find((site) => site.site_id === target);
  if (afterSite?.cycle_entry != null) {
    fail('AC3', target + ' gained a cycle entry during mark-handoff');
  }
  if (beforeSite?.tree_hash !== afterSite?.tree_hash) {
    fail('AC3', target + ' tree outside ' + MAINTENANCE_DIR + '/ changed during mark-handoff');
  }
  const ledger = readLedger(consumerPaths(ctx.consumer.root, ctx.networkId));
  const entry = ledgerSiteEntry(ledger, target);
  if (entry?.current_state !== 'handed_off' || entry.handed_off !== true) {
    fail('AC3', target + ' ledger entry is not handed_off after /' + HANDOFF_SKILL);
  }
  addCriterion(ctx.receipt, 'AC3', 'checkpoints before/after-mark-handoff.json; ' + target + ' handed_off, no cycle entry, tree unchanged');
}


// ---------------------------------------------------------------------------
// Update-cycle stages (brief-4 C1-C5): cadence seeding, v2 cycle drive,
// renderer stability, reject/re-enter, offline reconciliation.
// ---------------------------------------------------------------------------

const CADENCE_SKILL = 'admin-satellite-publish-cadence';
const REJECT_GATE = '.claude/skills/admin-satellite-reject/scripts/resolve-gate.ts';
const DEPLOY_NETWORK_SCRIPT = '.claude/skills/dev-cf-pages-deploy/scripts/run-network.ts';
const CANNED_FIXTURE_DIR = path.join(ROOT, '.claude', 'workflow', 'scripts', 'fixtures', 'satellite-update-replay', 'canned-llm-output');
const CANNED_TEMPLATES = ['new-article', 'refresh-without-rewrite', 'internal-linking', 'outbound-authority-linking', 'dilutor-refresh'] as const;
const UPDATE_PAGE_ID = 'products-we-use';
const SHARED_PAGE_ID = 'home';
const CHOICE_REPLACE_URL = 'https://cottonwood-plumbing.example/';
const CHOICE_BODIES: Record<string, string> = {
  'site-1': 'home',
  'site-2': 'leak-detection-services',
  'site-4': 'home',
};

type CannedTemplate = (typeof CANNED_TEMPLATES)[number];

// The engine resolves canned files at <networkRoot>/../canned-llm-output and,
// with B's per-site seam, prefers <promptHash>.<site_id>.json. The prompt hash
// is sha256 of the consumer's template bytes.
function cannedDir(paths: ConsumerPaths): string {
  return path.join(path.dirname(paths.controlRoot), 'canned-llm-output');
}

function cannedTemplateHash(consumerRoot: string, template: CannedTemplate): string {
  const file = path.join(consumerRoot, '.claude', 'skills', 'write-satellite-publish-cadence', 'kit', 'prompt-templates', template + '.md');
  return sha256File(file);
}

interface CannedEnvelope {
  _schema_version: '1.0.0';
  prompt_template: string;
  prompt_hash: string;
  model_used: string;
  suggestions: Record<string, unknown>[];
}

function loadCanned(template: CannedTemplate, hash: string): CannedEnvelope {
  const file = path.join(CANNED_FIXTURE_DIR, hash + '.json');
  if (!fs.existsSync(file)) throw new Error('canned fixture missing for ' + template + ': ' + file);
  const canned = JSON.parse(fs.readFileSync(file, 'utf8')) as CannedEnvelope;
  if (canned.prompt_template !== template || canned.prompt_hash !== hash) {
    throw new Error('canned fixture ' + file + ' is ' + canned.prompt_template + '/' + canned.prompt_hash + ', expected ' + template + '/' + hash);
  }
  return canned;
}

function writeCanned(dir: string, hash: string, siteId: string, envelope: CannedEnvelope): void {
  writeJson(path.join(dir, hash + '.' + siteId + '.json'), envelope);
}

function emptyCanned(template: CannedTemplate, hash: string): CannedEnvelope {
  return { _schema_version: '1.0.0', prompt_template: template, prompt_hash: hash, model_used: 'fixture-replay', suggestions: [] };
}

// Page-id fields the canned set binds; other sites get the same idea ids and
// shape with page ids remapped onto their own sitemap order (same positional
// ids under the new cycle, per the U1 record).
function remapCannedForSite(envelope: CannedEnvelope, slugs: string[]): CannedEnvelope {
  const pick = (offset: number): string => slugs[Math.min(offset, slugs.length - 1)];
  const suggestions = envelope.suggestions.map((suggestion) => {
    const next = { ...suggestion };
    if (typeof next.page_id === 'string') next.page_id = pick(1);
    if (typeof next.source_page_id === 'string') next.source_page_id = pick(0);
    if (typeof next.target_page_id === 'string') next.target_page_id = pick(1);
    return next;
  });
  return { ...envelope, suggestions };
}

function sitemapSlugs(siteRoot: string): string[] {
  const file = path.join(siteRoot, '03-ia', 'sitemap.json');
  const sitemap = JSON.parse(fs.readFileSync(file, 'utf8')) as { pages?: { slug?: unknown }[] };
  return (sitemap.pages ?? []).map((page) => String(page.slug));
}

// Seed the canned directory for one cadence run: verbatim set for
// verbatimSite, remapped page ids for each remapSite, empty envelopes for
// every remaining site in emptyFor (live but not a member this cycle).
// Handed-off sites get no file: they fall back to local drafts (B2).
function seedCannedCycle(ctx: ReplayCtx, input: { verbatimSite: string; remapSites: string[]; emptyFor: string[] }): void {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const dir = cannedDir(paths);
  fs.rmSync(dir, { recursive: true, force: true });
  const slugs = sitemapSlugs(path.join(paths.artifactRoot, input.verbatimSite));
  if (!slugs.includes(UPDATE_PAGE_ID) || !slugs.includes(SHARED_PAGE_ID)) {
    fail('AC4', input.verbatimSite + ' built sitemap lacks required pages ' + UPDATE_PAGE_ID + '/' + SHARED_PAGE_ID + ': slugs=' + slugs.join(','));
  }
  for (const template of CANNED_TEMPLATES) {
    const hash = cannedTemplateHash(ctx.consumer.root, template);
    const source = loadCanned(template, hash);
    writeCanned(dir, hash, input.verbatimSite, source);
    for (const siteId of input.remapSites) {
      const siteSlugs = sitemapSlugs(path.join(paths.artifactRoot, siteId));
      writeCanned(dir, hash, siteId, remapCannedForSite(source, siteSlugs));
    }
    for (const siteId of input.emptyFor) {
      writeCanned(dir, hash, siteId, emptyCanned(template, hash));
    }
    // Unscoped fallback: sites without a scoped file (handed-off, or an
    // engine build predating the per-site preference) resolve to empty rather
    // than inheriting the verbatim set. The cycle-member assert below is the
    // loud check if the scoped seam is absent.
    writeJson(path.join(dir, hash + '.json'), emptyCanned(template, hash));
  }
}

// N6: the engine reads <controlRoot>/network-config.json; seed the alias once
// as a byte copy of the seeded config (a consumer input, not an artifact).
function seedNetworkConfigAlias(paths: ConsumerPaths): void {
  const alias = path.join(paths.controlRoot, 'network-config.json');
  if (!fs.existsSync(alias)) fs.copyFileSync(paths.configPath, alias);
}

// Sites the cadence engine will classify 'full' and mark eligible right now:
// live or handed_off, drip pending or active (run-drip-cadence classifySite +
// resolveFullRunEligibility; quarter_length_days is 0 so every 'full' site is
// eligible every run).
function processedSiteIds(ctx: ReplayCtx): string[] {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const ledger = readLedger(paths);
  if (ledger === null) return [];
  return ledger.sites
    .filter((site) => (site.current_state === 'live' || site.current_state === 'handed_off')
      && (site.drip_state === 'pending' || site.drip_state === 'active'))
    .map((site) => site.site_id);
}

function newestCycle(ctx: ReplayCtx, criterion: string): UpdateCycle {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cycles = (readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const last = cycles.length === 0 ? null : cycles[cycles.length - 1];
  if (last === null) fail(criterion, 'no update_cycles entry after cadence');
  return last as UpdateCycle;
}

function cycleSiteEntry(ctx: ReplayCtx, cycleId: string, siteId: string, criterion: string): CycleSite {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cycles = (readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const entry = cycles.find((cycle) => cycle.cycle_id === cycleId)?.sites.find((site) => site.site_id === siteId);
  if (entry === undefined) fail(criterion, 'no cycle entry for ' + siteId + ' in ' + cycleId);
  return entry as CycleSite;
}

function ideaOutcome(entry: CycleSite, ideaId: string): { status: string; reason?: string } {
  const idea = entry.ideas.find((candidate) => candidate.idea.idea_id === ideaId);
  if (idea === undefined) return { status: 'absent' };
  const outcome = idea.outcome;
  return outcome.status === 'rejected' ? { status: 'rejected', reason: outcome.reason } : { status: outcome.status };
}

// One cadence run: seed canned files, checkpoint, launch the real
// /admin-satellite-publish-cadence session, assert the engine receipt via the
// ledger, checkpoint after with the cadence compare, then run the receipt's
// parent-entry command. Returns the opened cycle_id.
async function runCadence(
  ctx: ReplayCtx,
  tag: string,
  criterion: string,
  canned: { verbatimSite: string; remapSites: string[]; emptyFor: string[] },
  expectedMembers: string[],
): Promise<string> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  seedNetworkConfigAlias(paths);
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  for (const key of ['approved_authority_pool_path', 'approved_dilutor_pool_path', 'banned_outbound_domains_path', 'site_domain_list_path']) {
    const rel = (config.drip_cadence as unknown as Record<string, unknown>)[key];
    if (typeof rel !== 'string' || !fs.existsSync(path.join(ctx.consumer.root, rel))) {
      fail(criterion, 'cadence input absent: ' + key + '=' + String(rel));
    }
  }
  seedCannedCycle(ctx, canned);
  const intended = processedSiteIds(ctx);
  const before = await checkpoint(ctx, 'before-' + tag + '-cadence', intended);
  await launchSkill(ctx, CADENCE_SKILL, '');
  releaseLease(ctx);
  const after = await checkpoint(ctx, 'after-' + tag + '-cadence', intended);
  const violations = compareCheckpoints(before, after, 'cadence');
  if (violations.length > 0) fail(criterion, 'cadence checkpoint violations: ' + violations.join('; '));
  const cycle = newestCycle(ctx, criterion);
  const members = cycle.sites.map((site) => site.site_id).sort();
  if (stableJsonForHash(members as never) !== stableJsonForHash([...expectedMembers].sort() as never)) {
    fail(criterion, 'cycle members ' + members.join(',') + ' != expected ' + expectedMembers.join(','));
  }
  enterBlueprint(ctx);
  return cycle.cycle_id;
}

// Update-run drive: the same v2 phase drive as the first build, stopping at
// network-human-gate. Cycle-aware producer phases internally restrict work to
// the cycle's open sites; the driver's job is unchanged session/script calls.
async function updateRunToGate(ctx: ReplayCtx, tag: string, opts: { atPhase?: string } = {}): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  if (opts.atPhase === undefined) {
    runInit(ctx, paths);
    advanceOrdinary(ctx, 'foundation-init', 'network-research');
    await runSessionPhase(ctx, paths, {
      phaseName: 'network-research',
      skill: RESEARCH_SKILL,
      handoffId: 'replay-network-research-' + tag,
      objective: 'Replay the recorded search outputs already in output_path through the finalize subroutines for network ' + ctx.networkId + ' (update cycle ' + tag + '): run finalize/build-providers-file then finalize/build-pools-file with the handoff inputs, verify providers.json plus pools/ and citations.json, and write the execution log. Do not run WebSearch: the recorded outputs are the replay inputs.',
      inputs: {
        network_config_path: repoRel(ctx.consumer.root, paths.configPath),
        output_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
        min_providers: 8,
        operator_ranking: JSON.parse(fs.readFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), 'utf8')) as unknown,
      },
      verifiedInputs: ['network_config_path', 'output_path'],
      outputs: {
        deliverable_dir: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
        log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'architecture', RESEARCH_SKILL, today() + '-replay-network-research-' + tag + '.md')),
      },
      nextPhase: 'network-plan',
    });
    runScript(ctx, PLAN_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'network-plan');
    advanceOrdinary(ctx, 'network-plan', 'content-prep');
    await runSessionPhase(ctx, paths, {
      phaseName: 'content-prep',
      skill: PREP_SKILL,
      handoffId: 'replay-content-prep-' + tag,
      objective: 'Run the prep route for network ' + ctx.networkId + ' (update cycle ' + tag + '): prepare-briefs.ts resolves the open cycle ideas into update units and choice units, then chrome.json per site.',
      inputs: {
        mode: 'prep',
        network_id: ctx.networkId,
        network_config_path: repoRel(ctx.consumer.root, paths.configPath),
        network_root: paths.networkOut,
        providers_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json')),
        banned_token_path: '/' + BANNED_TOKEN_REL,
        universal_voice_bans_path: '/' + UNIVERSAL_BANS_REL,
      },
      verifiedInputs: ['network_config_path', 'network_root', 'providers_path', 'banned_token_path', 'universal_voice_bans_path'],
      outputs: {
        deliverable_dir: repoRel(ctx.consumer.root, paths.artifactRoot),
        log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, today() + '-replay-content-prep-' + tag + '.md')),
      },
      nextPhase: 'content-writing',
    });
    // prepare-briefs writes handoffs under content-handoffs/round-N; the
    // newest round is this cycle's batch (cycle 2+ is never round-1).
    const handoffRoot = path.join(paths.controlRoot, 'content-handoffs');
    const rounds = fs.existsSync(handoffRoot) ? fs.readdirSync(handoffRoot).filter((dir) => /^round-\d+$/.test(dir)).sort() : [];
    const newest = rounds.length === 0 ? null : rounds[rounds.length - 1];
    if (newest === null) fail('AC4', 'no content-handoffs/round-N after content-prep');
    await runBatchPhase(
      ctx, paths, 'content-writing',
      path.join(handoffRoot, newest as string),
      paths.networkOut + '/' + CONTENT_MANIFEST,
      'content-finalize',
    );
    runScript(ctx, FINALIZE_SCRIPT, [ctx.networkId], 'content-finalize');
    advanceOrdinary(ctx, 'content-finalize', 'content-verify');
    const install = runNpm(ctx, ['exec', '--', 'playwright', 'install', 'chromium'], {});
    if (install.code !== 0) {
      throw new Error('playwright install chromium failed (exit ' + install.code + '): ' + install.stderr.slice(0, 1000));
    }
    const reviewDir = path.join(paths.controlRoot, 'content-verify');
    const contentGate = runGatePhase(ctx, paths, {
      networkId: ctx.networkId,
      phaseName: 'content-verify',
      gateSkill: CONTENT_GATE_SKILL,
      gateScript: VERIFY_SCRIPT,
      gateId: 'content-verify-gate-' + tag,
      scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
      scriptLogRel: null,
      receiptRepairsAbs: path.join(reviewDir, 'repairs.accepted.content-verify-gate-' + tag + '.json'),
      receiptLogRel: repoRel(ctx.consumer.root, path.join(reviewDir, 'content-verify-gate-' + tag + '.log.json')),
    });
    if (contentGate.repairUnitIds.length !== 0) {
      throw new Error('content-verify did not accept on the first pass: ' + JSON.stringify(contentGate.repairUnitIds));
    }
    ctx.gates.push(gateReceipt(contentGate, true));
    clearPendingLogReads(paths.hookStateFile);
    advanceChecked(ctx, 'content-verify', '--gate-handoff', contentGate.handoffRel, 'network-photo-gate');
    runScript(ctx, PHOTO_GATE_SCRIPT, ['--network', ctx.networkId, '--reply', 'skip'], 'network-photo-gate');
    advanceOrdinary(ctx, 'network-photo-gate', 'network-build');
  }
  if (opts.atPhase === undefined) {
    runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--dev-source'], 'network-build dev-source pass');
    const auditEvidenceDir = await writeAuditEvidence(ctx, paths);
    process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
    process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
    runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--audit-evidence-dir', auditEvidenceDir], 'network-build');
    delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
    delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
    advanceOrdinary(ctx, 'network-build', 'review-prep');
  }
  // Re-entry lands here: review-prep already ran before the reject only for
  // the discarded site's slices; the surviving sites need a fresh prep.
  runScript(ctx, REVIEW_PREP_SCRIPT, [ctx.networkId], 'review-prep');
  advanceOrdinary(ctx, 'review-prep', 'network-rendered-review');
  await runBatchPhase(
    ctx, paths, 'network-rendered-review',
    path.join(paths.artifactRoot, '08-review', 'handoffs'),
    paths.networkOut + '/' + REVIEW_MANIFEST,
    'network-review-verify',
  );
  const reviewGate = runGatePhase(ctx, paths, {
    networkId: ctx.networkId,
    phaseName: 'network-review-verify',
    gateSkill: REVIEW_GATE_SKILL,
    gateScript: REVIEW_VERIFY_SCRIPT,
    gateId: 'network-review-verify-gate-' + tag,
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-' + tag + '.log.json')),
    receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-' + tag + '.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-' + tag + '.log.json')),
  });
  if (reviewGate.repairUnitIds.length !== 0) {
    throw new Error('network-review-verify did not accept: ' + JSON.stringify(reviewGate.repairUnitIds));
  }
  ctx.gates.push(gateReceipt(reviewGate, true));
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, 'network-review-verify', '--gate-handoff', reviewGate.handoffRel, 'network-human-gate');
  const atGate = readWorkspacePhase(paths);
  if (atGate.phase !== 'network-human-gate') {
    throw new Error('expected pending network-human-gate; state says ' + atGate.phase);
  }
}

// Post-gate drive: approve (already resolved by the caller's gate script),
// then per-site-domain-purchase + network-deploy sessions.
async function updateRunAfterApprove(ctx: ReplayCtx, tag: string): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  await runSessionPhase(ctx, paths, {
    phaseName: 'per-site-domain-purchase',
    skill: PURCHASE_SKILL,
    handoffId: 'replay-domain-purchase-' + tag,
    objective: 'Run the per-network route for network ' + ctx.networkId + ' (update cycle ' + tag + '): adopt each planned existing-mode domain (no registration POST, no spend).',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
    },
    verifiedInputs: ['network_config_path', 'ledger_path'],
    outputs: {
      log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'domain-purchase-' + tag + '.log.json')),
    },
    nextPhase: 'network-deploy',
  });
  const deployHandoff = networkDeployHandoff(ctx, tag);
  await runSessionPhase(ctx, paths, {
    phaseName: 'network-deploy',
    skill: DEPLOY_SKILL,
    handoffId: 'replay-network-deploy-' + tag,
    objective: 'Run deploy_mode satellite-network for network ' + ctx.networkId + ' (update cycle ' + tag + '): scripts/run-network.ts reconciles pending attempts, then deploys each domain-ready affected site and renders the final STATUS.',
    inputs: deployHandoff.inputs,
    verifiedInputs: ['network_config_path', 'ledger_path', 'network_root'],
    outputs: deployHandoff.outputs,
    nextPhase: null,
  });
}

function networkDeployHandoff(ctx: ReplayCtx, tag: string): { inputs: Record<string, unknown>; outputs: { log_path: string } } {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  return {
    inputs: {
      deploy_mode: 'satellite-network',
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
      network_root: paths.networkOut,
    },
    outputs: {
      log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'network-deploy-' + tag + '.log.json')),
    },
  };
}

// The deploy phase on the seam (AC8): the same run-network.ts invocation the
// network-deploy session performs, driven from the script so kill_parent_after
// terminates a driver-spawned child, never a session. Returns the exit code.
function runNetworkDeployScript(ctx: ReplayCtx, tag: string): SpawnResult {
  const handoff = networkDeployHandoff(ctx, tag);
  const handoffAbs = path.join(ctx.evidenceDir, 'deploy-handoffs', tag + '.json');
  writeJson(handoffAbs, { $schema: 'handoff-v1', ...handoff });
  return spawnBun(ctx, [DEPLOY_NETWORK_SCRIPT, handoffAbs]);
}

function deployLog(ctx: ReplayCtx, siteId: string): Record<string, unknown> | null {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const file = path.join(paths.artifactRoot, siteId, '09-deploy', 'deploy_log.json');
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>) : null;
}

function deployPending(ctx: ReplayCtx, siteId: string): Record<string, unknown> | null {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const file = path.join(paths.artifactRoot, siteId, '09-deploy', 'deploy_pending.json');
  return fs.existsSync(file) ? (JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>) : null;
}

function ledgerSite(ctx: ReplayCtx, siteId: string): SiteLedger {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const entry = ledgerSiteEntry(readLedger(paths), siteId);
  if (entry === null) fail('AC4', 'no ledger row for ' + siteId);
  return entry;
}

function offlineWorker(siteId: string, workers: OfflineWorkerRead[], networkId: string): OfflineWorkerRead {
  const name = [networkId, siteId].join('-').toLowerCase();
  const worker = workers.find((entry) => entry.name === name);
  if (worker === undefined) fail('AC8', 'no offline worker ' + name + ': ' + workers.map((w) => w.name).join(','));
  return worker;
}

// ---------------------------------------------------------------------------
// C1 (AC4): cycle-1 cadence + update run entry-to-live.
// ---------------------------------------------------------------------------

async function stageCycle1(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cycleId = await runCadence(ctx, 'cycle-1', 'AC4',
    { verbatimSite: 'site-1', remapSites: [], emptyFor: ['site-2', 'site-3'] },
    ['site-1']);

  // Cycle-entry shape: six ideas, site-1 only, opened under the new cycle id.
  const entry = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC4');
  if (entry.state !== 'open') fail('AC4', 'site-1 cycle entry state ' + entry.state + ', expected open');
  const expectedIdeas = ['site-1-new-1', 'site-1-refresh-1', 'site-1-internal-1', 'site-1-authority-1', 'site-1-dilutor-1', 'site-1-dilutor-2'];
  const ideaIds = entry.ideas.map((idea) => idea.idea.idea_id).sort();
  if (stableJsonForHash(ideaIds as never) !== stableJsonForHash([...expectedIdeas].sort() as never)) {
    fail('AC4', 'cycle-1 ideas ' + ideaIds.join(',') + ' != ' + expectedIdeas.join(','));
  }
  for (const body of Object.entries(CHOICE_BODIES)) {
    const file = path.join(paths.artifactRoot, body[0], '04-content', 'pages', body[1] + '.md');
    if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(CHOICE_REPLACE_URL)) {
      fail('AC4', 'choice URL missing from ' + body[0] + '/04-content/pages/' + body[1] + '.md');
    }
  }

  const intended = affectedIds(ctx);
  const before = await checkpoint(ctx, 'before-cycle-1-run', intended);
  await updateRunToGate(ctx, 'c1');
  const after = await checkpoint(ctx, 'after-cycle-1-run', intended);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) fail('AC3', 'cycle-1 run touched out-of-set sites: ' + peerViolations.join('; '));

  const entryAfterPrep = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC4');
  const outcomes = Object.fromEntries(expectedIdeas.map((id) => [id, ideaOutcome(entryAfterPrep, id)]));
  if (outcomes['site-1-dilutor-2'].status !== 'rejected' || outcomes['site-1-dilutor-2'].reason !== 'SOURCE_MISSING') {
    fail('AC4', 'site-1-dilutor-2 outcome ' + JSON.stringify(outcomes['site-1-dilutor-2']) + ', expected rejected SOURCE_MISSING');
  }
  const newSlug = 'monsoon-season-plumbing-prep';
  const sitemap = JSON.parse(fs.readFileSync(path.join(paths.artifactRoot, 'site-1', '03-ia', 'sitemap.json'), 'utf8')) as { pages: { slug: string }[] };
  const tail = sitemap.pages[sitemap.pages.length - 1];
  if (tail === undefined || tail.slug !== newSlug) {
    fail('AC4', 'new page not at sitemap tail: last=' + JSON.stringify(tail ?? null));
  }
  const manifest = fs.readFileSync(path.join(paths.artifactRoot, CONTENT_MANIFEST), 'utf8');
  const homeUnits = manifest.split('\n').filter((line) => /unit_id:\s*site-1\/home\b/.test(line));
  if (homeUnits.length !== 1) fail('AC4', 'shared page units for site-1/home: ' + homeUnits.length + ', expected 1');
  const homeBrief = JSON.parse(fs.readFileSync(path.join(paths.artifactRoot, 'site-1', '04-content', 'briefs', 'home.json'), 'utf8')) as { update?: { ideas?: { idea: { idea_id: string } }[] } };
  const homeIdeaIds = (homeBrief.update?.ideas ?? []).map((entry) => entry.idea.idea_id).sort();
  if (!homeIdeaIds.includes('site-1-internal-1') || !homeIdeaIds.includes('site-1-authority-1')) {
    fail('AC4', 'shared page unit lacks internal+authority ideas: ' + homeIdeaIds.join(','));
  }
  const choiceBrief = fs.readdirSync(path.join(paths.artifactRoot, 'site-1', '04-content', 'briefs')).find((file) => file.startsWith('dilutor-choice-'));
  if (choiceBrief === undefined) fail('AC4', 'no dilutor-choice brief for site-1');
  const choiceContent = fs.readFileSync(path.join(paths.artifactRoot, 'site-1', '04-content', 'briefs', choiceBrief as string), 'utf8');
  if (!choiceContent.includes(CHOICE_REPLACE_URL)) fail('AC4', 'choice unit brief lacks replace_url');
  for (const rel of ['04-content/link-plan.json', '04-content/dilutors.json']) {
    const file = path.join(paths.artifactRoot, 'site-1', rel);
    if (!fs.existsSync(file) || !fs.readFileSync(file, 'utf8').includes(CHOICE_REPLACE_URL)) {
      fail('AC4', 'choice URL missing from site-1/' + rel);
    }
  }

  runScript(ctx, APPROVE_GATE, [ctx.networkId], 'admin-satellite-approve');
  const afterGate = readWorkspacePhase(paths);
  if (afterGate.phase !== 'per-site-domain-purchase') {
    fail('AC4', 'approve did not advance to per-site-domain-purchase (state says ' + afterGate.phase + ')');
  }
  // The intended set is pinned before deploy: once the entry closes,
  // affectedSites has no open sites and the compare would read site-1's own
  // deploy writes as out-of-set.
  const deploySites = affectedIds(ctx);
  const beforeDeploy = await checkpoint(ctx, 'before-cycle-1-deploy', deploySites);
  await updateRunAfterApprove(ctx, 'c1');
  const afterDeploy = await checkpoint(ctx, 'after-cycle-1-deploy', deploySites);
  const deployViolations = compareCheckpoints(beforeDeploy, afterDeploy, 'operation');
  if (deployViolations.length > 0) fail('AC3', 'cycle-1 deploy touched out-of-set sites: ' + deployViolations.join('; '));

  const site1 = ledgerSite(ctx, 'site-1');
  if (site1.current_state !== 'live') fail('AC4', 'site-1 state ' + site1.current_state + ', expected live after redeploy');
  if (deployPending(ctx, 'site-1') !== null) fail('AC4', 'site-1 deploy_pending.json left behind');
  const log = deployLog(ctx, 'site-1');
  if (log === null) fail('AC4', 'site-1 deploy log missing');
  const invocations = JSON.stringify((log as Record<string, unknown>).wrangler_invocations ?? []);
  if (!invocations.includes('"versions","upload"') && !invocations.includes('"versions", "upload"')) {
    fail('AC4', 'redeploy did not run versions upload: ' + invocations.slice(0, 400));
  }
  if (!invocations.includes('"versions","deploy"') && !invocations.includes('"versions", "deploy"')) {
    fail('AC4', 'redeploy did not run versions deploy: ' + invocations.slice(0, 400));
  }
  const entryClosed = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC4');
  if (entryClosed.state !== 'deployed') fail('AC4', 'site-1 cycle entry ' + entryClosed.state + ', expected deployed');
  addCriterion(ctx.receipt, 'AC4', 'cycle-1 ' + cycleId + ': 6 ideas on site-1; new page ' + newSlug + ' at sitemap tail; one site-1/home unit (internal+authority); dilutor-choice unit ' + choiceBrief + ' with ' + CHOICE_REPLACE_URL + ' in 3 bodies + link-plan.json + dilutors.json; site-1-dilutor-2 rejected SOURCE_MISSING; approve accepted; live->deploying->live via versions upload+deploy; entry deployed. Checkpoints before/after-cycle-1-{cadence,run,deploy}.json');
}

// ---------------------------------------------------------------------------
// C2 (AC5): cycle-2 with the pre-prep body edit -> SOURCE_CHANGED.
// ---------------------------------------------------------------------------

async function stageCycle2(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cycleId = await runCadence(ctx, 'cycle-2', 'AC5',
    { verbatimSite: 'site-1', remapSites: ['site-2'], emptyFor: ['site-3'] },
    ['site-1', 'site-2']);

  const refreshEntry = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC5').ideas.find((idea) => idea.idea.idea_id === 'site-1-refresh-1');
  if (refreshEntry === undefined || refreshEntry.idea.kind !== 'refresh') fail('AC5', 'site-1-refresh-1 missing from cycle-2');
  const boundHash = refreshEntry.idea.source_body_sha256;
  const pageFile = path.join(paths.artifactRoot, 'site-1', '04-content', 'pages', UPDATE_PAGE_ID + '.md');
  const bodyBefore = fs.readFileSync(pageFile, 'utf8');
  fs.writeFileSync(pageFile, bodyBefore + '\nReplay-authored maintenance note ' + cycleId + '.\n');
  const manifestBefore = fs.readFileSync(path.join(paths.artifactRoot, 'site-1', '04-content', 'weave-manifest.json'), 'utf8');
  if (!manifestBefore.includes(UPDATE_PAGE_ID)) fail('AC5', UPDATE_PAGE_ID + ' missing from site-1 weave-manifest');

  const intended = affectedIds(ctx);
  const before = await checkpoint(ctx, 'before-cycle-2-run', intended);
  await updateRunToGate(ctx, 'c2');
  const after = await checkpoint(ctx, 'after-cycle-2-run', intended);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) fail('AC3', 'cycle-2 run touched out-of-set sites: ' + peerViolations.join('; '));

  const entry = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC5');
  const edited = ideaOutcome(entry, 'site-1-refresh-1');
  if (edited.status !== 'rejected' || edited.reason !== 'SOURCE_CHANGED') {
    fail('AC5', 'site-1-refresh-1 outcome ' + JSON.stringify(edited) + ', expected rejected SOURCE_CHANGED (bound ' + boundHash.slice(0, 12) + ')');
  }
  // Non-edited ideas: applied or pending per the brief; a SOURCE_MISSING
  // reject is also legal for the dilutor pair because cycle-1's swap already
  // removed the cottonwood URL from site-1 bodies.
  const site1Outcomes: Record<string, { status: string; reason?: string }> = {};
  for (const id of ['site-1-new-1', 'site-1-internal-1', 'site-1-authority-1', 'site-1-dilutor-1', 'site-1-dilutor-2']) {
    site1Outcomes[id] = ideaOutcome(entry, id);
    const allowed = ['applied', 'pending'].includes(site1Outcomes[id].status)
      || (site1Outcomes[id].status === 'rejected' && site1Outcomes[id].reason === 'SOURCE_MISSING');
    if (!allowed) fail('AC5', id + ' outcome ' + JSON.stringify(site1Outcomes[id]));
  }
  for (const id of ['site-1-internal-1', 'site-1-authority-1']) {
    if (site1Outcomes[id].status === 'rejected') fail('AC5', id + ' rejected ' + String(site1Outcomes[id].reason) + ', expected applied or pending');
  }
  const site2 = cycleSiteEntry(ctx, cycleId, 'site-2', 'AC5');
  if (site2.state !== 'open') fail('AC5', 'site-2 entry state ' + site2.state + ', expected open');
  const site2Outcomes: Record<string, string> = {};
  for (const idea of site2.ideas) {
    const outcome = idea.outcome;
    site2Outcomes[idea.idea.idea_id] = outcome.status === 'rejected' ? 'rejected:' + outcome.reason : outcome.status;
    const allowed = outcome.status === 'applied' || outcome.status === 'pending'
      || (outcome.status === 'rejected' && outcome.reason === 'SOURCE_MISSING');
    if (!allowed) fail('AC5', 'site-2 idea ' + idea.idea.idea_id + ' outcome ' + JSON.stringify(outcome));
  }
  if (site2.ideas.filter((idea) => idea.outcome.status === 'applied').length === 0) {
    fail('AC5', 'site-2 has no applied ideas');
  }
  addCriterion(ctx.receipt, 'AC5', 'cycle-2 ' + cycleId + ': members site-1+site-2, same positional idea ids; pre-prep body edit on site-1/' + UPDATE_PAGE_ID + ' rejected ' + JSON.stringify(edited) + '; site-1 outcomes ' + JSON.stringify(site1Outcomes) + '; site-2 outcomes ' + JSON.stringify(site2Outcomes) + '. Checkpoints before/after-cycle-2-{cadence,run}.json');
}

// ---------------------------------------------------------------------------
// C3 (AC6): frozen renderer bytes survive current-code change.
// ---------------------------------------------------------------------------

function consumerFiles(ctx: ReplayCtx, rel: string, extension: string): string[] {
  const dir = path.join(ctx.consumer.root, rel);
  if (!fs.existsSync(dir)) return [];
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...consumerFiles(ctx, path.join(rel, entry.name), extension));
    else if (entry.name.endsWith(extension)) out.push(abs);
  }
  return out;
}

function bumpFile(file: string, marker: string): void {
  fs.appendFileSync(file, '\n' + marker + '\n');
}

async function renderFrozenDist(ctx: ReplayCtx, version: string, tempSiteRoot: string, siteId: string, siteUrl: string, seed: string): Promise<string> {
  const bundle = path.join(ctx.consumer.root, '.claude', 'skills', 'dev-render-satellite', 'renderers', version, 'render.js');
  if (!fs.existsSync(bundle)) fail('AC6', 'frozen renderer missing: renderers/' + version + '/render.js');
  const requestPath = path.join(tempSiteRoot, '07-build', '.render-request.json');
  writeJson(requestPath, { site_root: tempSiteRoot, site_id: siteId, site_url: siteUrl, seed });
  try {
    const result = spawnBun(ctx, [bundle, requestPath]);
    if (result.code !== 0) {
      fail('AC6', 'render.js ' + version + ' exited ' + result.code + ': ' + result.stderr.slice(0, 800));
    }
    const last = result.stdout.trim().split('\n').pop() ?? '';
    const parsed = JSON.parse(last) as { renderer_version?: unknown };
    if (parsed.renderer_version !== version) {
      fail('AC6', 'render.js reported renderer_version ' + String(parsed.renderer_version) + ', expected ' + version);
    }
    return await treeHash(path.join(tempSiteRoot, '07-build', 'dist'), []);
  } finally {
    fs.rmSync(requestPath, { force: true });
  }
}

async function stageRendererStability(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const recordPath = path.join(paths.artifactRoot, 'site-2', '07-build', 'build-record.json');
  const record = JSON.parse(fs.readFileSync(recordPath, 'utf8')) as { renderer_version?: unknown };
  const version = typeof record.renderer_version === 'string' ? record.renderer_version : '';
  if (version === '') fail('AC6', 'site-2 build record has no renderer_version');

  // Temp input copy: site-2's inputs plus one appended page and one image
  // slot (D7: mkdtemp only; never the consumer's site roots).
  const tempRoot = fs.mkdtempSync(path.join(ctx.evidenceDir, 'render-temp-'));
  const tempSiteRoot = path.join(tempRoot, 'site-2');
  fs.cpSync(path.join(paths.artifactRoot, 'site-2'), tempSiteRoot, { recursive: true });
  const sitemapPath = path.join(tempSiteRoot, '03-ia', 'sitemap.json');
  const sitemap = JSON.parse(fs.readFileSync(sitemapPath, 'utf8')) as { pages: Record<string, unknown>[] };
  sitemap.pages.push({
    url_path: '/replay-appended',
    slug: 'replay-appended',
    page_kind: 'article',
    display_title: 'Replay appended page',
    subject: 'renderer stability probe',
  });
  writeJson(sitemapPath, sitemap);
  const slotPath = path.join(tempSiteRoot, '06-images', 'slot-plan.json');
  if (fs.existsSync(slotPath)) {
    const slots = JSON.parse(fs.readFileSync(slotPath, 'utf8')) as { slots?: unknown[] };
    slots.slots = [...(slots.slots ?? []), { slot_id: 'replay-appended-hero', page_slug: 'replay-appended', kind: 'hero' }];
    writeJson(slotPath, slots);
  }
  const seed = (JSON.parse(fs.readFileSync(sitemapPath, 'utf8')) as { seed?: string }).seed ?? 'site-2';
  const site2Domain = ledgerSite(ctx, 'site-2').domain;
  if (site2Domain === null) fail('AC6', 'site-2 ledger domain missing');
  const siteUrl = 'https://' + site2Domain.name.replace(/^https?:\/\//, '');

  const before = await checkpoint(ctx, 'before-renderer-stability', []);
  const hashA = await renderFrozenDist(ctx, version, tempSiteRoot, 'site-2', siteUrl, seed);

  // Current-code mutation, consumer checkout only: one template, the token
  // generator and the image bootstrap each get a byte-level bump.
  const templates = consumerFiles(ctx, '.claude/skills/dev-render-satellite/templates', '.ts')
    .concat(consumerFiles(ctx, '.claude/skills/dev-render-satellite/templates', '.js'));
  if (templates.length === 0) fail('AC6', 'no current renderer templates to mutate under consumer');
  bumpFile(templates[0], '/* u4-renderer-stability */');
  const tokenFiles = consumerFiles(ctx, '.claude/skills/design-create-design-system/scripts', '.ts')
    .filter((file) => /token/i.test(file));
  if (tokenFiles.length === 0) fail('AC6', 'no token generator found to mutate under consumer');
  bumpFile(tokenFiles[0], '// u4-renderer-stability');
  const imageFiles = consumerFiles(ctx, '.claude/skills/design-bootstrap-image-slots/scripts', '.mjs')
    .concat(consumerFiles(ctx, '.claude/skills/design-bootstrap-image-slots/scripts', '.ts'));
  if (imageFiles.length === 0) fail('AC6', 'no image bootstrap found to mutate under consumer');
  bumpFile(imageFiles[0], '// u4-renderer-stability');

  const hashB = await renderFrozenDist(ctx, version, tempSiteRoot, 'site-2', siteUrl, seed);
  if (hashA !== hashB) {
    fail('AC6', 'frozen renderers/' + version + ' dist hash changed after current-code edits: ' + hashA + ' -> ' + hashB);
  }
  const after = await checkpoint(ctx, 'after-renderer-stability', []);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) fail('AC3', 'renderer-stability touched site state: ' + peerViolations.join('; '));

  for (const siteId of ['site-1', 'site-2']) {
    const siteRecord = JSON.parse(fs.readFileSync(path.join(paths.artifactRoot, siteId, '07-build', 'build-record.json'), 'utf8')) as { renderer_version?: unknown };
    if (siteRecord.renderer_version !== version) {
      fail('AC6', siteId + ' cycle-2 build record renderer_version ' + String(siteRecord.renderer_version) + ', expected recorded ' + version);
    }
  }
  addCriterion(ctx.receipt, 'AC6', 'renderers/' + version + '/render.js on temp copy: dist ' + hashA + ' before == after current template/token/image-bootstrap edits; site-1+site-2 cycle-2 build records keep renderer_version ' + version + '; checkpoints before/after-renderer-stability.json');
}

// ---------------------------------------------------------------------------
// C4 (AC7): reject site-2 at the cycle-2 gate, restore, re-enter review-prep,
// approve from recorded intent, site-1 deploys and closes.
// ---------------------------------------------------------------------------

async function stageRejectCycle2(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const phase = readWorkspacePhase(paths);
  if (phase.phase !== 'network-human-gate') {
    fail('AC7', 'cycle-2 run did not stop at network-human-gate (state says ' + phase.phase + ')');
  }
  const intended = affectedIds(ctx);
  const before = await checkpoint(ctx, 'before-reject-cycle-2', intended);
  const beforeSite2 = before.checkpoint.sites.find((site) => site.site_id === 'site-2');
  const baselineTree = (await loadCheckpointRun(ctx.evidenceDir, 'after-cycle-1-deploy')).checkpoint.sites.find((site) => site.site_id === 'site-2')?.tree_hash
    ?? (await loadCheckpointRun(ctx.evidenceDir, 'before-cycle-2-cadence')).checkpoint.sites.find((site) => site.site_id === 'site-2')?.tree_hash
    ?? null;

  const reject = spawnBun(ctx, [REJECT_GATE, ctx.networkId, 'operator reject: scope to site-1', 'site-2']);
  if (reject.code !== 0) fail('AC7', 'reject resolve-gate exited ' + reject.code + ': ' + reject.stderr.slice(0, 800));
  const receiptLine = reject.stdout.trim().split('\n').pop() ?? '';
  const receipt = JSON.parse(receiptLine) as { discarded?: string[]; halted?: string[]; reenter?: string | null };
  if (stableJsonForHash((receipt.discarded ?? []) as never) !== stableJsonForHash(['site-2'] as never)) {
    fail('AC7', 'reject discarded ' + JSON.stringify(receipt.discarded) + ', expected ["site-2"]');
  }
  if (receipt.reenter !== 'review-prep') fail('AC7', 'reject reenter ' + JSON.stringify(receipt.reenter) + ', expected "review-prep"');

  const after = await checkpoint(ctx, 'after-reject-cycle-2', intended);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) fail('AC3', 'reject touched out-of-set sites: ' + peerViolations.join('; '));
  const site2After = after.checkpoint.sites.find((site) => site.site_id === 'site-2');
  if (baselineTree !== null && site2After?.tree_hash !== baselineTree) {
    fail('AC7', 'site-2 restored tree ' + String(site2After?.tree_hash) + ' != cycle-1 snapshot ' + baselineTree);
  }
  if (stableJsonForHash(site2After?.maintenance as never) !== stableJsonForHash(beforeSite2?.maintenance as never)) {
    fail('AC7', 'site-2 maintenance changed across reject');
  }
  const site2Ledger = ledgerSite(ctx, 'site-2');
  if (site2Ledger.current_state !== 'live') fail('AC7', 'site-2 ledger state ' + site2Ledger.current_state + ', expected live');
  const cycles = (readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const cycle2 = cycles[cycles.length - 1];
  if (cycle2 === undefined) fail('AC7', 'no update_cycles entries after reject');
  const site2Entry = cycle2.sites.find((site) => site.site_id === 'site-2');
  if (site2Entry?.state !== 'discarded') fail('AC7', 'site-2 cycle entry ' + String(site2Entry?.state) + ', expected discarded');
  const restoredCapture = sha256File(path.join(paths.artifactRoot, 'site-2', '08-review', 'capture', 'manifest.json'));

  // Re-enter as the receipt says, then drive review-prep -> gate.
  enterBlueprint(ctx, 'review-prep');
  const beforeReentry = await checkpoint(ctx, 'before-reentered-run', affectedIds(ctx));
  await updateRunToGate(ctx, 'c2re', { atPhase: 'review-prep' });
  const afterReentry = await checkpoint(ctx, 'after-reentered-run', affectedIds(ctx));
  const reentryViolations = compareCheckpoints(beforeReentry, afterReentry, 'operation');
  if (reentryViolations.length > 0) fail('AC3', 're-entered run touched out-of-set sites: ' + reentryViolations.join('; '));

  const envelope = JSON.parse(fs.readFileSync(path.join(paths.artifactRoot, '08-review', 'repairs.json'), 'utf8')) as {
    p2_coverage?: { sites: string[]; covered_by: string }[];
    review_results?: { site_id: string; capture_manifest_hash: string }[];
  };
  const coversSite2 = (envelope.p2_coverage ?? []).some((pair) => pair.sites.includes('site-2'));
  const result2 = (envelope.review_results ?? []).find((result) => result.site_id === 'site-2');
  if (!coversSite2) fail('AC7', 're-entered envelope p2_coverage never names site-2');
  if (result2 === undefined || result2.capture_manifest_hash !== restoredCapture) {
    fail('AC7', 'site-2 review_result capture_manifest_hash ' + String(result2?.capture_manifest_hash) + ' != restored ' + restoredCapture);
  }

  runScript(ctx, APPROVE_GATE, ['--from-recorded-intent', ctx.networkId], 'admin-satellite-approve --from-recorded-intent');
  const afterGate = readWorkspacePhase(paths);
  if (afterGate.phase !== 'per-site-domain-purchase') {
    fail('AC7', 'intent approve did not advance to per-site-domain-purchase (state says ' + afterGate.phase + ')');
  }
  const deploySites = affectedIds(ctx);
  const beforeDeploy = await checkpoint(ctx, 'before-cycle-2-deploy', deploySites);
  await updateRunAfterApprove(ctx, 'c2');
  const afterDeploy = await checkpoint(ctx, 'after-cycle-2-deploy', deploySites);
  const deployViolations = compareCheckpoints(beforeDeploy, afterDeploy, 'operation');
  if (deployViolations.length > 0) fail('AC3', 'cycle-2 deploy touched out-of-set sites: ' + deployViolations.join('; '));

  const site1 = ledgerSite(ctx, 'site-1');
  if (site1.current_state !== 'live') fail('AC7', 'site-1 state ' + site1.current_state + ', expected live');
  const site1Entry = cycle2?.sites.find((site) => site.site_id === 'site-1');
  const site1Now = cycleSiteEntry(ctx, cycle2.cycle_id, 'site-1', 'AC7');
  if (site1Now.state !== 'deployed') fail('AC7', 'site-1 cycle entry ' + (site1Entry?.state ?? 'missing') + ', expected deployed');
  const cycleNow = ((readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [])
    .find((cycle) => cycle.cycle_id === cycle2.cycle_id);
  if ((cycleNow?.gate_intent ?? null) !== null) fail('AC7', 'gate_intent not consumed after --from-recorded-intent deploy');
  addCriterion(ctx.receipt, 'AC7', 'reject discarded site-2 (tree restored to ' + String(baselineTree).slice(0, 12) + ', maintenance equal, ledger live, cycle entry discarded); reenter review-prep; re-entered envelope p2_coverage covers site-2 with restored capture ' + restoredCapture.slice(0, 12) + '; --from-recorded-intent approved; site-1 deployed. Checkpoints before/after-{reject-cycle-2,reentered-run,cycle-2-deploy}.json');
}

// ---------------------------------------------------------------------------
// C5 (AC8): offline reconciliation through setOfflineControls only.
// ---------------------------------------------------------------------------

async function stageReconcileDeploys(ctx: ReplayCtx): Promise<void> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cycleId = await runCadence(ctx, 'cycle-3', 'AC8',
    { verbatimSite: 'site-1', remapSites: ['site-2'], emptyFor: ['site-3'] },
    ['site-1', 'site-2']);
  const intended = affectedIds(ctx);
  const before = await checkpoint(ctx, 'before-cycle-3-run', intended);
  await updateRunToGate(ctx, 'c3');
  const after = await checkpoint(ctx, 'after-cycle-3-run', intended);
  const peerViolations = compareCheckpoints(before, after, 'operation');
  if (peerViolations.length > 0) fail('AC3', 'cycle-3 run touched out-of-set sites: ' + peerViolations.join('; '));

  runScript(ctx, APPROVE_GATE, [ctx.networkId], 'admin-satellite-approve');
  const afterGate = readWorkspacePhase(paths);
  if (afterGate.phase !== 'per-site-domain-purchase') {
    fail('AC8', 'approve did not advance to per-site-domain-purchase (state says ' + afterGate.phase + ')');
  }
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as SatelliteNetworkConfig;
  await runSessionPhase(ctx, paths, {
    phaseName: 'per-site-domain-purchase',
    skill: PURCHASE_SKILL,
    handoffId: 'replay-domain-purchase-c3',
    objective: 'Run the per-network route for network ' + ctx.networkId + ' (update cycle c3): adopt each planned existing-mode domain (no registration POST, no spend).',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
    },
    verifiedInputs: ['network_config_path', 'ledger_path'],
    outputs: {
      log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'domain-purchase-c3.log.json')),
    },
    nextPhase: 'network-deploy',
  });

  // Attempt 1: kill after site-1's versions deploy; the wrangler stub kills
  // its parent (this driver-spawned run-network.ts), leaving deploying+pending.
  const baseControls = offlineControls(config);
  await setOfflineControls(ctx.seam, { ...baseControls, kill_parent_after: 'versions deploy' });
  const killed = runNetworkDeployScript(ctx, 'c3-killed');
  if (killed.code === 0) fail('AC8', 'killed deploy run exited 0; expected kill_parent_after to terminate it');
  const pending1 = deployPending(ctx, 'site-1');
  if (pending1 === null) fail('AC8', 'site-1 deploy_pending.json missing after kill');
  if (ledgerSite(ctx, 'site-1').current_state !== 'deploying') {
    fail('AC8', 'site-1 state ' + ledgerSite(ctx, 'site-1').current_state + ', expected deploying after kill');
  }
  const workersBefore = await readOfflineWorkers(ctx.seam);
  const worker1Before = offlineWorker('site-1', workersBefore, ctx.networkId);

  // Attempt 2: normal controls for site-1's reconcile; site-2's first liveness
  // read after activation answers 503, leaving site-2 deploying+pending too.
  const liveness503 = { ...baseControls.liveness };
  const site2Ledger = ledgerSite(ctx, 'site-2');
  if (site2Ledger.domain === null) fail('AC8', 'site-2 ledger domain missing');
  liveness503[site2Ledger.domain.name] = { status: 503, html: '<html><body>unavailable</body></html>' };
  await setOfflineControls(ctx.seam, { liveness: liveness503, kill_parent_after: null });
  const failed503 = runNetworkDeployScript(ctx, 'c3-liveness503');
  if (failed503.code === 0) fail('AC8', '503 deploy run exited 0; expected NETWORK_INCOMPLETE');
  if (deployPending(ctx, 'site-2') === null) fail('AC8', 'site-2 deploy_pending.json missing after 503');
  if (deployPending(ctx, 'site-1') !== null) fail('AC8', 'site-1 deploy_pending.json still present after reconcile');
  if (ledgerSite(ctx, 'site-1').current_state !== 'live') {
    fail('AC8', 'site-1 state ' + ledgerSite(ctx, 'site-1').current_state + ', expected live after reconcile');
  }
  const workersAfter = await readOfflineWorkers(ctx.seam);
  const worker1After = offlineWorker('site-1', workersAfter, ctx.networkId);
  if (stableJsonForHash(worker1After.versions as never) !== stableJsonForHash(worker1Before.versions as never)
    || stableJsonForHash(worker1After.deployments as never) !== stableJsonForHash(worker1Before.deployments as never)) {
    fail('AC8', 'site-1 worker versions/deployments changed across reconcile rerun: ' + JSON.stringify(worker1After));
  }
  const tagged = worker1After.versions.filter((version) => version.tag === (pending1 as { attempt_id?: unknown }).attempt_id);
  if (tagged.length !== 1) fail('AC8', 'site-1 tagged attempt version ' + tagged.length + ', expected 1');
  const active = worker1After.deployments[worker1After.deployments.length - 1];
  if (active?.version_id !== tagged[0].id) fail('AC8', 'site-1 active deployment ' + String(active?.version_id) + ' != tagged attempt ' + tagged[0].id);

  // Attempt 3: 200 liveness completes site-2's reconcile; cycle closes.
  await setOfflineControls(ctx.seam, baseControls);
  const completed = runNetworkDeployScript(ctx, 'c3-complete');
  if (completed.code !== 0) fail('AC8', 'final reconcile run exited ' + completed.code + ': ' + completed.stderr.slice(0, 800));
  // The deploy phase itself still sits open in workspace state; the same
  // session drive the other cycles used closes it (U3's flow, not a new one).
  const deployHandoff = networkDeployHandoff(ctx, 'c3');
  await runSessionPhase(ctx, paths, {
    phaseName: 'network-deploy',
    skill: DEPLOY_SKILL,
    handoffId: 'replay-network-deploy-c3',
    objective: 'Run deploy_mode satellite-network for network ' + ctx.networkId + ' (update cycle c3): scripts/run-network.ts reconciles pending attempts, then deploys each domain-ready affected site and renders the final STATUS.',
    inputs: deployHandoff.inputs,
    verifiedInputs: ['network_config_path', 'ledger_path', 'network_root'],
    outputs: deployHandoff.outputs,
    nextPhase: null,
  });
  const afterReconcile = await checkpoint(ctx, 'after-cycle-3-deploy', intended);
  const reconcileViolations = compareCheckpoints(before, afterReconcile, 'operation');
  if (reconcileViolations.length > 0) fail('AC3', 'cycle-3 deploy touched out-of-set sites: ' + reconcileViolations.join('; '));
  if (deployPending(ctx, 'site-2') !== null) fail('AC8', 'site-2 deploy_pending.json left behind');
  if (ledgerSite(ctx, 'site-2').current_state !== 'live') fail('AC8', 'site-2 state ' + ledgerSite(ctx, 'site-2').current_state + ', expected live');
  const site1Closed = cycleSiteEntry(ctx, cycleId, 'site-1', 'AC8');
  const site2Closed = cycleSiteEntry(ctx, cycleId, 'site-2', 'AC8');
  if (site1Closed.state !== 'deployed' || site2Closed.state !== 'deployed') {
    fail('AC8', 'cycle-3 entries ' + site1Closed.state + '/' + site2Closed.state + ', expected deployed');
  }
  addCriterion(ctx.receipt, 'AC8', 'kill_parent_after versions deploy left site-1 deploying+deploy_pending.json; rerun found tagged version ' + tagged[0].id + ' active and completed with no second upload/deploy (versions+deployments identical before/after); site-2 503 liveness after activation left pending and rerun with 200 completed; cycle ' + cycleId + ' closed deployed. Checkpoints before/after-cycle-3-run.json, after-cycle-3-deploy.json');
}

// End-of-run assertions (rerun after every later stage lands): the trap
// must be empty and every offline call must have matched.
async function stageFinalChecks(ctx: ReplayCtx): Promise<void> {
  const hits = await readTrapHits(ctx.consumer);
  if (hits.length > 0) {
    fail('AC1', 'fetch trap recorded ' + hits.length + ' api.anthropic.com hit(s): ' + JSON.stringify(hits));
  }
  const calls = await readOfflineCalls(ctx.seam);
  const unmatched = calls.filter((call) => call.unmatched);
  if (unmatched.length > 0) {
    fail('AC1', 'offline seam recorded ' + unmatched.length + ' unmatched call(s): ' + unmatched.map((c) => c.kind + ' ' + c.detail).join('; '));
  }
  addCriterion(ctx.receipt, 'AC1', 'readTrapHits empty; readOfflineCalls ' + calls.length + ' calls, zero unmatched');
  addCriterion(ctx.receipt, 'AC2', 'gate_authorization recorded; gates passed only via real approve/reject scripts; receipt.json');
  addCriterion(ctx.receipt, 'AC10', 'receipt.json names each checked criterion; evidence at ' + ctx.evidenceDir);
  ctx.receipt.status = 'complete';
}

const STAGES: Stage[] = [
  { name: 'setup', run: stageSetup },
  { name: 'seed', run: stageSeed },
  { name: 'first-build', run: stageFirstBuild },
  { name: 'mark-handoff', run: stageMarkHandoff },
  { name: 'cycle-1', run: stageCycle1 },
  { name: 'cycle-2', run: stageCycle2 },
  { name: 'renderer-stability', run: stageRendererStability },
  { name: 'reject-cycle-2', run: stageRejectCycle2 },
  { name: 'reconcile-deploys', run: stageReconcileDeploys },
  { name: 'final-checks', run: stageFinalChecks },
  { name: 'live', run: stageLive },
  { name: 'final-receipt', run: stageFinalReceipt },
];

const STAGE_CRITERIA: Record<string, string> = {
  setup: 'AC1',
  seed: 'AC1',
  'first-build': 'AC1',
  'mark-handoff': 'AC3',
  'cycle-1': 'AC4',
  'cycle-2': 'AC5',
  'renderer-stability': 'AC6',
  'reject-cycle-2': 'AC7',
  'reconcile-deploys': 'AC8',
  'final-checks': 'AC1',
  live: 'AC9',
  'final-receipt': 'AC10',
};

// ---------------------------------------------------------------------------
// Entry: CLI, fresh materialization vs --from-stage resume, receipt write
// ---------------------------------------------------------------------------

async function materialize(evidenceDir: string, hosting: { config: string | null; label: string | null; hostname: string | null }): Promise<RunState> {
  const consumer = await createReplayConsumer(evidenceDir);
  const config = transformedFixtureConfig();
  const seamRoot = path.join(evidenceDir, 'offline-cloudflare');
  const seam = await installOfflineCloudflare(seamRoot, offlineWorld(config), offlineControls(config));
  installBunShim(seam.bin_dir);
  const state: RunState = {
    consumer,
    network_id: null,
    config_path: null,
    seam_root: seamRoot,
    hosting,
  };
  writeRunState(evidenceDir, state);
  return state;
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  const evidenceArg = argValue(args, '--evidence-dir');
  const fromStage = argValue(args, '--from-stage');
  const hostingConfig = argValue(args, '--hosting-config');
  const hostingLabel = argValue(args, '--hosting-label');
  const hostname = argValue(args, '--hostname');
  const known = ['--evidence-dir', '--from-stage', '--hosting-config', '--hosting-label', '--hostname'];
  const unknown = args.filter((a) => a.startsWith('-') && !known.includes(a));
  if (unknown.length > 0) {
    console.error('[run-satellite-update-replay] unknown flag(s): ' + unknown.join(' ') + '\n' + USAGE);
    process.exit(2);
  }
  const valued: Record<string, string | null> = {
    '--evidence-dir': evidenceArg,
    '--from-stage': fromStage,
    '--hosting-config': hostingConfig,
    '--hosting-label': hostingLabel,
    '--hostname': hostname,
  };
  for (const flag of known) {
    if (args.includes(flag) && valued[flag] === null) {
      console.error('[run-satellite-update-replay] ' + flag + ' needs a value\n' + USAGE);
      process.exit(2);
    }
  }

  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  const evidenceDir = path.resolve(evidenceArg ?? path.join(ROOT, '.temp', 'satellite-update-replay', head));

  if (fromStage !== null && !STAGES.some((stage) => stage.name === fromStage)) {
    console.error('[run-satellite-update-replay] AC10: unknown --from-stage "' + fromStage + '"; stages: ' + STAGES.map((s) => s.name).join(', '));
    process.exit(1);
  }

  let state: RunState;
  let receipt: ReplayReceipt;
  if (fromStage === null) {
    state = await materialize(evidenceDir, { config: hostingConfig, label: hostingLabel, hostname });
    receipt = {
      gate_authorization: { kind: 'operator_launched_test_run', started_at: nowIso(), revision: state.consumer.revision },
      criteria: [],
    };
  } else {
    try {
      state = readRunState(evidenceDir);
    } catch (error) {
      console.error('[run-satellite-update-replay] AC10: ' + (error as Error).message);
      process.exit(1);
    }
    if (!fs.existsSync(state.consumer.root)) {
      console.error('[run-satellite-update-replay] AC10: consumer dir missing at ' + state.consumer.root + '; cannot resume');
      process.exit(1);
    }
    const receiptPath = path.join(evidenceDir, 'receipt.json');
    receipt = fs.existsSync(receiptPath)
      ? (JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as ReplayReceipt)
      : {
        gate_authorization: { kind: 'operator_launched_test_run', started_at: nowIso(), revision: state.consumer.revision },
        criteria: [],
      };
    delete receipt.failure;
    delete receipt.status;
  }

  const ctx: ReplayCtx = {
    consumer: state.consumer,
    seam: seamFromState(state),
    evidenceDir,
    receipt,
    networkId: state.network_id ?? '',
    configPath: state.config_path ?? '',
    hosting: state.hosting,
    sessions: [],
    gates: [],
    scriptEnv: 'offline',
  };

  const startIndex = fromStage === null ? 0 : STAGES.findIndex((stage) => stage.name === fromStage);

  // A resume skips the setup stage, so its env wiring runs here instead.
  if (startIndex !== 0) applyEnv(ctx);

  try {
    for (const stage of STAGES.slice(startIndex)) {
      activeStage = stage.name;
      await stage.run(ctx);
      if (ctx.networkId !== '' && (state.network_id !== ctx.networkId || state.config_path !== ctx.configPath)) {
        state.network_id = ctx.networkId;
        state.config_path = ctx.configPath;
        writeRunState(evidenceDir, state);
      }
    }
  } catch (error) {
    const criterion = error instanceof ReplayFailure ? error.criterion : (STAGE_CRITERIA[activeStage] ?? 'AC1');
    const detail = error instanceof ReplayFailure
      ? error.message.replace(/^\[.*?\]\s*/, '')
      : (error as Error).message;
    receipt.criteria.push({ criterion, evidence: 'FAILED stage=' + activeStage + ': ' + detail.slice(0, 1000) });
    receipt.status = 'failed';
    receipt.failure = { criterion, stage: activeStage, detail: detail.slice(0, 1000) };
    writeJson(path.join(evidenceDir, 'receipt.json'), receipt);
    console.error('[run-satellite-update-replay] ' + criterion + ' failure at stage ' + activeStage + ': ' + detail);
    console.error('evidence: ' + evidenceDir);
    process.exit(1);
  }
  writeJson(path.join(evidenceDir, 'receipt.json'), receipt);
  console.log('evidence: ' + evidenceDir);
  console.log('receipt: ' + path.join(evidenceDir, 'receipt.json'));
  console.log('sessions: ' + ctx.sessions.length + ' gates: ' + ctx.gates.length);
}

// ---------------------------------------------------------------------------
// Live step (AC9): a second one-site network on the operator's hostname,
// real wrangler, no offline preload. Runs once per revision; skipped with a
// recorded row when the hosting flags are absent.
// ---------------------------------------------------------------------------

const LIVE_DIR = 'live';
const LIVE_NETWORK_SUFFIX = '-live';
const LIVE_SITE_ID = 'site-1';
const LIVE_RUN_FILE = 'live-run.json';
const LIVE_SKIP_FILE = 'skip.json';
const KILL_SHIM_REL = '.claude/workflow/scripts/fixtures/satellite-update-replay/wrangler-kill-shim';
const LIVE_WRANGLER_CLI = '.claude/workflow/scripts/lib/satellite-live-wrangler.ts';
const WRANGLER_VERSION_REL = '.claude/skills/dev-cf-pages-deploy/data/wrangler-version.txt';
const DEPLOY_PENDING_REL = path.join('09-deploy', 'deploy_pending.json');
const PUBLISH_CADENCE_SKILL = 'admin-satellite-publish-cadence';
const E2E_SCRIPT = 'test:e2e:satellite-update-replay';
const RUN_SCRIPT = 'replay:satellite-update';
const RUNBOOK_REL = '.claude/workspaces/seo/satellite-network/runbook.md';
const EVIDENCE_ROOT_REL = '.temp/satellite-update-replay/';
const MIN_EXPECTED_TEXT = 20;

export type LiveHosting =
  | { kind: 'skip' }
  | { kind: 'live'; config: string; label: string; hostname: string };

// All three flags run the live step, none skips it, a partial set fails AC9.
export function liveHosting(flags: { config: string | null; label: string | null; hostname: string | null }): LiveHosting {
  const given = [flags.config, flags.label, flags.hostname].filter((value) => value !== null).length;
  if (given === 0) return { kind: 'skip' };
  if (flags.config === null || flags.label === null || flags.hostname === null) {
    fail('AC9', 'live step needs all of --hosting-config, --hosting-label and --hostname');
  }
  return { kind: 'live', config: flags.config, label: flags.label, hostname: flags.hostname };
}

export function pathWithout(pathValue: string, dir: string): string {
  return pathValue.split(path.delimiter).filter((entry) => entry !== '' && path.resolve(entry) !== path.resolve(dir)).join(path.delimiter);
}

export function pathWithFirst(dir: string, pathValue: string): string {
  return dir + path.delimiter + pathValue;
}

// Live script-spawn env: the seam bin_dir (wrangler + bun shims) leaves PATH
// and BUN_OPTIONS keeps only the trap preload, so real wrangler and real
// Cloudflare answer. Account values are never set here: deploy's readSecret
// reads the hosting entry's names from the consumer .env that bun loads.
export function liveSpawnEnv(base: Record<string, string | undefined>, consumer: ReplayConsumer, seam: OfflineCloudflare): Record<string, string> {
  const env: Record<string, string> = {};
  for (const [key, value] of Object.entries(base)) {
    if (value !== undefined) env[key] = value;
  }
  for (const key of [OFFLINE_ACCOUNT_ENV, OFFLINE_TOKEN_ENV, 'SATELLITE_REPLAY_SEAM_PRELOAD']) delete env[key];
  env.PATH = pathWithout(base.PATH ?? '', seam.bin_dir);
  env.BUN_OPTIONS = consumer.trap_preload_flag;
  return env;
}

type HostingEntry = NonNullable<NonNullable<SatelliteNetworkConfig['infrastructure']>['cf_hosting_pool']>[number];

export function selectHostingEntry(config: SatelliteNetworkConfig, label: string): HostingEntry {
  const entry = (config.infrastructure?.cf_hosting_pool ?? []).find((candidate) => candidate.cf_hosting_label === label);
  if (entry === undefined) fail('AC9', 'no cf_hosting_pool entry labelled ' + label + ' in --hosting-config');
  if (entry.account_id_env === '' || entry.api_token_env === '') {
    fail('AC9', 'hosting entry ' + label + ' lacks account_id_env/api_token_env names');
  }
  return entry;
}

// The live network: the offline transform (every domain existing) renamed
// to <fixture id>-live, cut to one site on the operator's hostname, with the
// copied hosting entry as its only pool member.
export function liveNetworkConfig(base: SatelliteNetworkConfig, entry: HostingEntry, hostname: string): SatelliteNetworkConfig {
  const liveId = base.network_id + LIVE_NETWORK_SUFFIX;
  const renamed = JSON.parse(JSON.stringify(base).replaceAll(base.network_id, liveId)) as SatelliteNetworkConfig;
  const site = renamed.sites.find((candidate) => candidate.site_id === LIVE_SITE_ID);
  if (site === undefined) fail('AC9', 'fixture config has no ' + LIVE_SITE_ID);
  return {
    ...renamed,
    sites: [{ ...site, domain: { ...site.domain, mode: 'existing', preferred_name: hostname } }],
    infrastructure: { ...(renamed.infrastructure ?? {}), cf_hosting_pool: [{ ...entry }] },
  };
}

export interface PageHtml { route: string; html: string }

// Raw text runs between tags, outside script/style, that the browser's
// textContent reproduces verbatim (no entity, no whitespace run).
function textRuns(html: string): string[] {
  const body = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, '');
  return [...body.matchAll(/>([^<]+)</g)]
    .map((match) => match[1].trim())
    .filter((run) => run.length >= MIN_EXPECTED_TEXT && !run.includes('&') && !/\s{2,}|[\n\t]/.test(run));
}

// The refreshed page for the E2E contract: the first changed route whose
// new text includes a run absent from the pre-cycle page; the longest such
// run is the expected text.
export function refreshedPageContract(hostname: string, before: PageHtml[], after: PageHtml[]): { live_url: string; expected_text: string } {
  const beforeByRoute = new Map(before.map((page) => [page.route, page.html]));
  for (const page of [...after].sort((a, b) => a.route.localeCompare(b.route))) {
    const old = beforeByRoute.get(page.route);
    if (old === page.html) continue;
    const fresh = textRuns(page.html).filter((run) => old === undefined || !old.includes(run));
    if (fresh.length === 0) continue;
    const expected = fresh.reduce((longest, run) => (run.length > longest.length ? run : longest));
    return { live_url: 'https://' + hostname + page.route, expected_text: expected };
  }
  fail('AC9', 'the live cycle changed no page text on ' + hostname);
}

async function readDistPages(siteRoot: string): Promise<PageHtml[]> {
  const dist = path.join(siteRoot, '07-build', 'dist');
  const files = (await listFiles(dist, [])).filter((file) => file.endsWith('.html'));
  return files.map((file) => ({ route: distRoute(dist, file), html: fs.readFileSync(file, 'utf8') }));
}

// Session env is process.env (launchSkillSession inherits it): the given
// PATH applies for the scoped call and the previous PATH returns after.
async function withSessionPath<T>(pathValue: string, run: () => Promise<T>): Promise<T> {
  const saved = process.env.PATH;
  process.env.PATH = pathValue;
  try {
    return await run();
  } finally {
    process.env.PATH = saved;
  }
}

// A live-network failure from reused drive code names AC9, not the
// offline criterion it was written for.
async function asLive(run: () => Promise<void>): Promise<void> {
  try {
    await run();
  } catch (error) {
    if (error instanceof ReplayFailure) fail('AC9', error.message);
    throw error;
  }
}

interface LiveWrangler { args: string[]; code: number; stdout: string; stderr: string }

// Real wrangler through deploy's account path (see satellite-live-wrangler.ts);
// ctx.scriptEnv is 'live', so no seam preload or seam PATH applies.
function liveWrangler(ctx: ReplayCtx, label: string, args: string[]): LiveWrangler {
  const result = spawnBun(ctx, [LIVE_WRANGLER_CLI, ctx.configPath, label, ...args]);
  return { args, code: result.code, stdout: result.stdout, stderr: result.stderr };
}

interface DeployHistory { versions: unknown; deployments: unknown }

function deployHistory(ctx: ReplayCtx, label: string, worker: string): DeployHistory {
  const versions = liveWrangler(ctx, label, ['versions', 'list', '--name', worker, '--json']);
  const deployments = liveWrangler(ctx, label, ['deployments', 'list', '--name', worker, '--json']);
  for (const run of [versions, deployments]) {
    if (run.code !== 0) fail('AC9', 'wrangler ' + run.args.join(' ') + ' exited ' + run.code + ': ' + run.stderr.slice(0, 800));
  }
  return { versions: JSON.parse(versions.stdout) as unknown, deployments: JSON.parse(deployments.stdout) as unknown };
}

function sameJson(left: unknown, right: unknown): boolean {
  return stableJsonForHash(left as never) === stableJsonForHash(right as never);
}

// One cycle on the live network through the operator entry points: the
// cadence command, then satellite-network-v2 entered exactly as its receipt
// prints, driven to the human gate, approved by the real script, adopted,
// then deployed twice: once with the kill shim first on PATH, once plain.
async function runLiveCycle(
  ctx: ReplayCtx,
  hosting: { label: string; worker: string },
  livePath: string,
): Promise<{ before_kill: DeployHistory; after_kill: DeployHistory; after_rerun: DeployHistory }> {
  const paths = consumerPaths(ctx.consumer.root, ctx.networkId);
  const cyclesBefore = ((readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? []).length;
  await launchSkill(ctx, PUBLISH_CADENCE_SKILL, '');
  releaseLease(ctx);
  const cycles = (readLedger(paths)?.update_cycles as UpdateCycle[] | null | undefined) ?? [];
  const opened = cycles.length > cyclesBefore ? cycles[cycles.length - 1] : null;
  if (opened === null || !opened.sites.some((site) => site.state === 'open')) {
    fail('AC9', 'publish cadence opened no cycle with an open site on ' + ctx.networkId);
  }
  enterBlueprint(ctx);
  runInit(ctx, paths);
  advanceOrdinary(ctx, 'foundation-init', 'network-research');
  await runSessionPhase(ctx, paths, {
    phaseName: 'network-research',
    skill: RESEARCH_SKILL,
    handoffId: 'replay-live-network-research',
    objective: 'Replay the recorded search outputs already in output_path through the finalize subroutines for network ' + ctx.networkId + ': run finalize/build-providers-file then finalize/build-pools-file with the handoff inputs and write the execution log. Do not run WebSearch.',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      output_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      min_providers: 8,
      operator_ranking: JSON.parse(fs.readFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), 'utf8')) as unknown,
    },
    verifiedInputs: ['network_config_path', 'output_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network')),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'architecture', RESEARCH_SKILL, today() + '-replay-live-network-research.md')),
    },
    nextPhase: 'network-plan',
  });
  runScript(ctx, PLAN_SCRIPT, ['--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'network-plan');
  advanceOrdinary(ctx, 'network-plan', 'content-prep');
  await runSessionPhase(ctx, paths, {
    phaseName: 'content-prep',
    skill: PREP_SKILL,
    handoffId: 'replay-live-content-prep',
    objective: 'Run the prep route for network ' + ctx.networkId + ': prepare-briefs.ts, then one chrome.json per affected site.',
    inputs: {
      mode: 'prep',
      network_id: ctx.networkId,
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      network_root: paths.networkOut,
      providers_path: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json')),
      banned_token_path: '/' + BANNED_TOKEN_REL,
      universal_voice_bans_path: '/' + UNIVERSAL_BANS_REL,
    },
    verifiedInputs: ['network_config_path', 'network_root', 'providers_path', 'banned_token_path', 'universal_voice_bans_path'],
    outputs: {
      deliverable_dir: repoRel(ctx.consumer.root, paths.artifactRoot),
      log_path: repoRel(ctx.consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, today() + '-replay-live-content-prep.md')),
    },
    nextPhase: 'content-writing',
  });
  await runBatchPhase(ctx, paths, 'content-writing', path.join(paths.controlRoot, 'content-handoffs', 'round-1'), paths.networkOut + '/' + CONTENT_MANIFEST, 'content-finalize');
  runScript(ctx, FINALIZE_SCRIPT, [ctx.networkId], 'content-finalize');
  advanceOrdinary(ctx, 'content-finalize', 'content-verify');
  const reviewDir = path.join(paths.controlRoot, 'content-verify');
  const contentGate = runGatePhase(ctx, paths, {
    networkId: ctx.networkId,
    phaseName: 'content-verify',
    gateSkill: CONTENT_GATE_SKILL,
    gateScript: VERIFY_SCRIPT,
    gateId: 'content-verify-gate-live',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: null,
    receiptRepairsAbs: path.join(reviewDir, 'repairs.accepted.content-verify-gate-live.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(reviewDir, 'content-verify-gate-live.log.json')),
  });
  if (contentGate.repairUnitIds.length !== 0) fail('AC9', 'live content-verify returned repairs: ' + JSON.stringify(contentGate.repairUnitIds));
  ctx.gates.push(gateReceipt(contentGate, true));
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, 'content-verify', '--gate-handoff', contentGate.handoffRel, 'network-photo-gate');
  runScript(ctx, PHOTO_GATE_SCRIPT, ['--network', ctx.networkId, '--reply', 'skip'], 'network-photo-gate');
  advanceOrdinary(ctx, 'network-photo-gate', 'network-build');
  runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--dev-source'], 'network-build dev-source pass');
  const auditEvidenceDir = await writeAuditEvidence(ctx, paths);
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
  runScript(ctx, BUILD_SCRIPT, ['--network', ctx.networkId, '--audit-evidence-dir', auditEvidenceDir], 'network-build');
  advanceOrdinary(ctx, 'network-build', 'review-prep');
  runScript(ctx, REVIEW_PREP_SCRIPT, [ctx.networkId], 'review-prep');
  advanceOrdinary(ctx, 'review-prep', 'network-rendered-review');
  await runBatchPhase(ctx, paths, 'network-rendered-review', path.join(paths.artifactRoot, '08-review', 'handoffs'), paths.networkOut + '/' + REVIEW_MANIFEST, 'network-review-verify');
  const reviewGate = runGatePhase(ctx, paths, {
    networkId: ctx.networkId,
    phaseName: 'network-review-verify',
    gateSkill: REVIEW_GATE_SKILL,
    gateScript: REVIEW_VERIFY_SCRIPT,
    gateId: 'network-review-verify-gate-live',
    scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
    scriptLogRel: repoRel(ctx.consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-live.log.json')),
    receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-live.json'),
    receiptLogRel: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-live.log.json')),
  });
  if (reviewGate.repairUnitIds.length !== 0) fail('AC9', 'live network-review-verify returned repairs: ' + JSON.stringify(reviewGate.repairUnitIds));
  ctx.gates.push(gateReceipt(reviewGate, true));
  clearPendingLogReads(paths.hookStateFile);
  advanceChecked(ctx, 'network-review-verify', '--gate-handoff', reviewGate.handoffRel, 'network-human-gate');
  delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;
  runScript(ctx, APPROVE_GATE, [ctx.networkId], 'admin-satellite-approve');
  await runSessionPhase(ctx, paths, {
    phaseName: 'per-site-domain-purchase',
    skill: PURCHASE_SKILL,
    handoffId: 'replay-live-domain-purchase',
    objective: 'Run the per-network route for network ' + ctx.networkId + ': the site carries an existing-mode domain, so adopt it through prep/adopt-existing-zone (no registration POST, no spend).',
    inputs: {
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
    },
    verifiedInputs: ['network_config_path', 'ledger_path'],
    outputs: { log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'domain-purchase-live.log.json')) },
    nextPhase: 'network-deploy',
  });

  const deployPhase = (attempt: string): Parameters<typeof runSessionPhase>[2] => ({
    phaseName: 'network-deploy',
    skill: DEPLOY_SKILL,
    handoffId: 'replay-live-network-deploy-' + attempt,
    objective: 'Run deploy_mode satellite-network for network ' + ctx.networkId + ': scripts/run-network.ts reconciles pending attempts, then deploys each domain-ready affected site and renders the final STATUS. Run it once; do not retry a failed run.',
    inputs: {
      deploy_mode: 'satellite-network',
      network_config_path: repoRel(ctx.consumer.root, paths.configPath),
      ledger_path: repoRel(ctx.consumer.root, paths.ledgerPath),
      network_root: paths.networkOut,
    },
    verifiedInputs: ['network_config_path', 'ledger_path', 'network_root'],
    outputs: { log_path: repoRel(ctx.consumer.root, path.join(paths.controlRoot, 'logs', 'network-deploy-live-' + attempt + '.log.json')) },
    nextPhase: null,
  });
  const pendingPath = path.join(paths.artifactRoot, LIVE_SITE_ID, DEPLOY_PENDING_REL);
  const beforeKill = deployHistory(ctx, hosting.label, hosting.worker);

  // Forced failure after activation: U1's kill shim is the PATH-first
  // wrangler for this one session and kills run-network once the real
  // `versions deploy` returns 0. chmod 0755 after copy: PATH-spawned shims
  // fail EACCES without it.
  const shimDir = path.join(ctx.evidenceDir, 'kill-shim-bin');
  fs.mkdirSync(shimDir, { recursive: true });
  fs.copyFileSync(path.join(ctx.consumer.root, KILL_SHIM_REL), path.join(shimDir, 'wrangler'));
  fs.chmodSync(path.join(shimDir, 'wrangler'), 0o755);
  await withSessionPath(pathWithFirst(shimDir, livePath), () => runSessionPhase(ctx, paths, deployPhase('killed')));
  if (!fs.existsSync(pendingPath)) fail('AC9', 'kill-shim run left no ' + DEPLOY_PENDING_REL + ' (failure did not land after activation)');
  const afterKill = deployHistory(ctx, hosting.label, hosting.worker);
  if (sameJson(beforeKill.deployments, afterKill.deployments)) fail('AC9', 'kill-shim run activated no deployment on ' + hosting.worker);

  await runSessionPhase(ctx, paths, deployPhase('rerun'));
  if (fs.existsSync(pendingPath)) fail('AC9', 'rerun left ' + DEPLOY_PENDING_REL + ' unreconciled');
  const afterRerun = deployHistory(ctx, hosting.label, hosting.worker);
  if (!sameJson(afterKill.versions, afterRerun.versions)) fail('AC9', 'rerun uploaded a second version to ' + hosting.worker);
  if (!sameJson(afterKill.deployments, afterRerun.deployments)) fail('AC9', 'rerun created a second deployment on ' + hosting.worker);
  const entry = ledgerSiteEntry(readLedger(paths), LIVE_SITE_ID);
  if (entry?.current_state !== 'live') fail('AC9', LIVE_SITE_ID + ' is not live after the rerun (state ' + String(entry?.current_state) + ')');
  return { before_kill: beforeKill, after_kill: afterKill, after_rerun: afterRerun };
}

async function stageLive(ctx: ReplayCtx): Promise<void> {
  const liveDir = path.join(ctx.evidenceDir, LIVE_DIR);
  const hosting = liveHosting(ctx.hosting);
  if (hosting.kind === 'skip') {
    writeJson(path.join(liveDir, LIVE_SKIP_FILE), { skipped: true, reason: 'no --hosting-config/--hosting-label/--hostname', revision: ctx.consumer.revision });
    addCriterion(ctx.receipt, 'AC9', 'SKIPPED: live step needs --hosting-config/--hosting-label/--hostname; ' + LIVE_DIR + '/' + LIVE_SKIP_FILE);
    return;
  }
  const runFile = path.join(liveDir, LIVE_RUN_FILE);
  if (fs.existsSync(runFile)) {
    const prior = JSON.parse(fs.readFileSync(runFile, 'utf8')) as { revision: string; status: string };
    if (prior.revision === ctx.consumer.revision && prior.status === 'complete') {
      addCriterion(ctx.receipt, 'AC9', 'live step already complete for this revision; ' + LIVE_DIR + '/' + LIVE_RUN_FILE);
      return;
    }
  }

  const livePath = pathWithout(process.env.PATH ?? '', ctx.seam.bin_dir);
  const hostingConfig = JSON.parse(fs.readFileSync(path.resolve(hosting.config), 'utf8')) as SatelliteNetworkConfig;
  const liveConfig = liveNetworkConfig(transformedFixtureConfig(), selectHostingEntry(hostingConfig, hosting.label), hosting.hostname);
  const worker = offlineWorld(liveConfig).workers[0].name;

  const required = fs.readFileSync(path.join(ctx.consumer.root, WRANGLER_VERSION_REL), 'utf8').trim();
  const version = Bun.spawnSync(['wrangler', '--version'], { env: { PATH: livePath }, stdout: 'pipe', stderr: 'pipe' });
  const reported = version.stdout.toString();
  if (version.exitCode !== 0 || !reported.includes(required)) {
    fail('AC9', 'real wrangler ' + required + ' not on the live PATH (exit ' + String(version.exitCode) + ': ' + reported.trim().slice(0, 200) + ')');
  }

  const seeded = await seedFixtureNetwork(ctx.consumer, liveConfig);
  writeJson(path.join(liveDir, 'seeded-config.json'), liveConfig);
  const live: ReplayCtx = {
    ...ctx,
    evidenceDir: liveDir,
    receipt: { gate_authorization: ctx.receipt.gate_authorization, criteria: [] },
    networkId: seeded.network_id,
    configPath: seeded.config_path,
    scriptEnv: 'live',
  };
  const record: Record<string, unknown> = {
    revision: ctx.consumer.revision,
    network_id: seeded.network_id,
    hostname: hosting.hostname,
    worker,
    wrangler_version: required,
    status: 'running',
  };
  const siteRoot = path.join(consumerPaths(ctx.consumer.root, seeded.network_id).artifactRoot, LIVE_SITE_ID);
  let body: 'complete' | 'failed' = 'failed';
  try {
    await withSessionPath(livePath, () => asLive(async () => {
      await stageFirstBuild(live);
      const before = await readDistPages(siteRoot);
      record.history = await runLiveCycle(live, { label: hosting.label, worker }, livePath);
      const contract = refreshedPageContract(hosting.hostname, before, await readDistPages(siteRoot));
      const pageJson = path.join(liveDir, 'page.json');
      writeJson(pageJson, contract);
      record.page = contract;
      const e2e = runNpm(live, ['run', E2E_SCRIPT], {
        SATELLITE_UPDATE_REPLAY_EVIDENCE_DIR: liveDir,
        SATELLITE_UPDATE_REPLAY_PAGE_JSON: pageJson,
      });
      writeText(path.join(liveDir, 'e2e.log'), e2e.stdout + '\n' + e2e.stderr);
      record.e2e_exit = e2e.code;
      if (e2e.code !== 0) fail('AC9', E2E_SCRIPT + ' exited ' + e2e.code + '; see ' + LIVE_DIR + '/e2e.log');
      const traceRoot = path.join(liveDir, 'e2e');
      const traces = fs.existsSync(traceRoot)
        ? (await listFiles(traceRoot, [])).filter((file) => path.basename(file) === 'trace.zip')
        : [];
      if (traces.length === 0) fail('AC9', 'no Playwright trace.zip under ' + LIVE_DIR + '/e2e');
      record.traces = traces.map((file) => path.relative(ctx.evidenceDir, file));
    }));
    body = 'complete';
  } finally {
    // Cleanup runs whether or not the body passed; the zone stays the operator's.
    const cleanup = liveWrangler(live, hosting.label, ['delete', '--name', worker]);
    writeJson(path.join(liveDir, 'wrangler-delete.json'), cleanup);
    record.cleanup_exit = cleanup.code;
    record.status = body === 'complete' && cleanup.code === 0 ? 'complete' : 'failed';
    writeJson(runFile, record);
    if (cleanup.code !== 0) fail('AC9', 'wrangler delete --name ' + worker + ' exited ' + cleanup.code + '; see ' + LIVE_DIR + '/wrangler-delete.json');
  }
  addCriterion(ctx.receipt, 'AC9', 'live step on ' + hosting.hostname + ' (worker ' + worker + '): publish, cycle, kill-shim rerun with no second upload/deploy, E2E passed with trace, Worker deleted; ' + LIVE_DIR + '/' + LIVE_RUN_FILE);
}

// ---------------------------------------------------------------------------
// Final receipt (AC10): every criterion AC1-AC11 with its evidence files.
// AC4-AC8 name the files the cycle/reject/reconcile stages write.
// ---------------------------------------------------------------------------

export const FINAL_CRITERIA = ['AC1', 'AC2', 'AC3', 'AC4', 'AC5', 'AC6', 'AC7', 'AC8', 'AC9', 'AC10', 'AC11'];

const RECEIPT_FILE = 'receipt.json';

export const CRITERION_EVIDENCE: Record<string, string[]> = {
  AC1: ['seeded-config.json', 'checkpoints/before-first-build.json', 'checkpoints/after-first-build.json'],
  AC2: [RECEIPT_FILE],
  AC3: ['checkpoints/before-mark-handoff.json', 'checkpoints/after-mark-handoff.json'],
  AC4: ['checkpoints/before-cycle-1-cadence.json', 'checkpoints/after-cycle-1-cadence.json'],
  AC5: ['checkpoints/before-cycle-2-cadence.json', 'checkpoints/after-cycle-2-cadence.json'],
  AC6: ['renderer-stability.json'],
  AC7: ['checkpoints/before-reject.json', 'checkpoints/after-reject.json'],
  AC8: ['reconcile/offline-deploy-history.json'],
  AC9: [LIVE_DIR + '/' + LIVE_RUN_FILE, LIVE_DIR + '/page.json', LIVE_DIR + '/wrangler-delete.json'],
  AC10: ['revision.json', RECEIPT_FILE],
  AC11: ['ac11-typecheck.log', 'ac11-verify.log'],
};

export interface FinalRow { criterion: string; status: 'pass' | 'skipped'; evidence: string[] }

// Each criterion needs a passing stage row and every evidence file present
// (receipt.json is the file being written). The first gap is returned so
// the run exits naming that criterion.
export function finalReceiptRows(
  receipt: ReplayReceipt,
  exists: (rel: string) => boolean,
): { rows: FinalRow[]; failure: { criterion: string; detail: string } | null } {
  const rows: FinalRow[] = [];
  for (const criterion of FINAL_CRITERIA) {
    const stageRows = receipt.criteria.filter((row) => row.criterion === criterion && !row.evidence.startsWith('FAILED'));
    if (stageRows.length === 0) return { rows, failure: { criterion, detail: 'no stage recorded a passing check' } };
    const skipped = stageRows.every((row) => row.evidence.startsWith('SKIPPED'));
    const evidence = skipped ? [LIVE_DIR + '/' + LIVE_SKIP_FILE] : CRITERION_EVIDENCE[criterion];
    const missing = evidence.filter((rel) => rel !== RECEIPT_FILE && !exists(rel));
    if (missing.length > 0) return { rows, failure: { criterion, detail: 'evidence missing: ' + missing.join(', ') } };
    rows.push({ criterion, status: skipped ? 'skipped' : 'pass', evidence });
  }
  return { rows, failure: null };
}

// AC10: the run's revision is the committed HEAD the consumer was built
// from, tracked source is still clean, and the run command plus evidence
// location were committed at that revision.
function assertRevision(ctx: ReplayCtx): void {
  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  if (head !== ctx.consumer.revision || head !== ctx.receipt.gate_authorization.revision) {
    fail('AC10', 'HEAD ' + head + ' differs from the built revision ' + ctx.consumer.revision);
  }
  const dirty = runGit(['status', '--porcelain', '--untracked-files=no'], ROOT);
  if (dirty !== '') fail('AC10', 'tracked source changed after the run was built: ' + dirty.split('\n').join('; '));
  const pkg = runGit(['show', head + ':package.json'], ROOT);
  const runbook = runGit(['show', head + ':' + RUNBOOK_REL], ROOT);
  const missing = [
    pkg.includes('"' + RUN_SCRIPT + '"') ? null : 'package.json ' + RUN_SCRIPT,
    pkg.includes('"' + E2E_SCRIPT + '"') ? null : 'package.json ' + E2E_SCRIPT,
    runbook.includes(RUN_SCRIPT) ? null : 'runbook run command',
    runbook.includes(EVIDENCE_ROOT_REL) ? null : 'runbook evidence location',
  ].filter((item): item is string => item !== null);
  if (missing.length > 0) fail('AC10', 'not committed at ' + head + ': ' + missing.join(', '));
  writeJson(path.join(ctx.evidenceDir, 'revision.json'), { revision: head, clean: true, run_script: RUN_SCRIPT, e2e_script: E2E_SCRIPT, runbook: RUNBOOK_REL });
}

function runAc11(ctx: ReplayCtx, script: string, logName: string): void {
  const result = Bun.spawnSync(['bun', 'run', script], {
    cwd: ROOT,
    env: { ...process.env, PATH: pathWithout(process.env.PATH ?? '', ctx.seam.bin_dir) },
    stdout: 'pipe',
    stderr: 'pipe',
  });
  writeText(path.join(ctx.evidenceDir, logName), result.stdout.toString() + '\n' + result.stderr.toString());
  if (result.exitCode !== 0) fail('AC11', 'bun run ' + script + ' exited ' + String(result.exitCode) + '; see ' + logName);
}

async function stageFinalReceipt(ctx: ReplayCtx): Promise<void> {
  assertRevision(ctx);
  addCriterion(ctx.receipt, 'AC10', 'revision.json: HEAD equals the built revision; run command and evidence location committed');
  runAc11(ctx, 'hooks:typecheck', 'ac11-typecheck.log');
  runAc11(ctx, 'hooks:verify', 'ac11-verify.log');
  addCriterion(ctx.receipt, 'AC11', 'hooks:typecheck and hooks:verify exit 0; ac11-typecheck.log, ac11-verify.log');
  const final = finalReceiptRows(ctx.receipt, (rel) => fs.existsSync(path.join(ctx.evidenceDir, rel)));
  ctx.receipt.final = final.rows;
  if (final.failure !== null) fail(final.failure.criterion, 'final receipt: ' + final.failure.detail);
  ctx.receipt.status = 'complete';
}

if (import.meta.main) {
  main().catch((error) => {
    if (error instanceof DirtyWorktreeError) {
      console.error('[run-satellite-update-replay] ' + error.message);
      process.exit(2);
    }
    console.error('[run-satellite-update-replay] FAILED: ' + ((error instanceof Error ? error.stack : undefined) ?? String(error)));
    process.exit(1);
  });
}
