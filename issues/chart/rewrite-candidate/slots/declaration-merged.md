# Merged notes: declaration (from blind maps map-A.md, map-B.md, map-C.md)

## Question

Which completion obligation replaces `[spec_output_path]/_batch-assignments.candidate.yaml` in the write-content prep route, and which subroutine declares it?

## Options

- 1a (A,B,C) Remove the candidate from `extract-unit-specs.md` `outputs_written` and declare the published `[spec_output_path]/_batch-assignments.yaml` in `init-manifest.md` `outputs_written` (it publishes it by rename in full mode; rewrite mode leaves the existing one untouched). Fixes both modes, no new mechanism. Cost: in rewrite mode the file pre-exists, so the obligation proves nothing about that run (C); a failed full re-prep with an old published file also passes the existence check (C).
- 1b (B) As 1a, plus `[output_path]/manifest.yaml`. Reason: manifest is init-manifest's other durable output in both modes. Cost: manifest sits under `output_path`, a deliverables path, so `validateSubroutineOutputParity` must cover it against `outputs.deliverable_dir`; widens past the reported defect.
- 1c (B,C) Delete the entry and declare nothing. Matches sibling staging subroutines (`compute-batch-assignments`, `compute-template-batches`, `page-planner`, `variant-planner`) which declare no assignments file (A, grep 2026-10-21). Cost: loses the only route-level check that a first full prep published assignments (B,C).
- 1d (A,B,C) Conditional key on `outputs_written` entries. Rejected: no consumer understands it (`OutputsWrittenEntry` has path/ownership/description only), every consumer must learn it, and it leaves full prep broken.
- 1e (A,C) Verifier special case on `rewrite_unit_ids`. Rejected: skill knowledge in a generic hook, full prep still broken, splits `shared-promotion.ts` from the verifier (C R3).
- 1f (B,C) Write or keep the candidate. Rejected: contradicts Rewrite Mode and the rename in init-manifest Step 4.5; a stale candidate is read as fresh by the next full prep (C).

## Evidence

- `deliverable-verification.ts::collectRouteObligations` unions every route subroutine's `outputs_written` as existence obligations, no mode filter (A,B,C). Route obligations shipped 2026-10-09 in 152cb8a2b, after the candidate entry (A).
- init-manifest Step 4.5 renames candidate to published; refusal removes it (A,B,C). So no correct run of either mode ends with a candidate (A,B,C).
- Every completed prep fixture under `fixtures/client-voice-spine/` holds the published file and no candidate (C). Recorded rewrite handoff 04-rewrite-prep carries `spec_output_path` and `batch_assignments_path` = published file; `.spec` context paths are excluded from deliverable parity (A).
- Only `extract-unit-specs.md` declares a candidate path in `outputs_written` across all skills (A).

## Pitfalls and what removes them

- Fixing only rewrite mode leaves full prep failing: 1a covers both (A,B,C).
- Candidate stubs seeded by capture drivers can mask the defect: proof must use an end state without a candidate (B,C).
- Write-lane reachability probes every declared path: the published path must stay writable for prep lanes; `batch-assignment-staging.test.ts` already shows canonical is allowed (A, C R4).
- A candidate alone must not satisfy the new obligation (B).

## Open questions

- Is the vacuous rewrite-mode check acceptable (C Q2)? A: yes, the destination is removing a false failure; rewrite freshness is the manifest `rewrite` mark and spec `prep_run`, outside this defect.
- Does `VERIFICATION_FAILED` block phase advance (C Q5)? Sets urgency only, not the fix.

## Where slots differ

- B adds `manifest.yaml`; A and C keep to the published assignments file.
- C weighs 1c against 1a; A and B prefer a declared durable end state.
