#!/usr/bin/env bun

import { runCliCore } from './lifecycle/cli/cli-core';
export {
  ISSUE_PHASES,
  MODEL_CLASSES,
  MODEL_EFFORTS,
  MODEL_ROUTING_TIERS,
  ISSUE_PHASE_DEPTHS,
  ORCHESTRATOR_CONTEXT_POLICIES,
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
  IssueArtifactOwnership,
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
  IssuesOrchestratorGates,
  IssuesOrchestratorGrammar,
  IssueState,
  IssuesOrchestratorModelClasses,
  IssuesOrchestratorStepOverride,
  MergeCandidateEvidence,
  ModelClass,
  ModelEffort,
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
export {
  RUN_STATUS_WORKFLOW_RECORD_KEYS,
  allowedTransitions,
  branchForSlug,
  createdFor,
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
export type { ManagedWorktree, PhysicalArtifact, WorktreePorcelainEntry } from './lifecycle/config-state-codec';
export {
  artifactRootRepoPath,
  assertSeriesLeafRetirementAllowed,
  assertSeriesMatchesPhysical,
  collectPhysicalArtifacts,
  createIssueState,
  createSeriesState,
  discoverSeriesStates,
  findSeriesLeavesByPhase,
  isSeriesContainerRetirementEligible,
  parseWorktreePorcelain,
  readIssuePhase,
  readSeriesLeafPhase,
  resolveControlRoot,
  writeIssuePhase
} from './lifecycle/repository-discovery';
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
  resolveSlug
} from './lifecycle/run-status-boundaries';
export { judgeRunStatus, readActivePairTargetRunStatus, readRunStatus } from './lifecycle/run-status-store';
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
export type { TokenLedgerRow } from './lifecycle/token-ledger-model';
export { TOKEN_LEDGER_FILE_NAME } from './lifecycle/token-ledger-model';
export { TOKEN_LEDGER_HEADER, parseTokenLedgerDocument, renderTokenLedgerRow } from './lifecycle/token-ledger-codec';
export {
  configuredImplementationRebuttalGate,
  workflowRunStatusRecordOwner,
  writeRunStatusNextStep,
  writeRunStatusRecord
} from './lifecycle/run-status-transitions';
export type { WorkflowRunStatusRecordOwner } from './lifecycle/run-status-transitions';
export { openRunStatusBlock, writeRunStatusMergeVerdict } from './lifecycle/run-status-blocks';
export {
  advanceSeriesLeafForApproval,
  isOwnedIssueArtifactPath,
  ISSUE_MASTER_SETTINGS_ENTRIES,
  IssueMasterSettingsError,
  listActivePairTargets,
  listPairTargets,
  listManagedWorktrees,
  resolveIssueArtifactOwnership,
  resolveManagedWorktree,
  resolveRunStatusBlock,
  transitionSeriesLeaf
} from './lifecycle/lifecycle-repository';
export type { IssueMasterSettingsStamp } from './lifecycle/lifecycle-repository';
export {
  CROSS_VENDOR_GUARDED_KEYS,
  MECHANICAL_STEP_KEYS,
  MECHANICAL_STEP_REMITS,
  maxModelClass,
  mechanicalStepRemit,
  modelClassRank,
  resolveModelClass,
  routesModelClass
} from './lifecycle/model-class-policy';
export type { ModelClassSource, ResolvedModelClass } from './lifecycle/model-class-policy';
export {
  MODEL_CLASS_RISK_FEATURES,
  classifyModelClassRisk,
  modelClassRiskFeatures
} from './lifecycle/model-risk-classifier';
export type {
  ModelClassPromotion,
  ModelClassRiskFeature,
  ModelClassRiskSignals
} from './lifecycle/model-risk-classifier';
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
