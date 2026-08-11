#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken } from './driver-model';
import type { ImplementationFootprint } from './implementation-footprint';
import type { WipQueueReason } from './wip-policy';
import { decideWipQueue, footprintOwnsClusters, WIP_GUARDED_KEYS } from './wip-policy';

// A queued pass looked exactly like a benched one from the board's seat: the owner and the shared
// clusters lived only inside a narration string the operator had to be watching to catch. This is
// the same decision the driver makes, read off the same durable store, rendered once for the whole
// board so a row can say who holds the surfaces instead of reporting a stall that is not one.
export interface WipBoardQueueRow extends WipQueueReason {
  semanticKey: SemanticPromptKey;
}

export interface WipBoardRow {
  clusters: readonly string[];
  nextStep: DriverRunStatusToken;
  origin: ImplementationFootprint['origin'];
  // Whether this target is currently holding its clusters against everyone else, which is the half
  // of the answer a queued row cannot supply about itself.
  owns: boolean;
  phase: IssuePhase;
  queued: readonly WipBoardQueueRow[];
  targetKey: string;
}

function queuedRows(self: ImplementationFootprint, others: readonly ImplementationFootprint[]): WipBoardQueueRow[] {
  return WIP_GUARDED_KEYS.flatMap((semanticKey) => {
    const decision = decideWipQueue({ semanticKey, self, others });
    return decision.kind === 'queue'
      ? [{ semanticKey, owner: decision.owner, clusters: decision.clusters, paths: decision.paths }]
      : [];
  });
}

export function renderWipBoard(footprints: readonly ImplementationFootprint[]): readonly WipBoardRow[] {
  return [...footprints]
    .sort((left, right) => left.targetKey.localeCompare(right.targetKey))
    .map((footprint) => ({
      clusters: footprint.clusters,
      nextStep: footprint.nextStep,
      origin: footprint.origin,
      owns: footprintOwnsClusters(footprint),
      phase: footprint.phase,
      queued: queuedRows(footprint, footprints),
      targetKey: footprint.targetKey
    }));
}
