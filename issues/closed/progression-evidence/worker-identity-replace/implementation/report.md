# Implementation report: worker-identity-replace

Mode: serial-solo (plan holds one unit in one wave). Base `8d960a461`, head `17dccc7ef`.

## Changed files

- `.claude/hooks/infrastructure/residue-triage.ts` — `factDispatchSkill` deleted; `hardBreakReplaced` derives worker and unit scope from the fact's handoff and compares each cross-window candidate's `handoff.skill`; `AttemptView` gains `completed_at` and `completion_outcome`; `attemptEvidenceClear` refuses `completion_outcome: 'blocked'` with no `failure_evidence`; new exported `candidateClear` (`completed_at` + `attemptEvidenceClear`).
- `.claude/workflow/scripts/advance-phase.ts` — `recordSuperseded` compares `handoff.skill` on both scans, drops the `attempt.skill` fallback, uses `candidateClear`, gains `fresh`; `recordSupersededByRerun` same-eligibility; `recordExcusedByAcceptance` and `dispatchClear` pass `completion_outcome`.
- `.claude/hooks/tests/residue-verdicts.test.ts`, `.claude/hooks/tests/phase-advance-decisions.test.ts` — committed first at `b24b8e10b` (Test-Change trailers on the commit).

## Commands and results

- `akrogon run-check --name hooks-typecheck -- bun run hooks:typecheck` → exit 0, `check-hooks-typecheck-1793134781212-1670762.log` (re-verified after re-edit).
- `akrogon run-check --name residue-verdicts -- bun test ./.claude/hooks/tests/residue-verdicts.test.ts` → 15 pass, 0 fail, `check-residue-verdicts-1793134836456` (log: `check-residue-verdicts-1793134836047-1704528.log`).
- `akrogon run-check --name phase-advance-decisions -- bun test ./.claude/hooks/tests/phase-advance-decisions.test.ts` → 96 pass, 0 fail, `check-phase-advance-decisions-1793134836456-1704655.log`.
- Deliberate break (standing design): restored `record.skill`/launcher comparison in `hardBreakReplaced` → pooled-slot replace test red (`check-deliberate-break-1793134791264-1672092.log`, Expected "advanced" Received "refused"); break discarded, not committed.
- Red-first: the same cases failed pre-fix, recorded in `plan.md` (`check-residue-verdicts-full`, `check-phase-advance-decisions-full` logs).
- `akrogon verify` on head `17dccc7ef` → `verify leaf 17dccc7ef1ae5e926b4e42b7d02e09cb6fcfefcf: green`.
- Refresh: rebased onto `origin/main` `8d960a461` before implement (moved test commit `c00a807f5` → `b24b8e10b`); end refresh was a no-op.

## Criteria

1. Pooled-slot break replaced by same-worker clean run; mismatch/partial/unfinished refuse — proven by "a hard break on a pooled-slot dispatch is replaced…", "same-slot clean run by another worker…", "part of the break units", "another phase" (all pass; first two red pre-fix).
2. Blocked-no-evidence replaces no break; blocked with accepted residue still replaces — proven by the two blocked cases in residue-verdicts (red pre-fix) plus the accepted-residue guard.
3. `recordSuperseded`/`recordSupersededByRerun` use handoff skill; blocked supersedes nothing — proven by the plain-phase supersede case, the two blocked-supersede cases and the preserved-attempt identity case (all red pre-fix).

## Notes for review

- D3 widens `recordSupersededByRerun` eligibility to `candidateClear` (accepted-residue reruns now supersede); deliberate, per design's open question.
- `recordSuperseded` attempt scan now requires the handoff file (no `attempt.skill` fallback); a preserved attempt whose handoff is gone supersedes nothing.
- Pre-existing `recorded_at` millisecond tie: a break fact stamped in the same ms as its dispatch's `opened_at` lets the origin record count as its own same-window replacement; tests pin `recorded_at` explicitly. Known limitation, not addressed by this leaf.
- No doc changes needed (no agent/human doc references the changed predicates).
