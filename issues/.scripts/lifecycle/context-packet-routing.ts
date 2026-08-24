#!/usr/bin/env bun

import type { ContextPacket, ContextPacketBlockRecovery, ContextPacketStepKey } from './context-packet-model';
import { CONTEXT_PACKET_PROTOCOL, CONTEXT_PACKET_STEP_KEYS } from './context-packet-model';
import { CONTEXT_PACKET_READ_RULES, resolveBlockRecoveryReadRule } from './context-packet-policy';
import { assembleContextPacket } from './context-packet-repository';
import type { RecoverySemanticPromptKey } from './execution-policy';
import type {
  OpenedRunStatusBlockEvent,
  RunStatusBlockRecoveryRouteKind,
  RunStatusBlockRouteTarget
} from './lifecycle-model';
import type { RunStatusLocator, RunStatusTarget } from './repository-discovery';
import { runStatusBlockedLedger } from './run-status-boundaries';
import type { VersionedRunStatus } from './run-status-model';
import { readRunStatusTarget, resolveRunStatusTarget } from './run-status-store';
import { reduceRunStatusBlockLedger } from './run-status-verdict';

// The routing the step table cannot answer: which pass a target's successor names, and which of the
// four `block_recovery_*` semantic keys an open block's route resolves to. Kept beside the assembler
// rather than inside it so `context-packet-repository.ts` stays the one place a packet is built and
// this module stays the one place a request is routed.

export function asContextPacketStepKey(value: string, field: string): ContextPacketStepKey {
  const match = CONTEXT_PACKET_STEP_KEYS.find((candidate) => candidate === value);
  if (match === undefined) {
    throw new Error(
      `Expected ${field} to be one of ${CONTEXT_PACKET_STEP_KEYS.join(', ')}; observed ${JSON.stringify(value)}`
    );
  }
  return match;
}

export type ContextPacketRoute = { kind: 'step'; stepKey: ContextPacketStepKey } | { kind: 'block-recovery' };

// The route a bootstrap call omits: the run status' own successor. A dispatchable step routes to the
// step-keyed packet; `block.resolve` routes to the block-recovery packet. A successor that names
// neither — a park hold, a merge hold, an operator wait — stays a routing question the packet has no
// vocabulary for, so it is refused by name rather than guessed.
export function nextContextPacketRoute(request: { execRoot: string; locator: RunStatusLocator }): ContextPacketRoute {
  const target = resolveRunStatusTarget(request);
  const status = requireCurrentRunStatus(target);
  if (status.next_step === 'block.resolve') return { kind: 'block-recovery' };
  const match = CONTEXT_PACKET_STEP_KEYS.find((candidate) => candidate === status.next_step);
  if (match === undefined)
    throw new Error(
      `Run status successor ${JSON.stringify(status.next_step)} for ${target.repoPath} names no dispatchable pass; resolve the route with status-read before requesting a packet`
    );
  return { kind: 'step', stepKey: match };
}

function requireCurrentRunStatus(target: RunStatusTarget): VersionedRunStatus {
  const read = readRunStatusTarget(target, false);
  const status = 'statusState' in read ? read.status : null;
  if (status === null)
    throw new Error(
      `Expected a current run status for ${target.repoPath} before routing a ${CONTEXT_PACKET_PROTOCOL} request; observed ${JSON.stringify(read)}`
    );
  return status;
}

const BLOCK_RECOVERY_SEMANTIC_KEYS: Readonly<
  Record<`${RunStatusBlockRecoveryRouteKind}:${RunStatusBlockRouteTarget}`, RecoverySemanticPromptKey>
> = {
  'consult-round:planning': 'block_recovery_consult_round_planning',
  'consult-round:implementation': 'block_recovery_consult_round_implementation',
  'plan-amendment:planning': 'block_recovery_plan_amendment_planning',
  'plan-amendment:implementation': 'block_recovery_plan_amendment_implementation'
};

export interface BlockRecoveryPacketRequest {
  execRoot: string;
  locator: RunStatusLocator;
  // The block the dispatch names. Validated against the oldest unresolved opening — the only block a
  // recovery may attach to — and omitted, that opening is the request.
  blockId?: string;
}

