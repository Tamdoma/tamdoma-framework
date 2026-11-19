# Brief 2 — U2: suspension notice writer, dedup field, task-notification drain order

Worktree: /home/ivan/.akrogon/worktrees/framework/crashed-child-stop-u2
Created at commit: 8665d45e24 (leaf crashed-child-stop HEAD)

## 1. Goal

Implement plan decisions D5's queue mechanism and D6's drain order: a non-finishing notice writer for suspended stops deduped per unchanged condition set, a `suspension_notice_key` field on the dispatch record, and `handleTaskNotification` draining the session's queued notices before it reports a batch.

## 2. Acceptance criteria

- `SkillDispatch` in `.claude/hooks/infrastructure/hook-state-core.ts` carries `suspension_notice_key?: string` with a one-line comment (next to `notice_pending`).
- New exported `queueSuspensionNotice(windowKey: string, line: string, key: string): void` in `.claude/hooks/infrastructure/hook-state-tracking.ts`: under `mutateHookStateStrict` it reads `state.skill_dispatches[windowKey]` and does nothing when the record is missing, `completed_at` is set, or `suspension_notice_key === key`; otherwise it sets `notice_pending = true`, `notice_line = line`, `suspension_notice_key = key`. It never touches `completed_at` — this is a writer that does not finish the dispatch (the existing completion publisher in `finalizeDispatch` sets `completed_at`, so it is deliberately not reused).
- `hook-state.ts` re-exports `queueSuspensionNotice` (alphabetically near `recordSuspendedStop`/`takeCompletionNotices`).
- In `.claude/hooks/userprompt/userprompt-controls.ts`: `handleTaskNotification(prompt, controls)` gains a `sessionId: string | null` parameter; `dispatchPrompt` passes `result.data.sessionId`. Behavior:
  - The existing `takePendingNoticeForLog(logPath, controls)` verdicts are unchanged.
  - After the log-matched read, when `sessionId` is non-null, `controls.takeCompletionNotices(sessionId)` collects every still-pending session line (queued suspended-stop notices land there; the log-matched records were already drained by the previous call, so nothing emits twice).
  - Emit order: the session's other pending lines first, then the batch result — `kind === 'pending'` uses `match.lines`, otherwise the generic `batchCompletionLine` line. A `kind === 'drained'` verdict with zero session lines keeps the existing suppression; with session lines it emits those lines instead of swallowing them.
  - `writeHookSpecificOutput('UserPromptSubmit', { additionalContext: lines.join('\n') })` as today; keep the `emit('INFO', ...)` calls for both paths.
- `userprompt-controls.test.ts` and `subagent-stop-completion.test.ts` stay fully green (the 3a/3b dedup cases are the regression guard).
- `bun run hooks:typecheck` passes.

## 3. Read-first list

- `.claude/hooks/userprompt/userprompt-controls.ts` — `handleTaskNotification`, `takePendingNoticeForLog`, `drainCompletionNotices`, `dispatchPrompt` (lines ~320-400).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SkillDispatch` fields around `notice_pending`/`suspended_stop` (~lines 505-514), `CompletionNoticeState`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordSuspendedStop` (~line 2019) for the write pattern, `takeCompletionNotices`/`completionNoticeRecords`/`preserveCompletionNotice` (~lines 976-1010).
- `.claude/hooks/infrastructure/hook-state.ts` — export list.
- `.claude/hooks/tests/subagent-stop-completion.test.ts` — tests `3a`/`3b` (~lines 440-530) are the notice-dedup contract that must not regress.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned paths (no other unit touches these):

- `.claude/hooks/infrastructure/hook-state-core.ts`
- `.claude/hooks/infrastructure/hook-state-tracking.ts`
- `.claude/hooks/infrastructure/hook-state.ts`
- `.claude/hooks/userprompt/userprompt-controls.ts`

Prerequisites: none (wave 1). Consumed output for wave 2: `queueSuspensionNotice(windowKey, line, key)` is the writer U3/U4 call after their re-judge; `suspension_notice_key` is the dedup record.

The notice writer is called by nobody yet — that is correct; wave 2 wires the callers. Do not add callers in this unit.

## 5. Do-not, reasons and exceptions

- Do not set `completed_at` or call `finalizeDispatch` from the writer — a queued suspension notice must not finish the dispatch; the exception is a revised brief.
- Do not change `takePendingNoticeForLog`'s matching or the `batchCompletionLine` patterns.
- Do not reorder `takePendingNoticeForLog` and `takeCompletionNotices` — log-matched drains run first so they cannot be double-emitted.
- Do not write or edit any test file. A planned test that is wrong or stays red is a mismatch returned to A with evidence.
- Do not edit `subagentstop-skill.ts` or `posttool-skill.ts` — other units own them.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Add the `SkillDispatch` field.
3. Add `queueSuspensionNotice` + barrel export.
4. Update `handleTaskNotification`/`dispatchPrompt` for the session drain and emit order.
5. Run the targeted commands in section 7; iterate until green.
6. Commit the unit's work as one commit on the detached HEAD, return.

Advisory size: 4 files, under ~16 turns.

## 7. Commands

Run each from the worktree root through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u2-userprompt -- bun test --isolate ./.claude/hooks/tests/userprompt-controls.test.ts` — must stay green.
- `akrogon run-check --name u2-stop-completion -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — must stay green.
- `akrogon run-check --name u2-typecheck -- bun run hooks:typecheck` — must pass.

## 8. Done-when, evidence and report

The writer, field and drain order land with all three commands green. Commit on the detached HEAD, remove nothing else, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
