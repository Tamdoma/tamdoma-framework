# Review A: spaced-checkout-shrink

Base: `448d255fe` (origin/main). Reviewed head: `5bcb27a90` (single commit `e6143b544` before rebase; rebase onto `448d255fe` produced `5bcb27a9`).

## Diff summary

One file: `.claude/skills/test-verify/test/spaced-checkout.test.ts`, −118/+59. Clone+install+consumer-suite replaced by a six-file chain copy into `"factory witness #1%+"`, dynamic import via `pathToFileURL().href`, assertions on `RUNNER_PATH`/`GENESIS_RUNNER_PATH`/`WORKTREE_ROOT`, plus a deliberate-break test planting the historical `.pathname` revert in the copy.

## Evidence observed

- `check-witness-rebase-1792865885733-1835854.log`: green, 2 tests, on the rebased head (proof post-dates the only change to the file).
- `check-lane-after-1792866020736-1856495.log`: `test:meta-content-coverage` 48 s green on head; before 206 s (`check-lane-before-1792865771627-1200373.log`) at base `22bd7438b`.
- `check-cheap-1792866068420-1872794.log` (`akrogon verify`): green.
- All 9 criterion-2 plant logs verified to name the planted file/line (spot-checked by reading each log).
- `lint-baseline` green vs `plant-lint-script-exec-base-url` red isolates the multiline-plant cause; the pinpoint log (`check-plant-lint-file-script-exec-...`) shows the plugin diagnostic at `:8:14`.

## Judgment against criteria

- C1: diff removes `git clone`, `bun install`, and all consumer-suite spawns; the copy holds only the six chain files. Satisfied. The `Test-Change` trailer is present on the commit.
- C2: report table lists all nine readers the old test ran, each with the check log proving red on a real plant. `script-execution-base-url`'s multiline site correctly routed to the Biome plugin arm (`bun run lint`, member of `framework:verify:cheap`), which the report shows is blocking via cheap. Satisfied.
- C3: `check-file-url-lint-planted-1792865392070-806930.log` — worktree revert of `RUNNER_PATH` turned `file-url-lint.test.ts` red naming `fixture-harness.ts:22`. Satisfied.
- Report self-consistency: the new file's `RAW_SITE`/`MIGRATED` literals sit in `spaced-checkout.test.ts`, which `file-url-lint.test.ts:127` already skips in the scope grep — no self-trip. `CHAIN` matches the actual import closure plus the two `existsSync` targets I traced in `fixture-harness.ts`.
- Docs: no documented behavior changed (the plan names no doc; `.claude/skills/AREA.md` and guides are unaffected — the test is an internal proof of the same leaf's earlier criterion).

## Nits

- N1: `WORKTREE_ROOT` ends with `path.sep` (trailing slash kept from `new URL("../../../..")` resolution), so the assertion encodes that quirk rather than a clean root. Deferred: it pins existing behavior, not a new defect; promoting evidence would be a consumer that breaks on the trailing slash.

## Verdict

`ready`. No Fix: no wrong behavior, no broken contract, no report gap material to correctness; every criterion carries a logged green/red proof on the reviewed head.
