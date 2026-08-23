#!/usr/bin/env bun

import {
  ALIGNMENT_FILE_NAME,
  AlignmentError,
  alignmentUnansweredRowIds,
  alignmentVerdict,
  deriveAlignmentRoundVerdict,
  parseAlignmentAgainstPositions
} from '../lifecycle';
import type { AlignmentRoundDerivation, AlignmentVerdict } from '../lifecycle';

// What the reducer reads off `planning/alignment.yaml`, kept beside the reducer rather than inside
// it: the artifact answers three separate questions — the recorded verdict, the rows still owed an
// answer, and whether a further round is owed at all — and each is parsed once, here.

// What the reducer knows about `planning/alignment.yaml`. `verdict: undefined` covers both an absent
// artifact and one the codec refused: fail-closed, they mean the same thing — no recorded evidence
// that the rebuttal round can be skipped, and no answered unmatched rows.
export interface AlignmentState {
  verdict: AlignmentVerdict | undefined;
  unansweredRowIds: readonly string[];
  // Whether the artifact itself answers "is another round owed?". An absent or refused artifact is
  // not-derivable for the same reason it records no verdict: there is no evidence to derive from.
  roundDerivation: AlignmentRoundDerivation;
}

const NO_ALIGNMENT_ARTIFACT: AlignmentRoundDerivation = {
  outcome: 'not-derivable',
  reason: 'no alignment artifact the codec accepts'
};

export const ALIGNMENT_ARTIFACT_LABEL = `planning/${ALIGNMENT_FILE_NAME}`;

export function parseAlignmentState(source: string, planningA: string, planningB: string): AlignmentState {
  if (source.trim().length === 0)
    return { verdict: undefined, unansweredRowIds: [], roundDerivation: NO_ALIGNMENT_ARTIFACT };
  try {
    const alignment = parseAlignmentAgainstPositions(source, ALIGNMENT_ARTIFACT_LABEL, {
      a: planningA,
      b: planningB
    });
    return {
      verdict: alignmentVerdict(alignment),
      unansweredRowIds: alignmentUnansweredRowIds(alignment),
      roundDerivation: deriveAlignmentRoundVerdict(alignment)
    };
  } catch (error) {
    if (error instanceof AlignmentError)
      return { verdict: undefined, unansweredRowIds: [], roundDerivation: NO_ALIGNMENT_ARTIFACT };
    throw error;
  }
}
