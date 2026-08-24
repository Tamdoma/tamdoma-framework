#!/usr/bin/env bun

import * as path from 'path';
import { encodeSessionRegistrySegment } from '../lifecycle/path-segment-codec';
import type { IssuePhase } from '../lifecycle';
import { type MergeQueueSummary } from '../merge-drain';
import type { AuthorizationScope } from './authorization-scope';
import type { AgentStatus } from './command-boundaries';
import {
  BoundaryParseError,
  asNumber,
  asObject,
  asString,
  assertExactKeys,
  assertOneOf,
  optional,
  parseJson,
  refuse,
  required
} from './command-boundaries';
import type { ActionSpec, ConfiguredPromptKey } from './diagnostics-boundaries';
import { diagnosticsRunCandidateFromFilePath, selectCurrentDiagnosticsRunFile } from './diagnostics-rendering';
import type { CurrentDiagnosticsRunSelection, DriverRunStatusToken, JsonValue, Slot } from './driver-model';
import { targetKey } from './lifecycle-boundary-codec';
import type { TargetRef } from './lifecycle-boundary-model';
import type { DiscoveredPair } from './pair-discovery';
import { normalizeFilesystemPath } from './pair-discovery';
import { mergePairFile, yamlString } from './pair-file-codec';
import type {
  BoundBootstrapPairRecord,
  BoundCompletePairRecord,
  DeliveryState,
  ObservedEnd,
  PairFile,
  StartedDelivery
} from './postcondition-policy';
import type { TranscriptUsage } from './prompt-templates';
import type { CurrentLockOwner, LaunchOwnerBinding, LockOwner } from './session-lock-contract';
import { stableHash } from './stable-hash';

export { handoverStallDue } from './session-lock-contract';
export type {
  CurrentLockOwner,
  HandoverContender,
  LaunchOwnerBinding,
  LockOwner,
  ParsedOwnerBinding
} from './session-lock-contract';
export { parseHandoverContender } from './command-boundaries';

export function renderPairFile(pair: PairFile): string {
  const lines = (['a', 'b'] as const).flatMap((slot) => {
    const record = pair[slot];
    return record === undefined
      ? []
      : [
          `${slot}:`,
          `  runtime: ${yamlString(record.runtime)}`,
          ...(record.launch_model === undefined || record.launch_effort === undefined
            ? []
            : [
                `  launch_model: ${yamlString(record.launch_model)}`,
                `  launch_effort: ${yamlString(record.launch_effort)}`
              ]),
          ...('model' in record
            ? [
                `  tab_id: ${yamlString(record.tab_id)}`,
                `  workspace_id: ${yamlString(record.workspace_id)}`,
                `  pane_id: ${yamlString(record.pane_id)}`,
                `  session_id: ${yamlString(record.session_id)}`,
                `  model: ${yamlString(record.model)}`
              ]
            : [
                ...('tab_id' in record
                  ? [
                      `  tab_id: ${yamlString(record.tab_id)}`,
                      `  workspace_id: ${yamlString(record.workspace_id)}`,
                      `  pane_id: ${yamlString(record.pane_id)}`
                    ]
                  : []),
                `  session_id: ${yamlString(record.session_id)}`,
                '  bootstrap_pending: true',
                ...(record.context_skip_consumed === true ? ['  context_skip_consumed: true'] : [])
              ]),
          `  role: ${yamlString(record.role)}`,
          ...(record.released === true ? ['  released: true'] : [])
        ];
  });
  return lines.length === 0 ? '' : lines.join('\n') + '\n';
}

export const REQUIRED_SKILLS: Readonly<Record<Slot, readonly ActionSpec['skill'][]>> = {
  a: ['consult-issue', 'check-issue'],
  b: ['consult-issue', 'implement-issue', 'check-issue']
};

export function sameRuntimePair(pair: DiscoveredPair): boolean {
  return pair.slots.a.runtime === pair.slots.b.runtime;
}

export function refuseUnprovenSlotIdentity(
  pair: DiscoveredPair,
  slotMarkers: Readonly<Record<Slot, string>>,
  offenders: readonly ConfiguredPromptKey[]
): void {
  if (sameRuntimePair(pair)) {
    if (offenders.length > 0) {
      refuse(
        'slot-grammar-slotless',
        `Same-runtime pair cannot prove slot identity; append " slot {slot}" to orchestrator.prompts: ${offenders.join(', ')}`,
        { runtime: pair.slots.a.runtime, keys: offenders.join(', ') }
      );
    }
    return;
  }
  for (const slot of ['a', 'b'] as const) {
    if (slotMarkers[slot] !== slot) {
      refuse('slot-marker-missing', `Slot marker for pane ${pair.slots[slot].paneId} must be ${slot}`, { slot });
    }
  }
}

