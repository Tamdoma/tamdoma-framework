# Leaf draft review: merge-suite-truth (slot C)

Reviewed all 15 draft files against HEAD `cd021adb3d`, `forks/verify-load.md` (`## Charting proofs`, `## Taken`), and `forks/replay-consumer-cost.md` (`## Charting proofs`, `## Taken`). No disagreements on `EPIC.md`, `ISSUE.md` files, `state.yaml` files, or `bun-path-free/seed-test-caller-env` (verified its exact `bwrap` base proof fails `0 pass 1 fail` with `TypeError ... build.stderr.trim` on HEAD `cd021adb3d`).

1. **`selftest-load/history-free-without-rerun/readiness.yaml` (`proofs[0].command`) — false script path on HEAD `cd021adb3d`:**
   - States `bun .claude/workflow/scripts/schema-producer-gate.ts`.
   - Evidence: `.claude/workflow/scripts/schema-producer-gate.ts` does not exist on HEAD (`ls`: `No such file or directory`). The script is `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts` (matching `forks/verify-load.md` P-gate and `.claude/hooks/tests/verify-history-free.test.ts:22`).
   - Change: replace the path in `readiness.yaml` with `.claude/skills/admin-factory-update/scripts/schema-producer-gate.ts`.

2. **`selftest-load/history-free-without-rerun/design.md` (`## Leaf architecture`) — false/ambiguous claim about `TEST_TIMEOUT` and `SUITE_TIMEOUT_MS` on HEAD `cd021adb3d`:**
   - `design.md` states `` `TEST_TIMEOUT` goes when no test uses it ``, and `brief.md` (`## What`) deletes only helpers/constants used exclusively by the two deleted tests.
   - Evidence: on HEAD `cd021adb3d`, the kept schema-gate test at `.claude/hooks/tests/verify-history-free.test.ts:178` still passes `TEST_TIMEOUT` (`300000` ms), and `spawn` at `:33` still passes `SUITE_TIMEOUT_MS` (`300000` ms). Following "only they use" leaves both 300 s constants on the sub-second gate test.
   - Change: state explicitly in `brief.md` and `design.md` to drop the `TEST_TIMEOUT` argument at `:178` and delete `TEST_TIMEOUT` (and `SUITE_TIMEOUT_MS` or bound it to the gate), or explicitly say both stay.

3. **`selftest-load/replay-install-link/brief.md` (`## Done-criteria`, criterion 1) — proof does not observe that the shim intercepted `bun install`:**
   - Criterion 1 claims `T1, T2 and T3 pass with their consumers' node_modules a link to the checkout's, and no bun install copy runs in them`, but its proof checks only that the three tests pass and the shim folder sits first on `PATH` in source.
   - Evidence: if `<folder>/bun` lacks mode `0755`, mismatches `$1 = "install"`, or `PATH` is overwritten before `createReplayConsumer` (`.claude/workflow/scripts/lib/satellite-replay-consumer.ts:220`), `Bun.spawnSync(['bun', 'install', '--frozen-lockfile'])` silently falls through to `/usr/bin/bun`, runs a real 1.5 GB copy install, and both the tests and a `PATH` grep still pass.
   - Change: require criterion 1's report proof to observe shim interception directly (e.g., run T1/T2/T3 once in the report with a temporary shim invocation log or with `/usr/bin/bun` hidden via `bwrap`, confirming `install` hits on T1, T2, and T3 as in `P-shim-all`).

4. **`selftest-load/replay-install-link/design.md` (`## Binding decisions, verbatim`) — superseded done-criteria unmarked:**
   - Copies the earlier `## Taken` bullets (`T2 ... its output contains claude exited 1` and the status-only checkout check) above `Correction 2026-11-23` without an explicit supersession line like `seed-test-caller-env/design.md` has.
   - Change: add one sentence after the correction stating that it supersedes the earlier done-criteria bullets above it.

5. **`selftest-load/replay-install-link/brief.md` (`## What`) — stale install-cache comment/env at T2 and T1:**
   - Directs deleting stale install comments at T1 (`capture-review.test.ts:81-82`) and T3 (`satellite-live-replay-cases.test.ts:130-132`), while omitting the same stale offline-install cache comment/plumbing at T2 (`.claude/hooks/tests/capture-failure-mode.test.ts:93-96,114-115,134,140`, `realBunCache` / `BUN_INSTALL_CACHE_DIR`) and T1 (`capture-review.test.ts:4,71`, `homedir` / `BUN_INSTALL_CACHE_DIR`).
   - Change: either include removing those stale cache lines and T2's `:114-115` comment in `brief.md` `## What`, or explicitly mark them untouched.
