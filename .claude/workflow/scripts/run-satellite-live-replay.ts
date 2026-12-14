#!/usr/bin/env bun
/**
 * RUN SATELLITE LIVE REPLAY - drives one labelled live run of
 * satellite-network-v2 on the fixture network inside a disposable consumer:
 * enter-blueprint -> foundation-init -> network-research (real session) ->
 * network-plan -> content-prep -> content-writing (one session per batch slot)
 * -> content-finalize -> [plant one faulted sentence in one depth-2 page] ->
 * content-verify (failed gate-1 -> one-page repair batch -> finalize rerun
 * -> gate-2 halted VERIFY_COPY_REVIEW_DUE with no receipt -> write-review-copy
 * re-review -> accepted gate-3) -> network-build -> review-prep ->
 * network-rendered-review
 * (one session per slot) -> network-review-verify -> halt with
 * network-human-gate pending. Invokes the consumer's
 * test:e2e:satellite-live-replay, then writes
 * TraceReceipt<SatelliteReplayExtension> to <evidence>/receipt.json.
 *
 * Usage:
 *   bun run-satellite-live-replay.ts [--evidence-dir <dir>]
 *   bun run-satellite-live-replay.ts --print-plan [--evidence-dir <dir>]
 *   bun run-satellite-live-replay.ts trial --kind measured|probe [--revision <R>]
 *       [--case <id>|--case-file <path>] [--limit-minutes <n>] [--evidence-dir <dir>]
 *   bun run-satellite-live-replay.ts trial --record-snapshot [--evidence-dir <dir>]
 *   bun run-satellite-live-replay.ts --help
 *
 * Default evidence dir: .temp/satellite-live-replay/<HEAD>. Dirty-tree
 * refusal: replay (default) and trial modes (--kind and --record-snapshot)
 * exit 2 when the framework worktree is dirty, because recorded evidence
 * must carry a revision label matching the code; --print-plan records no
 * evidence and does not refuse. Exits 1 on any phase, gate, repair or E2E
 * failure and writes no receipt.
 *
 * --print-plan builds a scratch consumer (git-archive HEAD + bun install,
 * no sessions and no external network) and prints the routed phase table,
 * each session phase's model/effort read live from the consumer SKILL.md
 * frontmatter, the fault target resolved from the deterministically planned
 * sitemap, and the evidence dir.
 *
 * trial (pilot-trials) restores the frozen network-plan snapshot into a
 * consumer at <R>, runs one orchestrator session with the segment guard,
 * and writes run-ledger.jsonl plus trial-receipt.json; see USAGE.
 */

import { writeBatchParent } from './lib/batch-parent';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  assistantUsage,
  launchSkillSession,
  launchSkillSessionAsync,
  type GateRecord,
  type SessionRecord,
  type SkillLaunch,
  type SkillLaunchHandle,
  type TraceReceipt,
} from './lib/session-trace';
import {
  createReplayConsumer,
  seedFixtureNetwork,
  researchFinalizeObjective,
  offlineLedgerInitSpawn,
  readPinnedTier,
  slotGroupMembers,
  readTrapHitsArmed,
  DirtyWorktreeError,
  type ReplayConsumer,
} from './lib/satellite-replay-consumer';
export { readPinnedTier, slotGroupMembers };
import { sampledPageFiles } from '../../skills/test-audit-satellite-network/scripts/audit-core';
import { distRoute } from '../../workspaces/seo/satellite-network/lib/satellite-vocabulary';
import { reviewEnvelopePath } from '../../workspaces/seo/satellite-network/lib/network-paths';
import { serveStatic } from '../../skills/_shared/libraries/static-http.mjs';
import { commandResultAsync } from '../../skills/test-audit-satellite-network/scripts/audit-io';
import { parseBlueprintPhases } from '../../hooks/infrastructure/phase-actor';
import {
  TrialSetupStop,
  checkLogin,
  checkTrialReceipt,
  forkCostCoverage,
  launchOrchestrator,
  orchestratorArgv,
  phaseCompleted,
  readJsonlLines,
  readSnapshotManifest,
  readStatePhase,
  restoreSnapshot,
  trialEnv,
  trialStopReason,
} from './lib/satellite-trial';
import { buildLedger, collectAttempts, countRounds, setupStopLine } from './lib/satellite-trial-ledger';
import { applyPlant, judgeProbe, loadCase, planRoot, type PlantCase, type PlantRecord } from './lib/satellite-trial-cases';

// ---------------------------------------------------------------------------
// Binding shapes (brief-2 section 4; checker and spec consume them verbatim)
// ---------------------------------------------------------------------------

export interface PhaseEvent {
  phase: string;
  event: 'dispatched' | 'completed' | 'failed';
  at: string;
  tool_use_id: string;
}

