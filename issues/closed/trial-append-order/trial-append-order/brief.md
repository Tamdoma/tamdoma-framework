# Brief: trial-append-order

## What

`collectAttempts` in `.claude/workflow/scripts/lib/satellite-trial-ledger.ts` orders Skill attempts by the order their calls were appended to the segment guard log, not by the mtime of their `pretool-<id>.json` capture files. The guard log is the append-only record the trial's guard hook writes for every Skill call, and `collectAttempts` already reads it.

## Why

`buildLedger` links a repair to the earlier failed gate run it answers by searching only attempts that sort before it. Captures written within the same millisecond tie on mtime and then keep directory order, which is not call order, so the repair can sort before its gate and get `answers: null`. The self-test `a repair dispatched from the first gate run answers it after a gate rerun overwrites the shared repairs.json` in `.claude/hooks/tests/satellite-trial-cases.test.ts` fails on main (9 pass, 1 fail), and `bun run hooks:verify` fails on a clean checkout (#358). The archive fix the report suspected is already on main. File age is not order.

## Done-criteria

1. A repair stays linked to the failed gate run it answers after a later gate run overwrites the shared repairs envelope, and the repair round is counted once. The existing self-test named above shows it, failing on main and passing after. (A,B)
2. Attempts reach `buildLedger` in guard-log order when their captures share an mtime, and when a later call's capture has an older mtime. Shown by a ledger test that sets capture mtimes explicitly against guard-log order.
3. `collectAttempts` no longer orders attempts by capture mtime. `Attempt.at` keeps the capture mtime. (A,B)
