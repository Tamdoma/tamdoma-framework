#!/usr/bin/env bun

export { runCliCore } from '../cli/cli-core';
export { runRunStatusValidationSelfTests } from './run-status-validation-self-test';
export {
  runReconcileMergeCliFixture,
  runRunStatusMigrationAllSelfTests,
  runRunStatusMigrationSelfTests
} from './run-status-migration-self-test';
export { runMergeReconciliationSelfTests } from './merge-reconciliation-self-test';
export { runRunStatusRecordCliSelfTests } from './run-status-record-cli-self-test';
export { runRunStatusVerdictSelfTests } from './run-status-verdict-self-test';
export {
  runApprovalSelfTests,
  runRunStatusQualifiedTargetSelfTests,
  runRunStatusSelfTests,
  runRunStatusSeriesCollisionSelfTests,
  runRunStatusWorktreeCliSelfTests
} from './run-status-target-self-test';
export { runAuditAndTransitionSelfTests, runRunStatusCheckpointSelfTests } from './audit-transition-self-test';
export { runTokenLedgerSelfTests } from './token-ledger-self-test';
export { runArtifactBudgetSelfTests } from './artifact-budget-self-test';
export { runPacketWorktreeSelfTests } from './packet-worktree-self-test';
export { runResolverSelfTests, runSelfTest } from './resolver-self-test';
