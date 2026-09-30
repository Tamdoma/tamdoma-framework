# Split of the 2026-09-30 factory-update intake

## Question
Q1: One chart holding #106, #107 and #108 as three standalone issues, or three charts?

### Carries
- All three target registered repo `framework`, no code dependency between them (slots/map-merged.md, A,B).
- Precedent: issues/chart/framework-update-recovery/forks/grouping.md:15 (two standalone issues, one chart).

## Findings
- (A) Three charts let #106 and #108 hand off without waiting on #107's transition probes.
- (B, slots/map-rebuttal-B.md R2) One chart per destination repo, following the recovery-chart precedent.
- Research: better-than-training · chart-issues shapes (read 2026-09-30) define a chart destination as an observable outcome · either split is allowed, so this is a timing choice.

## Taken
Operator 2026-09-30: "1a". Three charts: update-phase-gate (#106), legacy-update-adoption (#107), handoff-draft-outputs (#108). Reason: the two single-decision issues hand off without waiting on #107. Foreclosed: one chart with three issues.