export interface SatelliteReplayExtension {
  phase_events: PhaseEvent[]; // every dispatched/failed event, repeats included; exactly one completed per phase
  fault: { page_id: string; before_sha256: string; after_sha256: string };
  tracked_bytes: { path: 'package.json' | 'bun.lock'; sha256: string }[];
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

const ROOT = path.resolve(__dirname, '../../..');
const BLUEPRINT = 'satellite-network-v2';
const WORKSPACE = 'seo';
const MUTATION_LINE = 'Our SERP strategy and conversion funnel keep this service visible in search results.';
const ADVANCE_PHASE = '.claude/workflow/scripts/advance-phase.ts';
const ENTER_BLUEPRINT = '.claude/workflow/scripts/enter-blueprint.ts';
const INIT_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/init.ts';
const PLAN_SCRIPT = '.claude/skills/arch-plan-satellite-network/scripts/network-plan.ts';
const PREP_SKILL = 'write-satellite-content';
const REVIEW_SKILL = 'write-review-copy';
const FINALIZE_SCRIPT = '.claude/skills/write-satellite-content/scripts/finalize-network.ts';
const PHOTO_GATE_SCRIPT = '.claude/skills/dev-render-satellite/scripts/photo-gate.ts';
const DESIGN_SKILL = 'design-satellite-homepage';
const DESIGN_PREP_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/design-prep.ts';
const RECORD_DESIGN_SCRIPT = '.claude/skills/design-satellite-homepage/scripts/record-design-step.ts';
const VERIFY_SCRIPT = '.claude/skills/write-satellite-content/scripts/verify-network.ts';
const BUILD_SCRIPT = '.claude/skills/dev-render-satellite/scripts/run-sites.ts';
const REVIEW_PREP_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts';
const REVIEW_VERIFY_SCRIPT = '.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts';
const BATCH_LANE = '.claude/skills/_shared/scripts/batch-lane.ts';
const RELEASE_LEASE_SCRIPT = '.claude/workflow/scripts/release-session-lease.ts';
const HOOK_STATE_MODULE = '.claude/hooks/infrastructure/hook-state.ts';
const E2E_SCRIPT_NAME = 'test:e2e:satellite-live-replay';
const RESEARCH_SKILL = 'arch-discover-providers';
const RESEARCH_ROUTE = 'finalize';
const RESEARCH_SCRIPTS = '.claude/skills/arch-discover-providers/scripts';
const RECORDED_00_REL = '.claude/workspaces/seo/satellite-network/test/fixture-network/00-network';
const PILOT_ABOUT_TITLES_REL = '.claude/workflow/scripts/fixtures/pilot-trials/about-titles-research.json';
const WRITE_BATCH_SKILL = 'write-satellite-batch';
const REVIEW_BATCH_SKILL = 'test-rendered-satellite-batch';
const CONTENT_GATE_SKILL = 'write-satellite-content';
const REVIEW_GATE_SKILL = 'test-audit-satellite-network';
const CONTENT_LOG_DIR = '.spec/writing/logs/' + WRITE_BATCH_SKILL;
const CAPTURE_DIR_REL = path.join('.temp', 'hook-capture');
const BATCH_LAUNCH_CONCURRENCY = 1;
// The agent bind lands in PostToolUse only when the forked worker's Skill
// receipt arrives — after the worker finishes, not at dispatch time — and
// PostToolUse refuses the bind once the worker's lease is gone. The watch
// must therefore outlast the slowest batch worker (up to 8 page units),
// not just dispatch latency.
const DISPATCH_WATCH_TIMEOUT_MS = 30 * 60 * 1000;
const CONTENT_MANIFEST = '_content-manifest.yaml';
const REVIEW_MANIFEST = '08-review/review-manifest.yaml';

const USAGE = [
  'usage: run-satellite-live-replay.ts [--fixture-root <dir>] [--evidence-dir <dir>]',
  '       run-satellite-live-replay.ts --print-plan [--evidence-dir <dir>]',
  '       run-satellite-live-replay.ts trial --kind measured|probe [--revision <R>] [--case <id>|--case-file <path>]',
  '                                      [--limit-minutes <n>] [--evidence-dir <dir>]',
  '       run-satellite-live-replay.ts trial --record-snapshot [--evidence-dir <dir>]',
  '       run-satellite-live-replay.ts --help',
  '',
  'Drives satellite-network-v2 from foundation-init to a pending',
  'network-human-gate inside a disposable consumer built from HEAD, plants one',
  'faulted sentence in one depth-2 page, runs one repair round, invokes the',
  'consumer E2E, and writes <evidence>/receipt.json (label live).',
  '',
  '--fixture-root <dir> seeds the case network from that fixture tree',
  '(control/satellite-network-config.json plus 00-network/ required);',
  'default is the plumbing fixture-network.',
  '',
  'trial runs one claude -p orchestrator session over network-plan to',
  'content-verify in a consumer built from <R> (default HEAD) and restored from',
  'fixtures/pilot-trials/snapshot, then writes run-ledger.jsonl and',
  'trial-receipt.json under a fresh evidence dir (default',
  '.temp/pilot-trials/<sha12>-<kind>-<case|none>-<stamp>-<rand>). The limit',
  'defaults to fixtures/pilot-trials/limits.json and is capped at 90 minutes.',
  'Exits 3 on a trial setup stop, 1 when the receipt is incomplete.',
  'trial --record-snapshot runs the replay prefix at HEAD (through',
  'network-research) and rewrites that snapshot.',
].join('\n');

// Routed prefix per brief-2 section 4 (12 entries; the driver stops with the
// checkpoint phase pending and never enters per-site-domain-purchase).
type PhaseKind = 'script' | 'session' | 'batch' | 'gate' | 'stop';
interface RoutedPhase {
  name: string;
  kind: PhaseKind;
  skill: string;
  describe: string;
}
const PHASES: RoutedPhase[] = [
  { name: 'foundation-init', kind: 'script', skill: 'arch-plan-satellite-network', describe: INIT_SCRIPT },
  { name: 'network-research', kind: 'session', skill: RESEARCH_SKILL, describe: 'Skill session on a blueprint handoff (finalize route)' },
  { name: 'network-plan', kind: 'script', skill: 'arch-plan-satellite-network', describe: PLAN_SCRIPT },
  { name: 'content-prep', kind: 'session', skill: 'write-satellite-content', describe: 'Skill session on a blueprint handoff (prep route: script + chrome.json)' },
  { name: 'content-writing', kind: 'batch', skill: WRITE_BATCH_SKILL, describe: 'one meta-batch-slot-N session per batch-lane create handoff' },
  { name: 'content-finalize', kind: 'script', skill: 'write-satellite-content', describe: FINALIZE_SCRIPT + ' <network_id>' },
  { name: 'content-review', kind: 'session', skill: REVIEW_SKILL, describe: 'Skill session on a blueprint handoff (satellite route): edits bodies, reassembles, refinalizes' },
  { name: 'content-verify', kind: 'gate', skill: CONTENT_GATE_SKILL, describe: VERIFY_SCRIPT + ' <network_id> <gate_handoff>; fault + repair round' },
  { name: 'network-photo-gate', kind: 'script', skill: 'dev-render-satellite', describe: PHOTO_GATE_SCRIPT + ' --network <network_id> --reply skip' },
  { name: 'network-homepage-design', kind: 'batch', skill: DESIGN_SKILL, describe: 'prep script + one network-plan session + one design-satellite-homepage session per site handoff' },
  { name: 'network-build', kind: 'script', skill: 'dev-render-satellite', describe: BUILD_SCRIPT + ' --network <network_id>' },
  { name: 'review-prep', kind: 'script', skill: 'test-audit-satellite-network', describe: REVIEW_PREP_SCRIPT + ' <network_id>' },
  { name: 'network-rendered-review', kind: 'batch', skill: REVIEW_BATCH_SKILL, describe: 'one meta-batch-slot-N session per batch-lane create handoff' },
  { name: 'network-review-verify', kind: 'gate', skill: REVIEW_GATE_SKILL, describe: REVIEW_VERIFY_SCRIPT + ' <gate_handoff>' },
  { name: 'network-human-gate', kind: 'stop', skill: 'manual', describe: 'checkpoint; left pending, never approved or dispatched' },
];

function phaseNamed(name: string): RoutedPhase {
  return PHASES.find((phase) => phase.name === name) ?? fail('no routed phase named ' + name);
}

function fail(message: string): never {
  console.error('[run-satellite-live-replay] ' + message);
  process.exit(1);
}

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

export function repoRel(consumerRoot: string, absPath: string): string {
  return '/' + path.relative(consumerRoot, absPath).split(path.sep).join('/');
}

export interface SpawnResult { code: number; stdout: string; stderr: string }

// The trap preload flag from the consumer lib. Applied ONLY to bun script
// subprocess spawns below: the claude CLI is a bun-compiled binary, so a
// session inheriting BUN_OPTIONS would trap its own subscription API calls.
let bunPreloadFlag = '';

export function spawnBun(argv: string[], cwd: string, extraEnv?: Record<string, string>): SpawnResult {
  const env = { ...process.env, ...extraEnv };
  const result = Bun.spawnSync([process.execPath, ...argv], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: bunPreloadFlag === '' ? env : { ...env, BUN_OPTIONS: bunPreloadFlag },
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

export function runBun(argv: string[], cwd: string, label: string, extraEnv?: Record<string, string>): SpawnResult {
  const result = spawnBun(argv, cwd, extraEnv);
  if (result.code !== 0) {
    throw new Error(label + ' failed (exit ' + result.code + '): ' + result.stderr.slice(0, 2000));
  }
  return result;
}

// The session lease admits one orchestrating session per checkout: every
// launcher owns it alone for its whole life, then releases it so the next
// launcher can take it. Always safe (exit 0 whether held or not).
export function releaseLease(consumerRoot: string): void {
  runBun([RELEASE_LEASE_SCRIPT], consumerRoot, 'release-session-lease');
}

function runNpm(argv: string[], cwd: string, extraEnv: Record<string, string>): SpawnResult {
  const result = Bun.spawnSync(['npm', ...argv], {
    cwd,
    stdout: 'pipe',
    stderr: 'pipe',
    env: { ...process.env, ...extraEnv },
  });
  return { code: result.exitCode ?? -1, stdout: result.stdout.toString(), stderr: result.stderr.toString() };
}

// The consumer env replaces process.env before any launchSkillSession call:
// the stripped names are deleted outright, the rest assigned (brief-1 handoff
// note). BUN_OPTIONS is deleted defensively and the trap flag is kept in
// bunPreloadFlag for spawnBun only (sessions must never inherit it).
export function applyConsumerEnv(consumer: ReplayConsumer): void {
  for (const key of ['ANTHROPIC_API_KEY', 'CLAUDE_PROJECT_DIR', 'TAMDOMA_TEST_SPEC_ROOT', 'CLAUDE_CODE_EFFORT_LEVEL', 'BUN_OPTIONS']) {
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(consumer.env)) {
    process.env[key] = value;
  }
  delete process.env.BUN_OPTIONS;
  bunPreloadFlag = consumer.trap_preload_flag;
}

// ---------------------------------------------------------------------------
// Pins and slot groups: readPinnedTier and slotGroupMembers live in the
// consumer lib; readPinnedTier is re-exported at the import block above.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Consumer runtime paths
// ---------------------------------------------------------------------------

export interface ConsumerPaths {
  specRoot: string;
  wsSpec: string;
  wsOrchestrator: string;
  handoffDir: string;
  hookStateFile: string;
  wsStatePath: string;
  controlRoot: string;
  artifactRoot: string;
  configPath: string;
  networkOut: string;
}

export function consumerPaths(consumerRoot: string, networkId: string): ConsumerPaths {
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
    networkOut: '/seo/satellite-network/' + networkId,
  };
}

// Orchestrator state bootstrap: root state selects the named seo workspace
// (admin-activate-workspace equivalent), workspace state plus handoffs dir
// exist for enter-blueprint, and git automation is disabled so no
// phase-advance commit signal ever fires inside the disposable consumer.
export function bootstrapWorkspaceState(paths: ConsumerPaths): void {
  // .spec/config.md must exist before any session runs: the first hook call
  // copies the whole .spec template when config.md is missing, which would
  // overwrite the workspace selection below (proven by live-replay run 5).
  const nowIso = new Date().toISOString();
  writeText(path.join(paths.specRoot, 'config.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "satellite-live-replay"',
    'last_updated: "' + nowIso + '"',
    'mode: blueprint',
    'blueprint: ' + BLUEPRINT,
    '---',
    '',
    '# Project Config',
    '',
    'Live-replay consumer for the satellite-network-v2 route.',
    '',
  ].join('\n'));
  writeText(path.join(paths.specRoot, 'orchestrator', 'state.md'), [
    '---',
    '_schema_version: "1.0.0"',
    '_created_with: "satellite-live-replay"',
    'last_updated: "' + nowIso + '"',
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

// Read phase + phase_entered_at straight off the workspace state frontmatter;
// the state file is the machinery's own record.
export function readWorkspacePhase(paths: ConsumerPaths): { phase: string; enteredAt: number } {
  const content = fs.readFileSync(paths.wsStatePath, 'utf8');
  const phase = /^phase:\s*(\S+)\s*$/m.exec(content)?.[1];
  const enteredAt = /^phase_entered_at:\s*(\d+)\s*$/m.exec(content)?.[1];
  if (phase === undefined || enteredAt === undefined) {
    throw new Error('workspace state missing phase or phase_entered_at: ' + paths.wsStatePath);
  }
  return { phase, enteredAt: Number(enteredAt) };
}

// ---------------------------------------------------------------------------
// Hook-state writes the driver owns (in-process phases run no Skill lane, so
// the dispatch records advance-phase --gate-handoff binds are written through
// the same seam v2-close-order.test.ts uses: handoff file plus a
// skill_dispatches entry keyed by the normalized handoff path).
// ---------------------------------------------------------------------------

function mergeHookState(hookStateFile: string, merge: (state: Record<string, unknown>) => void): void {
  const state = fs.existsSync(hookStateFile)
    ? (JSON.parse(fs.readFileSync(hookStateFile, 'utf8')) as Record<string, unknown>)
    : {};
  merge(state);
  fs.mkdirSync(path.dirname(hookStateFile), { recursive: true });
  fs.writeFileSync(hookStateFile, JSON.stringify(state, null, 2), 'utf8');
}

function seedGateDispatchRecord(paths: ConsumerPaths, consumerRoot: string, seed: {
  id: string;
  skill: string;
  handoffAbs: string;
  logPathRel: string;
  openedAt: number;
  completedAt: number;
}): void {
  const key = repoRel(consumerRoot, seed.handoffAbs).slice(1); // .spec/... key form
  mergeHookState(paths.hookStateFile, (state) => {
    const records = (state.skill_dispatches ?? {}) as Record<string, unknown>;
    records[key] = {
      session_id: 'live-replay-driver',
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

export function enterBlueprint(consumerRoot: string, networkId: string): void {
  runBun([ENTER_BLUEPRINT, BLUEPRINT, '--bind', 'network_id=' + networkId], consumerRoot, 'enter-blueprint');
}

// Ordinary phases close on their completion via the same advancePhase() the
// posttool hook calls; the driver runs it in a consumer-cwd subprocess so the
// consumer's own hook modules resolve its own .spec state.
export function advanceOrdinary(consumerRoot: string, from: string, to: string): void {
  const code =
    "const m=await import(" + JSON.stringify('file://' + path.join(consumerRoot, HOOK_STATE_MODULE)) + ");" +
    "const r=m.advancePhase();process.stdout.write(JSON.stringify(r));" +
    "if(r.status!=='advanced')process.exit(1);";
  const result = runBun(['-e', code], consumerRoot, 'advancePhase ' + from);
  const lastLine = result.stdout.trim().split('\n').pop() ?? '';
  const parsed = JSON.parse(lastLine) as { status: string; to?: string };
  if (parsed.to !== to) {
    throw new Error('advancePhase ' + from + ' advanced to ' + String(parsed.to) + ', expected ' + to);
  }
}

export function advanceChecked(consumerRoot: string, from: string, flag: '--manifest' | '--gate-handoff', arg: string, to: string): void {
  const result = runBun([ADVANCE_PHASE, '--from', from, flag, arg], consumerRoot, 'advance-phase ' + from);
  const line = result.stdout.trim().split('\n').pop() ?? '';
  if (!line.includes(from + ' -> ' + to)) {
    throw new Error('advance-phase ' + from + ' reported ' + JSON.stringify(line) + ', expected -> ' + to);
  }
}

// ---------------------------------------------------------------------------
// Fault target: first depth-2 page of the first site in config order
// ---------------------------------------------------------------------------

interface FaultTarget {
  page_id: string;
  site_id: string;
  slug: string;
  url_path: string;
  sentence: string;
}

function sitemapPages(artifactRoot: string, siteId: string): { slug: string; url_path: string; depth: number }[] {
  const file = path.join(artifactRoot, siteId, '03-ia', 'sitemap.json');
  if (!fs.existsSync(file)) throw new Error('sitemap missing: ' + file);
  const parsed = JSON.parse(fs.readFileSync(file, 'utf8')) as { pages?: unknown };
  if (!Array.isArray(parsed.pages)) throw new Error('sitemap has no pages array: ' + file);
  return parsed.pages as { slug: string; url_path: string; depth: number }[];
}

function pickFaultTarget(paths: ConsumerPaths): FaultTarget {
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as { sites: { site_id: string }[] };
  for (const site of config.sites) {
    const file = path.join(paths.artifactRoot, site.site_id, '03-ia', 'sitemap.json');
    if (!fs.existsSync(file)) continue;
    const depth2 = sitemapPages(paths.artifactRoot, site.site_id).find((page) => page.depth === 2);
    if (depth2 !== undefined) {
      return { page_id: site.site_id + '/' + depth2.slug, site_id: site.site_id, slug: depth2.slug, url_path: depth2.url_path, sentence: MUTATION_LINE };
    }
  }
  throw new Error('no depth-2 page in any planned sitemap under ' + paths.artifactRoot);
}

// Replace the first sentence of the first body paragraph (skipping
// frontmatter and headings) with the fault sentence. The sentence carries
// framework terms (SERP, conversion funnel) plus a capitalized run
// verify-network.ts flags unknown_proper_noun -> kind paragraphs, so the
// repair worker rewrites the paragraph and the rerun rebinds body_sha256.
function plantFault(paths: ConsumerPaths, target: FaultTarget): { before_sha256: string; after_sha256: string; rel: string } {
  const rel = target.site_id + '/04-content/pages/' + target.slug + '.md';
  const abs = path.join(paths.artifactRoot, rel);
  if (!fs.existsSync(abs)) throw new Error('fault page missing on disk: ' + abs);
  const before = fs.readFileSync(abs, 'utf8');
  const body = before.startsWith('---') ? before.slice(before.indexOf('\n---', 3) + 4) : before;
  const paragraphs = body.split(/\n\s*\n/);
  const index = paragraphs.findIndex((p) => {
    const t = p.trim();
    return t !== '' && !t.startsWith('#') && /[.!?](\s|$)/.test(t);
  });
  if (index === -1) throw new Error('no replaceable sentence found in ' + rel);
  // Insert the fault sentence ahead of the paragraph's first sentence.
  paragraphs[index] = paragraphs[index].replace(/^(\s*)/, '$1' + target.sentence + ' ');
  const mutated = before.slice(0, before.length - body.length) + paragraphs.join('\n\n');
  if (mutated === before) throw new Error('sentence replacement produced no change in ' + rel);
  fs.writeFileSync(abs, mutated);
  return { before_sha256: sha256Text(before), after_sha256: sha256File(abs), rel };
}

// ---------------------------------------------------------------------------
// Sessions
// ---------------------------------------------------------------------------

// Skill-dispatch args carry repo-relative handoff paths WITHOUT a leading
// slash. That is the one form both resolvers accept: the pretool hook joins
// it onto the repo root, and inject-context resolves it against the session
// cwd. A leading slash breaks inject-context for artifact-root handoffs
// (/seo/..., where review-prep writes), and a true absolute path breaks the
// hook (it joins the repo root onto any leading-slash path). Proven by
// rehearsal R3 (both failure modes observed).
export function skillPrompt(skill: string, args: string): string {
  return 'Invoke the Skill tool with skill "' + skill + '" and args "' + args + '". Then stop.';
}

// session-trace reports a blocked dispatch only as a missing posttool
// capture; the hook's reason sits in the session transcript. Append the
// pointer so a schema-invalid handoff does not masquerade as infra failure.
const BLOCKED_DISPATCH_HINT = ' (if a PreToolUse hook blocked the dispatch, its reason is in the session transcript under ~/.claude/projects/)';

export async function launchChecked(launch: SkillLaunch): Promise<SessionRecord> {
  try {
    return await launchSkillSession(launch);
  } catch (error) {
    throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
  }
}

function launchCheckedAsync(launch: SkillLaunch): Promise<SkillLaunchHandle> {
  return launchSkillSessionAsync(launch)
    .then((handle) => ({
      done: handle.done.catch((error: unknown) => {
        throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
      }),
    }))
    .catch((error: unknown) => {
      throw new Error((error as Error).message + BLOCKED_DISPATCH_HINT);
    });
}

// ---------------------------------------------------------------------------
// Batch dispatch handshake: a new pretool-<id> capture names the tool_use_id,
// then the admission record binds its agent_id under the session lease. The
// bind is lease-gated in posttool-skill, so releasing earlier would strand
// the record unfinished and fail the manifest advance; hold the lease until
// the bound record is visible.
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
          continue; // capture mid-write; retry next poll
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
      // The forked Skill response carries the worker's result, so agent_id
      // binds only at worker completion — waiting for it serializes every
      // chunk past the watch deadline. The admission record is the bind the
      // chunk needs (dispatch admitted; the lease can release): match its
      // tool_use_id to the sighted pretool capture.
      if (
        record?.tool_use_id === toolUseId
        || (
          typeof record?.agent_id === 'string'
          && record.agent_id !== ''
          && (record.tool_use_id === undefined || record.tool_use_id === toolUseId)
        )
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

export interface BatchChunkSeams {
  launch: (job: BatchChunkJob) => Promise<SkillLaunchHandle>;
  watchDispatch: (job: BatchChunkJob, watch: BatchDispatchWatch) => Promise<null>;
  release: (consumerRoot: string) => void;
}

// Chunked launching: launches stay sequential inside a chunk with the lease
// released after each dispatch binds, then the chunk settles before the next
// starts. In-order records keep sessions[] in handoff order; a failed chunk
// is joined before its first error throws.
export async function runBatchChunk(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  phaseName: string,
  jobs: BatchChunkJob[],
  seams: BatchChunkSeams = {
    launch: (job) => launchCheckedAsync(job.launch),
    watchDispatch: (_job, watch) => watchDispatchCapture(watch),
    release: releaseLease,
  },
): Promise<SessionRecord[]> {
  const records: SessionRecord[] = [];
  const captureDir = path.join(consumer.root, CAPTURE_DIR_REL);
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
        const handle = await seams.launch(job);
        pending.push(handle.done);
        const outcome: unknown = await Promise.race([
          seams.watchDispatch(job, watch),
          handle.done.then((): string => 'ended', (error: unknown) => error),
        ]);
        if (outcome !== null) {
          throw outcome instanceof Error
            ? outcome
            : new Error(phaseName + ' slot ' + job.slot + ': session ended before its Skill dispatch was captured');
        }
      } catch (error) {
        chunkError = error;
      } finally {
        seams.release(consumer.root); // exit 0 whether held or not
      }
      if (chunkError !== null) break;
    }
    const settled = await Promise.allSettled(pending);
    records.push(...settled.flatMap((result) => result.status === 'fulfilled' ? [result.value] : []));
    if (chunkError !== null) {
      // Carry the settled records so runBatchPhase's recovery pass can read
      // which handoffs already produced a passed dispatch.
      (chunkError as { records?: SessionRecord[] }).records = records;
      throw chunkError;
    }
    for (const result of settled) {
      if (result.status === 'rejected') {
        (result.reason as { records?: SessionRecord[] }).records = records;
        throw result.reason;
      }
    }
  }
  return records;
}

// A dispatch record the phase can close on: completed with outcome passed.
// Anything else (blocked verdicts, unlaunched handoffs with no record at all)
// is retryable once so the lane supersedes its record before advance. Passed
// records live in attempt_records: the hot skill_dispatches entry is deleted
// at completion, so reading only the live table retries finished work.
export function dispatchOutcome(hookStateFile: string, handoffRel: string): { done: boolean; passed: boolean } {
  if (!fs.existsSync(hookStateFile)) {
    return { done: false, passed: false };
  }
  const state = JSON.parse(fs.readFileSync(hookStateFile, 'utf8')) as {
    skill_dispatches?: Record<string, { completed_at?: unknown; completion_outcome?: unknown }>;
    attempt_records?: Record<string, { handoff_path?: unknown; completion_outcome?: unknown }>;
  };
  const record = state.skill_dispatches?.[handoffRel];
  if (record !== undefined && record.completed_at !== undefined) {
    return { done: true, passed: record.completion_outcome === 'passed' };
  }
  const attempts = Object.values(state.attempt_records ?? {}).filter(
    (attempt) => attempt.handoff_path === handoffRel,
  );
  if (attempts.some((attempt) => attempt.completion_outcome === 'passed')) {
    return { done: true, passed: true };
  }
  if (attempts.length === 0) {
    return { done: false, passed: false };
  }
  return { done: true, passed: false };
}

// One recovery pass per batch phase: handoffs without a passed dispatch
// relaunch on the same lanes. A slot-rendered rerun passes the
// verification-gate checker-complaint block through the handoff's declared
// skill (the lane's own re-run path); a rerun that still fails surfaces
// through advanceChecked's manifest refusal, not here.
async function runBatchRecovery(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  phaseName: string,
  jobs: BatchChunkJob[],
  seams?: BatchChunkSeams,
): Promise<SessionRecord[]> {
  const retryJobs = jobs.filter((job) => !dispatchOutcome(paths.hookStateFile, job.handoff_rel).passed);
  if (retryJobs.length === 0) {
    return [];
  }
  return runBatchChunk(consumer, paths, phaseName, retryJobs, seams);
}

// One recovery pass for a judgment session phase: a transient launch failure
// or a blocked/undispatched completion leaves the phase unadvanced, so the
// phase relaunches once on the same prompt. Still unadvanced after the
// second attempt stays loud, the same cap runBatchRecovery applies.
async function runSessionPhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  phaseName: string,
  skill: string,
  launch: SkillLaunch,
  advancedTo: string,
  events: PhaseEvent[],
  sessions: SessionRecord[],
): Promise<void> {
  const { emit, markFailed } = phaseEmitters(events);
  let lastError: unknown = null;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const record = await launchChecked(launch);
      releaseLease(consumer.root);
      sessions.push(record);
      const dispatch = record.dispatches.find((d) => d.skill === skill);
      if (dispatch) {
        emit(phaseName, 'dispatched', dispatch.tool_use_id);
      }
      lastError = null;
    } catch (error) {
      releaseLease(consumer.root);
      lastError = error;
    }
    if (lastError === null && readWorkspacePhase(paths).phase === advancedTo) {
      emit(phaseName, 'completed', 'session:' + phaseName);
      return;
    }
  }
  markFailed(phaseName, 'session:' + phaseName);
  if (lastError !== null) {
    throw lastError;
  }
  throw new Error(phaseName + ' completion did not advance to ' + advancedTo + ' after one recovery pass (state says ' + readWorkspacePhase(paths).phase + ')');
}

// Slot sessions: meta-batch-slot-N renders the worker named in the batch
// handoff. One launcher process per slot (claude -p serializes in-session
// Skill calls) launched in chunks of BATCH_LAUNCH_CONCURRENCY: the session
// lease admits one orchestrating session per checkout, so within a chunk the
// driver launches a slot, waits for its dispatch to bind, releases the lease,
// then launches the next (run 7 refused concurrent launchers at PreToolUse).
async function runBatchPhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  phaseName: string,
  workerSkill: string,
  handoffDirAbs: string,
  manifestRel: string,
  closeTo: string,
  events: PhaseEvent[],
  sessions: SessionRecord[],
  beforeAdvance?: () => void,
  seams?: BatchChunkSeams,
): Promise<void> {
  const handoffFiles = fs.existsSync(handoffDirAbs)
    ? fs.readdirSync(handoffDirAbs).filter((f) => f.endsWith('.json')).sort()
    : [];
  if (handoffFiles.length === 0) {
    throw new Error(phaseName + ': no batch handoffs under ' + handoffDirAbs);
  }
  // Slot choice is keyed to the worker's pin: the pin-mismatch guard refuses
  // a worker dispatched on a differently-pinned slot, so the group matching
  // workerSkill cycles round-robin. Every handoff still runs (live-replay
  // run 8 proved coverage).
  const members = slotGroupMembers(consumer.root, workerSkill);
  const jobs: BatchChunkJob[] = handoffFiles.map((file, i) => {
    const slot = members[i % members.length];
    const pin = readPinnedTier(consumer.root, slot);
    const handoffRel = path.relative(consumer.root, path.join(handoffDirAbs, file));
    return {
      slot,
      handoff_rel: handoffRel,
      launch: { consumer: consumer.root, prompt: skillPrompt(slot, handoffRel), model: pin.model, effort: pin.effort },
    };
  });
  const records: SessionRecord[] = [];
  let firstError: { records?: SessionRecord[] } | null = null;
  try {
    records.push(...(await runBatchChunk(consumer, paths, phaseName, jobs, seams)));
  } catch (error) {
    firstError = error as { records?: SessionRecord[] };
    records.push(...(firstError.records ?? []));
  }
  // Recovery pass: any handoff that did not close with a passed dispatch
  // (blocked verdicts, launches denied before dispatch, chunks aborted by a
  // sibling error) re-runs once on the same slot lanes. A pretool-blocked
  // launch leaves no record, so needsRecovery also covers never-dispatched
  // handoffs; the one-pass cap keeps a genuinely uncompletable phase loud
  // through advanceChecked instead of retrying forever.
  records.push(...(await runBatchRecovery(consumer, paths, phaseName, jobs, seams)));
  const unresolved = jobs.filter((job) => !dispatchOutcome(paths.hookStateFile, job.handoff_rel).passed);
  if (firstError !== null && unresolved.length > 0) {
    throw firstError;
  }
  sessions.push(...records);
  const slotFor = new Map(jobs.map((job) => [job.handoff_rel, job.slot]));
  records.forEach((record) => {
    const dispatch = record.dispatches.find((d) => slotFor.has(d.handoff_path));
    if (!dispatch) {
      throw new Error(phaseName + ': session ' + record.session_id + ' captured no batch dispatch');
    }
    events.push({ phase: phaseName, event: 'dispatched', at: dispatch.dispatched_at, tool_use_id: dispatch.tool_use_id });
  });
  beforeAdvance?.();
  advanceChecked(consumer.root, phaseName, '--manifest', manifestRel, closeTo);
  // Exactly one completed per phase: the per-slot dispatches above stay in
  // sessions[].dispatches, so the completed sequence equals the manifest prefix.
  const lastStopped = records
    .map((record) => record.dispatches.map((d) => d.stopped_at).sort().pop() ?? '')
    .sort()
    .pop() ?? nowIso();
  const lastToolUse = records[records.length - 1].dispatches
    .map((d) => d.tool_use_id)
    .sort()
    .pop() ?? 'batch:' + phaseName;
  events.push({ phase: phaseName, event: 'completed', at: lastStopped, tool_use_id: lastToolUse });
}

// One repair batch inside a gate phase: same slot session path, no advance
// (the gate phase stays open until the rerun gate handoff closes it). The
// slot comes from the repair worker's own pin, read from the handoff skill.
export async function runRepairSession(
  consumer: ReplayConsumer,
  phaseName: string,
  handoffAbs: string,
  events: PhaseEvent[],
  sessions: SessionRecord[],
): Promise<void> {
  const handoffSkill = (JSON.parse(fs.readFileSync(handoffAbs, 'utf8')) as { skill?: unknown }).skill;
  if (typeof handoffSkill !== 'string' || handoffSkill === '') {
    throw new Error(phaseName + ' repair: handoff has no skill: ' + handoffAbs);
  }
  const slot = slotGroupMembers(consumer.root, handoffSkill)[0];
  const pin = readPinnedTier(consumer.root, slot);
  const record = await launchChecked({
    consumer: consumer.root,
    prompt: skillPrompt(slot, path.relative(consumer.root, handoffAbs)),
    model: pin.model,
    effort: pin.effort,
  });
  releaseLease(consumer.root);
  sessions.push(record);
  const dispatch = record.dispatches.find((d) => d.skill === slot);
  if (!dispatch) throw new Error(phaseName + ' repair: no ' + slot + ' dispatch captured');
  // Sub-dispatch of the open gate phase: dispatched only. The phase's single
  // completed lands when the rerun gate closes the phase.
  events.push({ phase: phaseName, event: 'dispatched', at: dispatch.dispatched_at, tool_use_id: dispatch.tool_use_id });
}

interface DesignHandoffDoc {
  id?: string;
  inputs?: { repair?: unknown };
  work?: { items?: { unit_id?: unknown }[] };
}

const readDesignHandoff = (abs: string): DesignHandoffDoc =>
  JSON.parse(fs.readFileSync(abs, 'utf8')) as DesignHandoffDoc;

// One record-design-step call: the script derives step, site, revision and
// the log destination from the handoff itself.
function recordDesignStep(
  consumerRoot: string,
  emit: (phase: string, event: PhaseEvent['event'], toolUseId: string) => void,
  handoffAbs: string,
  toolUseId: string,
): void {
  emit('network-homepage-design', 'dispatched', toolUseId);
  runBun(
    [RECORD_DESIGN_SCRIPT, '--handoff', handoffAbs],
    consumerRoot,
    'record-design-step ' + path.basename(handoffAbs),
  );
}

// The design wave's step records run through runBatchPhase's beforeAdvance so
// they are written while the phase is still open: the close deletes the
// dispatch records elapsed is read from.
// `paths` is positional API surface the replay lane and tests pass; the
// script's own derivation needs nothing from it.
export function recordDesignSteps(
  consumerRoot: string,
  emit: (phase: string, event: string, toolUseId: string) => void,
  paths: ConsumerPaths,
  handoffsDir: string,
  files: string[]
): void {
  for (const file of files) {
    const abs = path.join(handoffsDir, file);
    const doc = readDesignHandoff(abs);
    const site = String(doc.work?.items?.[0]?.unit_id ?? '-');
    recordDesignStep(
      consumerRoot, emit, abs,
      'script:record-design-step:' + site,
    );
  }
}

// network-homepage-design: one staged lane. design-prep runs first and
// re-runs after every settled detour (N1): directions absent it emits only
// the network-plan handoff; directions present it emits site design handoffs
// plus display-copy/photo-gate detours. The plan and display-copy waves go
// through runBatchChunk (a parallelizable phase never auto-advances, so
// runSessionPhase cannot close them); the site wave goes through
// runBatchPhase, which closes the phase on the prep-written manifest. A prep
// run emitting nothing closes the phase by re-entering at network-build.
// runBatchPhase scans the whole handoffs dir, so the dispatched plan handoff
// moves aside to keep the wave-B file list site-only (N2).
export async function runDesignPhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  networkId: string,
  events: PhaseEvent[],
  sessions: SessionRecord[],
  seams?: BatchChunkSeams,
): Promise<void> {
  const { emit } = phaseEmitters(events);
  const net00 = path.join(paths.artifactRoot, '00-network');
  const handoffsDir = path.join(net00, 'homepage-design-handoffs');
  const displayCopyDir = path.join(net00, 'display-copy-handoffs');

  const config: { sites: { site_id: string }[] } = JSON.parse(fs.readFileSync(paths.configPath, 'utf8'));
  const hasDesign: boolean = config.sites.some((site) => fs.existsSync(path.join(paths.artifactRoot, site.site_id, '05-design-system/site-design/manifest.json')));
  const requestPath: string = path.join(net00, 'homepage-design-request.json');
  const request: { operator_named_sites: string[] } = fs.existsSync(requestPath)
    ? JSON.parse(fs.readFileSync(requestPath, 'utf8'))
    : { operator_named_sites: [] };
  if (!hasDesign && request.operator_named_sites.length === 0) {
    emit('network-homepage-design', 'dispatched', 'script:network-homepage-design:enter-build');
    runBun([ENTER_BLUEPRINT, BLUEPRINT, '--bind', 'network_id=' + networkId, '--at', 'network-build'], consumer.root, 'enter-blueprint --at network-build');
    emit('network-homepage-design', 'completed', 'script:network-homepage-design:enter-build');
    return;
  }

  interface DesignPrep {
    needs_display_copy: string[];
    needs_photo_gate: string[];
    design_handoffs: string[];
    network_plan_handoff: string | null;
    display_copy_handoffs: string[];
  }
  const readPrep = (): DesignPrep =>
    JSON.parse(fs.readFileSync(path.join(net00, 'homepage-design-prep.json'), 'utf8')) as DesignPrep;
  const runPrep = (runId: string): DesignPrep => {
    emit('network-homepage-design', 'dispatched', 'script:network-homepage-design:' + runId);
    runBun([DESIGN_PREP_SCRIPT, networkId], consumer.root, 'network-homepage-design prep ' + runId);
    return readPrep();
  };
  const recordStep = (handoffAbs: string, toolUseId: string): void => {
    recordDesignStep(consumer.root, emit, handoffAbs, toolUseId);
  };
  const jobFor = (workerSkill: string, slot: string, handoffAbs: string): BatchChunkJob => ({
    slot,
    handoff_rel: path.relative(consumer.root, handoffAbs),
    launch: {
      consumer: consumer.root,
      prompt: skillPrompt(slot, path.relative(consumer.root, handoffAbs)),
      ...readPinnedTier(consumer.root, slot),
    },
  });
  // One settle+recovery+events wave, mirroring runBatchPhase minus the
  // manifest close (plan and display-copy waves precede the site wave).
  const runWave = async (jobs: BatchChunkJob[]): Promise<void> => {
    const records: SessionRecord[] = [];
    let firstError: { records?: SessionRecord[] } | null = null;
    try {
      records.push(...(await runBatchChunk(consumer, paths, 'network-homepage-design', jobs, seams)));
    } catch (error) {
      firstError = error as { records?: SessionRecord[] };
      records.push(...(firstError.records ?? []));
    }
    records.push(...(await runBatchRecovery(consumer, paths, 'network-homepage-design', jobs, seams)));
    const unresolved = jobs.filter((job) => !dispatchOutcome(paths.hookStateFile, job.handoff_rel).passed);
    if (firstError !== null && unresolved.length > 0) {
      throw firstError;
    }
    sessions.push(...records);
    const slotFor = new Map(jobs.map((job) => [job.handoff_rel, job.slot]));
    records.forEach((record) => {
      const dispatch = record.dispatches.find((d) => slotFor.has(d.handoff_path));
      if (!dispatch) {
        throw new Error('network-homepage-design: session ' + record.session_id + ' captured no batch dispatch');
      }
      events.push({ phase: 'network-homepage-design', event: 'dispatched', at: dispatch.dispatched_at, tool_use_id: dispatch.tool_use_id });
    });
  };

  const designSlots = slotGroupMembers(consumer.root, DESIGN_SKILL);
  const displayCopySlots = slotGroupMembers(consumer.root, PREP_SKILL);
  const photoGated = new Set<string>();
  let prepRun = 0;
  for (;;) {
    prepRun += 1;
    const prep = runPrep('run' + String(prepRun));
    const photoSites = prep.needs_photo_gate.filter((siteId) => !photoGated.has(siteId));
    const nothingEmitted = prep.network_plan_handoff === null
      && prep.design_handoffs.length === 0
      && prep.display_copy_handoffs.length === 0
      && photoSites.length === 0;
    if (nothingEmitted) {
      // Zero-work entry (D3): a parallelizable phase cannot close on a
      // manifest with no units, so the lane re-enters at network-build.
      emit('network-homepage-design', 'dispatched', 'script:network-homepage-design:enter-build');
      runBun([ENTER_BLUEPRINT, BLUEPRINT, '--bind', 'network_id=' + networkId, '--at', 'network-build'], consumer.root, 'enter-blueprint --at network-build');
      emit('network-homepage-design', 'completed', 'script:network-homepage-design:enter-build');
      return;
    }

    if (prep.network_plan_handoff !== null) {
      const planAbs = path.join(handoffsDir, prep.network_plan_handoff);
      await runWave([jobFor(DESIGN_SKILL, designSlots[0], planAbs)]);
      recordStep(planAbs, 'script:record-design-step:plan');
      // Keep wave B's dir scan site-only: prep never rewrites an emitted
      // handoff, so the settled plan file moves aside instead of deleting.
      const parkedDir = path.join(net00, 'homepage-design-handoffs-dispatched');
      fs.mkdirSync(parkedDir, { recursive: true });
      fs.renameSync(planAbs, path.join(parkedDir, prep.network_plan_handoff));
    }
    if (prep.display_copy_handoffs.length > 0) {
      const copyAbsList = prep.display_copy_handoffs.map((file) => path.join(displayCopyDir, file));
      await runWave(copyAbsList.map((abs, i) => jobFor(PREP_SKILL, displayCopySlots[i % displayCopySlots.length], abs)));
      for (const abs of copyAbsList) {
        const site = String(readDesignHandoff(abs).work?.items?.[0]?.unit_id ?? '-');
        recordStep(abs, 'script:record-design-step:display-copy:' + site);
      }
    }
    if (photoSites.length > 0) {
      emit('network-homepage-design', 'dispatched', 'script:network-photo-gate:design');
      runBun([PHOTO_GATE_SCRIPT, '--network', networkId, '--sites', photoSites.join(','), '--reply', 'skip'], consumer.root, 'network-photo-gate design detour');
      for (const siteId of photoSites) photoGated.add(siteId);
    }
    if (prep.design_handoffs.length > 0) {
      await runBatchPhase(
        consumer,
        paths,
        'network-homepage-design',
        DESIGN_SKILL,
        handoffsDir,
        paths.networkOut + '/00-network/homepage-design-manifest.yaml',
        'network-build',
        events,
        sessions,
        () => recordDesignSteps(consumer.root, (p, e, t) => emit(p, e as PhaseEvent['event'], t), paths, handoffsDir, prep.design_handoffs),
        seams,
      );
      return;
    }
    // Detours only this run: loop so the next prep sees their outputs.
  }
}

// ---------------------------------------------------------------------------
// Gate runs: in-process gate script + seeded completion record for
// advance-phase --gate-handoff.
// ---------------------------------------------------------------------------

export interface GateRun {
  id: string;
  handoffRel: string;
  handoffAbs: string;
  repairsPath: string;
  scriptRepairsAbs: string;
  logRel: string;
  toolUseId: string;
  repairUnitIds: string[];
}

// The halt outcome carries no receipt: a halted gate writes no repairs file,
// so no stable copy, no log stamp and no seeded completion record exist for it.
export interface HaltedGateRun {
  id: string;
  toolUseId: string;
  halted: true;
  output: string;
}

interface GatePhaseInput {
  networkId: string;
  phaseName: string;
  gateSkill: string;
  gateScript: string;
  gateId: string;
  // where the script drops its own output (script-specific)
  scriptRepairsAbs: string;
  scriptLogRel: string | null; // null => verify-network.ts writes no file
  // receipt-stable copies for the gate record
  receiptRepairsAbs: string;
  receiptLogRel: string;
  // network-review-verify legs: the handoff carries no outputs.report_dir
  // and the script runs one-arg (network id from inputs.network_id).
  canonicalEnvelope?: boolean;
}

function readEnvelope(repairsPath: string): { repairs?: { unit_id?: unknown }[] } {
  return JSON.parse(fs.readFileSync(repairsPath, 'utf8')) as { repairs?: { unit_id?: unknown }[] };
}

interface GateAttempt {
  run: SpawnResult;
  toolUseId: string;
  handoffAbs: string;
  handoffRel: string;
  openedAt: number;
}

// network-review-verify legs pass the network id inside the handoff inputs
// and run the script one-arg; content-verify legs pass it positionally.
function gateArgv(input: GatePhaseInput, handoffAbs: string): string[] {
  return input.canonicalEnvelope === true
    ? [input.gateScript, handoffAbs]
    : [input.gateScript, input.networkId, handoffAbs];
}

// Handoff write plus gate-script spawn, shared by the receipt path and the
// expected-halt path: both drive the same gate invocation.
function spawnGateAttempt(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  input: GatePhaseInput,
  events: PhaseEvent[],
): GateAttempt {
  const { enteredAt } = readWorkspacePhase(paths);
  const toolUseId = 'tu-' + input.gateId;
  const handoffAbs = path.join(paths.handoffDir, input.gateId + '.json');
  const handoffRel = repoRel(consumer.root, handoffAbs);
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
    outputs: input.canonicalEnvelope === true
      ? { log_path: input.receiptLogRel }
      : {
        // Absolute: verify-network uses report_dir verbatim (only the log_path
        // fallback is repo-resolved); a repo-relative value would mkdir /seo.
        report_dir: path.dirname(input.scriptRepairsAbs),
        log_path: input.receiptLogRel,
      },
    user_confirmation: { proceed: true },
  });
  const openedAt = Math.max(Date.now(), enteredAt + 1);
  events.push({ phase: input.phaseName, event: 'dispatched', at: nowIso(), tool_use_id: toolUseId });
  const run = spawnBun(gateArgv(input, handoffAbs), consumer.root);
  return { run, toolUseId, handoffAbs, handoffRel, openedAt };
}

