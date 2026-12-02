# Deliberate breaks masked by earlier assertions

## Case

During dilutor-page-groups review, the planned proof needed to show that a verify page repair excludes sibling groups. A temporary edit reverted both stale-choice source scoping and page membership. The test failed on the earlier source-list assertion, so its red result did not prove the later page-membership assertion could detect the second defect.

## Evidence

Leaf: `issues/open/dilutor-rebalance-fit/dilutor-page-groups`, head `b7c95ea08169b28ac635010d57d0235e04cee902`.

- `implementation/check-demo-verify-scope-1793803562174-3867847.log`: failures at source assertions, before membership was inspected.
- `implementation/check-demo-verify-membership-1793803943803-4167695.log`: with only membership reverted, the intended idea-list assertion detects the extra sibling `idea-g1`.
- `implementation/check-verify-membership-restored-1793803953734-4176637.log`: 127 tests pass after restoring the edit.

## Learning

Judge a deliberate-break proof by the behavior its actual failure establishes. When an earlier assertion masks the intended check, isolate the behavior change and preserve the relevant red plus restored green. A nonzero suite exit alone cannot establish that every edited rule was exercised.

This is a judgment lesson about causal fit between an edit and a failure, not a fixed source-code pattern. No intake issue was filed. Left uncommitted for the operator.

## Case 2026-11-25 (contact-forms-take-a-message, plan.synthesis)

One test held two arms (reservation path, then blacklist path). The pair-only violation failed the first arm, so the second arm's red was never shown. Splitting the arms into two tests showed both red under the same violation (`issues/open/contact-forms-take-a-message/contact-forms-take-a-message/implementation/check-plan-violation-V2-1795565966886-2315303.log`), and a second violation that breaks only the reservation retry reds only the first arm (`check-plan-violation-V4-1795565967714-2315432.log`).

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/plan-issue/SKILL.md § plan.synthesis "Before writing the criterion tests" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: plan-issue already shows each case red by a temporary edit at planning; the masking by an earlier assertion stays
