#!/usr/bin/env bun
/**
 * CHECK SATELLITE LIVE REPLAY - verifies a live-replay receipt against the C1
 * invariant set: completed phase events equal the v2 manifest prefix through
 * the pending network-human-gate, no purchase or deploy event, the
 * content-verify repair round runs failed gate -> one-page repair batch ->
 * finalize -> accepted gate, zero trap hits, no API key in session env
 * material, content batches hold one site and at most 8 pages, every fixture
 * site type plus the non-hvac multi-city geography appear, no Astro marker or
 * anonymizer summary in new-route output, build-record dist hash equals the
 * audited dist, each site has exactly one fresh review_results entry, every
 * worker transcript shows its pinned model/effort, the receipt revision equals
 * HEAD, consumer package.json/bun.lock bytes equal HEAD, and the E2E exited 0
 * with one trace per site plus the STATUS trace. First failure wins; the
 * failure name is stable kebab-case. Prints {"pass":bool,"failure":name|null};
 * exit 0 only when all invariants hold.
 *
 * Paths inside the receipt resolve relative to the evidence dir: the consumer
 * lives at <evidence>/consumer, paths under a recorded session cwd rebase onto
 * it, other existing absolute paths (transcripts) are used verbatim, and
 * remaining leading-slash paths are consumer-repo-relative.
 *
 * Usage: bun .claude/workflow/scripts/check-satellite-live-replay.ts --receipt <path>
 */

import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { execFileSync } from 'child_process';
import {
  checkChildTier,
  type SkillDispatchRecord,
  type TierCheck,
  type TraceReceipt,
  type TranscriptEntry,
} from './lib/session-trace';
import { parseTrapLog } from './lib/satellite-replay-consumer';
import type { PhaseEvent, SatelliteReplayExtension } from './run-satellite-live-replay';
import { defaultRoot } from './shared-utils';
import {
  parseReviewEnvelopeValue,
  parseSiteReview,
  reviewFreshnessSync,
  ReviewRecordHalt,
  type ReviewResult,
} from '../../skills/_shared/libraries/satellite-review-records';
import { BuildRecordHalt, parseBuildRecord } from '../../skills/_shared/libraries/build-record';
import { treeHashSync } from '../../skills/_shared/libraries/tree-hash';

export interface CheckResult {
  pass: boolean;
  failure: string | null;
}

type Receipt = TraceReceipt<SatelliteReplayExtension>;

interface NetworkConfig {
  client?: { industry?: unknown };
  sites?: { site_id?: unknown; site_type?: unknown; target_city?: unknown }[];
}

interface Ctx {
  evidenceDir: string;
  consumer: string;
  receipt: Receipt;
  events: PhaseEvent[];
  dispatchByToolUse: Map<string, SkillDispatchRecord>;
  config: NetworkConfig;
  networkId: string;
  networkRoot: string;
}

const PASS: CheckResult = { pass: true, failure: null };

function fail(failure: string): CheckResult {
  return { pass: false, failure };
}

// The v2 manifest prefix the run executes: every phase before the pending
// checkpoint. network-human-gate is never entered; purchase and deploy never run.
const EXECUTED_PREFIX = [
  'foundation-init',
  'network-research',
  'network-plan',
  'content-prep',
  'content-writing',
  'content-finalize',
  'content-review',
  'content-verify',
  'network-photo-gate',
  'network-homepage-design',
  'network-build',
  'review-prep',
  'network-rendered-review',
  'network-review-verify',
];
const PURCHASE_DEPLOY = ['per-site-domain-purchase', 'network-deploy'];
const EXPECTED_SITE_TYPES = ['partner_business', 'review_or_comparison', 'info_or_blog', 'local_qa'];
const CONTENT_PAGE_CAP = 8;
const ASTRO_MARKER = '_' + 'astro';
const ANONYMIZER_SUMMARY = 'anonymizer' + '-summary.json';

function sha256File(filePath: string): string {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function readJson(filePath: string): Record<string, unknown> {
  return JSON.parse(fs.readFileSync(filePath, 'utf8')) as Record<string, unknown>;
}

function parseJsonl(filePath: string): TranscriptEntry[] {
  return fs
    .readFileSync(filePath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line) => JSON.parse(line) as TranscriptEntry);
}

