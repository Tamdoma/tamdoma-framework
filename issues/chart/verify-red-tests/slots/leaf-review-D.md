# Leaf review, verify-red-tests, slot D, 2026-11-20

Checked on main `a8273211f1`. Paths are under `.claude/`. Both designs carry every Taken line. No scope creep except G1.

## checkout-snapshot-scope

- C1. Criteria 1 and 2 leave the writer's paths to a guess, and a wrong guess makes "the base fails" unreachable. `gitStatus` runs `git status --porcelain --ignored`, which prints one line for a whole untracked or ignored directory. A file created inside an existing `.temp/`, `node_modules/` or untracked directory adds no line, so the base passes. A create-and-remove loop can also be empty at the moment `expectNoNewEntries` reads. State in the brief: the writer keeps at least one new status line present for the whole run.
- C2. A design open item is already answerable. The driver's dirty check is in `createReplayConsumer` (`workflow/scripts/lib/satellite-replay-consumer.ts`): `git status --porcelain` with no `--ignored`. An ignored-path writer cannot flip the `worktreeDirty` branch. Replace the open item with this fact.
- C3. Wrong fact in the brief's Why: "the cases already run their drivers in private repos". The two `run-effort-guard-live` cases in `driver-failure-mode.test.ts` and `spawnChild` in `capture-failure-mode.test.ts` spawn with `cwd: repoRoot`, the real checkout.
- C4. The design lists `statusBefore` in `runCapturePair` as owned. `PairOptions.statusBefore` is passed by a `dirWatch` witness and must stay. Only the `gitWatch` default goes. Say that `expectNoNew` then runs only for a caller-passed watch.
- C5. Criterion 4 cannot fail from this leaf's change, because the leaf does not touch the guard. Keep it as the Taken's proof (ii), marked as an observation.

## gate-drift-recorded-pin

- G1. Criterion 3 and the design contradict each other. The brief says "not by editing committed recordings". The design's fallback is a temporary edit in the worktree, or a new seam. A seam is machinery the design's own interpretation forbids. Neither is needed. `REPO_ROOT` and `RECORDINGS_DIR` derive from `import.meta.dir`, and the test imports only node built-ins and `bun:test`. Copy the test file and `fixtures/internal-gate-function/` into a sibling directory at the same depth, such as `.claude/hooks/tests-copy/`, edit `replay.expect_exit` or `expect_marker` in the copy, run it, delete it. Name this method in the design and drop the open item.
- G2. The drift test's name, "gate text matches the recorded hash", must change. Nothing else references it, so the choice is free. State that.

## Top

C1 and G1.
