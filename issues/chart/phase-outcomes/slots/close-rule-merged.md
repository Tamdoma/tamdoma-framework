# close-rule merged round (A + B)

Sources: A research (advance-phase.ts:224-280, 393-415; skill-completion.ts:120-140; batch-size-fit.ts:80-100; phase-advance brief.md:17-25), B blind round slots/close-rule-B.md.

## Q1 · Should a phase close when every current unit has a proven result, or only after clean attempts cover all retained work?

Evidence (A,B): the close requires every failed record's units covered by a later clean record (advance-phase.ts:259-276); the retry builder re-emits only missing outputs (batch-size-fit.ts:89-96); so a 5-of-6 residue batch can never close (#159). A failed dispatch carries one whole-dispatch failure string (skill-completion.ts:131-169), so the 5 written files are not yet 5 proven successes (B).

- 1a (recommended, A,B) Close against current obligations keyed by walk, phase and unit, with evidence bound to the artifact revision. Attempts stay as history and cost evidence. A retry supplies only missing or unresolved units. Operator-artifact admission (selection S3) supplies mockup generation evidence. Cost: the shared evaluator must produce per-unit outcomes; uncertain units stay unresolved until checked.
  - A addition: the cheapest honest per-unit source is the batch log's structured Coverage line. Batch workers name residue by unit_id (`Coverage: residue: <unit_id>; ...`), validated against the dispatch's unit ids. Units the dispatch owned and did not name, with output present, are proven by that same log. Killed runs (no log) prove nothing, so their units stay unresolved. Ties to log-contract chart (log-template fork).
- 1b (B) Keep attempt-based full supersession for retained work and let the retry builder rerun already-written units. Cost: repeats good work, may overwrite checked results, and every future subset-repair producer recreates the deadlock.
- 1c (A, not recommended) Stopsol patch: exempt residue-log failures from supersession and trust file presence. Cost: infers success from file existence (B challenge), leaves killed-run partial files trusted.

Pitfalls avoided (A,B): history never rewritten as success; a later failed attempt or changed input voids a prior pass; walk ownership prevents an old selection retiring a new walk's work; attempt records preserved before hot-registry cleanup (hook-state-checkpoint.ts:569-583, hook-state-tracking.ts:69-81). Done-criteria replay: 5-success/1-residue then 1-unit retry closes; killed run with partial file stays unresolved; failed retry after pass reopens; operator-artifact admission without a fake dispatch. Revises lock L02 criterion 9 coverage/supersession; keeps checkpoint approval, entry freshness, cohort barrier and gate-envelope rules.

## Q2 · After a design is picked, does the orchestrator stop excluded workers or let them finish?

Evidence (A,B): close refuses pending HALT, verification, effort and deferred signals before coverage (advance-phase.ts:393-415, 485-492); HALT and verification records carry no dispatch or unit origin (hook-state-core.ts:60-79, 111-126); the output guard accepts any live window for a forked caller (validate-orchestrator-work.ts:340-343), so a still-running excluded worker could write over the selected file.

- 2a (recommended, A,B) Record retirement, block new excluded dispatches, stop each excluded worker through its recorded task identity (parallel.md:104-106), and require confirmed termination before close or any write that could collide. Mixed batches: stop, keep only proven selected-unit results, retry the rest per Q1. Cost: interrupts some useful mixed work; a failed stop is a recovery hold. Needs a pre-handoff proof that the stop path ends a disposable worker's writes.
- 2b (B) Retire immediately but let excluded workers finish within the round deadline; delay close and conflicting writes until they end. Cost: spends tokens on rejected work and delays the operator.

Both (A,B): new HALT/verification signals carry origin (dispatch, units). Only signals proven to concern excluded work retire; selected or shared or unknown-origin signals stay blocking. Retirement is recorded as retirement, never as accepted residue or a passed review. Late receipts record history and cost only.

## Challenge check
- B: HEAD has no per-unit outcome, so 1a must not infer quality from file existence; A's structured-Coverage source answers this only if log-contract makes unit ids mandatory in batch residue lines.
- B: 2b keeps useful mixed work; 2a is chosen because the output guard cannot isolate a live worker from the selected file.
- Open later forks: accepted-residue, review-outcome.
