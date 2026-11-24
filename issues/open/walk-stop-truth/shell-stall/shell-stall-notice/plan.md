# Plan: shell-stall-notice

## Decisions

- D1 — The shell notice is a branch of its own in each suspension path, outside the `child-not-terminal` re-judge gate. In `handleSubagentStop` it queues after `recordSuspendedStop` when `recorded.handback !== null` and `effective.conditions` contains `shell-running` (a shell condition never survives the rejudge gate, so `effective === recorded` there). In the `posttool-skill.ts` held-stop drain it queues inside the suspended else-hand when `held.handed_back === true` and the drain-computed `conditions` contain `shell-running`. A superseded held stop (later SubagentStart) drains silent on either gate.
- D2 — "Handed back" is judged at the held/recorded stop instant. The live path reads `recorded.handback` (the ledger handback read under the stop lock). The drain path stores a new `handed_back` field on `PendingSkillStop` from that same value; reading the ledger at drain time would count a handback that lands between the held stop and its drain, which is exactly the "stop before handback" silence the design requires, and `held.conditions` alone cannot distinguish offered-and-delivered from never-offered (both lack `missing-handback`).
- D3 — `backgroundTasksOf` keeps `description`. The four repeated `{ id?; type?; status? }` literals become one `BackgroundTaskSnapshot` type in `hook-state-core.ts` (`SuspendedStop`, `PendingSkillStop`, `AgentStopInput`, and the `backgroundTasksOf` return), gaining `description?: string`.
- D4 — One shared helper `queueShellStallNotice(dispatch, conditions, tasks)` in `hook-state-tracking.ts` (exported through the `hook-state` barrel) composes the line and the dedup key and calls `queueSuspensionNotice`. Line shape: `Skill <skill> suspended on background shells: shell <id> (<description>)[; shell <id2> (<description2>)]. Replay: <replayCommand>`, description clause omitted when absent. Both call sites pass it; no parallel formatting code.
- D5 — Design open-question resolved: a queued shell notice for a dispatch that later completes is never stale — `finalizeDispatch` overwrites `notice_pending`/`notice_line` with the completion line inside the same write, and `queueSuspensionNotice`/`recordSuspendedStop` are no-ops on completed records. No new machinery; the handed-back replay ends with the completion line, proven by the criterion-1 test tail.
- D6 — `replay()` in `fork-terminal-stop.test.ts` gains an `order?: number[]` option (1-based fixture event indexes) that permutes event position while preserving each event's own index in the outcome map. The committed `events-p10.jsonl` is never modified; the criterion-1 sequence is a reorder inside the test as the brief requires.
- D7 — Serial-solo run: one unit. Splitting the product files from the test harness across units serves nothing; the test commit precedes product code on the leaf branch per the seat rule, so the single unit covers all surfaces.

## Read-first paths

- `brief.md`, `design.md` (this leaf folder)
- `.claude/hooks/posttool/subagentstop-skill.ts` — `backgroundTasksOf`, `handleSubagentStop` suspended branch
- `.claude/hooks/posttool/posttool-skill.ts` — held-stop drain inside `bind.status === 'bound'`
- `.claude/hooks/infrastructure/hook-state-core.ts` — `SuspendedStop`, `PendingSkillStop`, `StopCondition`, notice fields
- `.claude/hooks/infrastructure/hook-state-tracking.ts` — `recordAgentStop`/`evaluateAgentStopOnMap` (the shell-running condition), `queueSuspensionNotice`, `holdPendingStop`, `finalizeDispatch`, `takeCompletionNotices`
- `.claude/hooks/infrastructure/hook-state.ts` — barrel; add the new export beside `queueSuspensionNotice`
- `.claude/hooks/tests/fork-terminal-stop.test.ts` — `replay()`, drain-test patterns, `RECORDED_TRANSCRIPTS`, `runPosttoolReceipt`, `seedAdmission`/`seedForkedBinding`/`seedRun`
- `.claude/hooks/tests/fixtures/fork-terminal-stop/events-p10.jsonl` — recorded payloads to reorder
- `.claude/hooks/posttool/lifecycle-posttool.ts` — `recordHandback`/`recordShellLaunch` writers (read-only)
- `.claude/workflow/orchestrator/invoke-contract.md` — queued-notice surface doc

