#!/usr/bin/env bun

import { type BootstrapFreshnessProof, type CheckpointSuccessorExpectation } from '../../checkpoint-context-rotation';
import {
  withCommittedTransport,
  withDeliveredTransport,
  type evaluateWatchdog,
  type LivenessState
} from '../../issue-master-liveness';
import type { WorkspaceIssueMasterLane } from '../liveness-model';
import {
  type GitObservationRequest,
  type ObservationResult,
  type OperatorClearMarker,
  type PathObservationResult,
  type RotationEffects,
  type RotationSession,
  type RotationWarning
} from '../../issue-master-session-rotation';
import { clearOperatorClearMarker, readOperatorClearMarker } from '../operator-clear-marker';
import { type ActivePairTarget } from '../../lifecycle';
import type { reduceDispatch } from '../../pair-orchestrator';
import {
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  failedDelivery,
  stagedEvidenceFromPromptSurface,
  targetKey,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure,
  type DiscoveredPair,
  type DriveAction,
  type PairFile,
  type ReducerDecision,
  type StagedDeliveryEvidence
} from '../../pair-orchestrator';
import { bindLaneWakeMonitor, retireLaneWakeMonitor } from './monitor-epoch-policy';
import type { JsonPrimitive, SerializedStateUpdater, TransportDependencies, WatchdogScope } from './watchdog-contract';
import { CommandExecutionError, activePairTargetRef, herdrRequest, structuredWarning } from './watchdog-contract';
import type { checkpointTrackerState } from './watchdog-infrastructure';
import { deliverRotationCommand, deliverRotationPrompt } from './watchdog-infrastructure';
import { decideBoardPush } from '../board-push';

function completeRotationSession(workspaceId: string, lane: WorkspaceIssueMasterLane): RotationSession {
  const issueMaster = lane.issueMaster;
  if (
    lane.identity.kind !== 'selected' ||
    issueMaster.paneId === null ||
    issueMaster.revision === null ||
    issueMaster.sessionId === null ||
    issueMaster.stateChangeSeq === null ||
    issueMaster.status === null
  ) {
    throw new Error('Matched issue-master observation is missing agent evidence');
  }
  return {
    paneId: issueMaster.paneId,
    revision: issueMaster.revision,
    sessionId: lane.identity.declaration.sessionId,
    stateChangeSeq: issueMaster.stateChangeSeq,
    status: issueMaster.status,
    workspaceId
  };
}

export function rotationSession(request: {
  lane: WorkspaceIssueMasterLane;
  workspaceId: string;
}): RotationSession | null {
  const { lane, workspaceId } = request;
  // Only an in-flight delivery blocks rotation. A latched deadman is a scheduled future
  // wake, not pending transport — it latches during exactly the long-quiet stretches when
  // threshold rotation must fire, and an active rotation already suppresses the liveness
  // wake path via blocksLivenessWake.
  if (
    lane.identity.kind !== 'selected' ||
    lane.issueMaster.selection !== 'matched' ||
    lane.transport.kind === 'committed'
  )
    return null;
  return completeRotationSession(workspaceId, lane);
}

export function rotationEffects(scope: WatchdogScope, dependencies: TransportDependencies): RotationEffects {
  return {
    addLog: (request: GitObservationRequest): ObservationResult => dependencies.addLog(scope, request),
    consumeOperatorClear: (): void => clearOperatorClearMarker(scope.controlRoot, scope.workspaceId),
    deliverCommand: (session: RotationSession, command: string) =>
      deliverRotationCommand(dependencies, { scope, session, text: command }),
    deliverPrompt: (session: RotationSession, prompt: string) =>
      deliverRotationPrompt(dependencies, { scope, session, text: prompt }),
    head: (): ObservationResult => dependencies.head(scope),
    listRootFiles: (): readonly string[] => dependencies.listRootFiles(scope),
    localDate: (): string => dependencies.localDate(),
    mergeBase: (request: GitObservationRequest): ObservationResult => dependencies.mergeBase(scope, request),
    now: (): string => dependencies.now(),
    pathExists: (relativePath: string): boolean => dependencies.pathExists(scope, relativePath),
    readOperatorClear: (): OperatorClearMarker | null => readOperatorClearMarker(scope.controlRoot, scope.workspaceId),
    pathExistsAtHead: (request: GitObservationRequest): PathObservationResult =>
      dependencies.pathExistsAtHead(scope, request),
    readSurface: (paneId: string) => dependencies.readSurface(scope, paneId),
    warn: (record: RotationWarning): void => dependencies.warnRotation(record),
    writeBridge: (): void => {}
  };
}

export function persistPrimaryState(
  scope: WatchdogScope,
  state: LivenessState,
  dependencies: TransportDependencies
): LivenessState {
  dependencies.writeState(scope, state);
  return state;
}