export function refuseSlotSwap(pair: DiscoveredPair, existingPair: PairFile): void {
  if (!sameRuntimePair(pair)) return;
  for (const slot of ['a', 'b'] as const) {
    const existing = existingPair[slot];
    if (existing === undefined || !('pane_id' in existing)) continue;
    const peer = pair.slots[slot === 'a' ? 'b' : 'a'];
    if (existing.pane_id === peer.paneId || existing.session_id === peer.sessionId) {
      refuse('pair-slot-swapped', `Slot ${slot} record is bound to the pane now discovered as its peer`, { slot });
    }
  }
}

export interface AdoptionEvidence {
  pair: DiscoveredPair;
  grammarRuntimes: ReadonlySet<string>;
  installedSkills: Readonly<Record<Slot, ReadonlySet<string>>>;
  slotMarkers: Readonly<Record<Slot, string>>;
  slotGrammarOffenders: readonly ConfiguredPromptKey[];
  statusState: 'absent' | 'present' | 'malformed';
  transcriptUsage: Readonly<Record<Slot, TranscriptEvidence>>;
  existingPair: PairFile;
  releasedMode?: 'preserve-released' | 'clear-released';
}

export function evaluateAdoption(evidence: AdoptionEvidence): Required<PairFile> {
  for (const slot of ['a', 'b'] as const) {
    const pane = evidence.pair.slots[slot];
    if (!evidence.grammarRuntimes.has(pane.runtime)) {
      refuse('grammar-missing', `Missing orchestrator.grammar.${pane.runtime}`, { slot, runtime: pane.runtime });
    }
  }
  for (const slot of ['a', 'b'] as const) {
    const missing = REQUIRED_SKILLS[slot].find((skill) => !evidence.installedSkills[slot].has(skill));
    if (missing !== undefined) refuse('skill-missing', `Missing ${missing} for slot ${slot}`, { slot, skill: missing });
  }
  refuseUnprovenSlotIdentity(evidence.pair, evidence.slotMarkers, evidence.slotGrammarOffenders);
  refuseSlotSwap(evidence.pair, evidence.existingPair);
  if (evidence.statusState === 'absent') refuse('run-status-absent', `Run status is absent for ${evidence.pair.label}`);
  if (evidence.statusState === 'malformed')
    refuse('run-status-malformed', `Run status is malformed for ${evidence.pair.label}`);
  const adopted = Object.fromEntries(
    (['a', 'b'] as const).map((slot) => {
      const transcript = evidence.transcriptUsage[slot];
      const pane = evidence.pair.slots[slot];
      const location = {
        tab_id: pane.tabId,
        workspace_id: pane.workspaceId,
        pane_id: pane.paneId,
        session_id: pane.sessionId
      };
      if (transcript.kind === 'bootstrap-pending') {
        const record: BoundBootstrapPairRecord = {
          runtime: pane.runtime,
          ...location,
          session_id: pane.sessionId,
          bootstrap_pending: true,
          role: slot === 'a' ? 'strategist' : 'implementer'
        };
        return [slot, record] as const;
      }
      const usage = transcript.usage;
      if (usage.runtime !== pane.runtime || usage.sessionId !== pane.sessionId || placeholderModel(usage.model)) {
        refuse('transcript-model', `Transcript provenance does not match adopted slot ${slot}`, { slot });
      }
      const record: BoundCompletePairRecord = {
        runtime: pane.runtime,
        ...location,
        model: usage.model,
        role: slot === 'a' ? 'strategist' : 'implementer'
      };
      return [slot, record] as const;
    })
  ) as Required<PairFile>;
  return mergePairFile(evidence.existingPair, adopted, evidence.releasedMode ?? 'preserve-released');
}

// The session lock is per Herdr session while diagnostics directories are per control root, so an
// owner must be attributed to a root before its evidence counts for this repository.
export type SessionLockEvidence =
  | { kind: 'absent' }
  | { kind: 'unreadable' }
  | { kind: 'legacy' }
  | { kind: 'stale'; owner: LockOwner }
  | { kind: 'live'; owner: LockOwner };

