#!/usr/bin/env bun

export {
  runApprovalSelfTests,
  runArtifactBudgetSelfTests,
  runAuditAndTransitionSelfTests,
  runCliCore,
  runMergeReconciliationSelfTests,
  runReconcileMergeCliFixture,
  runResolverSelfTests,
  runRunStatusCheckpointSelfTests,
  runRunStatusMigrationAllSelfTests,
  runRunStatusMigrationSelfTests,
  runRunStatusQualifiedTargetSelfTests,
  runRunStatusRecordCliSelfTests,
  runRunStatusSelfTests,
  runRunStatusSeriesCollisionSelfTests,
  runRunStatusValidationSelfTests,
  runRunStatusVerdictSelfTests,
  runRunStatusWorktreeCliSelfTests,
  runSelfTest,
  runTokenLedgerSelfTests
} from './self-tests/run-lifecycle-self-tests';
