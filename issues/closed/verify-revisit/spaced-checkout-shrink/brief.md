# Brief: spaced-checkout-shrink

## What

`.claude/skills/test-verify/test/spaced-checkout.test.ts` (run by `test:meta-content-coverage`, one test 158 s) proves that path readers work from a checkout whose path holds a space, `#`, `%` and `+` without cloning the repository, without `bun install`, and without rerunning whole consumer suites. Each special-path reader the test reaches today stays caught, either on a small spaced-path witness or by a named kept blocking check shown red by a planted defect. `file-url-lint.test.ts` stays.

## Why

The test clones the whole repo into a spaced path, installs dependencies and reruns factory fixtures, seven dev-build-emdash test files and the hooks fixture-install test. It is most of the 226 s lane that holds `test:meta-content-coverage`.

## Done-criteria

1. The spaced-path proof makes no clone, worktree, archive or full checkout of the repository, no `bun install` and no run of a whole consumer suite; a reader under test is loaded from a spaced temp directory holding only its import chain (C). `implementation/report.md` records `bun run test:meta-content-coverage` wall before and after on this host with revision and load. The full-run before is the kept clean verify log `check-verify-1792859803083-2861540.log` (387 s, 2026-10-24); the full-run after is this leaf's own merge verify, which the door reads (C X1).
2. Every reader the current test reaches through the spaced copy (factory fixture harness, the seven dev-build-emdash readers, hooks fixture-install) is listed in `implementation/report.md` with what still catches its special-path defect: the leaf's spaced-path witness, or a named kept blocking check that turned red on a planted `URL.pathname`-style defect in that reader (plant never committed).
3. Reverting the special-path handling in `.claude/skills/admin-factory-update/test/fixture-harness.ts` still turns a named kept blocking check red (C).
