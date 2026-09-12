# Report 3: Batch-completion line on task notification

Changed files and reasons:
- `.claude/hooks/userprompt/userprompt-controls.ts` — added exported pure `batchCompletionLine(prompt)` (parses `<task-notification>`, extracts log path via patterns mirroring posttool-agent.ts, falls back to `task_id`, returns null otherwise) and `handleTaskNotification` dispatch branch placed first in `dispatchPrompt`; on a line it emits `emit('INFO', 'batch-complete', line)`, writes `additionalContext`, and allows.
- `.claude/hooks/tests/test-task-notification.ts` — new test file covering Log: line, bare .spec logs path, task-id fallback, non-notification null, and malformed-notification no-throw.
- `.claude/workflow/orchestrator/parallel.md` — added "Completion Status" line under Bounded Execution Protocol; no equivalent rule existed.

Tests run:
- `bun .claude/hooks/tests/test-task-notification.ts` — 5 passed, 0 failed.
- `AKROGON_BASE=89113b053b92e7cd62b27e17f4d340370c56c9bc bun run hooks:parity` — 34 passed, 0 failed.
- `bun run contracts:verify` — contracts: ok (pre-existing warnings in test-audit-backlink-portfolio subroutines only).
- `bun run hooks:typecheck` — not runnable: `tsc` not installed and `bun x tsc` rejects tsconfig.hooks.json (moduleResolution=node10 removed). Pre-existing environment gap, unrelated to this change.

Known limitations:
- Fallback log-path pattern requires a `.spec/.../logs/<dir>/<date-stem>.md` shape; a notification with neither a log path nor a `task_id:` line yields null and falls through to existing handlers (per criterion 3).

Unverified criteria: none.
