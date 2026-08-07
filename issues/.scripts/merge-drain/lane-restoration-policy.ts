#!/usr/bin/env bun

import type { PostconditionClassification } from './merge-drain-model';
import type { LaneRestoration } from './herdr-boundaries';

export function laneCanContinue(classification: PostconditionClassification, restoration: LaneRestoration): boolean {
  const clean =
    restoration.noMergeHead &&
    restoration.noUnmergedEntries &&
    restoration.stagedDiffMatches &&
    restoration.worktreeDiffMatches &&
    restoration.untrackedMatches;
  if (classification.outcome === 'success') return clean;
  return classification.outcome === 'unproven' && classification.evidence.branch === 'merged'
    ? clean
    : restoration.restored;
}
