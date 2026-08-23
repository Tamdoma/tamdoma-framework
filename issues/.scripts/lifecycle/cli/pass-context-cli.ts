#!/usr/bin/env bun

import { RUN_STATUS_SLOTS } from '../run-status-protocol';
import { asRunStatusSlot } from '../run-status-store';
import type { RunStatusSlot } from '../lifecycle-model';
import { renderBoundedContextPacket } from '../context-packet-codec';
import type { ContextPacketRequest } from '../context-packet-repository';
import { buildContextPacket } from '../context-packet-repository';
import type { BlockRecoveryPacketRequest } from '../context-packet-routing';
import {
  asContextPacketStepKey,
  buildBlockRecoveryContextPacket,
  nextContextPacketRoute
} from '../context-packet-routing';
import type { CliContext, CliOutcome } from './cli-interface';
import { PASS_CONTEXT_USAGE } from './cli-interface';
import {
  UNHANDLED_CLI_OUTCOME,
  handledCliOutcome,
  hasRunStatusLocatorWithTail,
  parseRunStatusLocatorWithTail
} from './cli-handlers';

// Read-only by construction: it resolves the target, reads artifacts and run status, and renders.
// Nothing on this path writes lifecycle state.
export function runPassContextCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'pass-context') return UNHANDLED_CLI_OUTCOME;
  // The step key is optional so one call is the whole bootstrap: omitted, it is the run status' own
  // successor — including the block-recovery route when that successor is `block.resolve`.
  const request = passContextRequest(args.slice(1), context.execRoot);
  context.log(
    renderBoundedContextPacket(
      request.kind === 'step'
        ? buildContextPacket(request.step)
        : buildBlockRecoveryContextPacket(request.blockRecovery)
    )
  );
  return handledCliOutcome();
}

type PassContextParse =
  { kind: 'step'; step: ContextPacketRequest } | { kind: 'block-recovery'; blockRecovery: BlockRecoveryPacketRequest };

// The reviewing seat, for the one step dispatched twice against one token. Taken as a named flag
// rather than a third positional, because the step key itself is already optional and two optional
// positionals cannot be told apart.
function splitSlotFlag(args: string[]): { positional: string[]; slot?: RunStatusSlot } {
  const index = args.indexOf('--slot');
  if (index === -1) return { positional: args };
  const value = args[index + 1];
  if (value === undefined || !(RUN_STATUS_SLOTS as readonly string[]).includes(value))
    throw new Error(PASS_CONTEXT_USAGE);
  return { positional: [...args.slice(0, index), ...args.slice(index + 2)], slot: asRunStatusSlot(value, 'slot') };
}

// The block a recovery dispatch names, validated downstream against the oldest unresolved opening.
function splitBlockFlag(args: string[]): { positional: string[]; blockId?: string } {
  const index = args.indexOf('--block');
  if (index === -1) return { positional: args };
  const value = args[index + 1];
  if (value === undefined) throw new Error(PASS_CONTEXT_USAGE);
  return { positional: [...args.slice(0, index), ...args.slice(index + 2)], blockId: value };
}

function passContextRequest(rawArgs: string[], execRoot: string): PassContextParse {
  const { positional: afterSlot, slot } = splitSlotFlag(rawArgs);
  const { positional: args, blockId } = splitBlockFlag(afterSlot);
  const slotField = slot === undefined ? {} : { slot };
  const blockField = blockId === undefined ? {} : { blockId };
  if (hasRunStatusLocatorWithTail(args, 1)) {
    const { locator, tail } = parseRunStatusLocatorWithTail(args, 1, PASS_CONTEXT_USAGE);
    if (tail[0] === 'block.resolve')
      return { kind: 'block-recovery', blockRecovery: { execRoot, locator, ...blockField } };
    return {
      kind: 'step',
      step: { execRoot, locator, stepKey: asContextPacketStepKey(tail[0], 'step-key'), ...slotField }
    };
  }
  const { locator } = parseRunStatusLocatorWithTail(args, 0, PASS_CONTEXT_USAGE);
  const route = nextContextPacketRoute({ execRoot, locator });
  if (route.kind === 'block-recovery')
    return { kind: 'block-recovery', blockRecovery: { execRoot, locator, ...blockField } };
  return { kind: 'step', step: { execRoot, locator, stepKey: route.stepKey, ...slotField } };
}
