# Review A: phase-stamp-fixtures

Base `b68bc3273` (`AKROGON_BASE`). Reviewed head `3e5b444c8`. Logs are relative to the leaf folder.

## Diff

The only changed file is `.claude/hooks/tests/foundation-split-acceptance.test.ts`.

- `abbf99e51` adds the forced handoff mtime (write time minus 10 ms).
- `3e5b444c8` back-dates `blueprintState` to `Date.now() - 1000`.
- Both commits carry `Test-Change:` trailers.

The diff matches D1 and D4. It leaves `validate-phase-sequence.ts` and the production stamp writers untouched, as design requires. No documented behavior changed: the diff touches one test fixture and no doc describes it.

## Verification

- Criterion 1, base: red with #740's block (`check c1-base-red: 1 implementation/check-c1-base-red-1795162310002-820153.log`).
- Criterion 1, head: green 4/4 (`check c1-head: 0 implementation/check-c1-head-1795162311561-820752.log`). Both runs postdate the last change to the test file.
- `akrogon verify` on `3e5b444c8`: green.
- Forced head sweep, run by this review (105 s, `implementation/check-force-headA-*.log`): every site except `pad` was green.
- `pad` (`phase-advance-decisions.test.ts`):
  - forced at head: red in 3 of 4 runs (`check-force-headA-pad-1795162434346-845875.log`, `check-force-headA-retry1-pad-…-869551.log`, `check-force-headA-retry3-pad-…-869934.log`) and green in 1 (`…-retry2-…-869751.log`)
  - unforced at head: green 128/128 (`check pad-unforced-head: 0 implementation/check-pad-unforced-head-1795162533886-870091.log`)

## Fixes

### F1. The report lacks head forced results for unchanged sites

- Source: criterion 2's text, which requires the report to list every stamp site "with its forced result at base and head".
- Consequence today: `implementation/report.md` gives a head forced result only for `fsa`. A reader cannot check the criterion's listing from the report.
- Criterion: 2.
- Repair: copy this review's `force-headA-*` rows (above and under F2) into the report.

### F2. The `pad` row misstates its forced result

- Source: real output of the forced runs listed under Verification.
- Consequence today: `plan.md` and the report record `pad` as "green, 128" at base from one run. Under the +10 ms shift the file is nondeterministic. It is the same file and dependencies at base and head, because only the foundation-split test changed.
- What the failure is: every red run fails only "decide refuses live triage problems for the phase (leftover, checker, hard-break)" with `Expected to contain: "leftover"`. There is no `phase-sequence` block.
- Cause: the case seeds a failed record at `phaseEnteredAt - 10`, and its leftover liveness compares that record with a proven record stamped `Date.now()`. The forced shift collapses that gap. This is an artifact of the forcing method, not the #740 handoff-mtime exposure.
- Criterion: 2. Its scope is stamps whose handoff the DONE-log next-slot allowance must count, and this case does not reach that allowance.
- Repair: report `pad` as out of scope, with the forced runs, the failing case, this cause, and "no change". The base row in the report should say the single base run was green by chance.

## Nits

None.

## Verdict

`fix`. F1 and F2 are report-only and need no code change.
