# Review A: admission-reads-phase

Initial review, blind. Base: origin/main 889c3e2cb7. Reviewed head: 8ee2057bef.

## Diff judged

5 files, +85/−203: `validate-phase-sequence.ts` (DONE-log machinery out, refusal + recheck hint in), `hook-state-tracking.ts` (export), `recheck-completion.ts` (eligibility split), 2 test files (planning commit + A's repair commit restoring `blueprintNamesEquivalent`).

## Criterion-by-criterion

- **C1** (next-slot refused, DONE log on disk): tests 18/19 red before (`check admission-tests-red: 1`), green on head (`check admission-tests-green: 0`, 22/22). Same-slot/backward/recorded-skip admits stay covered by kept tests. Met.
- **C2** (refusal names open phase; recheck only with open record): the blocked branch appends ` recheck with bun .claude/hooks/scripts/recheck-completion.ts --step <openPhase>` gated on `blueprintHandoffPhase(record) === openPhase && (completed_at undefined || completion_outcome !== 'passed')` — matches the design's open-record definition verbatim. Met.
- **C3** (phase-mismatch message): eligibility split correct; passed keeps 'completion already passed' (existing tests green); `phase a1 is not current (a2)` asserted. Met.
- **C4** (identifiers gone, allow tests removed): grep 0 hits (`check admission-grep-green: 0`); Test-Change trailers on 3d9c21ff5a cite criterion 4 for deletions and the skip-coverage updates. Met.

## Checks and contracts

- `akrogon verify` green on 8ee2057bef (receipt exists).
- No AREA.md in the diff. Changed-behavior doc check: no doc names DONE-log admission or 'completion already passed'; `invoke-contract.md`'s recheck description remains accurate. No documented behavior changed.
- Locked decisions: pre-entry refusal (`opened_at <= phase_entered_at`) untouched in `posttool-core.ts`; adjacent-move recorded-skip allow kept; `blueprintNamesEquivalent` correctly retained for the mismatch check (A's repair commit — U1's strict-equality would have refused shorthand names outside leaf scope).
- No paid runs: no `budget.jsonl` reconciliation needed.
- Planned tests ran on the committed head after the last source change; no skipped/filtered cases.

## Findings

**Fixes: none.**

**Nits:**
- N1: the open-record lookup can miss when a record's handoff file is deleted or unparseable (`blueprintHandoffPhase` → null → no hint). Consequence today: a phase-level refusal loses its recheck hint only; admission correctness unaffected. Deferred — conservative by construction (a record whose phase can't be proven shouldn't be named). Promote if a real walk shows a stuck phase with unparseable handoff records and no hint.
- N2: `matchFor` in `recheck-completion.ts` still duplicates `blueprintHandoffPhase`'s logic inline rather than importing the now-exported helper. Maintainability Nit only; no behavior gap today.

## Verdict: ready
