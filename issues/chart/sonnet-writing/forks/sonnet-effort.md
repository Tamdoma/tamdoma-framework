# Sonnet effort

## Question
Q1. On Sonnet 5.5, do moved skills keep their current effort labels (landing high, most medium, satellite parent low), or are levels re-picked from the measurement?

### Carries
- evidence-gate G1-C: switch now.

## Findings
- Sonnet 5.5 effort levels are recalibrated from Sonnet 5 (A). Claude Code default is medium, Claude Platform default high (B, launch page).
- Benchmark author (operator-placed, evidence-gate.md): high is "the sweet spot for pretty good results for much, much cheaper". No posted score for Sonnet high. (operator)
- Oracle Effort type allows low/medium/high only (`contracts-verify.ts:333`). (B)

## Taken
Operator 2026-09-29 (with evidence-gate): "we will use Sonnet 5.5 high for this. Nothing below it."

- E1: every skill moved to `claude-sonnet-5-5` pins `effort: high`. No moved skill runs at medium or low, including those at low or medium on Opus today (write-satellite-content low, write-batch medium, write-satellite-batch medium).
- Reason: operator call.
- Foreclosed: keeping current labels, re-picking per skill from measurement.