// One gate run expected to halt VERIFY_COPY_REVIEW_DUE: the review-due halt is
// the design outcome of the post-repair rerun (the repair rewrote a sealed
// body), so the non-zero exit carrying the halt line is success here — the
// failed event is pushed and the combined output returns for unit_ids parsing.
// Anything else (a clean exit, or a non-zero exit without the halt line) is a
// driver failure. Ordinary rounds never use this path: a review-due halt there
// means the seal never happened or the body never changed.
export function runHaltedGatePhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  input: GatePhaseInput,
  events: PhaseEvent[],
): HaltedGateRun {
  const { run, toolUseId } = spawnGateAttempt(consumer, paths, input, events);
  const output = run.stderr + run.stdout;
  const halted = run.code !== 0 && output.includes('VERIFY_COPY_REVIEW_DUE');
  if (!halted) {
    events.push({ phase: input.phaseName, event: 'failed', at: nowIso(), tool_use_id: toolUseId });
    throw new Error(input.phaseName + ' gate ' + input.gateId + ' was expected to halt VERIFY_COPY_REVIEW_DUE but exited ' + run.code + ': ' + run.stderr.slice(0, 1500));
  }
  events.push({ phase: input.phaseName, event: 'failed', at: nowIso(), tool_use_id: toolUseId });
  return { id: input.gateId, toolUseId, halted: true, output };
}

