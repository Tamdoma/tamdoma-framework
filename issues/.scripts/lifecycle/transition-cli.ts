#!/usr/bin/env bun

import { readConfig } from './config-state-codec';
import { resolveControlRoot } from './repository-discovery';
import type { CliContext, CliOutcome, TransitionCliContext } from './lifecycle-cli';
import { UNHANDLED_CLI_OUTCOME, runIssueTransitionCli, runSeriesTransitionCli } from './lifecycle-cli';

export function runTransitionCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'transition') return UNHANDLED_CLI_OUTCOME;
  const config = readConfig(context.execRoot);
  const controlRoot = resolveControlRoot(context.execRoot, config);
  const controlConfig = readConfig(controlRoot);
  const transitionContext: TransitionCliContext = { context, controlRoot, controlConfig };
  if (args[1] === 'issue') return runIssueTransitionCli(args, transitionContext);
  if (args[1] === 'series') return runSeriesTransitionCli(args, transitionContext);
  throw new Error(
    'Usage: lifecycle.ts transition issue <slug> <to-phase> --message <message> OR lifecycle.ts transition series <series> <leaf> <to-phase> --message <message>'
  );
}
