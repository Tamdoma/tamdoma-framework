# Merged: batch-pool

Merged 2026-09-29 from batch-pool-A.md, batch-pool-B.md, batch-pool-C.md. Tags name agreeing slots.

## Facts
- The slot is what forks, and its frontmatter pin is what runs. All 5 slots are Opus/medium (`make-batch-slots.sh:19-20`). The worker's frontmatter is stripped (`inject-context.ts:280`). (A,B,C)
- contracts-verify requires every worker to equal every slot (`contracts-verify.ts:431`). The runtime guard compares the chosen worker with the chosen slot (`effort-guard.ts:99`), and that check stays. (A,B,C)
- The orchestrator picks the lowest free numbered slot (`parallel.md:103`). `parallel_max` is stamped from the pool size into create and repair handoffs (`batch-lane.ts:195`, `:210`). (A,B,C)
- No aggregate cap on active slots exists. Adding slot names raises how many a session can claim. (B) A round and a repair round each dispatch one batch skill (`parallel.md:180-184`, `:412`). (C) `parallel-with` cohorts do run two phases at once (`parallel.md:375-395`). (B) The only live cohort pairs `dev-extract-batch` (slots) with `dev-build-astro` component-build (a direct fork, not a slot), in local-business-website, national-brand-website, ecommerce-website and advertising-landing-page. So no current blueprint runs two slot groups at once, and today that cohort already runs 6 forks. (A, checked 2026-09-29) A's "repair lanes could overlap" is withdrawn.
- Skills doc: with `context: fork`, `model` sets the fork's model, but the `agent` field also "determines the execution environment (model, tools, and permissions)". X1-A proved the skill pin wins for Opus only. Sonnet needs the same proof. (C)
- Rewriting slot frontmatter per dispatch is ruled out: pins are read at fork time and concurrent rounds race. (A,B,C)

## Q1 Can one passing batch worker move to Sonnet while others stay on Opus?
- O1 Separate static slot groups, one per exact `(model, effort)` pair. Recommended. (A,B,C)
  - The worker's oracle pin selects its group. Group membership is derived by exact pair equality, never a model allowlist. (A,B,C)
  - A group is generated only when a worker's paired record passes at that pair. Opus/medium stays as it is until then. (A,B,C)
  - contracts-verify: the all-to-all rule is replaced by "each batch worker has a group with its exact pair" and "each slot matches its group's pin". (A,B,C)
  - The orchestrator picks the lowest free slot within the worker's group. A full group means wait, and a missing group is a configuration error. No fallback to another group. (A,B,C)
  - Naming: keep `meta-batch-slot-1..5` for Opus/medium and continue numbering for new groups (6-10, 11-15), so the existing slot-name pattern still matches. Pool, routing, equality, generation and capacity tests still need updates. (B) A and C proposed prefixed names that need the pattern changed in two places. (A,C)
  - Reopens X1-A "Foreclosed: tiered slot pools" for exact-pair groups only. (A,B,C)
- O2 Keep all batch workers on Opus/medium. No new routing or capacity mechanism, but D1 still moves the Opus/medium pin into the pool configuration and the generator reads it. Batch savings are given up. (A,B,C)
- O3 Move the whole pool to one Sonnet pair only if all 12 workers pass at that pair. One failure blocks all 12. (A,B,C)

## Q2 With several groups, how many batch forks may run at once?
- 5 per group, no new cap. No current blueprint runs two slot groups at once. (A,C) Without a cap, overlapping dispatches could reach 5 per group. (B)
- A hard total of 5 active forks per session across all groups, enforced in the same state mutation as the claim (`hook-state-tracking.ts:181`). (B)
- Split the existing 5 slots between groups. Fragments capacity. Rejected. (A,B,C)

## Pitfalls
- Sonnet medium and Sonnet high need separate groups. (A,B,C)
- The `agent: general-purpose` line versus the skill `model` line must be proven for Sonnet before any production flip. This belongs to runtime-proof. (C)
- D5's cost comparison is per accepted unit using the gate verdict, not per dispatch. (C)
- Never repin or reuse a group's slots while its dispatches are active. (B)
- D2 route coverage per worker is enumerated in batch-pool-B.md "Worker coverage required by D2". (B)

## Rebuttals
- B (batch-pool-rebuttal-B.md): three corrections, applied above. B keeps recommending a hard total of 5 per session.
- C (batch-pool-rebuttal-C.md): repair rounds cannot overlap, so a total cap guards a state the orchestrator cannot reach. Applied above.
