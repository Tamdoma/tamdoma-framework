# Batch routing: independent operator round B

Read 2026-09-29. Read INTAKE, batch-routing Question/Carries, related Taken sections, the requested historical X1-A lock, current implementation, and official Claude Code documentation. Did not consult A/merged slot files or batch-routing Findings. This is a proposed decision, not an implementation or live-runtime result.

## Fixed decisions and lock

G1-C says switch now. E1 requires every moved skill to run `claude-sonnet-5-5` at `high`. S1-A moves nine skills, including exactly three batch workers: `write-batch`, `write-satellite-batch`, `test-meta-tag-batch`. Nine other batch workers remain Opus/medium. Sources: `issues/chart/sonnet-writing/forks/evidence-gate.md:25`, `sonnet-effort.md:14`, `writing-scope.md:19`.

X1-A currently requires all five wrappers to be Opus/medium, blocks worker/slot pin differences, and explicitly forecloses tiered pools. It also explicitly requires another pool decision when a worker changes tier. Source: `issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18`. The options below requiring two model groups must explicitly supersede that part of X1-A. S1-A establishes the need, but is not an already-recorded choice of pool topology or capacity.

## Q1. Which routing and capacity policy?

### O1. Two sets of five static slots, five active batches total per session — recommended

Keep `meta-batch-slot-1` through `meta-batch-slot-5` pinned Opus/medium. Add `meta-batch-slot-6` through `meta-batch-slot-10`, pinned Sonnet/high. These are two model groups behind one concurrency budget. The numeric names preserve existing slot-name recognition. Route by the worker's exact model/effort pair, not by its name prefix or its parent's pin.

Any homogeneous queue can still run five batches. A mixed queue can use both model groups, but their combined active count cannot exceed five within the orchestration session. For example, three Sonnet batches and two Opus batches are permitted. Six total are not. Do not repin a live slot, borrow an incompatible free slot, or lower effort on exhaustion. Wait for compatible capacity to release.

**Why:** This preserves today's maximum batch concurrency and each lane's ability to use all five positions while satisfying the three-worker migration. Ten wrapper files are launch identities, not permission for ten concurrent batches. Static frontmatter retains the existing host mechanism and exact transcript checking. The extra work over O2 is explicit aggregate admission/counting. That is preferable to silently doubling concurrency.

### O2. Two independent five-slot pools, up to ten active batches per session

Same wrapper identities and pins as O1. Each model group has capacity five, independently. `parallel_max` is five per group/lane, not ten for a single worker. A mixed run can reach five Sonnet plus five Opus batches.

**Tradeoff:** Simpler capacity policy because compatible slots bound each group, but it explicitly increases aggregate resource use when queues overlap. Select only if the operator wants that increase. Current `size: 5` and existing round documentation do not authorize it by themselves. This also supersedes X1-A's single-pool constraint.

### O3. Partition the existing five static slots: three Sonnet, two Opus

Pin slots 1–2 Opus/medium and 3–5 Sonnet/high. Route by exact compatible pin. Sonnet lane `parallel_max` becomes three, Opus lane two. Maximum combined active slots remains five without adding ten identities or a separate aggregate cap.

**Tradeoff:** Lowest wrapper count, but permanent loss of parallelism: a five-batch Opus queue must run in at least three waves even when all Sonnet slots are idle. The 3/2 split is a concrete option, not a claim that measured demand supports that allocation. It still creates model groups and therefore still revises X1-A. Prep, repair generation and bounds must use the selected group's capacity rather than a universal five.

## Options not recommended as credible substitutes

- **O4. Directly invoke the moved worker skills and serialize each skill name.** Their own frontmatter would select Sonnet/high, while other workers keep existing slots. This avoids a second wrapper group but sacrifices same-worker concurrency and requires deliberate changes to batch admission, lifecycle and verification. The historical reason for pooled names is the host's refusal to background another live fork with the same skill name (`issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:8`). It is not a drop-in preservation of the batch contract. If revisiting that host limitation, first prove behavior on the installed host. Do not assume it disappeared.
- **O5. Dynamically rewrite or override the five existing wrappers per handoff.** Reject as proposed. The renderer strips worker frontmatter after the wrapper has selected its fork model (`.claude/skills/_shared/scripts/inject-context.ts:269`, `:280`). Official Skill documentation provides static frontmatter model/effort selection, not a handoff-dependent Skill model argument. Rewriting shared files during operation introduces races and uncertain host reload timing. The Agent tool's per-invocation model feature belongs to a different launch interface. Adopting it would require a separate dispatch/lifecycle design, not deleting the current mismatch check.

Moving all slots/workers to Sonnet, keeping the three moved batches on Opus, or running them below high contradicts the settled carries and is not an option.

