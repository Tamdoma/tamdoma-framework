# Slot B — simplify within the existing machinery

At HEAD `58f525efb`, the machinery already supports selective context and aggregate worker completion. **Use thinner satellite skill routes, not a new execution lane. Keep subscription prose generation.** New script-lane registrations and shared batch repairs are not authorized by the machinery-freeze instruction.

## 1. What already fits

- **F1 — Route selection is real conditional loading.** `inject-context.ts:119–129` resolves explicit route, handoff route, then blueprint route/default. `:157–161` selects only that route's subroutines. `:176–187` loads `context_loading.always.libraries` plus libraries for selected targets; an empty route uses `targets.full`. Principles, kit quickref/contracts and the handoff remain (`:170–174,213`). A thin route therefore helps only if its kit and always-loaded context are also small. Script source is not automatically injected merely because a subroutine names its command.
- **F2 — Local planning belongs to SKILL.md.** `.claude/workflow/skill-shape-contract.md:88–122` permits an empty route to select advertised procedures once, inline. A subroutine may neither dispatch another Skill nor choose sibling subroutines (`:59–69`). A network runner may call script functions; it cannot act as an agent coordinator that launches writing skills from its fork.
- **F3 — Batch loading already selects page-kind procedures.** `inject-context.ts:132–156` loads the declared parent and the unique subroutines mapped from `work.items[].unit_type` and repair kinds. Libraries are **not automatically selected per unit type**: with `context_loading`, the batch branch loads `always` plus `batch.libraries` (`:176–184`). Put page-specific facts in unit briefs and specialized instructions in the mapped subroutines. Avoid one oversized batch library.
- **F4 — Batching is an established three-phase protocol.** `.claude/workflow/orchestrator/parallel.md:73–107`: prep → bounded workers → finalize, normally eight units/worker, five slots, worker-owned page outputs, single-writer manifest finalization. `write-batch/SKILL.md:14–43` demonstrates parent, units, repairs and read declarations; `design-compose-batch/SKILL.md:14–27` demonstrates multiple per-unit inputs. `batching.md:3–18` is an emergency continuation protocol, not a cheaper alternative for ordinary atomic pages.
- **F5 — Parallel phase completion differs from skill capability.** `invoke-contract.md:130` and `.claude/hooks/posttool/posttool-core.ts:369–405` leave a **blueprint phase marked parallelizable** to the orchestrator's aggregate completion. Separately, declaring a **skill** parallelizable requires batching or internal parallelism (`invoke-contract.md:153–160`). Do not add a bare skill flag to suppress phase advancement.
- **F6 — Script lane is closed to new satellite registrations at this HEAD.** `skill-shape-contract.md:75` reserves it for an audited set. `.claude/workflow/scripts/contracts-verify.ts:259–268,303–306` hardcodes that set and rejects other names. Expanding it changes shared machinery, even if the edit is small. `invoke-contract.md:132,143` does not authorize executing an ordinary registered fork skill inline instead.

Paths abbreviated as `inject-context.ts` above refer to `.claude/skills/_shared/scripts/inject-context.ts`; worker SKILL paths are under `.claude/skills/`.

## 2. Subscription writing options

Assumption: ten sites, twelve pages each, 120 pages, no repairs. Counts are writing workers plus writing-specific prep/finalize calls, not all network work. Output length and repair effort can increase them.

