#!/usr/bin/env bun

import { createHash } from 'crypto';
import type { IssuePhase, ModelEffort } from '../lifecycle';
import type { AgentStatus } from './command-boundaries';
import { asString, optional, refuse, required } from './command-boundaries';
import type { JsonObject, RuntimeKind, Slot } from './driver-model';
import { BENCH_RETRY_COOLDOWN_MS, TRANSPORT_REPROBE_LIMIT } from './driver-model';
import type { PresentVersionedStatusRead } from './lifecycle-boundary-codec';
import { targetKey } from './lifecycle-boundary-codec';
import type { TargetRef, VersionedParsedRunStatus } from './lifecycle-boundary-model';
import type { DiscoveredPair, PairPane } from './pair-discovery';
import type { TranscriptBaseline, TranscriptUserTurn } from './prompt-templates';
import type { DriveAction } from './reducer-model';
import { ACTION_CLASSIFICATION, isRecoveryDriveAction } from './reducer-model';
import { oldestUnresolvedBlock } from './reducer-policy';
import type { PostconditionCapture, PostconditionDecision, PostconditionSuccessReason } from './transcript-policy';
import {
  MULTI_RECORD_ADVANCE_KEYS,
  PHASE_PROGRESS,
  actionArtifactFingerprint,
  completionRecordsAdvanced,
  openedBlockProgress,
  recoveryFollowOnProgress,
  resolvedBlockProgress
} from './transcript-policy';

function reachedTerminalMerge(after: PostconditionCapture): boolean {
  return (
    after.phase === 'D-merge' &&
    after.status.merge_verdicts?.a === 'merge-ready' &&
    after.status.merge_verdicts.b === 'merge-ready'
  );
}

function reachedGateOrTerminal(before: PostconditionCapture, after: PostconditionCapture): boolean {
  if (before.status.next_step === after.status.next_step) return false;
  const nextClass = ACTION_CLASSIFICATION[after.status.next_step];
  return nextClass.kind === 'operator-gate' || nextClass.kind === 'terminal' || reachedTerminalMerge(after);
}

function blockProgressReason(
  action: DriveAction,
  before: PostconditionCapture,
  after: PostconditionCapture
): PostconditionSuccessReason | undefined {
  if (openedBlockProgress(before.status, after.status)) return 'block-opened';
  if (!isRecoveryDriveAction(action)) return undefined;
  if (resolvedBlockProgress(action.blockId, before.status, after.status)) return 'block-resolved';
  return recoveryFollowOnProgress(action, after) ? 'block-resolved' : undefined;
}

function reviewProgressReason(
  action: DriveAction,
  before: PostconditionCapture,
  after: PostconditionCapture
): PostconditionSuccessReason | undefined {
  if (action.semanticKey !== 'check_review') return undefined;
  return before.status.merge_verdicts?.[action.slot] !== after.status.merge_verdicts?.[action.slot]
    ? 'record-advance'
    : undefined;
}

export function evaluateLifecycleProgress(
  action: DriveAction,
  before: PostconditionCapture,
  after: PostconditionCapture
): PostconditionSuccessReason | undefined {
  const blockProgress = blockProgressReason(action, before, after);
  if (blockProgress !== undefined) return blockProgress;
  if (actionArtifactFingerprint(action, before.artifacts) !== actionArtifactFingerprint(action, after.artifacts)) {
    return 'artifact-advance';
  }
  if (completionRecordsAdvanced(action, before.status, after.status)) return 'record-advance';
  const reviewProgress = reviewProgressReason(action, before, after);
  if (reviewProgress !== undefined) return reviewProgress;
  if (before.phase !== after.phase && PHASE_PROGRESS[before.phase].includes(after.phase)) return 'phase-progress';
  if (reachedGateOrTerminal(before, after)) return 'gate-or-terminal-successor';
  return undefined;
}

