#!/usr/bin/env bun

import * as path from 'path';
import type { ActivePairTarget, IssuesOrchestrator } from '../lifecycle';
import { ALIGNMENT_FILE_NAME, configuredImplementationRebuttalGate } from '../lifecycle';
import { activePairTargetRef, buildBoundPairObservation, requireBoundPairRecord } from './adoption-evidence';
import type { PaneLayoutObservation, PaneListEntry } from './command-boundaries';
import { CommandExecutionError, OrchestratorRefusalError, refuse } from './command-boundaries';
import type { HerdrConnector, HostEffects, InFlightDescriptor, OperationalState } from './connector-contract';
import { persistDiagnosticsRecord, persistRequiredOutcome } from './connector-contract';
import { refuseNonCurrentStatus } from './diagnostics-rendering';
import type {
  BenchCoverageDiagnosticsRecord,
  BenchResumePolicy,
  DecisionOutcomeDiagnosticsRecord,
  DispatchStartedDiagnosticsRecord,
  DriverRunStatusToken,
  Slot,
  SuppressedDiagnosticsRecord
} from './driver-model';
import type { PresentVersionedStatusRead } from './lifecycle-boundary-codec';
import { isNonCurrentStatusRead, targetKey } from './lifecycle-boundary-codec';
import { assertPairIdentity } from './lifecycle-boundary-model';
import type { CompleteBoundDeclaredPair } from './pair-adoption';
import { refreshPairRecordEvidence } from './pair-adoption';
import type { LaunchOwnerBinding } from './adoption-lock-policy';
import { pairFileReleased } from './pair-file-codec';
import type {
  AdoptedPair,
  BenchActionRef,
  BenchRecord,
  BenchResumeFingerprint,
  FreshCapture,
  PairFile,
  StartedDelivery
} from './postcondition-policy';
import { benchRetryBudget, fingerprintBenchStateKey, pairRecordLocation } from './postcondition-policy';
import type { ArtifactState, DriveAction, ReducerDecision } from './reducer-model';
import { isRecoveryDriveAction, parseArtifactState } from './reducer-model';
import { reduceDispatch } from './reducer-policy';
import { readTargetPhase, readTargetStatus, refuseMalformedStatus } from './session-lock';

export type LayoutReadOutcome =
  | { kind: 'layout'; tabId: string; layout: PaneLayoutObservation }
  | { kind: 'failure'; tabId: string; error: OrchestratorRefusalError | CommandExecutionError };

export function readLayoutsForBoundPairs(
  pairs: readonly CompleteBoundDeclaredPair[],
  panes: readonly PaneListEntry[],
  connector: HerdrConnector
): Promise<readonly LayoutReadOutcome[]> {
  return Promise.resolve().then(() => {
    const byTab = new Map<string, string>();
    for (const entry of pairs) {
      for (const slot of ['a', 'b'] as const) {
        const location = pairRecordLocation(entry.pair[slot]);
        if (
          location !== undefined &&
          panes.some((pane) => pane.paneId === location.pane_id) &&
          !byTab.has(location.tab_id)
        ) {
          byTab.set(location.tab_id, location.pane_id);
        }
      }
    }
    return Promise.all(
      [...byTab.entries()].map(async ([tabId, paneId]): Promise<LayoutReadOutcome> => {
        try {
          return { kind: 'layout', tabId, layout: await connector.layout(paneId) };
        } catch (error) {
          if (!(error instanceof OrchestratorRefusalError || error instanceof CommandExecutionError)) throw error;
          return { kind: 'failure', tabId, error };
        }
      })
    );
  });
}

export function successfulLayouts(outcomes: readonly LayoutReadOutcome[]): ReadonlyMap<string, PaneLayoutObservation> {
  return new Map(
    outcomes.flatMap((outcome) => (outcome.kind === 'layout' ? [[outcome.tabId, outcome.layout] as const] : []))
  );
}

export function failedLayoutTargets(
  pairs: readonly CompleteBoundDeclaredPair[],
  outcomes: readonly LayoutReadOutcome[]
): ReadonlyMap<string, OrchestratorRefusalError | CommandExecutionError> {
  const failures = new Map(
    outcomes.flatMap((outcome) => (outcome.kind === 'failure' ? [[outcome.tabId, outcome.error] as const] : []))
  );
  return new Map(
    pairs.flatMap((entry) => {
      const tabId = requireBoundPairRecord(entry.pair.a, 'a', entry.target.pairFilePath).tab_id;
      const error = failures.get(tabId);
      return error === undefined ? [] : [[entry.target.pairFilePath, error] as const];
    })
  );
}

export function combinePairIterationResults(results: readonly PairIterationResult[]): PairIterationResult {
  if (results.includes('progress')) return 'progress';
  return results.includes('stop') ? 'stop' : 'idle';
}