interface WakeLane {
  paneId: string;
  sessionId: string;
  workspaceId: string;
}

function selectWakeLane(state: LivenessState, workspaceId: string): WakeLane | null {
  const lane = state.lanes[workspaceId];
  if (lane === undefined || lane.identity.kind !== 'selected' || lane.issueMaster.selection !== 'matched') return null;
  const issueMaster = lane.issueMaster;
  if (issueMaster.paneId === null || issueMaster.revision === null || issueMaster.stateChangeSeq === null) return null;
  // A latched deadman delivers regardless of agent status: the issue-master session's own
  // supervision background tasks hold the pane at `working` indefinitely, and typed input to a
  // working session queues behind the current turn instead of being lost.
  if (issueMaster.status !== 'idle' && lane.transport.kind !== 'latched-deadman') return null;
  return { paneId: issueMaster.paneId, sessionId: lane.identity.declaration.sessionId, workspaceId };
}

interface WakeSubmissionRequest {
  readonly scope: WatchdogScope;
  readonly paneId: string;
  readonly prompt: string;
  readonly promptArgs: readonly string[];
}

function wakePostFailureEvidence(
  dependencies: TransportDependencies,
  request: WakeSubmissionRequest
): StagedDeliveryEvidence {
  try {
    return stagedEvidenceFromPromptSurface(dependencies.readSurface(request.scope, request.paneId), request.prompt);
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    return { kind: 'surface-read-failure', reason: error.message };
  }
}

function warnWakeFailure(
  dependencies: TransportDependencies,
  request: WakeSubmissionRequest,
  error: CommandExecutionError
): void {
  dependencies.warn(
    failedDelivery({
      paneId: request.paneId,
      action: 'watchdog-wake',
      staged: wakePostFailureEvidence(dependencies, request),
      command: {
        operation: error.request.command,
        args: error.request.args,
        cwd: error.request.cwd,
        status: error.status,
        stdout: error.stdout,
        stderr: error.stderr
      }
    })
  );
}

function wakeResultFailure(request: WakeSubmissionRequest, stdout: string): CommandExecutionError | null {
  const reason = workingAgentPromptResultFailure(stdout, `herdr agent prompt ${request.paneId}`);
  return reason === null
    ? null
    : new CommandExecutionError(
        herdrRequest(request.scope.controlRoot, request.promptArgs),
        0,
        stdout,
        '',
        reason,
        null
      );
}

function submitWake(dependencies: TransportDependencies, request: WakeSubmissionRequest): boolean {
  try {
    const stdout = dependencies.runHerdr(request.scope, request.promptArgs);
    const resultFailure = wakeResultFailure(request, stdout);
    if (resultFailure === null) return true;
    warnWakeFailure(dependencies, request, resultFailure);
    return false;
  } catch (error) {
    if (!(error instanceof CommandExecutionError)) throw error;
    warnWakeFailure(dependencies, request, error);
    return false;
  }
}

// The board rides an already-authorized wake. It never creates a wake, never delays one, and a
// failed render degrades to a plain wake rather than losing the wake entirely.
function attachBoard(scope: WatchdogScope, workspaceId: string, prompt: string, unhealthy: boolean): string {
  try {
    const decision = decideBoardPush(scope.controlRoot, workspaceId, unhealthy);
    return decision === null ? prompt : `${prompt} board=${decision}`;
  } catch (error) {
    structuredWarning({
      boundary: 'board-push',
      workspaceId,
      message: error instanceof Error ? error.message : String(error)
    });
    return prompt;
  }
}

async function deliverWake(
  scope: WatchdogScope,
  evaluation: Extract<ReturnType<typeof evaluateWatchdog>, { kind: 'wake-pane' }>,
  updater: SerializedStateUpdater,
  dependencies: TransportDependencies
): Promise<LivenessState> {
  const lane = selectWakeLane(evaluation.nextState, evaluation.workspaceId);
  if (lane === null || dependencies.readSurface(scope, lane.paneId).kind !== 'empty-input')
    return await updater.commitWake(evaluation.nextState);
  const prompt = attachBoard(
    scope,
    lane.workspaceId,
    evaluation.prompt,
    evaluation.nextState.health.kind === 'ambiguous' || evaluation.nextState.health.kind === 'dead'
  );
  const committedAt = dependencies.now();
  const committedState = bindLaneWakeMonitor(
    withCommittedTransport(evaluation.nextState, {
      actionFingerprint: evaluation.actionFingerprint,
      committedAt,
      prompt,
      reason: evaluation.reason,
      workspaceId: lane.workspaceId
    }),
    {
      at: committedAt,
      expectedAction: evaluation.actionFingerprint,
      paneId: lane.paneId,
      sessionId: lane.sessionId,
      workspaceId: lane.workspaceId
    }
  );
  await updater.commitWake(committedState);
  const started = submitWake(dependencies, {
    scope,
    paneId: lane.paneId,
    prompt,
    promptArgs: workingAgentPromptArguments(lane.paneId, prompt, WORKING_AGENT_PROMPT_TIMEOUT_MS)
  });
  if (!started) return committedState;
  return await updater.commitWake(
    retireLaneWakeMonitor(
      withDeliveredTransport(committedState, {
        actionFingerprint: evaluation.actionFingerprint,
        committedAt,
        deliveredAt: dependencies.now(),
        prompt,
        reason: evaluation.reason,
        workspaceId: lane.workspaceId
      }),
      lane.workspaceId
    )
  );
}

