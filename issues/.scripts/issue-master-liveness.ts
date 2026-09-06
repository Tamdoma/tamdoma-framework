#!/usr/bin/env bun

export { DEADMAN_MS, ISSUE_MASTER_RUN_DIRECTORY, LIVENESS_PROTOCOL } from './issue-master/liveness-model';
export type {
  ActionObservation,
  AuthorizedActionSummary,
  BoardObservation,
  DriverCoverageSummary,
  DriverObservation,
  HealthState,
  IssueMasterObservation,
  JsonObject,
  JsonValue,
  LastWakeState,
  LivenessState,
  StopEvaluation,
  TargetContainment,
  TargetObservation,
  TransportState,
  WakeReason,
  WatchdogEvaluation
} from './issue-master/liveness-model';
export {
  ISSUE_MASTER_CONTAINMENT_EXTENSION_KEY,
  ISSUE_MASTER_CONTAINMENT_PROTOCOL,
  emptyIssueMasterContainmentState,
  parseIssueMasterContainmentState,
  writeIssueMasterContainmentState
} from './issue-master/liveness-containment';
export type { ContainmentRecord, IssueMasterContainmentState } from './issue-master/liveness-containment';
export {
  evaluateStop,
  evaluateWatchdog,
  evaluateWatchdogState,
  withCommittedTransport,
  withDeliveredTransport
} from './issue-master/liveness-policy';
export { nextWatchdogDeadline } from './issue-master/liveness-wake-extension-policy';
export {
  ESCALATION_HOLD_MS,
  ESCALATION_REPEAT_MS,
  ISSUE_MASTER_ESCALATION_EXTENSION_KEY,
  ISSUE_MASTER_ESCALATION_PROTOCOL,
  emptyIssueMasterEscalationState,
  evaluateEscalation,
  parseIssueMasterEscalationState,
  writeIssueMasterEscalationState
} from './issue-master/liveness-escalation';
export type {
  EscalationEpisode,
  EscalationEvaluation,
  EscalationPayloadFacts,
  EscalationRequest,
  EscalationState,
  UnhealthyKind
} from './issue-master/liveness-escalation';
export { parseLivenessState } from './issue-master/liveness-codec';
export {
  issueMasterWorkspaceDirectory,
  livenessStatePath,
  mergeOwnedExtensions,
  readLivenessExtension,
  readPersistedLivenessState,
  renderLivenessState,
  replacePersistedLivenessState,
  updateLivenessExtension,
  updatePersistedLivenessState
} from './issue-master/liveness-persistence';
export { observeBoard, observeStopBoard } from './issue-master/liveness-observation';
export {
  mergerOwnershipLossReason,
  mergerOwnershipSnapshot,
  resolveMergerOwnership,
  workspaceOwnsMerger
} from './issue-master/liveness-ownership';
export type { MergerOwnershipRegistry, MergerOwnershipVerdict } from './issue-master/liveness-ownership';
export {
  collectBoardRows,
  defaultBoardCliContext,
  defaultBoardSourceEffects,
  renderBoardCli,
  requiredWorkspaceId,
  runBoardCli
} from './issue-master/board-sources';
export type { BoardCliContext } from './issue-master/board-sources';
export {
  ISSUE_MASTER_RECONCILE_EXTENSION_KEY,
  ISSUE_MASTER_RECONCILE_PROTOCOL,
  emptyReconcileState,
  parseReconcileState,
  reconcileDifferences,
  renderReconcileDifferences,
  runReconcileCli,
  writeReconcileState
} from './issue-master/reconcile';
export type { ReconcileDifference, ReconcileDifferenceKind, ReconcileState } from './issue-master/reconcile';
export {
  LANE_ABSENCE_GRACE_MS,
  LANE_LAUNCH_FAILURE_CAP,
  LANE_LAUNCH_RETRY_MS,
  LANE_RECONCILE_EXTENSION_KEY,
  LANE_RECONCILE_PROTOCOL,
  SUPERVISION_LANES,
  emptyLaneReconcileState,
  lanePresenceFromDriverObservation,
  lanePresenceFromLockEvidence,
  parseLaneReconcileState,
  reconcileSupervisionLanes,
  writeLaneReconcileState
} from './issue-master/lane-reconciliation';
export type { LaneReconcileDecision, LaneReconcileState, SupervisionLane } from './issue-master/lane-reconciliation';
export { reconcileLanesForHost, watchdogLockEvidence } from './issue-master/lane-activation';
export {
  DEAD_PANE_BLOCK_REASON,
  DEAD_PANE_RECOVERY_EXTENSION_KEY,
  DEAD_PANE_RECOVERY_PROTOCOL,
  DEAD_PANE_RESPAWN_CAP,
  DEAD_PANE_RESPAWN_RETRY_MS,
  parseDeadPaneRecoveryState,
  remediateDeadPanes,
  writeDeadPaneRecoveryState
} from './issue-master/dead-pane-remediation';
export type { DeadPaneRecoveryState, DeadPaneRemediation } from './issue-master/dead-pane-remediation';
export { declaredDeadPanes } from './issue-master/liveness-reconcile-facts';
export type { DeadPaneDeclaration } from './issue-master/liveness-reconcile-facts';
export { collectBriefFacts, renderBrief, runBriefCli } from './issue-master/brief';
export type { BriefFacts } from './issue-master/brief';
export { boardHeader, boardNextStepCell, renderBoard } from './issue-master/board-render';
export { boardDebt, boardPushKnobs, evaluateBoardPush } from './issue-master/board-policy';
export type { BoardPushDecision, BoardPushReason } from './issue-master/board-policy';
export { emptyBoardPushState, parseBoardPushState, writeBoardPushState } from './issue-master/board-model';
export type { BoardPushState, BoardRow } from './issue-master/board-model';
export {
  MONITOR_GUARD_RETIRED_EXIT_CODE,
  classifyMonitorGuardLane,
  evaluateMonitorGuard,
  runMonitorGuardCli
} from './issue-master/monitor-guard';
export type { MonitorGuardLane, MonitorGuardVerdict } from './issue-master/monitor-guard';

async function main(): Promise<void> {
  if (process.argv[2] === 'monitor-guard') {
    const { runMonitorGuardCli } = await import('./issue-master/monitor-guard');
    process.exit(runMonitorGuardCli(process.argv.slice(3)));
  } else if (process.argv[2] === 'brief') {
    const { runBriefCli } = await import('./issue-master/brief');
    process.exit(runBriefCli(process.argv.slice(3)));
  } else if (process.argv[2] === 'reconcile-lanes') {
    const { runLaneReconcileCli } = await import('./issue-master/lane-activation');
    process.exit(await runLaneReconcileCli(process.argv.slice(3)));
  } else if (process.argv[2] === 'reconcile') {
    const { runReconcileCli } = await import('./issue-master/reconcile');
    process.exit(await runReconcileCli(process.argv.slice(3)));
  } else if (process.argv[2] === 'board') {
    const { runBoardCli } = await import('./issue-master/board-sources');
    process.exit(runBoardCli(process.argv.slice(3)));
  } else if (process.argv.includes('--self-test')) {
    const { runSelfTest } = await import('./issue-master/liveness-self-test');
    await runSelfTest(import.meta.path);
  } else if (process.argv.some((argument) => argument.startsWith('--state-update-'))) {
    const { runStateUpdateFixture } = await import('./issue-master/liveness-diagnostics-self-test');
    runStateUpdateFixture();
  }
}

if (import.meta.main) void main();
