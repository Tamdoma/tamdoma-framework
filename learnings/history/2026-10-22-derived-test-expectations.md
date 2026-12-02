# Derived test expectations

Date: 2026-10-22
Case: phone-chrome-fit, review-A N4, retained during check.repair B.

`site-nav-e2e-run.ts:1023` passes an entire capture record to `measuredStateFailures` instead of its menu_open or header_fit payload. Every affected review is failed, then expectedRepairs is derived from those same failures, so gate.pass still succeeds. Separate cap.menu_close and cap.header_* assertions plus run-fixtures gate cases catch the required product failures, so this remains a Nit.

Evidence: issues/open/satellite-visual-design/phone-chrome-fit/review-A.md N4, reviewed head f1d49d1d12e8bf0cc7cd88d6a2cb876d302d457c. The unchanged behavior still passes check-repair-B-nav-e2e-1792622769994-605819.log at repaired head 692aa79ca9d669051664f4c2fdbc302901f3950c.

Learning: trace what each test helper consumes, and judge expected verdicts independently from the implementation whose result is asserted. Promote this case only when a gate defect escapes the independent product assertions and boundary cases. This is a judgment lesson: deciding whether expectations are independent requires tracing the case, not matching one fixed source pattern. No issue filed.

Transferred 2026-12-01 to /home/ivan/.akrogon/releases/6305f37da31b9527aed7220ba75420f5d424b98c/skills/chart-issues/assets/standing-design.md § Standing design lines "Writer and checker of a mechanical rule share one rule definition" at release 6305f37da31b9527aed7220ba75420f5d424b98c, approved by Ivan Juras
