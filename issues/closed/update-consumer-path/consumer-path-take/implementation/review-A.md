# Review A: consumer-path-take

Base reviewed: `5c6a01bc14f1a11d1760487965fce835bb553587` (unchanged at implement; no rebase)
Head reviewed: `f694f3b19f1af4bafcf081b2b3161cc51d1f9101`
Commits: `c9e48edaa0` (tests, Test-Change trailers per changed file) + `f694f3b19f` (product + SKILL.md)

## Verification evidence read

- `check-impl-suite-1795689280553-421790.log`: 65 passed, 0 skipped, 0 failed on the reviewed head — `bun run test:factory-update` per plan.
- `check-impl-cheap-1795689307658-462100.log`: exit 0.
- `check-cheap-1795689332189-475778.log` / `check-setup-…`: `akrogon verify` printed `verify leaf f694f3b19f…: green` on the committed head.
- Red evidence from planning: `check-plan-red-suite2-1795688874698-379779.log` — all six criterion cases fail on the unmodified product, which is exactly the design's two deliberate breaks (refusal row restored, stdout write restored), satisfying the deliberate-break requirement per plan D8.

## Findings

No Fixes. No Nits.

## What was checked

1. **Product diff vs plan decisions D1–D5.** The `consumer-path` row and its `Refusal` union member are deleted; the write row is exactly `n !== undefined` with local edit `h === undefined || i === undefined || !entriesEqual(h, i)`; equality row and clean-add row keep order ahead of it, the remove row and markerless branch are byte-identical to base. `failBoth` and the top-level catch write stderr once; `outLine` (exit-0) untouched. Grep of the runner: exactly three direct stream writes remain (outLine→stdout, failBoth→stderr, catch→stderr). No `consumer-path` string remains in product, docs or tests outside the fixture filename and the historical-comment reference.
2. **Row-order correctness.** Equality-first is required for the shipped-file shape (consumer delete-recreates a factory file byte-identically); the design's row order is implemented verbatim. The `h===undefined && i===undefined` write branch is unreachable only by the owned-paths invariant, matching the design's note.
3. **Dirty refusal coverage.** `refuseWorktreeClashes` receives `plan.operations` wholesale, so the newly claimed paths get worktree-dirty and untracked-file protection with no added wiring; criterion-4 tests prove it both with and without `--overwrite`.
4. **Test commit trailers.** Each changed test file has a `Test-Change: <path> <reason>` trailer citing the design stream or delete rows; the stderr sweep files move reads from stdout to stderr, consistent with design 3a. `git ls-tree` on an absent SHA verified directly: prints `fatal: not a tree object` naming no SHA, so the dropped genesis assertion was correct to drop — its old pass was an artifact of the doubled write (lesson recorded, see below).
5. **Tests vs acceptance criteria.** Every done-criterion has a failing-on-break test: criteria 1–5 in the six new cases (exact stderr, empty stdout, tree/marker/commit-body byte assertions, two-release criterion-2 pair, single `--overwrite` rename resolution), criterion 6 through the unchanged existing fixtures still green in the same suite run. No test mocks the unit under test; all run the real runner as a child process at the CLI boundary.
6. **Docs.** SKILL.md `## Stopped runs` carries the D10 clause; the `--overwrite` flag section stays accurate (still conditional on the exit-2 stop). `references/` holds no files. No other doc names the consumer-path refusal (grep over `.claude/` and `docs/`).
7. **Report consistency.** `implementation/report.md` names base, head, commands, artifacts, deviations (none), limitations (`replay-consumer.ts` stream line unread in checks — consistent with design `## Unproven`; `run-with-genesis.ts` test harness out of the design's surfaces). Proof commands match the plan's proof table and include the equivalence guard holds: the six cases run in the same suite on the reviewed head.
8. **Ponytail.** Net product diff is +8/−11 in the runner plus one doc sentence; no new helpers, dependencies or abstractions. The widened row deletes a special case rather than adding one.

## Lesson recorded

`learnings/LESSONS.md` (registered checkout, uncommitted, operator's to commit): concatenated stdout+stderr assertions mask doubled writes; read the single contracted stream. History: `learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md`; seeded as https://github.com/Tamdoma/tamdoma-framework/issues/933.

## Verdict

`ready`
