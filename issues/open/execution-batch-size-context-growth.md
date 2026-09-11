# Seeded Issue

## Observed Behavior

`units_per_agent_per_round: 15` is documented as a "context window safety limit". In practice no worker got past 9 units. Context grows with every page written (the page content, the manifest edit, the verification output all stay in the transcript), so the later pages cost more than the earlier ones and the worker hits the 200k limit before its batch is done.

Turn index at which each deliverable was written (from transcripts):

| worker | write turns |
|---|---|
| r1-b1 | 22, 24, 26, 28, 30, 32, 34, 36 |
| r1-b2 | 18, 20, 22, 24, 26, 28, 30, 32, 34 |
| r1-b3 | 16, 19, 22, 25, 28, 31, 34, 37, 40 |
| r1-b4 | 20, 29, 35, 40, 44, 49 |
| r1-b5 | 15, 17, 19, 21, 23, 25, 27, 29 |

The first page lands between turn 15 and 22. Max context at kill time was 193k to 201k for every worker. Extrapolated, page 10 to 11 is where every worker would have run out. With 188 units and this shape, round 1 would have ended with every batch incomplete and no worker reporting DONE.

`batch-writer.md` also states "Token budget: ~45K per batch (including all unit writes)". Measured: 5M to 10.6M cache-read tokens per batch, 280k to 365k cache-create.

## Expected Behavior

A worker finishes its assigned units inside its context budget, and the documented budget matches reality.

## Where It Happened

Consumer project D & R Maintenance, `content-writing-execution` round 1, all five batches.

## Reproduction Context

Any batch of 15 units of 1,100 to 1,900 words each with the current batch-writer read set.

## Urgency

High. Combined with `execution-worker-context-load.md` this is the cost driver of the phase.

## Grounding Anchors

- `.claude/skills/write-content/kit/contracts.md:396` — `units_per_agent_per_round: 15  # Context window safety limit`
- `.claude/skills/write-content/SKILL.md:187` — same setting
- `.claude/skills/write-content/subroutines/prep/extract-unit-specs.md:712-782` — round computation
- `.claude/skills/write-content/subroutines/batch/batch-writer.md` — Notes, "Token budget: ~45K per batch"
- `issues/open/2026-09-08/learnings/analytics/agent-runs.tsv`
