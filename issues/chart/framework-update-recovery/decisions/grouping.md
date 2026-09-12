# Two standalone issues or one epic?

## Question
The lockfile work lives in `admin-fetchmerge`, the liveness and log-guard work in `admin-apply-framework-update`. No shared file. Two standalone issues side by side, or an epic `framework-update-recovery` holding both?

### Carries
- Each legacy report gets one completion owner.
- Tests are per-skill fixture runners under `.claude/skills/*/test/`, not hook tests; no collision with hook-test-consolidation (B, P5).

## Findings
See ../slots/map-merged.md F8.
- (both) Two issues. (A) standalone. (B) under one epic.

## Resolution
Operator 2026-09-12: "5a". Two standalone issues side by side, no epic: `fetchmerge-lockfile-recovery` (one leaf) and `reconcile-recovery-contract` (two leaves, log guard blocked by liveness). Reason: different skills, no shared file. Foreclosed: epic.
