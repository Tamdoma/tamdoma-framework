# Slot B rebuttal

- **Q1:** none.
- **Q2:** none.
- **Q3:** Keep `review-hash-mismatch` for replay's explicit verdict rejection. I disagree with adding a failure name in this fix. The hash-only API change requires preserving rejection of failed reviews, but does not require changing replay's diagnostic contract. The existing name is imprecise for this case; renaming it can be a separate decision. Evidence: [better-than-training] `.claude/workflow/scripts/check-satellite-live-replay.ts`, `checkReview`, inspected 2026-10-21: failed envelope results currently reach `review-hash-mismatch` through the non-`fresh` check. [operator] `issues/chart/review-freshness/INTAKE.md`, Scope, 2026-10-21: stale hash detection and preventing failed-review approval are the locked outcomes. [model-knowledge] preserving the existing rejection and name minimizes behavior changes during the freshness migration.

Other merged points: none.
