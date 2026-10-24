# Review B: placement-mix-rule

Date: 2026-10-21
Phase: check.review
Base: f666599e0fe100e9dd9739be80b88aa78318d244
Reviewed head: dda24b96a59516e9a625867acda2b8d9245247ff
Verdict: fix

## Findings

### F1 — Reviewer photo rule omits the shared placement guidance

Location: `.claude/skills/test-audit-design-impeccable/subroutines/phases/rendered-satellite-review.md:94`.

Done-criterion 2 requires both the placement instructions and the reviewer photo rule to state that placements are chosen by page fit and varied across sites where pages allow, while sameness alone never fails. The producer states all three parts at `photo-gate.md:46`. The reviewer states only the sameness exemption and per-entry defect rule. Its complete file contains no page-fit or vary-where-allowed guidance.

The live consumer is `test-rendered-satellite-batch/SKILL.md:17`, which dispatches site units to this reviewer phase. That reviewer currently receives only part of the shared policy required by criterion 2 and the binding design decision. This is a missing required outcome, not a request for exact wording or a new variation gate. Add the page-fit and conditional-variation guidance to the reviewer photo paragraph as guidance, preserving the sameness exemption and concrete per-entry failure boundary. No design change or new test is needed.

Evidence: `check review-b-guidance: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-review-b-guidance-1792580902521-1588125.log`, read back with `akrogon log`; it records both complete photo-rule passages and the dispatch mapping. The implementation report's criterion-2 green claim is incomplete for the same reason. Re-read both passages after the correction and update the report.

## Verification

- Read brief, design, plan, implementation report, check-issue references, reference index, skills area, both complete changed agent instructions, and affected finding validator/halt consumers. Debate is off and no positions-B or rebuttal-B artifacts exist. No peer review was read.
- Criterion 1 passes manual diff review: no remaining placement-set/mix/count equality failure rule, and the photo row names a concrete P1 entry defect with its `entry_index`. Criterion 2 fails as F1 describes.
- Existing planned proof `check no-set-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-no-set-rule-1792580800527-1483384.log` was read with `akrogon log`: empty output, the planned expected no-match result.
- Existing planned proof `check same-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-same-rule-1792580800528-1483386.log` was read with `akrogon log`: empty output, the planned expected no-match result. This checks absence of a must-mix instruction, but cannot establish the missing affirmative reviewer guidance.
- Required check evidence: `check cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-cheap-1792580839723-1493383.log`, read with `akrogon log`; the report records `akrogon verify` green on the reviewed head. No code, runner, tests, helpers or fixtures changed since that run, so checks were not repeated.
- Diff and commit inspection: `check review-b-context: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-review-b-context-1792580880673-1572972.log`, read with `akrogon log`. Worktree clean, exactly the two planned Markdown files changed, no AREA.md changes or lesson removals.
- Test-Change trailers in base..HEAD: none. No changed file matches `src/test-files.ts`; no assertions, fixtures, test expectations or runner configuration changed. The design explicitly uses manual rule review rather than tests of prose.

## Nits and operator actions

None.

## check.repair — 2026-10-21

F1 repaired in commit `49d3fd9752efabce5b8ddfaf70edd131001cdf09`, from reviewed head `dda24b96a59516e9a625867acda2b8d9245247ff`, with base unchanged at `f666599e0fe100e9dd9739be80b88aa78318d244`. Review A had no Fixes. The reviewer photo paragraph now states page-fit and conditional-variation guidance with no required mix. The concrete per-entry failure boundary and sameness exemption remain intact. The plan's implementation note records the omitted step required by brief criterion 2 and the binding design decision. The implementation report corrects the original criterion-2 claim.

Before evidence: `check repair-b-before: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-repair-b-before-1792580950008-1595877.log` records the old reviewer paragraph without the guidance and the producer paragraph with it. After evidence: `check repair-b-commit: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-repair-b-commit-1792580964316-1596692.log` records the one-paragraph repair diff and commit. Both logs were read with `akrogon log`.

The original planned proofs, not written by B, were rerun on the committed repair:

- `check no-set-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-no-set-rule-1792580970948-1597726.log` — empty output is the planned expected result.
- `check same-rule: 1 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-same-rule-1792580971077-1597783.log` — empty output is the planned expected result.
- `check repair-b-proof: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-repair-b-proof-1792580971260-1597837.log` — records the plan's side-by-side diff proof and clean worktree. Manual reading confirms both criteria: shared guidance without a mix gate, no equality failure, and concrete per-entry findings with the defective entry index.

All proof logs were read with `akrogon log`. No tests or expectations changed and no prose assertions were added. No Test-Change trailer is required for this Markdown path.

`akrogon verify` passed on `49d3fd9752efabce5b8ddfaf70edd131001cdf09`: `verify cheap: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/placement-mix/placement-mix-rule/implementation/check-cheap-1792581004207-1597942.log`; `verify leaf 49d3fd9752efabce5b8ddfaf70edd131001cdf09: green`. The log was read with `akrogon log`. No merge checks were run.

Disposition: F1 resolved. No Handed to A items, operator actions or reusable Nits remain. Ready for merge.
