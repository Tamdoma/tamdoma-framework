# Review-only unit completion

## Question
Q1: How does a review-only batch unit record that it is done, so retry rounds carry only unfinished reviews?

### Carries
- L02.
- forks/close-rule.md answer.

## Findings
- B C08-Q1: durable per-unit outcome bound to artifact and inputs, distinguishing pending, failed, complete. Round-one-only rule loses failed-review retries; re-emitting all prevents termination.
- A: filter now at batch-size-fit.ts:92; Stopsol patched the old location.
- Round 4 exchange (2026-10-06): A view slots/review-outcome-A.md, B blind round slots/review-outcome-B.md, merged slots/review-outcome-merged.md (B rebuttal points 1-2 applied), B rebuttal slots/review-outcome-rebuttal-B.md.
- review_only is one read-mode flag over three kinds of work: extraction review (dev-extract-batch), update application on existing satellite pages (write-satellite-content), rendered site re-judgment (test-audit-satellite-network). All have an output file before work starts (A,B).
- Q1 1a shared evaluator per-unit outcome read by retry builders, prep status and close (A,B). Q2 2a resume by default with compared-peer freshness and preserved prepared inputs (A,B). Q3 3a representative-only family review, stated as sampled (A,B).

## Taken
Operator 2026-10-06: "1a | 2a | 3a"

- Q1-1a: the shared evaluator records one per-unit outcome for every existing-file unit (extraction review, satellite update application, rendered site re-judgment) from the worker's explicit unit result plus the existing domain evidence. Retry builders (one shared helper replacing batch-size-fit.ts:89-93 and prepare-briefs.ts:711-713), prep status (prepare-briefs.ts:839-847) and close read that one disposition. batch-lane sync never overwrites it. Bound to request identity and final artifact revision, so a correction does not void itself. A performed review with findings is done and its findings go to accepted-residue triage; a review that did not run or report stays unresolved.
- Q2-2a: re-running prep in the same walk and phase resumes the existing request and keeps its prepared inputs (no recapture, no reused round-1 handoff identities). Completed or accepted outcomes are reused only while request, requirements, artifact and review inputs are current. Compared-peer freshness is added to rendered review freshness (satellite-review-records.ts:736-761, 781-785; peer hashes at rendered-satellite-review.md:129). An explicit fresh review, new update cycle, changed captures or sources create new obligations with distinguishable request and attempt evidence. A dispatched rendered review still judges fresh.
- Q3-3a: a family review certifies the representative only and its evidence states the sampled scope. The extraction script's mechanical validation stays responsible for siblings.

Foreclosed: per-artifact completion certificate files (1b); Stopsol round-1-only rule; fresh request on every prep run (2b); agent review of every family member (3b).