## Needed interfaces

- `queueShellStallNotice(dispatch: SkillDispatch, conditions: StopCondition[], tasks: BackgroundTaskSnapshot[] | undefined): void` — new, `hook-state-tracking.ts`, barrel-exported.
- `BackgroundTaskSnapshot { id?: string; type?: string; status?: string; description?: string }` — new type in `hook-state-core.ts`, replaces the four inline literals.
- `PendingSkillStop.handed_back?: boolean` — new field; `holdPendingStop`'s `fields` Pick gains `'handed_back'`.
- `RecordedStop.handback` — existing, read for the live-path gate.

## Checklist (wave 1 — serial-solo, one unit)

- [ ] `hook-state-core.ts`: `BackgroundTaskSnapshot`; `PendingSkillStop.handed_back`.
- [ ] `hook-state-tracking.ts`: `holdPendingStop` fields Pick gains `handed_back`; new `queueShellStallNotice`.
- [ ] `hook-state.ts`: export `queueShellStallNotice`.
- [ ] `subagentstop-skill.ts`: `backgroundTasksOf` keeps `description`; `holdPendingStop` call passes `handed_back: recorded.handback !== null`; shell branch in the suspended path (header comment updated).
- [ ] `posttool-skill.ts`: shell branch in the suspended else-hand.
- [ ] `fork-terminal-stop.test.ts`: `order` option; new tests T-A, T-B, T-C, T-D below.
- [ ] `invoke-contract.md`: one clause on the handed-back shell notice through the same queued-notice surface.

## Criterion proofs

### Criterion 1 — handed-back worker stop with running own shell queues one notice naming id and description, from the subagent stop and from the early-stop drain

- Observation: `dispatch.notice_pending === true` and `notice_line` contains `b8d6j46tp` and `Run a 12-second sleep then echo BG-DONE in background` after the reordered handed-back stop; the shell-gone stop completes and `notice_line` is no longer the shell line.
- Test T-A `shell-stall: a handed-back stop on a running own shell queues one named notice` — bound dispatch; replay p10 `order: [1,2,6,7,4,8]`; assert outcome(4)='suspended', `notice_pending`, line contains id and description; outcome(8)='completed', `notice_line` is the completion line not the shell line.
- Test T-B `shell-stall drain: a held handed-back stop on a running own shell queues the notice` — unbound; replay p10 `order: [0,1,5,6,3]`; `runPosttoolReceipt`; assert `notice_pending` and line contains `b8d6j46tp` + description, record stays uncompleted.
- Command: `akrogon run-check --name shell-stall-criteria -- bun test -t 'shell-stall' ./.claude/hooks/tests/fork-terminal-stop.test.ts` (seconds). Rerun trigger: any diff to the owned surfaces or the p10 fixture.
- Condition trace (per-condition checks against D1-D6):
  - C1a branch exists, fires only when handed back (D1/D2): T-A/T-B; intended red = feature absent (both fail at base, recorded below).
  - C1b live gate on wrong instant: no live case — `recorded.handback` is read inside the stop's own ledger evaluation, the only instant that exists; a post-stop ledger read is unreachable in this branch. Traced.
  - C1c drain gate on wrong instant (ledger at drain vs frozen): T-D scenario 1 — replay `[0,1,3,6]` unbound (held stop before handback, then the handback receipt lands, then Skill receipt drains). A drain-time ledger read fires; `held.handed_back === false` stays silent.
  - C1d drain gate on `held.conditions` instead of judged `conditions`: T-D scenario 2 — replay `[0,1,3,5,6]` unbound (held stop, resume, handback, receipt): `conditions` is the superseded marker, `held.conditions` still carries `shell-running`; a `held.conditions` gate fires, the judged-conditions gate stays silent.
  - C1e id and description in the line (D3): same assertions in T-A/T-B; an implementation dropping `description` fails them.
  - C1f no stale shell notice for a completed dispatch (D5): T-A's tail (completion line overwrites); T-B keeps the record open so the notice survives — the two endings the design names.

