# Brief 4 — U4: receipt drain re-judge and suspension notice

Worktree: /home/ivan/.akrogon/worktrees/framework/crashed-child-stop-u4
Created at commit: f343e6bba5 (leaf crashed-child-stop HEAD at wave 2)

## 1. Goal

Implement plan decisions D4 and the receipt side of D5 in `.claude/hooks/posttool/posttool-skill.ts`: when a held stop drained by a forked Skill receipt was judged suspended only on child conditions, run the shared absent-child re-judge against the held stop's ledger event; complete with `recovered_children` and `evidenceSource: 'early-stop'` when the children prove ended, otherwise record the suspended stop and queue the deduped notice.

## 2. Acceptance criteria

Planned tests in `.claude/hooks/tests/crashed-child-stop.test.ts` (do not edit) that this unit must turn green:

- `c1-stop-first` — `handleSubagentStop` returns `'held'` (no bound dispatch), then a spawned `posttool-skill.ts` forked receipt binds the worker and drains the held stop: `completed_at` set, evidence record carries `recovered_children` (`agent_id`, `terminal='failed-terminal'`).
- `c2-receipt-order` — same order with a child that has no terminal entry: receipt leaves `completed_at` undefined, queues `notice_pending` with a line naming the child and the replay command.
- `c4-voided-proof` — a child launched between the stop and the receipt makes the earlier proof void: `completed_at` undefined, no `recovered_children`, and the retained `suspended_stop.conditions` names the post-stop child (proving the drain re-judged current ledger state).
- `subagent-stop-completion.test.ts` (esp. `2c` held terminal drain) and `lost-receipt-replay.test.ts` stay fully green.

## 3. Read-first list

- `.claude/hooks/posttool/posttool-skill.ts` — the `if (held)` block (~lines 150-190): the `held.rule_outcome === 'terminal' && stillLatest` completion path and the else `recordSuspendedStop` path are the edit surface.
- `.claude/hooks/infrastructure/absent-child-proof.ts` — `rejudgeSuspendedWorkerStop(state, sessionId, agentId, stop: { offer?, background_tasks?, at }, workerTranscriptPath) → AgentStopVerdict`.
- `.claude/hooks/infrastructure/hook-state.ts` — exports `readHookState`, `readLedgerEntry`, `lifecycleEventPosition`, `noStartAfterStop`, `recordSuspendedStop`, `queueSuspensionNotice`, `replayCommand`.
- `.claude/hooks/infrastructure/hook-state-core.ts` — `PendingSkillStop` (`rule_outcome`, `stop_event_index`, `conditions`, `background_tasks`, `agent_transcript_path`, `received_at`, `effort_level`, `last_assistant_message`), `AgentLifecycleEvent` (`offer`, `at`, `kind`).
- `.claude/hooks/tests/crashed-child-stop.test.ts` — `c1-stop-first`, `c2-receipt-order`, `c4-voided-proof`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

Owned path: `.claude/hooks/posttool/posttool-skill.ts` only.

Inside `if (bind !== null && bind.status === 'bound')` → `if (held)`:

