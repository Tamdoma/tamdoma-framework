# Brief 5 (repair round 1, remainder): subagent-stop-completion — TaskStop completion

## 1. Goal

Close the leak your run-c measured: TaskStop on a running Skill fork fires no SubagentStop in 2.1.276, so the dispatch/window leak to TTL. Add a `PostToolUse` hook on `TaskStop` that resolves the stopped task to its dispatch and runs the existing `completeDispatch` (killed-run path: no log → cleared, claimed, window closed, no progression). Then capture the real TaskStop payload in a live run-d and replay it as a fixture. This satisfies criterion 7's "terminal cleanup observed before grant expiry."

## 2. Numbered acceptance criteria

1. New `.claude/hooks/posttool/posttool-taskstop-skill.ts`: reads stdin tolerantly; resolves the stopped task to a `skill_dispatches` record — prefer `agent_id` parsed from `tool_response` (run-c transcript showed `Successfully stopped task:a87320bf...`; confirm the real field in the run-d capture), fallback `tool_input.task_id` matched against `dispatch.task_id`/`agent_id`; on match → `completeDispatch(dispatch, {skillName: dispatch.skill, argsPath: dispatch.handoff_path, handoff: parseHandoffFile(...), terminalEvidence: 'stopped by TaskStop'})`; no match → exit 0. Always exit 0. Wire `captureHookStdin('taskstop', raw)` (the helper from brief-4).
2. `.claude/settings.json`: `PostToolUse` matcher `TaskStop` entry for the new file. `hook-syntax.test.ts`: add to `CRITICAL_HOOKS` + `ENTRYPOINT_HOOKS`.
3. `.claude/workflow/orchestrator/parallel.md`: one line in the deadline step noting the TaskStop PostToolUse hook completes the stopped dispatch through the shared path.
4. Live run-d in `.temp/live-consumer/`: repeat run-c with the new hook registered in the consumer settings; capture the real TaskStop `PostToolUse` payload; assert the dispatch completes (window closed, `claimed_at`/`completed_at` set, no progression). Artifacts to `.temp/live-run-artifacts/run-d/` + append the section to `.temp/live-run-artifacts/live-run.md`.
5. Fixture + replay: real TaskStop payload into `.claude/hooks/tests/fixtures/subagent-stop-completion/`; replay test asserting completion. Plus a synthetic case: TaskStop for an unknown task → no-op.
6. `bun run hooks:selftest` green; typecheck clean; checksums regenerated last.

## 3. Read-first list

- `.temp/live-run-artifacts/live-run.md` — your own run-c section: consumer layout, capture env vars, what fired.
- `.claude/hooks/posttool/posttool-failure-skill.ts` — copy its shape (resolve → completeDispatch → exit 0).
- `.claude/hooks/posttool/skill-completion.ts` — `completeDispatch` signature.
- `.claude/hooks/infrastructure/hook-state.ts` — `resolveDispatchByAgent`, `resolveDispatchByToolUse`, `resolveDispatchByWindowKey`; add `resolveDispatchByTaskId` if needed (match `task_id` field).
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — replay-test pattern from brief-4.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/posttool/posttool-taskstop-skill.ts` (new), `.claude/settings.json`, `.claude/hooks/tests/hook-syntax.test.ts`, `.claude/workflow/orchestrator/parallel.md`, `.claude/hooks/infrastructure/hook-state-tracking.ts` (only if a `task_id` resolver is needed), `.claude/hooks/tests/subagent-stop-completion.test.ts`, `tests/fixtures/subagent-stop-completion/`, `.claude/hooks/checksums.json` (last).
- Consumer: `.temp/live-consumer/.claude/settings.json` gains the TaskStop matcher entry (absolute worktree path).

## 5. Do-not, reasons and exceptions

- Do not complete dispatches for non-Skill tasks — no dispatch match → exit 0 (TaskStop also stops Bash/Task background jobs).
- Do not change `completeDispatch` semantics — the killed-run path already handles missing logs.
- Do not commit; do not write under `issues/`; artifacts to `.temp/live-run-artifacts/`.
- If the real TaskStop payload carries no usable task/agent identity, return a mismatch with the captured payload — do not guess a match heuristic.

Restated: Skill dispatches only, shared completion path unchanged, no commits or `issues/` writes, escalate payload surprises as mismatches.

## 6. Ordered steps

1. Write the hook + settings + syntax registration (synthetic payload first).
2. Synthetic test: TaskStop payload → dispatch completes; unknown task → no-op.
3. Live run-d with capture; confirm real payload shape and completion; save artifacts + live-run.md section.
4. Fixture + replay test from the real payload.
5. Checksums; section-7 commands; report.

Advisory size: ~7 files plus one live run, under 35 turns.

## 7. Commands

```bash
AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts
bun run hooks:typecheck
bun run hooks:selftest
```

## 8. Done-when, evidence and report

TaskStop on a running fork completes its dispatch in a real session (run-d artifacts), replay + synthetic tests green, suite green, checksums current.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
