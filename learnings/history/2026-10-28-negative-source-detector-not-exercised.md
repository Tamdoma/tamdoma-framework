# Negative source detector not exercised

Date: 2026-10-28. Judgment Nit from binding-checks review B.

## Case

The structural test in `.claude/hooks/tests/binding-checks.test.ts:36` was changed
to distinguish a standalone scheme regex from a placeholder-host matcher.
Its detector returned false on the real former scheme definition as well as the
corrected current source. The surviving old-symbol assertion still catches the
actual former duplicate, and the product uses one shared definition, so review
classified this as a non-blocking coverage concern.

## Evidence

Reviewed head: 9567d13560fd9623c13e45d5412ca8e765d12e2a.
Base source: 565f50ed069dc24b75cdc428ad8551ffbc4b95ed.

`check b-structural-detector-argv: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/checker-false-reports/binding-checks/implementation/check-b-structural-detector-argv-1793224051055-3084688.log`.
Read with `akrogon log`. The exact detector applied to the actual base source
prints `detectsBaseScheme:false`; the file contains the old local scheme regex.

## Learning

When replacing an absence matcher, evaluate it against the actual removed source
before treating a green negative assertion as proof. Regexes that match regex
source require literal metacharacter escaping. Whether another surviving assertion
adequately protects the criterion is a review judgment, so this lesson does not
propose a fixed-pattern guard or a new issue.

2026-12-01: rewritten against /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/check-issue/SKILL.md § check.review "Compare tests with acceptance criteria" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras: check-issue requires one deliberate break turning a new test red; the line now names which break a negative detector needs
