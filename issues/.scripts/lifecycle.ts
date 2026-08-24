#!/usr/bin/env bun

import { runCliCore } from './lifecycle/cli/cli-core';
export {
  CHILD_MODEL_SEATS,
  ISSUE_PHASES,
  MODEL_ROLES,
  MODEL_EFFORTS,
  MODEL_ROUTING_TIERS,
  ISSUE_PHASE_DEPTHS,
  ISSUE_INSPECTOR_ROLES,
  ISSUE_MERGE_HOLDS,
  ORCHESTRATOR_CONTEXT_POLICIES,
  ORCHESTRATOR_HOUSE_RULE_ACTIONS,
  RUN_STATUS_BLOCK_HOUSE_RULE_ROUTE_KINDS,
  RUN_STATUS_BLOCK_RECOVERY_ROUTE_KINDS,
  ORCHESTRATOR_PHASE_DEPTHS,
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS,
  RUN_STATUS_PROTOCOL,
  RUN_STATUS_PROTOCOL_V1,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_PROTOCOL_V4,
  RUN_STATUS_PROTOCOL_V5,
  RUN_STATUS_TOKENS
} from './lifecycle/lifecycle-model';
export type {
  ActivePairTarget,
  ChildModelSeat,
  IssueArtifactOwnership,
  IssueInspectorRole,
  IssuePhase,
  IssuePhaseDepth,
  IssuePhaseRead,
  IssueRootName,
  IssuesBroadcast,
  IssuesBroadcastDiscord,
  IssuesConfig,
  IssuesGrounding,
  IssuesGroundingPaths,
  IssuesOrchestrator,
  IssuesOrchestratorCheckpointContextThreshold,
  IssuesOrchestratorDrill,
  IssuesOrchestratorGates,
  IssuesOrchestratorGrammar,
  IssueState,
  IssuesOrchestratorModelRoleBinding,
  IssuesOrchestratorModelRoles,
  IssuesOrchestratorStepOverride,
  MergeCandidateEvidence,
  ModelEffort,
  ModelRole,
  ModelRoutingTier,
  OpenedRunStatusBlockEvent,
  OrchestratorContextPolicy,
  OrchestratorImplementationRebuttalGate,
  OrchestratorImplementationSynthGate,
  OrchestratorMergeGate,
  OrchestratorParkAfterScaffoldGate,
  OrchestratorPhaseDepth,
  OrchestratorPlanningSynthGate,
  PairTarget,
  OrchestratorRebuttalRounds,
  ResolvedRunStatusBlockEvent,
  RunStatusBlockedLedger,
  RunStatusBlockEvent,
  RunStatusBlockRecoveryStep,
  RunStatusBlockResolutionAction,
  RunStatusBlockResumeStep,
  RunStatusBlockRoute,
  RunStatusBlockRouteKind,
  RunStatusBlockRouteTarget,
  RunStatusBlockSourceStep,
  RunStatusMergeVerdict,
  RunStatusProtocol,
  RunStatusSlot,
  RunStatusToken,
  SeriesLeafPhaseRead,
  SeriesLeafState,
  SeriesState
} from './lifecycle/lifecycle-model';
export {
  RUN_STATUS_RECORD_VALUE_OPTIONS,
  RUN_STATUS_WORKFLOW_RECORD_VALUE_OPTIONS
} from './lifecycle/run-status-model';
export type {
  AbsentRunStatusRead,
  JsonYamlMap,
  JsonYamlScalar,
  JsonYamlValue,
  LegacyRunStatus,
  PredecessorRunStatus,
  PresentRunStatusRead,
  RunStatus,
  RunStatusJudgeContext,
  RunStatusMergeVerdicts,
  RunStatusRead,
  RunStatusRecordKey,
  RunStatusRecords,
  RunStatusRecordValue,
  RunStatusVerdict,
  UnsupportedRunStatus,
  VersionedRunStatus,
  VersionedRunStatusV2,
  VersionedRunStatusV3,
  VersionedRunStatusV4,
  VersionedRunStatusV5,
  WorkflowRunStatusRecordKey,
  WorkflowRunStatusRecordValue
} from './lifecycle/run-status-model';
export { createdFor } from './lifecycle/first-add-timestamp';
export {
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  allowedTransitions,
  branchForSlug,
  isAllowedTransition,
  legalRunStatusSuccessors,
  normalizeRepoPath,
  parseIssueRootName
} from './lifecycle/run-status-protocol';
export {
  activeIssuesRoot,
  issueDir,
  normalizeAbsolutePath,
  parseIssuesConfig,
  parseIssueState,
  parseSeriesRows,
  parseSeriesState,
  parseSeriesTableRows,
  readConfig,
  seriesDir
} from './lifecycle/config-state-codec';
export {
  assertNotDrillTarget,
  DrillTargetError,
  isDrillTarget,
  isDrillTargetIfPresent,
  isMergeHeldTarget
} from './lifecycle/drill-marker';
export type { ManagedWorktree, PhysicalArtifact, WorktreePorcelainEntry } from './lifecycle/config-state-codec';
export {
  artifactRootRepoPath,
  assertSeriesLeafRetirementAllowed,
  assertSeriesMatchesPhysical,
  collectPhysicalArtifacts,
  createIssueState,
  discoverSeriesStates,
  findSeriesLeavesByPhase,
  findSeriesLeavesByPhaseResult,
  isSeriesContainerRetirementEligible,
  reportSeriesInconsistencies,
  refuseSeriesInconsistency,
  parseWorktreePorcelain,
  readIssuePhase,
  readSeriesLeafPhase,
  resolveSeriesLeafArtifactResult,
  resolveControlRoot,
  writeIssueMergeHold,
  writeIssuePhase,
  writeIssuePosture,
  writeSeriesLeafMergeHold,
  writeSeriesLeafPosture
} from './lifecycle/repository-discovery';
export { createSeriesState } from './lifecycle/series-creation';
export { writeIssueDependencies } from './lifecycle/issue-state-fields-store';
export type {
  CommitContainmentRequest,
  CommitContainmentResult,
  SeriesLeafByPhase
} from './lifecycle/repository-discovery';
export {
  RUN_STATUS_HOOK_DIR_ENV,
  RUN_STATUS_HOOK_STAGE_ENV,
  RUN_STATUS_HOOK_TAG_ENV,
  RUN_STATUS_LOCK_RETRY_MS,
  resolveSlug,
  runStatusBlockedLedger
} from './lifecycle/run-status-boundaries';
export { reduceRunStatusBlockLedger } from './lifecycle/run-status-verdict';
export { resolveBootstrapIdentity } from './lifecycle/bootstrap-identity';
export type { BootstrapIdentity } from './lifecycle/bootstrap-identity';
export {
  createVersionedRunStatus,
  judgeRunStatus,
  readActivePairTargetRunStatus,
  readRunStatus
} from './lifecycle/run-status-store';
export {
  classifyCommitContainment,
  pauseForRunStatusHook,
  sleepMs,
  withFileLock
} from './lifecycle/merge-status-reconciliation';
export type { FileLockRequest } from './lifecycle/merge-status-reconciliation';
export {
  ARTIFACT_REGISTRY_PROTOCOL,
  agentLocationIdentity,
  artifactIdentity,
  artifactRegistryFileName,
  artifactTargetKey,
  parseArtifactTargetKey,
  sameArtifactRecord
} from './lifecycle/artifact-registry-model';
export type {
  AgentArtifactRecord,
  ArtifactRecord,
  ArtifactRegistryDocument,
  ArtifactTarget,
  MergedCommitTerminalProof,
  PaneArtifactRecord,
  TabArtifactRecord,
  WorktreeArtifactRecord
} from './lifecycle/artifact-registry-model';
export {
  GROUNDING_MANIFEST_DIRECTORY,
  GROUNDING_MANIFEST_PROTOCOL,
  clearGroundingManifests,
  groundingManifestDirectory,
  groundingManifestPhases,
  readGroundingManifest,
  recordGroundingManifest
} from './lifecycle/grounding-manifest';
export type { GroundingManifest } from './lifecycle/grounding-manifest';
export {
  artifactRecordToJson,
  parseArtifactRecord,
  parseArtifactRegistryDocument,
  renderRecordArtifactCommand
} from './lifecycle/artifact-registry-codec';
export {
  artifactRegistryDirectory,
  artifactRegistryPath,
  readAllArtifactRegistries,
  readArtifactRegistry,
  recordArtifact,
  retireArtifact,
  retireMergedWorktreeArtifact
} from './lifecycle/artifact-registry-store';
export type {
  ArtifactMutationRequest,
  ArtifactMutationResult,
  MergedWorktreeRetirementRequest
} from './lifecycle/artifact-registry-store';
export {
  ARTIFACT_BUDGET_BYTES,
  ARTIFACT_BUDGET_DECLARATION_PREFIX,
  ARTIFACT_BUDGET_LINES
} from './lifecycle/artifact-budget';
export type { ArtifactBudgetMeasurement, ArtifactBudgetOutcome } from './lifecycle/artifact-budget';
export { checkArtifactBudgets } from './lifecycle/artifact-budget-store';
export type { ArtifactBudgetReport } from './lifecycle/artifact-budget-store';
export {
  ALIGNMENT_FILE_NAME,
  AlignmentError,
  alignmentUnansweredRowIds,
  alignmentVerdict,
  deriveAlignmentRoundVerdict,
  parseAlignment,
  parseAlignmentAgainstPositions
} from './lifecycle/alignment-codec';
export type { AlignmentRoundDerivation, AlignmentRoundVerdict, AlignmentVerdict } from './lifecycle/alignment-codec';
export { parseDecisionTable } from './lifecycle/decision-table-codec';
export type {
  TokenLedgerChildRow,
  TokenLedgerDispatchOutcome,
  TokenLedgerEntry,
  TokenLedgerJudgmentChildRow,
  TokenLedgerPacketChildRow,
  TokenLedgerRead,
  TokenLedgerRow
} from './lifecycle/token-ledger-model';
export {
  TOKEN_LEDGER_BUDGET_REASON_PREFIX,
  TOKEN_LEDGER_FILE_NAME,
  TOKEN_LEDGER_JUDGMENT_CHILD_STEPS,
  TOKEN_LEDGER_PROTOCOLS,
  isTokenLedgerBudgetReason,
  isTokenLedgerChildRow,
  isTokenLedgerJudgmentChildRow,
  isTokenLedgerPacketChildRow,
  tokenLedgerDispatchRows,
  tokenLedgerProtocolFor
} from './lifecycle/token-ledger-model';
export { reportExecutionPackets } from './lifecycle/execution-packet-store';
export {
  TOKEN_LEDGER_HEADER,
  parseTokenLedgerDocument,
  readTokenLedgerDocument,
  renderTokenLedgerRow,
  tokenLedgerHeader
} from './lifecycle/token-ledger-codec';
export {
  appendTokenLedgerDispatchRow,
  readTargetLedgerArtifacts,
  rollUpTokenLedger
} from './lifecycle/token-ledger-store';
export type { TargetLedgerArtifacts } from './lifecycle/token-ledger-store';
export {
  configuredImplementationRebuttalGate,
  workflowRunStatusRecordOwner,
  writeRunStatusNextStep,
  writeRunStatusRecord
} from './lifecycle/run-status-transitions';
export type { WorkflowRunStatusRecordOwner } from './lifecycle/run-status-transitions';
export { openRunStatusBlock, writeRunStatusMergeVerdict } from './lifecycle/run-status-blocks';
export {
  isOwnedIssueArtifactPath,
  ISSUE_MASTER_SETTINGS_ENTRIES,
  IssueMasterSettingsError,
  listActivePairTargets,
  listPairTargetsResult,
  listPairTargets,
  listManagedWorktrees,
  preflightRunStatusBlock,
  resolveIssueArtifactOwnership,
  resolveManagedWorktree,
  resolveRunStatusBlock,
  transitionSeriesLeaf
} from './lifecycle/lifecycle-repository';
export type { IssueMasterSettingsStamp, PairTargetDiscoveryResult } from './lifecycle/lifecycle-repository';
export type {
  ResolveSeriesLeafArtifactResult,
  SeriesInconsistency,
  SeriesInconsistencyKind,
  SeriesLeafDiscoveryResult,
  SeriesPhysicalValidationResult
} from './lifecycle/repository-discovery';
export {
  IMPLEMENTER_STEP_KEYS,
  IMPLEMENTER_STEP_REMITS,
  MODEL_ROLE_DEFAULT_EFFORT,
  implementerStepRemit,
  maxModelEffort,
  maxModelRole,
  modelEffortRank,
  modelRoleRank,
  resolveModelRole,
  routesModelRole,
  routesResolvedModelRole
} from './lifecycle/model-role-policy';
export type { ModelEffortSource, ModelRoleSource, ResolvedModelRole } from './lifecycle/model-role-policy';
export {
  MODEL_ROLE_RISK_FEATURES,
  classifyModelRoleRisk,
  modelRoleRiskFeatures
} from './lifecycle/model-risk-classifier';
export type { ModelRolePromotion, ModelRoleRiskFeature, ModelRoleRiskSignals } from './lifecycle/model-risk-classifier';
export {
  MODEL_RISK_RESPONSE_KINDS,
  MODEL_ROLE_FAILURE_CAUSES,
  classifyModelRiskResponse
} from './lifecycle/model-risk-response';
export type {
  ModelRiskResponse,
  ModelRiskResponseKind,
  ModelRiskResponseSignals,
  ModelRoleFailureCause
} from './lifecycle/model-risk-response';
export { resolveIssueInspectorRole } from './lifecycle/creation-gate-policy';
export {
  BroadcastTargetError,
  assertLifecycleBroadcastTargetAllowed,
  parseLifecycleBroadcastTarget
} from './lifecycle/broadcast-boundary';
export { auditLiveSeries } from './lifecycle/repository-audit';
export { stampIssueMasterSettings } from './lifecycle/issue-master-settings';

if (require.main === module) {
  if (process.argv.includes('--self-test')) {
    import('./lifecycle/lifecycle-self-test')
      .then(({ runSelfTest }) => runSelfTest())
      .catch((error: Error) => {
        process.stderr.write(`${error.message}\n`);
        process.exitCode = 1;
      });
  } else process.exitCode = runCliCore();
}
