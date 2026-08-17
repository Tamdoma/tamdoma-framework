#!/usr/bin/env bun

import { createHash } from 'crypto';
import type { IssuePhase } from '../lifecycle';
import type { AgentStatus } from './command-boundaries';
import { asString, optional, refuse, required } from './command-boundaries';
import type { JsonObject, RuntimeKind } from './driver-model';
import { BENCH_RETRY_COOLDOWN_MS } from './driver-model';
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

export function evaluateLifecycleProgress(
  action: DriveAction,
  before: PostconditionCapture,
  after: PostconditionCapture
): PostconditionSuccessReason | undefined {
  if (openedBlockProgress(before.status, after.status)) return 'block-opened';
  if (
    isRecoveryDriveAction(action) &&
    (resolvedBlockProgress(action.blockId, before.status, after.status) || recoveryFollowOnProgress(action, after))
  ) {
    return 'block-resolved';
  }
  if (actionArtifactFingerprint(action, before.artifacts) !== actionArtifactFingerprint(action, after.artifacts)) {
    return 'artifact-advance';
  }
  if (completionRecordsAdvanced(action, before.status, after.status)) return 'record-advance';
  if (before.phase !== after.phase && PHASE_PROGRESS[before.phase].includes(after.phase)) {
    return 'phase-progress';
  }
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

export type BenchResumeFingerprint = { kind: 'adopted-state'; value: string } | { kind: 'pair-context'; value: string };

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
  return record.resume.kind === 'adopted-state'
    ? benchResumeFingerprintFromCapture(capture)
    : benchResumeFingerprintFromPairContext(capture.phase, capture.status, capture.pair, capture.target);
}

export function sameBenchResumeFingerprint(left: BenchResumeFingerprint, right: BenchResumeFingerprint): boolean {
  return left.kind === right.kind && left.value === right.value;
}

export interface BenchRecord {
  key: string;
  resume: BenchResumeFingerprint;
  kind: 'state' | 'error';
  headAtBench: string;
  retryable: boolean;
  benchedAt: number;
  retries: number;
  owner?: DriveAction;
  blockCap?: true;
  // The target whose active implementation footprint this pass is queued behind. Its release, not a
  // state change of this pair, is the resume condition — the same shape as `owner`, one issue up.
  wipOwner?: string;
}

export function shouldResumeBench(record: BenchRecord, fingerprint: BenchResumeFingerprint): boolean {
  return record.resume.kind === fingerprint.kind && record.resume.value !== fingerprint.value;
}

export function shouldRetryBench(
  record: BenchRecord,
  fingerprint: BenchResumeFingerprint,
  nowMs: number,
  panesSettled: boolean
): boolean {
  return (
    sameBenchResumeFingerprint(record.resume, fingerprint) &&
    record.kind === 'state' &&
    record.retryable &&
    record.retries === 0 &&
    panesSettled &&
    nowMs - record.benchedAt >= BENCH_RETRY_COOLDOWN_MS
  );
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
  role: 'strategist' | 'implementer';
  released?: true;
}

export type BoundCompletePairRecord = CompletePairRecord & PairLocationRecord;

export interface BootstrapPairRecord {
  runtime: RuntimeKind;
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
