# Rebuttal: freshness-verdict (slot C)

## Q1 freshness vs verdict

- Pick 1a (hash-only freshness, callers read `result.result`), rejections of 1b and 1c, caller handling, and all listed pitfalls: none.

## Q2 current-but-failed peer

- Pick 2b (keep `PEER_REVIEW_STALE`, detail `peer review failed`), rejections of 2a and 2c, and all listed pitfalls: none.

## Q3 replay failure name

Disagree with B (reuse `review-hash-mismatch`, no new diagnostic). My pick: a new failure name, `review-failed`, for the explicit verdict check in `checkReview`.

Evidence:

- Practitioner tier: `.claude/workflow/scripts/check-satellite-live-replay.ts` `checkReview` and file header, inspected 2026-10-21 at main ff9c9a8ea. Failure names are stable kebab-case, and `review-hash-mismatch` already names two real hash causes (envelope hashes vs review hashes, and review hashes vs disk). Reusing it for a failed verdict makes a third, different cause indistinguishable from hash drift in replay output.
- Practitioner tier: merged notes Q1, citing A, 2026-10-21 (`issues/chart/review-freshness/slots/freshness-verdict-merged.md`): replay keeps one fixture per failure name. The cost of a new name is therefore bounded to one new fixture, and that fixture pins the new verdict check instead of leaving it untested.
- Operator tier: `issues/chart/review-freshness/INTAKE.md` Urgency, 2026-10-21: the reported harm was the gate pointing the operator at the wrong repair. A replay failure that says hash mismatch when the hashes match repeats that pattern at diagnosis time.

## Other open points

- Remedy text for a current failed peer: none (still open, no disagreement with leaving it open).
