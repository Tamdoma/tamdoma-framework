#!/usr/bin/env bun

import type { IssuePhase } from '../lifecycle';
import type { SemanticPromptKey } from './diagnostics-boundaries';
import type { DriverRunStatusToken } from './driver-model';
import type { ImplementationFootprint } from './implementation-footprint';
import { capabilityCluster } from './implementation-footprint';

// Parallel planning is the point of a board; parallel implementation on one module cluster is the
// waste. This decides, before a dispatch, whether the three action families that actually edit and
// review code may run while another issue holds the same surfaces. Everything else — every position,
// rebuttal, classification, synthesis, and audit — is untouched, so planning stays parallel by
// construction rather than by a rule that could be got wrong.
//
// Pure: it reads two footprint records and answers. The existing shared-logic hold stays exactly
// where it is, as the merge-time fallback for an overlap this guard did not predict.

export const WIP_GUARDED_KEYS: readonly SemanticPromptKey[] = [
  'implementation_execute',
  'repair_execute',
  'check_review'
];

const WIP_ACTION_FAMILIES: Readonly<Partial<Record<SemanticPromptKey, string>>> = {
  implementation_execute: 'implementation',
  repair_execute: 'repair',
  check_review: 'review'
};

export function wipGuardedKey(semanticKey: SemanticPromptKey): boolean {
  return WIP_GUARDED_KEYS.includes(semanticKey);
}

// A footprint owns its clusters from the moment its issue may dispatch execution until its
// implementation is finalized with stable review evidence — which is exactly `D-merge`, the phase
// both slots' merge-ready verdicts produce. Everything before `I-ready` is planning and holds
// nothing.
export const WIP_OWNING_PHASES: readonly IssuePhase[] = ['I-ready', 'C-ready', 'C-fix'];

// A parked issue is not working, so it holds nothing while it waits for the operator.
export const WIP_RELEASING_STEPS: readonly DriverRunStatusToken[] = ['park.hold', 'park.release', 'merge.park'];

export function footprintOwnsClusters(footprint: ImplementationFootprint): boolean {
  if (footprint.released !== undefined) return false;
  if (WIP_RELEASING_STEPS.includes(footprint.nextStep)) return false;
  return WIP_OWNING_PHASES.includes(footprint.phase);
}

export interface WipQueueReason {
  owner: string;
  // Named for the narration and for the board: which capability clusters are shared, and the exact
  // surfaces where the two footprints meet when they meet on files rather than on a cluster.
  clusters: readonly string[];
  paths: readonly string[];
}

export type WipDecision = { kind: 'proceed' } | ({ kind: 'queue' } & WipQueueReason);

function shared(left: readonly string[], right: readonly string[]): readonly string[] {
  const held = new Set(right);
  return left.filter((entry) => held.has(entry));
}

// The plan proves separation when every surface the owner holds inside the shared clusters is one
// this issue's own plan declared it would not touch. A shared file is never separable: a plan that
// names a file as a target has not proven anything about it, whatever else it says.
function provenSeparate(
  self: ImplementationFootprint,
  owner: ImplementationFootprint,
  clusters: readonly string[]
): boolean {
  const contested = new Set(clusters);
  const declared = new Set(self.separations);
  const held = owner.paths.filter((ownerPath) => contested.has(capabilityCluster(ownerPath)));
  return held.length > 0 && held.every((ownerPath) => declared.has(ownerPath));
}

function firstByTargetKey<T extends { owner: ImplementationFootprint }>(candidates: readonly T[]): T | undefined {
  return [...candidates].sort((left, right) => left.owner.targetKey.localeCompare(right.owner.targetKey))[0];
}

// A queued pass waits behind exactly one owner — the lowest target key among those it overlaps — so
// the queue is deterministic and the narration names one issue rather than a set.
export function decideWipQueue(request: {
  semanticKey: SemanticPromptKey;
  self: ImplementationFootprint;
  others: readonly ImplementationFootprint[];
}): WipDecision {
  if (!wipGuardedKey(request.semanticKey)) return { kind: 'proceed' };
  const owners = request.others.filter(
    (other) => other.targetKey !== request.self.targetKey && footprintOwnsClusters(other)
  );
  const onPaths = firstByTargetKey(
    owners
      .map((owner) => ({ owner, paths: shared(request.self.paths, owner.paths) }))
      .filter((candidate) => candidate.paths.length > 0)
  );
  if (onPaths !== undefined) {
    return {
      kind: 'queue',
      owner: onPaths.owner.targetKey,
      clusters: [...new Set(onPaths.paths.map(capabilityCluster))].sort(),
      paths: onPaths.paths
    };
  }
  const onClusters = firstByTargetKey(
    owners
      .map((owner) => ({ owner, clusters: shared(request.self.clusters, owner.clusters) }))
      .filter(
        (candidate) =>
          candidate.clusters.length > 0 && !provenSeparate(request.self, candidate.owner, candidate.clusters)
      )
  );
  return onClusters === undefined
    ? { kind: 'proceed' }
    : { kind: 'queue', owner: onClusters.owner.targetKey, clusters: onClusters.clusters, paths: [] };
}

// Existing narration vocabulary, with the action family named so a queued review does not report
// itself as a queued implementation. No new operator-facing concept and nothing to release by hand:
// the owner's own progress is what clears it.
export function renderWipQueueNarration(semanticKey: SemanticPromptKey, reason: WipQueueReason): string {
  const family = WIP_ACTION_FAMILIES[semanticKey] ?? 'implementation';
  return `${family} queued: shared ${reason.clusters.join(', ')} footprint is active in ${reason.owner}`;
}
