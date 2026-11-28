# Final-Shape Check (Slot C): factory-update-fixture, fork consumer-fixture-scope

One concrete conflict found against inspected code:

1. **Addition (2) (`run-fixtures.ts` prints and counts a `SKIP` when `framework-history/` is absent) conflicts with `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` (`buildScratch` and three existing tests).**
   - `buildScratch` copies `run-fixtures.ts` alone into a fresh temp directory with no `framework-history/` subdirectory.
   - Counting an absent `framework-history/` folder as a skip adds `+1` to `skips` on every existing `buildScratch` run, breaking three assertions in `run-fixtures-proof.test.ts`:
     - `"a fixed-name skip reports SKIP counted apart from PASS and FAIL"` expects `"1 passed, 1 skipped, 0 failed"` (becomes `2 skipped`).
     - `"a plain error still reports FAIL and fails the run"` expects `"1 passed, 0 skipped, 1 failed"` (becomes `1 skipped`).
     - `"fixture temp dirs land under the run root, the root is removed, the log stays outside"` expects `"1 passed, 0 skipped, 0 failed"` (becomes `1 skipped`).
   - **Resolution**: keep `run-fixtures-proof.test.ts` in the leaf's touched surfaces — have `buildScratch` create an empty `framework-history/` directory by default (preserving existing counts) and add one case with `framework-history/` omitted to prove Q2(a)'s absent-folder `SKIP`.

No other concrete conflicts with inspected code, `forks/signposts.md`, or other lines of `## Taken`. Two small implementation notes for the leaf (not conflicts):
- `.claude/skills/admin-factory-update/test/history-read-harness.ts` stays in `test/` (imported by `history-read-alone.fixtures.ts` and `history-read-refusals.fixtures.ts`, which do not move), while `history-read-count` and `history-read-parity` update their relative imports from `test/framework-history/`.
- `release-build.ts` `NOOP_LINE` is asserted verbatim by `release-strip.fixtures.ts` (`builderCheck`), so adding `framework-history` to `RELEASE_DROPS` must leave `NOOP_LINE` untouched.
