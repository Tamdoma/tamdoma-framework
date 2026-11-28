# Merged map: lost-stop-hook (#865)

Slots: A (map-A.md), B (map-B.md), C (map-C.md). Free observations by A 2026-11-24 at framework 5351fc6f3f: cold `import` of subagentstop-skill.ts 92 ms, bare bun 4 ms, load 0.75 (so the 8.8 s split is not reproducible here; the incident transcript is not on this host); advance-phase prints `recheck_command` (advance-phase.ts:16, hook-state-tracking.ts:1993).

## Root (A,B,C)

`recheck-completion.ts` takes the worker-transcript terminal rule (`legacyTerminalEvidence`, :400) only when the ledger has no entry; a ledger entry holding only `start` goes to `rejudgeLatestWorkerStop` and refuses `no recorded stop` (:311-312). A start says nothing about ending (B). The same rule already runs on start-only entries for the taskstop deferred case (:461-468) and for children (absent-child-proof.ts:28-29) (B,C). `bindAndClaimDispatchAttempt` also rejects `judged_latest_stop_index === -1` when any start exists (hook-state-tracking.ts:912) (C). Producer: the SubagentStop hook is the only stop writer and can spend its 8 s limit before `recordAgentStop`: up to 5 s fork wait (effort-evidence.ts:910), 5 s locks (hook-state-core.ts:773, session-lease.ts:33) (A,B,C). Loop: lost stop, refused close, paid rerun under a new handoff id (more load), first attempt still blocks (B,C).

## Fork 1: what closes a start-only worker

- 1a (A,B,C) the existing transcript rule, unchanged, on "latest ledger event is a start" in all three replay routes (replayForkAttempt, replayForkCompletion, replayDeferred); `taskStopWithoutLedgerStop` deleted (B,C); no start after the transcript's terminal entry; the bind-and-claim write guards on an unchanged latest ledger event position instead of rejecting -1 (C). Covers a stop lost after a resume, today refused as still running (B K4).
- 1b (A suggested, B,C reject) also require the harness's `hook_cancelled` SubagentStop trailer: couples to an undocumented attachment shape and misses a silent death (B,C).
- 1c (A,B,C reject) synthesize a ledger stop: a second writer (earlier rejections stand: stale-dispatch-close forked-final-reply.md).
- Earlier answer reopened (signpost 3a): lost-completion-replay/forks/lost-receipt.md rejected the start-only transcript fallback as "widens the terminal rule". New evidence: #865, and the rule is already that wide for taskstop and children (B E1, C).

## Fork 2: does the hook change

- 2a (B) no hook change: any hook can be cancelled, so the replay is needed anyway; with 1a a loss costs one printed command.
- 2b (C) slim and reorder: no lease refresh or fork wait before the stop write, lazy import of skill-completion.
- 2c (C) hook records stops only; completion moves to the step's script (4a in full); broad, a separate epic.
- 2d (A) drop the pre-stop fork wait, or one shared deadline under the limit.
- A, after the observation: the pre-stop offer wait feeds the frozen offer on the stop event; removing it changes live completion for every forked skill, and the incident's time split is unmeasured. Leaning 2a, with the by-construction fact (5 s + 5 s waits in an 8 s limit) recorded Off route.

## Pitfalls (A,B,C)

- A fourth terminal rule: change the gate only, delete the taskstop branch (B,C).
- The old refusal test and criterion survive: rewrite lost-receipt-replay.test.ts "criterion 2" (start-only refuses only when the transcript is not terminal) (B).
- Equal-ms resume race: judge by ledger position, unchanged event count under the lock (C, LESSONS 2026-10-17).
- Closing attempt 1 after a rerun (attempt 2) passed over the same units: unit outcomes must stay current (C Q2).
- Hook cancelled between claim and finalize: the 5-minute RECHECK_CLAIM_LIVE_MS lockout delays recovery (C Q1).
- Proofs by recorded transcript and ledger fixture, no sleeps or forced timeouts (A, signpost 5a).

## Open questions

- B Q1: did the incident worker end on a final reply with no open launch? Not observable here; the #533 fixture (final reply plus hook_cancelled trailer) is the nearest recorded shape (B V1).
- C Q2: does replaying attempt 1 regress attempt 2's unit outcomes?

## Where slots differ

- Fork 2: A and B lean 2a; C picks 2b.
- 1b trailer: A floated it; B and C reject.
