# Design: suspended-stop-supersede

## Binding decisions, verbatim

### Fork: dispatch-close (issues/chart/satellite-walk-unblock/forks/dispatch-close.md), Taken verbatim

Taken 2026-11-01, A's pick under autopilot (not operator words).

Pick: replay judges current ledger evidence. Two independent leaves.
1. Transcript terminal rule (#513): inspectWorkerTranscript ignores trailing harness hook attachment entries (attachment entries whose type is a hook result such as hook_cancelled or hook_non_blocking_error) after the last message entry. It never skips a user or assistant entry. A tool_use after the handback still reads non-terminal.
2. Suspended supersession (#514): when the worker's latest stop in ledger order (not timestamp, LESSONS 2026-10-17) is recorded with outcome terminal and no start follows it, recheck-completion judges that stop and not the dispatch's frozen suspended_stop snapshot.

Reason: a stop event is recorded terminal only after evaluateAgentStopBefore judged that stop's own live background_tasks and children and found none running (hook-state-tracking.ts:1553-1574, recordAgentStop :1597-1602). So a later terminal stop already proves the shells ended, and no new per-shell record is needed. This repairs the designed drain for stuck records regardless of which inflow filled it.

Rejected: per-shell exit records (C) and launch-correlated completion notices (B), which add state the terminal verdict already encodes. Raising LOCK_TIMEOUT (A,B,C reject; the SubagentStop hook has an 8 s timeout, settings.json:218-226). Bounding hook-state size or splitting the file this pass (Off route: no measured lock-hold trace; B wants a stress trace first). A's own retry for a lost SubagentStop, dropped because the repaired replay closes the record without it.

Standing dissent: B holds that a later terminal stop plus handback alone must not clear launched shells (map-rebuttal-B.md). Answered by the cited code: the terminal outcome is computed from the live tasks. B's narrower wording for skipped entries is adopted.

Correction 2026-11-01 after the focused check (slots/final-check-B.md, slots/final-check-C.md), A's pick under autopilot:
- Supersession is judged by ledger position. Replay takes the worker's last stop event in the entry's events array. When its stored outcome is terminal and no start event follows it, replay trusts that stored outcome and completes the dispatch. It does not re-evaluate with the suspended snapshot or with an empty task list, and it does not use the at < beforeAt timestamp cut (C: hook-state-tracking.ts:1537, recheck-completion.ts:348-354).
- The skipped trailing entries are those with type 'attachment' whose attachment.type begins with 'hook_' (shape at effort-evidence.ts:637-642; repo fixture hook_success at .claude/hooks/tests/fixtures/context-acceptance/combined-parent.jsonl:20; consumer values hook_cancelled and hook_non_blocking_error per #513). Any other trailing entry still decides.

### Fork: scope-split (issues/chart/satellite-walk-unblock/forks/scope-split.md), applicable part

Excluded from this leaf, with their owners: the other leaves of epic satellite-walk-unblock; #506-#508 (chart renderer-purchase-lane); #512 and #518 (chart site-identity); #510, #516 and hook-state size bounds (off route, CHART.md).

/home/ivan/.claude/skills/chart-issues/assets/standing-design.md

Interpretation for this leaf: each done-criterion is proven by the smallest test at the real boundary, a bun test that runs the real script or function over a seeded fixture in a temporary directory. A bug-fix criterion shows its test failing on the base before passing. No model run, outside call, browser or live run is needed. The leaf builds no machinery. Tests that assert old behavior this leaf changes are false expectations, deleted or updated with their reason.

## Leaf architecture

- Owned: the suspended replay route in `.claude/hooks/scripts/recheck-completion.ts` (`replayKind`, the suspended branch that passes `dispatch.suspended_stop?.background_tasks`, `replaySuspended`, completion through `completeDispatchResult` in `.claude/hooks/posttool/skill-completion.ts`).
- Reusable after checking its precondition against this change: `noStartAfterStop` in `.claude/hooks/infrastructure/hook-state-tracking.ts` judges "no start after this stop" by ledger index, which is the order this leaf needs.
- Stop events store kind, at, outcome, offer and message, not tasks (`recordAgentStop`). The leaf trusts the stored `outcome: 'terminal'`. It never re-evaluates with an empty task list.
- Consumers relying on `completed_at`: `runningWorker` in `.claude/workflow/scripts/advance-phase.ts` and `stop-excluded-worker.ts` (unchanged, they read the completed record).
- The live SubagentStop path, which judges the live stop's own tasks, is unchanged.
- Open for the plan: whether `replaySuspended` needs the handback message from the lifecycle entry (`entry.handback`) for `completeDispatchResult`, and where it reads it today.
