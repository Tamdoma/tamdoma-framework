# Declaration: which completion obligation the prep route carries

## Question

Q1. Which file must the write-content prep route leave on disk at completion instead of `[spec_output_path]/_batch-assignments.candidate.yaml`, and which subroutine declares it?

### Carries

- Intake: #338 (INTAKE.md). No locks before this fork. Autopilot on.
- Related: [slots/map-A.md](../slots/map-A.md), [slots/map-B.md](../slots/map-B.md), [slots/map-C.md](../slots/map-C.md), [slots/declaration-merged.md](../slots/declaration-merged.md).

## Findings

- `deliverable-verification.ts::collectRouteObligations` unions every route subroutine's `outputs_written` into existence obligations with no mode filter; `obligationSatisfied` is existence only (A,B,C). Route obligations shipped 2026-10-09 (152cb8a2b), after the candidate entry (605601905, 2026-10-05) (A).
- `init-manifest.md` Step 4.5 renames the candidate to `_batch-assignments.yaml` on fit pass and removes it on refusal; `extract-unit-specs.md` Rewrite Mode skips Step 8. No correct run of either mode ends with a candidate, so full prep hits the same obligation (A,B,C). Completed prep fixtures under `.claude/hooks/tests/fixtures/client-voice-spine/` hold only the published file (C).
- Only `extract-unit-specs.md` declares a candidate path in `outputs_written` across all skills; sibling staging subroutines declare no assignments file (A, grep 2026-10-21).
- `init-manifest.md` inputs declare `spec_path` (required), not `spec_output_path`; every recorded write-content prep handoff carries both (C rebuttal; A checked fixtures 2026-10-21).
- `validateSubroutineOutputParity` excludes `.spec` context paths; `[output_path]/manifest.yaml` is covered by `deliverable_dir` == `output_path` in recorded handoffs (C rebuttal).
- Existing proof pattern: `.claude/hooks/tests/deliverable-verification.test.ts` `routeHandoff` drives real skill route declarations; test "missing file obligation fails; created file passes" (B).
- Rebuttals: B none; C corrections on template key (adopted), 1b parity cost (accepted, scope remains the cost), 1d/1e reasons (wording only, rejections stand).

## Taken

A's pick under autopilot (2026-10-21), not an operator answer: **1a**. Remove the candidate entry from `extract-unit-specs.md` `outputs_written`; declare `[spec_path]/_batch-assignments.yaml` in `init-manifest.md` `outputs_written`, using init-manifest's own required key.

Reason: the published file is the true end state of both modes; removing a wrong declaration beats adding a condition; one entry moved, no new mechanism; keeps a real check that a first full prep published assignments.

Rejected: 1b (+ `manifest.yaml`): correct but widens past the defect. 1c (declare nothing): drops the only route-level publish check. 1d (conditional key): new mechanism, leaves full prep broken. 1e (verifier special case): skill knowledge in a generic hook, full prep broken. 1f (write/keep candidate): contradicts Rewrite Mode and Step 4.5.

Avoidance mechanisms (binding): proof covers rewrite and full prep end states without a candidate; a candidate alone must not satisfy the obligation; template uses `[spec_path]`.

Standing consultant dissent: none (B's map leaned 1b; B's rebuttal raised no disagreement).
