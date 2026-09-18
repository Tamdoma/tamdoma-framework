# Implementation report: subagent-stop-completion

Base: `3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65` (AKROGON_BASE)
Head: `b6409209f` on branch `subagent-stop-completion` (worktree `issues/worktrees/subagent-stop-completion`)

Three sequential workers (brief-1 tests red, brief-2 hooks green, brief-3 notice/deadline); B reviewed diffs, regenerated checksums last, ran the full suite, committed.

## Changed files and reasons

- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch`/`PendingSkillStop` types, `HookStateData` fields, `preserveStrictOwnedState` additions so legacy `writeHookState` cannot erase the new records.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `openDeclaredOutputWindow` writes window + dispatch atomically; new strict helpers `bindDispatchAgent`, `claimDispatch`, `finalizeDispatch`, `recordDispatchFailure`, `resolveDispatchBy{WindowKey,Agent,ToolUse}`, `holdPendingStop`, `drainPendingStop`, TTL prunes.
- `.claude/hooks/infrastructure/hook-state.ts` — facade exports.
- `.claude/hooks/pretool/declared-output-window.ts`, `pretool-skill.ts` — dispatch identity (`session_id`, `tool_use_id`, skill, log_path) recorded at window open.
- `.claude/hooks/posttool/skill-completion.ts` (new) — `completeDispatch`: claim-first idempotency, window close, verbatim terminal block, `completed_at` + queued `notice_line` for agent-bound completions. Slot-release hook point for slot-pool-dispatch.
- `.claude/hooks/posttool/posttool-skill.ts` — forked-receipt branch (`{status:"forked", background:true, agentId}`) binds agent, drains held stop, skips terminal path; sync path calls `completeDispatch`.
- `.claude/hooks/posttool/subagentstop-skill.ts` (new) — resolves `(session_id, agent_id)` → `completeDispatch` with `last_assistant_message` as terminal evidence; unbound stops held with TTL prune; always exit 0.
- `.claude/hooks/posttool/posttool-failure-skill.ts` (new) — `PostToolUseFailure` matcher `Skill`; pre-agent failure completes with veto evidence; bound-agent failure records `failure_evidence` and defers to the stop.
- `.claude/settings.json` — `SubagentStop` and `PostToolUseFailure` registrations.
- `.claude/hooks/userprompt/userprompt-controls.ts` — `drainCompletionNotices` at top of `dispatchPrompt` (one line per completed run, clears `notice_pending`); task-notification path dedups against the queued notice.
- `.claude/workflow/orchestrator/parallel.md` — `round_started_at`, per-batch `task` identity, 45-minute round deadline below the 60-minute window TTL, TaskStop stragglers, units left pending, no TTL renewal.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` (new) — 11 spawn-level cases (2a-2i, 3a-3b).
- `.claude/hooks/tests/hook-syntax.test.ts` — new entry files registered in `CRITICAL_HOOKS`/`ENTRYPOINT_HOOKS`.
- `.claude/hooks/tests/{verification-gates,phase-actor,frontmatter-fence-closure}.test.ts` — source-text assertions repointed `posttool-skill.ts` → `skill-completion.ts` (file path only; asserted strings unchanged, required by the mandated extraction).
- `.claude/hooks/checksums.json` — regenerated last.

## Commands run

- `bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — red at brief-1 (8 fail / 1 pass), green after brief-2 (11 pass).
- `bun run hooks:selftest` — `1454 pass, 0 fail` across 100 files.
- `bun run hooks:parity` — `13 pass, 0 fail`.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warns only).
- `bun run hooks:typecheck` — clean.
- `bun .claude/hooks/scripts/generate-checksums.ts` — 216 checksums written.

Worker reports: `.temp/brief-1-report.md`, `.temp/brief-2-report.md`, `.temp/brief-3-report.md` (worktree, gitignored).

## Repair round 1 (review F1-F3)

Commits: `b6409209f` (before) → repair head below.

- F1 live run performed in a scratch consumer (`claude` 2.1.276): run-a reversed order (`-p` receipt has no `background` — bug found and fixed: `asForkedReceipt` accepts `status:"forked"` with `background` optional), run-a2 interactive normal order, run-b launch failure fires `PostToolUseFailure` verbatim, run-c measured TaskStop firing no SubagentStop, run-d proves the new `PostToolUse` matcher `TaskStop` hook (`posttool-taskstop-skill.ts`) completes the stopped dispatch. Artifacts: `implementation/live-run/` (payloads + `live-run.md`); real payloads replayed as fixtures under `.claude/hooks/tests/fixtures/subagent-stop-completion/`.
- New: `captureHookStdin` env-gated capture (`TAMDOMA_CAPTURE_HOOK_STDIN=1`) wired into the Skill hooks; `resolveDispatchByTaskId` (session-scoped, no foreign-session fallback); `notice_emitted` marker (F3); `session_id` fallback for held-stop drain (F2); settings.json `TaskStop` matcher; parallel.md deadline-step line.
- Re-verified: selftest 1462 pass / 0 fail; parity 13/0; contracts ok; typecheck clean; checksums regenerated last (217 files).

## Known limitations

- Plan's open limitation stands: a worker still running past its 60-minute window is blocked mid-write; its late SubagentStop finds the dispatch pruned and completes nothing. TTL stays the crash backstop; the 45-minute round deadline exists to stop workers first.
- Brief-3: a `<task-notification>` arriving before the worker's SubagentStop can double-emit the completion line (notification emits, then the queued notice drains). Normal order is stop-first; bounded, documented in the worker report.
- TaskStop `tool_input.task_id` is an unreliable model label; the hook matches on `tool_response` identity (measured run-d).

## Unverified criteria

- None blocking: criteria 6 and 7 now carry live-run evidence (`implementation/live-run/`). Criterion 8's operator line is verified at spawn level (3a/3b) plus the queued-notice drain; a real-session observation of the drained line was not separately captured.
