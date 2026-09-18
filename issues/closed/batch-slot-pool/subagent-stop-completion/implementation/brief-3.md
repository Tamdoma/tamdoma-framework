# Brief 3: subagent-stop-completion — operator line + round deadline

## 1. Goal

Implement plan decisions D7-D8: the queued completion notice drained by `userprompt-controls.ts`, and the round deadline contract in `parallel.md`. Plan: `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` in the registered checkout — read D7, D8, Interfaces; do not edit it.

## 2. Numbered acceptance criteria

1. `userprompt-controls.ts` drains `skill_dispatches` entries with `notice_pending` for the prompt's `session_id` at the top of `dispatchPrompt`: emits `writeHookSpecificOutput('UserPromptSubmit', {additionalContext: line})` and clears `notice_pending` in one strict mutation per dispatch.
2. `handleTaskNotification` keeps working; when it fires for a log path belonging to a dispatch with `notice_pending`, it clears the flag instead — first emitter wins, exactly one line per run.
3. `parallel.md` Round Dispatch Protocol gains: `parallel_execution` state block fields `round_started_at` (ISO) and per-batch `task` (host task identity from the forked receipt); a deadline rule — `round_started_at + 45m`, below the 60-minute `DECLARED_OUTPUT_WINDOW_TTL_MS` — past which the orchestrator admits no new batch, issues TaskStop for each running batch's recorded task identity, and leaves unfinished units `pending` for the next round; explicit note that the window TTL is never renewed and stays the crash backstop.
4. `bun test --isolate ./.claude/hooks/tests/userprompt-controls.test.ts` green; new drain behavior covered by a test (extend that file or the brief-1 file — pick the smaller diff).
5. `bun run hooks:typecheck` clean.

## 3. Read-first list

- `issues/open/batch-slot-pool/subagent-stop-completion/plan.md` — D7, D8, Interfaces (`notice_pending`, `notice_line` on `SkillDispatch`).
- `.claude/hooks/userprompt/userprompt-controls.ts:184-230` — `batchCompletionLine`, `handleTaskNotification`, `dispatchPrompt`; the drain hangs at the top of `dispatchPrompt`.
- `.claude/hooks/tests/userprompt-controls.test.ts` — existing test style for this hook.
- `.claude/hooks/infrastructure/hook-state.ts` — the dispatch helpers brief-2 exported (`readHookState`, `mutateHookStateStrict`); use them, no new state module.
- `.claude/workflow/orchestrator/parallel.md` — Round Dispatch Protocol numbered list and `parallel_execution` state block.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- `.claude/hooks/userprompt-controls.ts` — `drainCompletionNotices(sessionId)` called first in `dispatchPrompt`; `handleTaskNotification` clears `notice_pending` on the matching dispatch (match by `log_path` in the emitted line).
- `.claude/workflow/orchestrator/parallel.md` — D7 edits only.
- Test file for the drain (criterion 4).

Needed interfaces (landed by brief-2): `skill_dispatches` on `HookStateData`; `mutateHookStateStrict`, `readHookState` from `../infrastructure/hook-state`. Dispatch fields: `session_id`, `log_path`, `notice_pending`, `notice_line`, `completed_at`.

## 5. Do-not, reasons and exceptions

- Do not emit from the SubagentStop hook — the line is delivered only through UserPromptSubmit (measured path; SubagentStop output visibility is unverified).
- Do not change `batchCompletionLine`'s format — `notice_line` was already written in that format by `completeDispatch`.
- Do not add TTL renewal or a config knob to parallel.md — deadline is a fixed contract.
- Do not touch hook code outside `userprompt-controls.ts` — brief-2 owns the rest; if a needed helper is missing, return a mismatch.
- Do not write into the worktree's `issues/` tree; do not regenerate checksums.json.

Restated: emit only via UserPromptSubmit drain, keep the line format, fixed deadline with no TTL renewal, no edits outside the two owned files plus one test file, conflicts return as mismatches.

## 6. Ordered steps

1. `drainCompletionNotices` + `dispatchPrompt` wiring. Criterion: queued notice emits once and clears.
2. `handleTaskNotification` dedup. Criterion: notification path clears `notice_pending` for the same log path.
3. Drain test. Criterion: green.
4. `parallel.md` D7 edits. Criterion: deadline < 60m, TaskStop step, pending-units rule, no-renewal note present.
5. Run section-7 commands; paste results.

Advisory size: 3 files, under 20 turns.

## 7. Commands

```bash
AKROGON_BASE=3f7b9b6eab1661b2a842b57060cb9ba8c6fa2b65; : "${AKROGON_BASE:?AKROGON_BASE is required}" && bun run hooks:parity && bun run contracts:verify
bun test --isolate ./.claude/hooks/tests/userprompt-controls.test.ts
bun run hooks:typecheck
```

## 8. Done-when, evidence and report

Drain emits one line per completed run; task-notification dedup holds; parallel.md carries the deadline contract; pasted green output.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
