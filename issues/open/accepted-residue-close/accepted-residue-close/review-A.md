# Review A — accepted-residue-close (initial, blind)

Base `08e322db25`; reviewed head `fe8ff5b40d` (5 commits). Verify receipt on the
reviewed head: `verify leaf fe8ff5b40d4a0d1c60d54b46ad203859523bf25e: green`
(recorded in implementation/report.md).

## Fixes

- **F1 — `residueExcused` ignores attempt leftovers that are not coverage obligations.**
  `skill-completion.ts` (U1 diff, ~line 332) computes the excuse as
  `facts.coverage.obligations.every(obligation → ≥1 live accepted-current leftover)`.
  `recordLeftoverProblems` (same file, ~line 557) also emits a `leftover` problem for each
  `units[].findings` entry, attributed to the same attempt, `location` = the same log,
  `acceptable: true` — a real product shape: `log-facts.ts` permits `coverage: residue`
  beside non-empty `units[].findings` (no contradiction rule; the facts contract lists
  `findings` as a normal unit field).
  Realistic source: a real unit-route skill's PARTIAL log carrying both a residue list
  and unit findings (real model/worker output the system is designed to consume), with the
  operator accepting the coverage items but not the unit finding — the same user action
  the leaf's own C2a test exercises, one problem kind over.
  Consequence today: `residueExcused` is true because it only iterates
  `coverage.obligations`; the close proceeds end to end — `advanceFromChecked`
  (hook-state-checkpoint.ts) checks slot/entry only and never consults triage problems,
  and `attemptEvidenceClear` is consulted only on the `advance-phase.ts --from` /
  supersede paths, not on the ordinary auto-advance this leaf uses. The phase advances
  with a live unaccepted problem silently left behind — exactly the class criterion 2's
  "blocks when any residue obligation is not accepted" arm and the design's "in the same
  shape as the accepted gate-finding excuse" (which requires ALL produced findings
  accepted-current, `gateExcused` ~line 372) name.
  Criterion hit: done-criterion 2; design D1's "same shape" clause.
  Smallest fix inside D1's scope: the excuse must also require every live (non-retired)
  `leftover` problem attributed to this attempt's log (`location === logPath`,
  `dispatch === window_key`) to be accepted-current — i.e., keep the obligation `.every`
  and add the attribution-side `.every` over `readTriageProblems()` leftovers. A unit test
  case belongs beside the C2 cases in `promotion-recheck.test.ts` (residue log with a
  `units[]` findings entry, only the coverage items accepted → recheck blocks). Note the
  test rule binds B's repair differently — this is A's own done-criterion gap, so the new
  case rides B's reproduction-test rule or hands back to A as a missing-case item.

## Nits

- **N1 — `residue-close-docs.test.ts` asserts full prose phrases** (`route-bound
  verification gates`, `shared promotion`) beyond commands/fixed references. Wording
  coupling that does not fail today; the check.review bar lists prose-wording tests as
  rejected except literal commands/numbers/fixed references. Deferred because the phrases
  are near-literal API names, not free prose. Promotion evidence: a same-meaning doc edit
  (e.g., "route gates" instead of "route-bound verification gates") turning the test red
  while the documented behavior stays correct.
- **N2 — report.md does not name the verify receipt filename**; it quotes the green line.
  Trivial traceability gap, no correctness impact.
- **N3 — `recheckCommand` reads `recorded` problems' `dispatch` only for the selector; a
  recorded problem with `dispatch` set but the record archived** falls back to `--step
  <phase>`, which then scans candidates — acceptable behavior, noted for completeness.

## Audit notes

- Diff reviewed whole: `skill-completion.ts` (+25/−3), `record-residue-acceptance.ts`
  (+29/−3), `advance-phase.ts` header (+4), two runbook lines, three test files.
- Correct-by-construction verified: `LOG_RESULT_FAILED`/`LOG_FACTS_UNRESOLVED` unreachable
  through the excuse (`residueExcused` computed only on `LOG_RESIDUE`); a fresh gate
  failure produces an unaccepted checker finding → `gateExcused` false → `GATE_FAILED`
  kept (C3); `recordUnattributedFailureProblem`/`recordDispatchSkillFailure` early-return
  on null evidence unchanged; `LOG_RESIDUE` still blocks on every non-excused arm.
- `recheckCommand` derivation correct for all four arms incl. `direct-mode` → `rec.skill`
  and multi-dispatch fallback to bare `--step`.
- U3's shebang removal was a scope error repaired by A (`fe8ff5b40d`): the real defect was
  the committed test's `/^\/\*\*/` anchor; corrected to tolerate the `#!` line. The
  correction carries a `Test-Change:` trailer citing the real source.
- Refresh history honored: proofs rerun on the rebased head; the base-side upstream
  commits touched no leaf surface.
- No AREA.md files in the diff; documented-behavior pass: the three edited docs now match
  code (the prior "attempts the allowed transition" claim was false and is removed).
- No `grants[]` rows, no `.env` reads, no paid/live launches; 3 worker subagent launches
  recorded in report.md.
- `Test-Change` trailers present on the two commits touching old test paths plus the new
  test file's correction commit; trailers judged by B.

## Verdict: fix

F1 is a same-class escape of the criterion-2 guard on a real input shape.
