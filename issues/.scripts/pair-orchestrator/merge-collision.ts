#!/usr/bin/env bun

import * as path from 'path';
import { normalizeFootprintPath, type ImplementationFootprint } from './implementation-footprint';
import { readControlRootStatus } from './merge-collision-effects';

// A merge candidate's write set against the control root's uncommitted changes, asked at D-merge
// entry. The merger's own block-and-prescribe stays the backstop, but it costs a full merger run to
// discover what this intersection answers for free — the block that cost one was a sole copy of
// three registry rows left in the shared checkout by an unrelated lane.
export interface MergeCollision {
  path: string;
  owningTarget?: string;
}

export type MergeCollisionOutcome = 'clear' | 'overlap';

export interface MergeCollisionReport {
  targetKey: string;
  outcome: MergeCollisionOutcome;
  collisions: readonly MergeCollision[];
}

export function detectMergeWriteCollisions(request: {
  candidateTargetKey: string;
  candidatePaths: readonly string[];
  uncommittedPaths: readonly string[];
  footprints: readonly ImplementationFootprint[];
}): MergeCollisionReport {
  const candidate = new Set(request.candidatePaths.map(normalizeFootprintPath));
  const others = request.footprints.filter((footprint) => footprint.targetKey !== request.candidateTargetKey);
  const collisions = [...new Set(request.uncommittedPaths.map(normalizeFootprintPath))]
    .filter((repoPath) => candidate.has(repoPath))
    .sort()
    .map((repoPath): MergeCollision => {
      // Attribution is best-effort by design: an escaped write need not belong to any live
      // footprint, and an unattributed overlap still has to stop the merge.
      const owner = others.find((footprint) => footprint.paths.map(normalizeFootprintPath).includes(repoPath));
      return owner === undefined ? { path: repoPath } : { path: repoPath, owningTarget: owner.targetKey };
    });
  return {
    targetKey: request.candidateTargetKey,
    outcome: collisions.length === 0 ? 'clear' : 'overlap',
    collisions
  };
}

export function readControlRootUncommittedPaths(controlRoot: string): readonly string[] {
  const porcelain = readControlRootStatus(controlRoot);
  return porcelain
    .split('\0')
    .filter((entry) => entry.length > 3)
    .map((entry) => normalizeFootprintPath(path.normalize(entry.slice(3))));
}
