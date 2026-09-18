# Plan: subagent-stop-completion

Give every Skill dispatch a durable record beside its declared-output window, bind the forked receipt's `agentId` to it, and complete the dispatch from the worker's own SubagentStop (or a pre-agent launch failure) through one claimed, idempotent completion path shared with the synchronous return. Synchronous returns keep today's terminal path byte-for-byte in behavior.

## Read first

- `.claude/hooks/pretool/pretool-skill.ts` — window open at :117-118; `sessionId` already destructured at :29; `tool_use_id` available on `stdinResult.data.raw`.
- `.claude/hooks/pretool/declared-output-window.ts` — `openDeclaredOutputAuthority` → `openDeclaredOutputWindow`; the dispatch record lands in the same strict mutation as the window.
- `.claude/hooks/posttool/posttool-skill.ts` — receipt branch inserted before `closeSkillDeclaredOutputWindow(argsPath)` at :489; terminal block :489-516 extracts into `completeDispatch`; `hookData.raw.tool_response` carries the receipt; `drainAndExitAllow` at :455.
- `.claude/hooks/posttool/posttool-core.ts` — `processProgression`, `analyzeToolOutput`, `evaluateVerificationDisposition` are the shared gates/HALT/progression the completion path calls.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — strict-mutation helper pattern (:24-45) for the new dispatch/pending-stop helpers; `DECLARED_OUTPUT_WINDOW_TTL_MS` (:20) is the prune bound and crash backstop.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `HookStateData` extension point; `mutateHookStateStrict` is the only write path for the new records.
- `.claude/hooks/infrastructure/hook-state.ts` — facade; new helpers export through it.
- `.claude/hooks/infrastructure/hook-logger.ts` — `readHookStdinJson` tolerates missing `tool_name`/`tool_input` (SubagentStop payloads have neither); `raw` carries `agent_id`, `agent_transcript_path`, `last_assistant_message`.
- `.claude/hooks/userprompt/userprompt-controls.ts:184-218` — `batchCompletionLine`/`handleTaskNotification`; the queued-notice drain hangs at the top of `dispatchPrompt`.
- `.claude/settings.json` — `SubagentStop` (no matcher) and `PostToolUseFailure` (matcher `Skill`) registrations.
- `.claude/workflow/orchestrator/parallel.md` — Round Dispatch Protocol steps 4-6 and the `parallel_execution` state block take the deadline and task identity.
- `.claude/hooks/tests/declared-output-window.test.ts` — temp-root spawn-harness pattern the new test file copies.
- `.claude/hooks/tests/hook-syntax.test.ts` — `CRITICAL_HOOKS` (:24) and `ENTRYPOINT_HOOKS` (:167) registration for the two new entry files.
- `.claude/hooks/scripts/generate-checksums.ts` — checksum regeneration; must be the last write to the hook tree (LESSONS 2026-09-13).
- `issues/chart/skill-fork-lifecycle/forks/batch-concurrency.md` — measured receipt shape `{status:"forked", agentId, background:true}` and SubagentStop payload facts.
- `learnings/LESSONS.md` — checksum-last and leaf-artifacts-in-registered-checkout lessons.

## Interfaces

```ts
// hook-state-core.ts — HookStateData additions
skill_dispatches?: Record<string, SkillDispatch>;      // keyed by normalized handoff path = window key
pending_skill_stops?: Record<string, PendingSkillStop>; // keyed `${session_id}:${agent_id}`

interface SkillDispatch {
  session_id: string;
  tool_use_id?: string;
  skill: string;            // canonical invoked name; slot→worker mapping is slot-pool-dispatch's
  handoff_path: string;
  log_path: string;         // handoff.outputs.log_path, the expected log
  window_key: string;
  agent_id?: string;
  task_id?: string;
  opened_at: number;
  claimed_at?: number;      // completion claim — idempotency guard
  completed_at?: number;
  failure_evidence?: string; // PostToolUseFailure text recorded while an agent is bound
  notice_pending?: boolean;
  notice_line?: string;
}

interface PendingSkillStop {
  session_id: string;
  agent_id: string;
  received_at: number;
  last_assistant_message?: string; // terminal evidence; veto only, never success authority
}

// posttool/skill-completion.ts
completeDispatch(
  dispatch: SkillDispatch | null,
  ctx: {
    skillName: string;
    argsPath: string;        // handoff path; '' for no-handoff sync returns
    handoff: ParsedHandoff | null;
    toolOutput?: string;     // sync path
    terminalEvidence?: string; // stop/failure path — feeds the same HALT/failed veto slot
  }
): void;
```

`completeDispatch` is also the single hook point where slot-pool-dispatch releases slot occupancy; this leaf exposes it, the sibling fills it.

## Decisions

