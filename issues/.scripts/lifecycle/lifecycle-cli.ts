#!/usr/bin/env bun

import * as path from 'path';
import { readGitDirectory } from './repository-effects';

// # State File Owner: state.yaml is written only by the reconciler on its own checkout of main, never
// by a seat. A seat runs inside a linked worktree, whose git directory is not the common one, so the
// two phase verbs refuse there and stay callable from the main checkout.
export const STATE_FILE_OWNER_RULE = '# State File Owner';

const STATE_FILE_OWNER_VERBS: ReadonlySet<string> = new Set(['phase', 'transition']);

function isLinkedWorktree(execRoot: string): boolean {
  const gitDir = path.resolve(execRoot, readGitDirectory(execRoot, '--git-dir'));
  const commonDir = path.resolve(execRoot, readGitDirectory(execRoot, '--git-common-dir'));
  return gitDir !== commonDir;
}

// The one-line reason a phase-writing verb exits 1 with inside a linked worktree, or null when the
// verb is not `phase issue` / `transition issue` or the checkout owns state.yaml.
export function stateFileOwnerRefusal(args: readonly string[], execRoot: string): string | null {
  if (!STATE_FILE_OWNER_VERBS.has(args[0]) || args[1] !== 'issue') return null;
  return isLinkedWorktree(execRoot)
    ? `Refusing ${args[0]} issue inside the linked worktree ${execRoot}: ${STATE_FILE_OWNER_RULE} rule, state.yaml is written only by the reconciler on its own checkout of main`
    : null;
}

export {
  STATUS_MIGRATE_USAGE,
  STATUS_READ_USAGE,
  STATUS_RECONCILE_MERGE_USAGE,
  STATUS_VERDICT_USAGE,
  STATUS_WRITE_USAGE
} from './cli/cli-interface';
export type { CliContext, CliOutcome, TransitionCliContext } from './cli/cli-interface';
export {
  ARTIFACT_USAGE,
  BUDGET_CHECK_USAGE,
  DECISIONS_MERGE_USAGE,
  PAUSE_FLAG_PATH_USAGE,
  TOKEN_REPORT_USAGE,
  TOKEN_ROLLUP_USAGE
} from './cli/cli-interface';
export {
  OPEN_BLOCK_USAGE,
  RESOLVE_BLOCK_USAGE,
  UNHANDLED_CLI_OUTCOME,
  firstHandledCliOutcome,
  handledCliOutcome,
  parseMessage,
  parseRunStatusLocatorWithTail,
  runArtifactCli,
  runBudgetCheckCli,
  runDecisionsMergeCli,
  runDependencySetCli,
  runIssueTransitionCli,
  runOpenBlockCli,
  runPauseFlagPathCli,
  runGroundingManifestCli,
  runLedgerChildAddCli,
  runPhaseCli,
  runReconcileMergeCli,
  runResolveBlockCli,
  runResolveBootstrapCli,
  runResolveCli,
  runSeriesTransitionCli,
  runStatusCli,
  runStatusMigrateAllCli,
  runStatusMigrateCli,
  runStatusReadCli,
  runStatusRecordCli,
  runStatusVerdictCli,
  runStatusWriteCli,
  runTokenReportCli,
  runTokenRollUpCli
} from './cli/cli-handlers';
export { runLedgerDispatchAddCli } from './cli/cli-ledger-handlers';
