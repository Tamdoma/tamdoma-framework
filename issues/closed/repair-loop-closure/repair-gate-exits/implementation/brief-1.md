# Sub-brief 1: Repair Lane exits paragraph + mixed-kind sentence

## 1. Goal

Implement plan.md D1 and D2 for leaf `repair-gate-exits`: `.claude/workflow/orchestrator/parallel.md` `### Repair Lane` gains one paragraph naming the exit per cause when a repairs gate will not close, plus the mixed-kind staging sentence next to step 4.

## 2. Numbered acceptance criteria

1. The paragraph states that a repairs list is never accepted at close and names the exit by cause: page file → the repair batch (steps 1–4 as written); shared project file → the unit reports `failed`, the parent dispatches `dev-build-astro` route `apply-change` in the objective-only form covering the shared source and the named workaround reversions (locating any line the worker could not read), rebuilds and reruns the gate, and the clean rerun supersedes the failed record; upstream producer → the operator disposition and its lane (pointer to `test-verify/subroutines/verify/finished-site-review.md` Step 4); data cause → the operator first establishes which input is wrong — a bad writer value starts at that page's writer correction and review, a bad value only in extraction output → the parent passes the worker's data file to the operator, who resolves its extraction manifest row and rewrites and syncs that extraction id (Selected-page rewrite step 3 selects by changed writer page and gives no selector here; the failed assembly template id is not an extraction id) — then finalize, approved save, build and the gate rerun; proven checker mismatch → `/seed-issue`, the framework fix and a rerun, with a sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix.
2. One sentence next to step 4 states, for a unit carrying both `failing_checks` and `rendered_review`: producerless rows join the declared `dev-assemble-batch` group first; the parent derives the filtered envelope without that unit's `rendered_review` entries the same way step 4 derives per producer, dispatches it, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it.
3. No new acceptance path: no close-time acceptance of a repairs list, no new lane names, no `repairs_with` additions.

Planned tests: none for this unit — criterion 1's proof is the reviewing seat reading the diff; the criterion-2 mechanical proof (`batch-lane-fixtures.test.ts` new case) is already committed on the lane and unchanged by this diff.

## 3. Read-first list

- `.claude/workflow/orchestrator/parallel.md` — `### Repair Lane` (lines ~195–206, steps 1–4 and the direct-lane paragraph that follows) and `### Selected-page rewrite` (steps 1–5, lines ~101–110). Match the existing numbered-step prose style: imperative, one fact per clause, no headings added inside the section.
- `issues/chart/repair-loop-closure/forks/gate-exits.md` (Q6 6a + corrections) and `forks/lock-corrections.md` (Q2 data-cause correction) for the exact exit semantics — in the registered checkout `/home/ivan/Work/infra/tamdoma/framework/`, not this worktree.
- `.claude/skills/test-verify/subroutines/verify/finished-site-review.md` Step 4 (the lane pointer target).
- `.claude/skills/dev-build-astro/subroutines/targeted/apply-change.md` Domain Notes (objective-only form vs structured `repair`).
- This skill folder's `ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/workflow/orchestrator/parallel.md`: inside `### Repair Lane`, append the exits paragraph after step 4's paragraph (before the `A gate whose repairs_with names a direct-dispatch owner...` paragraph), and add the mixed-kind sentence adjacent to step 4 (end of the step-4 paragraph or immediately after it, whichever reads cleanest).
- Owns: `parallel.md` only. No code, no shared test resource, no consumed worker output.
- Worker worktree created at leaf HEAD `58ba30dd6` (already includes the planning-era test commit).

## 5. Do-not, reasons and exceptions

- Do not edit `checkGateRule`, `batch-lane.ts`, or any test file — owned by another unit or already committed.
- Do not add a new section heading or renumber the steps — the exits paragraph is a paragraph inside `### Repair Lane`.
- Do not name `(kind 'component')` on the apply-change exit — a structured `repair` is bound to one `repair.path` and cannot revert page-file workarounds; the objective-only form is the locked pick (lock-corrections second check D F1).
- Do not write a selector for the data cause — step 3 selects by changed writer page; a failed assembly template id is not an extraction id.
- Do not weaken "never accepted at close" — close-time acceptance of repairs was rejected by signpost 4a.
- Never run `git stash`: every worktree shares one stash. To set work aside, commit it as WIP and before returning `git reset --soft <creation commit>` then make the unit's returned commit once.
- A mismatch with these requirements is returned to A with evidence and the smallest brief correction, not worked around.

Restated: no code or test edits, no new lane or acceptance path, objective-only apply-change, no invented selector; exceptions only through a revised brief from A.

## 6. Ordered steps

1. Read `### Repair Lane` and `### Selected-page rewrite` in parallel.md; read the two forks files for the exit semantics.
2. Edit the step-4 area: add the mixed-kind sentence, then append the exits paragraph. Verify the paragraph names all six causes and every clause above; verify pointer names `finished-site-review.md` Step 4 and `/seed-issue` exist as written.
3. `git diff` readback for stray edits; commit.

Advisory size: 1 file, under 8 turns.

## 7. Commands

No test commands for this unit (doc-only diff; the criterion-2 boundary test is already committed).

## 8. Done-when, evidence and report

Done when `parallel.md` carries both additions matching criteria 1–3 and the diff touches only that file. Keep command output through `akrogon run-check --name <label> -- <cmd>` if any command is run. Commit the change on the worktree's detached HEAD and return the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