export function evaluatePostcondition(
  action: DriveAction,
  before: PostconditionCapture,
  after: PostconditionCapture,
  ended: ObservedEnd
): PostconditionDecision {
  const progress = evaluateLifecycleProgress(action, before, after);
  if (progress === 'block-opened' || progress === 'block-resolved') return { kind: 'success', reason: progress };
  if (ended.settledStatus === 'blocked') return { kind: 'stop', reason: 'blocked' };
  return progress === undefined
    ? { kind: 'stop', reason: 'settled-without-progress' }
    : { kind: 'success', reason: progress };
}

export function benchStateKey(capture: PostconditionCapture & { pair: DiscoveredPair }): string {
  const fingerprints = capture.artifacts.fingerprints;
  const activeBlockId = oldestUnresolvedBlock(capture.status)?.block_id;
  return [
    capture.phase,
    capture.status.next_step,
    capture.status.records['merge.landed'] ?? '<merge-not-landed>',
    ...(activeBlockId === undefined
      ? [
          fingerprints.planningA,
          fingerprints.planningB,
          fingerprints.planningPlan,
          fingerprints.implementationA,
          fingerprints.implementationB,
          fingerprints.implementationPlan
        ]
      : [activeBlockId]),
    ...(['a', 'b'] as const).map((slot) => {
      const pane = capture.pair.slots[slot];
      return `${slot}:${pane.sessionId}:${pane.status === 'blocked' ? 'blocked' : 'live'}`;
    })
  ].join('|');
}

