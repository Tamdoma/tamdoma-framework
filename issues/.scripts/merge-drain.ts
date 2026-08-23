#!/usr/bin/env bun

import { runCli } from './merge-drain/cli';
export {
  decideMergeEligibility,
  discoverEligibleCandidates,
  findDMergeCheckpoint,
  freezeMergeSnapshot,
  parseSeriesLeafOrder,
  stableTopologicalOrder,
  targetIdentity
} from './merge-drain/merge-drain-model';
export type {
  BranchPostcondition,
  CheckpointRevision,
  DMergeCheckpoint,
  HoldPlanEvidence,
  HoldProposalBasisEvidence,
  MergeEligibilityDecision,
  MergeEligibilityEvidence,
  MergeEligibilityRunStatus,
  MergeQueueSummary,
  MergeQueueHeldExclusion,
  MergeSnapshot,
  MergeTarget,
  MergeTargetSource,
  PostconditionClassification,
  PostconditionEvidence,
  PostconditionRunStatusEvidence,
  QueuedMergeTarget,
  SeriesMergeTarget,
  SeriesTargetSource,
  StandaloneMergeTarget,
  StandaloneTargetSource
} from './merge-drain/merge-drain-model';
export {
  acquireMergeLock,
  classifyPostcondition,
  createMergeLockOwner,
  decideFreshness,
  decidePostDispatch,
  DRAIN_TEMPLATE_SPECS,
  manuallyReleaseMergeLock,
  MergeLockHeldError,
  mergeLockPath,
  parseHoldPlanEvidence,
  parseMergeLockOwner,
  processIsLive,
  proposalBasisIsCurrent,
  readMergeLockOwner,
  releaseMergeLock,
  validateDrainTemplateValues
} from './merge-drain/merge-policy';
export type {
  DrainTemplates,
  FreshEligibility,
  FreshnessDecision,
  MergeLockHandle,
  MergeLockOwner,
  PidLivenessProbe,
  PostDispatchDecision,
  TemplateRenderValues
} from './merge-drain/merge-policy';
export {
  MergerResolutionError,
  parseHerdrSnapshot,
  renderDrainTemplate,
  validateDrainTemplates,
  validateMerger
} from './merge-drain/herdr-boundaries';
export type {
  DrainLaneStop,
  HerdrAgent,
  HerdrConnector,
  HerdrLayout,
  HerdrLayoutPane,
  HerdrPane,
  HerdrSnapshot,
  HerdrTab,
  LaneBaseline,
  LaneRestoration,
  LaneStopReason,
  MergeAbortResult,
  MergeDrainNarrationEvent,
  MergerResolutionEvidence,
  TargetOutcome,
  UntrackedFingerprint
} from './merge-drain/herdr-boundaries';
export {
  DrainStoppedError,
  HerdrTransportError,
  provisionDedicatedMerger,
  resolveDedicatedMerger
} from './merge-drain/merger-selection';
export { teardownIdleMergerHost } from './merge-drain/merger-teardown';
export type {
  DrainRequest,
  DrainResult,
  HerdrFailureContext,
  HerdrRetryWarning,
  MergeDrainEffects,
  MergerProvisionResult,
  MergerSelector
} from './merge-drain/merger-selection';
export {
  captureLaneBaseline,
  compareLaneRestoration,
  discoverMergeQueueSummary,
  discoverOrderedSnapshot,
  discoverTargetSources,
  drainMergeLane,
  readFirstParentCheckpointHistory,
  readPostconditionEvidence
} from './merge-drain/merge-lane';
export {
  CLI_VERBS,
  createRepositoryDrainEffects,
  createSpawnHerdrConnector,
  parseDrainSelector,
  releaseMergeLane,
  renderHelp,
  renderNarrationEvent,
  resolveHerdrBinaryPath,
  resolveHerdrWorkspaceId
} from './merge-drain/repository-effects';
export type { ReleaseRequest, ReleaseResult } from './merge-drain/repository-effects';
export { runCli, runSelfTest } from './merge-drain/cli';

if (require.main === module) {
  void runCli();
}
