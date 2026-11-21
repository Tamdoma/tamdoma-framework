# Repair-gate exits (#772) and mixed kinds

## Question

Q6 Where does the exit text for a stuck repairs gate live, and what does it say? Q7 What order applies when one unit carries both `failing_checks` and `rendered_review`?

### Carries

Seed #772 (no lock). Locks #778 D2/D3 (parent side), #779 D3, #792. Signposts 4a. forks/lock-corrections.md Q2.

## Findings

- The exit for a proven checker false positive exists: test-verify SKILL.md Step 3 sanctions register (`_shared/schemas/sanctions.md`), applied before emit (A F6, D X3). No runbook or refusal names it.
- Same-artifact sanctions can hide a real defect next to the false one (B rebuttal); `*` outlives the fix (D R4).
- `parallel.md` Repair Lane names direct `apply-change` only for the foundation component check (D M3).
- `batch-lane.ts repair` coalesces only equal `{producer, unit_id, kind}`; a unit with two kinds trips the partition rule (B Q1, D rebuttal). The review judged the render the script-check repair changes (D).
- The text states #792 supersession, which main refuses today (B, D rebuttals Q5).

## Taken

A's picks under full autopilot, 2026-11-20, not operator words:

- Q6 6a: one paragraph in `.claude/workflow/orchestrator/parallel.md` Repair Lane naming the exits by cause: page file → repair batch; shared project file → the unit reports `failed`, the parent dispatches `dev-build-astro` `apply-change` (kind `component`) that also reverts earlier workarounds, rebuilds and reruns the gate, and the clean rerun supersedes the failed record; upstream producer or data → operator disposition, pointing to `finished-site-review.md` Step 4 for the lane; proven checker mismatch → `/seed-issue`, the framework fix and a rerun, with a sanction only as an explicit operator decision scoped to the cited artifact and removed after the fix; no close-time acceptance of a repairs list. `checkGateRule`'s "lists N repair unit(s)" refusal gains a suffix naming that section. Rejected 6b (no pointer): the refusal is what a stuck session reads. Standing dissent: B keeps the refusal unchanged.
- Q7 7a: for a unit carrying both kinds, the parent dispatches `failing_checks` first, rebuilds and reruns, and dispatches `rendered_review` only if the rerun still reports it. Rejected 7b.

Corrections 2026-11-20 (A's picks after the final-shape check):
- Q6 shared project file (B F4): the parent's `apply-change` uses the objective-only form, covering the shared source plus the named workaround reversions, because a structured `repair` is bound to one `repair.path`.
- Q6 data cause: per forks/lock-corrections.md correction (failed unit, operator, Selected-page rewrite steps 3 to 5, rerun).
- Q7 (D F3): the parent derives a filtered envelope without the contested unit's `rendered_review` entries, the same way Repair Lane step 4 derives per producer, because `batch-lane.ts repair` has no kind filter.
- Split (D F4): `repair-gate-exits` is blocked by `gate-rerun-supersede`, `shared-cause-repair-rule` and `upstream-findings-to-operator`, because its text states the behavior of all three.

Corrections 2026-11-20 (A's picks after the second check):
- Q6 (D F1): the parent's `apply-change` is the objective-only form, with no kind.
- Q7 (B F3): before filtering kinds, the parent puts producerless rows into the declared `dev-assemble-batch` group (`mapFindings` keeps `failing_checks` producerless; review findings carry an explicit producer), so excluding a contested unit's review entry never drops a scripted repair. Done-criterion: a contested template unit plus an unrelated assembly review finding.