## Required mechanism changes under O1

| Code | Surface | Required behavior and grounding |
|---|---|---|
| M1 | Dispatch | Change `.claude/workflow/orchestrator/parallel.md:103` from lowest free slot of any kind to lowest free slot with the worker's exact pin, subject to the aggregate five limit. Preserve `handoff.skill` as the worker (`:102`) and record the actual wrapper in state. Treat occupied-slot/capacity exhaustion as queue pressure, not permission to try the other model. |
| M2 | Generator | `.claude/skills/_shared/scripts/make-batch-slots.sh:8` currently loops `.size`, naming slots numerically and emitting one Opus/medium pair at `:19`. Generate both explicit groups deterministically, preserving 1–5 and adding 6–10. Use one canonical pool definition for group membership/capacity and generation. Do not create a second unrelated list in the dispatcher. |
| M3 | Pool size | `.claude/skills/_shared/constants/batch-slot-pool.json:2` currently has only `size: 5`. It conflates wrapper count and concurrency because they currently coincide. Represent group membership/capacity and the aggregate session limit explicitly. Under O1, each group has five compatible wrappers and total concurrent claims are capped at five. The file must not simply become `size: 10`. |
| M4 | Handoff creation and repair | `.claude/skills/_shared/scripts/batch-lane.ts:210` reads one pool size, emits `work.parallel_max` at `:195`, and uses that size for both create (`:285`) and repair (`:381`). Both paths must resolve capacity consistently from the worker. Under O1 each worker still gets five; the mixed total is separately bounded. Under O3 those values become two or three. `units_per_agent_per_round` is batch size and must remain independent (`parallel.md:87`). |
| M5 | Handoff validation | `.claude/hooks/validation/validate-handoff-schema.ts:1272` checks only `parallel_max <= size`. Validate against the worker's eligible capacity under the new definition. Handoff values describe allowable concurrency, not proof of current available slots. Unknown worker/pin/group must produce an explicit error. |
| M6 | Static contract verifier | `.claude/workflow/scripts/contracts-verify.ts:431` currently compares every worker against every slot, so either two-group option fails. Validate each worker's intended assignment, existence of its full eligible group, and exact pins of that group's wrappers. Do not weaken the rule to “some slot somewhere matches” while leaving dispatch free to choose incompatible slots. Also update the global Opus/effort oracle for the selected skills and Sonnet wrappers (`:415`, `:418`). |
| M7 | Runtime admission | Keep `.claude/hooks/infrastructure/effort-guard.ts:99`'s exact model AND effort equality. Pretool already reads the slot and handoff worker pins (`.claude/hooks/pretool/pretool-skill.ts:171`). Add declared slot membership and O1's session-wide active-claim limit at claim time. Check capacity and claim in the same protected mutation, not as a separate read followed by a claim. `claimSlotDispatch()` currently checks only the particular `session_id:slot` key (`.claude/hooks/infrastructure/hook-state-tracking.ts:181`). |
| M8 | Identity and completion | Numeric 6–10 names continue to match `^meta-batch-slot-\\d+$` (`.claude/hooks/infrastructure/hook-state-tracking.ts:163`; `.claude/workflow/scripts/contracts-verify.ts:381`). Preserve worker resolution (`hook-state-tracking.ts:214`), release on rejection (`pretool-skill.ts:327`), completion release (`.claude/hooks/posttool/skill-completion.ts:321`), and exact model/effort transcript evidence (`.claude/hooks/infrastructure/effort-guard.ts:143`). Do not introduce a new name prefix without updating every slot identity consumer. |

“Per session” is deliberate. Current claim keys include session ID (`hook-state-tracking.ts:185`), and blueprint admission additionally uses an orchestration lease (`.claude/hooks/pretool/pretool-skill.ts:406`, `:424`). O1 does not invent an account-wide or machine-wide concurrency scheduler. The same session's active claims must count across both groups, not just the current phase's displayed batch list.

## Can one run need both pools at once?

**F1. One complete workflow needs both models over its lifetime.** Website content uses `write-batch`, while later extraction uses `dev-extract-batch`. Sources: `.claude/workspaces/website/blueprints/local-business-website.md:35`, `:130`. Selecting a single model group permanently at session start would therefore fail even without overlap.

**F2. The described SEO batch plan can have both kinds of pending work together.** `.claude/skills/test-audit-technical-seo/subroutines/prep/compute-audit-batches.md:33` describes parallel metadata/schema planning. Lines `:54`–`:74` contain both metadata and schema batches in one assignment example. Its mapping at `:102` names `test-meta-tag-batch` and `test-schema-batch`. Under S1-A they need different models. Thus routing should be per handoff, and a mixed pending queue is a concrete documented case, not an invented future requirement.