| Option | Sessions and context | Completion and blockers | Judgment |
|---|---|---|---|
| **O1 Current per-site fork, narrowed prose route** | 10 writers. Shared network planning prepares briefs; one finalizer aggregates prose/check results. Each writer sees one site's voice, page briefs and needed page-kind procedures. | Mark content's blueprint phase parallelizable, dispatch the ten sites sequentially under the current non-batch skill, and let the orchestrator advance only after the declared site inventory is complete. No #55/#56 generator dependency. This avoids ordinary N-completions advancement, not stale-completion #48 globally. | **Recommend for the immediate frozen-machinery rollout.** Strongest site-level consistency, least new surface. Twelve long pages may exceed a practical session budget; measure before promising one call/site. Do not hide a declared bounded-batch inventory to evade its mandate. |
| **O2 Satellite batch worker, parent write-satellite-content** | At eight pages/worker: 15 mixed-site workers + prep/finalize = 17 calls. Site-contained partitions give 20 workers + 2 = 22. Loads only encountered kind/repair procedures, small common libraries and explicit briefs. Five slots limit concurrency, not total sessions. | Uses the existing prep/execution/finalize phases and slot completion. #55 is avoided in new producer data by emitting canonical work.items and declaring reads. #56 still blocks the prescribed shell helper on guarded paths. Not production-ready under an absolute machinery freeze. | **Preferred scale-up after the existing lane defect is resolved separately and measured.** Prefer site-contained batches despite five extra workers. Mixed-site sessions invite voice, identity and provider leakage. |
| **O3 Reuse write-content/write-batch unchanged** | Nominally 15 + prep/finalize, but actual satellite conversion/repair calls are extra. Loads write-content's kit, common humanizer libraries and its commercial-page procedures. | Same #56 blocker. write-batch already declares spec_path reads; provide those fields. Existing QA/review satellite kinds are absent from its units map. | Reject unchanged reuse. `write-content/SKILL.md:169–203` owns its own unit specs/output layout; `write-batch/SKILL.md:19–36` does not implement satellite source, sentinel and ranking obligations. Reuse its **batch pattern**, not an incompatible content contract. |
| **O4 Routes per page-kind group** | With three groups/site, 30 writing sessions; exact count is sum of nonempty groups. Group routes inject only their procedures/libraries, with the same site's brief. | Aggregate content phase still required. No batch-helper dependency if using ordinary routed calls, but this is not a substitute for the bounded lane when unit_execution batching is declared. | Useful for targeted repairs or exceptional large sites, not default. More repeated voice/context loading. One shared kind session across sites saves calls but weakens site coherence. |

Current writer frontmatter is `claude-fable-5-1`, `effort: medium`, `context: fork` (`write-satellite-content/SKILL.md:8–14`), not a production API call. Its known source-text footprint is 9,754 bytes of SKILL plus 8,423 bytes of principles/quickref/default phase, before handoff, runtime overhead and later reads. All fourteen kind procedures total another 17,801 bytes; the injector does **not** automatically load all of them today. A batch worker adds its own small body and parent kit/common libraries, then only selected kind documents. These are bytes, not measured tokens or full context sizes.

For either O1 or O2, scripts prepare page briefs containing site identity/voice, canonical route, sourced facts, required anatomy, allowed names and link sentinels. The subscription worker writes prose and makes any semantic anchor judgment. Scripts inject links, wrap metadata, validate and report precise repairs. No production import of `llm/provider.ts`, `anthropic.ts` or capture-enabled replay. Reuse existing `subroutines/targeted/page-kind-*.md`; e.g. `page-kind-topn_list.md:5–29` already specifies the necessary evidence and output obligations.

### Limits of the batch evidence

#55's headline is too broad: `make-batch-handoffs.sh:102–106,144` already preserves extra unit fields and emits work.items. Missing `spec_path` originates in producers that omit it. `dev-extract-batch/SKILL.md:14–22` lacks reads, unlike write-batch. A new satellite worker can declare `batch.reads.create: [spec_path]`, with each complete page brief at that field, without changing the injector.

#56 is a real dependency, not solved by a new batch skill. The fixed protocol calls the shell helper (`parallel.md:94,102`); the Bash classifier permits trusted Bun/Node runners but rejects this guarded shell invocation. Do not port the shared helper, alter hooks, hand-author a replacement protocol or conceal path arguments inside this chart. A valid fixture handoff can prove injection locally while real batch rollout remains blocked.

The slot carrier at HEAD has no model/effort pin (`meta-batch-slot-1/SKILL.md:1–11`) and strips worker frontmatter when rendering (`inject-context.ts:218–238`). Do not claim the new batch worker's own model pin controls runtime. The prior slot-execution decision addresses this separately; it is not permission to modify the pool here.

## 3. Deterministic work without new machinery

| Work | Allowed cheapest shape |
|---|---|
| Persona + IA | One network plan **fork**, exact thin run-script route, invoking existing generators over sites. |
| Schema + link allocation | Same plan fork after implementing deterministic mapper/allocation functions. Citation research remains in the subscription research phase. Existing prose recipes are not executable functions. |
| Image slots/assets | Token-independent inventory in plan. Token-dependent assets after design tokens exist (`design-bootstrap-image-slots/scripts/load-model.mjs:23`). Existing scripts can be called from the owning fork. |
| Anonymization + audit | One network verification fork, thin script route. Sequence completed build → transform → final HTTP audit → network comparison. Keep independent per-site ledger checkpoints. |
| Status | Call the existing status script from verification/deploy scripts, with shipped styling. No separate status-model dispatch or bootstrap required. |
| Deploy | One network fork calls existing deploy core and status, preserving per-site results/liveness. Domain work keeps its existing routed skill and approvals. |

