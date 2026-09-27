# Content batch size and containment

## Question

### Q7 · How big is one satellite writing batch: an 8-page cap inside one site, or one whole site per batch?

### Carries
- process-shape Taken: content runs through the batch lane (operator 2026-09-25 "5b").
- Batch lane contract: prep -> slot workers -> finalize -> gate with repairs_with (parallel.md:73-107,170-174). Five slots (batch-slot-pool.json:2).
- C3 CD2: one partition rule for create and repair, explicit groups plus a size cap (slots/lane-merged.md).
- Operator 2026-09-25: "5b - parallelization counts in optimal context by batching. Check that first and challenge me if needed"

## Findings
Research: better-than-training · repo at HEAD 58f525efb · slots/lane-merged.md, lane-rebuttal-B.md.
- Voice: one worker must never hold two sites' pages. Create follows explicit assignment IDs (make-batch-handoffs.sh:102); repair chunks by count (make-repair-handoffs.sh:87-99) until C3 CD2 lands (all).
- (B, A) 8-page cap inside one site: 20 workers for 10 x 12 pages, smaller retry unit. 8 is the write-content default (write-content/SKILL.md:173-175), a starting bound, not a measured optimum. Compare 8 vs 12 on real satellite prose by usage, repairs, voice consistency and wall time.
- (F) one batch = one whole site: 10 workers, the partition rule replaces the size debate.
- Each worker repeats principles, kit and libraries (inject-context.ts:170-187); token cost of either option is unmeasured (B D1).
- Finalize assembles and records deterministic diagnostics; the declared gate writes the repairs file and re-checks repaired pages (parallel.md:170-174, B D2).

## Taken
- Q7 (2026-09-25, operator "7a"): at most 8 pages per batch, all from one site. Paired 8 vs 12 comparison on real satellite prose by usage, repairs, voice consistency and wall time before changing the cap. Reason: recommended option (B, A); a smaller retry unit, and 8 is a starting bound.

