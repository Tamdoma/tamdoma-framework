#!/usr/bin/env bun

export { DEADMAN_MS, ISSUE_MASTER_RUN_DIRECTORY, LIVENESS_PROTOCOL, POLL_MS } from './issue-master/liveness-model';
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
  MONITOR_GUARD_RETIRED_EXIT_CODE,
  classifyMonitorGuardLane,
  evaluateMonitorGuard,
  runMonitorGuardCli
} from './issue-master/monitor-guard';
export type { MonitorGuardLane, MonitorGuardVerdict } from './issue-master/monitor-guard';

if (import.meta.main) {
  if (process.argv[2] === 'monitor-guard') {
    const { runMonitorGuardCli } = await import('./issue-master/monitor-guard');
    process.exit(runMonitorGuardCli(process.argv.slice(3)));
  } else if (process.argv.includes('--self-test')) {
    const { runSelfTest } = await import('./issue-master/liveness-self-test');
    await runSelfTest(import.meta.path);
  } else if (process.argv.some((argument) => argument.startsWith('--state-update-'))) {
    const { runStateUpdateFixture } = await import('./issue-master/liveness-diagnostics-self-test');
    runStateUpdateFixture();
  }
}
