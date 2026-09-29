# Batch-pool operator round — B

Research date: **2026-09-29**. Independent review of the requested intake, fork sections, binding locks and live code. No peer files read. Only this output file was written. No live dispatch probe or paired quality trial was run.

## Binding boundaries

- **L1 — Destination lock:** worker assignments come from the model/effort/basis oracle; generated slot pins come from the pool-level assignment, not separately maintained slot oracle entries. Source: `forks/destination-and-gate.md:33`.
- **L2 — Quality lock:** every route of a promoted worker must pass its own paired evaluation. Sonnet supports only medium/high in this change. Remaining subjective quality is judged blind by a forked Opus 5.5/high skill; undecided is not passing. Sources: `destination-and-gate.md:34` and `:35`.
- **L3 — Execution lock:** trials run in implementation leaves with Sonnet-pinned scratch slots. Production batch-worker changes require this pool decision as well as passing records. The runtime probe remains before handoff. Source: `destination-and-gate.md:36`.
- **L4 — Benefit lock:** quality must hold and measured cost or time per accepted result must improve. Source: `destination-and-gate.md:37`.
- **L5 — Prior pool lock:** X1-A fixed all five slots to Opus/medium and explicitly foreclosed tiered pools until a future explicit decision. Source: `issues/closed/opus-effort-tiers/chart/forks/slot-execution.md:18`. The intake reopens the model destination; it does not itself choose the new pool mechanism.

The first three fork paths above are relative to `issues/chart/sonnet-skill-pins/`. Code paths below are relative to the repository root.

## Research and mechanism