export async function pollLivenessOnce(
  request: {
    scope: WatchdogScope;
    evaluation: ReturnType<typeof evaluateWatchdog>;
    updater: SerializedStateUpdater;
  },
  dependencies: TransportDependencies
): Promise<LivenessState> {
  const { scope, evaluation, updater } = request;
  if (evaluation.kind === 'record-dead' || evaluation.kind === 'quiet') {
    return persistPrimaryState(scope, evaluation.nextState, dependencies);
  }
  return await deliverWake(scope, evaluation, updater, dependencies);
}

export function checkpointFailureEvidence(
  target: ActivePairTarget,
  slot: 'a' | 'b',
  pane: DiscoveredPair['slots']['a'],
  extras: Readonly<Record<string, JsonPrimitive>> = {}
): Readonly<Record<string, JsonPrimitive>> {
  return {
    target: targetKey(activePairTargetRef(target)),
    paneId: pane.paneId,
    sessionId: pane.sessionId,
    slot,
    ...extras
  };
}

export function checkpointDecisionReason(decision: ReturnType<typeof reduceDispatch>): string {
  switch (decision.kind) {
    case 'dispatch':
      return 'multi-action-or-other-slot';
    case 'operator-gate':
    case 'park':
    case 'terminal':
    case 'stale':
    case 'refusal':
    case 'derived-record':
      return decision.reason;
    case 'merge-release':
      return 'merge-release';
  }
}

export function checkpointDeliveryPending(state: LivenessState): boolean {
  return Object.values(state.lanes).some((lane) => lane.transport.kind === 'committed');
}

export function persistedJustClearedStage(
  tracker: ReturnType<typeof checkpointTrackerState>['trackers'][string] | undefined,
  sessionId: string
): boolean {
  const stage = tracker?.stage;
  if (stage === null || stage === undefined) return false;
  if (
    stage.kind === 'cleared-with-replacement-session' ||
    stage.kind === 'successor-delivered' ||
    stage.kind === 'no-successor'
  ) {
    return stage.replacementSessionId === sessionId;
  }
  return false;
}

export function checkpointBootstrapProof(
  tracker: ReturnType<typeof checkpointTrackerState>['trackers'][string] | undefined,
  record: Required<PairFile>['a'],
  sessionId: string
): BootstrapFreshnessProof {
  if ('bootstrap_pending' in record && record.session_id === sessionId) return { kind: 'bound-bootstrap' };
  return persistedJustClearedStage(tracker, sessionId) ? { kind: 'just-cleared' } : { kind: 'none' };
}

export function expectedCheckpointSuccessor(
  phase: ActivePairTarget['phase'],
  decision: ReducerDecision,
  slot: 'a' | 'b'
): CheckpointSuccessorExpectation | null {
  if (decision.kind !== 'dispatch' || decision.actions.length !== 1 || decision.actions[0].slot !== slot) return null;
  return { actionId: decision.actions[0].id, semanticKey: decision.actions[0].semanticKey, phase };
}

export function qualifyCheckpointSuccessor(request: {
  decision: ReducerDecision;
  expected: CheckpointSuccessorExpectation | null;
  freshPhase: ActivePairTarget['phase'];
  slot: 'a' | 'b';
}):
  | { kind: 'deliver'; action: DriveAction; expected: CheckpointSuccessorExpectation }
  | { kind: 'no-successor'; reason: string } {
  if (request.expected === null) return { kind: 'no-successor', reason: 'no-successor-at-clear-boundary' };
  if (request.freshPhase !== request.expected.phase)
    return { kind: 'no-successor', reason: 'phase-changed-during-clear' };
  if (request.decision.kind !== 'dispatch')
    return { kind: 'no-successor', reason: checkpointDecisionReason(request.decision) };
  if (request.decision.actions.length !== 1) return { kind: 'no-successor', reason: 'multi-action' };
  const action = request.decision.actions[0];
  if (action.slot !== request.slot) return { kind: 'no-successor', reason: 'other-slot' };
  if (action.id !== request.expected.actionId || action.semanticKey !== request.expected.semanticKey)
    return { kind: 'no-successor', reason: 'action-changed-during-clear' };
  return { kind: 'deliver', action, expected: request.expected };
}
