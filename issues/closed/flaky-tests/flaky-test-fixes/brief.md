# Brief: flaky-test-fixes

## What
Units that failed at random since 2026-10-10 12:00Z (C recount, framework chart `slots/final-check-C.md`), split by state on main (B,C):
- Open, fix by cause:
  - playback-probe pause/CDP timeout (parallel-selftest, motion-probe-lane, step-commit-baseline, skip-advances-phase runs)
  - `capture-review` and `gitCommitOnly` retry-pass units (parallel-selftest, probe-waits)
  - checkout-guard retry-pass units (promotion-without-git, step-commit and skip-advances-phase selftest runs)
  - `schema-spine` astro-build 30 s timeout (source-fields)
  - `test:mpa-navigation` browser launch failure (formspark-build-wiring)
- Already repaired on main, confirm only: deploy-core "pinned Wrangler bundles" (120 s deadline, `deploy-core.test.ts:1394`, a9253998a), session-trace exit wait (caf930e8a), batch-size-fit spawned-child timeout (7100f918c, `scratch-writer-isolation.test.ts:606`).
- Tamdoma/tamdoma-framework#208, open: tests in `framework:verify:core` and `hooks:selftest` whose scratch resolves inside the checkout race with suites walking the tree in parallel lanes. The leaf first builds a resolved-root inventory (realpath, through symlinks) of every scratch root those suites create, then moves each one inside the checkout under the OS temp directory (B,C). Known on current main (B,C): `.claude/skills/dev-build-emdash/test/route-cli.test.ts:133` and `launch-sequence.test.ts:63` create repo `.temp` roots; `.claude/skills/test-audit-satellite-network/test/run-fixtures.ts:277-283` writes `_enum-inventory-synthetic/unfamiliar.surface.txt` into the checkout through its `.claude` symlink (`:74-82`). Already compliant, confirm only: `.claude/hooks/tests/verification-gates.test.ts:41,702`, `.claude/hooks/tests/fixtures/size-fit/size-fit-copy.ts:20`.
For each open unit, the implementation report names the cause and its evidence.

## Why
16 test runs failed at random in about two days, 13 after `hooks:selftest` got `--timeout=30000`, each costing a retry or a fix round.

## Done-criteria
1. Each open unit's named cause is removed, and the unit no longer fails under the same parallel load as its owning suite (`hooks:selftest` at `--parallel=8`, or its `framework:verify:core` lane) at the leaf's final commit (B,C).
2. A raised time limit cites measured runtimes under that load showing the old limit below the unit's normal runtime; every other fix removes the cause (ordering, waiting on a condition instead of time, a shared resource).
3. Each already-repaired unit passes under the same load at the leaf's final commit, and the report cites the repairing commit.
4. Every scratch root created by a test in `framework:verify:core` or `hooks:selftest` resolves outside the checkout at the leaf's final commit, including through symlinks; the report lists the resolved-root inventory with each moved site (B,C).
