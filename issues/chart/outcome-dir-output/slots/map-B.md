# Map B: outcome-dir-output

## Root cause

One dispatch record holds its verdict in two fields with separate writers, and each reader picks one.

- C1 trigger. `evaluateUnits` accepts a directory because `existsSync` is true (`unit-outcomes.ts:537`). `artifactRevisionFor` calls `fileBytes` (`:224-231`), which rethrows `EISDIR`. That raise is deliberate (#413 K16, plan D5). It fires inside `withOutcomeLock` before `recordOutcomes`, so no unit of the dispatch gets an attempt.
- C2 why `passed`. `skill-completion.ts:283-289` catches the raise, writes `failure_evidence` with `hardBreak=true`, and continues. The verdict chain (`:424-448`) and its `failureEvidence` (`:382`) never read that error. `finalizeDispatchRecord` (`:834-851`) stamps `completion_outcome: passed`, the notice line, and `verified_units` from the log's own `done` list. `finalizeDispatch` never deletes `failure_evidence` (`hook-state-tracking.ts:941`). Specified so in `issues/closed/phase-outcomes/unit-outcome-evaluator/implementation/brief-2.md:13`: "never changes the existing failure-class ordering or returns".
- C3 two readers. Recheck `eligibility` reads `completion_outcome === 'passed'` (`recheck-completion.ts:699`), as does the log-collision guard (`pretool-skill.ts:406`). `checkManifestRule` selects on `failure_evidence !== undefined` (`advance-phase.ts:730`), then the unit store (`:728`, `:761`). Its refusal prints a recheck hint that recheck refuses.
- C4 wider class. The verdict comes from log and gates, the unit status from the evaluator, and nothing joins them. Any log-`done` unit the store does not hold `complete` (missing or empty output too) hits the same dead state when the producer reuses the handoff id (`design-prep.ts:339`).

## Forks

K1. What decides the verdict of a unit dispatch?
- a (pick) The evaluation: blocked when the evaluator raised or a log-`done` unit is not `complete`, with a code and the unit's `missing` list. Blocked records are already recheck-eligible and re-dispatchable, so recheck and pretool need no change. Could break: lanes that today pass with unresolved units and continue through new-id handoffs now read blocked (Q3).
- b Only an evaluator raise blocks. Leaves `passed` plus unresolved for missing outputs, the same dead end.
- c Recheck and log-collision read the unit store. A third reader of two facts, against attempt-outcome-record 1a.

K2. What is a directory in `outputs`?
- a (pick) A worker defect recorded on that unit: `unresolved`, `missing` names the path and says "directory, list its files". No raise. Raises stay for machine errors (EACCES, corrupt store). K1a makes it loud.
- b Keep the raise and let K1 block. One bad path drops the outcomes of every unit in the dispatch, and the message names no unit.
- c Skip or hash directories. Skip gives a silent partial fingerprint. Hash was rejected in #413 (traversal and inclusion rules in a shared evaluator). #875 adds nothing against that.

K3. The producer: the worker retypes `manifest.json`'s file list into the log.
- a The log lists only `manifest.json` and the evaluator expands the package. Removes the list, but teaches the shared evaluator a package kind and reopens B-package.8.
- b (pick) `check-site-design.ts`, the final gate the worker already runs, prints the exact `outputs` lines. The worker copies, never derives. Could invite: a paste that drifts after a late file write.
- c Reword the prose to "never list any directory". "Never list the package directory" already failed.

K4. Split. Pick: two independent leaves, K1 with K2 (evaluator and completer) and K3 (skill).

## Practitioner questions

- Q1 Which other subroutine `## Log` sections show directory outputs or directory unit paths? #413's intake left this open (`issues/chart/satellite-generated-design/INTAKE.md:700`). Free: grep them.
- Q2 After a blocked log-only defect, who edits the log, and does replay need a paid rerun?
- Q3 How many passed records in a saved walk state carry unresolved units today? Free: count them.
- Q4 Does `verified_units`, stamped from the log's `done` list, hand a retry ownership of pages the evaluator never proved?

## Pitfalls

- R1 Patching only `fileBytes` leaves C2. The next raise (EACCES, corrupt store) repeats it. K1a removes it.
- R2 The eval error is a hard break, so `attemptEvidenceClear`'s `carriesBreak` (`residue-triage.ts`) keeps the record failed even after a passing recheck. Record unit defects as non-break evidence and keep the break for machine errors.
- R3 Deliverable verification accepts directories (`issues/closed/log-contract/deliverable-obligations/plan.md:8`), unit outcomes reject them. One sentence in `renderLogFactsContract`, "`units[].outputs` are files", gives every side the same rule.
- R4 Old proofs pin the raise: `design-satellite-homepage/test/package-log.test.ts` and plan D5's "EISDIR rejects, not unresolved". The leaf replaces them.

## Earlier decisions

- D1 `issues/chart/satellite-generated-design/forks/package-contract.md` K16 and `issues/closed/satellite-generated-design/site-design-contract/plan.md:11,48`. New evidence against "EISDIR rejects": the reject lands as passed with no outcome.
- D2 `issues/closed/satellite-generated-design/site-design-producer/review-B.md` F1 found this EISDIR in review and repaired it with prose, "keep the existing file reader". #875 is new evidence: the prose did not cover sub-directories.
- D3 `brief-2.md:13` (C2). New evidence against.
- D4 `issues/chart/attempt-outcome-record/forks/outcome-verdict.md` 1a, 2a, 3a: `completion_outcome` decides, a hard break is never skipped. Stands. K1a applies it at the writer.
- D5 `learnings/LESSONS.md` 2026-10-18 lines (history `2026-10-18-outcome-store-attempt-idempotent.md`): "drop collide-blocking logs" is the same dead state worked around by hand. K1a retires it for done-but-incomplete units.
- D6 Open leaf `close-lost-stop` edits `recheck-completion.ts` and keeps unit-outcomes read-only. K1 and K2 touch neither. Add blocked-by only if its plan edits the verdict chain. `admission-reads-phase` (merged) kept "completion already passed" for passed records. Stands.

## Free proofs

- P1 C1: rerun review-B's check, `evaluateAttempt` over a scratch copy of the committed `homepage-chain/site-packages/site-1` with a directory line.
- P2 C2: in the `unit-dispatch-signal.test.ts` harness, complete a dispatch with a directory output and print the record. Expect `passed`, `failure_evidence`, one hard-break problem.
- P3 K1a: seed a blocked record, run recheck and a re-dispatch admission. Both admit.
