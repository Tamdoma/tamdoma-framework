#!/usr/bin/env bun

import { runCli } from './pair-orchestrator/cli';
export {
  BENCH_RETRY_COOLDOWN_MS,
  CURRENT_RUN_DIAGNOSTICS_RECORD_LIMIT,
  IMPLEMENTATION_SYNTHESIS_AUTHORIZATION,
  WATCH_RELOAD_EXIT_CODE
} from './pair-orchestrator/driver-model';
export { runtimeSourcePaths, sameWatchSourceSnapshot } from './pair-orchestrator/watch-sources';
export type { WatchSourceSnapshot } from './pair-orchestrator/reconciliation-contract';
export type {
  BenchCoverageBenchDiagnosticsRecord,
  BenchCoverageDiagnosticsRecord,
  BenchCoverageResumeDiagnosticsRecord,
  BenchResumePolicy,
  CurrentDiagnosticsRunEvidence,
  CurrentDiagnosticsRunMatch,
  CurrentDiagnosticsRunSelection,
  DecisionOutcomeDiagnosticsRecord,
  DiagnosticsRecord,
  DriverRunStatusToken,
  JsonValue,
  RuntimeKind,
  Slot
} from './pair-orchestrator/driver-model';
export {
  BoundaryParseError,
  CommandExecutionError,
  CONSUMED_CONFIG_KEYS,
  OrchestratorRefusalError,
  REFUSAL_CLASSES,
  requireOrchestratorRefusal,
  TEMPLATE_PLACEHOLDERS
} from './pair-orchestrator/command-boundaries';
export type {
  AgentStatus,
  CommandRequest,
  PaneLayoutObservation,
  PaneListEntry,
  RefusalClass,
  SessionSnapshot,
  SnapshotAgent,
  SnapshotLayout,
  SnapshotLayoutPane,
  SnapshotRect,
  SnapshotTab,
  TemplatePlaceholder
} from './pair-orchestrator/command-boundaries';
export {
  discoverPairOutcomes,
  discoverPairs,
  normalizeFilesystemPath,
  parsePaneLayoutEnvelope,
  parsePaneListEnvelope,
  parseSnapshotEnvelope
} from './pair-orchestrator/pair-discovery';
export type { DiscoveredPair, DiscoveryOutcome, PairPane } from './pair-orchestrator/pair-discovery';
export {
  acceptClearedSlotSession,
  assertPairIdentity,
  parseLifecyclePairTargetsJson,
  parseLifecyclePhaseJson,
  parseLifecycleResolveJson
} from './pair-orchestrator/lifecycle-boundary-model';
export type {
  BlockEvent,
  BlockOpenedEvent,
  BlockResolvedEvent,
  BlockRoute,
  NonCurrentRunStatusRead,
  ParsedBlockedLedger,
  ParsedRunStatus,
  StatusRead,
  TargetRef,
  VersionedParsedRunStatus,
  VersionedV3ParsedRunStatus
} from './pair-orchestrator/lifecycle-boundary-model';
export {
  isNonCurrentStatusRead,
  parseLifecycleStatusJson,
  targetKey
} from './pair-orchestrator/lifecycle-boundary-codec';
export {
  diagnosticsRunIdFromNow,
  pairTabLabel,
  parseDiagnosticsRecord,
  targetArguments,
  targetLabel
} from './pair-orchestrator/diagnostics-rendering';
export type { CommandResult } from './pair-orchestrator/diagnostics-rendering';
export {
  classifyLifecycleFailure,
  CommandAbortedError,
  MERGE_LANE_PROMPT_KEYS,
  parseCurrentDiagnosticsRunEvidence,
  RawDeliveryAttemptError,
  RECOVERY_ACTION_SPECS,
  UnsafePromptSurfaceError
} from './pair-orchestrator/diagnostics-boundaries';
export type {
  ActionSpec,
  ArtifactAction,
  ConfiguredPromptKey,
  LifecycleFailureClass,
  RecoveryActionId,
  RecoveryActionSpec,
  RecoverySemanticPromptKey,
  SemanticPromptKey
} from './pair-orchestrator/diagnostics-boundaries';
export { ACTION_CLASSIFICATION, ACTION_SPECS, parseArtifactState } from './pair-orchestrator/reducer-model';
export type {
  ActionClass,
  ArtifactSources,
  ArtifactState,
  DriveAction,
  FidelityState,
  MergeReleaseReducerDecision,
  RecoveryDriveAction,
  ReducerDecision,
  ReducerInput,
  StandardDriveAction
} from './pair-orchestrator/reducer-model';
export { canAutoApproveImplementation, reduceDispatch, requiredSemanticKeys } from './pair-orchestrator/reducer-policy';
export {
  renderActionPrompt,
  renderBootstrapPrompt,
  renderDispatchPrompt,
  renderTemplate,
  validateTemplates
} from './pair-orchestrator/prompt-templates';
export type {
  TemplateValues,
  TranscriptBaseline,
  TranscriptUsage,
  TranscriptUserTurn
} from './pair-orchestrator/prompt-templates';
export {
  decideBootstrapContextSkip,
  decideContextPolicy,
  parseClaudeTranscript,
  parsePiTranscript,
  parseTranscriptTurnEvidence,
  resolveAutoContextCeiling
} from './pair-orchestrator/transcript-policy';
export type {
  ContextDecision,
  ContextPolicyInput,
  PostconditionCapture,
  PostconditionDecision,
  TranscriptSource,
  TranscriptTurnEvidence
} from './pair-orchestrator/transcript-policy';
export {
  benchStateKey,
  classifyHeadAdvance,
  evaluateLifecycleProgress,
  evaluatePostcondition,
  fingerprintBenchStateKey,
  shouldResumeBench,
  shouldRetryBench
} from './pair-orchestrator/postcondition-policy';
export type {
  BenchRecord,
  BootstrapPairRecord,
  BoundBootstrapPairRecord,
  BoundCompletePairRecord,
  BoundPairRecord,
  CompletePairRecord,
  DeliveryState,
  EndEvidence,
  HeadAdvanceDecision,
  ObservedEnd,
  PairFile,
  PairLocationRecord,
  PairRecord,
  StartedDelivery,
  StartEvidence,
  SubmittedPrompt
} from './pair-orchestrator/postcondition-policy';
export { mergePairFile, pairFileReleased, parsePairFile, releasePairFile } from './pair-orchestrator/pair-file-codec';
export {
  decideSessionLock,
  evaluateAdoption,
  gateNotificationKey,
  handoverStallDue,
  parseHandoverContender,
  parseLaunchOwnerBinding,
  parseLockOwner,
  reduceBlockCounter,
  reduceCFixCounter,
  requireCurrentLockOwner,
  ReleaseLaunchError,
  resolveSessionLockEvidence,
  selectDriverEvidence,
  renderPairFile,
  sessionLockIdentity,
  shouldNotifyGate
} from './pair-orchestrator/adoption-lock-policy';
export type {
  AdoptionEvidence,
  BlockCounterDecision,
  BlockCounterState,
  CFixCounter,
  CFixDecision,
  CFixEvent,
  DeliveredPendingStart,
  EndObservation,
  CurrentLockOwner,
  HandoverContender,
  LaunchOwnerBinding,
  LockOwner,
  OwnerLockDecision,
  ParsedOwnerBinding,
  ReclaimLockDecision,
  PromptSurface,
  ReleaseLaunch,
  ReleaseSpawnRequest,
  SessionLockEvidence,
  SessionLockEvidenceInputs,
  StartObservation,
  TranscriptEvidence,
  UndeliveredDelivery,
  WatchControls
} from './pair-orchestrator/adoption-lock-policy';
export {
  classifyPromptSurface,
  decideTransportRetry,
  resolveHerdrBinaryPath,
  stripFaintGhostText
} from './pair-orchestrator/connector-contract';
export type {
  HerdrConnector,
  HostEffects,
  InFlightDescriptor,
  OperationalState,
  PendingDelivery,
  TransportRetryDecision
} from './pair-orchestrator/connector-contract';
export { createHerdrConnector } from './pair-orchestrator/herdr-connector';
export {
  acquireSessionLock,
  acquireSessionLockOrRequestWake,
  parseControlWorktreePath,
  releaseSessionLock,
  requireTranscriptUsage
} from './pair-orchestrator/session-lock';
export type { SessionLockAcquireResult } from './pair-orchestrator/session-lock';
export { transcriptEvidence } from './pair-orchestrator/adoption-evidence';
export { mergePairSession } from './pair-orchestrator/pair-adoption';
export type { MergePairSessionRequest } from './pair-orchestrator/pair-adoption';
export type { ReconciliationOptions, WatchHostOptions } from './pair-orchestrator/iteration-context';
export { clearSlotSession, readPaneTranscriptEvidence } from './pair-orchestrator/delivery-context';
export type { ClearSlotSessionRequest, ClearSlotSessionResult } from './pair-orchestrator/delivery-context';
export {
  AGENT_PROMPT_ERROR_CODES,
  WORKING_AGENT_PROMPT_TIMEOUT_MS,
  bareAgentPromptArguments,
  classifyAgentPromptError,
  failedDelivery,
  normalizeCommandFailure,
  normalizePendingPayload,
  parseHerdrAgentResult,
  settledAgentPromptArguments,
  stagedEvidenceFromPromptSurface,
  workingAgentPromptArguments,
  workingAgentPromptResultFailure
} from './pair-orchestrator/delivery-contract';
export type {
  AgentPromptErrorCode,
  CommandFailureEvidence,
  DeliveryOutcome,
  StagedDeliveryCompletion,
  StagedDeliveryEvidence
} from './pair-orchestrator/delivery-contract';
export { dispatchResultForStop } from './pair-orchestrator/dispatch';
export type { RepositoryReconciliationRequest } from './pair-orchestrator/reconciliation-contract';
export {
  createOperationalState,
  pauseWithFlag,
  readPauseFlag,
  reconcileRepositoryOnce,
  resumeWithFlag
} from './pair-orchestrator/reconciliation-scheduler';
export { runAdoptReleaseAction, runWakeHost } from './pair-orchestrator/wake-actions';
export { runPairBindAction, runParkUnparkAction } from './pair-orchestrator/pair-binding';
export type { PairBindRequest, PairBindResult } from './pair-orchestrator/pair-binding';
export { runWatchHost } from './pair-orchestrator/watch-supervisor';
export {
  createFilteredFilesystemTriggerSource,
  createManualTriggerSource,
  createSelfWriteFileChangeFilter,
  createSupervisionTriggerSource
} from './pair-orchestrator/supervision-trigger-source';
export type {
  HerdrEventWarning,
  HerdrEventConnectionState,
  SupervisionTrigger,
  SupervisionTriggerSource,
  TriggerDeadline
} from './pair-orchestrator/supervision-trigger-source';
export {
  findTranscriptSource,
  processTableCommand,
  processStartedAtCommand,
  resolveContextWindowSource,
  spawnReleaseProcess
} from './pair-orchestrator/node-runtime';
export {
  CHILD_REGISTRY_DIRECTORY,
  CHILD_REGISTRY_PROTOCOL,
  CHILD_REGISTRY_STATUSES,
  CHILD_ROLES,
  childRegistryIdentity,
  childRegistryRecord,
  decideChildSpawn
} from './pair-orchestrator/child-registry';
export type {
  ChildActivitySummary,
  ChildRegistryIdentity,
  ChildRegistryRecord,
  ChildRegistryStatus,
  ChildSpawnDecision
} from './pair-orchestrator/child-registry';
export {
  childRegistryDirectory,
  childRegistryRecordDigests,
  childRegistryTargetDirectory,
  clearChildRegistryRecords,
  readChildRegistryRecord,
  writeChildRegistryRecord
} from './pair-orchestrator/child-registry-store';
export type { ChildRegistryClearResult } from './pair-orchestrator/child-registry-store';
export {
  IMPLEMENTATION_FOOTPRINT_DIRECTORY,
  IMPLEMENTATION_FOOTPRINT_PROTOCOL,
  capabilityCluster,
  derivePlanFootprint,
  footprintClusters,
  implementationFootprint,
  planFootprintCandidates
} from './pair-orchestrator/implementation-footprint';
export type {
  FootprintSurfaces,
  ImplementationFootprint,
  ImplementationFootprintOrigin
} from './pair-orchestrator/implementation-footprint';
export {
  clearImplementationFootprint,
  implementationFootprintDirectory,
  implementationFootprintEntries,
  implementationFootprintTargetDirectory,
  listImplementationFootprints,
  readImplementationFootprint,
  reconcileImplementationFootprints,
  writeImplementationFootprint
} from './pair-orchestrator/implementation-footprint-store';
export type { ImplementationFootprintClearResult } from './pair-orchestrator/implementation-footprint-store';
export {
  PENDING_QUESTION_DIRECTORY,
  PENDING_QUESTION_FILE_EXTENSION,
  PENDING_QUESTION_PROTOCOL,
  parsePendingQuestionMarker,
  pendingQuestionFileName,
  pendingQuestionPaneId,
  renderPendingQuestionMarker
} from './pair-orchestrator/pending-question-codec';
export type { PendingQuestionMarker } from './pair-orchestrator/pending-question-codec';
export {
  closePendingQuestionMarker,
  openPendingQuestionMarker,
  pendingQuestionFailureField,
  pendingQuestionDirectory,
  pendingQuestionMarkerPath,
  readPendingQuestionMarkers
} from './pair-orchestrator/pending-question-store';
export type {
  PendingQuestionCloseResult,
  PendingQuestionMarkerFailure,
  PendingQuestionMarkerScan
} from './pair-orchestrator/pending-question-store';
export { renderWipBoard } from './pair-orchestrator/wip-board';
export type { WipBoardQueueRow, WipBoardRow } from './pair-orchestrator/wip-board';
export {
  WIP_GUARDED_KEYS,
  decideWipQueue,
  footprintOwnsClusters,
  renderWipQueueNarration
} from './pair-orchestrator/wip-policy';
export type { WipDecision } from './pair-orchestrator/wip-policy';
export { renderHelp } from './pair-orchestrator/cli-help';
export { runCli } from './pair-orchestrator/cli';

if (require.main === module) {
  void runCli().then((exitCode) => {
    process.exitCode = exitCode;
  });
}
