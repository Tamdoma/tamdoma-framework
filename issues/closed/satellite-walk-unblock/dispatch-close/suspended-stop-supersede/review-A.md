# Review A: suspended-stop-supersede

Base: `96998448691a551a577187c5fa1bb36202e498c9` (AKROGON_BASE, = origin/main at review)
Reviewed head: `fc5a3a56ac282bb0af4b9471178b11f611cb7b8e`

## Scope reviewed

`fc5a3a56a` (fix), `8bd243d3be` (test correction), `b4896f2f90` (seeded tests): `.claude/hooks/scripts/recheck-completion.ts` +24/−4, `.claude/hooks/tests/phase-advance-replays.test.ts` +89/−1.

## Verdict: ready

## Evidence

- D1–D3: trust branch placed inside `rejudgeLatestWorkerStop` after `noStartAfterStop`, returning `entry.handback?.message ?? latestStop.message ?? suspended_stop.last_assistant_message` with `recovered: []`; suspended outcomes keep the `evaluateAgentStopBefore` + `proveAbsentChildTerminal` path verbatim. One guard in the shared re-judge covers all three replay routes, matching the design's "replay trusts that stored outcome".
- D4: header + function comments describe the ledger-position rule; no other files touched.
- D5 confirmed on the live surface: `replaySuspended` passes `rejudge.terminal.evidence` into `completeDispatchResult`; no plumbing gap.
- Criteria: C1 (`c1-final: 0`), C2 (`c2-final: 0`), C3 (`c3-final: 0`, pre-existing `running shell stays unresolved` test proves it), C4 (`c4-final: 0`) — all on head `fc5a3a56a`. Red-first at plan.synthesis: `c1-terminal-supersede-red: 1`, `c4-equal-at-red: 1` with the refusal line `unresolved: background shell sh-a still running; background shell sh-b still running`. Regression: `phase-advance-replays-full-v2: 0` (45 pass), `pruned-child-replay: 0` (12 pass).
- `akrogon verify` on head: green.
- Trailers: `b4896f2f90` and `8bd243d3be` carry `Test-Change:` trailers; the correction cites the real observed behavior (departed-phase record deletion makes `completed_at` unreadable; the test asserts the phase move like C1).
- Docs: no doc or AREA.md names the suspended-replay behavior (`grep suspended|suspended_stop` over docs/.claude docs/README/skills hits only an unrelated wordlist); `advance-phase.ts` `runningWorker` reads `suspended_stop`/`completed_at` and needs no change — the record completes so the refusal source is gone.

## Judgment notes

- The standing dissent in the design ("a later terminal stop + handback alone must not clear launched shells") is honored the way the design requires: trust rests on `recordAgentStop`'s live judgment of that stop's own tasks, not on the snapshot or the handback.
- `recovered: []` is correct: a stored-terminal verdict already had its children ledger-proven at record time; nothing left to recover.
- Deletion semantics verified: on a successful `replaySuspended`, the phase advances and `advance-phase` prints `already left` — the criterion-1 leg's `not 'still running'` assertion sits on the post-move output, which is what the criterion names.

## Findings

No Fix. No Nit carried to a lesson (nothing reusable beyond what LESSONS 2026-10-17 already records).
