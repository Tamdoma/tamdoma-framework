# Map B: lost-stop-hook (#865)

Paths are under `.claude/` unless they start with `issues/` or `learnings/`.

## Root cause

- RC1 (consumer, the defect). `hooks/scripts/recheck-completion.ts:312` refuses a ledger entry that has a start and no stop. The worker-transcript rule that would prove the worker ended (`legacyTerminalEvidence`, `:400`) is gated on "no ledger entry" (`:585-602`, `:655-668`). A start event says nothing about ending, so a start-only entry knows as much as no entry.
- RC1 evidence that the gate is the wrong variable: the same rule already runs on a start-only ledger in two places. `:461-468` (deferred route, when a taskstop record exists) and `hooks/infrastructure/absent-child-proof.ts:28-29` (a child with "a retained entry without a terminal stop"). Only the dispatch's own worker is refused.
- RC2 (producer, why the stop is lost). `hooks/posttool/subagentstop-skill.ts:75-83` can wait 5 s (`FORK_WAIT_MS`, `hooks/infrastructure/effort-evidence.ts:910`) before the stop write at `:87`, inside an 8 s limit (`settings.json:250`). The start hook does one write. Under load the start lands and the stop does not.
- Loop: load loses a stop, the close refuses, the operator reruns the batch (paid, more load), and the first attempt still blocks.

## Forks

K1. What proves a worker ended when its latest ledger event is a start?
- O1 (pick). The existing transcript rule, unchanged: ends on a never-offered `end_turn` final reply or own handback, no open launches. Reason: no new rule, one gate changed. Could invite: a worker resumed at that instant gets completed. The checked bind-and-claim write (`:607`) and "terminal entry is last" already bound that, and the no-ledger route carries the same exposure today.
- O2. O1 plus a required `hook_cancelled` SubagentStop trailer. Ties recovery to a harness attachment shape and misses a hook that died silently.

K2. Does recovery write a stop into the ledger?
- O1 (pick). No. Judge at replay, ledger untouched.
- O2. Synthesize the stop. Rejected before as "invents a host event, second writer". #865 adds no evidence against that.

K3. Does the hook change?
- O1 (pick). No. Any hook can be cancelled, so recovery is needed regardless, and with K1 a loss costs one printed command.
- O2. Hook appends the raw stop only, completion moves to the close script. Removes the class and fits lock 4a, but touches every forked skill. Open it only if Q2 and Q4 show a rate.

K4. Which predicate, and where?
- O1 (pick). One predicate, "latest ledger event is a start", used by all three replay routes. It subsumes `taskStopWithoutLedgerStop` (`:461-464`), which is then deleted. It also covers a stop lost after a resume, refused today as "still running" (`:314-315`).
- O2. Only "no stop at all". Leaves the resume case and keeps the taskstop special case.

## Practitioner questions

- Q1. Did the incident transcript end on a never-offered final reply with no background launch? If the batch launched a shell or child, O1 refuses with "recorded launches still open" and #865 stays unfixed. The transcript and ledger are not on this host.
- Q2. Where did the 8.8 s go: bun start, the 5 s offer wait, or the lease lock?
- Q3. Which other readers treat a missing stop as running? `workflow/scripts/stop-excluded-worker.ts:591` exits 3 on an uncompleted dispatch. `workflow/scripts/advance-phase.ts:543` only labels.
- Q4. How many `hook_cancelled` SubagentStop trailers exist across recorded walks?

## Pitfalls

- P1. A fourth terminal rule. Removed by changing the gate only and deleting the taskstop branch.
- P2. The old refusal survives next to the new route. `hooks/tests/lost-receipt-replay.test.ts:767-776` and criterion `issues/closed/lost-completion-replay/lost-receipt-replay/brief.md:16` are rewritten: start-only refuses only when the transcript is not terminal.
- P3. A timeout raise next time. Lock 5a forbids it, and K1 removes the pressure.
- P4. Harness changes the terminal entry shape. The rule then refuses, which is the safe side. Not gating on the trailer (K1 O2) keeps one shape dependency instead of two.

## Earlier decisions

- E1. `issues/chart/lost-completion-replay/forks/lost-receipt.md:35,43` rejected "a transcript fallback when the ledger has a start but no stop (widens the terminal rule; B)". #865 is new evidence against it, and the rule is already this wide at `:461` and for children. Reverse.
- E2. `issues/chart/satellite-walk-unblock/forks/dispatch-close.md:26` dropped a retry for a lost SubagentStop "because the repaired replay closes the record without it". #865 falsifies that premise for start-only. The retry stays dropped, and K1 makes the reason true.
- E3. `issues/chart/stale-dispatch-close/forks/forked-final-reply.md:24` rejected a synthesized stop and DONE-log-only completion. Both stand (K2).
- E4. `issues/chart/hook-budget/forks/hook-work.md:34,43` (#488): the 8 s limits have no recorded rationale, and gates left the hooks. Stands under 5a.
- E5. `learnings/LESSONS.md:90`: "a stop-driven completion path alone leaks the dispatch". #865 is the second instance of that class. `LESSONS.md:25`: judge by ledger order, which K4's predicate does.
- E6. `issues/open/walk-stop-truth/`: no leaf covers a cancelled stop hook. `step-halts/halt-record` (ready-for-solve) also edits `recheck-completion.ts`, which is a merge-order contact and not a dependency.

## Free observations

- V1. The gate is the only blocker: the #533 fixture (`lost-receipt-replay.test.ts:945-1000`, final reply plus `hook_cancelled` trailer) passes on the no-ledger route, and test `:767` shows that adding one `recordAgentStart` flips it to "no recorded stop".
- V2. The trailer is already skipped when picking the terminal entry: `effort-evidence.ts:223-232`, commit `cefeb208bc`.
- V3. Start-only already takes the transcript rule on main: `git merge-base --is-ancestor be0ab1c2d1 HEAD` returns true. It is not in `cddfcc1`.
- V4. Q1 on the filing host: the last attributed entry and launch count of `agent-a04e93e1c6f79d4da.jsonl`. Not observed here.
