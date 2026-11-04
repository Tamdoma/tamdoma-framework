# Implementation report: suspended-stop-supersede

## What landed

`rejudgeLatestWorkerStop` in `.claude/hooks/scripts/recheck-completion.ts` now trusts a stored `outcome: 'terminal'` on the worker's last ledger stop: after `noStartAfterStop`, it returns terminal evidence (`entry.handback?.message ?? latestStop.message ?? suspended_stop.last_assistant_message`) with `recovered: []` and never calls `evaluateAgentStopBefore`. A stop stored `suspended` keeps the existing re-judge under the frozen `suspended_stop.background_tasks` snapshot (D1/D2). Stop selection is ledger position only — `findLastIndex` + index check — so an equal-`at` terminal stop supersedes (D3). Header and function comments updated (D4). `replaySuspended` needed no plumbing change: it already routes `rejudge.terminal.evidence` into `completeDispatchResult` (D5, answers the design's open question).

## Changed files and why

- `.claude/hooks/scripts/recheck-completion.ts` — terminal-trust branch + doc comments (the fix, fc5a3a56a).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — three seeded cases (b4896f2f9); one expectation correction (8bd243d3b): the completed record is deleted when the phase moves, so the equal-at case asserts `state.md` phase `a2` like C1. Corrected under the one-correction rule with `Test-Change:` trailer.

## Commits

- `b4896f2f90` test(suspended-stop-supersede): seed #514 replay cases before the terminal-trust fix (Test-Change trailer).
- `8bd243d3be` test(suspended-stop-supersede): read the phase move as equal-at completion (Test-Change trailer; one wrong expectation in a planned test — `dispatches()[key]` is undefined after the exit-0 completion because an advance deletes the departed phase's records).
- `fc5a3a56ac` fix(suspended-stop-supersede): trust a stored terminal stop over the frozen suspended snapshot.

## Criterion proofs (all on head fc5a3a56a)

| Criterion | Command | Run-check | Result |
|---|---|---|---|
| 1 (terminal supersedes; advance stops reporting worker running) | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "terminal stop after a suspended"` | `check c1-final: 0 implementation/check-c1-final-1793515825800-646819.log` | exit 0: recheck prints `completed`, phase → a2, `advance --from a1` has no `still running` |
| 2 (start after terminal refuses) | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "start after a terminal"` | `check c2-final: 0 implementation/check-c2-final-1793515825980-646916.log` | exit 0: refused `worker agent-replay-t2 still running` |
| 3 (last stop suspended + running shells refuses) | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "running shell stays unresolved"` | `check c3-final: 0 implementation/check-c3-final-1793515826156-647043.log` | exit 0: `unresolved` naming `shell-9` (pre-existing test proves the criterion) |
| 4 (equal-`at` terminal supersedes) | `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "equal-at terminal"` | `check c4-final: 0 implementation/check-c4-final-1793515826335-647134.log` | exit 0: `completed`, phase → a2 |

Regression: `check phase-advance-replays-full-v2: 0 implementation/check-phase-advance-replays-full-v2-1793515841571-647285.log` (45 pass) and `check pruned-child-replay: 0 implementation/check-pruned-child-replay-1793515844129-650149.log` (12 pass) — the sibling suspended/fork/deferred replay paths still hold.

Red-first (plan.synthesis, before product code): `check c1-terminal-supersede-red: 1` and `check c4-equal-at-red: 1` — refusal `unresolved: background shell sh-a still running; background shell sh-b still running` verified against the identical seed. T2–T4 violation reds recorded in plan.md.

## Refresh

No move needed: branch already on `origin/main` (`9699844869`) at refresh; verified before the fix commit and again before proof reruns.

## verify

`akrogon verify` on `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`: **green**.

## Limitations

None. Every criterion proven on the committed head.
