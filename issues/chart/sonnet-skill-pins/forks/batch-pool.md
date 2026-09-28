# Batch pool

## Question
Q1 · Do the five `meta-batch-slot-N` slots stay on Opus 5.5/medium, or does a second pool keyed by model and effort run Sonnet-eligible `batch:` workers?

### Carries
- X1-A (issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18): "A future worker on another tier needs an explicit pool decision. ... Foreclosed: tiered slot pools (B)." Reopening needs an explicit operator answer.
- Related forks: destination-and-gate.md, skill-table.md.

## Findings
- Slot pin runs, worker frontmatter stripped at `inject-context.ts:280`, all-to-all equality at `contracts-verify.ts:431` and `effort-guard.ts:99` (A,B,C).
- Keep Opus for the first pilot (A,B,C). A later second pool replaces the all-to-all rule (A,B,C). Whole-pool Sonnet rejected while design-variant-batch or reviewers stay Opus (A,C).
- Touched surfaces for a second pool: `make-batch-slots.sh`, `isSlotSkillName` (`contracts-verify.ts:379`), `hook-state-tracking.ts:163`, `batch-lane.ts:210`, `orchestrator/parallel.md:88`, scratch checker and tests (B,C).

## Taken
