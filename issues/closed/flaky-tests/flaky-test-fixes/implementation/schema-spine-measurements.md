# schema-spine stages 8-9 — astro build timing measurements

Unit W3-U2 (brief-8), plan decision D3. Measured on worktree
`flaky-test-fixes-u8` (detached a13bda6cf), Bun 1.4.3, before the timeout edit.

## What is timed

Only the first test in `describe('stages 8-9')` runs the real
`bunx astro build`; `buildSite()` memoizes `builtProject`, so the other
four tests reuse the same build (sub-200 ms each). The reported ms below is
that first test's wall time.

## Runs

| Run | Conditions | Command | First-test ms |
|-----|------------|---------|---------------|
| Quiet | file alone, no `--timeout` flag needed | `bun test ./.claude/hooks/tests/schema-spine.test.ts -t 'stages 8-9'` | 2042.21 |
| Load 1 | `--timeout=30000 --isolate --parallel=8`, full `.claude/hooks/tests` suite (2836 tests, 67 s) | `bun test --timeout=30000 --isolate --parallel=8 ./.claude/hooks/tests` | 2493.42 |
| Load 2 | same, 3740 tests, 218 s | same | 1345.64 |
| Load 3 | same, 3740 tests, 233 s | same | 906.58 |

Quiet median (single sample): ~2040 ms. Load max observed: ~2493 ms.
Known incident: 83029 ms under selftest load (check-verify-1791724766575-1577427.log),
a ~33x outlier vs. quiet.

## Notes on measurement conditions

- The first loaded run raced a scratch-root test that deleted the worktree
  checkout mid-suite; the run was redone after `git worktree` recreation.
  Runs above are from a stable checkout.
- Loaded suite totals differ (2836 vs 3740 tests) because some files were
  still settling after the worktree recreation; the schema-spine result is
  unaffected.

## Ceiling rationale

Measured runs top out at ~2.5 s against the default 30 s limit; the recorded
flake is an 83029 ms starvation outlier under selftest load, not the unit's
normal runtime. Per binding-criterion review F4, a raised limit requires
measured normal runtime above the old limit, which the data does not show.
The 240 s ceiling applied by `e969fa04b` was reverted by `b68cb52f2`
(check.fix F4); the five `stages 8-9` tests now run the default 30 s timeout.

## Applied

Reverted: no per-test timeouts on `stages 8-9`. Evidence stands for the
record: quiet ~2042 ms, loaded max ~2493 ms, known incident 83029 ms
contention outlier.
