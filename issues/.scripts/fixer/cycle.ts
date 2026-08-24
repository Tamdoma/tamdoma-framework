#!/usr/bin/env bun

import type { EscalationKnobs } from '../issue-master/watchdog/escalation/escalation-model';
import type { WatchdogPaneSurface } from '../issue-master/watchdog/watchdog-contract';
import type { FixerConfig, FixerPaneRow, FixerTurnEndPolicy } from './config-model';
import type { FixerIntakeObservation } from './host-io';
import type {
  FixerHandoffRequest,
  FixerPaneState,
  FixerQueuedNotification,
  FixerRestartStage,
  FixerStallState,
  FixerState
} from './state-model';

const FIXER_MAX_HELD_TRIES = 4;

export type FixerSurface = WatchdogPaneSurface;

export type StallNoticeDecision = { kind: 'notify' } | { kind: 'hold' };

export function decideStallNotice(request: {
  fingerprint: string;
  lastNotified: { fingerprint: string; atMs: number } | null;
  unchangedForMs: number;
  stallAgeMs: number;
  nowMs: number;
  knobs: EscalationKnobs;
}): StallNoticeDecision {
  if (request.unchangedForMs < request.stallAgeMs) return { kind: 'hold' };
  if (request.lastNotified === null || request.lastNotified.fingerprint !== request.fingerprint)
    return { kind: 'notify' };
  return request.nowMs - request.lastNotified.atMs >= request.knobs.repeatMs ? { kind: 'notify' } : { kind: 'hold' };
}

export interface FixerObservedCommit {
  commit: string;
  paths: readonly string[];
}

export type RestartStageDecision = { kind: 'wait' } | { clearAtMs: number; kind: 'clear' } | { kind: 'restart' };

// A handoff is recognized by content state at decision time, not by commit recency relative to the
// request: the observation includes the baseline commit itself when it touched the handoff path, so
// an agent that committed its handoff just before the request was recorded (the healthy fast path)
// satisfies the gate instead of waiting forever on an empty post-baseline range.
function hasCurrentHandoffCommit(handoffPath: string, observedCommits: readonly FixerObservedCommit[]): boolean {
  return observedCommits.some((observed) => observed.paths.includes(handoffPath));
}

export function decideRestartStage(request: {
  stage: FixerRestartStage;
  handoffPath: string;
  observedCommits: readonly FixerObservedCommit[];
  surface: FixerSurface;
  nowMs: number;
}): RestartStageDecision {
  if (request.stage.kind === 'clear-sent') return request.stage.acknowledged ? { kind: 'restart' } : { kind: 'wait' };
  if (request.stage.kind !== 'handoff-requested') return { kind: 'wait' };
  if (!hasCurrentHandoffCommit(request.handoffPath, request.observedCommits)) return { kind: 'wait' };
  return request.surface.kind === 'empty-input' ? { clearAtMs: request.nowMs, kind: 'clear' } : { kind: 'wait' };
}

export type NotifyDeliveryDecision = { kind: 'hold' } | { kind: 'deliver' };

export function decideNotifyDelivery(request: {
  surface: FixerSurface;
  heldTries: number;
  maxHeldTries: number;
}): NotifyDeliveryDecision {
  if (request.surface.kind === 'empty-input') return { kind: 'deliver' };
  if (request.surface.kind === 'occupied-input' && request.heldTries >= request.maxHeldTries)
    return { kind: 'deliver' };
  return { kind: 'hold' };
}

export type FixerTurnStatus = 'blocked' | 'done' | 'idle' | 'unknown' | 'working';

export type TurnEndDecision = { kind: 'hold' } | { kind: 'settle-recheck' } | { kind: 'notify' };

function revisionChanged(revision: number, lastRevision: number | null): boolean {
  return lastRevision === null || revision !== lastRevision;
}

export function decideTurnEnd(request: {
  policy: FixerTurnEndPolicy;
  status: FixerTurnStatus;
  revision: number;
  lastRevision: number | null;
  pendingSettleConfirmation: boolean;
  busyScreen: boolean;
}): TurnEndDecision {
  if (request.status !== 'idle') return { kind: 'hold' };
  if (request.policy === 'idle-plus-revision')
    return revisionChanged(request.revision, request.lastRevision) ? { kind: 'notify' } : { kind: 'hold' };
  if (request.busyScreen) return { kind: 'hold' };
  if (request.pendingSettleConfirmation) return { kind: 'notify' };
  return revisionChanged(request.revision, request.lastRevision) ? { kind: 'settle-recheck' } : { kind: 'hold' };
}

export type CompactionDecision = { kind: 'none' } | { kind: 'compact' };

