# Brief: close-lost-stop

## What

`recheck-completion.ts` closes a forked dispatch whose worker's latest ledger event is not a `stop`, the state a cancelled SubagentStop hook leaves (#865):
- every replay route (`replayForkAttempt`, `replayForkCompletion`, `replayDeferred`) judges such a worker with the one existing `legacyTerminalEvidence` transcript rule;
- when the ledger holds a `start`, the transcript's terminal entry must carry a timestamp and no ledger `start` may sit at or after it, else the replay refuses `worker <id> still running`;
- `taskStopWithoutLedgerStop` and the refusals in `rejudgeLatestWorkerStop` this makes unreachable are deleted;
- `bindAndClaimDispatchAttempt`'s two ledger branches become one comparison: the ledger's last event position at write time equals the judged position, -1 for no event.

`subagentstop-skill.ts` calls `refreshLease` directly after `recordAgentStop` instead of before it. Nothing else in the hook changes.

## Why

The SubagentStop hook is the only writer of a worker's ledger stop, and the harness cancels it at its 8 s limit. Under load a finished worker keeps only its `start`, `recheck-completion` refuses `no recorded stop`, the phase cannot close, and the operator reruns the batch, which still leaves the first attempt blocking (Tamdoma/tamdoma-framework#865). The lease refresh can wait up to 5 s on its lock before the stop is written.

## Done-criteria

1. A finished worker whose ledger holds only its `start`, or an entry with no events, closes: `recheck-completion.ts` prints `completed` for the exact attempt, its unit outcomes land and `advance-phase` closes the phase. This holds through an unbound and a claimed record for a transcript ending on the worker's handback and for one ending on a never-offered final reply followed by a `hook_cancelled` SubagentStop trailer (the #533 recorded shape), and through a deferred taskstop record for a handback transcript (the deferred route stays handback-only). Proof: the replay's own test on recorded transcript and ledger fixtures, red first.
2. Each case refuses with its reason and claims nothing: a transcript ending on a tool call or holding an open async Agent launch; a ledger `start` at or after the transcript's terminal entry, including ledger `[start, stop, start]` and an equal millisecond (`still running`); a terminal entry without a timestamp when the ledger holds a start; a ledger event appended between the judged read and the bind-and-claim write. Proof: the same test, each a deliberate break.
3. When a second attempt over the same units has passed, closing the first attempt leaves every unit complete and lets `advance-phase` close the phase. Proof: the same test.
4. With the session lease lock held by another process and never released, a SubagentStop for a bound worker records its ledger stop before the hook emits its lease-refresh skip warning. Proof: the hook's own test reads the order of the two recorded facts; no sleep or time bound stands in for the order.
