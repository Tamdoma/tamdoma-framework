# Implementation report: ended-child-terminal

## What changed

Serial-solo run (every wave holds one unit per `plan.md`).

- `.claude/hooks/infrastructure/hook-state-core.ts` — `RecoveredChildProof.terminal` gains `'failed-terminal'`; comment updated (commit `77d7261e9`).
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` consults the child judge for every launched child the ledger cannot prove terminal (absent entry, or retained without a terminal latest stop before `beforeAt`), passing the child's recorded events; a retained terminal stop still short-circuits on the ledger alone; no judge → identical behavior. Judge renamed `absentChildJudge` → `childJudge`, `judgedAbsent` → `judgedChildren`; signature gains `childEventsBefore: AgentLifecycleEvent[]` (`77d7261e9`).
- `.claude/hooks/infrastructure/effort-evidence.ts` — `WorkerTerminal.shape` gains `'ended'`: last attributed assistant entry with non-null `stop_reason` outside `end_turn`/`tool_use`/`pause_turn` and no `tool_use` block. Worker evidence unchanged: `handbackMessage` stays unset for `ended` so `legacyTerminalEvidence` keeps refusing; Bash-launch closing keeps using `terminal.index` (`77d7261e9`).
- `.claude/hooks/scripts/recheck-completion.ts` — `proveAbsentChildTerminal` gains `childEvents`, extends the ending refusal to name the harness-ended reply, skips the offered-obligation for `ended` (owes no handback), adds the order reconcile (a recorded `start` after the offered ending refuses `transcript ending predates a recorded start before the worker stop`), and maps `ended` → `failed-terminal` on the proof; `rejudgeLatestWorkerStop` forwards the events; header comment updated (`77d7261e9`).
- `.claude/hooks/tests/pruned-child-replay.test.ts` — criterion tests committed at planning (`8d56bfb9f`, `Test-Change` trailer): new `ended` variants + `retained`/`extraEvents` seeding, `ended-c1`/`c2`/`c3`/`c5`/`c4` cases, retargeted shape-refusal rows, criterion-3 retained child now asserts the reconcile reason.

## Commands and results

- Red at planning: `check ended-child: 1 implementation/check-ended-child-1793227744930-1662674.log` — all `ended-cN` cases and the four retargeted rows fail at base; retained rows refuse `background child aChildPruned01 not yet terminal` (the #466 block).
- Planning breaks (discarded): `check break-ended-guard: 1 implementation/check-break-ended-guard-1793227809139-1688896.log` — an unguarded `ended` branch completes all four absent excluded-ending rows (`status=0`), `ended-late` still blocks; `check break-ended-stamp: 1 implementation/check-break-ended-stamp-1793227824195-1692724.log` — dropping the stamp bound completes `absent ended-late`.
- After implementation: `check ended-child: 0 implementation/check-ended-child-1793227961674-1792612.log` — 12/12 pass on the committed head.
- Live-path regression: `check fts: 0 implementation/check-fts-1793227982552-1793530.log` — 25/25 pass; live SubagentStop supplies no judge.
- Implementation breaks (reverted, re-verified green): `check impl-break-retained: 1 implementation/check-impl-break-retained-1793227943192-1780466.log` — judge consulted only for absent children turns every retained row red; `check impl-break-reconcile: 1 implementation/check-impl-break-reconcile-1793227951778-1790344.log` — dropping the start-after-ending reconcile turns `ended-c5` and `criterion 3` red.
- `bun run hooks:typecheck` — clean.
- `akrogon verify` — `verify leaf 77d7261e945d0298b68981378e73b1d9815b927f: green` (receipt `ab6e43cb-68db-4a49-b3f7-047646f1b29b`), ~2 min wall time.

## Refresh

- Prior base `4ebf0a257`, prior head `b0e2f99e5`; rebased onto `origin/main` `a61f027e0` (new head `8d56bfb9f`), no conflicts. Implementation commit `77d7261e9` on top.

## Criterion map

| Brief | Proof | Result |
|---|---|---|
| 1 (retained `stop_sequence` ending completes) | `ended-c1`, all three replay routes, asserts `completed` + proof `failed-terminal` | green; red at base as `not yet terminal` |
| 2 (same, no ledger entry) | `ended-c2` | green |
| 3 (excluded endings / tool_use / late stamp block) | `ended-c3` matrix, retained + absent | green; planning breaks confirm each row fails on its violation |
| 5 (recorded start after the ending keeps blocking) | `ended-c5` (`ended` + `ok` shapes) and retargeted `criterion 3` | green |
| 4 (retained offered `end_turn` without handback blocks) | `ended-c4` asserts `was offered and has no successful handback` | green |

## Limitations

- The exact host entry the harness writes for a killed child is unproven beyond the #466 report; the fixture is hand-written (`stop_sequence` + thrash text) and the rule deliberately covers every non-excluded `stop_reason`, not the reported one alone (locked design).
- Pruned children with open background Agent launches still cannot recover (pre-existing, unchanged).
- No credentials involved; no `Missing:` env lines.