Do not pretend these are `lane: script`: they remain the default fork lane with `context: fork`, the canonical handoff/injector/log, minimal required tools and one exact `run` route. An owning script executes deterministic helpers without nesting Skill calls. Keep the network wrapper's kit and route libraries small. Failed script exit means failed/HALT log, never successful completion.

Model/effort remain explicit per skill. A low-effort thin runner is the cost candidate; use the repository's approved model tier and its required paired check before lowering effort, rather than choosing a cheaper model or changing the slot pool. Current writer Fable/medium is the observed HEAD, not a claim that the later Opus-tier contract has landed. Machinery savings come first from fewer forks and fewer loaded documents; no runtime pricing assumption is needed.

## 4. Recommended immediate shape

| Phase | Lane / calls for ten sites |
|---|---|
| Init | Thin network fork, 1 |
| Research | Subscription research fork, 1 |
| Plan and page briefs | Thin network fork, 1 |
| Content | Existing satellite writer with prose route, 10 site forks; blueprint phase aggregate completion |
| Design/build | Existing Astro skill with explicit satellite route, 10 site invocations; retain its admitted internal/unit lanes, no new coordinator inside a fork |
| Verify and status | Thin network fork, 1; content injection and checks have already completed before build |
| Human gate | Existing human checkpoint |
| Domains | Existing per-network fork route, 1 |
| Deploy/status | Thin network fork, 1 |

Make content finalization an explicit **separate phase before build** if the scripts cannot run inside each writer's existing allowed Bash context. That adds one call and one phase. Do not postpone injection/required schema checks until after rendering. The ordinary target is nine top-level phases and **26 outer Skill calls** (27 with separate content finalization), before internal build workers, repairs and any additional rendered review chosen in quality-proof. If the operator chooses the script renderer, its build is one thin fork: **17 calls**, or 18 with separate finalization. These are comparable outer-call estimates, not total model-cost promises.

O2 later adds prep/execution/finalize structure and 20 site-contained writing workers instead of ten, so it is a context/throughput/retry improvement to measure, not automatically fewer sessions. Under this task's freeze, it is not the immediate production route.

This shape can own #39/#40/#46/#50/#52/#61/#64 through actual plan/interface repairs, #62 through static status styling, and #41/#42/#44/#47/#49/#53/#59/#60A/#65 through named local fixes or the separately chosen renderer. It preserves already delivered fixes. #63 remains quality-proof. #48/#51 remain shared invariants outside this chart; phase aggregation avoids one trigger but does not fix them. #55/#56 stay shared batch defects. Non-satellite updater, shell-parser and website extraction/path reports remain out of scope.

## 5. Corrections to process-shape findings

- **D1:** “Script” must distinguish a script **inside a fork** from audited `lane: script`. The latter is unavailable to these new skills without changing `contracts-verify.ts:259–268,303–306` and the shared contract.
- **D2:** Conditional loading already exists. The chart need not invent a context mechanism or rewrite write-content. Declare narrow routes/context_loading in satellite-owned skill surfaces. Unit-type selection and per-target library selection are different injector branches (`inject-context.ts:147–187`).
- **D3:** Ten content completions require a parallelizable blueprint phase and explicit aggregate completion. The existing content phase is not marked that way (`satellite-network.md:50–52`); simply saying “one call per site” retains #48's ordinary trigger. Do not change the hook here.
- **D4:** A page batch proposal is not unconditionally runnable at HEAD. The canonical generator does emit work.items, but #56 blocks its normal invocation. Neither changing a worker nor conditional loading fixes that shared dependency.
- **D5:** The chart's approximately 17 sessions applies to the renderer branch with thin forks; the Astro branch adds per-site build calls and possibly internal workers. Full skill directory size is not per-session context size. Count actual route injection, observed reads and repairs.
- **D6:** The remaining sentence counting “page API calls” in process-shape's findings is stale. Production writing, repairs and semantic probes use the subscription session. Replay is test-only and must not capture through the API.