export interface SessionLockEvidenceInputs {
  socketPath: string;
  temporaryDirectory: string;
  workspaceId: string;
  readOwner: (ownerPath: string) => string | null;
  processStartedAt: (pid: number) => string | undefined;
}

export type ReclaimLockDecision =
  { kind: 'acquire' } | { kind: 'reclaim'; previous: LockOwner } | { kind: 'refuse'; owner: LockOwner };

export type OwnerLockDecision =
  ReclaimLockDecision | { kind: 'handover'; incumbent: LockOwner; contender: CurrentLockOwner };

export type LockEncounter =
  { kind: 'reclaim-claimant' } | { kind: 'lock-owner'; contender: CurrentLockOwner; currentSessionId: string | null };

export function decideSessionLock(
  existing: LockOwner | undefined,
  ownerLive: boolean,
  encounter: { kind: 'reclaim-claimant' }
): ReclaimLockDecision;
export function decideSessionLock(
  existing: LockOwner | undefined,
  ownerLive: boolean,
  encounter: Extract<LockEncounter, { kind: 'lock-owner' }>
): OwnerLockDecision;
export function decideSessionLock(
  existing: LockOwner | undefined,
  ownerLive: boolean,
  encounter: LockEncounter
): OwnerLockDecision {
  if (existing === undefined) return { kind: 'acquire' };
  if (!ownerLive) return { kind: 'reclaim', previous: existing };
  if (encounter.kind === 'reclaim-claimant') return { kind: 'refuse', owner: existing };
  const contender = encounter.contender;
  return existing.ownership.kind === 'session-owned' &&
    contender.ownership.kind === 'session-owned' &&
    existing.workspaceId === contender.workspaceId &&
    existing.paneId === contender.paneId &&
    existing.ownership.sessionId !== contender.ownership.sessionId &&
    encounter.currentSessionId === contender.ownership.sessionId
    ? { kind: 'handover', incumbent: existing, contender }
    : { kind: 'refuse', owner: existing };
}

export function parseLaunchOwnerBinding(value: JsonValue, source: string): LaunchOwnerBinding {
  const record = asObject(value, source);
  const kind = assertOneOf(
    asString(required(record, 'kind', source), `${source}.kind`),
    ['session-owned', 'operator-shell-owned'] as const,
    `${source}.kind`
  );
  assertExactKeys(record, kind === 'session-owned' ? ['kind', 'sessionId'] : ['kind'], source);
  return kind === 'session-owned'
    ? { kind, sessionId: asString(required(record, 'sessionId', source), `${source}.sessionId`) }
    : { kind };
}

export function sessionLockIdentity(
  socketPath: string,
  tempRoot: string,
  workspaceId: string
): { directory: string; sessionName: string; socketPath: string; workspaceId: string } {
  const canonicalSocket = normalizeFilesystemPath(socketPath);
  const sessionName = path.basename(path.dirname(canonicalSocket)) || path.basename(canonicalSocket);
  return {
    directory: path.join(
      tempRoot,
      `pair-orchestrator-${stableHash(canonicalSocket)}-${encodeSessionRegistrySegment(workspaceId)}`
    ),
    sessionName,
    socketPath: canonicalSocket,
    workspaceId
  };
}

function parsePairHostKind(value: JsonValue | undefined, source: string): LockOwner['pairHostKind'] {
  return value === undefined || value === null
    ? null
    : assertOneOf(asString(value, `${source}.pairHostKind`), ['watch', 'wake'] as const, `${source}.pairHostKind`);
}

export function parseLockOwner(raw: string, source: string): LockOwner {
  const record = asObject(parseJson(raw, source), source);
  assertExactKeys(
    record,
    [
      'pid',
      'startedAt',
      'sessionName',
      'socketPath',
      'workspaceId',
      'execRoot',
      'diagnosticsRunId',
      'pairHostKind',
      'paneId',
      'ownership'
    ],
    source
  );
  const pid = asNumber(required(record, 'pid', source), `${source}.pid`);
  if (!Number.isInteger(pid) || pid <= 0) throw new BoundaryParseError('lock', source, `invalid pid ${pid}`);
  const workspaceId = optional(record, 'workspaceId');
  const execRoot = optional(record, 'execRoot');
  const diagnosticsRunId = optional(record, 'diagnosticsRunId');
  const pairHostKind = optional(record, 'pairHostKind');
  const paneId = optional(record, 'paneId');
  const ownership = optional(record, 'ownership');
  return {
    pid,
    startedAt: asString(required(record, 'startedAt', source), `${source}.startedAt`),
    sessionName: asString(required(record, 'sessionName', source), `${source}.sessionName`),
    socketPath: asString(required(record, 'socketPath', source), `${source}.socketPath`),
    workspaceId: workspaceId === undefined ? null : asString(workspaceId, `${source}.workspaceId`),
    execRoot: execRoot === undefined ? null : asString(execRoot, `${source}.execRoot`),
    diagnosticsRunId:
      diagnosticsRunId === undefined || diagnosticsRunId === null
        ? null
        : asString(diagnosticsRunId, `${source}.diagnosticsRunId`),
    pairHostKind: parsePairHostKind(pairHostKind, source),
    paneId: paneId === undefined ? null : asString(paneId, `${source}.paneId`),
    ownership: ownership === undefined ? { kind: 'legacy' } : parseLaunchOwnerBinding(ownership, `${source}.ownership`)
  };
}