// The scoped recovery packet: the block report inline, the plan's addendum thread as the amendment
// material, and the worktree delta as grounding. Everything else the recovery turn may need stays by
// reference, which is the whole economy this packet exists for
// (`issues/closed/block-recovery-packet-economy.md`).
export function buildBlockRecoveryContextPacket(request: BlockRecoveryPacketRequest): ContextPacket {
  const target = resolveRunStatusTarget({ execRoot: request.execRoot, locator: request.locator });
  const openings = requireUnresolvedOpenings(target, request.blockId);
  const opened = openings[0];
  const route = opened.route;
  if (route.kind !== 'consult-round' && route.kind !== 'plan-amendment')
    throw new Error(
      `Block ${opened.block_id} for ${target.repoPath} routes as ${JSON.stringify(route.kind)}, which dispatches no recovery pass; house-rule and environmental routes resolve through park or preflight-block`
    );
  const semanticKey = BLOCK_RECOVERY_SEMANTIC_KEYS[`${route.kind}:${route.route_target}`];
  // The rest of the oldest block's route family rides the same packet: one recovery pass closes the
  // whole family instead of surfacing its members one amendment cycle at a time.
  const siblings = openings.slice(1).flatMap((event) => {
    const candidate = event.route;
    return (candidate.kind === 'consult-round' || candidate.kind === 'plan-amendment') &&
      candidate.kind === route.kind &&
      candidate.route_target === route.route_target
      ? [
          {
            blockId: event.block_id,
            sourceStep: event.source_step,
            slot: event.slot,
            openedAt: event.recorded_at,
            blockingClause: event.blocking_clause,
            evidence: event.evidence
          }
        ]
      : [];
  });
  const blockRecovery: ContextPacketBlockRecovery = {
    blockId: opened.block_id,
    sourceStep: opened.source_step,
    slot: opened.slot,
    openedAt: opened.recorded_at,
    blockingClause: opened.blocking_clause,
    evidence: opened.evidence,
    route: { kind: route.kind, routeTarget: route.route_target },
    ...(siblings.length === 0 ? {} : { sameRouteSiblings: siblings })
  };
  return assembleContextPacket(target, {
    actionKey: 'block.resolve',
    semanticKey,
    slot: opened.slot,
    owner: opened.slot,
    expectedPostconditions: blockRecoveryPostconditions(route.kind, [
      opened.block_id,
      ...siblings.map((sibling) => sibling.blockId)
    ]),
    rule: resolveBlockRecoveryReadRule(CONTEXT_PACKET_READ_RULES[semanticKey]),
    blockRecovery
  });
}

function requireUnresolvedOpenings(
  target: RunStatusTarget,
  blockId: string | undefined
): readonly OpenedRunStatusBlockEvent[] {
  const status = requireCurrentRunStatus(target);
  if (status.next_step !== 'block.resolve')
    throw new Error(
      `A block-recovery packet requires block.resolve to be the active next_step for ${target.repoPath}; observed ${JSON.stringify(status.next_step)}`
    );
  const blocked = runStatusBlockedLedger(status);
  if (blocked === undefined)
    throw new Error(`A block-recovery packet requires a blocked event ledger for ${target.repoPath}`);
  const reduction = reduceRunStatusBlockLedger(blocked.events, (field, message, observed) => {
    throw new Error(
      `Blocked ledger for ${target.repoPath} refused at event ${field}: ${message}; observed ${JSON.stringify(observed)}`
    );
  });
  const opened = reduction.unresolvedOpenedEvents[0];
  if (opened === undefined)
    throw new Error(`A block-recovery packet requires an unresolved opening for ${target.repoPath}`);
  if (blockId !== undefined && blockId !== opened.block_id)
    throw new Error(
      `A recovery attaches only to the oldest unresolved block for ${target.repoPath}; observed ${JSON.stringify(blockId)}; allowed ${JSON.stringify([opened.block_id])}`
    );
  return reduction.unresolvedOpenedEvents;
}

function blockRecoveryPostconditions(
  kind: RunStatusBlockRecoveryRouteKind,
  blockIds: readonly string[]
): readonly string[] {
  return [
    kind === 'consult-round'
      ? "The routed recovery round is recorded in the route target's phase artifacts."
      : "The routed amendment is recorded in the route target's `plan.md` and its `## Addendum Log`.",
    ...blockIds.map(
      (blockId) =>
        `One \`resolve-block\` closes block ${blockId} with \`{block_id, slot, resolution_action, resume_step}\`.`
    ),
    ...(blockIds.length > 1
      ? ['Blocks close oldest first: `resolve-block` only accepts the oldest unresolved opening.']
      : [])
  ];
}