export async function readPaneTextForPair(
  pairFile: Required<PairFile>,
  connector: HerdrConnector
): Promise<Readonly<Record<Slot, string>>> {
  const entries = await Promise.all(
    (['a', 'b'] as const).map(async (slot): Promise<readonly [Slot, string]> => {
      const record = requireBoundPairRecord(pairFile[slot], slot, 'pair.yaml');
      return [slot, await connector.readPane(record.pane_id)] as const;
    })
  );
  return Object.fromEntries(entries) as Readonly<Record<Slot, string>>;
}

export async function adoptDeclaredPairTarget(request: {
  target: ActivePairTarget;
  pairPath: string;
  pairFile: Required<PairFile>;
  panes: readonly PaneListEntry[];
  layouts: ReadonlyMap<string, PaneLayoutObservation>;
  config: IssuesOrchestrator;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
}): Promise<AdoptedPair> {
  void request.config;
  const targetRef = activePairTargetRef(request.target);
  const statusBoundary = await readTargetStatus(request.target.controlRoot, targetRef, request.effects);
  if (statusBoundary.kind === 'malformed')
    refuse('run-status-malformed', statusBoundary.error.message, { target: targetKey(targetRef) });
  if (isNonCurrentStatusRead(statusBoundary.value)) refuseNonCurrentStatus(statusBoundary.value, targetRef);
  if (statusBoundary.value.statusState === 'absent')
    refuse('run-status-absent', `Run status is absent for ${targetKey(targetRef)}`);
  const status = statusBoundary.value;
  const structuralObservation = buildBoundPairObservation({
    target: request.target,
    records: request.pairFile,
    panes: request.panes,
    layouts: request.layouts,
    execRoot: request.target.controlRoot,
    paneText: { a: '', b: '' }
  });
  const paneText = await readPaneTextForPair(request.pairFile, request.connector);
  const observation = { ...structuralObservation, paneText };
  const refreshed = await refreshPairRecordEvidence({
    target: request.target,
    pairPath: request.pairPath,
    pairFile: request.pairFile,
    observation,
    effects: request.effects,
    operational: request.operational
  });
  if ('kind' in refreshed) refuse(refreshed.reason, refreshed.message);
  const refreshedObservation = buildBoundPairObservation({
    target: request.target,
    records: refreshed,
    panes: request.panes,
    layouts: request.layouts,
    execRoot: request.target.controlRoot,
    paneText
  });
  return {
    pair: refreshedObservation.pair,
    target: targetRef,
    status,
    pairPath: request.pairPath,
    released: pairFileReleased(refreshed),
    identitySource: 'declared'
  };
}

export async function readArtifacts(
  execRoot: string,
  status: PresentVersionedStatusRead,
  effects: HostEffects
): Promise<ArtifactState> {
  const artifactRoot = path.join(execRoot, path.dirname(status.runStatusFilePath));
  // A not-yet-authored artifact (e.g. planning/b.md before slot B's first pass) is a normal
  // mid-workflow state, not an error; represent it as the empty source parseArtifactState
  // already treats as absent.
  const read = async (relativePath: string): Promise<string> => {
    const filePath = path.join(artifactRoot, relativePath);
    return (await effects.fileExists(filePath)) ? effects.readText(filePath) : '';
  };
  const [planningA, planningB, planningPlan, planningAlignment, implementationA, implementationB, implementationPlan] =
    await Promise.all([
      read(path.join('planning', 'a.md')),
      read(path.join('planning', 'b.md')),
      read(path.join('planning', 'plan.md')),
      read(path.join('planning', ALIGNMENT_FILE_NAME)),
      read(path.join('implementation', 'a.md')),
      read(path.join('implementation', 'b.md')),
      read(path.join('implementation', 'plan.md'))
    ]);
  return parseArtifactState(
    { planningA, planningB, planningPlan, planningAlignment, implementationA, implementationB, implementationPlan },
    status.status
  );
}

export async function freshCapture(
  ...[adopted, execRoot, connector, effects, signal]: [AdoptedPair, string, HerdrConnector, HostEffects, AbortSignal?]
): Promise<FreshCapture> {
  const pair =
    adopted.identitySource === 'declared'
      ? adopted.pair
      : assertPairIdentity(adopted.pair, await connector.snapshot(signal));
  const phase = await readTargetPhase(execRoot, adopted.target, effects);
  const statusBoundary = await readTargetStatus(execRoot, adopted.target, effects);
  if (statusBoundary.kind === 'malformed') refuseMalformedStatus(statusBoundary.error, adopted.target);
  if (isNonCurrentStatusRead(statusBoundary.value)) refuseNonCurrentStatus(statusBoundary.value, adopted.target);
  if (statusBoundary.value.statusState === 'absent')
    refuse('run-status-absent', `Run status became absent for ${targetKey(adopted.target)}`);
  const statusRead = statusBoundary.value;
  if (phase.phase !== statusBoundary.value.phase) {
    refuse(
      'run-status-malformed',
      `Phase/status read mismatch for ${targetKey(adopted.target)}: ${phase.phase} != ${statusBoundary.value.phase}`
    );
  }
  return {
    target: phase,
    pair,
    phase: phase.phase,
    status: statusRead.status,
    statusRead,
    artifacts: await readArtifacts(execRoot, statusRead, effects)
  };
}

