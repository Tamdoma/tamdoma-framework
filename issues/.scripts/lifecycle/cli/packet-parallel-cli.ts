#!/usr/bin/env bun

// The two verbs the packet lane consults before and after it runs children concurrently: the plan
// that says which packets may share a window, and the scratch worktree each concurrent child works
// in. They sit beside the other packet verbs rather than inside `cli-handlers.ts` because both are
// one call into a packet-scoped module and a render.

import type { CliContext, CliOutcome } from './cli-interface';
import { PACKET_PARALLEL_PLAN_USAGE, PACKET_SCRATCH_USAGE } from './cli-interface';
import {
  UNHANDLED_CLI_OUTCOME,
  handledCliOutcome,
  parseRunStatusLocatorWithTail,
  resolvePacketWorktreeRoot
} from './cli-handlers';
import { reportPacketParallelPlan } from '../execution-packet-store';
import type { PacketScratchLocation, PacketScratchResult } from '../packet-scratch-worktree';
import {
  createPacketScratchWorktree,
  mergeBackPacketScratchWorktree,
  packetScratchLocation,
  removePacketScratchWorktree
} from '../packet-scratch-worktree';
import type { PacketRestoreInput, PacketRestoreResult, PacketSnapshot } from '../packet-worktree';
import { parsePacketRestoreInput, restoreAndVerifyPacketWorktree, snapshotPacketWorktree } from '../packet-worktree';
import { resolveRunStatusTarget } from '../run-status-store';

// Reporting only: it never spawns and never writes, and it answers serial wherever disjointness is
// not mechanically provable.
export function runPacketParallelPlanCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'packet-parallel-plan') return UNHANDLED_CLI_OUTCOME;
  const { locator } = parseRunStatusLocatorWithTail(args.slice(1), 0, PACKET_PARALLEL_PLAN_USAGE);
  context.log(JSON.stringify(reportPacketParallelPlan({ execRoot: context.execRoot, locator })));
  return handledCliOutcome();
}

const PACKET_SCRATCH_ACTIONS = ['create', 'snapshot', 'merge-back', 'restore-and-verify', 'remove'] as const;

type PacketScratchAction = (typeof PACKET_SCRATCH_ACTIONS)[number];

function runPacketScratchAction(
  action: PacketScratchAction,
  request: { laneRoot: string; location: PacketScratchLocation; restore?: PacketRestoreInput }
): PacketScratchResult | PacketSnapshot | PacketRestoreResult {
  if (action === 'create') return createPacketScratchWorktree(request);
  if (action === 'snapshot') return snapshotPacketWorktree(request.location.path);
  if (action === 'merge-back') return mergeBackPacketScratchWorktree(request);
  if (action === 'remove') return removePacketScratchWorktree(request);
  const restore = request.restore;
  if (restore === undefined) throw new Error(PACKET_SCRATCH_USAGE);
  return restoreAndVerifyPacketWorktree(request.location.path, restore.baseline, restore.attempt);
}

// A conflicting merge-back and a moved lane branch both exit nonzero: each one is a defect the lane
// has to stop on, not a state it may narrate and continue past.
export function runPacketScratchCli(args: string[], context: CliContext): CliOutcome {
  if (args[0] !== 'packet-scratch') return UNHANDLED_CLI_OUTCOME;
  const action = PACKET_SCRATCH_ACTIONS.find((candidate) => candidate === args[1]);
  if (action === undefined) throw new Error(PACKET_SCRATCH_USAGE);
  const tailCount = action === 'restore-and-verify' ? 2 : 1;
  const {
    locator,
    tail: [packetId, restoreParams]
  } = parseRunStatusLocatorWithTail(args.slice(2), tailCount, PACKET_SCRATCH_USAGE);
  const target = resolveRunStatusTarget({ execRoot: context.execRoot, locator });
  const laneRoot = resolvePacketWorktreeRoot(context, locator);
  const location = packetScratchLocation({ laneRoot, slug: target.slug, packetId });
  const restore =
    restoreParams === undefined
      ? undefined
      : parsePacketRestoreInput(restoreParams, 'packet-scratch.restore-and-verify.params');
  const result = runPacketScratchAction(action, { laneRoot, location, ...(restore === undefined ? {} : { restore }) });
  context.log(JSON.stringify(result));
  return handledCliOutcome(
    'outcome' in result && ['conflict', 'lane-moved', 'mismatch'].includes(result.outcome) ? 1 : 0
  );
}
