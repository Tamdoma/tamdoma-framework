#!/usr/bin/env bun

export {
  runApprovalSelfTests,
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
  runSelfTest
} from './self-tests/run-lifecycle-self-tests';
