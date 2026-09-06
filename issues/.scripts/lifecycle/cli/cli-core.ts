#!/usr/bin/env bun

import { defaultRoot } from '../config-state-codec';
import { runLedgerDispatchAddCli } from './cli-ledger-handlers';
import { auditLiveSeries } from '../repository-audit';
import type { CliContext } from '../lifecycle-cli';
import { stateFileOwnerRefusal } from '../lifecycle-cli';
import {
  firstHandledCliOutcome,
  runArtifactCli,
  runBudgetCheckCli,
  runDecisionsMergeCli,
  runGroundingManifestCli,
  runLedgerChildAddCli,
  runPauseFlagPathCli,
  runPhaseCli,
  runResolveCli,
  runResolveBootstrapCli,
  runStatusCli,
  runTokenReportCli,
  runTokenRollUpCli
} from '../lifecycle-cli';
import { runTransitionCli } from '../transition-cli';
import { runDependencySetCli } from './cli-handlers';
import { runMergeHoldCli } from './cli-merge-hold';
import { runSeedDeferredCli } from './cli-seed-deferred';

function rejectRetiredAdvanceCommand(args: readonly string[]): void {
  if (args[0] === 'advance')
    throw new Error('The public advance command is retired; release requires both merge-ready status verdicts.');
}

export function runCliCore(
  args = process.argv.slice(2),
  execRoot = defaultRoot(),
  log: (message: string) => void = console.log
): number {
  if (args.includes('--audit-bridge')) {
    auditLiveSeries(execRoot);
    log('issues lifecycle: audit-bridge ok');
    return 0;
  }
  rejectRetiredAdvanceCommand(args);
  const refusal = stateFileOwnerRefusal(args, execRoot);
  if (refusal !== null) {
    log(refusal);
    return 1;
  }
  const context: CliContext = { execRoot, log };
  const outcome = firstHandledCliOutcome(
    runPhaseCli(args, context),
    runPauseFlagPathCli(args, context),
    runResolveCli(args, context),
    runResolveBootstrapCli(args, context),
    runGroundingManifestCli(args, context),
    runArtifactCli(args, context),
    runTokenReportCli(args, context),
    runLedgerChildAddCli(args, context),
    runLedgerDispatchAddCli(args, context),
    runDependencySetCli(args, context),
    runTokenRollUpCli(args, context),
    runBudgetCheckCli(args, context),
    runDecisionsMergeCli(args, context),
    runMergeHoldCli(args, context),
    runSeedDeferredCli(args, context),
    runStatusCli(args, context),
    runTransitionCli(args, context)
  );
  if (outcome.handled) return outcome.exitCode;
  log(
    'issues lifecycle module is inert; run with --self-test, --audit-bridge, phase, pause-flag-path, resolve, resolve-bootstrap, grounding-manifest, record-artifact, retire-artifact, token-report, token-rollup, ledger-child-add, ledger-dispatch-add, dependency-set, budget-check, decisions-merge, merge-hold, seed-deferred, status-read, status-migrate, status-migrate-all, reconcile-merge, status-write, status-record, status-verdict, open-block, resolve-block, preflight-block, or transition'
  );
  return 0;
}