- D1 — Dispatch record, atomic with the window. `openDeclaredOutputAuthority` gains `{sessionId, toolUseId, skillName}`; `openDeclaredOutputWindow` writes `active_declared_output_windows[key]` and `skill_dispatches[key]` in one `mutateHookStateStrict`, so a window never exists without its dispatch. `pretool-skill.ts:117` passes `sessionId` (in scope) and `stdinResult.data.raw.tool_use_id`. Criterion 1.
- D2 — Forked-receipt branch in `posttool-skill.ts` before :489. Parse `hookData.raw.tool_response` as an object; on `{status:"forked", background:true, agentId:<string>}`: `bindDispatchAgent(windowKey, {agent_id, task_id, session_id})` in one strict mutation (creates the record if the pretool write is missing — self-heal, never closes the window), drain `pending_skill_stops["${session_id}:${agent_id}"]`, run `completeDispatch` immediately if a stop was held, then `drainAndExitAllow()`. No window close, gates, progression, pending-log, or HALT record on this path. Every other receipt shape falls through to the existing terminal path unchanged. Criterion 2.
- D3 — `completeDispatch` in new `posttool/skill-completion.ts`, extracted verbatim from :489-516 plus the claim. Order: (1) if `dispatch` present, strict-mutation claim — set `claimed_at` iff unset, else return (idempotent); (2) close the window by `window_key`; (3) today's terminal logic unchanged — resolve log, killed-run clearing, pending-log record, residue/HALT/failed veto (from `toolOutput` or `terminalEvidence`), verification gates, `processVerifiedSkillCompletion`, `recordSkillHalt`; (4) finalize `completed_at`, and for background completions set `notice_pending`/`notice_line`. The sync path resolves the record by normalized `argsPath` (null for no-handoff skills — no claim needed, a sync return cannot be duplicated) and calls the same function. Criteria 2, 4, 5.
- D4 — `posttool/subagentstop-skill.ts`, registered under `SubagentStop` (no matcher). Tolerant stdin read; `session_id`/`agent_id` from `raw`; either missing → exit 0. A dispatch matching both → `completeDispatch(record, {skillName: record.skill, argsPath: record.handoff_path, handoff: parseHandoffFile(record.handoff_path), terminalEvidence: raw.last_assistant_message})`. No bound dispatch → hold `pending_skill_stops` and prune entries older than TTL in the same mutation. Always exit 0 — observational, never blocks a stop. A foreign agent id never binds; its held stop expires. Criteria 3, 4.
- D5 — `posttool/posttool-failure-skill.ts`, registered under `PostToolUseFailure` matcher `Skill`. Resolve the dispatch by `raw.tool_use_id`, else by normalized `tool_input.args` window key. No `agent_id` bound → `completeDispatch` with `terminalEvidence` = the failure text (veto → non-success, window closed, no progression). `agent_id` bound → record `failure_evidence` on the dispatch and defer to SubagentStop, which still owns completion. Unknown dispatch → exit 0. Criterion 6; if the live run shows a different failure event name/payload, wire the measured equivalent — the criterion allows it.
- D6 — Idempotency and pruning. The claim lives inside the same strict mutation that reads the record; a duplicated stop or post-interruption re-run finds `claimed_at` set and no-ops. `pending_skill_stops` prunes at `received_at + DECLARED_OUTPUT_WINDOW_TTL_MS`; `skill_dispatches` prunes at `opened_at + TTL` unclaimed or `completed_at + TTL` claimed, inside whichever strict mutation already touches the maps. Session-keyed records only — no sweep of foreign records (two sessions share the state file). Criterion 4.
- D7 — Round deadline in `parallel.md`. `parallel_execution` gains `round_started_at` (ISO) and per-batch `task` (host task identity from the forked receipt). New protocol rule: deadline = `round_started_at + 45m`, below the 60m window TTL; past it the orchestrator admits no new batch, issues TaskStop for each running batch's recorded task identity, leaves unfinished units `pending` for the next round. No TTL renewal — it stays the crash backstop. Criterion 7.
- D8 — Operator line via queued notice, deduplicated against task-notifications. `completeDispatch` sets `notice_pending` + `notice_line` (`Batch <label> complete — log: <path>`, the existing `batchCompletionLine` format) on background completions. `userprompt-controls.ts` drains `notice_pending` dispatches for the prompt's `session_id` at the top of `dispatchPrompt`, emits via `writeHookSpecificOutput`, clears the flag; `handleTaskNotification` stays, and when it fires for a dispatch's `log_path` it clears `notice_pending` instead — first emitter wins, exactly one line per run. Criterion 8.
- D9 — Tests in new `.claude/hooks/tests/subagent-stop-completion.test.ts` on the temp-root spawn pattern: forked receipt keeps window open; stop closes only its own window while a sibling keeps writing; reversed order (stop → receipt → completion); duplicated stop no-op; stop without log → non-success, no progression; partial/residue log plus HALT evidence → veto; failed-unit log → veto; pre-agent launch failure → window closed; synchronous path unchanged (existing declared-output-window suite stays green). Register both new entry files in `CRITICAL_HOOKS` and `ENTRYPOINT_HOOKS`. Criterion 9.
- D10 — `bun .claude/hooks/scripts/generate-checksums.ts` is the final write to the hook tree before commit.

## Note for review

