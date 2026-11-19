# Review A: crashed-child-stop

Base: `bba2d70e530493012504b32ba094eb2a33ba05f1`. Reviewed head: `5943cd8ee7`.

## Evidence read

- `brief.md`, `design.md`, `plan.md`, `implementation/report.md`, full diff `bba2d70e53...5943cd8ee7` (11 files), the new test file, `evaluateAgentStopBefore`/`OnMap`, `takeCompletionNotices`/`completionNoticeRecords`/`preserveCompletionNotice`, `takePendingNoticeForLog`, `lifecycleEventPosition`/`stop_event_index`, `skill-completion.ts` `recovered_children` ctx→record write (line 734), recheck's import and unchanged closure, `Agent child` label at `effort-evidence.ts:562`.
- Verification (report, on committed head): crashed-child-stop 9/9, lifecycle-regressions 85/85, pruned-child-replay 18/18, hooks-typecheck 0, `akrogon verify` green (`verify leaf 5943cd8ee7...: green`). Plan's red-run evidence at base recorded 1 pass/8 fail; fail-before/pass-after shown.
- Frozen test file `2a8b837b1c7d99cf948cd570b71f15f478fcc5ac` matches `state.yaml` — unchanged since planning, no `Test-Change` trailer owed.
- AREA.md path check: all named paths exist except the bare `agent-ledger.ts` name in the edited bullet (real file is `.claude/hooks/infrastructure/agent-ledger.ts`) — see N1.

## Judgment vs decisions

- D1/D8: `proveAbsentChildTerminal` moved verbatim (byte-identical body and comment), recheck imports it; `c5-single-proof` pins exactly one definition. Held.
- D2/D4: proof never stored; receipt drain re-judges from the held stop's ledger event (`lifecycleEventPosition` match, frozen `at`/`offer`) against fresh state, so a post-stop launch is re-seen (c4 green). Held.
- D3: re-judge gate requires all conditions `child-not-terminal` and none listed in `background_tasks`; empty-conditions suspensions cannot re-judge; terminal falls into the existing completion path with `recovered_children`; suspended records re-judged conditions and queues the deduped notice. Held.
- D5: `queueSuspensionNotice` writes only `notice_pending`/`notice_line`/`suspension_notice_key` on an open record, no-ops on same key or `completed_at`; `Agent child` and snapshot-listed suppressors in place; completion publisher still owns `completed_at` and supersedes the line (c2-dedup green). Held.
- D6: `handleTaskNotification` takes the log match first, then drains session notices, emitting session lines before the batch report; 'drained' verdict still suppresses when nothing else pending (c2-notification green; userprompt-controls 85-file regression suite green). Held.
- D7: `recordAgentStop`/`evaluateAgentStop` untouched; ledger event stays `suspended` (recheck parity). Held.
- D9: both doc clauses landed; live-surface grep shows no other doc claims contradict the new notice.
- No model-choice proxy, no lesson line touched, no covered-operation launch (worker count lines recorded in report; none billed to grants).

## Findings

### Nits

- **N1 — dead AREA.md path (pre-existing).** The edited bullet names `agent-ledger.ts` bare while every other bullet uses a repo-relative path; `.claude/hooks/agent-ledger.ts` does not exist (real file: `.claude/hooks/infrastructure/agent-ledger.ts`). Deferred: the filename is correct and locatable in one search; the leaf only appended a clause to the bullet. Promoted to Fix if a reader or lint resolves AREA.md pointers literally and fails.
- **N2 — notice wording differs across the two emit sites.** `subagentstop-skill.ts` writes `Skill <s> suspended on background children: child <id>: <detail>. Replay: <cmd>`; `posttool-skill.ts` writes `Skill <s> stop suspended: <detail>; recheck with <cmd>`. Both name skill, child (via detail or id), condition and replay command as the criteria require; consistency is cosmetic. Deferred: no criterion names phrasing.

## Verdict: nits
