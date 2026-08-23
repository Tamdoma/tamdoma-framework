#!/usr/bin/env bun

// The lifecycle's one consumer of the overlap estimator (W5). It reads the two inspectors' recorded
// findings out of the plan the review addendum lives in and renders them as the settled cycle's
// quality row. It routes nothing: the union of both slots' findings flows through the ordinary
// checklist and repair mechanics, and the estimate is a recorded trend signal beside them.
//
// The floor is a fixed `CHECK_OVERLAP_DEFAULT_FLOOR` rather than a configured one, because no
// decision reads the verdict it produces; it is the scale the recorded row's verdict field is
// rendered against. Each settled cycle owns its estimate, so a repair or recheck measures the
// findings again rather than reusing an old result.

import * as fs from 'fs';
import * as path from 'path';
import type { CheckOverlapEstimate } from '../check-overlap/check-overlap';
import { CHECK_OVERLAP_DEFAULT_FLOOR, estimateCheckOverlap, parseSlotFindings } from '../check-overlap/check-overlap';
import type { RunStatusTarget } from './repository-discovery';
import type { TokenLedgerQualityRow } from './token-ledger-model';

// The review addendum lives in the canonical implementation plan; a legacy issue keeps it in
// `agreement.md`. Both are read the same way, because the addendum's shape never differed.
const REVIEW_PLAN_FILE_NAMES = ['plan.md', 'agreement.md'] as const;

function readReviewPlan(artifactRootAbsolutePath: string): string {
  const found = REVIEW_PLAN_FILE_NAMES.map((name) => path.join(artifactRootAbsolutePath, 'implementation', name)).find(
    (candidate) => fs.existsSync(candidate)
  );
  return found === undefined ? '' : fs.readFileSync(found, 'utf8');
}

export function estimateTargetCheckOverlap(target: RunStatusTarget): CheckOverlapEstimate {
  const plan = readReviewPlan(path.dirname(target.filePath));
  return estimateCheckOverlap({
    a: parseSlotFindings(plan, 'a'),
    b: parseSlotFindings(plan, 'b'),
    floor: CHECK_OVERLAP_DEFAULT_FLOOR
  });
}

export function checkOverlapQualityRow(estimate: CheckOverlapEstimate, recordedAt: string): TokenLedgerQualityRow {
  return {
    check: 'overlap',
    slotFindings: estimate.slotFindings,
    matched: estimate.matched,
    found: estimate.found,
    estimatedRemaining: estimate.estimatedRemaining,
    floor: estimate.floor,
    verdict: estimate.verdict,
    recordedAt
  };
}
