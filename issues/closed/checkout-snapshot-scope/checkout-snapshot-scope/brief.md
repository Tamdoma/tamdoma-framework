# Brief: checkout-snapshot-scope

## What

Remove the per-case whole-checkout `git status` snapshot and its assertion from three hook tests: the `expectNoNewEntries` call sites in `.claude/hooks/tests/driver-failure-mode.test.ts` and `.claude/hooks/tests/recorder-proof-isolation.test.ts`, and the default `gitWatch` watch in the case runner of `.claude/hooks/tests/capture-failure-mode.test.ts` (its `dirWatch` cases stay). Every other assertion in those files stays. Leaks into the checkout stay the job of the existing suite guard `.claude/hooks/scripts/run-with-checkout-guard.ts` around `hooks:selftest`.

## Why

The per-case snapshot reads the whole shared checkout, so any process writing there during a case (sibling suites, forked workers, a chart door) fails a test whose driver wrote nothing (Tamdoma/tamdoma-framework#747: 2 of 5 failing on a clean tree in a consumer with five forks running). The drivers write to private repos and scratch roots (the `run-effort-guard-live` cases and `spawnChild` in `capture-failure-mode.test.ts` run with `cwd` at the checkout but write into scratch) (A,D), and the suite guard already catches tracked, untracked, `.spec` and ignored leaks at suite exit.

## Done-criteria

1. A path that another process creates in the checkout while the driver and recorder failure-mode cases run no longer fails them: with a concurrent writer that, after the run starts, creates new untracked and ignored paths at the checkout root, each its own `git status --porcelain --ignored` line (not inside an already-listed directory), and keeps at least one present through the end of the run, the cases fail at base with a message naming a planted path and pass at head. Proof: `bun test ./.claude/hooks/tests/driver-failure-mode.test.ts ./.claude/hooks/tests/recorder-proof-isolation.test.ts` beside that writer at base and head through `akrogon run-check`, with the writer command quoted in the report; never an uncommitted edit. (A,B,D)
2. An ignored path that another process creates in the checkout while the capture failure-mode cases run no longer fails them: with a concurrent writer that creates a new root-level ignored path (for example a unique `.env.*.local` name covered by `.gitignore`) after the run starts and keeps it through the end of the run, the cases fail at base with a message naming that path and pass at head. Proof: `bun test ./.claude/hooks/tests/capture-failure-mode.test.ts` beside that writer at base and head through `akrogon run-check`, with the writer command quoted in the report. (A,B,D)
3. Every other property the three files check still holds on a quiet tree (owned scratch, caller-retained state, receipts, failure evidence, consumer links, released locks, no default roots in TMPDIR), and the report lists each removed check by file beside the checks kept. Proof: the three files at head on a quiet tree through `akrogon run-check`.
4. Observation, not changed by this leaf: the suite checkout guard still refuses planted tracked, untracked, `.spec` and ignored writes. Proof: `bun test ./.claude/hooks/tests/run-with-checkout-guard.test.ts` at head through `akrogon run-check`. (D)
