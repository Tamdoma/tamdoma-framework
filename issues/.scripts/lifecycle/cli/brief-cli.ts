#!/usr/bin/env bun

// The two verbs that emit a bounded child's brief. They sit beside the other lifecycle verbs rather
// than inside them because both are one call into `context-packet-repository.ts` and a render, and
// neither reads or writes lifecycle state.

import type { CliContext, CliOutcome } from './cli-interface';
import { DELTA_VERIFIER_PACKET_USAGE, QA_PACKET_USAGE } from './cli-interface';
import {
  UNHANDLED_CLI_OUTCOME,
  handledCliOutcome,
  hasRunStatusLocatorWithTail,
  parseRunStatusLocatorWithTail
} from './cli-handlers';
import { buildDeltaVerifierPacketForTarget, buildQaPacketForTarget } from '../context-packet-repository';
import { renderDeltaVerifierDecision } from '../delta-verifier-packet';
import { parsePacketSnapshot } from '../packet-worktree';
import { renderQaPacket } from '../qa-packet';

// The bounded-QA child's brief: the same generator the pass packet uses, reduced to what a reviewer
// of a finished diff may act on, so `implement-issue` hands one document instead of assembling the
// field list by hand.
export function runQaPacketCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'qa-packet') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, QA_PACKET_USAGE);
  context.log(renderQaPacket(buildQaPacketForTarget({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

// Both delta-verifier lanes. Without a round it is the repair pass's risk gate, which prints a brief
// only when a trigger fires; every other outcome is `parent-performs`, the ordinary C-fix, and is not
// an error. With a round it is that QA round of the implementation pass, which prints a brief by
// default from round 2 when given the pre-repair snapshot and a `full-scope-qa` line whenever an
// escalation trigger fires or the repair delta cannot be derived.
export function runDeltaVerifierPacketCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'delta-verifier-packet') return UNHANDLED_CLI_OUTCOME;
  const rest = args.slice(1);
  const withBaseline = hasRunStatusLocatorWithTail(rest, 2);
  const withRound = withBaseline || hasRunStatusLocatorWithTail(rest, 1);
  const { locator, tail } = parseRunStatusLocatorWithTail(
    rest,
    withBaseline ? 2 : withRound ? 1 : 0,
    DELTA_VERIFIER_PACKET_USAGE
  );
  context.log(
    renderDeltaVerifierDecision(
      buildDeltaVerifierPacketForTarget({
        execRoot: context.execRoot,
        locator,
        ...(withRound ? { reQaRound: parseQaRound(tail[0]) } : {}),
        ...(withBaseline ? { reQaBaseline: parsePacketSnapshot(tail[1], 'repair baseline') } : {})
      })
    )
  );
  return handledCliOutcome();
}

// A round is a positive integer or the verb refuses: an unparseable round would otherwise read as an
// absent one and silently select the repair lane.
function parseQaRound(value: string): number {
  const round = Number(value);
  if (!Number.isInteger(round) || round < 1)
    throw new Error(`Expected a positive integer QA round, got "${value}". ${DELTA_VERIFIER_PACKET_USAGE}`);
  return round;
}
