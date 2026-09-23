# Context trim — independent B round

Read 2026-09-23. Slot A was not read. The exploration, motion and font decisions remain locked. This round concerns how to deliver sufficient context without repeating instructions or limiting creative choices. Paths beginning `kit/`, `libraries/` or `subroutines/` below are relative to `.claude/skills/design-create-mockup/`.

## K1 · Should industry research be mandatory, discretionary or removed?

**Findings.** The planner mandates two trend/example searches and 3–5 trends (`subroutines/prep/variant-planner.md:97–109,288–290`). The whole-skill route repeats that requirement, hardcodes 2025, and adds another search per variant (`subroutines/phases/whole-skill-homepage-variants.md:149–152,187`). Neither establishes that the supplied brief has a missing fact. Repeating competitor aesthetics can plausibly narrow variation, but that is a risk, not a measured result here.

**Research: operator**, `issues/chart/design-homepage-variants/INTAKE.md:13,22`: reduce wasted context while preserving creativity. **Practitioner**, Anthropic Applied AI team (Prithvi Rajasekaran, Ethan Dixon, Carly Ryan, Jeremy Hadfield), [Effective context engineering](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), read 2026-09-23: retrieve relevant information when needed, with a hybrid of upfront essentials and targeted exploration. They also acknowledge retrieval latency. This supports research for a named uncertainty rather than a search quota.

- **O1 (recommended):** Planner chooses research when it resolves a concrete gap in audience, business context, reference understanding or the proposed direction. Keep only the useful finding and source in the relevant brief. Remove mandatory queries, trend counts and repeated worker research. This retains useful evidence without ritual searching.
- **O2:** Remove industry-trend research entirely from this phase, relying on supplied business/content research. Cheapest, but a genuine design-context gap must then be resolved elsewhere.
- **O3:** Keep mandatory searches. Predictable procedure, but adds work whether or not the answers affect the design.

**Pitfalls.** Optional research must not become an empty mandatory “trends applied” table (`kit/contracts.md:153–158`). A competitor's treatment is inspiration, not new client copy or a binding structure. Required reference inspection for an explicit re-skin remains separate from optional trend research.

## K2 · What should each isolated worker actually load?

**Findings.** The real batch injection is narrower than its prose claims:

- `inject-context.ts:135–139,170–187,208–213` uses the parent's kit metadata, always libraries plus **batch.libraries**, the selected unit subroutine and the full handoff. It does not inject the parent SKILL body or automatically follow paths mentioned in prose.
- Parent `SKILL.md:71–72` declares only quickref. Therefore `kit/contracts.md` is **not injected**, despite the batch's claim that contracts are above (`.claude/skills/design-variant-batch/SKILL.md:38`). The HTML template is also not injected.
- The batch explicitly injects all three animation libraries (`design-variant-batch/SKILL.md:15–18`), even for native motion. Changing only the parent's `context_loading.targets` does not change this batch list.
- The worker permits only paths in `work.items`, exactly two turns and no library/IA/manifest reads (`design-variant-batch/SKILL.md:38–44`). Its injected builder nevertheless requests assignments, content manifest, master handoff, IA, tokens, animation library and template (`subroutines/build/variant-builder.md:99–160`). On-demand reference loading cannot work under those instructions.

**Measured bytes**, raw UTF-8 on disk, not tokens or billed usage:

| Surface | Bytes | Batch injection today |
|---|---:|---|
| Design principles | 2,947 | Yes |
| Quickref | 3,698 | Yes, including page-mockup instructions |
| Motion patterns + GSAP + animation strategy | 44,615 | Yes, all three |
| Variant builder | 16,580 | Yes |
| Contracts | 10,271 | No |
| HTML template | 10,642 | No |
| DNA library | 50,217 | Planner, not this batch |
| Variant planner | 12,508 | Planner route |
| Whole-skill homepage route | 15,869 | Direct homepage route |

Reconstructing `section()`/join behaviour from `inject-context.ts:165–187,208–215` yields **68,066 bytes** of static batch injection before the handoff and its separator. This excludes the batch wrapper, runtime/system context and later file reads. The three motion libraries account for about 66% of that static block. The planner's documented ~25 KB DNA and ~45–60 KB savings (`subroutines/prep/variant-planner.md:51–58`) are estimates, not these measurements.

**Research: practitioner**, Anthropic context-engineering article above: minimize irrelevant context while preserving sufficient information and retrieval tools. **Primary code**, injector and batch files above. **Operator**, motion M1 already requires on-demand references.

