# Map merged: outcome-dir-output

Sources: slots/map-A.md, map-B.md, map-C.md. Read at 5351fc6f3f, 2026-11-24.

## Root cause (A,B,C)

- `fileBytes` (`unit-outcomes.ts`) maps only ENOENT to null; a directory output passes `existsSync` in `evaluateUnits`, then `artifactRevisionFor` / `domainCheck` raise EISDIR inside `withOutcomeLock` before `recordOutcomes`, so no unit of the dispatch is recorded (B,C: siblings dropped too). The Bun message names no path (A, observed Bun 1.4.5).
- `skill-completion.ts` catches the raise into `recordDispatchSkillFailure(..., 'unit-outcomes eval error: ...', true)`: `failure_evidence`, an `execution` hard break and a triage problem (B,C). The verdict chain never reads it; the later `recordDispatchSkillFailure(dispatch, null, ...)` is a no-op; `finalizeDispatchRecord` stamps `completion_outcome: passed` (A,B,C). Specified so in `issues/closed/phase-outcomes/unit-outcome-evaluator/implementation/brief-2.md` ("never changes the existing failure-class ordering or returns") (B).
- Readers split on one record: recheck `eligibility` and pretool log-collision read `completion_outcome`; `advance-phase.ts` `checkManifestRule` reads `failure_evidence`, then the unit store (A,B,C). With the hard break, `residue-triage.ts` `attemptEvidenceClear` (`carriesBreak`) keeps the attempt unclear even after a same-attempt replay (B R2, C; A checked the function).
- Wider class (B C4, A F3): a log-`done` unit the store does not hold `complete` (missing, empty, page evidence or review parse failure: `domainCheck`'s only not-ok paths, A read) still passes the verdict, giving the same dead state. A unit the log marks failed is not in this class.
- Producer: the design worker hand-copies `manifest.json`'s file list into `units[].outputs` (`site-design.md`, `site-design-repair.md` `## Log`); "Never list the package directory" already failed on `fonts/<family>` (A,B,C). `declaredFiles` in `_shared/libraries/site-design.ts` already computes the list (C).

## K1 Verdict of a unit dispatch

- a: blocked when the evaluator raised or a log-`done` unit is not `complete`, with the units and their `missing` in the evidence. Blocked already opens log-collision re-dispatch and recheck eligibility; recheck and pretool unchanged. (A,B; C picks the raise half, see C's 2b)
- b: only a raise blocks. (C's F1a scope) Leaves passed + unresolved for missing outputs, same dead end. (A,B against)
- c: recheck reads `failure_evidence` or the store. Keeps two homes. (A,B,C against)

## K1' Hard break on the blocked evaluator path

- non-break (C pick; B R2 for unit defects): blocked with `hardBreak = false`, like `LOG_FACTS_UNRESOLVED`, so a same-attempt recheck after a fix can clear `advance-phase`. (A agrees for both unit defects and evaluator raises: a blocked verdict already stops progression, the break adds only "never clear after replay".)
- break for machine errors (B): EACCES or a corrupt store keep `hardBreak = true`. Differs from A and C.

## K2 A directory in `units[].outputs`

- a: the evaluator records the unit `unresolved`, `missing` names the path with "directory, list its files"; no raise; raises stay for machine errors. K1a makes it blocking. (A,B)
- b: reject at log parse (`log-facts.ts` `UnresolvedLogFacts`, stated in `renderLogFactsContract`), `fileBytes` strict. (C pick) A against: the parser is text-only and would need filesystem reads for every skill; with K1a the evaluator path is already blocking and non-break.
- c: skip or expand the directory. Reverses #413 K16, hashes sidecars like `.fontsource.json`. (A,B,C against)

K16 (`issues/chart/satellite-generated-design/forks/package-contract.md`): "declare the package files as outputs ... Delete the catch-all in `fileBytes`". The decision's result is "no swallowed miss"; the raise was the means. K2a keeps the result loud and named (A). B: new evidence against the raise as written (D1, D2).

## K3 Producer

- a: list only `manifest.json` and the evaluator expands the package. Package kind in the shared evaluator, reopens K16. (A,B against; C option i)
- b: `check-site-design.ts` (the final gate the worker already runs) prints the exact `outputs` lines from `declaredFiles` on exit 0; the prose says copy them. (B pick, C option ii) Cost: a paste can drift after a late write.
- c: reword prose. Already failed. (A,B,C against)
- C option ii variant: the gate writes the log via `writeLogFacts`. A against: the gate is the shared validator also run at build (K6); writing logs gives it a second job.

## Split (B K4; A agrees)

Two independent leaves under one issue for #875: evaluator plus completer (K1, K1', K2), and the design skill producer (K3). No blocked-by between them.

## Open questions

- Q1 (B,C) Does any skill's `## Log` legitimately list a directory in `units[].outputs`? Free grep before handoff.
- Q2 (B) Does `verified_units`, stamped from the log's `done` list, need to change? Under K1a a blocked verdict clears it (`finalizeDispatchRecord`).
- Q3 (C) Should `deliverable-verification.ts` reject directories when the obligation is not a directory? (A: out of scope unless a criterion needs it.)
- Q4 (B,C) Old proofs pin the raise: `design-satellite-homepage/test/package-log.test.ts`, `unit-outcomes-declared.test.ts` (EISDIR rejects). The leaf replaces them.

## Pitfalls and removal

- Patch only `fileBytes`: the next raise repeats the dead state. K1a. (A,B,C)
- Hard break makes replay unrepayable. K1' non-break. (B,C)
- A recheck special case: second home. K1c rejected. (A,B,C)
- A hook rule in `validate-log-route.ts`: wrong layer and misses `design-logs/`. (C)
- Landing contact: `issues/open/walk-stop-truth/step-halts/halt-record` edits `log-facts.ts`, `skill-completion.ts`, `recheck-completion.ts`; `issues/open/lost-stop-hook/close-lost-stop` edits `recheck-completion.ts`. K1 leaves recheck untouched; merge order only. (C, B D6)

## Earlier decisions

- #413 K16 and `issues/closed/satellite-generated-design/site-design-producer/review-B.md` F1 (prose repair of this EISDIR): new evidence that prose did not hold. (B,C)
- `issues/chart/attempt-outcome-record/forks/outcome-verdict.md`: `completion_outcome` decides. Stands; K1a applies it at the writer. (B)
- `learnings/LESSONS.md` 2026-10-18 (history `2026-10-18-outcome-store-attempt-idempotent.md`): "drop collide-blocking logs" is this dead state worked around by hand; K1a retires it for done-but-incomplete units. (B,C)

## Where slots differ

1. K2 location: evaluator (A,B) vs log parse (C).
2. K1' machine errors: break (B) vs non-break (A,C).
3. K1 scope: C's map did not pick blocking on log-done-but-unresolved units, but named the trap K1a removes.
