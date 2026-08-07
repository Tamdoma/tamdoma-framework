#!/usr/bin/env bun

import { runCliCore } from './lifecycle/cli/cli-core';
export {
  ISSUE_PHASES,
  RUN_STATUS_BLOCK_NOTIFICATION_MAX_CODE_POINTS,
  RUN_STATUS_BLOCK_TEXT_MAX_CODE_POINTS,
  RUN_STATUS_PROTOCOL,
  RUN_STATUS_PROTOCOL_V1,
  RUN_STATUS_PROTOCOL_V2,
  RUN_STATUS_PROTOCOL_V3,
  RUN_STATUS_TOKENS
} from './lifecycle/lifecycle-model';
export type {
  ActivePairTarget,
  IssueArtifactOwnership,
  IssuePhase,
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
  MergeCandidateEvidence,
  OpenedRunStatusBlockEvent,
  OrchestratorImplementationSynthGate,
  OrchestratorMergeGate,
  OrchestratorParkAfterScaffoldGate,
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
  WorkflowRunStatusRecordKey,
  WorkflowRunStatusRecordValue
} from './lifecycle/run-status-model';
export {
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
  readConfig,
  seriesDir
} from './lifecycle/config-state-codec';
export type { ManagedWorktree, WorktreePorcelainEntry } from './lifecycle/config-state-codec';
export {
  assertSeriesLeafRetirementAllowed,
  assertSeriesMatchesPhysical,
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
export { resolveSlug } from './lifecycle/run-status-boundaries';
export { judgeRunStatus, readActivePairTargetRunStatus, readRunStatus } from './lifecycle/run-status-store';
export { classifyCommitContainment } from './lifecycle/merge-status-reconciliation';
export {
  ARTIFACT_REGISTRY_PROTOCOL,
  agentLocationIdentity,
  artifactIdentity,
  artifactRegistryFileName,
  artifactTargetKey,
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
