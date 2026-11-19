# Brief 3 — U3: live stop path re-judge and suspension notice

Worktree: /home/ivan/.akrogon/worktrees/framework/crashed-child-stop-u3
Created at commit: f343e6bba5 (leaf crashed-child-stop HEAD at wave 2)

## 1. Goal

Implement plan decisions D3 and the live side of D5 in `.claude/hooks/posttool/subagentstop-skill.ts`: when a bound worker's stop suspends only on child conditions, run the shared absent-child re-judge; complete with `recovered_children` when the children prove ended, otherwise record the suspended stop and queue one deduped notice.

## 2. Acceptance criteria

Planned tests in `.claude/hooks/tests/crashed-child-stop.test.ts` (do not edit) that this unit must turn green:

- `c1-receipt-first` — bound worker, child transcript `ended`: `handleSubagentStop` returns `'completed'` (red now: `'suspended'`), dispatch `completed_at` set, evidence record carries `recovered_children` with `agent_id`, `terminal='failed-terminal'`, sibling `transcript_path`.
- `c2-notice` — child with no terminal entry: outcome `'suspended'`, `completed_at` undefined, `notice_pending === true`, `notice_line` contains the child id, the condition detail and the record's replay command (`recheck-completion.ts --step` + session id).
- `c2-dedup` — after a drain, a repeated stop under unchanged conditions queues no second `notice_pending`; after the child transcript is fixed, the next stop completes and the evidence record carries the proof.
- `c3-protections` — all four suppressor rows stay green: missing handback, running shell, child listed in `background_tasks`, child transcript with an unresolved Agent launch → each `'suspended'`, no `notice_pending`, no `recovered_children`.
- `c5-single-proof` — stays green (module exists from U1).
- `subagent-stop-handler.test.ts` stays fully green.

## 3. Read-first list

- `.claude/hooks/posttool/subagentstop-skill.ts` — whole file (~180 lines); the suspended branch and the completion call are the edit surface.
- `.claude/hooks/infrastructure/absent-child-proof.ts` — new module from U1: `rejudgeSuspendedWorkerStop(state, sessionId, agentId, stop: { offer?, background_tasks?, at }, workerTranscriptPath) → AgentStopVerdict` and `proveAbsentChildTerminal`.
- `.claude/hooks/infrastructure/hook-state.ts` — exports `readHookState`, `evaluateAgentStopBefore`, `replayCommand`, `recordSuspendedStop`, `queueSuspensionNotice`.
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `evaluateAgentStopBefore`/`evaluateAgentStopOnMap` (~1877-1943) for the re-judge semantics (`beforeAt` bounds events and child ledger events; `launched_agents` is unfiltered), `RecordedStop` (`recorded.at`, `recorded.conditions`, `recorded.handback`).
- `.claude/hooks/infrastructure/hook-state-core.ts` — `StopCondition`, `SuspendedStop`, `PendingSkillStop`.
- `.claude/hooks/tests/crashed-child-stop.test.ts` — the assertions above.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/posttool/subagentstop-skill.ts` only.

Flow (inside `handleSubagentStop`, after `recordAgentStop` and the `!dispatch` → `holdPendingStop` branch):

1. `recorded.outcome === 'suspended'` → let `effective` = recorded verdict.
2. Judge gate — re-judge only when every recorded condition `kind === 'child-not-terminal'` AND no condition `id` equals a `background_tasks` entry `id` in `backgroundTasks` (the parsed stop payload snapshot). A `missing-handback`/`offer-unknown`/`shell-running` condition or a listed child means the worker's obligations are unmet or the child is live work: no transcript reads run.
3. Re-judge: `rejudgeSuspendedWorkerStop(readHookState(true), sessionId, agentId, { offer, background_tasks: backgroundTasks, at: recorded.at }, agentTranscriptPath)`. `offer` is the `resolveHandbackOffer` result already in scope — pass it as the stop input's `offer`.
   - Verdict terminal → `completeDispatch(dispatch, {...})` exactly as the existing terminal path builds its ctx (`skillName`, `argsPath`, `handoff`, `terminalEvidence: recorded.handback ?? lastAssistantMessage ?? undefined`, `effortEvidence` fork input), plus `recovered_children: verdict.recovered_children` (only when non-empty). Keep the `waitForForkComplete` call the existing terminal path makes before completion. Return `'completed'`.
   - Verdict suspended → `effective` = the re-judged verdict (its conditions carry the proof's refusal reasons).
4. Still suspended → `recordSuspendedStop(dispatch.window_key, {...})` as today, with `conditions: effective.conditions`.
5. Notice — when the judge ran (gate passed) and `effective.outcome === 'suspended'` and every `effective.conditions` entry is `child-not-terminal` and no `detail` contains `Agent child` inside an `open launches:` segment (match the substring `Agent child` — the `inspectWorkerTranscript` label for unresolved Agent launches): `queueSuspensionNotice(dispatch.window_key, line, key)`.
   - `key` = `JSON.stringify(effective.conditions.map(c => [c.kind, c.id ?? '', c.detail]))` — the ordered condition triples.
   - `line` = one line naming the skill, each child and its condition detail, and the attempt's replay command, e.g. `Skill test-ccs-worker suspended on background children: child aChildCrashed01 <detail>. Replay: <replayCommand(dispatch)>` — tests assert the child id, the detail and `recheck-completion.ts --step <skill> --session <SESSION>` appear; exact wording is yours.
   - `replayCommand(dispatch)` is exported from `../infrastructure/hook-state`.

Do not touch `recordAgentStop`/`evaluateAgentStop` — they stay ledger-only.

## 5. Do-not, reasons and exceptions

- Do not add a `childJudge` parameter to `recordAgentStop` or `evaluateAgentStop` — design bound: no transcript reads inside the ledger lock; the judge runs at the hook layer.
- Do not write `recovered_children` onto the ledger or the suspended stop; it rides the completion ctx only.
- Do not write or edit any test file. A planned test that is wrong or stays red is a mismatch returned to A with evidence.
- Do not edit `posttool-skill.ts`, `hook-state-*.ts`, `userprompt-controls.ts`, `absent-child-proof.ts` or `recheck-completion.ts` — other units own them.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Add imports and the suspended-branch re-judge + notice wiring in `subagentstop-skill.ts` per section 4.
3. Run the targeted commands in section 7; iterate until green.
4. Commit the unit's work as one commit on the detached HEAD, return.

Advisory size: 1 file, under ~10 turns.

## 7. Commands

Run each from the worktree root through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u3-ccs -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` — `c1-receipt-first`, `c2-notice`, `c2-dedup`, `c3-protections`, `c5-single-proof` must pass; `c1-stop-first`, `c2-notification`, `c2-receipt-order`, `c4-voided-proof` stay red (they belong to U4/U2's wave-2 portion and are A's to judge).
- `akrogon run-check --name u3-handler -- bun test --isolate ./.claude/hooks/tests/subagent-stop-handler.test.ts` — must stay fully green.
- `akrogon run-check --name u3-typecheck -- bun run hooks:typecheck` — must pass.

## 8. Done-when, evidence and report

The named tests pass in the order above. Commit on the detached HEAD, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