export function requireCurrentLockOwner(owner: LockOwner, source: string): CurrentLockOwner {
  if (owner.workspaceId === null || owner.paneId === null || owner.ownership.kind === 'legacy') {
    throw new BoundaryParseError('lock', source, 'expected a current ownership binding and workspace/pane tuple');
  }
  return { ...owner, workspaceId: owner.workspaceId, paneId: owner.paneId, ownership: owner.ownership };
}

// Reads the session lock and classifies its owner. Shared by the liveness observer and the
// diagnostics-retention exemption so the read/parse/probe chain exists exactly once.
export function resolveSessionLockEvidence(inputs: SessionLockEvidenceInputs): SessionLockEvidence {
  const identity = sessionLockIdentity(inputs.socketPath, inputs.temporaryDirectory, inputs.workspaceId);
  const ownerPath = path.join(identity.directory, 'owner.json');
  const raw = inputs.readOwner(ownerPath);
  if (raw === null) return { kind: 'absent' };
  let owner: LockOwner;
  try {
    owner = parseLockOwner(raw, ownerPath);
  } catch (error) {
    if (error instanceof BoundaryParseError) return { kind: 'unreadable' };
    throw error;
  }
  if (owner.execRoot === null) return { kind: 'legacy' };
  // The probe is a subprocess, and on win32 it reaches WMI, which has exhausted under load and
  // thrown `Out of memory` (HRESULT 0x80041006) — taking the wake host down with it at 00:44:55Z.
  // A probe that cannot answer proves nothing about the owner, which is what `unreadable` already
  // means here: both consumers read it as "do the safe thing" (defer pruning, degrade the driver
  // read) rather than as evidence the process is gone. The warning keeps the failure visible.
  let startedAt: string | undefined;
  try {
    startedAt = inputs.processStartedAt(owner.pid);
  } catch (error) {
    console.warn(`lock: process liveness probe failed for pid ${owner.pid}`, error);
    return { kind: 'unreadable' };
  }
  return startedAt === owner.startedAt ? { kind: 'live', owner } : { kind: 'stale', owner };
}

// Pure decision core: given already-resolved lock evidence, decide whether this control root has a
// live driver and, if so, which diagnostics run file carries its coverage.
export function selectDriverEvidence(
  evidence: SessionLockEvidence,
  observerControlRoot: string,
  diagnosticsPaths: readonly string[]
): CurrentDiagnosticsRunSelection {
  if (evidence.kind !== 'live') return { kind: 'degraded', reason: 'watch-process-missing' };
  if (evidence.owner.execRoot !== normalizeFilesystemPath(observerControlRoot))
    return { kind: 'degraded', reason: 'watch-process-missing' };
  const declaredRunId = evidence.owner.diagnosticsRunId;
  if (declaredRunId !== null) {
    const declared = diagnosticsPaths.find(
      (filePath) => diagnosticsRunCandidateFromFilePath(filePath)?.runId === declaredRunId
    );
    return declared === undefined
      ? { kind: 'degraded', reason: 'diagnostics-run-missing' }
      : { kind: 'matched', match: { pid: evidence.owner.pid, runId: declaredRunId, filePath: declared } };
  }
  return selectCurrentDiagnosticsRunFile(evidence.owner.pid, evidence.owner.startedAt, diagnosticsPaths);
}

export interface CFixCounter {
  count: number;
  cap: number;
  phase: IssuePhase;
}

export type CFixEvent = 'observe' | 'repair-completed';

export type CFixDecision =
  { kind: 'continue'; state: CFixCounter } | { kind: 'stop'; state: CFixCounter; reason: 'c-fix-cap' };

