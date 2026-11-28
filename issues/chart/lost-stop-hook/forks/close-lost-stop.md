# Close a worker whose stop hook was lost

## Question

1. When the ledger's latest event for a forked worker is a `start` (its SubagentStop hook was cancelled, #865), what lets `recheck-completion.ts` close that exact attempt?
   - 1a (recommended) The existing worker-transcript terminal rule (`legacyTerminalEvidence`) whenever the latest ledger event is not a stop, in all three replay routes, with a post-resume guard; the special taskstop branch is deleted and the bind-and-claim guard becomes one position comparison.
   - 1b 1a plus a required `hook_cancelled` SubagentStop trailer in the transcript.
   - 1c Write a synthesized stop into the ledger.
2. Does the SubagentStop hook change?
   - 2a No change.
   - 2b (recommended) Move the lease refresh after the stop write; nothing else.
   - 2c Slim further: drop the pre-stop fork wait, lazy-import completion.
   - 2d Hook records stops only; completion moves to the step's script.

### Carries

- Signposts (forks/signposts.md, operator 2026-11-24): 2a carried 1a (status from content a unit owns), 3a (one executable contract), 4a (hooks keep hard safety and spend guards only), 5a (a test only as a done-criterion's proof; a limit, timeout or wait raise is never a fix, hook timeouts included); 3a re-decide earlier rejections against their recorded reason; 4a fix at the producer, a check only where the producer cannot prevent the miss.
- Reopened: issues/chart/lost-completion-replay/forks/lost-receipt.md Taken, "A ledger start with no stop stays unresolved naming the missing stop" and the rejected "transcript fallback when the ledger has a start but no stop (widens the terminal rule; B)".
- Standing: no synthesized stop and no DONE-log-only completion (issues/chart/stale-dispatch-close/forks/forked-final-reply.md); no LOCK_TIMEOUT raise and no stop retry (issues/chart/satellite-walk-unblock/forks/dispatch-close.md).

## Findings

Maps slots/map-A.md, map-B.md, map-C.md; merged slots/map-merged.md; rebuttals slots/map-rebuttal-B.md, map-rebuttal-C.md.

- Root (A,B,C): `recheck-completion.ts` takes `legacyTerminalEvidence` (:400) only with no ledger entry; a start-only entry refuses `no recorded stop` (:311-312). The same rule already runs on start-only entries for taskstop (:461-468) and for children (absent-child-proof.ts:28-29) (B,C). `bindAndClaimDispatchAttempt` rejects `judged_latest_stop_index === -1` when any start exists (hook-state-tracking.ts:912-918) (C; B R1 confirms it is a second blocker).
- Producer (A,B,C): the hook is the only stop writer and can spend its 8 s limit (settings.json:250) before `recordAgentStop` (subagentstop-skill.ts:87): `refreshLease` (:59, lease lock up to 5 s, session-lease.ts:33, :338), the offer read and a fork wait up to 5 s (effort-evidence.ts:910). `refreshLease` is throttled, wraps its own errors and is not read by `recordAgentStop` (C R2; A checked session-lease.ts:328-343 and agent-ledger.ts holds no lease read).
- Observation (A, 2026-11-24, framework 5351fc6f3f, no credential): cold import of subagentstop-skill.ts 92 ms, bare bun 4 ms, load 0.75. The incident's 8.8 s split is not reproducible here; its transcript is not on this host. Limits: idle host only.
- Recovery cost (A): advance-phase prints the exact `recheck_command` (advance-phase.ts:16, hook-state-tracking.ts:1993).
- Rerun overlap (C Q2, answered by A from code): a unit done in any attempt stays complete (`combineDisposition`, unit-outcomes.ts:615), so closing attempt 1 after attempt 2 passed cannot regress it.
- Post-resume gap (C R1): with ledger `[start, stop, start]`, a worker still running turn 2 before its first turn-2 transcript line ends on turn 1's reply; `legacyTerminalEvidence` does not compare the terminal timestamp with ledger starts and does not read ledger `launched_agents`.
- Guard shape (B R2): ledger events are only `start` or `stop` (hook-state-core.ts:611), so one comparison, "the ledger's last event position at write time equals the judged position, -1 for no entry", replaces both branches at hook-state-tracking.ts:912-918.
- Earlier record (B R3): satellite-walk-unblock/forks/dispatch-close.md dropped a stop retry "because the repaired replay closes the record without it"; #865 shows that false for start-only entries, and 1a makes it true.
- Landing contact (B R4): issues/open/walk-stop-truth/step-halts/halt-record also edits recheck-completion.ts replay routes; merge order only, no blocked-by.

- Final check (B, C; slots/final-check-B.md, final-check-C.md), applied to Taken: a ledger entry with no events (parent launch, handback or shell launch created it, hook-state-tracking.ts:1766-1825) when both start and stop hooks were lost still refused, so the predicate is "latest event is not a stop" (B C1, C 1); the `launched_agents` guard repeated the transcript rule and would refuse finished sync children (B C2, A checked hook-state-tracking.ts:1780); the resume guard refuses at equal milliseconds and keeps the `still running` text (B C3, C 4, LESSONS.md:25); the timestamp is required only when the ledger holds a start, so no-ledger fixtures stay valid (C 2); `refreshLease` sits before the unbound-stop return (C 4).
- Tests and readers that change (B C4, C 3): lost-receipt-replay.test.ts:767-776 (start-only refusal), :780-790 and phase-advance-replays.test.ts:1477-1498, :1769-1788 (`[stop, start]` keeps `still running`, transcripts gain timestamps), effort-evidence-reconcile.test.ts:353-366 (deleted taskstop branch: folded into criterion 1 or deleted, signpost 5a), the field rename at lost-receipt-replay.test.ts:1176, recheck-completion.ts:613, hook-state-tracking.ts:873-874, :883.
- Leaf review (B, C; slots/leaf-review-B.md, leaf-review-C.md), applied to the leaf, no change to Taken: the deferred route stays handback-only (recheck-completion.ts:478-482, B L2, C 2); the hook order proof reads two recorded facts instead of a 5 s window (B L1); the reopened `rejudgeLatestWorkerStop` item is removed (B L3, C 1); the timestamp source and criterion 3's code facts are cited (B L5; A read unit-outcomes.ts:239-246, :589-605, :656-666).

## Taken

A's picks under full autopilot, 2026-11-24, not operator words: 1a, 2b. Shape revised after the final check.

1a. On a dispatch whose worker's latest ledger event is not a `stop` (no entry, an entry with no events, a start with no stop, or a start after the last stop), every replay route (`replayForkAttempt`, `replayForkCompletion`, `replayDeferred`) judges terminality with the one existing `legacyTerminalEvidence` rule. When the ledger holds a `start`, one guard is added: the transcript's terminal entry has a parseable timestamp, and no ledger `start` is recorded at or after it (equal milliseconds refuse), else refuse with the existing `worker <id> still running` text. Open child launches stay refused by the rule itself (an async Agent launch never closes, effort-evidence.ts:527, recheck-completion.ts:413-414), so no ledger `launched_agents` guard is added. `taskStopWithoutLedgerStop` and the then unreachable refusals in `rejudgeLatestWorkerStop` (recheck-completion.ts:312, :314-316) are deleted, and the header (:46-50) says where the rule applies. `bindAndClaimDispatchAttempt`'s two branches become one comparison: the ledger's last event position at write time equals the judged position, -1 for no event, and the field names the judged latest event. Reason: signpost 2a's 1a, the transcript is the worker's own record and only grows; signpost 3a, the 2026-11-02 rejection's reason ("widens the terminal rule") is outweighed by #865 and by the rule already being that wide for taskstop and children; signpost 2a's 3a, one contract, no fourth terminal rule. Rejected: 1b (couples to an undocumented harness attachment and misses a silent hook death; B, C); 1c (a second ledger writer; standing rejection).

2b. `subagentstop-skill.ts` calls `refreshLease` directly after `recordAgentStop` (before the unbound-stop return, so held and suspended stops still refresh) instead of before it; nothing else in the hook changes. Reason: signpost 4a, fix at the producer: that removes a pre-stop wait of up to 5 s with no change in what is recorded; the harness can still cancel any hook, so 1a stays the closing route. Rejected: 2a (leaves a removable pre-stop wait; B's pick); 2c (the pre-stop offer wait feeds the offer frozen on the stop event and changes live completion for every forked skill, with the incident's time split unmeasured; C dropped it in rebuttal); 2d (moves completion out of the hook for every forked skill, a separate outcome; recorded Off route).

Standing dissent: B preferred 2a, no hook change (map-B.md K3). Earlier record: dispatch-close.md's "the repaired replay closes the record without it" becomes true through 1a (B R3).
