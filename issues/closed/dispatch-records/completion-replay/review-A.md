# Review A: completion-replay

Base `fabb2d1be`, reviewed head `45c0c842e`. Verdict: **fix** (2 Fixes, 3 Nits).

Verification evidence kept under `implementation/`:
- `check replay-plan-tests: 0` — `implementation/check-replay-plan-tests-1792272254125-1909163.log` (106/0 on rebased head).
- `check promotion-recheck: 0` — `implementation/check-promotion-recheck-1792272257597-1912995.log`.
- `check denied-dispatch: 0` — `implementation/check-denied-dispatch-1792272257884-1913839.log` (merge-side suite green after the advance-phase merge).
- `check hooks-selftest: 0` — `implementation/check-hooks-selftest-1792272305124-1914623.log` (3881/0).
- `verify cheap: 0` — `implementation/check-cheap-1792272335500-1965286.log`; receipt `verify leaf 45c0c842e...: green`.

Docs: `invoke-contract.md` names the selector form; the `--step`-only claims in it
and `verification.md` stay true. No other doc claims the changed behavior; no
AREA.md in the diff.

## Fixes

### F1 — killed ledger path completes a record whose worker stop was never terminal

Source: real harness sequence — a pinned worker is suspended (latest ledger stop
outcome `suspended`, e.g. a still-running background child), then killed before
the retained suspension clears; the log lands after the kill. Replaying that
record takes the `hasLedger` branch in `replayKilled`
(`recheck-completion.ts`), which checks only `no later start` and then calls
`completeDispatch`: the stop's `outcome` is never looked at, and
`evaluateAgentStopBefore` is never run. Result: the record is re-completed to
`passed` on a verdict (suspended) that is not terminal evidence — exactly the
invariant brief criteria 3 and 5 and design R1/D4 pin down ("the worker's
latest recorded stop passes the rule"; "an old completed_at and a later log are
never terminal authority"). Consequence today: the one command that exists to
correct blocked records silently manufactures a passing completion for a
worker whose suspension is still live. Criterion hit: 5 (and the rule in 3).

Note: re-judging by `evaluateAgentStopBefore` with `beforeAt` = the latest
stop's `at` is deterministic given the recorded `outcome` — the filtered child
set is the same one the live capture judged — so `latest.event.outcome ===
'terminal'` is the equivalent check and the minimal repair. (The retained
`suspended_stop` fields are only valid for the suspended-replay path, whose
own `at` they describe.)

### F2 — `verified; still waits` is printed when the attempt itself failed verification

Source: real sequence — a killed record whose log lands, replayed while a
second same-phase dispatch is still unfinished. `reportAfterCompleting` runs
the `stillWaiting` branch before the blocked branch, so the report prints
`verified; phase '<step>' still waits on: ...` for an attempt the completer
just blocked (`completion_outcome: 'blocked'`, `failure_evidence` set).
Criterion 2 exists to separate "this attempt verified, the phase still waits"
from failed verification; the implemented order prints the verified label on
the failed-verification case. Consequence today: the parent agent reading the
report is told the attempt verified when it did not — the report is an
operator/parent decision input, so the label inverts the fact. Criterion hit: 2.

## Nits

### N1 — suspended/killed replays pass `handoff_path` as `argsPath`

`replaySuspended`/`replayKilled` call `completeDispatch` with
`argsPath: dispatch.handoff_path` (`/.spec/...`) while the completion path and
the old script use `window_key` (`.spec/...`). `evaluateAttempt` normalizes
both, but `handoffPath` strings are stored into gate/leftover problems, so a
replay can emit a different problem identity than the live completion would
have. Align to `dispatch.window_key`. Deferred pending-proof: none — wording
only.

### N2 — `reportVerified(before, ...)` takes an unused `before` parameter

Dead parameter; drop it. No behavior impact.

### N3 — `replayKilled` could reuse `noStartAfterStop`

The manual `events.slice(lastStopIndex + 1).some(kind === 'start')` re-implements
the helper used in `replaySuspended`. Cosmetic.

## Test-Change trailers in `fabb2d1be..HEAD`

- `46e436015`: trailers for both test files, cited (new cases for criteria 1-8).
- `45c0c842e`: trailer for `phase-advance-replays.test.ts` fixture corrections
  citing real-run causes; `phase-advance-decisions.test.ts` last touched by
  `46e436015` which carries its own trailer. Judged consistent.