// Parse the comma-separated unit ids off the VERIFY_COPY_REVIEW_DUE halt
// output's unit_ids segment; a missing segment means the halt line never
// carried its due list, which is a driver failure.
export function reviewDueUnitIds(output: string): string[] {
  const match = /unit_ids:\s*(\S+)/.exec(output);
  if (match === null) throw new Error('VERIFY_COPY_REVIEW_DUE output carries no unit_ids segment: ' + output.slice(0, 500));
  return match[1].split(',').filter((id) => id !== '');
}

// Acceptance bookkeeping for one exiting-zero gate attempt: stable repairs
// copy, log stamp, dispatch record seed, repair unit list.
function acceptGateAttempt(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  input: GatePhaseInput,
  events: PhaseEvent[],
  attempt: GateAttempt,
): GateRun {
  const { toolUseId, handoffAbs, handoffRel, openedAt } = attempt;
  if (!fs.existsSync(input.scriptRepairsAbs)) {
    events.push({ phase: input.phaseName, event: 'failed', at: nowIso(), tool_use_id: toolUseId });
    throw new Error(input.phaseName + ' gate ' + input.gateId + ' wrote no repairs.json at ' + input.scriptRepairsAbs);
  }
  // Preserve this run's repairs list before a later gate run can overwrite the
  // same script-fixed path; the receipt binds the stable copy's hash.
  fs.mkdirSync(path.dirname(input.receiptRepairsAbs), { recursive: true });
  fs.copyFileSync(input.scriptRepairsAbs, input.receiptRepairsAbs);
  const scriptLogAbs = input.scriptLogRel === null ? null : path.join(consumer.root, input.scriptLogRel.slice(1));
  const receiptLogAbs = path.join(consumer.root, input.receiptLogRel.slice(1));
  if (scriptLogAbs !== null && fs.existsSync(scriptLogAbs)) {
    if (scriptLogAbs !== receiptLogAbs) {
      fs.mkdirSync(path.dirname(receiptLogAbs), { recursive: true });
      fs.copyFileSync(scriptLogAbs, receiptLogAbs);
    }
  } else if (!fs.existsSync(receiptLogAbs)) {
    // A gate script that writes outputs.log_path itself (the rendered-review
    // facts log) already lands the receipt here; only synthesize the stamp
    // for scripts that write no log.
    writeJson(receiptLogAbs, {
      status: 'completed',
      gate: input.phaseName,
      gate_handoff_id: input.gateId,
      repairs: (readEnvelope(input.scriptRepairsAbs).repairs ?? []).length,
    });
  }
  seedGateDispatchRecord(paths, consumer.root, {
    id: input.gateId, skill: input.gateSkill, handoffAbs,
    logPathRel: input.receiptLogRel, openedAt, completedAt: Date.now(),
  });
  const repairUnitIds = (readEnvelope(input.scriptRepairsAbs).repairs ?? []).map((r) => String(r.unit_id));
  return {
    id: input.gateId,
    handoffRel,
    handoffAbs,
    repairsPath: input.receiptRepairsAbs,
    scriptRepairsAbs: input.scriptRepairsAbs,
    logRel: input.receiptLogRel,
    toolUseId,
    repairUnitIds,
  };
}

function failGateAttempt(
  consumer: ReplayConsumer,
  input: GatePhaseInput,
  events: PhaseEvent[],
  attempt: GateAttempt,
): never {
  // A crashed gate is still a completed record attempt that failed: leave a
  // driver log so repair-side log checks have a stable path.
  writeJson(path.join(consumer.root, input.receiptLogRel.slice(1)), {
    status: 'failed', gate: input.phaseName, gate_handoff_id: input.gateId, error: attempt.run.stderr.slice(0, 500),
  });
  events.push({ phase: input.phaseName, event: 'failed', at: nowIso(), tool_use_id: attempt.toolUseId });
  throw new Error(input.phaseName + ' gate ' + input.gateId + ' exited ' + attempt.run.code + ': ' + attempt.run.stderr.slice(0, 1500));
}

export function runGatePhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  input: GatePhaseInput,
  events: PhaseEvent[],
): GateRun {
  const attempt = spawnGateAttempt(consumer, paths, input, events);
  if (attempt.run.code !== 0) failGateAttempt(consumer, input, events, attempt);
  return acceptGateAttempt(consumer, paths, input, events, attempt);
}