export function decideCompaction(request: {
  row: Pick<FixerPaneRow, 'mode' | 'compactAtInputTokens'>;
  totalInputTokens: number;
}): CompactionDecision {
  if (request.row.mode !== 'worker' || request.row.compactAtInputTokens === undefined) return { kind: 'none' };
  return request.totalInputTokens >= request.row.compactAtInputTokens ? { kind: 'compact' } : { kind: 'none' };
}

export interface FixerPaneObservation {
  row: FixerPaneRow;
  revision: number;
  sessionId: string;
  status: FixerTurnStatus;
  surface: FixerSurface;
  totalInputTokens: number;
}

export type FixerAction =
  | { kind: 'clear'; row: FixerPaneRow }
  | { kind: 'compact'; row: FixerPaneRow }
  | { kind: 'intake'; row: FixerPaneRow; text: string }
  | { kind: 'notify'; text: string }
  | { kind: 'request-handoff'; row: FixerPaneRow; text: string }
  | { kind: 'restart'; row: FixerPaneRow; text: string };

export interface FixerCycleRequest {
  config: FixerConfig;
  state: FixerState;
  observations: readonly FixerPaneObservation[];
  notificationSurface: FixerSurface;
  nowMs: number;
  currentHead: string;
  observedCommits: readonly FixerObservedCommit[];
  intake: FixerIntakeObservation;
  stall: { fingerprint: string } | null;
  escalation: EscalationKnobs;
}

export function nextIntakeState(request: {
  readonly currentFingerprint: string | null;
  readonly currentNotifiedAtMs: number | null;
  readonly observation: FixerIntakeObservation;
  readonly safeToDeliver: boolean;
  readonly nowMs: number;
  readonly retryMs: number;
}): { readonly fingerprint: string | null; readonly notifiedAtMs: number | null; readonly text: string | null } {
  if (request.observation.fingerprint === null) return { fingerprint: null, notifiedAtMs: null, text: null };
  if (!request.safeToDeliver)
    return { fingerprint: request.currentFingerprint, notifiedAtMs: request.currentNotifiedAtMs, text: null };
  if (
    request.currentFingerprint === request.observation.fingerprint &&
    request.currentNotifiedAtMs !== null &&
    request.nowMs - request.currentNotifiedAtMs < request.retryMs
  )
    return {
      fingerprint: request.currentFingerprint,
      notifiedAtMs: request.currentNotifiedAtMs,
      text: null
    };
  if (request.observation.nextPath === null) throw new Error('FIXER intake fingerprint requires a next path');
  return {
    fingerprint: request.observation.fingerprint,
    notifiedAtMs: request.nowMs,
    text: `[fixer-seed] Read ${request.observation.nextPath} and begin or resume its first incomplete chunk.`
  };
}

export interface FixerCycleResult {
  actions: readonly FixerAction[];
  state: FixerState;
}

export function observationFor(observations: readonly FixerPaneObservation[], paneId: string): FixerPaneObservation {
  const observation = observations.find((entry) => entry.row.paneId === paneId);
  if (observation === undefined) throw new Error(`FIXER observation is missing pane ${paneId}`);
  return observation;
}

interface PaneDecision {
  state: FixerPaneState;
  notice: string | null;
  action: FixerAction | null;
}

function paneCompaction(
  row: FixerPaneRow,
  observation: FixerPaneObservation,
  previous: FixerPaneState
): { action: FixerAction | null; requestedAtInputTokens: number | null } {
  const decision = decideCompaction({ row, totalInputTokens: observation.totalInputTokens });
  if (decision.kind === 'none') return { action: null, requestedAtInputTokens: null };
  if (previous.compactRequestedAtInputTokens !== null)
    return { action: null, requestedAtInputTokens: previous.compactRequestedAtInputTokens };
  return {
    action: { kind: 'compact', row },
    requestedAtInputTokens: observation.totalInputTokens
  };
}

function paneDecision(request: FixerCycleRequest, row: FixerPaneRow): PaneDecision {
  const observation = observationFor(request.observations, row.paneId);
  const previous = request.state.panes.find((pane) => pane.paneId === row.paneId) ?? {
    paneId: row.paneId,
    lastRevision: null,
    pendingSettleConfirmation: false,
    compactRequestedAtInputTokens: null
  };
  const compaction = paneCompaction(row, observation, previous);
  const decision = decideTurnEnd({
    policy: row.turnEnd,
    status: observation.status,
    revision: observation.revision,
    lastRevision: previous.lastRevision,
    pendingSettleConfirmation: previous.pendingSettleConfirmation,
    busyScreen:
      observation.surface.kind === 'non-input' &&
      (observation.surface.reason === 'unsettled-pane' || observation.surface.reason === 'surface-read-failed')
  });
  return {
    state: {
      paneId: row.paneId,
      lastRevision: decision.kind === 'notify' ? observation.revision : previous.lastRevision,
      pendingSettleConfirmation:
        decision.kind === 'settle-recheck' || (decision.kind === 'hold' && previous.pendingSettleConfirmation),
      compactRequestedAtInputTokens: compaction.requestedAtInputTokens
    },
    // The notification pane's own turn end is not news to its occupant: delivering it re-wakes the
    // recipient, whose next turn end re-fires the notice, and the loop never drains.
    notice:
      decision.kind === 'notify' && row.paneId !== request.config.notificationPane ? `${row.label} turn ended` : null,
    action: compaction.action
  };
}

