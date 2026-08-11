#!/usr/bin/env bun

import { defaultRoot } from '../config-state-codec';
import { auditLiveSeries } from '../repository-audit';
import type { CliContext } from '../lifecycle-cli';
import {
  firstHandledCliOutcome,
  runAdvanceCli,
  runArtifactCli,
  runBudgetCheckCli,
  runPairTargetsCli,
  runGroundingManifestCli,
  runPassContextCli,
  runDeltaVerifierPacketCli,
  runQaPacketCli,
  runPhaseCli,
  runResolveCli,
  runStatusCli,
  runTokenReportCli,
  runTokenRollUpCli
} from '../lifecycle-cli';
import { runTransitionCli } from '../transition-cli';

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
  const context: CliContext = { execRoot, log };
  const outcome = firstHandledCliOutcome(
    runPhaseCli(args, context),
    runResolveCli(args, context),
    runPairTargetsCli(args, context),
    runPassContextCli(args, context),
    runQaPacketCli(args, context),
    runDeltaVerifierPacketCli(args, context),
    runGroundingManifestCli(args, context),
    runArtifactCli(args, context),
    runTokenReportCli(args, context),
    runTokenRollUpCli(args, context),
    runBudgetCheckCli(args, context),
    runStatusCli(args, context),
    runAdvanceCli(args, context),
    runTransitionCli(args, context)
  );
  if (outcome.handled) return outcome.exitCode;
  log(
    'issues lifecycle module is inert; run with --self-test, --audit-bridge, phase, resolve, pair-targets, pass-context, qa-packet, delta-verifier-packet, grounding-manifest, record-artifact, retire-artifact, token-report, token-rollup, budget-check, status-read, status-migrate, status-migrate-all, reconcile-merge, status-write, status-record, status-verdict, open-block, resolve-block, transition, or advance <series> <leaf> <to-phase>'
  );
  return 0;
}
