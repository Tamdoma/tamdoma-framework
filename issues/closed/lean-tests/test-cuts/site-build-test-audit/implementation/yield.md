# Yield after the first batch (A7)

Written 2026-12-05 after X1 landed on the lane (commit 3c26563f90 cherry-picked, plus the comment follow-up), before X2/X3 dispatch.

Batch: rescued files (none exist, plan D3) then the 12 often-changed never-red files (T1).

| Measure | Files | Cases |
|---|---|---|
| Audited | 12 | 270 |
| Deleted | 0 whole files | 14 |
| Kept | 12 (6 edited, 6 untouched incl. 2 protected: lighthouse-floor, site-capture-reuse) | 256 |
| Fixed (cause fixes) | 0 | 0 |

Edited files and cases removed: apply-gtm-api 1, open-event-items 2, forms-declaration 2, buffalo-pages 1, consent-ad-signals 7, extracted-gtm.spec 1. Objection reversal that kept a T1 case: forms-declaration `outputs_written` case (O2). Source of counts: the verdict tables `verdicts/U*.md` and `git diff --stat 4445b4bcc4..HEAD` (6 files, 128 lines deleted).

Read: the often-changed files are mostly behavior tests, so the yield here is small (5%). Most delete verdicts sit in the T2 long tail (design-family runners, kit and scan-helper duplicates).