- Keep the existing `held.rule_outcome === 'terminal' && stillLatest` completion branch untouched.
- In the else branch, before `recordSuspendedStop`: when `held.rule_outcome === 'suspended'` AND `stillLatest` AND `held.conditions` exists and every entry `kind === 'child-not-terminal'` AND no `id` equals a `background_tasks` entry `id` in `held.background_tasks` — re-judge:
  - The held stop's ledger event supplies the frozen `at` and `offer`: `const ledgerEntry = readLedgerEntry(freshState, sessionId, forkedReceipt.agentId)`; find the event whose `lifecycleEventPosition(ledgerEntry, index) === held.stop_event_index` and `kind === 'stop'` — read `event.at` and `event.offer` from it. If the event is not found, do not re-judge (fall through to the existing `recordSuspendedStop` with `held.conditions`).
  - `const verdict = rejudgeSuspendedWorkerStop(freshState, sessionId, forkedReceipt.agentId, { offer: stopEvent.offer, background_tasks: held.background_tasks, at: stopEvent.at }, held.agent_transcript_path ?? null)`.
  - Verdict terminal → complete through the same `completeDispatch(bind.record, {...})` call the terminal branch uses (same `skillName`, `argsPath`, `handoff`, `terminalEvidence: ledgerEntry?.handback?.message ?? held.last_assistant_message`, `effortEvidence` fork block from `held`, `evidenceSource: 'early-stop'`), adding `recovered_children: verdict.recovered_children` when non-empty. Reuse the same `waitForForkComplete` guard the terminal branch runs first.
  - Verdict suspended → `recordSuspendedStop(bind.record.window_key, {...})` with `conditions` = the re-judged verdict's conditions and the rest of the held fields, then the notice rule:
    - every re-judged condition `child-not-terminal` and no `detail` containing `Agent child` → `queueSuspensionNotice(bind.record.window_key, line, key)` where `key` = `JSON.stringify(verdict.conditions.map(c => [c.kind, c.id ?? '', c.detail]))` and `line` names the skill, each child and condition, and `replayCommand(bind.record)`.
  - Any other suspended path (conditions undefined, mixed kinds, listed child, `!stillLatest`) → the existing `recordSuspendedStop` with `held.conditions ?? (stillLatest ? [] : [superseded condition])` and no notice — the superseded-stop fallback is unchanged.

Do not touch `recordAgentStop`/`evaluateAgentStop`, `bindDispatchAgent`, `persistForkedSkillReceipt` or `PendingSkillStop`'s shape — `conditions`, `stop_event_index`, `background_tasks` already ride the held record.

## 5. Do-not, reasons and exceptions

- Do not re-resolve the offer or the worker transcript at receipt time — the frozen snapshot on the held stop's ledger event is the judgment point; re-reading would judge a transcript that grew since the stop.
- Do not queue a notice on the `!stillLatest` superseded path — the worker resumed (live work).
- Do not write or edit any test file. A planned test that is wrong or stays red is a mismatch returned to A with evidence.
- Do not edit `subagentstop-skill.ts`, `hook-state-*.ts`, `userprompt-controls.ts`, `absent-child-proof.ts` or `recheck-completion.ts` — other units own them.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash; to set work aside commit it as a WIP commit and before returning `git reset --soft <creation commit>` and make the unit's one returned commit.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing the change.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Add imports and the held-drain re-judge + notice wiring in `posttool-skill.ts` per section 4.
3. Run the targeted commands in section 7; iterate until green.
4. Commit the unit's work as one commit on the detached HEAD, return.

Advisory size: 1 file, under ~10 turns.

## 7. Commands

Run each from the worktree root through `akrogon run-check --name <label> -- <cmd>`:

- `akrogon run-check --name u4-ccs -- bun test --isolate ./.claude/hooks/tests/crashed-child-stop.test.ts` — `c1-stop-first`, `c2-receipt-order`, `c4-voided-proof` must pass; `c1-receipt-first`, `c2-notice`, `c2-dedup`, `c2-notification` belong to U3/U2's wave-2 portion and are A's to judge.
- `akrogon run-check --name u4-stop-completion -- bun test --isolate ./.claude/hooks/tests/subagent-stop-completion.test.ts` — must stay fully green.
- `akrogon run-check --name u4-lost-receipt -- bun test --isolate ./.claude/hooks/tests/lost-receipt-replay.test.ts` — must stay fully green.
- `akrogon run-check --name u4-typecheck -- bun run hooks:typecheck` — must pass.

## 8. Done-when, evidence and report

The named tests pass in the order above. Commit on the detached HEAD, then report:

Changed files and reasons: <paths and why>
Tests run: <commands and results, citing `check <label>: <exit> <path>` lines>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
