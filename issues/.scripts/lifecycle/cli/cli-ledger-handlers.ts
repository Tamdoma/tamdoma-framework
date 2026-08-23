#!/usr/bin/env bun

// The hand-delivered pass's write surface, kept beside the other CLI handlers rather than inside
// them: it is the one verb whose whole reason for existing is a pass the driver never dispatched.

import { appendTokenLedgerDispatchRow } from '../token-ledger-store';
import { parseTokenLedgerDispatchRowParams } from '../token-ledger-codec';
import type { CliContext, CliOutcome } from './cli-interface';
import { LEDGER_DISPATCH_ADD_USAGE } from './cli-interface';
import { handledCliOutcome, parseRunStatusLocatorWithTail, UNHANDLED_CLI_OUTCOME } from './cli-handlers';

// The other half of attribution completeness: a pass the driver could not dispatch — a seed import
// into a seed-only tab, a pre-authorized hand dispatch around a deadlock — is still a pass, and it
// enters the same ledger through the same row rules rather than as a caveat in a debt row.
export function runLedgerDispatchAddCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'ledger-dispatch-add') return UNHANDLED_CLI_OUTCOME;
  const {
    locator,
    tail: [params]
  } = parseRunStatusLocatorWithTail(args.slice(1), 1, LEDGER_DISPATCH_ADD_USAGE);
  context.log(
    JSON.stringify(
      appendTokenLedgerDispatchRow({
        execRoot: context.execRoot,
        locator,
        row: parseTokenLedgerDispatchRowParams(params, 'ledger-dispatch-add.params')
      })
    )
  );
  return handledCliOutcome();
}
