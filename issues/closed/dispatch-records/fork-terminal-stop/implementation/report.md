## Changes

- `hook-state-core.ts`: `agent_lifecycle` ledger types (launched_agents, launched_shells, first handback, ordered start/stop events) and `dispatch.suspended_stop`; `preserveStrictOwnedState` preserves both.
- `hook-state-tracking.ts`: `recordAgentLaunch` / `recordShellLaunch` / `recordHandback` / `recordAgentStart`, `evaluateAgentStop` + `recordAgentStop` (evaluate inside the same mutation), `noStartAfterStop`, `recordSuspendedStop`, `pruneAgentLifecycle`, extended `PendingSkillStop` fields.
- `lifecycle-posttool.ts` (new): observational PostToolUse hook matching `Agent|Bash|SubagentHandback`, feeding the ledger; `subagentstart-lifecycle.ts` (new): records resume events; both registered in `settings.json`.
- `subagentstop-skill.ts`: every correlated stop is evaluated before dispatch resolution; bound dispatch + suspended → `recordSuspendedStop` (record stays open); bound + terminal → `waitForForkComplete` + `completeDispatch` with `terminalEvidence` = ledger handback message else `last_assistant_message`; unbound → held with the stored verdict.
- `posttool-skill.ts` drain: completes a held stop only when its stored verdict is terminal and no later start superseded it; otherwise `recordSuspendedStop`.
- `effort-evidence.ts`: completeness = last attributed entry is the successful SubagentHandback `tool_result` (toolEndsTurn) or assistant text equal to the stop's `last_assistant_message`; `stop_reason` no longer read; `ForkObservationInput`/`waitForForkComplete` take `lastAssistantMessage` (TaskStop and reconcile pass `null`).
- Legacy fork fixtures gained the handback tail or the recorded last message per the changed completeness criterion; assistant-entry count assertions follow.

## Evidence

- `bun test ./.claude/hooks/tests/fork-terminal-stop.test.ts` — 12/12 pass (`implementation/check-forkstop-plan-tests-*.log`); recorded p6/p10/p11/p12 sequences replay to the expected suspension/completion profile.
- `bun .claude/hooks/scripts/run-with-checkout-guard.ts -- -- bun test --isolate --parallel=8 ./.claude/hooks/tests` — 3809 pass, 1 fail (`implementation/check-hooks-selftest-*.log`): `bun-runtime-pin` asserts the local Bun revision; machine runs `c6da4a4d`, suite pins `620b50f6a` — environment drift, unrelated to this change.
- `akrogon verify` — green at `790930640` (`implementation/check-cheap-1792268380400-3050680.log`).
- `bun run hooks:typecheck` — clean.

## Observability

- `dispatch.suspended_stop` on the SkillDispatch record: timestamp, stop fields, every failed condition; kept after completion as the last suspension the record saw.
- `agent_lifecycle` entries in `.spec/orchestrator/.hook-state.json`: launches, first handback (id + message), ordered start/stop events with verdicts.
- Fork evidence: `unverified` with `missing-transcript`/`no-assistant-entries`/`unattributed-entries`/`incomplete-transcript`; `hook-log.jsonl` captures subagentstop/SubagentStart/raw_posttool events; `captureHookStdin('lifecycle'|'subagentstart')` under `TAMDOMA_CAPTURE_HOOK_STDIN=1`.
- `verify` receipts: `implementation/check-*.log`.

## Known behavior changes and limits

- A bound suspended stop now writes `suspended_stop` and returns; record stays open until a later terminal stop or receipt drain. Stops arriving for unbound agents are held as before, now carrying the stored verdict.
- Evidence for older transcripts (no handback tail, no `last_assistant_message`) stays `unverified` under `incomplete-transcript` — matches completion-replay's legacy rule.
- `git stash` collided with a sibling leaf's stash mid-implementation (shared object store across worktrees); sibling stash restored via `git stash store`, no work lost on either side.
- No doc affected beyond the `hooks/AREA.md` ledger bullet; `orchestrator.md` does not name this machinery.
