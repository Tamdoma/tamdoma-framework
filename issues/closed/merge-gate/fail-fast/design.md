# Design: fail-fast

## Binding decisions, verbatim
Source chart: issues/chart/merge-gate (CHART.md). Each fork's Taken section follows verbatim.

Exclusions: from selector-lock only Taken 3 (stage line names exit code or terminating signal) belongs here. No change to fast, core or rest lane membership (cheap-checks owns fast membership). No akrogon change.

### Fork: fail-fast (issues/chart/merge-gate/forks/fail-fast.md)

#### Taken
2026-10-10, operator: "1a | 2a |"

1. 1a: the merge run stops after fast when fast is red. Drop the outer `--no-exit-on-error` on `framework:verify` (package.json:165); fast, core and both rest lanes keep it, so every failure inside a stage is listed. The run prints each stage's wall time on exit, red or green, and states that core did not run when fast is red. The root-state guard still wraps the whole run and fails on sentinel change after a red child. verify-aliases.test.ts (:253-281, :340-356) is updated in the same leaf to assert the outer step stops after a red fast and that a green fast reaches every core lane. Done-criteria: a planted fast failure exits non-zero without starting core; a planted core failure after green fast exits non-zero with every core lane run. verify-gate reporting-main-run 1a "one run shows every failing step" now applies within a stage. Foreclosed: 1b first-failure cancellation inside core (no clean Bun mechanism, stray child seen in B's probe), 1c status quo.
2. 2a: one merge entry, `framework:verify`. Seats reproduce fast failures with their own checks; a core failure hidden behind a red fast shows at the next merge run. No repair-time full run, no akrogon change. Foreclosed: 2b separate merge entry plus mandatory full diagnostic on the failed stack.
3. Added by selector-lock 3a, 2026-10-10: the per-stage line names each stage's exit code or terminating signal.

### Fork: selector-lock (issues/chart/merge-gate/forks/selector-lock.md)

#### Taken
2026-10-10, operator: "1a, 2a, 3a"

1. 1a: new check `selected` in issues/config.yaml: `": \"${AKROGON_BASE:?AKROGON_BASE is required}\" && bun run test:changed"`. checks become test_changed (guard + framework:verify:cheap), selftest, selected; merge_covers: [test_changed, selftest, selected]. Workers keep only test_changed. A runs every check at implement end and check.fix; B runs them after repairs or on a concern (akrogon implement-issue SKILL.md:41,55; check-issue :61,87). The selector stays the area-selection 1a mechanism: candidates are framework:verify leaves outside fast (run-test-changed.ts:44-48), unowned registered scripts fail (:155-160), every failure collected. It prints the selected scripts and the changed paths that caused them. An empty changed set selects nothing. Paths under issues/ and learnings/ are not changes for selection (the same exclusion akrogon's reuse rule uses, merge-issue SKILL.md:47). The load-flakes 4a Bun assert is the first step of framework:verify:cheap, so it stays outside the selectable set and runs on every check. The issues/config.yaml edit is a door step on main after the leaf merges. Foreclosed: 1b selection inside test_changed, 1c off.
2. 2a: area-selection 2a stays: a changed path outside every owned folder selects every script. When the selection equals every candidate, run-test-changed runs `bun run framework:verify:core` (parallel lanes) instead of the sequential list (:178). This full-core run at a seat is the sanctioned exception to "seats do not run framework:verify early" (INTAKE.md:201). New tests in run-test-changed.test.ts: select-all runs the core alias; an empty set selects nothing; issues/ and learnings/ paths select nothing; the real package scripts have no unowned candidate. Existing tests stay (:116,143,172,182). Done-criteria: one recorded select-all run and one owned-folder run, each with wall time. Foreclosed: 2b no select-all.
3. 3a: added to fail-fast 1a: the per-stage line printed on exit names each stage's exit code or terminating signal. Fog SIGTERM removed. Fog node_modules removed: akrogon runs `bun install --frozen-lockfile` before every check and merge check (akrogon config.ts:256-268, issues/config.yaml:4 since b2a54c474), and the 16 missing-install reds are dated 10-03 to 10-05 (C).

### Carried locks (verify-speed, issues/chart/verify-speed/forks/verify-shape.md)
- Round 3 1a: no dependency map or selector at merge; every merge runs the full verify.
- Round 3: every failure shown, non-zero exit, root-state guard kept.
- Round 4 2a: per-run time recorded with no ceiling.

## Standing design
/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: no auth, secrets, backend mutations or outside calls are involved. Each done-criterion is proven by the cheapest test at the real boundary (package script exit codes, CLI runs with fixture scripts). A bug fix shows its test red before and green after; new behavior shows one deliberate break turning its test red. Load-flakes 5a governs flake repairs: either the failure reproduced then passing, or the failing path removed (path:line) plus a test showing the replacement gives the same results; both end with one full parallel framework:verify recording Bun revision and /proc/loadavg plus /proc/pressure totals, recorded in the implementation report as evidence, not as a done-criterion.

## Leaf architecture
Owned: package.json `framework:verify` script, any small wrapper that times stages and prints the stage line (inside or beside run-with-root-state-guard.ts), verify-aliases.test.ts assertions for the outer step (:253-281, :340-356). Shape constraint (C): fast and core must stay inside `bun run ...` segments of the framework:verify body, because contracts-verify.ts:889-894 follows only `bun run` tokens and feeds verify-aliases.test.ts:254-256, collectFrameworkVerifyEvidence (contracts-verify.ts:907) and the selector candidates (run-test-changed.ts:44-47). Example: the guard receives `bun run framework:verify:fast` and `bun run framework:verify:core` as separate segments. A body like `bun <wrapper>.ts framework:verify:fast ...` is refused unless this leaf also updates all three traversals. The recorded kills hit the whole tree (`script "framework:verify" was terminated by signal SIGTERM`), and the guard re-raises the child's signal (run-with-root-state-guard.ts:79-81), so the timing code traps SIGTERM and SIGINT itself. Use fixture package scripts for the planted-failure proofs; do not run the real core to prove stopping. (B,C) `--parallel` without `--no-exit-on-error` is not used anywhere (no cancellation inside core). Not owned: fast/core membership (cheap-checks), issues/config.yaml.