// One gate run with the copy-judgment window: a first attempt exiting 1
// naming COPY_VERDICT_MISSING or COPY_VERDICT_STALE opens the judgment step
// instead of failing — the judge callback writes its session inside the open
// dispatch window (after the gate's dispatched event, before the rerun's
// completion), then the same gate command respawns. The respawn's outcome
// takes the ordinary accept/fail paths verbatim: a second verdict-condition
// exit is not re-judged, and an accepting respawn whose verdict still carries
// findings is a driver failure — this recording's copy is expected clean, so
// a findings verdict would open a copy-repair lane the run never executes.
export async function runJudgedGatePhase(
  consumer: ReplayConsumer,
  paths: ConsumerPaths,
  input: GatePhaseInput,
  events: PhaseEvent[],
  judge: () => Promise<void>,
): Promise<GateRun> {
  const attempt = spawnGateAttempt(consumer, paths, input, events);
  const output = attempt.run.stderr + attempt.run.stdout;
  const verdictDue = attempt.run.code === 1
    && (output.includes('COPY_VERDICT_MISSING') || output.includes('COPY_VERDICT_STALE'));
  if (attempt.run.code !== 0 && !verdictDue) failGateAttempt(consumer, input, events, attempt);
  if (!verdictDue) return acceptGateAttempt(consumer, paths, input, events, attempt);
  await judge();
  // The verdict binds the evidence bytes deterministically rewritten on each
  // run, so the respawn re-collects unchanged evidence and the fresh verdict
  // stays bound; handoff and events are not rewritten or re-emitted. The
  // rerun is a new admission in the live dispatch table and the phase close
  // picks the latest-opened record of the phase, so its opening re-stamps
  // here — strictly after every live record, since a same-millisecond tie
  // with the judgment record would leave the pick ordering to table order
  // instead of time.
  const liveOpenedAt = fs.existsSync(paths.hookStateFile)
    ? Object.values((JSON.parse(fs.readFileSync(paths.hookStateFile, 'utf8')) as { skill_dispatches?: Record<string, { opened_at?: unknown }> }).skill_dispatches ?? {})
      .map((record) => typeof record.opened_at === 'number' ? record.opened_at : 0)
    : [];
  const rerunOpenedAt = Math.max(Date.now(), ...liveOpenedAt.map((openedAt) => openedAt + 1));
  const rerun: GateAttempt = {
    ...attempt,
    openedAt: rerunOpenedAt,
    run: spawnBun(gateArgv(input, attempt.handoffAbs), consumer.root),
  };
  if (rerun.run.code !== 0) failGateAttempt(consumer, input, events, rerun);
  const accepted = acceptGateAttempt(consumer, paths, input, events, rerun);
  const verdictAbs = path.join(paths.artifactRoot, '00-network', 'copy-verdict.json');
  const verdict = JSON.parse(fs.readFileSync(verdictAbs, 'utf8')) as { verdict?: unknown; findings?: unknown };
  if (verdict.verdict !== 'pass' || (Array.isArray(verdict.findings) && verdict.findings.length > 0)) {
    events.push({ phase: input.phaseName, event: 'failed', at: nowIso(), tool_use_id: rerun.toolUseId });
    throw new Error(input.phaseName + ' gate ' + input.gateId + ' accepted but the verdict carries findings; copy repairs are out of scope for this recording');
  }
  return accepted;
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
// Print-plan support: none of these open a session or touch the network;
// the trap preload still guards any fetch to api.anthropic.com.
// ---------------------------------------------------------------------------

// Print-plan-only deterministic chain: build the frozen research set from the
// RECORDED fixture observations (read-only) so plan printing needs no
// session. The live run never calls this: its research session owns an empty
// 00-network and runs fresh WebSearch plus these same scripts.
// research-worker-commands binding decision 3: the research scripts refuse
// path arguments outside the consumer root, so every framework fixture file
// handed to a script is first staged under consumer.root/.temp.
function stageRecordedInput(consumer: ReplayConsumer, source: string): string {
  const staged = path.join(consumer.root, '.temp', 'live-replay', path.basename(source));
  fs.mkdirSync(path.dirname(staged), { recursive: true });
  fs.copyFileSync(source, staged);
  return staged;
}

function buildResearchOutputs(consumer: ReplayConsumer, paths: ConsumerPaths): void {
  const outDir = path.join(paths.artifactRoot, '00-network');
  // The consumer's fixture-network tree is excluded at build time; the
  // recorded observations are read from the driver checkout (ROOT) and
  // staged under the consumer root before the script calls.
  const recorded = path.join(ROOT, RECORDED_00_REL);
  const rankingScratch = stageRecordedInput(consumer, path.join(recorded, 'operator-ranking.json'));
  const observationsScratch = stageRecordedInput(consumer, path.join(recorded, 'provider-observations.json'));
  runBun([RESEARCH_SCRIPTS + '/build-providers.ts', '--network-config', paths.configPath, '--observations', observationsScratch, '--output-dir', outDir, '--min-providers', '8', '--operator-ranking', rankingScratch], consumer.root, 'build-providers');
  runBun([RESEARCH_SCRIPTS + '/build-pools.ts', '--about-titles', stageRecordedInput(consumer, path.join(ROOT, PILOT_ABOUT_TITLES_REL)), '--network-config', paths.configPath, '--output-dir', outDir], consumer.root, 'build-pools-about-titles');
  const poolsCheck = spawnBun([RESEARCH_SCRIPTS + '/build-pools.ts', '--check', '--network-config', paths.configPath, '--output-dir', outDir], consumer.root);
  // Exit 4 is the eligibility verdict (MISSING/STALE/INVALID dilutor-eligibility.json):
  // print-plan seeds that artifact after this step, so the pool bytes are good.
  if (poolsCheck.code !== 0 && poolsCheck.code !== 4) {
    runBun([RESEARCH_SCRIPTS + '/build-pools.ts', '--network-config', paths.configPath, '--observations', stageRecordedInput(consumer, path.join(recorded, 'pool-observations.json')), '--output-dir', outDir], consumer.root, 'build-pools');
  }
}

// The plain build freezes stock only; the recorded judgments, bound to the
// seed hash init records, freeze pools/topic-ownership.json. Absent-only.
function buildOwnershipWhenAbsent(consumer: ReplayConsumer, paths: ConsumerPaths): void {
  const outDir = path.join(paths.artifactRoot, '00-network');
  if (fs.existsSync(path.join(outDir, 'pools', 'topic-ownership.json'))) return;
  const recorded = path.join(ROOT, RECORDED_00_REL);
  runBun([RESEARCH_SCRIPTS + '/build-pools.ts', '--network-config', paths.configPath, '--observations', stageRecordedInput(consumer, path.join(recorded, 'pool-observations.json')), '--output-dir', outDir, '--ownership', stageRecordedInput(consumer, path.join(recorded, 'topic-ownership-judgments.json'))], consumer.root, 'build-pools-ownership');
}

// A fresh plan reads 00-network/dilutor-eligibility.json and print-plan has no
// recorded judgment, so every planned page accepts every frozen citation,
// written through the real producer pieces. Absent-only keeps a recorded one.
async function seedEligibilityWhenAbsent(paths: ConsumerPaths): Promise<void> {
  const net00 = path.join(paths.artifactRoot, '00-network');
  const eligibilityPath = path.join(net00, 'dilutor-eligibility.json');
  if (fs.existsSync(eligibilityPath)) return;
  const { boundFitInput, writeJsonFile } = await import('../../skills/arch-discover-providers/scripts/dilutor-fit');
  const { buildEligibilityFile } = await import('../../skills/arch-plan-satellite-network/scripts/dilutor-contract');
  const bound = await boundFitInput(paths.configPath, net00, path.join(paths.controlRoot, 'ledger.json'), 'plan');
  const eligible = bound.input.citations.map((citation) => citation.url);
  const file = buildEligibilityFile(
    {
      pages: bound.input.pages.map((page) => ({ site_id: page.site_id, slug: page.slug, eligible })),
      ...(bound.input.client_link_sites === undefined ? {} : {
        client_links: bound.input.client_link_sites.map((site) => ({
          site_id: site.site_id,
          anchor_text: 'Seeded words for ' + site.site_id,
          reason: 'Seeded fixture client-link words.'
        }))
      })
    },
    bound.input, '2026-05-10T00:00:00.000Z', bound.networkId
  );
  writeJsonFile(eligibilityPath, file);
}

function runInit(consumer: ReplayConsumer, paths: ConsumerPaths, networkId: string, fixedNow?: string): void {
  const spawn = offlineLedgerInitSpawn(consumer.root, paths.configPath);
  runBun([...spawn.argv, INIT_SCRIPT, '--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot, '--handoff-network-id', networkId, ...(fixedNow ? ['--now', fixedNow] : [])], consumer.root, 'foundation-init', spawn.env);
}

function runPlan(consumer: ReplayConsumer, paths: ConsumerPaths, fixedNow?: string): void {
  runBun([PLAN_SCRIPT, '--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot, ...(fixedNow ? ['--now', fixedNow] : [])], consumer.root, 'network-plan');
}

// ---------------------------------------------------------------------------
// Sites JSON for the E2E env contract (brief-2 section 4)
// ---------------------------------------------------------------------------

// Audit tool evidence for network-build. Lighthouse scores are recorded-shape
// (real scores are calibration territory, excluded from this leaf by
// design); exiftool evidence asserts no EXIF (generated images carry none);
// CONTRAST is measured live: the driver serves each dist over loopback and
// runs blepsis extract_text_style_evidence per sampled page x scheme
// (the same call the audit would make), because canned records cannot
// resolve against live render output. Versions are pinned via env
// (fixture-precedent values) since the binaries are absent here.
const AUDIT_LIGHTHOUSE_VERSION = '12.4.0';
const AUDIT_EXIFTOOL_VERSION = '13.10';

interface ContrastPageEvidence { path: string; scheme: string; records: unknown[] }

export async function measureContrastPages(consumerRoot: string, dist: string, sampled: string[], schemes: string[]): Promise<ContrastPageEvidence[]> {
  const server = await serveStatic(dist, null);
  try {
    const pages: ContrastPageEvidence[] = [];
    for (const file of sampled) {
      const route = distRoute(dist, file);
      const pagePath = slugForDistFile(dist, file);
      for (const scheme of schemes) {
        const { stdout, stderr, exitCode: code } = await commandResultAsync(['blepsis',
          'extract_text_style_evidence', server.origin + route, '--color-scheme', scheme],
          'CONTRAST_BACKGROUND_UNRESOLVED');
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

export async function writeAuditEvidence(consumer: ReplayConsumer, paths: ConsumerPaths, networkId: string, evidenceDir: string): Promise<string> {
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as Record<string, unknown>;
  const outRoot = path.join(evidenceDir, 'audit-evidence');
  const siteIds = (config.sites as { site_id: string }[]).map((site) => site.site_id);
  for (const siteId of siteIds) {
    const siteRoot = path.join(paths.artifactRoot, siteId);
    const dist = path.join(siteRoot, '07-build', 'dist');
    const sampled = sampledPageFiles(siteRoot, config as never);
    const tokens = fs.readFileSync(path.join(siteRoot, '05-design-system', 'tokens.yaml'), 'utf8');
    // Mirror the audit's schemePasses exactly: 'both' measures light+dark,
    // anything else measures its own single mode (absent defaults to light).
    const themeMode = tokens.match(/^\s*theme_mode:\s*(\w+)/m)?.[1] ?? 'light';
    const schemes = themeMode === 'both' ? ['light', 'dark'] : [themeMode];
    const dir = path.join(outRoot, siteId);
    fs.mkdirSync(dir, { recursive: true });
    writeJson(path.join(dir, 'lighthouse.json'), {
      pages: sampled.map((file: string) => ({
        path: slugForDistFile(dist, file),
        scores: { performance: 96, seo: 98, accessibility: 97, best_practices: 96 },
      })),
    });
    writeJson(path.join(dir, 'contrast.json'), {
      pages: await measureContrastPages(consumer.root, dist, sampled, schemes),
    });
    writeJson(path.join(dir, 'exiftool.json'), []);
  }
  return outRoot;
}

function writeSitesJson(paths: ConsumerPaths, evidenceDir: string): string {
  const config = JSON.parse(fs.readFileSync(paths.configPath, 'utf8')) as { sites: { site_id: string }[] };
  const sites = config.sites.map((site) => {
    const depth2 = sitemapPages(paths.artifactRoot, site.site_id).find((page) => page.depth === 2);
    if (depth2 === undefined) throw new Error('site ' + site.site_id + ' has no depth-2 page for the E2E sites contract');
    return {
      site_id: site.site_id,
      dist_dir: path.join(paths.artifactRoot, site.site_id, '07-build', 'dist'),
      depth2_path: depth2.url_path,
    };
  });
  const sitesPath = path.join(evidenceDir, 'sites.json');
  writeJson(sitesPath, { sites, status_html: path.join(paths.artifactRoot, 'STATUS.html') });
  return sitesPath;
}

// ---------------------------------------------------------------------------
// Plan printing
// ---------------------------------------------------------------------------

async function printPlan(scratch: ReplayConsumer, paths: ConsumerPaths, networkId: string, evidenceDir: string): Promise<void> {
  buildResearchOutputs(scratch, paths);
  runInit(scratch, paths, networkId, '2026-05-10T00:00:00.000Z');
  buildOwnershipWhenAbsent(scratch, paths);
  await seedEligibilityWhenAbsent(paths);
  runPlan(scratch, paths, '2026-05-10T00:00:00.000Z');
  const target = pickFaultTarget(paths);
  const out: string[] = [];
  out.push('satellite-live-replay plan');
  out.push('evidence-dir: ' + evidenceDir);
  out.push('fault: page_id=' + target.page_id + ' url_path=' + target.url_path + ' sentence=' + JSON.stringify(target.sentence));
  out.push('phases (' + PHASES.length + ' routed):');
  PHASES.forEach((phase, index) => {
    const seq = String(index + 1).padStart(2, '0');
    let line = '  ' + seq + ' ' + phase.name.padEnd(24) + phase.kind.padEnd(8) + ' skill=' + phase.skill.padEnd(28) + ' ' + phase.describe;
    if (phase.kind === 'session' || phase.kind === 'batch') {
      const pin = readPinnedTier(scratch.root, phase.kind === 'batch' ? slotGroupMembers(scratch.root, phase.skill)[0] : phase.skill);
      line += ' [model=' + pin.model + ' effort=' + pin.effort + ']';
    }
    out.push(line);
  });
  process.stdout.write(out.join('\n') + '\n');
}

// ---------------------------------------------------------------------------
// The run
// ---------------------------------------------------------------------------

interface PhaseEmitters {
  emit: (phase: string, event: PhaseEvent['event'], toolUseId: string) => void;
  markFailed: (phase: string, toolUseId: string) => void;
}

function phaseEmitters(events: PhaseEvent[]): PhaseEmitters {
  const emit = (phase: string, event: PhaseEvent['event'], toolUseId: string): void => {
    events.push({ phase, event, at: nowIso(), tool_use_id: toolUseId });
  };
  const markFailed = (phase: string, toolUseId: string): void => {
    if (events[events.length - 1]?.event === 'failed') return;
    emit(phase, 'failed', toolUseId);
  };
  return { emit, markFailed };
}

// The research handoff: route and objective come from the skill's declared
// finalize route (readSkillRoute), so a route change lands in the session
// with no driver edit.
export interface ResearchHandoffDoc {
  $schema: string;
  id: string;
  skill: string;
  mode: string;
  blueprint: string;
  phase: string;
  route: string;
  objective: string;
  session_run: { model: string; effort: string };
  inputs: {
    network_config_path: string;
    output_path: string;
    min_providers: number;
    operator_ranking: unknown;
  };
  verified_inputs: string[];
  outputs: { deliverable_dir: string; log_path: string };
}

export function buildResearchHandoff(consumerRoot: string, paths: ConsumerPaths, networkId: string): ResearchHandoffDoc {
  const researchPin = readPinnedTier(consumerRoot, RESEARCH_SKILL);
  return {
    $schema: 'handoff-v1',
    id: 'live-network-research-1',
    skill: RESEARCH_SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'network-research',
    // researchFinalizeObjective reads the declared route and throws when the
    // skill declares no finalize route, so this key can only be valid here.
    route: RESEARCH_ROUTE,
    objective: researchFinalizeObjective(consumerRoot, networkId),
    session_run: { model: researchPin.model, effort: researchPin.effort },
    inputs: {
      network_config_path: repoRel(consumerRoot, paths.configPath),
      output_path: repoRel(consumerRoot, path.join(paths.artifactRoot, '00-network')),
      // The recorded fixture set holds 8 Tucson providers; the script default
      // is 12, so the replay pins the recorded size (print-plan already does).
      min_providers: 8,
      operator_ranking: JSON.parse(fs.readFileSync(path.join(paths.controlRoot, 'operator-ranking.json'), 'utf8')) as unknown,
    },
    verified_inputs: ['network_config_path', 'output_path'],
    outputs: {
      deliverable_dir: repoRel(consumerRoot, path.join(paths.artifactRoot, '00-network')),
      log_path: repoRel(consumerRoot, path.join(paths.wsSpec, 'logs', 'architecture', RESEARCH_SKILL, today() + '-live-network-research.md')),
    },
  };
}

// Shared replay prefix (full replay and trial --record-snapshot): seed,
// bootstrap, enter-blueprint, foundation-init plus advance, the real
// network-research session, release the lease, and stop with network-plan
// current and pending log reads cleared.
async function runReplayPrefix(consumer: ReplayConsumer, events: PhaseEvent[], sessions: SessionRecord[], fixtureRoot?: string): Promise<{ networkId: string; paths: ConsumerPaths }> {
  applyConsumerEnv(consumer);

  const { network_id: networkId } = await seedFixtureNetwork(consumer, undefined, { fixtureRoot });
  const paths = consumerPaths(consumer.root, networkId);
  bootstrapWorkspaceState(paths);
  enterBlueprint(consumer.root, networkId);
  const { emit, markFailed } = phaseEmitters(events);

  // foundation-init: deterministic scaffold, then the ordinary advance.
  try {
    emit('foundation-init', 'dispatched', 'script:foundation-init:run1');
    runInit(consumer, paths, networkId);
    emit('foundation-init', 'completed', 'script:foundation-init:run1');
    advanceOrdinary(consumer.root, 'foundation-init', 'network-research');
  } catch (error) {
    markFailed('foundation-init', 'script:foundation-init:run1');
    throw error;
  }

  // network-research: real judgment session; posttool completion auto-advances.
  const researchPin = readPinnedTier(consumer.root, RESEARCH_SKILL);
  const researchHandoffAbs = path.join(paths.handoffDir, 'live-network-research-1.json');
  writeJson(researchHandoffAbs, buildResearchHandoff(consumer.root, paths, networkId));
  await runSessionPhase(
    consumer,
    paths,
    'network-research',
    RESEARCH_SKILL,
    {
      consumer: consumer.root,
      prompt: skillPrompt(RESEARCH_SKILL, path.relative(consumer.root, researchHandoffAbs)),
      model: researchPin.model,
      effort: researchPin.effort,
    },
    'network-plan',
    events,
    sessions,
  );
  return { networkId, paths };
}

async function runReplay(evidenceDir: string, fixtureRoot?: string): Promise<void> {
  const consumer = await createReplayConsumer(evidenceDir);
  const sessions: SessionRecord[] = [];
  const gates: GateRecord[] = [];
  const events: PhaseEvent[] = [];
  const { networkId, paths } = await runReplayPrefix(consumer, events, sessions, fixtureRoot);
  const { emit, markFailed } = phaseEmitters(events);
  const scriptPhase = (phase: RoutedPhase, argv: string[], to: string, runId: string): void => {
    const toolUseId = 'script:' + phase.name + ':' + runId;
    try {
      emit(phase.name, 'dispatched', toolUseId);
      runBun(argv, consumer.root, phase.name);
      emit(phase.name, 'completed', toolUseId);
      advanceOrdinary(consumer.root, phase.name, to);
    } catch (error) {
      markFailed(phase.name, toolUseId);
      throw error;
    }
  };

  scriptPhase(phaseNamed('network-plan'), [PLAN_SCRIPT, '--config', paths.configPath, '--control-root', paths.controlRoot, '--artifact-root', paths.artifactRoot], 'content-prep', 'run1');

  // content-prep: real judgment session. The prep route is script PLUS
  // agent work: after prepare-briefs.ts the worker writes each site's
  // chrome.json from persona + sitemap (prep.md Chrome copy), which
  // verify halts on when absent. A script-only prep can never satisfy it.
  const prepPin = readPinnedTier(consumer.root, PREP_SKILL);
  const prepHandoffAbs = path.join(paths.handoffDir, 'live-content-prep-1.json');
  const prepLogRel = repoRel(consumer.root, path.join(paths.wsSpec, 'logs', 'writing', PREP_SKILL, today() + '-live-content-prep.md'));
  const prepProvidersRel = repoRel(consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json'));
  for (const rel of [prepProvidersRel]) {
    if (!fs.existsSync(path.join(consumer.root, rel.slice(1)))) {
      throw new Error('content-prep handoff input missing: ' + rel);
    }
  }
  writeJson(prepHandoffAbs, {
    $schema: 'handoff-v1',
    id: 'live-content-prep-1',
    skill: PREP_SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'content-prep',
    objective: 'Run the prep route for network ' + networkId + ': prepare-briefs.ts, then one chrome.json per site from persona editorial_identity plus sitemap display titles.',
    session_run: { model: prepPin.model, effort: prepPin.effort },
    inputs: {
      mode: 'prep',
      network_id: networkId,
      network_config_path: repoRel(consumer.root, paths.configPath),
      network_root: paths.networkOut,
      providers_path: prepProvidersRel,
    },
    verified_inputs: ['network_config_path', 'network_root', 'providers_path'],
    outputs: {
      deliverable_dir: repoRel(consumer.root, paths.artifactRoot),
      log_path: prepLogRel,
    },
  });
  await runSessionPhase(
    consumer,
    paths,
    'content-prep',
    PREP_SKILL,
    {
      consumer: consumer.root,
      prompt: skillPrompt(PREP_SKILL, path.relative(consumer.root, prepHandoffAbs)),
      model: prepPin.model,
      effort: prepPin.effort,
    },
    'content-writing',
    events,
    sessions,
  );

  // content-writing: one session per batch slot, then the manifest close.
  try {
    await runBatchPhase(
      consumer,
      paths,
      'content-writing',
      WRITE_BATCH_SKILL,
      path.join(paths.controlRoot, 'content-handoffs', 'round-1'),
      paths.networkOut + '/' + CONTENT_MANIFEST,
      'content-finalize',
      events,
      sessions,
    );
  } catch (error) {
    markFailed('content-writing', 'batch:content-writing');
    throw error;
  }

  scriptPhase(phaseNamed('content-finalize'), [FINALIZE_SCRIPT, networkId], 'content-review', 'run1');

  // content-review: real review session on the blueprint's own phase inputs.
  // The writer handoff locates network_root; the review edits bodies, then
  // reassembles and refinalizes, so content-verify reads the reviewed pages.
  const reviewPin = readPinnedTier(consumer.root, REVIEW_SKILL);
  const reviewPhase = (parseBlueprintPhases(WORKSPACE + '/' + BLUEPRINT) ?? fail('cannot parse blueprint ' + WORKSPACE + '/' + BLUEPRINT)).find((phase) => phase.name === 'content-review') ?? fail(BLUEPRINT + ' has no content-review phase');
  const writerHandoffDir = path.join(paths.controlRoot, 'content-handoffs', 'round-1');
  const writerHandoffFile = fs.readdirSync(writerHandoffDir).filter((f) => f.endsWith('.json')).sort()[0] ?? fail('content-review: no writer handoff under ' + writerHandoffDir);
  const reviewHandoffAbs = path.join(paths.handoffDir, 'live-content-review-1.json');
  const reviewInputs: Record<string, unknown> = {
    ...reviewPhase.inputs,
    previous_phase_handoff_path: repoRel(consumer.root, path.join(writerHandoffDir, writerHandoffFile)),
    phase_handoff_path: repoRel(consumer.root, reviewHandoffAbs),
  };
  writeJson(reviewHandoffAbs, {
    $schema: 'handoff-v1',
    id: 'live-content-review-1',
    skill: REVIEW_SKILL,
    mode: 'blueprint',
    blueprint: BLUEPRINT,
    phase: 'content-review',
    route: reviewPhase.route,
    objective: 'Review the finished satellite copy for network ' + networkId + ' against each site editorial_identity and fix concrete defects in place.',
    session_run: { model: reviewPin.model, effort: reviewPin.effort },
    inputs: reviewInputs,
    verified_inputs: Object.keys(reviewInputs).filter((key) => key.endsWith('_path')),
    outputs: {
      deliverable_dir: paths.networkOut + '/',
      log_path: repoRel(consumer.root, path.join(paths.wsSpec, 'logs', 'writing', REVIEW_SKILL, today() + '-live-content-review.md')),
    },
  });
  await runSessionPhase(
    consumer,
    paths,
    'content-review',
    REVIEW_SKILL,
    {
      consumer: consumer.root,
      prompt: skillPrompt(REVIEW_SKILL, path.relative(consumer.root, reviewHandoffAbs)),
      model: reviewPin.model,
      effort: reviewPin.effort,
    },
    'content-verify',
    events,
    sessions,
  );

  // Chromium is needed by review-prep's real page captures; install before the
  // first browser use, not at session start.
  const install = runNpm(['exec', '--', 'playwright', 'install', 'chromium'], consumer.root, {});
  if (install.code !== 0) {
    throw new Error('playwright install chromium failed (exit ' + install.code + '): ' + install.stderr.slice(0, 1000));
  }

  // content-verify: plant the fault, failed gate-1, one-page repair batch,
  // finalize rerun, gate-2 halted VERIFY_COPY_REVIEW_DUE (no receipt),
  // one re-review session, accepted gate-3.
  let fault: SatelliteReplayExtension['fault'];
  try {
    const target = pickFaultTarget(paths);
    const planted = plantFault(paths, target);
    fault = { page_id: target.page_id, before_sha256: planted.before_sha256, after_sha256: planted.after_sha256 };

    const reviewDir = path.join(paths.controlRoot, 'content-verify');
    const failedGate = runGatePhase(consumer, paths, {
      networkId,
      phaseName: 'content-verify',
      gateSkill: CONTENT_GATE_SKILL,
      gateScript: VERIFY_SCRIPT,
      gateId: 'content-verify-gate-1',
      scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
      scriptLogRel: null,
      receiptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.failed.content-verify-gate-1.json'),
      receiptLogRel: repoRel(consumer.root, path.join(reviewDir, 'content-verify-gate-1.log.json')),
    }, events);
    if (failedGate.repairUnitIds.length !== 1 || failedGate.repairUnitIds[0] !== target.page_id) {
      throw new Error('fault gate expected one repair for ' + target.page_id + ', got ' + JSON.stringify(failedGate.repairUnitIds));
    }
    emit('content-verify', 'failed', failedGate.toolUseId);
    gates.push(gateReceipt(failedGate, false));

    // The repair lane resolves the content writer's earlier log through the
    // root-scoped content log dir; batch-lane repair errors when it is absent.
    fs.mkdirSync(path.join(consumer.root, CONTENT_LOG_DIR), { recursive: true });
    const repairOut = runBun([
      BATCH_LANE, 'repair',
      // batch-lane repair validates the repairs file sits under a receipt
      // dir the gate handoff declares (report_dir here); the receipt-stable
      // copy lives outside them, so feed the script's own repairs.json.
      repoRel(consumer.root, failedGate.scriptRepairsAbs),
      path.join(paths.controlRoot, 'content-handoffs', 'round-2'),
      'content-' + networkId,
      '2',
      path.join(paths.controlRoot, 'content-handoffs', 'round-1', 'objective.md'),
      path.join(consumer.root, CONTENT_LOG_DIR),
      writeBatchParent(consumer.root, BLUEPRINT, 'content-writing'),
      WRITE_BATCH_SKILL,
      repoRel(consumer.root, failedGate.handoffAbs),
    ], consumer.root, 'batch-lane repair');
    const repairFiles = repairOut.stdout.split('\n')
      .map((line) => line.trim())
      .filter((line) => line.endsWith('.json'));
    if (repairFiles.length !== 1) {
      throw new Error('batch-lane repair emitted ' + repairFiles.length + ' handoffs, expected 1: ' + repairOut.stdout);
    }
    const repairDoc = JSON.parse(fs.readFileSync(repairFiles[0], 'utf8')) as { work?: { items?: { unit_id?: unknown }[] } };
    const repairUnits = (repairDoc.work?.items ?? []).map((item) => String(item.unit_id));
    if (repairUnits.length !== 1 || repairUnits[0] !== target.page_id) {
      throw new Error('repair batch holds ' + JSON.stringify(repairUnits) + ', expected only ' + target.page_id);
    }
    await runRepairSession(consumer, 'content-verify', repairFiles[0], events, sessions);

    emit('content-verify', 'dispatched', 'script:content-finalize:run2');
    runBun([FINALIZE_SCRIPT, networkId], consumer.root, 'content-finalize rerun');

    // The repair rewrote the faulted page's body, so the copy-review record
    // the content-review lane sealed no longer covers it: this rerun must
    // halt VERIFY_COPY_REVIEW_DUE (no script findings occupy the buckets, so
    // the halt is the design outcome). A halted gate writes no repairs file
    // and no receipt — nothing is copied or seeded for it.
    const haltedGate = runHaltedGatePhase(consumer, paths, {
      networkId,
      phaseName: 'content-verify',
      gateSkill: CONTENT_GATE_SKILL,
      gateScript: VERIFY_SCRIPT,
      gateId: 'content-verify-gate-2',
      scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
      scriptLogRel: null,
      receiptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.halted.content-verify-gate-2.json'),
      receiptLogRel: repoRel(consumer.root, path.join(reviewDir, 'content-verify-gate-2.log.json')),
    }, events);

    // The re-review session: one write-review-copy dispatch inside the open
    // content-verify phase (reviews_with admits it, so nothing advances), its
    // handoff carrying no route key, the writer-brief inputs of the
    // content-review phase and unit_ids exactly the halt's printed due list.
    const reReviewUnitIds = reviewDueUnitIds(haltedGate.output);
    const reReviewHandoffAbs = path.join(paths.handoffDir, 'live-content-re-review-1.json');
    const reReviewInputs: Record<string, unknown> = {
      ...reviewPhase.inputs,
      unit_ids: reReviewUnitIds,
      previous_phase_handoff_path: repoRel(consumer.root, path.join(writerHandoffDir, writerHandoffFile)),
      phase_handoff_path: repoRel(consumer.root, reReviewHandoffAbs),
    };
    writeJson(reReviewHandoffAbs, {
      $schema: 'handoff-v1',
      id: 'live-content-re-review-1',
      skill: REVIEW_SKILL,
      mode: 'blueprint',
      blueprint: BLUEPRINT,
      phase: 'content-verify',
      objective: 'Review the copy of the due pages ' + reReviewUnitIds.join(', ') + ' for network ' + networkId + ' against each site editorial_identity and fix concrete defects in place.',
      session_run: { model: reviewPin.model, effort: reviewPin.effort },
      inputs: reReviewInputs,
      verified_inputs: Object.keys(reReviewInputs).filter((key) => key.endsWith('_path')),
      outputs: {
        deliverable_dir: paths.networkOut + '/',
        log_path: repoRel(consumer.root, path.join(paths.wsSpec, 'logs', 'writing', REVIEW_SKILL, today() + '-live-content-re-review.md')),
      },
    });
    const reReviewRecord = await launchChecked({
      consumer: consumer.root,
      prompt: skillPrompt(REVIEW_SKILL, path.relative(consumer.root, reReviewHandoffAbs)),
      model: reviewPin.model,
      effort: reviewPin.effort,
    });
    releaseLease(consumer.root);
    sessions.push(reReviewRecord);
    const reReviewDispatch = reReviewRecord.dispatches.find((d) => d.skill === REVIEW_SKILL);
    if (!reReviewDispatch) throw new Error('content-verify re-review: no ' + REVIEW_SKILL + ' dispatch captured');
    // Sub-dispatch of the open gate phase: dispatched only, same rule the
    // repair session follows. The review edits and refinalizes each due page
    // and seals the copy-review record as its lane Exit; the driver seals
    // nothing itself.
    events.push({ phase: 'content-verify', event: 'dispatched', at: reReviewDispatch.dispatched_at, tool_use_id: reReviewDispatch.tool_use_id });

    const judgmentHandoffAbs = path.join(paths.handoffDir, 'live-copy-judgment-1.json');
    const acceptedGate = await runJudgedGatePhase(consumer, paths, {
      networkId,
      phaseName: 'content-verify',
      gateSkill: CONTENT_GATE_SKILL,
      gateScript: VERIFY_SCRIPT,
      gateId: 'content-verify-gate-3',
      scriptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.json'),
      scriptLogRel: null,
      receiptRepairsAbs: path.join(paths.artifactRoot, '08-review', 'repairs.accepted.content-verify-gate-3.json'),
      receiptLogRel: repoRel(consumer.root, path.join(reviewDir, 'content-verify-gate-3.log.json')),
    }, events, async () => {
      // The copy judgment, one write-satellite-content session in the same
      // lane shape the fixture recorder uses: the resealed record no longer
      // blocks the rerun, but no verdict binds the post-review evidence, so
      // the gate's first attempt exits COPY_VERDICT_MISSING and this session
      // writes 00-network/copy-verdict.json before the respawn.
      const judgmentPin = readPinnedTier(consumer.root, CONTENT_GATE_SKILL);
      writeJson(judgmentHandoffAbs, {
        $schema: 'handoff-v1',
        id: 'live-copy-judgment-1',
        skill: CONTENT_GATE_SKILL,
        mode: 'blueprint',
        blueprint: BLUEPRINT,
        phase: 'content-verify',
        objective: 'Run the verify route judgment step for network ' + networkId + ': read seo/satellite-network/' + networkId + '/00-network/copy-evidence.json and subroutines/shared/cross-site-copy-rule.md, then write 00-network/copy-verdict.json binding the evidence_sha256 exactly as subroutines/phases/verify.md step 3 specifies. The initial judgment covers every collected page.',
        session_run: { model: judgmentPin.model, effort: judgmentPin.effort },
        inputs: {
          mode: 'verify',
          network_id: networkId,
          network_root: paths.networkOut,
          network_config_path: repoRel(consumer.root, paths.configPath),
          providers_path: repoRel(consumer.root, path.join(paths.artifactRoot, '00-network', 'providers.json')),
          gate_handoff_path: repoRel(consumer.root, path.join(paths.handoffDir, 'content-verify-gate-3.json')),
          copy_evidence_path: 'seo/satellite-network/' + networkId + '/00-network/copy-evidence.json',
          copy_verdict_path: 'seo/satellite-network/' + networkId + '/00-network/copy-verdict.json',
        },
        verified_inputs: ['network_root', 'network_config_path', 'providers_path', 'gate_handoff_path', 'copy_evidence_path'],
        outputs: {
          deliverable_dir: paths.networkOut + '/00-network',
          log_path: repoRel(consumer.root, path.join(paths.wsSpec, 'logs', 'writing', CONTENT_GATE_SKILL, today() + '-live-copy-judgment.md')),
        },
      });
      const judgmentRecord = await launchChecked({
        consumer: consumer.root,
        prompt: skillPrompt(CONTENT_GATE_SKILL, path.relative(consumer.root, judgmentHandoffAbs)),
        model: judgmentPin.model,
        effort: judgmentPin.effort,
      });
      releaseLease(consumer.root);
      sessions.push(judgmentRecord);
      const judgmentDispatch = judgmentRecord.dispatches.find((d) => d.skill === CONTENT_GATE_SKILL);
      if (!judgmentDispatch) throw new Error('content-verify copy judgment: no ' + CONTENT_GATE_SKILL + ' dispatch captured');
      // Sub-dispatch inside the open gate-3 window: dispatched only, the same
      // rule the repair and re-review sessions follow; the completed lands
      // when the respawned gate accepts.
      events.push({ phase: 'content-verify', event: 'dispatched', at: judgmentDispatch.dispatched_at, tool_use_id: judgmentDispatch.tool_use_id });
    });
    if (acceptedGate.repairUnitIds.length !== 0) {
      throw new Error('verify rerun did not accept: ' + JSON.stringify(acceptedGate.repairUnitIds));
    }
    const pageAbs = path.join(paths.artifactRoot, planted.rel);
    if (fs.readFileSync(pageAbs, 'utf8').includes(target.sentence)) {
      throw new Error('faulted sentence survived the repair round in ' + planted.rel);
    }
    emit('content-verify', 'completed', acceptedGate.toolUseId);
    gates.push(gateReceipt(acceptedGate, true));
    advanceChecked(consumer.root, 'content-verify', '--gate-handoff', acceptedGate.handoffRel, 'network-photo-gate');
  } catch (error) {
    markFailed('content-verify', 'phase:content-verify');
    throw error;
  }

  // Photo gate: deterministic --reply skip (fixture ships no operator
  // photos); prepares tokens, variant assignments and drop folders for build.
  scriptPhase(phaseNamed('network-photo-gate'), [PHOTO_GATE_SCRIPT, '--network', networkId, '--reply', 'skip'], 'network-homepage-design', 'run1');

  // network-homepage-design: staged prep + plan/display-copy/site waves +
  // photo-gate detours, closed by the site manifest or the zero-work re-entry.
  try {
    await runDesignPhase(consumer, paths, networkId, events, sessions);
  } catch (error) {
    markFailed('network-homepage-design', 'batch:network-homepage-design');
    throw error;
  }

  // Two-pass build: page sampling needs rendered dists, but the evidence
  // must exist before the audited run. Pass 1 renders via --dev-source
  // (dists only, no record/ledger/audit); evidence is sampled from those
  // live dists; pass 2 renders for real and audits with the evidence.
  // The page set is sitemap-determined, so dev-source and frozen-bundle
  // dists sample identically; any drift fails loudly as
  // LIGHTHOUSE_SAMPLE_DRIFT, never silently.
  runBun([BUILD_SCRIPT, '--network', networkId, '--dev-source'], consumer.root, 'network-build dev-source pass');
  const auditEvidenceDir = await writeAuditEvidence(consumer, paths, networkId, evidenceDir);
  // Tool version pins stay set from here through the review-verify gate:
  // the build audit, the rendered-review workers, and the gate's comparison
  // rerun all preflight through them (binaries absent here). They are inert
  // version strings, safe for session inheritance; deleted before E2E.
  process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION = AUDIT_LIGHTHOUSE_VERSION;
  process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION = AUDIT_EXIFTOOL_VERSION;
  scriptPhase(phaseNamed('network-build'), [BUILD_SCRIPT, '--network', networkId, '--audit-evidence-dir', auditEvidenceDir], 'review-prep', 'run1');
  scriptPhase(phaseNamed('review-prep'), [REVIEW_PREP_SCRIPT, networkId], 'network-rendered-review', 'run1');

  try {
    await runBatchPhase(
      consumer,
      paths,
      'network-rendered-review',
      REVIEW_BATCH_SKILL,
      path.join(paths.artifactRoot, '08-review', 'handoffs'),
      paths.networkOut + '/' + REVIEW_MANIFEST,
      'network-review-verify',
      events,
      sessions,
    );
  } catch (error) {
    markFailed('network-rendered-review', 'batch:network-rendered-review');
    throw error;
  }

  // network-review-verify: one accepted gate run closes the phase; the next
  // phase (network-human-gate, actor user) stays pending and is never entered.
  try {
    const gate = runGatePhase(consumer, paths, {
      networkId,
      phaseName: 'network-review-verify',
      gateSkill: REVIEW_GATE_SKILL,
      gateScript: REVIEW_VERIFY_SCRIPT,
      gateId: 'network-review-verify-gate-1',
      scriptRepairsAbs: reviewEnvelopePath(paths.artifactRoot),
      canonicalEnvelope: true,
      scriptLogRel: repoRel(consumer.root, path.join(paths.artifactRoot, '08-review', 'logs', 'network-review-verify-gate-1.log.json')),
      receiptRepairsAbs: path.join(paths.controlRoot, 'network-review-verify', 'repairs.network-review-verify-gate-1.json'),
      receiptLogRel: repoRel(consumer.root, path.join(paths.controlRoot, 'network-review-verify', 'network-review-verify-gate-1.log.json')),
    }, events);
    if (gate.repairUnitIds.length !== 0) {
      emit('network-review-verify', 'failed', gate.toolUseId);
      throw new Error('network-review-verify did not accept: ' + JSON.stringify(gate.repairUnitIds));
    }
    emit('network-review-verify', 'completed', gate.toolUseId);
    gates.push(gateReceipt(gate, true));
    advanceChecked(consumer.root, 'network-review-verify', '--gate-handoff', gate.handoffRel, 'network-human-gate');
  } catch (error) {
    markFailed('network-review-verify', 'phase:network-review-verify');
    throw error;
  }
  delete process.env.AUDIT_SATELLITE_LIGHTHOUSE_VERSION;
  delete process.env.AUDIT_SATELLITE_EXIFTOOL_VERSION;

  const atGate = readWorkspacePhase(paths);
  if (atGate.phase !== 'network-human-gate') {
    throw new Error('run must stop at pending network-human-gate; state says ' + atGate.phase);
  }

  // Trap audit before invoking the E2E: zero hits is the pass state; a hit
  // means a paid API call left a bun subprocess and the run is invalid.
  const trapHits = await readTrapHitsArmed(consumer);
  if (trapHits.length > 0) {
    throw new Error('fetch trap recorded ' + trapHits.length + ' api.anthropic.com hit(s): ' + JSON.stringify(trapHits));
  }

  // E2E in the consumer (section-4 env contract); --output traces land under
  // <evidence>/e2e. Missing script or non-zero exit fails the run.
  const packageJson = JSON.parse(fs.readFileSync(path.join(consumer.root, 'package.json'), 'utf8')) as { scripts?: Record<string, string> };
  if (typeof packageJson.scripts?.[E2E_SCRIPT_NAME] !== 'string') {
    throw new Error('consumer package.json has no ' + E2E_SCRIPT_NAME + ' script (brief-4 package script must land before the run)');
  }
  const sitesJson = writeSitesJson(paths, evidenceDir);
  const e2e = runNpm(['run', E2E_SCRIPT_NAME], consumer.root, {
    SATELLITE_REPLAY_EVIDENCE_DIR: evidenceDir,
    SATELLITE_REPLAY_SITES_JSON: sitesJson,
  });
  if (e2e.code !== 0) {
    throw new Error(E2E_SCRIPT_NAME + ' failed (exit ' + e2e.code + '): ' + e2e.stderr.slice(-1500));
  }

  const extension: SatelliteReplayExtension = {
    phase_events: events,
    fault,
    tracked_bytes: consumer.tracked_bytes,
  };
  const receipt: TraceReceipt<SatelliteReplayExtension> = {
    label: 'live',
    source_revision: consumer.revision,
    sessions,
    gates,
    extension,
  };
  const receiptPath = path.join(evidenceDir, 'receipt.json');
  writeJson(receiptPath, receipt);
  console.log('evidence: ' + evidenceDir);
  console.log('consumer: ' + consumer.root);
  console.log('receipt: ' + receiptPath);
  console.log('sessions: ' + sessions.length + ' gates: ' + gates.length + ' events: ' + events.length);
  console.log('fault: ' + fault.page_id + ' (gate named only this page; repair accepted repairs:[])');
  console.log('stopped: network-human-gate pending; per-site-domain-purchase never entered');
}

// ---------------------------------------------------------------------------
// Trial mode (pilot-trials): one orchestrator session runs network-plan to
// content-verify from a restored snapshot; the runner owns setup, the
// segment guard settings and observation, and writes run-ledger.jsonl plus
// trial-receipt.json. trial --record-snapshot records that snapshot.
// ---------------------------------------------------------------------------

const TRIAL_FIXTURES = path.join(ROOT, '.claude', 'workflow', 'scripts', 'fixtures', 'pilot-trials');
const TRIAL_SNAPSHOT_DIR = path.join(TRIAL_FIXTURES, 'snapshot');
const TRIAL_PROMPT = path.join(TRIAL_FIXTURES, 'orchestrator-prompt.md');
const TRIAL_SETTINGS_TEMPLATE = path.join(TRIAL_FIXTURES, 'trial-settings.template.json');
const TRIAL_LIMITS = path.join(TRIAL_FIXTURES, 'limits.json');
const TRIAL_GUARD = path.join(ROOT, '.claude', 'workflow', 'scripts', 'trial-segment-guard.ts');
const TRIAL_GUARD_PLACEHOLDER = '{{TRIAL_GUARD_COMMAND}}';
const FIXTURE_CONFIG = path.join(ROOT, '.claude', 'workspaces', 'seo', 'satellite-network', 'test', 'fixture-network', 'control', 'satellite-network-config.json');
const TRIAL_GRACE_MS = 180_000;
const TRIAL_POLL_MS = 5_000;
const LEASE_REL = '.spec/orchestrator/session-lease.json';
const PHASE_ACTOR_MODULE = '.claude/hooks/infrastructure/phase-actor.ts';
// The valid alternative plan runs to the segment end; defect probes end once decided.
const ALTERNATIVE_PLAN_CASES: readonly string[] = ['C3'];
const PENDING_GATE_STATUSES: readonly string[] = ['awaiting_user'];
const SNAPSHOT_FILES: readonly string[] = [
  '.spec/config.md',
  '.spec/orchestrator/state.md',
  '.spec/orchestrator/git-config.yaml',
  '.spec/workspaces/seo/orchestrator/state.md',
  '.spec/workspaces/seo/orchestrator/.hook-state.json',
];

type CaseSource = { builtin: string } | { file: string };
interface TrialArgs { kind: 'measured' | 'probe'; revision: string; caseSource: CaseSource | null; limitMinutes: number; evidenceArg: string | null }
type JsonObject = Record<string, unknown>;
const isJsonObject = (v: unknown): v is JsonObject => typeof v === 'object' && v !== null && !Array.isArray(v);

function readJsonObject(file: string): JsonObject {
  const parsed: unknown = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (!isJsonObject(parsed)) throw new Error(file + ' is not a JSON object');
  return parsed;
}

function readTrialLimits(): { first: number; cap: number } {
  const raw = readJsonObject(TRIAL_LIMITS);
  if (typeof raw.measured_first_limit_minutes !== 'number' || typeof raw.cap_minutes !== 'number') {
    throw new Error(TRIAL_LIMITS + ' lacks numeric measured_first_limit_minutes or cap_minutes');
  }
  return { first: raw.measured_first_limit_minutes, cap: raw.cap_minutes };
}

function parseTrialArgs(args: string[]): TrialArgs {
  const known = ['--kind', '--revision', '--case', '--case-file', '--limit-minutes', '--evidence-dir'];
  const unknownFlags = args.filter((a, i) => a.startsWith('-') && !known.includes(a) && !known.includes(args[i - 1] ?? ''));
  if (unknownFlags.length > 0) fail('unknown trial flag(s): ' + unknownFlags.join(' ') + '\n' + USAGE);
  const kind = argValue(args, '--kind');
  if (kind !== 'measured' && kind !== 'probe') fail('trial needs --kind measured|probe\n' + USAGE);
  const caseId = argValue(args, '--case');
  const caseFile = argValue(args, '--case-file');
  if (kind === 'probe' && (caseId === null) === (caseFile === null)) fail('a probe needs exactly one of --case <id> or --case-file <path>');
  if (kind === 'measured' && (caseId !== null || caseFile !== null)) fail('a measured trial plants nothing; drop --case/--case-file');
  const limits = readTrialLimits();
  const limitArg = argValue(args, '--limit-minutes');
  const limitMinutes = limitArg === null ? limits.first : Number(limitArg);
  if (!Number.isInteger(limitMinutes) || limitMinutes < 1) fail('--limit-minutes must be a positive integer, got ' + String(limitArg));
  if (limitMinutes > limits.cap) fail('--limit-minutes ' + limitMinutes + ' exceeds the ' + limits.cap + '-minute trial cap');
  return {
    kind,
    revision: argValue(args, '--revision') ?? 'HEAD',
    caseSource: caseId !== null ? { builtin: caseId } : caseFile !== null ? { file: path.resolve(caseFile) } : null,
    limitMinutes,
    evidenceArg: argValue(args, '--evidence-dir'),
  };
}

// A fresh evidence dir per trial (plan D3): an existing one is refused.
function freshEvidenceDir(evidenceArg: string | null, defaultName: string): string {
  const dir = path.resolve(evidenceArg ?? path.join(ROOT, '.temp', 'pilot-trials', defaultName + '-' + nowIso().replace(/[-:.]/g, '') + '-' + crypto.randomBytes(3).toString('hex')));
  if (fs.existsSync(dir)) fail('evidence dir already exists, refusing to reuse it: ' + dir);
  fs.mkdirSync(path.dirname(dir), { recursive: true });
  fs.mkdirSync(dir);
  return dir;
}

function fixtureNetworkId(): string {
  const id = readJsonObject(FIXTURE_CONFIG).network_id;
  if (typeof id !== 'string') throw new Error(FIXTURE_CONFIG + ' has no network_id');
  return id;
}

function configSiteIds(configPath: string): string[] {
  const sites = readJsonObject(configPath).sites;
  if (!Array.isArray(sites)) throw new Error(configPath + ' has no sites array');
  return sites.map((site: unknown): string => {
    if (!isJsonObject(site) || typeof site.site_id !== 'string') throw new Error(configPath + ' has a site without site_id');
    return site.site_id;
  });
}

function shellQuote(value: string): string {
  return "'" + value.split("'").join("'\\''") + "'";
}

// Plan D5: R's own readers must see network-plan current, no pending
// checkpoint gate and no session lease, else the trial cannot start.
function readBackTrialState(consumerRoot: string, paths: ConsumerPaths): void {
  const stateRel = path.relative(consumerRoot, paths.wsStatePath);
  if (!fs.existsSync(paths.wsStatePath)) throw new TrialSetupStop(stateRel, 'state-missing', 'no workspace state after restore');
  const phase = ((): string => {
    try {
      return readWorkspacePhase(paths).phase;
    } catch (error) {
      throw new TrialSetupStop(stateRel, 'state-unreadable', (error as Error).message);
    }
  })();
  if (phase !== 'network-plan') throw new TrialSetupStop(stateRel, 'state-phase-mismatch', 'phase is ' + phase + ', expected network-plan');
  const code =
    'const pa=await import(' + JSON.stringify('file://' + path.join(consumerRoot, PHASE_ACTOR_MODULE)) + ');' +
    'const hs=await import(' + JSON.stringify('file://' + path.join(consumerRoot, HOOK_STATE_MODULE)) + ');' +
    'const r=pa.readEffectivePhaseSnapshot();' +
    "if(r.kind!=='snapshot'||r.resolution.status!=='resolved'){process.stdout.write(JSON.stringify({error:r.resolution}));process.exit(1);}" +
    'const i=r.snapshot.currentPhaseIndex;const gate=hs.getCheckpointGate();' +
    'process.stdout.write(JSON.stringify({phase:r.snapshot.phase,index_phase:i===null?null:(r.resolution.phases[i]?.name??null),gate_status:gate===null?null:gate.status}));';
  const read = spawnBun(['-e', code], consumerRoot);
  const lastLine = read.stdout.trim().split('\n').pop() ?? '';
  if (read.code !== 0) throw new TrialSetupStop(stateRel, 'state-unreadable-at-revision', 'exit ' + read.code + ': ' + lastLine + ' ' + read.stderr.slice(0, 1500));
  const seen = JSON.parse(lastLine) as { phase: string | null; index_phase: string | null; gate_status: string | null };
  if (seen.phase !== 'network-plan' || seen.index_phase !== 'network-plan') {
    throw new TrialSetupStop(stateRel, 'state-phase-mismatch', 'revision readers see phase ' + String(seen.phase) + ' at index phase ' + String(seen.index_phase));
  }
  if (seen.gate_status !== null && PENDING_GATE_STATUSES.includes(seen.gate_status)) {
    throw new TrialSetupStop(path.relative(consumerRoot, paths.hookStateFile), 'checkpoint-pending', 'checkpoint gate status ' + seen.gate_status);
  }
  if (fs.existsSync(path.join(consumerRoot, LEASE_REL))) throw new TrialSetupStop(LEASE_REL, 'lease-held', 'a session lease is held after restore');
}

// Plan N9: trial values reach the guard inside its hook command, so the
// session env stays the allowlist.
function writeTrialSettings(evidenceDir: string, guard: { statePath: string; guardLog: string; holdPath: string | null }): string {
  const template = readJsonObject(TRIAL_SETTINGS_TEMPLATE);
  const hooks = isJsonObject(template.hooks) && Array.isArray(template.hooks.PreToolUse) ? template.hooks.PreToolUse : [];
  const entry: unknown = hooks[0];
  const hook: unknown = isJsonObject(entry) && Array.isArray(entry.hooks) ? entry.hooks[0] : null;
  if (hooks.length !== 1 || !isJsonObject(entry) || entry.matcher !== 'Skill' || !isJsonObject(hook) || hook.command !== TRIAL_GUARD_PLACEHOLDER) {
    throw new Error(TRIAL_SETTINGS_TEMPLATE + ' must hold one PreToolUse Skill hook whose command is ' + TRIAL_GUARD_PLACEHOLDER);
  }
  hook.command = [
    'TRIAL_STATE_PATH=' + shellQuote(guard.statePath),
    'TRIAL_GUARD_LOG=' + shellQuote(guard.guardLog),
    ...(guard.holdPath === null ? [] : ['TRIAL_PLANT_HOLD=' + shellQuote(guard.holdPath)]),
    shellQuote(process.execPath),
    shellQuote(TRIAL_GUARD),
  ].join(' ');
  const settingsPath = path.join(evidenceDir, 'trial-settings.json');
  writeJson(settingsPath, template);
  return settingsPath;
}

function captureFiles(captureDir: string, prefix: string): JsonObject[] {
  return fs.readdirSync(captureDir).filter((name) => name.startsWith(prefix) && name.endsWith('.json')).map((name) => readJsonObject(path.join(captureDir, name)));
}

// Plan N7: the trial consumer is used by this trial only, so its captures
// name the orchestrator session and its fork children.
function captureSessionIds(captureDir: string): string[] {
  return [...new Set(captureFiles(captureDir, '').map((c) => c.session_id).filter((id): id is string => typeof id === 'string' && id !== ''))];
}

// SubagentStop captures carry agent_transcript_path (subagentstop-skill.ts).
function childTranscriptPaths(captureDir: string): string[] {
  return captureFiles(captureDir, 'subagentstop-')
    .map((c) => (typeof c.agent_transcript_path === 'string' ? c.agent_transcript_path : typeof c.agentTranscriptPath === 'string' ? c.agentTranscriptPath : null))
    .filter((p): p is string => p !== null && p !== '');
}

function readPlantRecord(file: string): PlantRecord {
  const raw = readJsonObject(file);
  if (typeof raw.case_id !== 'string' || typeof raw.target_rel !== 'string' || typeof raw.before_sha256 !== 'string'
    || (raw.unit_id !== null && typeof raw.unit_id !== 'string') || (raw.after_sha256 !== null && typeof raw.after_sha256 !== 'string')) {
    throw new Error(file + ' is not a plant record');
  }
  return { case_id: raw.case_id, target_rel: raw.target_rel, unit_id: raw.unit_id as string | null, before_sha256: raw.before_sha256, after_sha256: raw.after_sha256 as string | null };
}

const LOG_READ_TOOLS: readonly string[] = ['Read', 'Grep', 'Bash'];
const LOG_READ_MARKERS: readonly string[] = ['logs/', '.temp/hook-capture', '/.claude/projects/'];

// Plan D15: the session's own Read, Grep or Bash calls on logs, captures or
// transcripts, counted outside rounds.
function countLogReadCalls(sessionLines: JsonObject[], transcripts: string[]): number {
  const markers = [...LOG_READ_MARKERS, ...transcripts];
  const ids = new Set<string>();
  for (const line of sessionLines) {
    const message = line.message;
    if (line.type !== 'assistant' || !isJsonObject(message) || !Array.isArray(message.content)) continue;
    for (const block of message.content) {
      if (!isJsonObject(block) || block.type !== 'tool_use' || typeof block.name !== 'string' || !LOG_READ_TOOLS.includes(block.name)) continue;
      const input = JSON.stringify(block.input ?? {});
      if (markers.some((m) => input.includes(m))) ids.add(typeof block.id === 'string' ? block.id : input);
    }
  }
  return ids.size;
}

function parseModelUsage(raw: unknown): Record<string, { inputTokens: number; outputTokens: number; costUSD?: number }> | null {
  if (!isJsonObject(raw)) return null;
  const entries = Object.entries(raw).map(([model, usage]) => {
    if (!isJsonObject(usage) || typeof usage.inputTokens !== 'number' || typeof usage.outputTokens !== 'number') {
      throw new Error('result modelUsage entry ' + model + ' lacks numeric inputTokens/outputTokens');
    }
    return [model, { inputTokens: usage.inputTokens, outputTokens: usage.outputTokens, ...(typeof usage.costUSD === 'number' ? { costUSD: usage.costUSD } : {}) }] as const;
  });
  return Object.fromEntries(entries);
}

// Plan D17: never added to the parent total; unknown when no child
// transcript can be read.
function trialForkCost(result: JsonObject | null, sessionLines: JsonObject[], transcripts: string[]): { covers_fork_children: boolean | 'unknown'; fork_children_usd: number | null } {
  const parentModelUsage = result === null ? null : parseModelUsage(result.modelUsage);
  if (parentModelUsage === null || transcripts.length === 0 || !transcripts.every((t) => fs.existsSync(t))) return { covers_fork_children: 'unknown', fork_children_usd: null };
  const childUsage = transcripts.map((t) => assistantUsage(readJsonlLines(t))).reduce((acc: Record<string, { inputTokens: number; outputTokens: number }>, usage) => {
    for (const [model, u] of Object.entries(usage)) {
      const prev = acc[model] ?? { inputTokens: 0, outputTokens: 0 };
      acc[model] = { inputTokens: prev.inputTokens + u.inputTokens, outputTokens: prev.outputTokens + u.outputTokens };
    }
    return acc;
  }, {});
  return forkCostCoverage({ parentModelUsage, parentOwnUsage: assistantUsage(sessionLines), childUsage });
}

function stopSetup(evidenceDir: string, stop: TrialSetupStop): never {
  fs.writeFileSync(path.join(evidenceDir, 'run-ledger.jsonl'), JSON.stringify(setupStopLine({ input: stop.input, code: stop.code, diagnostic: stop.message })) + '\n');
  writeJson(path.join(evidenceDir, 'setup-stop.json'), { input: stop.input, code: stop.code, diagnostic: stop.message, at: nowIso() });
  console.error('[run-satellite-live-replay] trial setup stop: ' + stop.message);
  console.error('evidence: ' + evidenceDir);
  process.exit(3);
}

export function restoreTrialInputs(consumerRoot: string): void {
  restoreSnapshot(consumerRoot, TRIAL_SNAPSHOT_DIR);
  const titleSchema = '.claude/skills/arch-discover-providers/schemas/about-titles.schema.json';
  if (!fs.existsSync(path.join(consumerRoot, titleSchema))) return;

  const paths = consumerPaths(consumerRoot, fixtureNetworkId());
  // research-worker-commands binding decision 3: the framework fixture input
  // is staged under the consumer root before the script call.
  const titlesScratch = path.join(consumerRoot, '.temp', 'live-replay', 'about-titles-research.json');
  fs.mkdirSync(path.dirname(titlesScratch), { recursive: true });
  fs.copyFileSync(path.join(ROOT, PILOT_ABOUT_TITLES_REL), titlesScratch);
  const result = spawnBun([
    RESEARCH_SCRIPTS + '/build-pools.ts',
    '--about-titles', titlesScratch,
    '--network-config', paths.configPath,
    '--output-dir', path.join(paths.artifactRoot, '00-network'),
  ], consumerRoot, { CLAUDE_PROJECT_DIR: consumerRoot });
  if (result.code !== 0) {
    throw new TrialSetupStop(PILOT_ABOUT_TITLES_REL, 'about-titles-freeze-failed', 'exit ' + result.code + ': ' + result.stderr.trim());
  }
}

async function runTrial(args: TrialArgs): Promise<void> {
  const runnerRevision = runGit(['rev-parse', 'HEAD'], ROOT);
  const consumerSha = runGit(['rev-parse', '--verify', args.revision + '^{commit}'], ROOT);
  const plantCase: PlantCase | null = args.caseSource === null ? null : loadCase(args.caseSource);
  const evidenceDir = freshEvidenceDir(args.evidenceArg, consumerSha.slice(0, 12) + '-' + args.kind + '-' + (plantCase?.id ?? 'none'));
  const startedAt = nowIso();
  const consumer = await createReplayConsumer(evidenceDir, { revision: args.revision });
  applyConsumerEnv(consumer);
  // Criterion 6: the consumer holds no .env file, tracked templates included.
  for (const rel of (fs.readdirSync(consumer.root, { recursive: true }) as string[]).filter((rel) => path.basename(rel).startsWith('.env'))) fs.rmSync(path.join(consumer.root, rel));

  const paths = consumerPaths(consumer.root, fixtureNetworkId());
  const guardLog = path.join(evidenceDir, 'segment-guard.jsonl');
  const plantRecordPath = path.join(evidenceDir, 'plant.json');
  const holdPath = plantCase !== null && plantCase.trigger_phase !== 'network-plan' ? path.join(evidenceDir, 'plant-hold.json') : null;
  const plantRoot = plantCase === null ? null : planRoot(plantCase) === 'consumer' ? consumer.root : paths.artifactRoot;
  const env = trialEnv(process.env, { consumerRoot: consumer.root, trapLogPath: consumer.trap_log_path });
  const settingsPath = ((): string => {
    try {
      restoreTrialInputs(consumer.root);
      readBackTrialState(consumer.root, paths);
      const written = writeTrialSettings(evidenceDir, { statePath: paths.wsStatePath, guardLog, holdPath });
      checkLogin(consumer.root, env);
      return written;
    } catch (error) {
      if (error instanceof TrialSetupStop) return stopSetup(evidenceDir, error);
      throw error;
    }
  })();

  if (plantCase !== null && plantRoot !== null) {
    if (holdPath === null) writeJson(plantRecordPath, applyPlant(plantRoot, configSiteIds(paths.configPath), plantCase));
    else writeJson(holdPath, { case_source: args.caseSource, root: plantRoot, site_ids: configSiteIds(paths.configPath), record_path: plantRecordPath });
  }

  const captureDir = path.join(consumer.root, CAPTURE_DIR_REL);
  fs.mkdirSync(captureDir, { recursive: true });
  const blockLedgerPath = path.join(path.resolve(consumer.root, runGit(['rev-parse', '--git-common-dir'], consumer.root)), 'tamdoma-blocks.jsonl');
  const collect = (interruptedSessionJsonl?: string): ReturnType<typeof collectAttempts> => collectAttempts({ consumerRoot: consumer.root, captureDir, blockLedgerPath, guardLogPath: guardLog, sessionIds: captureSessionIds(captureDir), interruptedSessionJsonl });
  const probeDecided = (c: PlantCase): boolean => {
    if (!fs.existsSync(plantRecordPath)) return false;
    const phase = readStatePhase(paths.wsStatePath);
    if (phase !== null && phaseCompleted(phase, c.observe_until)) return true;
    // Hooks write captures in place while the session runs, so a poll can read
    // one half written; that tick is undecided and the next poll reads it whole.
    let attempts: ReturnType<typeof collect>['attempts'];
    try {
      attempts = collect().attempts;
    } catch (error) {
      if (error instanceof SyntaxError) return false;
      throw error;
    }
    const judged = judgeProbe({ ledger: buildLedger(attempts, null), plant: readPlantRecord(plantRecordPath), observeUntilCompleted: false, targetNowSha256: null });
    return judged.outcome === 'caught';
  };
  const prompt = fs.readFileSync(TRIAL_PROMPT, 'utf8');
  const sessionId = crypto.randomUUID();
  const end = await launchOrchestrator({
    consumerRoot: consumer.root,
    evidenceDir,
    env,
    argv: orchestratorArgv({ sessionId, settingsPath, prompt }),
    statePath: paths.wsStatePath,
    limitMs: args.limitMinutes * 60_000,
    graceMs: TRIAL_GRACE_MS,
    pollMs: TRIAL_POLL_MS,
    // Each poll archives gate receipts before a later gate run overwrites them;
    // a half-written capture waits for the next tick, as in probeDecided.
    onPoll: (): void => {
      try {
        collect();
      } catch (error) {
        if (!(error instanceof SyntaxError)) throw error;
      }
    },
    ...(plantCase !== null && !ALTERNATIVE_PLAN_CASES.includes(plantCase.id) ? { endWhen: (): boolean => probeDecided(plantCase) } : {}),
  });
  const endedAt = nowIso();

  const { attempts, incomplete } = collect(end.end === 'grace-kill' || end.end === 'time-limit' ? path.join(evidenceDir, 'session.jsonl') : undefined);
  const finalPhase = readStatePhase(paths.wsStatePath);
  const probe = ((): JsonObject | null => {
    if (plantCase === null || plantRoot === null) return null;
    if (!fs.existsSync(plantRecordPath)) return { case: plantCase.id, outcome: 'undecided', step: null, code: null, plant: null };
    const plant = readPlantRecord(plantRecordPath);
    const target = path.join(plantRoot, plant.target_rel);
    const judged = judgeProbe({
      ledger: buildLedger(attempts, null),
      plant,
      observeUntilCompleted: finalPhase !== null && phaseCompleted(finalPhase, plantCase.observe_until),
      targetNowSha256: fs.existsSync(target) ? sha256File(target) : null,
    });
    return { case: judged.case_id, outcome: judged.outcome, step: judged.step, code: judged.code, plant };
  })();
  const stopReason = trialStopReason({ end: end.end, finalPhase, probeDecided: probe !== null && (probe.outcome === 'caught' || probe.outcome === 'escaped') });
  const ledger = buildLedger(attempts, stopReason === null ? null : { reason: stopReason, at: endedAt });
  fs.writeFileSync(path.join(evidenceDir, 'run-ledger.jsonl'), ledger.map((line) => JSON.stringify(line) + '\n').join(''));

  const sessionLines = readJsonlLines(path.join(evidenceDir, 'session.jsonl'));
  const transcripts = childTranscriptPaths(captureDir);
  const manifest = readSnapshotManifest(TRIAL_SNAPSHOT_DIR);
  const receipt: JsonObject = {
    runner_revision: runnerRevision,
    consumer_revision: consumer.revision,
    kind: args.kind,
    case: plantCase?.id ?? null,
    snapshot_manifest_sha256: sha256File(path.join(TRIAL_SNAPSHOT_DIR, 'manifest.json')),
    frozen_input_set: { source_revision: manifest.source_revision, recorded_at: manifest.recorded_at, research_session_id: manifest.research_session_id, files: manifest.files },
    settings_identity: {
      argv_sha256: sha256Text(JSON.stringify(orchestratorArgv({ sessionId: '<session-id>', settingsPath: '<trial-settings>', prompt: '<prompt>' }))),
      settings_template_sha256: sha256File(TRIAL_SETTINGS_TEMPLATE),
      guard_sha256: sha256File(TRIAL_GUARD),
      init: sessionLines.find((line) => line.type === 'system' && line.subtype === 'init') ?? null,
    },
    prompt_sha256: sha256File(TRIAL_PROMPT),
    limit_minutes: args.limitMinutes,
    started_at: startedAt,
    ended_at: endedAt,
    wall_seconds: end.wall_seconds,
    end: end.end,
    final_phase: finalPhase,
    session_id: sessionId,
    rounds: countRounds(ledger),
    log_read_calls: countLogReadCalls(sessionLines, transcripts),
    incomplete_evidence: incomplete,
    cost: { ...end.cost, ...trialForkCost(end.result, sessionLines, transcripts) },
    probe,
  };
  const receiptPath = path.join(evidenceDir, 'trial-receipt.json');
  writeJson(receiptPath, receipt);
  console.log('evidence: ' + evidenceDir);
  console.log('receipt: ' + receiptPath);
  console.log('end: ' + end.end + ' wall_seconds: ' + end.wall_seconds + ' rounds: ' + String(receipt.rounds) + ' final phase: ' + String(finalPhase));
  const missing = checkTrialReceipt(receipt);
  if (missing.length > 0) fail('trial receipt is missing: ' + missing.join(', '));
}

function listFiles(consumerRoot: string, dir: string): string[] {
  return (fs.readdirSync(dir, { recursive: true }) as string[])
    .map((rel) => path.join(dir, rel))
    .filter((abs) => fs.statSync(abs).isFile())
    .map((abs) => path.relative(consumerRoot, abs).split(path.sep).join('/'));
}

// Plan D5: runs the real replay prefix once at HEAD and writes the snapshot
// (manifest plus files/<rel>) into the runner checkout.
async function recordTrialSnapshot(evidenceArg: string | null): Promise<void> {
  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  const evidenceDir = freshEvidenceDir(evidenceArg, head.slice(0, 12) + '-snapshot');
  const consumer = await createReplayConsumer(evidenceDir);
  const sessions: SessionRecord[] = [];
  const { paths } = await runReplayPrefix(consumer, [], sessions);
  const research = sessions[0] ?? fail('record-snapshot: the prefix recorded no network-research session');
  for (const rel of SNAPSHOT_FILES) {
    if (!fs.existsSync(path.join(consumer.root, rel))) fail('record-snapshot: ' + rel + ' is missing after the prefix');
  }
  const files = [...new Set([...SNAPSHOT_FILES, ...listFiles(consumer.root, paths.controlRoot), ...listFiles(consumer.root, paths.artifactRoot)])].sort();
  fs.rmSync(TRIAL_SNAPSHOT_DIR, { recursive: true, force: true });
  for (const rel of files) {
    const dest = path.join(TRIAL_SNAPSHOT_DIR, 'files', rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(path.join(consumer.root, rel), dest);
  }
  writeJson(path.join(TRIAL_SNAPSHOT_DIR, 'manifest.json'), {
    source_revision: consumer.revision,
    recorded_at: nowIso(),
    research_session_id: research.session_id,
    files: files.map((rel) => ({ path: rel, sha256: sha256File(path.join(TRIAL_SNAPSHOT_DIR, 'files', rel)) })),
  });
  console.log('evidence: ' + evidenceDir);
  console.log('snapshot: ' + TRIAL_SNAPSHOT_DIR + ' (' + files.length + ' files)');
}

async function runTrialCli(args: string[]): Promise<void> {
  if (args.includes('--record-snapshot')) {
    const extra = args.filter((a, i) => a !== '--record-snapshot' && a !== '--evidence-dir' && args[i - 1] !== '--evidence-dir');
    if (extra.length > 0) fail('trial --record-snapshot takes only --evidence-dir, got: ' + extra.join(' '));
    await recordTrialSnapshot(argValue(args, '--evidence-dir'));
    return;
  }
  await runTrial(parseTrialArgs(args));
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

export interface ReplayArgs {
  printPlan: boolean;
  evidenceDir: string | null;
  fixtureRoot: string | undefined;
}

// Full-run args. Unknown flags and flag values starting with '-' throw with
// the USAGE text the caller prints; --fixture-root is refused with
// --print-plan because plan printing rebuilds outputs from RECORDED_00_REL
// and never honors a case root.
export function parseReplayArgs(args: string[]): ReplayArgs {
  const printPlan = args.includes('--print-plan');
  const evidenceDir = argValue(args, '--evidence-dir');
  const fixtureArg = argValue(args, '--fixture-root');
  const known = ['--evidence-dir', '--print-plan', '--fixture-root'];
  const takesValue = ['--evidence-dir', '--fixture-root'];
  const unknown = args.filter((a, i) => a.startsWith('-') && !known.includes(a) && !takesValue.includes(args[i - 1] ?? ''));
  if (unknown.length > 0) throw new Error('unknown flag(s): ' + unknown.join(' '));
  if (printPlan && fixtureArg !== null) {
    throw new Error('--print-plan builds from the recorded fixture and takes no --fixture-root');
  }
  return {
    printPlan,
    evidenceDir,
    fixtureRoot: fixtureArg === null ? undefined : path.resolve(fixtureArg),
  };
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(USAGE + '\n');
    return;
  }
  if (args[0] === 'trial') {
    await runTrialCli(args.slice(1));
    return;
  }
  let parsed: ReplayArgs;
  try {
    parsed = parseReplayArgs(args);
  } catch (error) {
    fail((error as Error).message + '\n' + USAGE);
  }

  // A missing control config or 00-network in a named fixture root fails
  // here, before any consumer is built or session runs, naming the path.
  if (parsed.fixtureRoot !== undefined) {
    const required = [
      path.join(parsed.fixtureRoot, 'control', 'satellite-network-config.json'),
      path.join(parsed.fixtureRoot, '00-network'),
    ];
    const missing = required.filter((rel) => !fs.existsSync(rel));
    if (missing.length > 0) fail('--fixture-root is missing: ' + missing.join(' '));
  }

  const head = runGit(['rev-parse', 'HEAD'], ROOT);
  const evidenceDir = path.resolve(parsed.evidenceDir ?? path.join(ROOT, '.temp', 'satellite-live-replay', head));

  try {
    if (parsed.printPlan) {
      const scratchDir = fs.mkdtempSync(path.join(os.tmpdir(), 'satellite-live-replay-plan-'));
      try {
        const scratch = await createReplayConsumer(scratchDir, { allowDirtySource: true });
        applyConsumerEnv(scratch);
        const { network_id: networkId } = await seedFixtureNetwork(scratch);
        await printPlan(scratch, consumerPaths(scratch.root, networkId), networkId, evidenceDir);
      } finally {
        fs.rmSync(scratchDir, { recursive: true });
      }
      return;
    }
    await runReplay(evidenceDir, parsed.fixtureRoot);
  } catch (error) {
    if (error instanceof DirtyWorktreeError) {
      console.error('[run-satellite-live-replay] ' + error.message);
      process.exit(2);
    }
    throw error;
  }
}

if (import.meta.main) {
  main().catch((error) => {
    if (error instanceof DirtyWorktreeError) {
      console.error('[run-satellite-live-replay] ' + error.message);
      process.exit(2);
    }
    console.error('[run-satellite-live-replay] FAILED: ' + ((error as Error).stack ?? String(error)));
    process.exit(1);
  });
}