export function fingerprintBenchStateKey(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export type BenchResumeFingerprint =
  | { kind: 'adopted-state'; value: string }
  | { kind: 'pair-context'; value: string }
  | { kind: 'postcondition-surface'; value: string };

// The identity of a dispatched action and nothing else. A bench recognizes the action it waits on;
// it never re-sends one, so it holds exactly what `pendingAction` compares. Keeping this narrower
// than `DriveAction` is what lets an owned bench outlive the driver run that recorded it: every
// field here is a plain string, so the record round-trips through a durable store without a codec
// that has to track the action union's fields.
export type BenchActionRef =
  { kind: 'standard'; id: string; slot: Slot } | { kind: 'recovery'; id: string; slot: Slot; blockId: string };

export function benchActionRef(action: DriveAction): BenchActionRef {
  return isRecoveryDriveAction(action)
    ? { kind: 'recovery', id: action.id, slot: action.slot, blockId: action.blockId }
    : { kind: 'standard', id: action.id, slot: action.slot };
}

// The exact surface a step failed to produce: the run-status successor it did not reach plus, per
// dispatched action, the artifact digest and completion records its own postcondition reads. Nothing
// else about the pair enters it, so a step benched on this key waits for its own inputs and is not
// re-sent by a neighbour acquiring a footprint, a pane status blip, or the other slot's artifact.
export function benchPostconditionSurfaceKey(actions: readonly DriveAction[], capture: PostconditionCapture): string {
  return [
    capture.phase,
    capture.status.next_step,
    ...[...actions]
      .sort((left, right) => `${left.id}:${left.slot}`.localeCompare(`${right.id}:${right.slot}`))
      .map((action) =>
        [
          action.id,
          action.slot,
          actionArtifactFingerprint(action, capture.artifacts),
          ...(MULTI_RECORD_ADVANCE_KEYS[action.id] ?? []).map((key) => capture.status.records[key] ?? '<unrecorded>'),
          ...(action.semanticKey === 'check_review'
            ? [capture.status.merge_verdicts?.[action.slot] ?? '<verdict-unrecorded>']
            : [])
        ].join(':')
      )
  ].join('|');
}

export function benchResumeFingerprintFromPostcondition(
  actions: readonly DriveAction[],
  capture: PostconditionCapture
): BenchResumeFingerprint {
  return { kind: 'postcondition-surface', value: benchPostconditionSurfaceKey(actions, capture) };
}

export function benchPairContextKey(
  phase: IssuePhase,
  status: VersionedParsedRunStatus,
  pair: DiscoveredPair,
  target: TargetRef
): string {
  const activeBlockId = oldestUnresolvedBlock(status)?.block_id ?? '<no-active-block>';
  return [
    phase,
    status.next_step,
    status.records['merge.landed'] ?? '<merge-not-landed>',
    activeBlockId,
    targetKey(target),
    pair.tabId,
    pair.label,
    ...(['a', 'b'] as const).map((slot) => {
      const pane = pair.slots[slot];
      return `${slot}:${pane.paneId}:${pane.sessionId}:${pane.status}`;
    })
  ].join('|');
}

export function benchResumeFingerprintFromCapture(
  capture: PostconditionCapture & { pair: DiscoveredPair; target: TargetRef }
): BenchResumeFingerprint {
  return { kind: 'adopted-state', value: benchStateKey(capture) };
}

export function benchResumeFingerprintFromPairContext(
  phase: IssuePhase,
  status: VersionedParsedRunStatus,
  pair: DiscoveredPair,
  target: TargetRef
): BenchResumeFingerprint {
  return { kind: 'pair-context', value: benchPairContextKey(phase, status, pair, target) };
}

export function benchResumeFingerprintFromAdopted(adopted: AdoptedPair): BenchResumeFingerprint {
  return benchResumeFingerprintFromPairContext(
    adopted.status.phase,
    adopted.status.status,
    adopted.pair,
    adopted.target
  );
}

export function benchResumeFingerprintForRecord(record: BenchRecord, capture: FreshCapture): BenchResumeFingerprint {
  if (record.resume.kind === 'postcondition-surface')
    return benchResumeFingerprintFromPostcondition(record.postconditionActions ?? [], capture);
  return record.resume.kind === 'adopted-state'
    ? benchResumeFingerprintFromCapture(capture)
    : benchResumeFingerprintFromPairContext(capture.phase, capture.status, capture.pair, capture.target);
}

export function sameBenchResumeFingerprint(left: BenchResumeFingerprint, right: BenchResumeFingerprint): boolean {
  return left.kind === right.kind && left.value === right.value;
}

export interface BenchRecord {
  key: string;
  recordReason: string;
  // The tab label the bench was recorded against. A reaped record releases when the tab is later
  // discovered under a different label: the terminal verdict belongs to the label, not the tab.
  label?: string;
  resume: BenchResumeFingerprint;
  kind: 'state' | 'error' | 'bootstrap';
  headAtBench: string;
  retryable: boolean;
  benchedAt: number;
  retries: number;
  retryTerminal?: 'retry-exhausted' | 'retry-unavailable';
  owner?: BenchActionRef;
  // The session the owner action was dispatched to. A slot whose current session no longer matches
  // can never complete the action, so the hold releases and the action re-dispatches.
  ownerSessionId?: string;
  // The dispatch this bench owns, kept so a later pass can re-observe its end through the same
  // connector path the live dispatch used. Absent where the bench has no started delivery to
  // re-observe — an undelivered submission, or a clear whose successor session was never seen —
  // and an absent record is inconclusive, which holds the bench.
  ownerDelivery?: BenchOwnerDelivery;
  // How many re-observations of `ownerDelivery` have come back inconclusive. The re-observation
  // costs a settle window per pass, so it stops at `OWNED_BENCH_REOBSERVE_LIMIT` and the hold is
  // reported once instead of re-read forever.
  ownerReobservations?: number;
  // How many verification logs the target had recorded at the last reading. A lane that is running
  // writes one per check, so a changed count is positive evidence the dispatched pass is alive and
  // an unchanged one is evidence it is not. Absent until the first reading records a baseline.
  ownerHeartbeat?: number;
  blockCap?: true;
  // The target whose active implementation footprint this pass is queued behind. Its release, not a
  // state change of this pair, is the resume condition — the same shape as `owner`, one issue up.
  wipOwner?: string;
  // The dispatched actions whose postcondition went unmet, held so the unmet surface can be
  // recomputed against a later capture. Present exactly on a `postcondition-surface` resume.
  postconditionActions?: readonly DriveAction[];
  // A stage-join refusal waits on records other passes write, which may never touch the bench
  // fingerprint. The resume re-checks the fresh reducer decision instead: any decision that is no
  // longer a stage-join refusal resumes the pair.
  stageJoin?: true;
  // A retryable transport failure re-probes on its own cooldown up to `TRANSPORT_REPROBE_LIMIT`
  // rather than spending a single retry and terminalizing: the failure is in the connector, so no
  // pair-state change signals its clearing and one settled-pane retry parks a ready lane for good.
  reprobe?: true;
  // A reference whose lifecycle target is gone. It is retired for this driver run rather than
  // re-resolved every time the control head advances, which for a merged issue never succeeds again.
  // If the exact missing seed or lifecycle root later materializes, the reference becomes live again.
  reaped?: true;
  referencePaths?: readonly string[];
}

export type BenchRetryDecision =
  'retry' | 'fingerprint-mismatch' | 'never-retryable' | 'panes-unsettled' | 'cooldown' | 'budget-spent';

export function shouldResumeBench(record: BenchRecord, fingerprint: BenchResumeFingerprint): boolean {
  return record.resume.kind === fingerprint.kind && record.resume.value !== fingerprint.value;
}

export function benchRetryBudget(record: BenchRecord): number {
  return record.reprobe === true ? TRANSPORT_REPROBE_LIMIT : 1;
}

export function shouldRetryBench(
  record: BenchRecord,
  fingerprint: BenchResumeFingerprint,
  nowMs: number,
  panesSettled: boolean
): BenchRetryDecision {
  // A transport re-probe is not keyed on state: the failure is in the connector, and the whole point
  // is that nothing about the pair changes while the transport is down.
  if (record.reprobe !== true && !sameBenchResumeFingerprint(record.resume, fingerprint)) return 'fingerprint-mismatch';
  if (record.kind !== 'state' || !record.retryable) return 'never-retryable';
  if (!panesSettled) return 'panes-unsettled';
  if (nowMs - record.benchedAt < BENCH_RETRY_COOLDOWN_MS) return 'cooldown';
  return record.retries < benchRetryBudget(record) ? 'retry' : 'budget-spent';
}

export type HeadAdvanceDecision = 'unchanged' | 'reanchor' | 'reverify';

export function classifyHeadAdvance(
  headAtBench: string,
  currentHead: string,
  changedPaths: readonly string[]
): HeadAdvanceDecision {
  if (headAtBench === currentHead) return 'unchanged';
  return changedPaths.some((filePath) => {
    const normalized = filePath.replace(/\\/g, '/');
    return normalized !== 'issues/open' && !normalized.startsWith('issues/open/');
  })
    ? 'reverify'
    : 'reanchor';
}

export interface PairLocationRecord {
  tab_id: string;
  workspace_id: string;
  pane_id: string;
  session_id: string;
}

export interface CompletePairRecord {
  runtime: RuntimeKind;
  model: string;
  launch_model?: string;
  launch_effort?: ModelEffort;
  role: 'strategist' | 'implementer';
  released?: true;
}

export type BoundCompletePairRecord = CompletePairRecord & PairLocationRecord;

export interface BootstrapPairRecord {
  runtime: RuntimeKind;
  launch_model?: string;
  launch_effort?: ModelEffort;
  session_id: string;
  bootstrap_pending: true;
  context_skip_consumed?: true;
  role: 'strategist' | 'implementer';
  released?: true;
}

export type BoundBootstrapPairRecord = BootstrapPairRecord & Omit<PairLocationRecord, 'session_id'>;

export type PairRecord = BoundCompletePairRecord | BootstrapPairRecord | BoundBootstrapPairRecord;

export type BoundPairRecord = BoundCompletePairRecord | BoundBootstrapPairRecord;

export interface PairFile {
  a?: PairRecord;
  b?: PairRecord;
}

export const PAIR_LOCATION_KEYS = ['tab_id', 'workspace_id', 'pane_id', 'session_id'] as const;

export function parsePairLocation(
  record: JsonObject,
  field: string,
  bootstrap: boolean
): PairLocationRecord | undefined {
  const present = PAIR_LOCATION_KEYS.filter((key) => optional(record, key) !== undefined);
  if (present.length === 0 || (bootstrap && present.join('|') === 'session_id')) return undefined;
  const requiredKeys = bootstrap ? (['tab_id', 'workspace_id', 'pane_id'] as const) : PAIR_LOCATION_KEYS;
  const missing = requiredKeys.filter((key) => optional(record, key) === undefined);
  if (missing.length > 0)
    refuse('pair-record-incompatible', `Partial pair location at ${field}; missing ${missing.join(', ')}`);
  return {
    tab_id: asString(required(record, 'tab_id', field), `${field}.tab_id`),
    workspace_id: asString(required(record, 'workspace_id', field), `${field}.workspace_id`),
    pane_id: asString(required(record, 'pane_id', field), `${field}.pane_id`),
    session_id: asString(required(record, 'session_id', field), `${field}.session_id`)
  };
}

export function pairRecordLocation(record: PairRecord): PairLocationRecord | undefined {
  return 'tab_id' in record
    ? {
        tab_id: record.tab_id,
        workspace_id: record.workspace_id,
        pane_id: record.pane_id,
        session_id: record.session_id
      }
    : undefined;
}

export function pairRecordSessionId(record: PairRecord): string | undefined {
  return 'session_id' in record ? record.session_id : undefined;
}

export type StartEvidence =
  | { kind: 'pane-working' }
  | { kind: 'transcript-turn'; turn: TranscriptUserTurn }
  | { kind: 'durable-outcome'; reason: Extract<PostconditionDecision, { kind: 'success' }>['reason'] };

export type EndEvidence =
  | { kind: 'working-settled' }
  | { kind: 'transcript-turn-settled'; sourcePath: string }
  | { kind: 'durable-outcome-settled'; reason: Extract<PostconditionDecision, { kind: 'success' }>['reason'] };

export interface SubmittedPrompt {
  pane: PairPane;
  text: string;
  promptHead: string;
  transcriptBaseline: TranscriptBaseline | undefined;
  channel: 'agent-prompt' | 'raw-pane';
}

export type DeliveryState =
  | { kind: 'delivered-pending-start'; submission: SubmittedPrompt }
  | { kind: 'started'; submission: SubmittedPrompt; startEvidence: StartEvidence }
  | { kind: 'undelivered'; submission: SubmittedPrompt; reason: 'start-window-expired' };

export type StartedDelivery = Extract<DeliveryState, { kind: 'started' }>;

// Exactly what an owned bench needs to re-observe its own dispatch's end, in a later pass or in a
// later driver run: the pane and session the prompt went to, the submission itself, and the start
// evidence `observeEnd` dispatches on. Flat and plain-valued so it round-trips through
// `benched-owners.json` without a `PairPane` codec; the live pane is supplied at re-observation and
// is used only once its identity still matches the one dispatched to.
export interface BenchOwnerDelivery {
  paneId: string;
  sessionId: string;
  text: string;
  promptHead: string;
  channel: SubmittedPrompt['channel'];
  transcriptBaseline?: TranscriptBaseline;
  startEvidence: StartEvidence;
}

export function benchOwnerDelivery(started: StartedDelivery): BenchOwnerDelivery {
  const { submission } = started;
  return {
    paneId: submission.pane.paneId,
    sessionId: submission.pane.sessionId,
    text: submission.text,
    promptHead: submission.promptHead,
    channel: submission.channel,
    ...(submission.transcriptBaseline === undefined ? {} : { transcriptBaseline: submission.transcriptBaseline }),
    startEvidence: started.startEvidence
  };
}

export function benchOwnerStartedDelivery(delivery: BenchOwnerDelivery, pane: PairPane): StartedDelivery {
  return {
    kind: 'started',
    submission: {
      pane,
      text: delivery.text,
      promptHead: delivery.promptHead,
      transcriptBaseline: delivery.transcriptBaseline,
      channel: delivery.channel
    },
    startEvidence: delivery.startEvidence
  };
}

export interface ObservedEnd {
  started: StartedDelivery;
  settledStatus: AgentStatus;
  endEvidence: EndEvidence;
}

export interface AdoptedPair {
  pair: DiscoveredPair;
  target: TargetRef;
  status: PresentVersionedStatusRead;
  pairPath: string;
  released: boolean;
  identitySource: 'snapshot' | 'declared';
}

export interface FreshCapture extends PostconditionCapture {
  target: TargetRef;
  pair: DiscoveredPair;
  statusRead: PresentVersionedStatusRead;
}