| Code | Tier, source, date read | Finding |
|---|---|---|
| F1 | Operator material, L1–L5, 2026-09-29 | Per-worker promotion and medium/high choices are locked. Pool shape and capacity remain decisions. |
| F2 | Primary code, `.claude/skills/_shared/scripts/make-batch-slots.sh:8`, `:19`; `_shared/constants/batch-slot-pool.json:2`; `meta-batch-slot-{1..5}/SKILL.md:7`, 2026-09-29 | The constant contains only size 5. The generator hardcodes Opus/medium. All five committed wrappers have those pins. |
| F3 | Primary code, `.claude/skills/_shared/scripts/inject-context.ts:157`, `:269`, `:280`, 2026-09-29 | A slot loads the worker named by the handoff, selects unit/repair subroutines, strips worker frontmatter and injects its body. Injecting another model name cannot change the fork's model. |
| F4 | Primary code, `.claude/workflow/scripts/contracts-verify.ts:414`, `:431`; `.claude/hooks/infrastructure/effort-guard.ts:99`, 2026-09-29 | Static validation requires every worker to match every slot. Runtime correctly compares the selected worker and selected slot. Mixed pools require replacing the static all-to-all check, not removing runtime equality. |
| F5 | Primary code, `.claude/hooks/pretool/pretool-skill.ts:161`, `:215`, `:297`, `:339`, 2026-09-29 | Admission resolves the worker pin, checks it before claiming a slot, and stores the expected pin with the dispatch. Enforcement rejection releases the claim. Keep that ordering. |
| F6 | Primary code, `.claude/hooks/infrastructure/hook-state-tracking.ts:163`, `:181`, `:203`, 2026-09-29 | Slot names use a numeric suffix. Claims are keyed by session plus slot, and claim/prune/write runs inside one strict state mutation. There is no aggregate active-slot limit here. Adding names increases the number claimable by a session unless admission also gains a total cap. This is not a cross-session machine-wide scheduler. |
| F7 | Primary code, `.claude/skills/_shared/scripts/batch-lane.ts:195`, `:210`, `:285`, `:381`; `.claude/workflow/orchestrator/parallel.md:88`, `:103`, 2026-09-29 | Both create and repair handoffs stamp `work.parallel_max` from the same pool size. The orchestrator chooses the lowest unused numeric slot without consulting model/effort. Size currently means concurrency, not units per batch. |
| F8 | Primary documentation, [Claude Code skills](https://code.claude.com/docs/en/skills), frontmatter and dynamic-context sections, 2026-09-29 | Forked skills take their model from frontmatter; effort overrides session effort. Injection supplies prompt content. Availability and auto-mode restrictions can affect model selection, so a declaration is not execution proof. This supports static pinned wrappers plus real-host evidence, not runtime rewriting of wrapper files. |

No named practitioner report establishes correctness of this repository's dispatch mechanism. Primary code is the stronger evidence for these questions. Earlier model-quality reports cannot prove a worker or pool passes L2–L4.

## Q1 — Should a passing worker be able to move while another worker stays on Opus?

### O1 — Yes: use separate static slot groups for each approved model/effort pair. Recommended.

Keep Opus/medium for unpromoted workers. Add a Sonnet/medium group when a worker passes there, and a Sonnet/high group when a worker passes there. Support both approved Sonnet efforts without requiring both groups to be populated initially. Select the group by the worker's reviewed oracle/file pin. No automatic escalation, fallback or per-item model selection.

**Reason:** the 12 workers have different contracts. A rendered-site reviewer should not force a passing metadata writer to remain on Opus, and a medium writer should not force a high candidate to use the wrong effort. This explicitly reopens X1-A's prohibition on tiered pools.

**Mechanism:**

- Extend `batch-slot-pool.json:2` with the configured groups' model, effort and explicit slot identities, plus the capacity decision in Q2. Worker assignment remains in the oracle. Do not duplicate worker-to-pool membership: derive it by exact model/effort equality.
- Change `make-batch-slots.sh:8` and `:19` to generate each group's wrappers from its pool pin. Preserve existing numeric names for the Opus slots. Allocate distinct, stable numeric identities for additional groups so current slot-name recognition need not change merely for naming.
- In `contracts-verify.ts:414`, apply the locked worker-oracle check and validate slot pins against their owning pool. At `:431`, replace all-to-all equality with: each batch worker has a compatible configured group; every generated slot matches its owning group; identities are unique and declared slot files exist. Do not add per-slot oracle maintenance in conflict with L1.
- In `parallel.md:103`, select the lowest available slot **within the compatible group**, respecting Q2's shared capacity. Full means wait for completion; no compatible group means a configuration error. An idle slot at another effort is not eligible.
- Preserve `effort-guard.ts:99` equality, availability and override checks. In `pretool-skill.ts:215`/`:297`, validate selected slot membership before admission. Keep the worker identity and expected pin through completion. A regex match alone must not admit undeclared slots.
- `inject-context.ts:269` continues to render the worker unchanged. Model routing belongs before the fork, not inside the injected prompt.
- Update `batch-lane.ts:210` and both create/repair call sites to use the selected group's usable concurrency under Q2 rather than interpreting total generated filenames as capacity. Keep `handoff.skill` as the worker.

**D2/D4 compliance:** scratch trials cover every reachable worker route at the proposed exact pair. Infrastructure may land with all workers still on Opus. After this explicit decision, promote each passing worker only with a usable matching production group, worker pin, oracle basis and passing record in one consistent change. A failed or undecided worker retains Opus. No production worker flips just because a group exists.

### O2 — No: keep all five slots and all batch workers on Opus/medium.

**Reason to choose:** avoid new routing and capacity logic if expected batch savings do not justify it.

**Mechanism:** add the explicit Opus/medium pool pin to `batch-slot-pool.json`, make the generator read it under L1, and preserve the existing equality/selection behavior. The broader oracle changes remain destination work. No new slot names or capacity rules.

**D2/D4 compliance:** Sonnet trials can still run in scratch consumers, but passing records do not authorize production batch promotion under this answer. Record that deliberate deferral. Non-batch candidates can proceed independently. This option does not deliver batch savings and must not be described as doing so.

### O3 — Move the entire existing five-slot pool to one Sonnet pair only when all 12 workers pass that same pair.

Choose medium or high after evidence, not by averaging worker needs.

**Reason to choose:** lowest routing complexity if the evidence genuinely supports a homogeneous pool.

**Mechanism:** use one pool-level Sonnet pin in the constant/generator; update all 12 worker pins and their oracle records together. Retain all-to-all equality and existing numeric selection. Update static checks to accept the reviewed model assignment, as required by D1. Do not change the global default for unrelated skills or templates.

**D2/D4 compliance:** every worker needs its own all-route passing record at the same effort against its current Opus/medium baseline. If one fails, the production cohort does not move. Cost/time must pass per worker, not only for the aggregate workload. There is no exception for reviewers.

**Why not recommended:** it couples unrelated acceptance decisions. A high-only pass can block an otherwise successful medium cohort; moving everything high can erase medium-worker savings. This remains a valid measured outcome, not an assumed impossibility.

## Q2 — If O1 is chosen, should separate groups increase concurrent work?

### O4 — Preserve five active batch forks per session across all groups. Recommended.

Give each active pair five distinct static wrappers so a homogeneous workload can still fill five positions. Keep existing Opus names 1–5. A concrete allocation is Sonnet/medium 6–10 and Sonnet/high 11–15, generating a new group only when needed by a promotion. These are alternative execution identities, **not permission for 15 active forks**.

**Reason:** preserves current throughput capacity without silently multiplying API load or throttling one model's workload to a fraction of five.

**Mechanism:** enforce an aggregate count for the current session inside `hook-state-tracking.ts:181`, in the same strict mutation as prune/check/claim. Check exact group membership and occupancy, then reject a sixth claim without leaving state. `pretool-skill.ts:297` must distinguish group exhaustion/total exhaustion from pin mismatch. `parallel.md:103` waits and resumes when an active claim releases; `:105` retains deadline/TaskStop behavior. Derive `batch-lane.ts`'s concurrency from group size and the aggregate cap, not the sum of names. Preserve session-scoped semantics; a machine-wide cap would be a separate expansion.

**D2/D4:** use the same five-active ceiling in scratch comparisons and production acceptance tests. Prove mixed-group admission, release and queue behavior before any promoted worker depends on it. Pair-specific quality evidence still belongs to each worker.

### O5 — Partition five existing wrappers among the pairs.

**Tradeoff:** fewer wrapper files and the existing identities naturally bound occupancy, but capacity is fragmented. A 2/2/1 split permits only one simultaneous high worker even when four other slots are idle. Choosing this option requires explicit counts for each active group, not an implementer guess.

**Mechanism:** repin the assigned numeric subsets through the pool configuration/generator; change compatible selection and static validation as in O1; have create/repair handoffs use the worker group's capacity. Preserve runtime equality. Change the parallel contract's current single-size assumption.

**D2/D4:** promotion waits for group allocation plus each worker's record. Rerun accepted-result time measurements under the actual smaller capacity before claiming a timing benefit. A passed isolated unit does not prove queue-level improvement.

### O6 — Five active forks per group, with no shared five limit.

**Tradeoff:** up to 15 concurrent forks when all three pairs are active, which increases load and changes the original capacity policy.

**Mechanism:** O1's routing plus explicit per-group capacities and revised parallel contract. The existing unique-name claim mechanism can support more names, but does not establish rate-limit or host capacity. Both `batch-lane.ts` paths must expose per-group limits rather than the total filename count.

**D2/D4:** all worker route gates remain; additionally validate mixed workload throughput and cost under the increased concurrency. Do not credit model savings from a comparison that merely gave Sonnet more concurrent capacity. Not recommended without a separate throughput need.

## Worker coverage required by D2

All 12 currently pin Opus 5.5/medium at `SKILL.md:7`. Each reference below means `.claude/skills/<worker>/SKILL.md:<line>`. These are route obligations, not recommendations to promote any particular worker.

| Worker | Reachable work to cover |
|---|---|
| `arch-template-build-batch:19` | Template-type section referencing; create/review input differences at `:21`. Repair reads are declared but no repair-kind mapping exists. Check unmapped-repair rejection, not invented successful repair coverage. |
| `design-compose-batch:16` | Custom and template compositions; missing-slots repair; create/review/repair input differences. |
| `design-shape-extraction-batch:16` | All 16 declared page kinds feeding content-shape extraction. Shared subroutine code does not establish equal quality across content types. No declared repair mapping. |
| `design-variant-batch:18` | Variant creation plus functional and distinctness repairs. Create injects the brief; repair reads the revised brief. Include allowed asset/reference inputs. |
| `dev-assemble-batch:23` | Page assembly, failing-check and site-annotation repairs; fidelity and ordinary paths; optional version-sensitive lookup behavior described at `:45`. |
| `dev-extract-batch:17` | Page extraction, missing-fields repair and review-only correction behavior at `:46`. |
| `test-check-batch:22` | Universal, quality-criteria and category-rules checks across the categories actually used. Include clean and seeded-defect artifacts, not only report generation. |
| `test-meta-tag-batch:17` | Meta-tag generation across actual supported page scopes. No declared repair-kind mapping. |
| `test-rendered-satellite-batch:16` | Site review, review-only rejudgment, assignment repair/rejudgment, peer comparisons and the over-10-unit refusal at `:43`. |
| `test-schema-batch:17` | Schema recommendation across actual page/entity types. No declared repair-kind mapping. |
| `write-batch:18` | All 16 page kinds; missing-section and violation repairs; create/review/repair modes at `:38`. |
| `write-satellite-batch:15` | All 15 unit types, including dilutor choice; paragraph/link/review repairs; update review and published-body swap behavior at `:62` and `:68`. |

`inject-context.ts:157` selects actual subroutines from unit types and repair kinds. A worker log saying `whole-skill` does not reduce these obligations to one route. Enumerate supported paths and meaningful input classes in each paired record. Do not test every theoretical combination or broaden worker functionality. An unsupported repair must keep failing explicitly.

## Pitfalls and implementation proof

- **R1 — Two models can require three groups.** Sonnet/medium and Sonnet/high cannot share a statically pinned group. Neither a handoff field nor worker-body text overrides the fork's effort.
- **R2 — Do not rewrite shared wrapper files per dispatch.** Concurrent callers and cached skill definitions make that a different, unproven mechanism. Static groups remove that race.
- **R3 — Do not weaken equality to a model allowlist.** A Sonnet/high worker on a Sonnet/medium slot is still wrong. Compare the exact pair and require declared membership.
- **R4 — Do not make one group's temporary exhaustion select another group.** Wait for capacity. Missing compatible configuration must fail clearly. No automatic model fallback is authorized.
- **R5 — Track outcomes beyond output presence.** `parallel.md:83` separates coverage, worker outcome and gate acceptance. The rendered-review worker can refuse an oversized handoff while replying DONE (`test-rendered-satellite-batch:43`). Neither signal alone proves success.
- **R6 — Slot scope is not worker scope.** The wrapper admits Read/Write/Bash; several worker bodies prohibit Bash. Rendering strips more than just model/effort frontmatter. Preserve and test existing tool behavior rather than claim a new model-only pool fixes permissions.
- **R7 — Preserve active-run identity.** Never repin or recycle a group's identities while its dispatches are active. Complete/drain affected work before deployment. Verify success, blocked admission, stop, expiry and resumed queue paths release or retain the correct claims.
- **R8 — A pool success is not a worker success.** Test generator determinism, unknown/duplicate identities, wrong pair rejection, missing compatible groups, cap admission and release separately from quality trials. Verify create and repair handoffs. Test that rendering the same worker through compatible wrappers yields the same instructions.
- **R9 — Live proof is still outstanding.** Before handoff, use the consumer identity in an isolated scratch consumer to show an actual Sonnet fork/slot at its intended effort under the intended mode. After implementation, verify each enabled pair and dispatch path through completion, including mixed-pool concurrency. No live hooks were run here, and no runtime success is claimed.

Recommended operator answers: **Q1/O1** (independent static groups by exact pair), **Q2/O4** (five active forks per session across groups). Authorize the routing mechanism now; authorize each worker's production move only through the already-locked D2–D5 evidence gate.
