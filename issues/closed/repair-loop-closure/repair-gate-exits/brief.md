# Brief: repair-gate-exits

## What

Change `.claude/workflow/orchestrator/parallel.md` Repair Lane and the `checkGateRule` refusal in `.claude/workflow/scripts/advance-phase.ts` so the parent has one named exit per cause when a repairs gate will not close (#772; #778 D2/D3 parent side; forks/gate-exits.md with corrections).

Consumes (blocked-by): `gate-rerun-supersede`'s supersession of a failed repair record by a clean gate rerun, which the paragraph states; `shared-cause-repair-rule`'s `failed` report naming the outside cause, which the paragraph acts on; `upstream-findings-to-operator`'s operator dispositions with their lanes, which the paragraph points to.

Observable outcome: a session stuck at a repairs gate reads, from the refusal, where the supported way out is for its cause.

## Why

#772: on Korvat a proven checker false positive blocked `development-render-verify`, and the reporter found no residue-acceptance path. The exit exists (sanctions register, rerun, supersession) but nothing names it. The parent side of #778 (direct `apply-change`, revert workarounds) has no runbook text. A template unit can now carry both repair kinds, which the batch lane refuses in one call.

## Done-criteria

1. #772 `Expected behavior:` "the docs state that a repairs gate is never acceptable and name the supported way out when the checker is wrong" (door's criteria; no lock): the Repair Lane paragraph states that a repairs list is never accepted at close and names the exit by cause: page file → repair batch; shared project file → the unit reports `failed`, the parent dispatches `dev-build-astro` `apply-change` in the objective-only form covering the shared source and the named workaround reversions, locating any line the worker could not read, rebuilds and reruns, and the clean rerun supersedes the failed record; upstream producer → the operator disposition and its lane (pointer to `finished-site-review.md` Step 4); data cause → the operator first establishes which input is wrong, a bad writer value starts at that page's writer correction and review, a bad value only in extraction output: the parent passes the worker's data file to the operator, who resolves its extraction manifest row and rewrites and syncs that extraction id (Selected-page rewrite step 3 selects by changed writer page, so it gives no selector here; the failed assembly template id is not an extraction id), then finalize, approved save, build and the gate rerun (A,B); proven checker mismatch → `/seed-issue`, the framework fix and a rerun, with a sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix. Proof: the reviewing seat reads the diff against forks/gate-exits.md and forks/lock-corrections.md.
2. The paragraph states, for a unit carrying both `failing_checks` and `rendered_review`: producerless rows join the declared `dev-assemble-batch` group first; the parent derives the filtered envelope without that unit's `rendered_review` entries, the same way step 4 derives per producer, dispatches it, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it. A derived envelope built that way from a contested template unit plus an unrelated assembly review finding stages through `batch-lane.ts repair` without a partition refusal and keeps the producerless row. Proof: own hook test at the `batch-lane.ts repair` boundary.
3. `checkGateRule`'s "lists N repair unit(s)" refusal keeps its current text and ends with a pointer to that Repair Lane paragraph; the gate rule's outcome is unchanged. Proof: own hook test.
