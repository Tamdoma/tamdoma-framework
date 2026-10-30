# Implementation report: capture-settle-trace

## What landed

Serial-solo, test-only leaf. One commit on `capture-settle-trace` over base `be6bb957cf`:

- `37a3263d57` `test(capture-settle-trace): record capture visit events on missing digest` — all code written and committed during `plan.synthesis` (the leaf has no product code); this pass refreshed, re-proved and verified it.

Changed file and reason:

- `.claude/skills/dev-cf-workers-deploy/test/deploy-core.test.ts` — new `captureTrace()` helper (`{ attach, mark, render }`) recording ordered Node-side page events with `+Nms` timestamps; the chained case gained a `newContext` spy that only attaches the trace; the doc-load case attaches the trace before its `/previous` goto wrapper; both cases pass `trace.render()` as the digest-`expect` message so the trace prints only on a missing digest. `unchanged-output.ts` is unchanged (criterion 3).

## Refresh

`git fetch origin` → `origin/main` still `be6bb957cf3881891699c27e267f612c89b69d20`; `git rebase origin/main` reported "Current branch capture-settle-trace is up to date." No move, no conflicts.

## Commands and results

- `check capture-trace-baseline: 0` — both cases pass at HEAD pre-change; `-t` regex selects exactly the two cases. (planning)
- `check capture-trace-break-before: 1` — deliberate break (`return;` at head of `settle()` in `unchanged-output.ts`, uncommitted) on unmodified tests: both cases fail `Received: undefined` with no trace text — the red for the missing behavior. (planning)
- `check capture-trace-break: 1` — same break on the traced tests: each failure prints `capture trace (ms from listener attach):` with ordered `+Nms` events ending `+Nms page close` then `+Nms captureSite returned`, still naming the missing digest (criterion 1 first half). (planning)
- `check capture-trace-green: 0` — break reverted, traced tests: 2 pass, zero `capture trace` lines (criterion 1 second half + criterion 2). (planning)
- `check capture-trace-green-head: 0` — same green/no-trace check rerun on the committed head `37a3263d57` this pass. Log: `implementation/check-capture-trace-green-head-1793320688805-3218347.log`.
- `akrogon verify` on committed head `37a3263d573c5cbb693b703eefd9892b7b9eb0c7`: **green** (receipt printed "verify leaf 37a3263d57…: green").

All criterion proofs ran in seconds; no slow runs, no in-branch fixes, no blocked checks, no env needs (`akrogon status` shows no `Missing:` lines).

## Done-criteria

1. Break → both cases fail with ordered timestamped trace ending `page close` → `captureSite returned`; restored code passes: `capture-trace-break` (exit 1, trace verified) + `capture-trace-green-head` (exit 0).
2. Passing run prints no recorded-event text: `capture-trace-green-head` greps full output for `capture trace` — absent, exit 0.
3. Fixtures and digest assertions kept; `unchanged-output.ts` unchanged: the commit diff touches only `deploy-core.test.ts`, and inside it only adds the message argument to existing digest expects; verified by `git diff` review and `frozen` state check passing the phase move.

## Limitations

- The trace tail guarantee relies on `pageClosed` dropping post-close page events; teardown `requestfailed`s after `context.close()` are intentionally unrecorded (plan D5).
- #495 remains open out of `sources`; this leaf only equips the next merge-verify red with the event order, per the binding decision.
