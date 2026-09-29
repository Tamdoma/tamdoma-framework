# Batch pool

## Question
Q1 · Can one batch worker that passes its paired check move to Sonnet while the other batch workers stay on Opus?
Q2 · When there are several slot groups, how many batch forks may run at once?

### Carries
- X1-A (issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18): "A future worker on another tier needs an explicit pool decision. ... Foreclosed: tiered slot pools (B)." Reopening needs an explicit operator answer.
- Related forks: destination-and-gate.md, skill-table.md.

## Findings
- Slot pin runs, worker frontmatter stripped at `inject-context.ts:280`, all-to-all equality at `contracts-verify.ts:431` and `effort-guard.ts:99` (A,B,C).
- Keep Opus for the first pilot (A,B,C). A later second pool replaces the all-to-all rule (A,B,C). Whole-pool Sonnet rejected while design-variant-batch or reviewers stay Opus (A,C).
- Touched surfaces for a second pool: `make-batch-slots.sh`, `isSlotSkillName` (`contracts-verify.ts:379`), `hook-state-tracking.ts:163`, `batch-lane.ts:210`, `orchestrator/parallel.md:88`, scratch checker and tests (B,C).
- Destination-and-gate D1 and D4 (2026-09-28) are binding carries.
- Merged round with attribution and rebuttals: slots/batch-pool-merged.md. Q1: separate static slot groups per exact `(model, effort)` pair, generated only when a worker passes (A,B,C). Numbered names continue past 5 (B). Q2: 5 per group with no new cap (A,C) vs a hard total of 5 per session (B).

## Taken
Operator 2026-09-29, verbatim, in order:
1. "Why don't we just simply use Sonnet 5.5 with things that are easy, like writing and design first?"
2. "We can use Sonnet 5 medium for writing website copy and designing, except for doing mockups. Even batches is good. How about that?"
3. "1a | 2a | 3a | 4a", answering: 1a Sonnet 5.5, not Sonnet 5. 2a landing copy is not "website copy" and stays Opus high, or is tested at Sonnet high later. 3a "Keep the test. These skills are the first to be tested at Sonnet medium. If one fails at medium, it tries high, and if that fails too it stays on Opus." 4a up to 5 per desk group, no extra cap.

Recorded after one final-shape check by B and C (slots/wave1-final-shape.md, slots/wave1-final-check-B.md, slots/wave1-final-check-C.md).

- P1: a batch worker moves alone through static slot groups, one group per exact `(model, effort)` pair. `meta-batch-slot-1..5` stay Opus 5.5/medium. A new group continues the numbering (Sonnet 5.5/medium = 6-10, Sonnet 5.5/high = 11-15) and is generated only when a worker's paired record passes at that pair. The pool configuration (`batch-slot-pool.json`) lists each group's pair and slot numbers, and `make-batch-slots.sh` generates slots from it, not from the oracle. A worker dispatches only to the lowest free slot of its own group. A full group waits. A missing group is a configuration error, with no fallback. contracts-verify replaces the all-to-all rule (`contracts-verify.ts:431`) with two checks: each batch worker has a group with its exact pair, and each slot matches its group's pair. The runtime guard (`effort-guard.ts:99`) keeps exact worker/slot equality. Up to 5 active forks per group, no aggregate cap. Reopens X1-A for exact-pair groups only.
- Foreclosed: all batch workers stay Opus (1b), whole pool moves only when all 12 pass (1c), hard total cap of 5 per session (B's 2b), splitting the existing 5 slots, rewriting slot frontmatter per dispatch.
