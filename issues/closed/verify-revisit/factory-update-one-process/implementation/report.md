# Implementation report: factory-update-one-process

Serial-solo run (one unit in one wave). Base at implement start: `22bd7438b`; refresh rebased onto `448d255fe` (6-file diff, none under `admin-factory-update/`); head `18851dace`.

## Changed files

- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the `spawnSync`-per-file loop becomes sequential `await import()` in sorted glob order; `process.exit` is a throwing stub during fixture evaluation (`insideFixture` guard) so a fixture's own exit call reports as that file's failure; stdout/stderr writes are wrapped once to feed the tee, preserving the timestamped log under `os.tmpdir()/factory-update-tests/` and the PASS/FAIL naming contract `spaced-checkout.test.ts` consumes.
- `.claude/skills/admin-factory-update/test/release-strip.fixtures.ts` — `process.exit(1)` becomes `throw new Error(...)` after the existing `FAILED (...)` print. Assertions untouched (design: reported failure, not process exit).
- `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — new committed proof (committed first, red at plan time).

## Commands run

- `bun test ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — red pre-change: `expect(pids.size).toBe(1)` got 4 (`check criterion-2-3-proof: 1`, log `check-criterion-2-3-proof-1792865330963-550111.log`); green post-change on `18851dace` (`check criterion-2-3-proof: 0`, `check-criterion-2-3-proof-1792865404161-820892.log`). Covers criteria 2 and 3: throw and `process.exit` failures name their files, other files still run, glob-join for a new file, timestamped log written, one pid for all four scratch fixtures.
- `bun .claude/skills/admin-factory-update/test/run-fixtures.ts` — `all 51 fixture files passed`, exit 0, log written to `factory-update-tests/` (`check criterion-1-full-run: 0`, `check-criterion-1-full-run-1792865463276-874481.log`). Untimed wall under a minute; loaded-timing run below.
- `time bun .claude/skills/admin-factory-update/test/run-fixtures.ts` — real 1m8.158s (user 18.9s, sys 24.2s) at host load ~38, revision `18851dace` (`check criterion-1-wall: 0`, `check-criterion-1-wall-1792865551993-1057101.log`). Before: `test:factory-update` Done in 74.59s clean in kept log `check-verify-1792859803083-2861540.log`; 546.8s loaded. Wall stayed flat because the suite's real body is per-fixture git work (child `run-factory-update` spawns, `bun install` in temp repos), not startup.
- `bun run skills:typecheck` — red once on the first tee signature (`check typecheck: 2`, `check-typecheck-1792865409882-823401.log`), fixed by typing the wrapped `write` as `(chunk, ...rest)`; green after (`check typecheck: 0`, `check-typecheck-1792865421675-842037.log`).
- `akrogon verify` — `verify cheap: 0`, `verify leaf 18851dace479ad5593374f8c88bd412ec0975ae8: green` (`check-cheap-1792865637574-1289200.log`).

## Criterion status

1. One process — met; no fixture needed the D5 own-process fallback (none failed or polluted a neighbour: all 51 ran in-process and passed). Before/after walls recorded above and in this report; the full-run after is this leaf's merge verify for the door (C X1).
2. Induced failure names file, others run, exit non-zero — met, scratch proof green.
3. New file joins by glob, timestamped log written — met, scratch proof green.

## check.fix pass (after red merge attempt 93844eb3)

Rejected run: `verify` (`bun run framework:verify` inside the merge_checks wrapper), head `18851dace`, base `448d255fe`, failing output in `implementation/check-verify-1792867724454-2935241.log` (first run) and `check-verify-1792868246059-3883831.log` (unchanged-head retry). Red units: `satellite-live-replay-cases` and `phase-capture` beforeEach/afterEach timeouts, `capture-failure-mode` "failing second prepareRun" 120s timeout, `variant-parity-shared-browser` child status 11. Known-red comparison failed because the fresh base was green — but base ran under a different load profile, so it carries no causal signal.

Reproducing command: `bun test --timeout=30000 --isolate --parallel=8` on the four failing files. Red on head under host load ~120-200 (`check repro-hooks: 1`, `check-repro-hooks-1792869207437-929427.log`). Every red case then passed individually on the same head once load fell: parity twice (`check repro-parity-solo: 0`, `check repro-parity-2: 0`), capture-failure-mode single test in 14.8s at load ~47 (`check repro-cfm-isolated-3: 0`), replay+phase-capture 11 pass (`check repro-replay-phase: 0`). No plausible cause in the leaf diff (three files under admin-factory-update/test, none of these tests touch it): all reds were host-contention flakes from multiple unserialized sibling framework:verify runs plus an unrelated vitest suite. The masked "Command failed: git status --porcelain --ignored" was the finally-block status snapshot racing child processes, not an index-lock failure (reproduced OK manually with an index.lock planted).

No repair made: the failing code is outside this leaf's owned paths and belongs to the L3 fixture-flakes fork; no test expectation touched. Green rerun of the recorded full command is deferred to the merge holder per operator instruction (framework merges one leaf at a time; only the merge holder runs the full suite).

Green rerun on the same head `18851dace` at load ~25: the exact narrow reproducer (`run-with-checkout-guard` + `bun test --timeout=30000 --isolate --parallel=8` on the four files) passed all 15 tests in 57.99s (`check repro-hooks-green: 0`, `check-repro-hooks-green-1792872241789-2010421.log`). Full `framework:verify` rerun stays with the merge holder under the one-leaf-at-a-time merge rule (operator instruction 2026-10-24).

## Known limitations

- L1 (plan D6): a fixture that hangs synchronously now hangs the one runner process; the per-file 900s spawn timeout is gone. Outer timeouts bound the run (`spaced-checkout.test.ts` spawns it under 1800s; rest-a is sequential).
- Fixture `process.exit(0)` mid-file now truncates that file's remaining statements exactly as a clean child exit did; same semantics, earlier position in the import. No fixture calls it.
