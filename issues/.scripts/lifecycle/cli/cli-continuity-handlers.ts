#!/usr/bin/env bun

import { appendContinuityDebtRow, appendContinuityDelegationRow, normalizeContinuityStores } from '../continuity-store';
import { commitContinuityClaim } from '../continuity-commit';
import {
  parseContinuityCommitClaim,
  parseContinuityDebtRowParams,
  parseContinuityDelegationRowParams
} from '../continuity-codec';
import { readConfig } from '../config-state-codec';
import { resolveControlRoot } from '../repository-discovery';
import type { CliContext, CliOutcome } from './cli-interface';
import { CONTINUITY_ADD_USAGE } from './cli-interface';
import { handledCliOutcome, UNHANDLED_CLI_OUTCOME } from './cli-handlers';

const CONTINUITY_COMMIT_USAGE =
  'Usage: lifecycle.ts continuity-commit <json>; the claim carries message, optional debt or delegations rows, and optional companions';

const CONTINUITY_NORMALIZE_USAGE = 'Usage: lifecycle.ts continuity-normalize';

export function runContinuityAddCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'debt-add' && args[0] !== 'delegation-add') return UNHANDLED_CLI_OUTCOME;
  const params = args[1];
  if (params === undefined) throw new Error(CONTINUITY_ADD_USAGE);
  const controlRoot = resolveControlRoot(context.execRoot, readConfig(context.execRoot));
  context.log(
    JSON.stringify(
      args[0] === 'debt-add'
        ? appendContinuityDebtRow({ controlRoot, row: parseContinuityDebtRowParams(params, 'debt-add.params') })
        : appendContinuityDelegationRow({
            controlRoot,
            row: parseContinuityDelegationRowParams(params, 'delegation-add.params')
          })
    )
  );
  return handledCliOutcome();
}

export function runContinuityCommitCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'continuity-commit') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 2) throw new Error(CONTINUITY_COMMIT_USAGE);
  const controlRoot = resolveControlRoot(context.execRoot, readConfig(context.execRoot));
  const claim = parseContinuityCommitClaim(args[1], controlRoot);
  const result = commitContinuityClaim(controlRoot, claim);
  context.log(JSON.stringify({ commit: result.commit, paths: result.paths }));
  return handledCliOutcome();
}

export function runContinuityNormalizeCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'continuity-normalize') return UNHANDLED_CLI_OUTCOME;
  if (args.length !== 1) throw new Error(CONTINUITY_NORMALIZE_USAGE);
  const controlRoot = resolveControlRoot(context.execRoot, readConfig(context.execRoot));
  context.log(JSON.stringify(normalizeContinuityStores(controlRoot)));
  return handledCliOutcome();
}