export function reduceCFixCounter(state: CFixCounter, phase: IssuePhase, event: CFixEvent): CFixDecision {
  const count = phase !== 'C-fix' ? 0 : state.count + (event === 'repair-completed' ? 1 : 0);
  const next = { count, cap: state.cap, phase };
  return count >= state.cap ? { kind: 'stop', state: next, reason: 'c-fix-cap' } : { kind: 'continue', state: next };
}

export interface BlockCounterState {
  seenIds: ReadonlySet<string>;
  count: number;
  cap: number;
}

export type BlockCounterDecision =
  { kind: 'continue'; state: BlockCounterState } | { kind: 'stop'; state: BlockCounterState; reason: 'block-cap' };

// A `once` release authorizes exactly the one action the granter ruled on, so the counter comes
// back one short of its cap and the next unresolved block re-latches it. A wider scope resets to
// zero, which is what "released until it expires or is revoked" means.
export function releaseBlockCounter(state: BlockCounterState, scope: AuthorizationScope): BlockCounterState {
  return { seenIds: state.seenIds, count: scope === 'once' ? Math.max(0, state.cap - 1) : 0, cap: state.cap };
}

export function reduceBlockCounter(state: BlockCounterState, blockIds: readonly string[]): BlockCounterDecision {
  const unseenIds = blockIds.filter((blockId) => !state.seenIds.has(blockId));
  if (unseenIds.length === 0) {
    return state.count >= state.cap ? { kind: 'stop', state, reason: 'block-cap' } : { kind: 'continue', state };
  }
  const seenIds = new Set(state.seenIds);
  for (const blockId of unseenIds) seenIds.add(blockId);
  const next = { seenIds, count: state.count + unseenIds.length, cap: state.cap };
  return next.count >= next.cap
    ? { kind: 'stop', state: next, reason: 'block-cap' }
    : { kind: 'continue', state: next };
}

export function gateNotificationKey(
  target: TargetRef,
  phase: IssuePhase,
  successor: DriverRunStatusToken,
  reason: string
): string {
  return `${targetKey(target)}|${phase}|${successor}|${reason}`;
}

export function shouldNotifyGate(previous: string | undefined, next: string): boolean {
  return previous !== next;
}

export type PromptSurface =
  | { kind: 'empty-input' }
  | { kind: 'occupied-input'; body: string }
  | { kind: 'non-input'; reason: 'surface-read-failed' | 'unsettled-pane' | 'unrecognized-surface' };

export type DeliveredPendingStart = Extract<DeliveryState, { kind: 'delivered-pending-start' }>;

export type UndeliveredDelivery = Extract<DeliveryState, { kind: 'undelivered' }>;

export type StartObservation =
  | { kind: 'started'; started: StartedDelivery }
  | { kind: 'expired'; pending: DeliveredPendingStart }
  | { kind: 'detached'; pending: DeliveredPendingStart };

export type EndObservation =
  | { kind: 'ended'; ended: ObservedEnd }
  | { kind: 'unobserved'; started: StartedDelivery; settledStatus: AgentStatus }
  | { kind: 'detached'; started: StartedDelivery };

export type TranscriptEvidence = { kind: 'usage'; usage: TranscriptUsage } | { kind: 'bootstrap-pending' };

export interface ReleaseSpawnRequest {
  command: 'bun';
  args: readonly [string, 'release'];
  cwd: string;
}

export interface ReleaseLaunch {
  pid: number;
}

export class ReleaseLaunchError extends Error {
  readonly controlRoot: string;
  readonly request: ReleaseSpawnRequest;
  readonly summary: MergeQueueSummary;
  override readonly cause: Error;

  constructor(controlRoot: string, request: ReleaseSpawnRequest, summary: MergeQueueSummary, cause: Error) {
    super(
      `Release launch failed: ${JSON.stringify({ controlRoot, command: request.command, args: request.args, cwd: request.cwd, signature: summary.signature, count: summary.eligibleCount, target: summary.eligibleIdentities[0], cause: cause.message })}`
    );
    this.name = 'ReleaseLaunchError';
    this.controlRoot = controlRoot;
    this.request = request;
    this.summary = summary;
    this.cause = cause;
  }
}

export interface WatchControls {
  pause(): void;
  quit(): void;
}

export function placeholderModel(model: string): boolean {
  return model.trim().length === 0 || /^(unknown|placeholder|loading|synthetic|<synthetic>)$/i.test(model.trim());
}
