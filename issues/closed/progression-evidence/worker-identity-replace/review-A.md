# Review A: worker-identity-replace

Base `8d960a461`, reviewed head `17dccc7ef`. Diff: `residue-triage.ts`, `advance-phase.ts`, two test files (tests committed first at `b24b8e10b`).

## Verdict: nits

## Judgments

- D1 (handoff.skill identity): verified. `hardBreakReplaced` derives `factSkill`/`factUnits` from the fact's own handoff; candidates compare `handoff.skill` parsed from `record.handoff_path`; `factDispatchSkill` deleted; `recordSuperseded` compares `handoff.skill` live and on preserved attempts, `attempt.skill` fallback removed (D4). Matches the locked design and closes the #444 launcher-name bug.
- D2 (one eligibility): verified. `candidateClear` = `completed_at` + `attemptEvidenceClear`, which now refuses `completion_outcome: 'blocked'` with no `failure_evidence`. `pretool-skill.ts:393` shows blocked-without-evidence is a live state, so the exclusion is real behavior, not theoretical.
- D3 (rerun reads same eligibility): verified per plan — deliberate widening (accepted-residue rerun supersedes), consistent with `recordExcusedByAcceptance` semantics. Noted in plan for B.
- D5 (threading): all four sites push `completion_outcome` (`collect`, `recordExcusedByAcceptance`, `dispatchClear`, both `recordSuperseded*` scans). `dispatchClear` now excludes blocked-no-evidence records from `unitsProvenComplete`'s replacement set.
- D6 (unchanged readers): only `fresh` was added to `recordSuperseded`; `problemBlocking`, `triageRefusals`, `dispatchBreakBlocking` unchanged.
- Tests: criterion-scenario cases fail pre-fix for the intended cause (launcher compare, blocked-as-clean, attempt.skill fallback) and pass on head; deliberate-break run confirmed in report; `akrogon verify` green on the reviewed head. No existing expectation changed.
- Docs: no documented behavior changed; no doc/index file touched or needed.

## Nits

- N1 — `implementation/report.md` cites the residue-verdicts run as `check-residue-verdicts-1793134836456` inside a sentence while the actual kept log is `check-residue-verdicts-1793134836047-1704528.log` (same run, both green); the correct path sits in the same bullet. Cosmetic report typo; no verification consequence. Promotion: none — evidence is unambiguous.

## Operator actions

None.
