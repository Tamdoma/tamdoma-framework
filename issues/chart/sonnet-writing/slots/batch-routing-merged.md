# Batch routing, merged (A, B) 2026-09-29

Sources: slots/batch-routing-A.md, slots/batch-routing-B.md.

## Findings
- F1. Slots exist because the host will not background a second live fork with the same skill name (`issues/closed/batch-slot-pool/slot-pool-dispatch/brief.md:7`). Model and effort come from static slot frontmatter. The renderer drops worker frontmatter (`inject-context.ts:269,280`). Skill docs offer no per-call model argument. (A,B)
- F2. Runtime admission already compares the invoked slot's pin with the handoff worker's pin, model AND effort (`pretool-skill.ts:171-180`, `effort-guard.ts:99`). A Sonnet slot running a Sonnet worker passes with no guard change. (A,B)
- F3. The static verifier requires every worker to match every slot (`contracts-verify.ts:431-436`). Any two-group design fails it. It must check each worker against its own group without weakening the per-dispatch equality. (A,B)
- F4. Dispatch picks the lowest free slot of any kind (`orchestrator/parallel.md:103`). It must pick by the worker's exact pin, or a Sonnet worker lands on an Opus slot and is blocked as a pin mismatch, not as "occupied". (A,B)
- F5. Numeric names `meta-batch-slot-6..10` keep matching `^meta-batch-slot-\d+$` (`hook-state-tracking.ts:165`, `contracts-verify.ts:381`), so occupancy, lease, completion and evidence code need no name change. A's `meta-batch-slot-sonnet-N` would need every consumer updated. A accepts B's numeric naming. (B, A agrees)
- F6. One constant `batch-slot-pool.json {size:5}` drives generator loop (`make-batch-slots.sh:8`), `parallel_max` for create and repair (`batch-lane.ts:195,210,285,381`) and handoff validation (`validate-handoff-schema.ts:1272`). It must describe two groups. (A,B)
- F7. Repair routing must follow the repair worker's pin, not the gate's or parent's (`batch-lane.ts:381`). (B)
- F8. Mixed queues are documented: the SEO batch plan holds metadata and schema batches together (`test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:54-74,102`), which now need different models. One website run also uses both models over its lifetime (`local-business-website.md:35,130`). No live trace shows both groups overlapping today. (B)
- F9. Pool size 5 came from the operator's example "if we have five, then we have five" and a measured 5-way overlap. No measured ceiling above 5 exists (`issues/closed/batch-slot-pool/slot-pool-dispatch/design.md:15,18`). (A)
- F10. X1-A foreclosed tiered pools and asked for an explicit pool decision on any tier change. O1-O3 supersede the tiered-pool ban. O4 keeps one Opus pool and departs from pooled dispatch for the moved workers instead. (A,B)

## Options
- O1. Slots 1-5 Opus/medium, 6-10 Sonnet/high, with a shared cap of 5 active batches per session across both groups. The cap is one extra condition inside the existing claim mutation: count the session's live claim records before adding one (`hook-state-tracking.ts:181-199`). No new counter or lock. (B recommends, A agrees after rebuttal)
- O2. Same 10 slots, two independent groups of 5. Up to 10 active when both queues overlap. No new counter. (A's first view)
- O3. Split today's 5 slots: 3 Sonnet, 2 Opus. No new slots, permanent loss of speed for both groups. (B)
- O4. Moved workers run by their own names, no pool. Same-name forks cannot overlap, so their batches run one at a time. (A,B: not recommended)
- O5. Rewrite slot pins per dispatch: races on host reload. (A,B: not recommended)
- O6. Switch to Agent-tool dispatch with a per-call model: a new launch path outside the hook chain. (A,B: not recommended)

## Disagreement
- Total cap. B: 10 slot names must not silently double concurrency. Only 5-way overlap was ever proved. A (first view): 5 was an example and a cap adds machinery. After rebuttal B1, the cap is one admission condition, and overlap frequency is unknown (B2), so A's argument does not hold. Resolved toward O1. O2 stays a valid operator choice if 10 at once is wanted.

## Proof needed (A,B)
- Real Sonnet slot run with transcript `message.model` = `claude-sonnet-5-5` at high, initial and repair. One unchanged Opus batch still passes. Wrong-group dispatch blocked. Create and repair handoffs use the group's capacity, not the wrapper count. Under O1: mixed claims up to 5, a 6th refused, capacity back after completion or failure. Overlap claimed only from transcript timing, not same-turn dispatch (`learnings/LESSONS.md:10`).

## Rebuttal B (slots/batch-routing-rebuttal-B.md)
B1-B4 accepted by A and applied above.