function* walk(dir: string): Generator<string> {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(p);
    else if (entry.isFile()) yield p;
  }
}

// Paths inside the receipt resolve relative to the evidence dir. Absolute
// paths under the recorded session cwd rebase onto <evidence>/consumer (the
// original tree may be gone); other existing absolute paths (transcripts) are
// used verbatim; remaining leading-slash paths are consumer-repo-relative.
function resolvePath(value: string, ctx: Ctx): string {
  if (!path.isAbsolute(value)) return path.resolve(ctx.consumer, value);
  for (const session of ctx.receipt.sessions) {
    if (value.startsWith(session.cwd + path.sep)) {
      return path.join(ctx.consumer, value.slice(session.cwd.length + 1));
    }
  }
  if (fs.existsSync(value)) return value;
  return path.resolve(ctx.consumer, value.replace(/^\/+/, ''));
}

function liveHead(): string {
  try {
    return execFileSync('git', ['-C', defaultRoot(), 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  } catch (error) {
    console.error('check-satellite-live-replay: git rev-parse HEAD failed: ' + String(error));
    process.exit(2);
  }
}

function headSha256(rel: string): string {
  const bytes = execFileSync('git', ['-C', defaultRoot(), 'show', 'HEAD:' + rel]);
  return crypto.createHash('sha256').update(bytes).digest('hex');
}

// ---------------------------------------------------------------------------
// Context and minimal shape
// ---------------------------------------------------------------------------

function loadCtx(receiptPath: string): { ctx: Ctx } | { result: CheckResult } {
  const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8')) as Receipt;
  const evidenceDir = path.dirname(path.resolve(receiptPath));
  const consumer = path.join(evidenceDir, 'consumer');
  const ext = receipt.extension;
  if (
    receipt.label !== 'live' ||
    !Array.isArray(receipt.sessions) || receipt.sessions.length === 0 ||
    !Array.isArray(receipt.gates) || receipt.gates.length !== 3 ||
    !ext || !Array.isArray(ext.phase_events) ||
    typeof ext.fault?.page_id !== 'string' ||
    !Array.isArray(ext.tracked_bytes) || ext.tracked_bytes.length === 0
  ) {
    return { result: fail('shape-invalid') };
  }
  const dispatchByToolUse = new Map<string, SkillDispatchRecord>();
  for (const session of receipt.sessions) {
    for (const dispatch of session.dispatches ?? []) {
      dispatchByToolUse.set(dispatch.tool_use_id, dispatch);
    }
  }
  const configGlob = path.join(consumer, '.spec', 'workspaces', 'seo', 'satellite-network');
  const configPath = fs.existsSync(configGlob)
    ? fs.readdirSync(configGlob)
        .map((d) => path.join(configGlob, d, 'satellite-network-config.json'))
        .find((p) => fs.existsSync(p))
    : undefined;
  if (configPath === undefined) return { result: fail('shape-invalid') };
  const config = readJson(configPath) as NetworkConfig;
  if (!Array.isArray(config.sites)) return { result: fail('shape-invalid') };
  const networkId = path.basename(path.dirname(configPath));
  return {
    ctx: {
      evidenceDir,
      consumer,
      receipt,
      events: ext.phase_events,
      dispatchByToolUse,
      config,
      networkId,
      networkRoot: path.join(consumer, 'seo', 'satellite-network', networkId),
    },
  };
}

// ---------------------------------------------------------------------------
// Phase events
// ---------------------------------------------------------------------------

// content-review must be a real write-review-copy session, not an advance.
function checkReviewSession(ctx: Ctx): CheckResult | null {
  const reviewEvents = ctx.events.filter((e) => e.phase === 'content-review');
  return reviewEvents.length > 0 && reviewEvents.every((e) => ctx.dispatchByToolUse.get(e.tool_use_id)?.skill === 'write-review-copy')
    ? null
    : fail('review-not-dispatched');
}

function checkPhaseEvents(ctx: Ctx): CheckResult | null {
  if (ctx.events.some((e) => PURCHASE_DEPLOY.includes(e.phase))) return fail('purchase-or-deploy-event');
  if (ctx.events.some((e) => !EXECUTED_PREFIX.includes(e.phase))) return fail('phase-past-gate');
  const completed = ctx.events.filter((e) => e.event === 'completed').map((e) => e.phase);
  if (completed.join('\n') !== EXECUTED_PREFIX.join('\n')) return fail('phase-order');
  return null;
}

// The repair round under content-verify: failed gate-1 dispatch+failure, one
// repair-batch session dispatch, one script dispatch (finalize rerun), the
// review-due halt of gate-2 (no completion, no receipt gate), one
// write-review-copy re-review session dispatch, then the accepted gate-3
// window — dispatch, one write-satellite-content copy-judgment session inside
// the window, completion. The whole sequence is matched verbatim.
function checkRepairRound(ctx: Ctx): CheckResult | null {
  const verifyEvents = ctx.events.filter((e) => e.phase === 'content-verify');
  const tags = verifyEvents.map((e) => {
    if (ctx.dispatchByToolUse.has(e.tool_use_id)) return 'session:' + e.event;
    // Gate events carry the driver-synthesized tu-<gateId> id; real harness
    // dispatch ids never carry that prefix, and session ids that look like one
    // resolve through dispatchByToolUse first.
    if (e.tool_use_id.startsWith('tu-')) return 'gate:' + e.event + ':' + e.tool_use_id;
    return 'script:' + e.event;
  });
  const gates = ctx.receipt.gates;
  const expected = [
    'gate:dispatched:tu-' + gates[0].gate_handoff_id,
    'gate:failed:tu-' + gates[0].gate_handoff_id,
    'session:dispatched',
    'script:dispatched',
    'gate:dispatched:tu-content-verify-gate-2',
    'gate:failed:tu-content-verify-gate-2',
    'session:dispatched',
    'gate:dispatched:tu-content-verify-gate-3',
    'session:dispatched',
    'gate:completed:tu-content-verify-gate-3',
  ];
  if (tags.join('\n') !== expected.join('\n')) return fail('repair-round-order');
  // The session dispatched after the gate-2 failure and before the gate-3
  // dispatch is the write-review-copy re-review, not a second repair batch.
  const reReview = ctx.dispatchByToolUse.get(verifyEvents[6].tool_use_id);
  if (reReview?.skill !== 'write-review-copy') {
    return fail('repair-round-order');
  }
  // The session inside the gate-3 window is the write-satellite-content copy
  // judgment binding the post-review evidence, not another review or repair.
  if (ctx.dispatchByToolUse.get(verifyEvents[8].tool_use_id)?.skill !== 'write-satellite-content') {
    return fail('repair-round-order');
  }
  // The re-review's handoff is evidence: its unit_ids are exactly the due
  // scope of this recording, the one repair-rewritten page the receipt's
  // fault names. A missing or malformed handoff, or any other scope, means
  // the faulted page's rewrite went unreviewed.
  const handoffPath = resolvePath(reReview.handoff_path, ctx);
  let handoff: Record<string, unknown>;
  try {
    handoff = readJson(handoffPath);
  } catch {
    return fail('re-review-unscoped');
  }
  const unitIds = (handoff.inputs as { unit_ids?: unknown } | undefined)?.unit_ids;
  if (
    !Array.isArray(unitIds)
    || unitIds.length === 0
    || unitIds.some((id) => typeof id !== 'string' || /^[^/]+\/[^/]+$/.test(id) === false)
    || new Set(unitIds).size !== 1
    || unitIds[0] !== ctx.receipt.extension.fault.page_id
  ) {
    return fail('re-review-unscoped');
  }
  return null;
}

// ---------------------------------------------------------------------------
// Gates and repair scope
// ---------------------------------------------------------------------------

function checkGates(ctx: Ctx): CheckResult | null {
  const [failedGate, acceptedGate, reviewGate] = ctx.receipt.gates;
  for (const gate of ctx.receipt.gates) {
    const repairsPath = resolvePath(gate.repairs_path, ctx);
    if (!fs.existsSync(repairsPath)) return fail('shape-invalid');
    if (sha256File(repairsPath) !== gate.repairs_sha256) return fail('shape-invalid');
    const envelope = readJson(repairsPath) as { gate_handoff_id?: unknown; repairs?: { unit_id?: unknown }[] };
    if (envelope.gate_handoff_id !== gate.gate_handoff_id) return fail('shape-invalid');
    const unitIds = (envelope.repairs ?? []).map((r) => r.unit_id);
    if (unitIds.join('\n') !== gate.repair_unit_ids.join('\n')) return fail('shape-invalid');
    // The accepted content-verify gate binds its completing event: a gate
    // whose only event is the dispatch proves no acceptance happened.
    const phase = ctx.events.find((e) =>
      e.tool_use_id === 'tu-' + gate.gate_handoff_id
      && (gate !== acceptedGate || e.event === 'completed'))?.phase;
    if (phase === undefined) return fail('shape-invalid');
    if (gate === failedGate || gate === acceptedGate) {
      if (phase !== 'content-verify') return fail('shape-invalid');
    } else if (phase !== 'network-review-verify') return fail('shape-invalid');
  }
  if (failedGate.accepted) return fail('repair-round-order');
  if (failedGate.repair_unit_ids.join('\n') !== ctx.receipt.extension.fault.page_id) return fail('repair-scope');
  if (!acceptedGate.accepted || acceptedGate.repair_unit_ids.length !== 0) return fail('rerun-not-accepted');
  if (!reviewGate.accepted || reviewGate.repair_unit_ids.length !== 0) return fail('rerun-not-accepted');
  return null;
}

function checkRepairScope(ctx: Ctx): CheckResult | null {
  const repairDispatch = ctx.events
    .filter((e) => e.phase === 'content-verify' && e.event === 'dispatched')
    .map((e) => ctx.dispatchByToolUse.get(e.tool_use_id))
    .find((d) => d !== undefined);
  if (repairDispatch === undefined) return fail('shape-invalid');
  const handoffPath = resolvePath(repairDispatch.handoff_path, ctx);
  if (!fs.existsSync(handoffPath)) return fail('shape-invalid');
  const handoff = readJson(handoffPath) as {
    work?: { items?: { unit_id?: unknown }[] };
  };
  const unitIds = (handoff.work?.items ?? []).map((item) => item.unit_id);
  return unitIds.length === 1 && unitIds[0] === ctx.receipt.extension.fault.page_id
    ? null
    : fail('repair-scope');
}

// ---------------------------------------------------------------------------
// Batches, config coverage, new-route markers, build and review state
// ---------------------------------------------------------------------------

function checkBatches(ctx: Ctx): CheckResult | null {
  const dispatches = ctx.events
    .filter((e) => e.phase === 'content-writing' && e.event === 'dispatched')
    .map((e) => ctx.dispatchByToolUse.get(e.tool_use_id));
  if (dispatches.length === 0 || dispatches.some((d) => d === undefined)) return fail('shape-invalid');
  for (const dispatch of dispatches as SkillDispatchRecord[]) {
    const handoffPath = resolvePath(dispatch.handoff_path, ctx);
    if (!fs.existsSync(handoffPath)) return fail('shape-invalid');
    const handoff = readJson(handoffPath) as {
      work?: { items?: { unit_id?: unknown }[] };
    };
    const unitIds = (handoff.work?.items ?? []).map((item) => String(item.unit_id));
    if (unitIds.length > CONTENT_PAGE_CAP) return fail('batch-shape');
    if (new Set(unitIds.map((id) => id.split('/')[0])).size !== 1) return fail('batch-shape');
  }
  return null;
}

function checkConfig(ctx: Ctx): CheckResult | null {
  const types = new Set((ctx.config.sites ?? []).map((s) => s.site_type));
  if (EXPECTED_SITE_TYPES.some((t) => !types.has(t))) return fail('site-type-missing');
  const industry = String(ctx.config.client?.industry ?? '').toLowerCase();
  const cities = new Set((ctx.config.sites ?? []).map((s) => s.target_city));
  if (industry === 'hvac' || cities.size < 2) return fail('hvac-only-geography');
  return null;
}

function checkMarkers(ctx: Ctx): CheckResult | null {
  for (const site of ctx.config.sites ?? []) {
    const siteRoot = path.join(ctx.networkRoot, String(site.site_id));
    if (fs.existsSync(path.join(siteRoot, '07-build', ANONYMIZER_SUMMARY))) return fail('anonymizer-summary');
    const dist = path.join(siteRoot, '07-build', 'dist');
    if (!fs.existsSync(dist)) return fail('shape-invalid');
    for (const file of walk(dist)) {
      const rel = path.relative(dist, file).split(path.sep).join('/');
      if (rel.includes(ASTRO_MARKER) || fs.readFileSync(file, 'utf8').includes(ASTRO_MARKER)) {
        return fail('astro-marker');
      }
    }
  }
  return null;
}

async function checkBuild(ctx: Ctx): Promise<CheckResult | null> {
  for (const site of ctx.config.sites ?? []) {
    const siteRoot = path.join(ctx.networkRoot, String(site.site_id));
    let record: Awaited<ReturnType<typeof parseBuildRecord>>;
    try {
      record = await parseBuildRecord(siteRoot);
    } catch (error) {
      if (error instanceof BuildRecordHalt) return fail('shape-invalid');
      throw error;
    }
    const dist = path.join(siteRoot, '07-build', 'dist');
    if (record.dist_tree_hash !== treeHashSync(dist, [])) return fail('dist-hash-mismatch');
  }
  return null;
}

async function checkReview(ctx: Ctx): Promise<CheckResult | null> {
  const reviewGate = ctx.receipt.gates[2];
  let envelope: ReturnType<typeof parseReviewEnvelopeValue>;
  try {
    envelope = parseReviewEnvelopeValue(readJson(resolvePath(reviewGate.repairs_path, ctx)));
  } catch (error) {
    if (error instanceof ReviewRecordHalt) return fail('shape-invalid');
    throw error;
  }
  const results = envelope.review_results;
  const siteIds = (ctx.config.sites ?? []).map((s) => String(s.site_id));
  if (
    results.length !== siteIds.length ||
    siteIds.some((id) => results.filter((r) => r.site_id === id).length !== 1)
  ) {
    return fail('review-results-count');
  }
  for (const result of results as ReviewResult[]) {
    const siteRoot = path.join(ctx.networkRoot, result.site_id);
    let review: Awaited<ReturnType<typeof parseSiteReview>>;
    try {
      review = await parseSiteReview(siteRoot);
    } catch (error) {
      if (error instanceof ReviewRecordHalt) return fail('shape-invalid');
      throw error;
    }
    if (
      review.build_record_hash !== result.build_record_hash ||
      review.dist_tree_hash !== result.dist_tree_hash ||
      review.capture_manifest_hash !== result.capture_manifest_hash
    ) {
      return fail('review-hash-mismatch');
    }
    if (reviewFreshnessSync(siteRoot, result) !== 'fresh') return fail('review-hash-mismatch');
    if (result.result !== 'pass') return fail('review-failed');
  }
  return null;
}

// ---------------------------------------------------------------------------
// Trap, env, tiers, revision, tracked bytes, E2E
// ---------------------------------------------------------------------------

function checkTrap(ctx: Ctx): CheckResult | null {
  const trapLog = path.join(ctx.evidenceDir, 'trap.log');
  if (!fs.existsSync(trapLog)) return fail('trap-not-armed');
  let parsed: ReturnType<typeof parseTrapLog>;
  try {
    parsed = parseTrapLog(fs.readFileSync(trapLog, 'utf8'));
  } catch {
    return fail('shape-invalid');
  }
  // Hits are judged before the armed count: a hit with zero armed lines is
  // still a trap hit, never masked as a setup failure.
  if (parsed.hits.length > 0) return fail('trap-hit');
  return parsed.armed === 0 ? fail('trap-not-armed') : null;
}

function checkApiKey(ctx: Ctx): CheckResult | null {
  for (const session of ctx.receipt.sessions) {
    if (session.argv.some((arg) => /ANTHROPIC_API_KEY=|sk-ant-/.test(arg))) return fail('api-key-in-env');
  }
  for (const rel of ['.env', '.claude/settings.json', '.claude/settings.local.json']) {
    const file = path.join(ctx.consumer, rel);
    if (fs.existsSync(file) && fs.readFileSync(file, 'utf8').includes('sk-ant-')) {
      return fail('api-key-in-env');
    }
  }
  return null;
}

function checkTier(ctx: Ctx): CheckResult | null {
  for (const session of ctx.receipt.sessions) {
    const flag = (name: string): string | undefined => {
      const i = session.argv.indexOf(name);
      return i >= 0 ? session.argv[i + 1] : undefined;
    };
    const model = flag('--model');
    const effort = flag('--effort');
    if (model === undefined || effort === undefined) return fail('shape-invalid');
    for (const dispatch of session.dispatches) {
      const transcriptPath = resolvePath(dispatch.child_transcript_path, ctx);
      if (!fs.existsSync(transcriptPath)) return fail('shape-invalid');
      const tier: TierCheck = checkChildTier(
        { ...dispatch, child_transcript_path: transcriptPath },
        { path: transcriptPath, entries: parseJsonl(transcriptPath) },
        { model, effort },
      );
      if (!tier.pass) return tier;
    }
  }
  return null;
}

function checkRevision(ctx: Ctx): CheckResult | null {
  return ctx.receipt.source_revision === liveHead() ? null : fail('revision-mismatch');
}

function checkTrackedBytes(ctx: Ctx): CheckResult | null {
  for (const entry of ctx.receipt.extension.tracked_bytes) {
    if (entry.path !== 'package.json' && entry.path !== 'bun.lock') return fail('shape-invalid');
    const file = path.join(ctx.consumer, entry.path);
    if (!fs.existsSync(file)) return fail('tracked-bytes-mismatch');
    if (sha256File(file) !== entry.sha256 || entry.sha256 !== headSha256(entry.path)) {
      return fail('tracked-bytes-mismatch');
    }
  }
  return null;
}

function checkE2e(ctx: Ctx): CheckResult | null {
  const e2eDir = path.join(ctx.evidenceDir, 'e2e');
  if (!fs.existsSync(e2eDir)) return fail('e2e-trace-missing');
  const files = [...walk(e2eDir)];
  if (files.some((f) => path.basename(f) === 'error-context.md')) return fail('e2e-failure');
  const sitesJson = path.join(ctx.evidenceDir, 'sites.json');
  if (!fs.existsSync(sitesJson)) return fail('e2e-trace-missing');
  const sites = (readJson(sitesJson) as { sites?: unknown[] }).sites ?? [];
  const traces = files.filter((f) => path.basename(f) === 'trace.zip');
  return traces.length >= sites.length + 1 ? null : fail('e2e-trace-missing');
}

// ---------------------------------------------------------------------------
// Entry
// ---------------------------------------------------------------------------

export async function checkSatelliteLiveReplay(ctx: Ctx): Promise<CheckResult> {
  const syncChecks: ((ctx: Ctx) => CheckResult | null)[] = [
    checkRevision,
    checkPhaseEvents,
    checkReviewSession,
    checkRepairRound,
    checkGates,
    checkRepairScope,
    checkBatches,
    checkConfig,
    checkMarkers,
    checkTrap,
    checkApiKey,
    checkTier,
    checkTrackedBytes,
    checkE2e,
  ];
  for (const check of syncChecks) {
    const result = check(ctx);
    if (result !== null) return result;
  }
  return (await checkBuild(ctx)) ?? (await checkReview(ctx)) ?? PASS;
}

function argValue(args: string[], flag: string): string {
  const index = args.indexOf(flag);
  if (index < 0 || index + 1 >= args.length) {
    console.error('check-satellite-live-replay: missing ' + flag + ' <path>');
    process.exit(2);
  }
  return args[index + 1];
}

export async function main(): Promise<void> {
  const receiptPath = argValue(process.argv.slice(2), '--receipt');
  const loaded = loadCtx(receiptPath);
  const result = 'result' in loaded ? loaded.result : await checkSatelliteLiveReplay(loaded.ctx);
  console.log(JSON.stringify(result));
  process.exit(result.pass ? 0 : 1);
}

if (import.meta.main) {
  main().catch((error) => {
    console.error('check-satellite-live-replay: ' + ((error as Error).stack ?? String(error)));
    process.exit(2);
  });
}
