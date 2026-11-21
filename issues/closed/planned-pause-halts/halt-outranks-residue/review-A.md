# Review A: halt-outranks-residue

Base: `9a0712d9a`. Reviewed head: `e823b7065`.

## Scope checked

- Diff: `.claude/hooks/posttool/skill-completion.ts` (+8/-4) and the planned test block in `.claude/hooks/tests/completion-result-notice.test.ts` (commit `0347844ac`, `Test-Change:` trailer present, adds cases only, no existing expectation changed).
- Against plan D1-D5, brief criteria 1-6, design exclusions (gate-skip reason, `recordLeftoverProblems` and the excuse logic, `recordUnattributedFailureProblem`, validate-phase-sequence.ts untouched: confirmed in the diff).

## Traces

- `haltOutranksResidue` needs `logFailure.code === 'LOG_RESIDUE'`, so FAILED, unresolved-facts and log-less (positional) completions keep today's order. `status: failed` has `kind: 'failed'`, so it does not outrank.
- `failure_evidence` text consumers: `recheck-completion.ts:225` matches only `killed run:`. `attemptEvidenceClear` (`residue-triage.ts:711-735`) reads only whether evidence is present plus the attributed problems, never the text. The residue problems stay attributed to the dispatch, so acceptance and phase close behave as before.
- `recordUnattributedFailureProblem` (`skill-completion.ts:536`) returns early because the residue problems already carry the dispatch key, so no extra dispatch-failure problem is filed. The criterion 2 test shows this.
- The HALT arm still passes `argsPath` and the missing inputs from `recordSkillHalt`, so a residue run returning `HALT: MISSING_INPUT: [...]` names its inputs.

## Verification evidence

- Criteria 1-6 plus the excused case: `implementation/check-c-notice-1795104523053-222082.log` (35 pass, 0 fail), run after the test commit on the product diff.
- Typecheck: `implementation/check-c-typecheck-1795104530613-222183.log` exit 0.
- `akrogon verify` on `e823b7065`: green.
- Red-before: plan.md base red for 1, 5, 6. V1, V2 and V3 violation reds for 3, 2 and the excused case.

## Docs

No documented behavior changed. `orchestrator.md:93,95`, `orchestrator/halt.md:34` and `invoke-contract.md:120` describe HALT routing and the notice shape without the residue/HALT order. No AREA.md in the diff.

## Findings

None.

## Verdict

ready
