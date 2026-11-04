# Plan: suspended-stop-supersede

Replay for a dispatch holding `suspended_stop` must judge the worker's latest stop by ledger position. When that stop's stored outcome is `terminal` and no `start` event follows it in the entry's `events` array, the replay trusts the stored outcome and completes the dispatch. It no longer re-evaluates under the frozen `suspended_stop.background_tasks` snapshot, and no `at` comparison decides which stop counts.

## Decisions

- **D1**: `rejudgeLatestWorkerStop` in `.claude/hooks/scripts/recheck-completion.ts` gains a terminal-trust path: after `noStartAfterStop`, when `entry.events[stopIndex].outcome === 'terminal'`, it returns terminal evidence — `entry.handback?.message ?? latestStop.message ?? dispatch.suspended_stop?.last_assistant_message` and `lastMessage: latestStop.message ?? dispatch.suspended_stop?.last_assistant_message ?? null`, `recovered: []` — without calling `evaluateAgentStopBefore`. The stored outcome was computed by `recordAgentStop` from that stop's own live tasks and children (`hook-state-tracking.ts:1553-1574`, `:1597-1602`), so it already proves the shells ended.
- **D2**: A `latestStop.outcome === 'suspended'` keeps the existing path verbatim (`evaluateAgentStopBefore` with `dispatch.suspended_stop?.background_tasks` and `proveAbsentChildTerminal`). Pruned-child recovery (leaf #378/#466) and the shell-running refusal are unchanged.
- **D3**: No `at` cut anywhere in the selection: `findLastIndex` picks the last `stop` by array position and `noStartAfterStop` checks `start` events after that index. A terminal stop with `at` equal to the suspended stop's `at` still supersedes (LESSONS 2026-10-17: judge supersession by ledger order).
- **D4**: Doc comment updates only: the header of `recheck-completion.ts` and `rejudgeLatestWorkerStop`'s comment describe the trust rule; `advance-phase.ts` `runningWorker` and `stop-excluded-worker.ts` read `completed_at`/`suspended_stop` and are unchanged (design).
- **D5** (answers the design's "Open for the plan"): `replaySuspended` already reads the handback correctly — `rejudge.terminal.evidence` is `entry.handback?.message ?? latestStop.message ?? suspended_stop.last_assistant_message`, passed as `terminalEvidence` to `completeDispatchResult`, matching the live path (`recorded.handback ?? lastAssistantMessage`). No new plumbing needed.

## Read-first

- `.claude/hooks/scripts/recheck-completion.ts` — `replayKind`, `rejudgeLatestWorkerStop` (:330-365), `replaySuspended`, `proveAbsentChildTerminal`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore` (:1528), `recordAgentStop` (:1607), `noStartAfterStop` (:1626).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `AgentLifecycleEvent`/`AgentLifecycleEntry`/`SuspendedStop` (:540-603).
- `.claude/hooks/tests/phase-advance-replays.test.ts` — the suspended-replay harness (`seedSuspendedRecord`, `synthPinnedTranscript`, `runRecheck`, `advance`); existing "suspended record" tests are the before-behavior anchors.
- `.claude/workflow/scripts/advance-phase.ts` — `runningWorker` (:328).
- `learnings/history/2026-10-17-held-stop-event-order.md` — ledger-order supersession.
- `learnings/history/2026-10-05-leaf-worktree-needs-bun-install.md` — `bun install` before trusting reds (done this pass).

## Interfaces used (existing, unchanged)

- `rejudgeLatestWorkerStop(state, dispatch)` → `{ terminal: { evidence, lastMessage, recovered } } | { refused }`.
- `noStartAfterStop(state, sessionId, agentId, stopEventIndex)` — ledger-index check.
- `AgentLifecycleEvent { kind, at, outcome?, offer?, message? }`.

## Waves

Every wave holds one unit → **serial-solo**: A implements the plan itself.

### Wave 1 — U1: terminal-trust in `rejudgeLatestWorkerStop` + criterion tests

- Owns: `.claude/hooks/scripts/recheck-completion.ts` (shared re-judge + header comments), `.claude/hooks/tests/phase-advance-replays.test.ts` (new cases only).
- Shared test resource: none (each test runs in `resetAll()` + a seeded temp root).
- Prerequisites: none.
- Docs affected: none — no SKILL.md/AREA.md/doc names this behavior; `.claude/hooks/AREA.md` describes `evaluateAgentStop` for the live path only and stays accurate.

## Criterion → observation

### C1 — terminal stop after suspended completes (#514 repro)

- Test: `replay: terminal stop after a suspended stop supersedes it` in `phase-advance-replays.test.ts`. Seed: dispatch `suspended_stop` with `background_tasks` `[sh-a, sh-b] running`, ledger `[start, stop suspended (offer, message), stop terminal]`, `entry.handback` set, `launched_shells: [sh-a, sh-b]`.
- Before: recheck exits 1, `unresolved: background shell sh-a still running`. After: exit 0 `completed`, state.md phase `a2`; then `advance-phase --from a1` prints `already left` with no `(worker ... still running)`.
- Product failure caught: replay re-judging the frozen shell snapshot → eternal refusal (#514).
- Command: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "terminal stop after a suspended"` (repo root). Size: seconds.
- Rerun trigger: any change to `rejudgeLatestWorkerStop`'s terminal branch or `noStartAfterStop`.
- Condition check (D1 vs "no later start"): the trust path is placed after `noStartAfterStop`; red-case T2 violates it → C2's test fails.
- New test shown red before the change: see red log below.

### C2 — a `start` after the terminal stop still refuses

- Test: `replay: start after a terminal stop still refuses` — same seed plus `{ kind: 'start', at: stopAt + 5 }` last. `noStartAfterStop` returns false → `unresolved: worker agent-replay-t2 still running`; `completed_at` stays unset.
- Before and after: refused (guard behavior the change must not break).
- Command: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "start after a terminal"`. Size: seconds.
- Rerun trigger: reorder of the `noStartAfterStop` check in `rejudgeLatestWorkerStop`.
- Condition check: red-case T2 (trust before `noStartAfterStop`) makes this test fail — recorded below.

### C3 — last stop suspended + running shells still refuses with the shell condition

- Existing test proves it: `replay: suspended record on a running shell stays unresolved naming it` (seeded `background_tasks [shell-9] running`, ledger last stop suspended; asserts `unresolved` naming `shell-9`). Red-case T3 (trusting `latestStop.outcome` instead of `=== 'terminal'`, i.e. trusting any outcome) makes it fail — recorded below.
- Command: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "running shell stays unresolved"`. Size: seconds.

### C4 — equal-`at` terminal stop still supersedes

- Test: `replay: equal-at terminal stop supersedes by ledger order` — same seed as C1 but the terminal stop carries `at` equal to the suspended stop's `at`. Old code's `at < beforeAt` filter misses everything before it and refuses on the frozen shells; fixed code completes on ledger position.
- Product failure caught: timestamp-cut supersession (LESSONS 2026-10-17).
- Command: `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts -t "equal-at terminal"`. Size: seconds.
- Rerun trigger: any `at`-comparison introduced in the stop selection.
- Condition check: red-case T4 (trust only when `latestStop.at >` suspended `at`) makes it fail — recorded below.
- New test shown red before the change: see red log below.

## Red cases for checked conditions (temp edits, discarded before the test commit)

- **T2** (breaks C2's guard): trust-outcome return placed before `noStartAfterStop` → C2 test red.
- **T3** (breaks C3): condition reads `latestStop.outcome !== undefined` (trusts suspended too) → existing shell test red.
- **T4** (breaks C4): condition adds `&& latestStop.at > (dispatch.suspended_stop?.at ?? 0)` → C4 test red.

## Verification of this pass

- `bun test ./.claude/hooks/tests/phase-advance-replays.test.ts` — full file green at the new red cases added (each run via `akrogon run-check`).
- Tests committed on the leaf branch before product code; the commit touches an existing test file → `Test-Change:` trailer naming the file and the added cases.

## Red-first evidence

All reds observed before any product code; logs under `implementation/`.

- C1 (`terminal stop after a suspended stop`): `check c1-terminal-supersede-red: 1 implementation/check-c1-terminal-supersede-red-1793515618080-638040.log` — recheck exits 1; reproduction of its refusal reads `unresolved: background shell sh-a still running; background shell sh-b still running` (verified by direct spawn on the identical seed).
- C2 (`start after a terminal stop still refuses`): `check c2-start-after-terminal: 0 implementation/check-c2-start-after-terminal-1793515621631-638177.log` — green at base (guard already holds); red-case T2 below proves it catches the violation.
- C4 (`equal-at terminal stop`): `check c4-equal-at-red: 1 implementation/check-c4-equal-at-red-1793515621819-638259.log` — recheck exits 1 on the same shell conditions.
- T2 red case (trust before `noStartAfterStop`): `check t2-violation-red: 1 implementation/check-t2-violation-red-1793515674224-639682.log` — C2's test fails, exit 0 received where 1 expected. Discarded.
- T3 red case (trust any stored outcome): `check t3-violation-red: 1 implementation/check-t3-violation-red-1793515682316-639935.log` — existing `suspended record on a running shell` test fails. Discarded.
- T4 red case (strict `at >` cut): `check t4-violation-red: 1 implementation/check-t4-violation-red-1793515691338-640218.log` — C4's test fails. Discarded.