**F3. This is not proof of a currently observed mixed-pool live launch.** Current local website SEO planning is routed through `test-audit-technical-seo`'s `planning-local` parent (`local-business-website.md:25`), and its whole-skill planning procedure directly invokes subroutines (`.claude/skills/test-audit-technical-seo/subroutines/phases/whole-skill-planning.md:68`). The existing `parallel-with` example pairs Opus development work, not Sonnet and Opus (`local-business-website.md:130`, `:138`). I found a documented mixed batch plan and generic concurrency support (`.claude/workflow/orchestrator/parallel.md:375`), not a live trace proving both model pools already overlap.

**D1. Permit both groups to be active when independent admitted work exists, without requiring overlap.** Under O1 enforce five combined claims. This handles mixed batches without assuming all phases are homogeneous or increasing capacity. Do not add new blueprint parallelism merely to exercise the pools. Test the admitted mixed case directly.

## Pitfalls and acceptance evidence

- **R1. Silent capacity expansion:** Ten wrapper names must not imply `parallel_max: 10`, ten per worker, or ten total under O1. Current validation only checks a numeric handoff limit, not aggregate active work (`validate-handoff-schema.ts:1272`). Changing documentation alone does not enforce the combined limit.
- **R2. Weakening pin checks:** Cross-group differences are expected statically, but an individual dispatched slot must still match its worker exactly. Disabling `slot-worker-pin-mismatch` would permit wrong-model generation. Sources M6/M7.
- **R3. Repair routing drift:** A gate can remain Opus while `repairs_with` names a Sonnet writer. Route from repair worker identity, never gate model or parent model. Create and repair both use `poolSize()` today (`batch-lane.ts:285`, `:381`).
- **R4. Live file mutation:** Repinning wrappers around a phase does not solve mixed queues, concurrent sessions or host reload timing. Static definitions eliminate that failure class. Source: renderer behavior and tool docs below.
- **R5. Duplicate skill identities:** Slots exist to avoid same-name live fork conflicts, not merely to print worker context. Preserve distinct names and occupancy tracking. Source X1-A carry `slot-execution.md:8` and `hook-state-tracking.ts:181`.
- **R6. Model substitution or effort overrides:** Host policy can substitute a model, and environment effort/caps can block high. Retain observed exact-model/effort verification and show explicit failure, rather than falling back. Sources `.claude/hooks/infrastructure/effort-guard.ts:107`, `:121`, `:143` and official docs below.
- **R7. Verification must prove routing and lifecycle, not only generated YAML:** Regenerate all wrappers and compare committed output. Test each moved worker's pool selection, all nine unchanged worker assignments, wrong-group rejection, initial and repair handoffs, mixed claims up to five, sixth-claim refusal, occupied-slot refusal, and capacity release after completion/failure. Preserve unrelated Opus fixtures. Use the existing pin/slot/render/evidence tests and live trace helpers. The prior lesson warns that `claude -p` can serialize apparent parallel Skill calls (`learnings/LESSONS.md:10`), so do not call same-turn dispatch proof of overlap without transcript timing.

## Research and tool documentation

**E1 — Primary implementation and prior operator decision, read 2026-09-29.** X1-A at `issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18`; dispatch, generator, pool and admission sources in M1–M8. Finding: the current pool is intentionally homogeneous. The new selective worker policy requires an explicit model-group decision and a changed static compatibility relation, while individual dispatch equality remains valid.

**E2 — Primary tool documentation, read 2026-09-29.** [Claude Code skill frontmatter](https://code.claude.com/docs/en/skills#frontmatter-reference). `model` selects a forked skill's model with `context: fork`; `effort` overrides session effort. `background` controls waiting for a fork. This supports static wrapper pins. It does not document selecting the model from handoff content or an override returned by the context renderer.

**E3 — Primary tool documentation, read 2026-09-29.** [Claude Code subagent model selection](https://code.claude.com/docs/en/sub-agents#choose-a-model). Agent invocation can supply a model, and full IDs are accepted. That is a different launch interface from the current Skill call. Model allowlists may cause substitution, so requested configuration alone is insufficient runtime proof. Do not infer an equivalent Skill argument or migrate to Agent without accounting for the framework's admission, identity, outputs and completion machinery.

No practitioner report is stronger than the repository code and host contract for this routing question. No live launch was performed in this chart round.

## Proposed operator answer

Choose **O1**: explicitly revise X1-A to permit Opus/medium slots 1–5 and Sonnet/high slots 6–10, route each handoff by exact worker pin, and retain a five-active-batch budget across both groups per orchestration session. This satisfies S1-A and E1 without reducing existing homogeneous-lane capacity or silently doubling concurrency.
