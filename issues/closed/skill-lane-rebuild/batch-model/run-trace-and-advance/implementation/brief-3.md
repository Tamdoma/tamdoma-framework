# Sub-brief 3: Batch-completion line on task notification

## 1. Goal

Plan D4 + D6: when a background fork's `<task-notification>` arrives through `UserPromptSubmit`, the orchestrator sees one status line per completed batch; `parallel.md` documents the rule.

## 2. Acceptance criteria

1. `.claude/hooks/userprompt/userprompt-controls.ts` exports a pure function `batchCompletionLine(prompt: string): string | null` that returns a line only when the prompt contains a `<task-notification>` block.
2. The line is `Batch <label> complete — log: <path>` where `<path>` is extracted from the notification text using the same log-path pattern shape as `posttool-agent.ts` (`Log: <path>` or a `.spec/**/logs/**.md` path). `<label>` is the log filename stem without extension (e.g. `2026-01-27-batch-3`); when no log path is present, the label falls back to the notification's task id and the line omits the `— log:` suffix.
3. `dispatchPrompt` calls `batchCompletionLine(prompt)` before the control-token handlers; on a non-null line it emits `emit('INFO', 'batch-complete', line, {...})` and `writeHookSpecificOutput('UserPromptSubmit', { additionalContext: line })`, then `exitAllow()`. A prompt that is a task notification but yields no line falls through to the existing handlers unchanged.
4. `parallel.md` gains the one-line rule that the orchestrator posts one status line per completed batch while a queue drains — added only if no equivalent line already exists (orchestrator-docs-skill-lane may have landed it).
5. New `.claude/hooks/tests/test-task-notification.ts`: a `<task-notification>` prompt containing `Log: /.spec/workspaces/website/logs/write-content/2026-01-27-batch-3.md` produces `Batch 2026-01-27-batch-3 complete — log: /.spec/workspaces/website/logs/write-content/2026-01-27-batch-3.md`; a prompt without a notification returns null; a malformed notification does not throw.

## 3. Read-first list

- `issues/open/skill-lane-rebuild/batch-model/run-trace-and-advance/plan.md` (D4, D6)
- `.claude/hooks/userprompt/userprompt-controls.ts` — `dispatchPrompt`, `writeHookSpecificOutput`, `emit` usage
- `.claude/hooks/posttool/posttool-agent.ts` lines ~40–60 — LOG_PATH_PATTERNS to mirror
- `.claude/hooks/infrastructure/hook-logger.ts` — `emit`, `writeHookSpecificOutput`, `exitAllow`
- `.claude/workflow/orchestrator/parallel.md` — where the status-line rule belongs (bounded-batch section)
- `issues/history/learnings-2026-09-08/2026-09-08-session-learnings.md` L1 — async notification model evidence
- `.claude/hooks/tests/test-parallel-with-phase-flow.ts` — test file shape to copy
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

- Edit: `.claude/hooks/userprompt/userprompt-controls.ts` (new exported pure function + one dispatch branch)
- Edit: `.claude/workflow/orchestrator/parallel.md` (one line, conditional on absence)
- New: `.claude/hooks/tests/test-task-notification.ts`
- Interfaces: `emit`, `writeHookSpecificOutput`, `exitAllow` already imported in the file.

## 5. Do-not

- Do not add a `Notification` or `SubagentStop` hook to settings.json — the notification path is `UserPromptSubmit`.
- Do not implement deferred output processing (log tracking, progression) here — this brief emits the status line only.
- Do not dedupe via hook state — one notification produces one line; keep it stateless.
- Do not duplicate the `parallel.md` rule if an equivalent sentence already exists.
- Do not edit `package.json` or `checksums.json` — B owns those.
- Do not commit anything under `issues/`.
- Return a mismatch with evidence instead of changing scope or an interface; exception is a revised brief from B. Restated: scope and interfaces are fixed unless B revises this brief.

## 6. Ordered steps

1. Write `test-task-notification.ts` first (red).
2. Implement `batchCompletionLine` and the dispatch branch (green).
3. Amend `parallel.md` if needed.
4. Run the new test and the changed-test command.

Advisory: ~3 files, under 15 turns.

## 7. Commands

`bun .claude/hooks/tests/test-task-notification.ts`
`: "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify` with `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc`

## 8. Done-when, evidence and report

All criteria verified with pasted command output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