function matchingStallState(current: FixerStallState | null, fingerprint: string): FixerStallState | null {
  if (current === null || current.fingerprint !== fingerprint) return null;
  return current;
}

function previousStallNotice(current: FixerStallState | null): { fingerprint: string; atMs: number } | null {
  if (current === null || current.lastNotifiedAtMs === null) return null;
  return { fingerprint: current.fingerprint, atMs: current.lastNotifiedAtMs };
}

function nextStallNoticeAt(
  decision: StallNoticeDecision,
  current: FixerStallState | null,
  nowMs: number
): number | null {
  if (decision.kind === 'notify') return nowMs;
  return current?.lastNotifiedAtMs ?? null;
}

function nextStallState(request: {
  current: FixerState['unchangedStall'];
  stall: FixerCycleRequest['stall'];
  nowMs: number;
  stallAgeMs: number;
  knobs: EscalationKnobs;
}): { state: FixerState['unchangedStall']; notice: string | null } {
  if (request.stall === null) return { state: null, notice: null };
  const current = matchingStallState(request.current, request.stall.fingerprint);
  const firstSeenAtMs = current?.firstSeenAtMs ?? request.nowMs;
  const decision = decideStallNotice({
    fingerprint: request.stall.fingerprint,
    lastNotified: previousStallNotice(current),
    unchangedForMs: request.nowMs - firstSeenAtMs,
    stallAgeMs: request.stallAgeMs,
    nowMs: request.nowMs,
    knobs: request.knobs
  });
  return {
    state: {
      fingerprint: request.stall.fingerprint,
      firstSeenAtMs,
      lastNotifiedAtMs: nextStallNoticeAt(decision, current, request.nowMs)
    },
    notice: decision.kind === 'notify' ? `FIXER stall detected: ${request.stall.fingerprint}` : null
  };
}

interface RestartProgress {
  action: FixerAction | null;
  handoffRequest: FixerHandoffRequest | null;
  restartStage: FixerRestartStage;
}

function orchestratorRow(config: FixerConfig): FixerPaneRow {
  const row = config.panes.find((candidate) => candidate.mode === 'orchestrator');
  if (row === undefined) throw new Error('FIXER config is missing its orchestrator row');
  return row;
}

function initialHandoffProgress(
  request: FixerCycleRequest,
  orchestrator: FixerPaneRow,
  observation: FixerPaneObservation
): RestartProgress | null {
  if (
    request.state.handoffRequest !== null ||
    observation.totalInputTokens < request.config.orchestratorRestartAtInputTokens
  )
    return null;
  // Right after a /clear, pane resolution still returns the cleared session — its declaration is a
  // live claimant with the freshest sidecar until the successor writes one — and its frozen token
  // reading re-fired the restart against the fresh pane (observed live: a second request 70s after
  // the clear, quoting the dead session's 329k). A threshold reading attributed to the session this
  // machinery itself cleared is a ghost, never a trigger.
  if (observation.sessionId === request.state.lastClearedSessionId) return null;
  const handoffRequest = { baselineHead: request.currentHead, requestedAtMs: request.nowMs };
  return {
    handoffRequest,
    restartStage: { kind: 'handoff-requested', ...handoffRequest },
    action: {
      kind: 'request-handoff',
      row: orchestrator,
      text: `[fixer-watchdog] input tokens ${observation.totalInputTokens} crossed the restart threshold ${request.config.orchestratorRestartAtInputTokens}. Rewrite ${request.config.handoffPath}, commit it, then END YOUR TURN with empty input so the watchdog can /clear this pane.`
    }
  };
}

