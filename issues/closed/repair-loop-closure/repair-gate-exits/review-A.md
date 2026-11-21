# Review A: repair-gate-exits

Seat A, check.review, 2026-11-21.

- Base: `23bfdb55d0569c0aedfd91cd9bdd1b4113a0dfc7` (`AKROGON_BASE`, `origin/main`)
- Reviewed head: `421b55b97f58ebb2041cdce1badc45145f3964a1`
- Diff: 4 files — `parallel.md` (+3/−1), `advance-phase.ts` (+2/−2), `failure-path-close.test.ts` (+21), `batch-lane-fixtures.test.ts` (+60/−8, includes header rewrite).

## Evidence

- `bun test --timeout=30000` both touched files on head: 52 pass / 0 fail — `check impl-criteria: 0 .../check-impl-criteria-1795223521527-2189151.log`; worker's U2 run `check gate-exits-refusal: 0` (31 pass).
- `akrogon verify` on `421b55b97f`: `verify leaf ...: green` (fresh checkout, all `checks`).
- Planning red records in plan.md: criterion-3 case fails on main only on the pointer (`check plan-t3-refusal: 1`); criterion-2 boundary green baseline (`check plan-t2-boundary: 0`); unfiltered-envelope contrast refuses `unit_ids in more than one batch`; producerless-drop break turns the kept-row assertion red.
- Count audit: no grants, no paid or live launches; nothing to audit.
- `AREA.md` check: `.claude/workflow/AREA.md` names no changed file's internals; every path it lists exists (verified this pass); no documented behavior claim changed — no edit owed.

## Criterion read

- **Criterion 1**: the `Exits by cause.` paragraph states never-accepted-at-close and all six exits matching the brief and both forks files: page file → repair batch; shared file → `failed` + objective-only `apply-change` (no kind, covers shared source and workaround reversions, parent locates unreadable lines) + rebuild + rerun + supersession; upstream producer → `finished-site-review.md` Step 4 (exists at that step number); data cause → operator picks the wrong input (writer → rewrite from step 1; extraction-only → data file to operator, manifest-row resolution, rewrite and sync that extraction id, no selector) then finalize/save/build/rerun; checker mismatch → `/seed-issue` + fix + rerun, sanction scoped to cited artifact and removed after fix. Matches corrections: no `(kind 'component')`, no invented selector, no new acceptance path (signpost 4a kept).
- **Criterion 2**: mixed-kind sentence appended to step 4 matches the locked text. Mechanical proof committed: derived envelope (contested unit's producerless `failing_checks` + unrelated `dev-assemble-batch` `rendered_review`) stages exit 0 and keeps the producerless row.
- **Criterion 3**: both `lists N repair unit(s)` returns keep their text and append `; exits by cause: Repair Lane, .claude/workflow/orchestrator/parallel.md`; refusal outcome unchanged (`status: refused` asserted).
- Held disagreement respected: B's standing dissent (keep refusal unchanged) was decided 6a; the diff matches the corrected pick.

## Findings

### Fix

None.

### Nit

- N1 — `failure-path-close.test.ts` criterion-3 case asserts `toContain('Repair Lane')`/`toContain('parallel.md')` rather than the pointer's terminal position, while the criterion says the refusal "ends with a pointer" and the test name says "ends with". A suffix followed by a tail would still pass. Deferred: the shipped string ends with the pointer (verified on the diff and the green run), the consequence is nil today, and the wording-coupling cost of an exact-end assertion outweighs it. Promoted if a future suffix adds text after the pointer.
- N2 — `plan.md` and the sub-briefs named the skill folder's `ponytail.md` on worker read-first lists; workers reported it unfindable at a leaf path (they skipped it; the seat file lives in the akrogon skill install). No consequence on this diff.

## Verdict

`nits` — all three done-criteria land with their locked proofs green; the two nits carry no today's-consequence defect.