### Criterion 2 — a stop before handback with a running own shell queues no notice

- Observation: after the recorded mid-run stop (p10 event 4 as recorded), `dispatch.notice_pending`/`notice_line` are unset; in the drain replay the record stays notice-free after the receipt.
- Test T-C `shell-stall: the recorded mid-run stop before handback queues no notice` — bound dispatch; replay p10 `through: 4`; assert outcome(4)='suspended', no `notice_pending`/`notice_line`.
- Test T-D `shell-stall drain: a held stop judged before the handback stays silent` — scenarios above (T-D covers C1c, C1d).
- Command: same `shell-stall-criteria` run.
- Condition trace: C2a (live gate silent without handback) = T-C; C2b (drain gate silent on frozen false) = T-D scenario 1; C2c (never-offered worker) — the frozen `handed_back` false covers it identically to pre-handback; no recording holds it, traced.

## Red evidence at planning

- T-A, T-B red at base: the notice code path does not exist (recorded below under Run log).
- T-D scenario 1 red shown by temporary edit: drain queues unconditionally on `conditions` containing `shell-running` → fires for the pre-handback held stop.
- T-D scenario 2 red shown by temporary edit: drain gates on `held.conditions` instead of `conditions` → fires for the superseded held stop.
- All temporary edits reverted before the test commit.

## Run log

- Base red, feature absent (`check shell-stall-criteria: 1 .../check-shell-stall-criteria-1795471858729-3453286.log`, capture `capture-shell-stall-criteria-e40362c4-...`): T-A fails `one suspension notice queued — Expected: true, Received: undefined`; T-B fails the same at the drain; T-C and both T-D scenarios pass at base (guard tests).
- Temp edit 1 (drain queues unconditionally on `conditions` containing `shell-running`, reverted): `check .../check-shell-stall-criteria-1795471904855-3577997.log` — T-D scenario 1 red (`no notice for a stop judged before handback — Expected: false, Received: true`); scenario 2 passes (its judged `conditions` carry no `shell-running`). Also demonstrated the description channel: T-B failed `notice names the shell description` with line `... shell b8d6j46tp. Replay: ...` because `backgroundTasksOf` drops `description` today.
- Temp edit 2 (drain gates on `held.conditions` + drain-time `ledgerEntry.handback`, reverted): `check .../check-shell-stall-criteria-1795471945463-3703085.log` — T-D scenario 1 red (drain-time handback wrongly fires) and T-D scenario 2 red (`no notice for a superseded held stop — Expected: false, Received: true`, `held.conditions` wrongly fires).
- Final clean-base run (`check .../check-shell-stall-criteria-1795471956679-3713486.log`): 3 pass / 2 fail — only T-A and T-B red on `notice_pending` undefined; all guards green.
- `bun run hooks:typecheck` green after the test edits.
- Tests committed ahead of product code: `493c79631c test(shell-stall-notice): shell-suspension notice proofs over reordered p10 events` (Test-Change trailer).

## Docs affected

- `.claude/hooks/posttool/subagentstop-skill.ts` header comment — one line on the handed-back shell notice.
- `.claude/workflow/orchestrator/invoke-contract.md` — one clause: the queued-notice surface also carries the handed-back worker's shell-suspension line.
- `.claude/hooks/AREA.md` — checked, no edit (describes the ledger rule, not notice channels).
- `.claude/hooks/README.md` — checked, no edit.
- No other agent or human doc names this notice path.
