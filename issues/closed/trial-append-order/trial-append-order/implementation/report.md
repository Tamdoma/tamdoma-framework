# Implementation report: trial-append-order

## Base and head

- Base (AKROGON_BASE): `6a8e5a85b1857af3478ec38929567ba221ee7be7` (origin/main)
- Head: `4a579e31bf1518e7e51631661a5745365ff64a89`
- Refresh: `git fetch origin` + `git rebase origin/main` — branch already up to date, no moves.
- Mode: serial-solo (one remaining unit), no workers.

## Changed files and reasons

- `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` (4a579e31b): `collectAttempts` now builds a first-line index per `tool_use_id` over the already-read `guardLines` and sorts captures by it (D1, D5). Captures with no guard line sort after guarded calls by file name and report `no-guard-line` in `incomplete` (D2); `IncompleteEvidence.reason` gains `'no-guard-line'`. `Attempt.at` keeps the capture mtime (D3). Header comment updated to name guard-log order.
- `.claude/hooks/tests/satellite-trial-ledger.test.ts` (842c1a2ab, committed in plan.synthesis): new case for tied and inverted capture mtimes, `guardLine` helper, and guard lines in the four tests asserting `incomplete` or call order (D7). `Test-Change` trailer on the commit.

## Commands run

- `akrogon run-check --name 'criterion-2-3-ledger-order' -- bun test ./.claude/hooks/tests/satellite-trial-ledger.test.ts` → `check criterion-2-3-ledger-order: 0`, log `implementation/check-criterion-2-3-ledger-order-1792696186519-2357296.log` (14 pass, head 4a579e31b).
- `akrogon run-check --name 'criterion-1-repair-answers-gate' -- bun test ./.claude/hooks/tests/satellite-trial-cases.test.ts` → `check criterion-1-repair-answers-gate: 0`, log `implementation/check-criterion-1-repair-answers-gate-1792696189442-2357578.log` (10 pass, head 4a579e31b).
- `akrogon verify` → `verify leaf 4a579e31bf1518e7e51631661a5745365ff64a89: green`, log `implementation/check-cheap-1792696227202-2358268.log`.
- Setup: `flock <git-path>/akrogon-install.lock bun install --frozen-lockfile --backend=copyfile` ran once before checks (worktree had no node_modules).

## Done-criteria

- DC1 (repair keeps its failed gate run after a repairs.json rerun; one round): proven by `a repair dispatched from the first gate run answers it after a gate rerun overwrites the shared repairs.json`, green on head 4a579e31b. Pre-existing test, timing-sensitive red on base (recorded in plan.md).
- DC2 (guard-log order on tied and inverted mtimes): proven by `attempts order by guard-log position on tied and inverted capture mtimes, keeping each capture mtime as at`, shown red on base in plan.synthesis, green on head.
- DC3 (no mtime ordering; `at` keeps capture mtime): same test — the inverted-mtime case cannot pass under mtime ordering, and `at` assertions pin each capture mtime. Green on head.

## Known limitations / unverified

- None. No docs outside the touched file describe `collectAttempts` ordering; the plan names no doc updates.
- No wall-time-sized commands were run; all proofs are seconds.