function progressForRestartDecision(
  request: FixerCycleRequest,
  orchestrator: FixerPaneRow,
  decision: RestartStageDecision
): RestartProgress {
  if (decision.kind === 'clear') {
    const baselineHead =
      request.state.restartStage.kind === 'handoff-requested'
        ? request.state.restartStage.baselineHead
        : request.currentHead;
    return {
      handoffRequest: request.state.handoffRequest,
      restartStage: {
        kind: 'clear-sent',
        baselineHead,
        requestedAtMs: request.state.handoffRequest?.requestedAtMs ?? request.nowMs,
        acknowledged: false
      },
      action: { kind: 'clear', row: orchestrator }
    };
  }
  if (decision.kind === 'restart') {
    const baselineHead =
      request.state.restartStage.kind === 'clear-sent' ? request.state.restartStage.baselineHead : request.currentHead;
    return {
      handoffRequest: request.state.handoffRequest,
      restartStage: {
        kind: 'restart-prompted',
        baselineHead,
        promptedAtMs: request.nowMs,
        requestedAtMs: request.state.handoffRequest?.requestedAtMs ?? request.nowMs
      },
      action: {
        kind: 'restart',
        row: orchestrator,
        text: `Read ${request.config.handoffPath} before continuing FIXER supervision.`
      }
    };
  }
  return {
    action: null,
    handoffRequest: request.state.handoffRequest,
    restartStage: request.state.restartStage
  };
}

function nextRestartProgress(request: FixerCycleRequest): RestartProgress {
  const orchestrator = orchestratorRow(request.config);
  const observation = observationFor(request.observations, orchestrator.paneId);
  const initial = initialHandoffProgress(request, orchestrator, observation);
  if (initial !== null) return initial;
  return progressForRestartDecision(
    request,
    orchestrator,
    decideRestartStage({
      stage: request.state.restartStage,
      handoffPath: request.config.handoffPath,
      observedCommits: request.observedCommits,
      surface: observation.surface,
      nowMs: request.nowMs
    })
  );
}

function nextNotification(
  request: FixerCycleRequest,
  notices: readonly string[]
): { action: FixerAction | null; queued: FixerQueuedNotification | null } {
  const text = [request.state.queuedNotification?.text, ...notices]
    .filter((notice): notice is string => notice !== undefined)
    .join('\n');
  if (text.length === 0) return { action: null, queued: request.state.queuedNotification };
  const heldTries = request.state.queuedNotification?.heldTries ?? 0;
  const decision = decideNotifyDelivery({
    surface: request.notificationSurface,
    heldTries,
    maxHeldTries: FIXER_MAX_HELD_TRIES
  });
  return decision.kind === 'deliver'
    ? { action: { kind: 'notify', text }, queued: null }
    : { action: null, queued: { text, heldTries: heldTries + 1 } };
}

export function completeRestart(state: FixerState): FixerState {
  return { ...state, handoffRequest: null, restartStage: { kind: 'idle' } };
}

function presentActions(actions: readonly (FixerAction | null)[]): readonly FixerAction[] {
  return actions.filter((action): action is FixerAction => action !== null);
}

export function runFixerCycle(request: FixerCycleRequest): FixerCycleResult {
  const paneDecisions = request.config.panes.map((row) => paneDecision(request, row));
  const stall = nextStallState({
    current: request.state.unchangedStall,
    stall: request.stall,
    nowMs: request.nowMs,
    stallAgeMs: request.config.stallAgeMs,
    knobs: request.escalation
  });
  const orchestrator = orchestratorRow(request.config);
  const orchestratorObservation = observationFor(request.observations, orchestrator.paneId);
  const intake = nextIntakeState({
    currentFingerprint: request.state.intakeFingerprint,
    currentNotifiedAtMs: request.state.intakeNotifiedAtMs,
    observation: request.intake,
    nowMs: request.nowMs,
    retryMs: request.escalation.repeatMs,
    safeToDeliver:
      request.intake.handoffClear &&
      request.state.handoffRequest === null &&
      request.state.restartStage.kind === 'idle' &&
      orchestratorObservation.status === 'idle' &&
      orchestratorObservation.surface.kind === 'empty-input'
  });
  const notices = [...paneDecisions.map((decision) => decision.notice), stall.notice].filter(
    (notice): notice is string => notice !== null
  );
  const restart = nextRestartProgress(request);
  const notification = nextNotification(request, notices);
  return {
    actions: [
      ...presentActions(paneDecisions.map((decision) => decision.action)),
      ...presentActions([
        restart.action,
        intake.text === null ? null : { kind: 'intake', row: orchestrator, text: intake.text },
        notification.action
      ])
    ],
    state: {
      ...request.state,
      panes: paneDecisions.map((decision) => decision.state),
      queuedNotification: notification.queued,
      handoffRequest: restart.handoffRequest,
      restartStage: restart.restartStage,
      unchangedStall: stall.state,
      intakeFingerprint: intake.fingerprint,
      intakeNotifiedAtMs: intake.notifiedAtMs
    }
  };
}
