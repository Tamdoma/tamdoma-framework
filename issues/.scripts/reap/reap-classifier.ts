#!/usr/bin/env bun

import { artifactTargetKey, type ArtifactRecord } from '../lifecycle';
import type {
  ReapCandidate,
  ReapClass,
  ReapClassificationRequest,
  RunStoreReapCandidate,
  TargetedReapCandidate
} from './reap-model';

export type { TargetedReapCandidate } from './reap-model';

export type ReapAction =
  | { operation: 'remove-worktree'; candidate: TargetedReapCandidate }
  | { operation: 'close-tab'; candidate: TargetedReapCandidate }
  | { operation: 'retire-absent'; candidate: TargetedReapCandidate }
  | { operation: 'clear-run-store'; candidate: RunStoreReapCandidate };

export function classifyReapCandidate(request: ReapClassificationRequest): ReapClass {
  if (!request.readable) return 'UNKNOWN-UNREADABLE';
  if (!request.recorded) return request.live ? 'LIVE-UNRECORDED' : 'UNKNOWN-UNREADABLE';
  if (!request.live) return 'RETIRED-RECONCILED';
  return request.terminal ? 'RECORDED-AND-PROVEN' : 'RECORDED-UNPROVEN';
}

function isTargetedArtifactCandidate(candidate: ReapCandidate): candidate is TargetedReapCandidate {
  return (
    candidate.target !== undefined &&
    candidate.artifact.kind !== 'agent-location' &&
    candidate.artifact.kind !== 'pair-evidence' &&
    candidate.artifact.kind !== 'run-store'
  );
}

// A segment that never decoded to a target key carries no target, so it cannot reach the clear
// operation at all; the class alone decides the rest, and report mode plans nothing.
function isRunStoreCandidate(candidate: ReapCandidate): candidate is RunStoreReapCandidate {
  return candidate.artifact.kind === 'run-store' && candidate.target !== undefined;
}

function planRunStoreAction(candidate: RunStoreReapCandidate, execute: boolean): ReapAction[] {
  return execute && candidate.classification === 'ORPHANED-AND-PROVEN'
    ? [{ operation: 'clear-run-store', candidate }]
    : [];
}

export function planReapActions(candidates: ReapCandidate[], execute: boolean): ReapAction[] {
  return candidates.flatMap((candidate): ReapAction[] => {
    if (isRunStoreCandidate(candidate)) return planRunStoreAction(candidate, execute);
    if (!isTargetedArtifactCandidate(candidate)) return [];
    const targeted = candidate;
    if (candidate.classification === 'RETIRED-RECONCILED') {
      const targetKey = artifactTargetKey(candidate.target);
      const targetReconciled = candidates.every(
        (item) =>
          item.target === undefined ||
          artifactTargetKey(item.target) !== targetKey ||
          item.classification === 'RETIRED-RECONCILED'
      );
      if (candidate.artifact.kind !== 'worktree' || targetReconciled)
        return [{ operation: 'retire-absent', candidate: targeted }];
    }
    if (!execute) return [];
    if (candidate.classification !== 'RECORDED-AND-PROVEN') return [];
    if (candidate.artifact.kind === 'worktree') return [{ operation: 'remove-worktree', candidate: targeted }];
    if (candidate.artifact.kind === 'tab') return [{ operation: 'close-tab', candidate: targeted }];
    return [];
  });
}

export function provenAbsentHerdrCandidates(
  candidates: ReapCandidate[],
  isLive: (artifact: ArtifactRecord) => boolean
): TargetedReapCandidate[] {
  return candidates.filter(
    (candidate): candidate is TargetedReapCandidate =>
      candidate.target !== undefined &&
      candidate.artifact.kind !== 'agent-location' &&
      candidate.artifact.kind !== 'pair-evidence' &&
      candidate.artifact.kind !== 'run-store' &&
      (candidate.classification === 'RECORDED-AND-PROVEN' || candidate.classification === 'RETIRED-RECONCILED') &&
      candidate.artifact.kind !== 'worktree' &&
      !isLive(candidate.artifact)
  );
}

export function recordedHerdrCandidates(candidates: ReapCandidate[], worktree: ReapCandidate): ReapCandidate[] {
  return candidates.filter(
    (candidate) =>
      candidate.target !== undefined &&
      worktree.target !== undefined &&
      artifactTargetKey(candidate.target) === artifactTargetKey(worktree.target) &&
      candidate.artifact.kind !== 'worktree' &&
      candidate.artifact.kind !== 'agent-location' &&
      candidate.artifact.kind !== 'pair-evidence' &&
      candidate.artifact.kind !== 'run-store'
  );
}

export function protectedShellWorktrees(candidates: ReapCandidate[]): string[] {
  const protectedTargets = new Set(
    candidates.flatMap((candidate) =>
      candidate.target !== undefined &&
      !['RECORDED-AND-PROVEN', 'RETIRED-RECONCILED'].includes(candidate.classification)
        ? [artifactTargetKey(candidate.target)]
        : []
    )
  );
  return candidates.flatMap((candidate) =>
    candidate.target !== undefined &&
    candidate.artifact.kind === 'worktree' &&
    protectedTargets.has(artifactTargetKey(candidate.target))
      ? [candidate.artifact.path]
      : []
  );
}