export interface InFlightEndpoint {
  tabId: string;
  slot: Slot;
  paneId: string;
  sessionId: string;
}

export interface ReconciliationOptions {
  execRoot: string;
  workspaceId: string;
  once: boolean;
  pauseFilePath: string;
}

export interface WatchHostOptions extends ReconciliationOptions {
  paneId: string;
  launchOwner: LaunchOwnerBinding;
}

export type PairIterationResult = 'progress' | 'idle' | 'stop' | 'detached';

export const MAX_OUTCOME_REPEAT_GAP = 32;

type PendingDecisionOutcome =
  | Omit<DispatchStartedDiagnosticsRecord, 'reference' | 'timestamp' | 'repeatCount'>
  | Omit<SuppressedDiagnosticsRecord, 'reference' | 'timestamp' | 'repeatCount'>;

export function shouldEmitOutcomeCount(count: number, lastEmittedCount: number): boolean {
  return (
    (count <= MAX_OUTCOME_REPEAT_GAP && (count & (count - 1)) === 0) ||
    count - lastEmittedCount >= MAX_OUTCOME_REPEAT_GAP
  );
}

export function decisionOutcomeIdentity(outcome: PendingDecisionOutcome): string {
  return JSON.stringify(outcome);
}

function countedDecisionOutcome(
  operational: OperationalState,
  outcome: PendingDecisionOutcome,
  timestamp: string
): { record: DecisionOutcomeDiagnosticsRecord | null; count: number } {
  const counterKey = JSON.stringify([outcome.target, outcome.outcome]);
  const identity = decisionOutcomeIdentity(outcome);
  const previous = operational.outcomeCounters.get(counterKey);
  const count = previous?.identity === identity ? previous.count + 1 : 1;
  const lastEmittedCount = previous?.identity === identity ? previous.lastEmittedCount : 0;
  const emit = shouldEmitOutcomeCount(count, lastEmittedCount);
  operational.outcomeCounters.set(counterKey, {
    identity,
    count,
    lastEmittedCount: emit ? count : lastEmittedCount
  });
  if (!emit) return { record: null, count };
  const record =
    outcome.outcome === 'suppressed'
      ? { ...outcome, reference: 'pending', timestamp, repeatCount: count }
      : { ...outcome, reference: 'pending', timestamp, repeatCount: count };
  return { record, count };
}

async function emitDecisionOutcome(
  operational: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>,
  outcome: PendingDecisionOutcome
): Promise<number> {
  const counted = countedDecisionOutcome(operational, outcome, effects.now());
  if (counted.record !== null) await persistRequiredOutcome(operational, effects, counted.record);
  return counted.count;
}

type OutcomeContext = {
  adopted: AdoptedPair;
  phase: string;
  nextStep: DriverRunStatusToken;
  exitClass: string;
};

export function emitSuppressedOutcome(
  operational: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>,
  context: OutcomeContext & { reason: string; classification: string; reducerDecisionKind?: string }
): Promise<number> {
  const record: Omit<SuppressedDiagnosticsRecord, 'reference' | 'timestamp' | 'repeatCount'> = {
    kind: 'decision-outcome',
    pair: context.adopted.pair.label,
    tabId: context.adopted.pair.tabId,
    target: targetKey(context.adopted.target),
    phase: context.phase,
    nextStep: context.nextStep,
    exitClass: context.exitClass,
    outcome: 'suppressed',
    reason: context.reason,
    classification: context.classification,
    ...(context.reducerDecisionKind === undefined ? {} : { reducerDecisionKind: context.reducerDecisionKind })
  };
  operational.passCounters.suppressions += 1;
  return emitDecisionOutcome(operational, effects, record);
}

