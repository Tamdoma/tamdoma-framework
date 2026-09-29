# Batch routing, slot A (independent) 2026-09-29

## Mechanism today
- Slots exist because Claude Code will not background a fork while a live task has the same skill name. Distinct names run together (measured overlap 5). (`issues/closed/batch-slot-pool/slot-pool-dispatch/brief.md:7`)
- Model and effort come from the slot's frontmatter. The worker body is rendered into the slot and its frontmatter is dropped (`inject-context.ts --render`).
- Admission is already per slot: it compares the invoked slot's pin with the handoff worker's pin (`pretool-skill.ts:172-180`, `effort-guard.ts:99-104`). A Sonnet slot running a Sonnet worker passes today with no guard change.
- Static verifier demands every worker match every slot (`contracts-verify.ts:431-436`). Two pools fail this check.
- Slot identity is one regex, `/^meta-batch-slot-\d+$/` (`hook-state-tracking.ts:165`), used by occupancy, lease, completion and pretool.
- Dispatch picks the lowest free slot, not by pin (`orchestrator/parallel.md:103`). Pool size is one constant (`batch-slot-pool.json`) that sets `parallel_max`.

## Options
- R1 (recommended). Second generated pool at Sonnet/high, for example `meta-batch-slot-sonnet-1..5`. The generator writes both pools from one constant with a per-pool pin. Dispatch picks the lowest free slot whose pin matches the worker. The verifier checks each worker against its own pool, and every slot in a pool shares one pin. The slot regex accepts both pools. This reverses X1-A's "tiered pools foreclosed" as an explicit operator pool decision, which X1-A itself asked for.
- R2. No pool for the 3 moved workers. The parent calls the worker by its own name as a Sonnet fork, and the worker's frontmatter applies directly. Same-name forks cannot overlap, so these batches run about one at a time. write-content and satellite runs lose their 5-way parallel speed.
- R3. Dispatch through custom agents (`.claude/agents/*.md` with model and effort) in place of Skill slots. This replaces the slot, hook-mapping and evidence chain that slot-pool-dispatch built. Too wide for this chart.

## Pool size and overlap
- Can one run need both pools at once? A parent dispatches only its own worker type, and phases run in order, so one run rarely needs both pools. Two sessions or parallel issues can. Separate pools mean they never block each other.
- Keep one size constant for both pools (5). One more knob gains nothing today.

## Pitfalls
- A dispatcher that still picks "lowest free slot" sends a Sonnet worker to an Opus slot. The guard blocks it with `slot-worker-pin-mismatch`, not "occupied", so the orchestrator stalls. parallel.md must pick by pin.
- A slot name that fails the regex silently loses occupancy tracking and completion evidence. Every consumer of `isSlotSkillName` must accept the new pool.
- Proof needs one real Sonnet slot run showing message.model `claude-sonnet-5-5` at high, plus one untouched Opus batch still passing.
