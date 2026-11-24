# Leaf split

## Question

Q1. Two standalone issues, one leaf each, independent (#816 `walk-gates-carry-phase`, #820 `handoff-inputs-checked`), or one issue with two leaves?

### Carries

Each GitHub report has exactly one completion owner. forks/gate-route.md, run-time-inputs.md, walk-runbook.md.

## Findings

A, B, C all propose two independent leaves. File collision only (not dependency) with repair-round-bound (`gate-repairs.ts`, `mini-blueprint-plan.md`, failed) and review-findings-by-cause (`emit`).

## Taken

A's pick under autopilot, 2026-11-22: two standalone issues, `walk-gates-carry-phase` (sources #816) and `handoff-inputs-checked` (sources #820), no `blocked-by`. Reason: independently checkable outcomes, one completion owner each. Rejected: one issue (would tie two reports to one owner).