Design cites `posttool-skill.ts:489` and `:493-516`; current anchors are :489 (window close) and :492-516 (terminal block) — cosmetic drift, no conflict. Design's "(or the repo's naming for a SubagentStop entry)" resolves to two entry files (D4, D5) sharing `skill-completion.ts`, matching the one-file-per-event convention.

## Implementation notes

- 2026-09-18 — `preserveStrictOwnedState` (`hook-state-core.ts`) preserves only `active_declared_output_windows` across a legacy `writeHookState`; `skill_dispatches` and `pending_skill_stops` must be added there or a stale legacy writer erases them (refines D1, D6).
- 2026-09-18 — `PostToolUseFailure` payload shape is unverified in this repo; the failure hook resolves the dispatch by `raw.tool_use_id` first, then by normalized `tool_input.args` window key, and the live run confirms the event name (refines D5).
- 2026-09-18 — `tool_use_id` may be absent from PreToolUse stdin; the dispatch record stores it only when present (refines D1).
- 2026-09-18 — `HookEventName` gains no members: the new hooks never call `writeHookSpecificOutput`; the operator line goes through the UserPromptSubmit drain (D8).

- 2026-09-18 — Measured on 2.1.276 (live run, `implementation/live-run/`): `PostToolUseFailure` fires verbatim on launch failure (run-b); `-p` forked receipts omit `background` (run-a) so `asForkedReceipt` accepts `status:"forked"` with `background` optional; TaskStop fires no SubagentStop (run-c), so a `PostToolUse` matcher `TaskStop` hook (`posttool-taskstop-skill.ts`) resolves the stopped task via `tool_response.task_id` and completes the dispatch — criterion 7's terminal cleanup (run-d). `tool_input.task_id` is an unreliable model label; response identity is the match key.
- 2026-09-18 — `notice_emitted` on `SkillDispatch` marks drain-path emission so `clearPendingNoticeForLog` suppresses only true duplicates (review F3); `drainPendingStop` falls back to the bound dispatch's `session_id` when PostToolUse lacks one (review F2).

## Ordered checklist

1. `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`, `PendingSkillStop`, `HookStateData` fields. Criterion: `bun run hooks:typecheck` clean.
2. `.claude/hooks/infrastructure/hook-state-tracking.ts` — extend `openDeclaredOutputWindow` (window+dispatch atomic); add `bindDispatchAgent`, `claimDispatch`, `finalizeDispatch`, `resolveDispatchByAgent`, `resolveDispatchByToolUse`, `holdPendingStop`, `drainPendingStop`, TTL prunes. Export all through `hook-state.ts`. Criterion: helpers touch only own keys; prunes bounded by TTL.
3. `.claude/hooks/pretool/declared-output-window.ts` + `pretool-skill.ts` — pass dispatch identity into `openDeclaredOutputAuthority`. Criterion: an allowed dispatch persists the record beside its window (criterion 1); a blocked dispatch persists neither.
4. `.claude/hooks/posttool/skill-completion.ts` — extract the terminal block as `completeDispatch` per D3. Criterion: no behavior change for the sync path.
5. `.claude/hooks/posttool/posttool-skill.ts` — D2 receipt branch; sync path calls `completeDispatch`. Criterion: forked receipt leaves the window open and binds `agentId`; held stop drains and completes (criteria 2, 4).
6. `.claude/hooks/posttool/subagentstop-skill.ts` — D4. Criterion: owned stop closes only its own window and runs the shared path; foreign/early stop held (criteria 3, 4).
7. `.claude/hooks/posttool/posttool-failure-skill.ts` — D5. Criterion: pre-agent failure completes with veto; bound-agent failure defers to the stop (criterion 6).
8. `.claude/settings.json` — `SubagentStop` and `PostToolUseFailure`(matcher `Skill`) entries. Criterion: `testConfiguredHookScripts` passes.
9. `.claude/hooks/userprompt/userprompt-controls.ts` — D8 notice drain. Criterion: one line per completed run (criterion 8).
10. `.claude/workflow/orchestrator/parallel.md` — D7 deadline, task identity, pending-units rule. Criterion: deadline < `DECLARED_OUTPUT_WINDOW_TTL_MS`, TaskStop step present (criterion 7).
11. `.claude/hooks/tests/subagent-stop-completion.test.ts` + `hook-syntax.test.ts` registration — D9. Criterion: criterion-9 list covered.
12. `.claude/hooks/checksums.json` — regenerate last (D10).

## Verification

- `bun run hooks:typecheck` — clean on touched files.
- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts ./.claude/hooks/tests/declared-output-window.test.ts ./.claude/hooks/tests/hook-syntax.test.ts` — pass.
- `bun run hooks:parity && bun run contracts:verify` — exit 0 (criterion 9).
- Live run in a scratch consumer (design interpretation): capture real PreToolUse, PostToolUse and SubagentStop payloads as artifacts, including one launch failure and one short-deadline TaskStop; recorded payloads become the test fixtures. No host mocks.

## Open limitation

A worker still running past its 60-minute window is blocked mid-write; its late SubagentStop finds the dispatch pruned and completes nothing — the log stays unread and the unit stays pending. The TTL remains the crash backstop; the round deadline (D7) exists to stop workers before this case.
