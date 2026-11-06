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
