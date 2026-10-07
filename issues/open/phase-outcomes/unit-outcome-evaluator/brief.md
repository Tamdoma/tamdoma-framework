# Brief: unit-outcome-evaluator

## What
One shared evaluator records a per-unit outcome (pending, failed, complete, unresolved) for every batch unit (A,B). It has one path for ordinary generation units and adapters for the three existing-file kinds: extraction review (dev-extract-batch), update application on existing satellite pages (write-satellite-content) and rendered site re-judgment (test-audit-satellite-network). The outcome comes from the worker's explicit unit result plus the existing domain evidence and is bound to request identity and final artifact revision. Output-file presence alone never makes a unit complete (A,B). One retry helper replaces `batch-size-fit.ts:89-93` and `prepare-briefs.ts:711-713`, so retry rounds carry only unfinished units. Prep status (`prepare-briefs.ts:839-847`) and phase close read the same disposition, and batch-lane sync never overwrites it. Re-running prep in the same walk and phase resumes the existing request with its prepared inputs. Compared-peer freshness joins rendered review freshness. A family review is recorded as a sample of its representative.

The worker instructions of the three existing-file kinds state their unit result in log-facts-reader's frontmatter format (`done`, `failed` or `not_run` plus `findings[]`), replacing the body result line in dev-extract-batch `SKILL.md` Turn 2 (A,B).

It consumes log-facts-reader's shared log reader: the per-unit results a worker writes in its log frontmatter are the explicit unit result this evaluator reads. It produces the per-unit disposition that residue-triage, phase-close-obligations and excluded-worker-stop consume (A,B).

## Why
GitHub Tamdoma/tamdoma-framework#158 (batch-lane re-emits review_only units in every retry round) and #159 (retry rounds skip written units, so the phase never closes): an existing-file unit has its output file before work starts, so file presence cannot tell done from not done, and each consumer guesses differently.

## Done-criteria
1. For each of the three review-only unit kinds, a batch where one unit reports `done`, one reports `failed` and one reports `not_run` produces exactly one disposition per unit: complete, failed, unresolved. The next retry round built by the shared helper carries the failed and unresolved units only.
2. A performed review with findings (`done` with non-empty `findings[]`) is recorded complete and its findings are handed to triage, not retried. A review that did not run or report stays unresolved.
3. batch-lane sync after a later round leaves an earlier recorded disposition unchanged.
4. A correction the reporting worker makes to its unit's artifact inside the same request does not void its outcome: the outcome records the post-correction revision (A,B). A later edit to that artifact by anyone else voids it until a new evaluation certifies the new revision (A,B). A change to request, requirements or review inputs also voids it, creating a new obligation with distinguishable request and attempt evidence. Both the kept and the voided case are shown.
5. Running prep twice in the same walk and phase resumes the existing request: prepared inputs are kept, no recapture runs and no round-1 handoff identity is reused.
6. Changing a compared peer's captured page hash makes the dependent rendered satellite review stale, and prep status lists it as needing review.
7. A family review's recorded evidence names its representative and states the sampled scope. Sibling units keep the extraction script's mechanical validation result.
8. Ordinary generation (A,B): across two attempts of one batch, units reported `done` with outputs that pass domain validation are complete in whichever attempt reported them. A unit whose output file is present but whose result is not `done` stays unresolved. A missing log, or one the shared reader refuses, leaves every dispatched unit of that attempt unresolved.
9. Real worker runs (A,B): one recorded run per existing-file kind (extraction review, satellite update application, rendered re-judgment) writes a log the shared reader accepts, and the evaluator produces the expected disposition from it. Each recording keeps model, date, source revision and capture command and is replayed in `bun run hooks:selftest`.
10. Spine (A,B): this leaf adds the evaluator stage and the retry and prep-status stage to the outcome spine in `bun run hooks:selftest` and deletes their stand-ins. The stages import the real log-facts-reader output.
