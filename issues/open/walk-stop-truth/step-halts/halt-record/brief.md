# Brief: halt-record

## What

`verify-rendered-review.ts` and `prepare-rendered-review.ts` (`.claude/skills/test-audit-satellite-network/scripts/`) write their log on every exit after the handoff is read, from one exit path through `writeLogFacts`: `result: DONE` and `coverage: complete` on success; `result: FAILED`, `coverage: complete`, one new log fact `halt: <CODE>` and the halt message in the body on a halt. Their hand-written log blocks are deleted. Completion surfaces a log's `halt` code as that halt instead of `LOG_RESULT_FAILED`. A run that returned without its log is recorded `NO_LOG: returned without its log`; the hook code `killed-run-no-log` and its "treating the run as killed" message are renamed to match, and every reader of the old `killed run:` prefix also reads the new one.

In `verify-rendered-review.ts`, evidence-validity halts (missing, stale or invalid review) stay fail-fast. Repair-required findings (page content, entry photo, converged home photos) are collected; the design-request merge then runs and writes as today (a request, or a blocked row when the allowance is spent); then one halt names every class with its route and the requests written, with no `repairs.json` envelope on that halt. A `same_design` pair involving a site in a halting convergence group writes no row in that round.

## Why

#854: a halted review step leaves no log, so completion reports a killed run and the operator reruns a paid step to learn the halt code. #862: the photo and convergence halts throw before the design findings are merged, so each round shows one class and the same header findings return four rounds in a row. One exit path and one halt per round remove both hidden states.

## Done-criteria

1. A halted rendered-review step leaves a log that completion reads as its halt: a fixture run of each script that halts writes a log the completion parser accepts with `result: FAILED` and `halt: <code>`, and completion reports that code, not `LOG_RESULT_FAILED` or a killed run. Proof: own test, failing before the change.
2. A failed log write never replaces the halt: with an unwritable log path the script exits with the halt's own code and message. Proof: own test.
3. One verify round with page-content, entry-photo and design findings halts once, its message listing each class and route, with `design-review-request.json` written and no `repairs.json`. Proof: own test, failing before the change. The two assertions pinning the old order are deleted with this reason.
4. A `same_design` pair involving a site in a halting convergence group, with no per-site design finding, writes neither `design-review-request.json` nor `homepage-design-blocked.json` in that round. Proof: own test.
5. A returned run with no log is recorded `NO_LOG: returned without its log`; that record replays through `recheck-completion.ts` and counts in `isKilledRecord` and `stop-excluded-worker.ts` as a killed record does today, and the recheck hint in `skill-completion.ts` names it; a dead-session close still records `killed run:`. Proof: own tests at each reader.