export async function emitDispatchStartedOutcome(
  operational: OperationalState,
  effects: Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>,
  context: OutcomeContext & {
    action: DriveAction;
    startEvidence: DispatchStartedDiagnosticsRecord['startEvidence'];
  }
): Promise<void> {
  const record: Omit<DispatchStartedDiagnosticsRecord, 'reference' | 'timestamp' | 'repeatCount'> = {
    kind: 'decision-outcome',
    pair: context.adopted.pair.label,
    tabId: context.adopted.pair.tabId,
    target: targetKey(context.adopted.target),
    phase: context.phase,
    nextStep: context.nextStep,
    exitClass: context.exitClass,
    outcome: 'dispatch-started',
    actionId: context.action.id,
    slot: context.action.slot,
    semanticKey: context.action.semanticKey,
    startEvidence: context.startEvidence
  };
  operational.passCounters.dispatchesMade += 1;
  await emitDecisionOutcome(operational, effects, record);
}

export type DispatchActionsResult =
  | PairIterationResult
  | 'no-progress'
  | 'blocked'
  | { kind: 'undelivered'; action: DriveAction }
  | { kind: 'end-unobserved'; action: DriveAction; started: StartedDelivery | undefined }
  | { kind: 'clear-unacknowledged'; action: DriveAction };

export interface PairIterationInvariantState {
  resume: BenchResumeFingerprint;
}

export interface DispatchContext {
  config: IssuesOrchestrator;
  execRoot: string;
  connector: HerdrConnector;
  effects: HostEffects;
  operational: OperationalState;
  invariantState: PairIterationInvariantState;
  signal?: AbortSignal;
}

export interface DispatchActionsRequest {
  adopted: AdoptedPair;
  actions: readonly DriveAction[];
  context: DispatchContext;
}

export function descriptorEndpoint(descriptor: InFlightDescriptor): InFlightEndpoint {
  return { tabId: descriptor.tabId, slot: descriptor.slot, paneId: descriptor.paneId, sessionId: descriptor.sessionId };
}

export function inFlightKey(endpoint: InFlightEndpoint): string {
  return JSON.stringify([endpoint.tabId, endpoint.slot, endpoint.paneId, endpoint.sessionId]);
}

export function renderInFlightEndpoint(endpoint: InFlightEndpoint): readonly [string, Slot, string, string] {
  return [endpoint.tabId, endpoint.slot, endpoint.paneId, endpoint.sessionId];
}

export function reducerForCapture(capture: FreshCapture, config: IssuesOrchestrator): ReducerDecision {
  return reduceDispatch({
    phase: capture.phase,
    status: capture.status,
    artifacts: capture.artifacts,
    mergeGate: config.gates?.merge,
    implementationSynthGate: config.gates?.implementation_synth ?? 'operator',
    implementationRebuttalGate: configuredImplementationRebuttalGate(config),
    rebuttalRounds: config.rebuttal_rounds ?? 1,
    ...(capture.target.inspector_2 === undefined ? {} : { inspector2: capture.target.inspector_2 })
  });
}

export function pendingAction(decision: ReducerDecision, action: BenchActionRef): boolean {
  return (
    decision.kind === 'dispatch' &&
    decision.actions.some(
      (candidate) =>
        candidate.id === action.id &&
        candidate.slot === action.slot &&
        (!isRecoveryDriveAction(candidate) || action.kind !== 'recovery' || candidate.blockId === action.blockId)
    )
  );
}

export function benchResumePolicy(record: BenchRecord): BenchResumePolicy {
  if (record.owner !== undefined || record.wipOwner !== undefined) return 'pending-owner';
  if (record.resume.kind === 'postcondition-surface') return 'postcondition-surface';
  return record.retryable && record.retries < benchRetryBudget(record) ? 'cooldown-retry' : 'state-change-only';
}

export function benchCoverageChanged(previous: BenchRecord | undefined, next: BenchRecord): boolean {
  return previous === undefined || previous.key !== next.key || benchResumePolicy(previous) !== benchResumePolicy(next);
}

export function diagnosticsRecordFromBenchCoverage(
  ...[timestamp, adopted, kind, key, resumePolicy]: [string, AdoptedPair, 'bench' | 'resume', string, BenchResumePolicy]
): BenchCoverageDiagnosticsRecord {
  return {
    reference: 'pending',
    kind,
    timestamp,
    pair: adopted.pair.label,
    tabId: adopted.pair.tabId,
    target: targetKey(adopted.target),
    benchStateKeyFingerprint: fingerprintBenchStateKey(key),
    resumePolicy
  };
}

export async function emitBenchCoverageDiagnostics(
  ...[operational, effects, adopted, kind, key, resumePolicy]: [
    OperationalState,
    Pick<HostEffects, 'appendText' | 'log' | 'warn' | 'now'>,
    AdoptedPair,
    'bench' | 'resume',
    string,
    BenchResumePolicy
  ]
): Promise<void> {
  await persistDiagnosticsRecord(
    operational,
    effects,
    diagnosticsRecordFromBenchCoverage(effects.now(), adopted, kind, key, resumePolicy)
  );
}