- **O1 (recommended):** Inject a short variant-only task/functional contract and its one brief. Give exact paths to shared brand facts, font delivery notes, approved homepage copy, navigation and asset inventory, plus any applicable reference evidence. Permit those reads and on-demand motion/engine references. Remove the fixed two-turn restriction where it prevents those reads. Keep sibling briefs/HTML out of the worker context. This supplies reliable facts without preloading unused manuals.
- **O2:** Planner packages all required facts and selected reference excerpts into each unit spec. Workers remain bounded readers. Fewer reads, but more duplicated data and planner interpretation, and builders need an explicit way to obtain an unanticipated technical reference.

**Pitfalls.** A short pointer is useless if reading its target is forbidden. Do not summarize away approved copy, asset dimensions, font rights or binding re-skin evidence. One item per batch must be real: current `SKILL.md:159` and planner `:206–215` still group eight units. Reading a full assignments file and then “extracting only your entry” (`variant-builder.md:101`) has already exposed sibling choices. Keep page-mockup contracts available to their own route rather than deleting shared functionality globally. The direct homepage route still builds all variants inline (`whole-skill-homepage-variants.md:80,176–191`), so it must follow the locked isolation policy too.

## K3 · Must every variant start from the shared HTML skeleton?

**Findings.** It is mandatory today (`variant-builder.md:158–160`, `whole-skill-homepage-variants.md:178`). The 10,642-byte template is mostly token wiring, comments and engine examples. Its body leaves layouts open (`kit/pattern-mockup-template.html:143–176`), so it is not evidence of an identical full-page layout template. It still installs Google-specific loading (`:8–11`), tier-based motion (`:89–109,181–220`) and predetermined base styling. These conflict with settled font/motion choices.

**Research: operator**, no-hardcoding lock. **Practitioner**, Anthropic Applied AI team (Prithvi Rajasekaran, Justin Wei, Alexander Bricken), [Improving frontend design through Skills](https://claude.com/blog/improving-frontend-design-through-skills), read 2026-09-23: targeted design guidance can improve outputs without detailed implementation prescriptions. Its sample font bans and Google-only advice conflict with our font lock and must not be imported.

- **O1 (recommended):** Remove the mandatory template start. Keep a small functional contract for valid HTML, brand fidelity, content/section traceability, asset/font delivery, accessibility and working interactions. Retain only useful implementation examples as optional references. The builder authors structure and choreography from the brief.
- **O2:** Keep an optional neutral HTML shell containing document metadata and technical wiring only. Convenient, provided no evaluator requires its exact markup and no default layout or motion travels with it.

**Pitfalls.** Deleting a file alone leaves mandatory reads and stale checks. Preserve functional requirements in a source workers actually receive. The same audit must include always-injected principles: `.claude/skills/_principles/principles-design.md:11–12` prescribes minimalism, while `:21,25` places blocking taste rules above brand direction. Reconcile those instructions with the existing no-hardcoding/font locks. Do not replace the template with an equally prescriptive checklist: `variant-builder.md:180–200` currently mandates splits, zig-zags and accordions at fixed counts.

## K4 · What proves context trimming improved the process without damaging the designs?

**Findings.** Byte counts establish static payload size, not quality, cost or latency. Removing 44,615 bytes of mandatory library text does not imply equivalent billed-token savings. Three isolated workers repeat shared context, and extra on-demand reads cost time. Existing “exactly two turns” (`design-variant-batch/SKILL.md:38`) is a process constraint, not evidence of successful delivery.

**Research: practitioner**, [Anthropic, Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps), read 2026-09-23: frontend experiments benefited from separate browser-based evaluation, while additional iterations cost substantial time and evaluators themselves could steer designs toward convergence. This supports using the existing E2E's independent review, not adding their long iterative harness here.

- **O1 (recommended):** Record before/after injected bytes by source for the same route and representative handoff. In the already-required three-variant clinic E2E, record actual loaded files, available token/cache usage, elapsed time and repairs. Judge variation and coherence through the rendered pages, alongside content, fonts, motion and responsive checks. Report tradeoffs without inventing a universal byte target.
- **O2:** Use static payload reduction plus the existing E2E pass/fail only. Less measurement work, but cannot substantiate claims about overall runtime or token cost.

**Pitfalls.** Do not reward workers for skipping necessary evidence, hide moved context in larger unit specs, or claim one clinic run proves general quality improvements. Model/effort changes belong to the sibling chart and must be recorded as confounders in any comparison.

**Challenge check.** Smaller context can omit facts, and freeform generation can reproduce generic defaults. The recommendation preserves the locked planner's specific direction and contextual avoid guidance, supplies exact functional inputs, and makes technical examples reachable. It does not equate less text with better design. No recommendation depends solely on model knowledge.
