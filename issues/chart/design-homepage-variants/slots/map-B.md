# Independent territory map B

Read-only inspection, 2026-09-23. Repo paths below are relative to `/home/ivan/Work/infra/tamdoma/framework`. No other slot's map was read. No consumer designs, production transcripts or measured token bills were supplied, so the diagnosis separates enforced constraints from hypotheses about their visual effects.

## Destination

Remove the Design DNA classification system and produce visibly different, client-appropriate homepage directions with less repeated context and fewer unnecessary steps. Preserve client-supplied colors, logo and typography, truthful content, accessibility, and a reliable path from selected homepage to components and built pages. Separately, establish workload-based Opus 5.5 effort settings that reach the actual executing skill, including pooled workers.

Assumptions: the four named blueprints define this pass's website scope. Satellite design tokens remain a compatibility consumer, not a requested redesign. Client fonts are supplied when available. “Remove DNA” is explicit intent, so the forks below concern its replacement and dependent contracts, not whether to retain the encyclopedia. A recommendation here is not an operator decision.

## Current mechanism and diagnosis

**F1 — The four blueprints share the same design sequence, with different mockup routes.** Local business uses design-system → impeccable audit → mockups (`variant-planner`) → content verification → impeccable audit → Lens client review → mockup refinement → components (`.claude/workspaces/website/blueprints/local-business-website.md:57-84`). National and ecommerce use the same sequence (`national-brand-website.md:56-84`, `ecommerce-website.md:56-84`). Advertising landing pages use `landing-variants`, then the same review/refinement/component chain (`.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md:34-72`). Landing copy supplies its section sequence without a separate wireframing phase (`:386`). Do not equate a homepage exploration route with later page-production routes.

**F2 — The existing design system is already substantially narrower than its name suggests.** It consumes brand/business input and emits `design-system.md` plus `tokens.yaml` (`local-business-website.md:729-735`). Its stated boundary is brand colors, typography and accessibility, explicitly excluding spacing, shadows, radius and component specs (`.claude/skills/design-create-design-system/SKILL.md:152,318-324`). Motion primitives are a bounded exception. Optional photo treatments are defaults that variants may override (`:302-312`). It also inconsistently asks for a bold aesthetic direction before token production (`:121-129`), despite assigning aesthetic decisions to mockups at `:152`. This is a prompt conflict to remove, not evidence that every token is restrictive.

**F3 — Typography really is restricted.** `design-create-design-system/subroutines/tokens/typography-scale.md:13-39` requires Google Fonts, allowing system fonts only in a special operator-tooling mode. The token template similarly requires a Google Fonts URL (`kit/pattern-tokens-template.yaml:109-113`). Client-supplied commercial/self-hosted fonts do not fit that contract cleanly. More importantly, the impeccable `overused-font` rule is a blocking rule and names fonts including Inter, Roboto, Arial and Plus Jakarta Sans (`.claude/skills/_shared/libraries/impeccable-design-contract/rules/overused-font.md:4-16`). A legitimate client font can conflict with taste enforcement. Removing DNA will not resolve this.

**F4 — DNA is an active planning contract, not an unused reference.** Prep loads all tokens, searches industry trends, reads the taxonomy and filters choices through industry fit, styles-to-avoid and compatibility tables (`design-create-mockup/subroutines/prep/variant-planner.md:85-140`). It assigns one industry-recommended, one adjacent and one unconventional direction, with distinct Layout + Depth + Typography tuples (`:132-140`). Assignments carry nine dimensions and categories. The direct whole-skill route duplicates those choices (`subroutines/phases/whole-skill-homepage-variants.md:154-166`). Three different tuples can still produce three visually similar pages. This is a classification test, not proof of perceptual difference.

**F5 — The reference contract is an even stronger layout restriction than DNA.** Exactly one reference site or URL is mandatory on the planner and whole-skill route (`variant-planner.md:15-24`; `whole-skill-homepage-variants.md:52-66`). `kit/contracts.md:59-67` requires reference sections, their order **and spacing treatment** one-to-one. `SKILL.md:253` explicitly says the reference is a constraint, not inspiration, and only the handoff objective can authorize deviation. Thus “everything else is up to us” is not today's contract. Three builders can receive different aesthetic labels and still be obliged to reproduce the same page rhythm.

**F6 — The chosen artifact becomes the useful downstream design authority.** Components consume the selected HTML and tokens, then extract its section inventory (`design-create-components/SKILL.md:94-111,164-167`). Later page mockups deliberately lock animation tier, spacing, shadow, radius, background rhythm and type scale from that selected variant (`design-create-mockup/kit/contracts.md:104-139`). This is desirable consistency *after* selection. It need not dictate the exploration that precedes selection. Preserve the selected/refined `final.html` interface and content/data-section mapping unless a fork explicitly changes them.

**F7 — Several repetition mechanisms are plausible, but no visual root-cause experiment has been run.** Verified mechanisms: industry categories and recurring example recipes, compulsory same-reference structure, inherited tokens, a common HTML starter, repeated motion guidance, and the same style bans. The template is mostly a shell rather than a complete fixed page (`kit/pattern-mockup-template.html:148-174`), so blaming its hero placeholder alone would overstate the evidence. The stronger likely causes are reference-order/spacing fidelity and stock industry prompts. Another plausible cause is model defaults. Actual repeated screenshots are needed to identify which matters most for this operator.

**F8 — Variant count and isolation disagree across surfaces.** The local blueprint promises 7–10 variants and shows files through variant-07 (`local-business-website.md:743-754`), prep selects three (`variant-planner.md:132-136`), and the skill recommends five per wave while allowing eight units per agent (`design-create-mockup/SKILL.md:150-175`). The builder claims one isolated variant prevents contamination (`subroutines/build/variant-builder.md:71`), but the batch wrapper can write multiple units together in two turns (`design-variant-batch/SKILL.md:38-44`). Independence is therefore conditional on assignment size, not guaranteed by the prose.

**F9 — Token cost drivers are visible, actual spend is not.** Measured source sizes: `design-dna.md` 50,217 bytes; animation strategy 16,144; GSAP patterns 17,838; motion patterns 10,633. These are bytes, not tokenizer counts. The planner's own claim of about 25 KB for DNA is stale (`variant-planner.md:51-58`). Context injection reads selected libraries and subroutines into each invocation (`_shared/scripts/inject-context.ts:167-210`); batch workers load three motion libraries (`design-variant-batch/SKILL.md:15-18`). Whole-skill mode requires industry search before planning and again per aesthetic (`whole-skill-homepage-variants.md:149-151,187`). Full tokens are injected into every HTML variant (`:130-145`). Repeated complete-page output, repair rounds, browser evidence and duplicated notes add cost independently of DNA. Cache effects and actual context injection must be measured before claiming savings.

**F10 — Existing quality gates do not prove diverse good designs.** The audit loads pass-1 rules, scans artifacts, captures desktop/mobile evidence and blocks on unwaived findings (`test-audit-design-impeccable/SKILL.md:102-111`). Paragraph coverage separately verifies written content (`local-business-website.md:763-770`). Keep these functional checks, but do not treat “no smell detected” or different DNA metadata as proof that alternatives are worth presenting. The operator/client choice is still the quality judgment.

## Research grounding

All external sources read 2026-09-23.

**R1 — Practitioner: Prithvi Rajasekaran, Anthropic Labs, first-hand frontend harness experiments.** [Harness design for long-running application development](https://www.anthropic.com/engineering/harness-design-long-running-apps), published March 24, 2026. A separate evaluator browsing the result improved design feedback. Even initial prompts with quality/originality criteria helped. Wording also caused convergence, and later iterations were not always preferred. Runs of 5–15 iterations could take hours. This supports a concise design brief plus external rendered review, but does not justify importing a large iterative harness into this cost-sensitive workflow.

**R2 — Practitioner: Brad Frost, design-system consultant and Atomic Design author.** [Creating Themeable Design Systems](https://bradfrost.com/blog/post/creating-themeable-design-systems/). Separate brand variables, semantic application variables and component values let brands vary while retaining maintainable implementation contracts. This supports retaining a thin brand token layer rather than deleting token infrastructure with DNA. It does not require freezing page composition before exploration.

**R3 — Primary docs: Opus 5.5 exists and launched September 22, 2026.** [Anthropic announcement](https://www.anthropic.com/claude-opus-5-5), [model overview](https://platform.claude.com/docs/en/models/opus-5-5/overview). Model ID is `claude-opus-5-5`. Anthropic positions it for complex coding and knowledge work, with stronger sustained agentic performance. These are vendor claims, not measurements of this framework's homepage quality.

**R4 — Primary docs: model-specific prompting.** [Prompting Claude Opus 5.5](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/prompting-claude-opus-5-5). Documented strengths include repository-scale coding/review, long autonomous work, more accurate knowledge work and visual interpretation. Start effort at medium and test locally. Crucially, its frontend output still gravitates to default styles. Generic anti-AI wording can exchange one default for another. Concrete feedback about observed patterns is more useful. Therefore the upgrade does not establish that unconstrained prompting or maximum effort will create better variety.

**R5 — Primary docs: effort control.** [Effort](https://platform.claude.com/docs/en/build-with-claude/effort). Opus 5.5 supports low, medium, high, xhigh and max; medium is its default. Effort is a behavioural cost/depth signal, not a strict token cap. Adaptive thinking cannot be disabled on this model. Use `output_config.effort` for direct API requests. Run workload-specific sweeps rather than copying older models' levels. Higher levels need sufficient output room for thinking and the artifact.

**R6 — Primary docs: Claude Code settings.** [Model configuration](https://code.claude.com/docs/en/model-config), [skills frontmatter](https://code.claude.com/docs/en/skills). Skill/subagent `effort` can override session effort, but the environment variable can override it and policy caps still apply. `model` and `effort` are harness configuration, not instructions made effective merely by printing them inside the prompt. Cross-harness execution needs its own verified mapping.

Practitioner synthesis: preserve stable brand contracts while allowing composition to emerge from actual design work. Judge the rendered result with a different reviewer and the operator, rather than making the generator certify its own originality. Neither practitioner supplies an Opus 5.5 optimum for this workflow. Anthropic's new-model guidance favours remeasurement and specific direction over assuming older prompt scaffolding or effort labels still fit.

## Material forks

### Q1 — During homepage exploration, may variants change the reference site's section order and spacing?

Evidence: `design-create-mockup/kit/contracts.md:59-67`; `SKILL.md:253`; mandatory reference XOR in `variant-planner.md:21-24`.

Research: **better-than-training**, inspected contracts, 2026-09-23. This restriction directly contradicts broad compositional freedom.

- **O1 recommended:** references are optional inspiration during exploration. Preserve content and functional requirements, allow grouping/order/spacing changes. Retain strict reproduction only for explicitly requested redesign/fidelity work.
- **O2:** keep reference structure binding, explore surface treatment only. Lower change risk, narrower visual difference.

Pitfalls: simply removing DNA while retaining one-to-one spacing cannot deliver the promised freedom. Copy completeness must survive reordering; inspiration cannot become permission to omit business content.

### Q2 — What is fixed before exploration: client brand facts only, or the whole generated semantic palette?

Evidence: design-system `SKILL.md:152,302-324`; typography rule `:13-39`; all-token injection in mockup contracts `:31-47`.

Research: **practitioner**, R2, and inspected code, 2026-09-23. Brand constants and generated defaults are different kinds of constraint.

- **O1 recommended:** retain client palette/logo/fonts as immutable facts and accessibility as a functional requirement. Treat generated surface roles, neutral usage, scale, radius, layout and motion treatment as variant decisions. Consolidate the selected result into tokens/components after approval, preserving existing downstream artifact interfaces.
- **O2:** keep all present token values immutable, removing only the aesthetic instruction conflict and DNA. Smaller migration, less creative room.
- **O3:** move all design-system generation after selection. Maximum exploration freedom but requires new pre-variant brand input contracts across all routes.

Pitfalls: O1 requires explicit precedence, not two competing design systems. Removing tokens outright breaks mockups, components, audits and build consumers. Client fonts need a real source/loading contract, including self-hosted assets where supplied. The default Google-only policy and font-smell blocking rule must not silently overrule approved branding.

### Q3 — What replaces DNA planning: short deliberate directions or fully independent unplanned attempts?

Evidence: planner `:111-149`; whole-skill route `:154-166`; DNA notes in `kit/contracts.md:12-25,94-95`.

Research: **practitioner**, R1, with **primary docs**, R4, 2026-09-23. Both show that prompts affect convergence. Neither supports “remove all direction”.

- **O1 recommended:** prep writes a short, project-specific brief per direction describing the visitor experience, composition, image treatment and distinctiveness. No named-style taxonomy, industry-fit score or compatibility matrix. Builders receive their own direction plus common brand/content facts.
- **O2:** independent builds with only brand/content inputs, then select distinct outputs. Simpler prep but may need more discarded builds.
- **O3:** one agent produces the whole set sequentially. Least orchestration, higher anchoring risk and large shared context.

Pitfalls: a fixed list such as “editorial / bold / minimal” would recreate DNA under another name. A textually different rationale does not prove different HTML. Do not let taste prompts override the client's fonts or colors.

### Q4 — How many complete alternatives should the first client review receive?

Evidence: blueprint `local-business-website.md:743-754`; planner `:132-136`; worker batching `design-create-mockup/SKILL.md:159,175`.

Research: **better-than-training**, inspected contradictory counts, 2026-09-23. No supplied measurement establishes an optimum.

- **O1 recommended:** three complete, distinct responsive variants, one direction per worker context; offer another round only when the set fails the brief or the operator requests it.
- **O2:** retain 7–10 full variants. More choice and substantially more page generation/review work.
- **O3:** cheap partial concept previews, then complete selected concepts. Lower initial output cost, but introduces another selection gate and risks misleading above-the-fold-only evaluation.

Pitfalls: changing the number in one document leaves planner/finalizer and client-review expectations inconsistent. Eight units in one batch is not eight isolated attempts. Use rendered comparison, not filenames, to judge choice quality.

### Q5 — Should industry research and motion-library loading be mandatory for every exploration?

Evidence: planner `:97-109`; whole-skill `:149-151,187`; batch `SKILL.md:15-18`; injector `:167-210`.

Research: **better-than-training**, inspected read/injection path and measured file sizes, 2026-09-23.

- **O1 recommended:** research only an identified gap in the brief, once; load implementation references only for the chosen mechanism. Use existing browser rendering for evidence, not broad trend searches as a ritual.
- **O2:** retain mandatory industry searches and all motion references. Predictable checklist completion, higher repeated context and stronger industry imitation.

Pitfalls: deleting all motion guidance may break reduced-motion handling or library setup. Retain a compact functional baseline. The hardcoded “2025” query in whole-skill mode is already stale (`:150`). Claimed token savings require actual invocation usage, not source byte counts.

### Q6 — How much design review should precede client selection?

Evidence: existing content gate and impeccable gate (`local-business-website.md:67-77`); audit evidence at `test-audit-design-impeccable/SKILL.md:107`; font hard-fail cited in F3.

Research: **practitioner**, R1, 2026-09-23. Independent visual evaluation helps, but long repeated loops are costly and may overcomplicate results.

- **O1 recommended:** keep content/accessibility/function checks, add one concise rendered comparison for fit and real differences, and at most one targeted repair pass before operator selection. Make project-approved brand choices take precedence over generic taste bans.
- **O2:** current smell checks only. Cheapest review but no evidence the variants are meaningfully different.
- **O3:** repeated generator/evaluator improvement until a score threshold. Higher possible quality ceiling, larger time/token cost and rubric convergence risk.

Pitfalls: use concrete defects and relative judgment, not a magic originality score. Keep desktop/mobile evidence. Do not broaden this chart into a rewrite of every impeccable rule without showing which rule conflicts with approved input.

### Q7 — Is the effort policy a per-skill default, or must it vary by route/work unit?

Evidence: `design-create-mockup` contains prep, whole-skill generation and bounded refinement routes (`SKILL.md:176-190`). All explicit live skill efforts found were medium; the domain-agent template is low (`.claude/agents/_template/agent.md:10-11`).

Research: **primary docs**, R5–R6, 2026-09-23. Effort is model-calibrated and supported on skill/subagent invocation, not arbitrary route prose.

- **O1 recommended:** medium default, a small set of explicit workload exceptions below; classify actual worker invocations as well as parents. Keep route-specific overrides only where the harness can apply them reliably.
- **O2:** one effort for all skills. Simple but spends the same reasoning budget on extraction and architecture.
- **O3:** build an adaptive effort router. More control but adds a new runtime mechanism before evidence justifies it.

Pitfalls: changing a parent skill does not guarantee worker effort. Confirm the actual active settings and caps. Avoid xhigh/max as a substitute for a clear brief or browser inspection.

### Q8 — What evidence is required before calling the redesign and effort policy better?

Evidence: F7–F10 establish constraints and contradictions, not measured improvement. R5 recommends own-workload sweeps.

Research: **primary docs** R5 plus **practitioner** R1, 2026-09-23.

- **O1 recommended:** a small matched replay on representative supplied briefs: same brand, copy, assets and output count, compare current vs simplified flow using the same model/effort; then sweep medium/high on the chosen flow. Record input/output/cache usage, wall time, repair count, functional failures, and blind operator preference/distinctiveness. Start with roughly 30–60 minutes for setup, then bound model-run time separately. This is a proposed measurement, not work already authorized or run.
- **O2:** adopt the simpler contracts based on mechanism evidence and judge the next real client run. Faster, less causal certainty.

Pitfalls: changing model, count, prompts and effort together makes attribution impossible. Human taste evaluation is required for “best designs”; agent metadata cannot certify it. Operator supplies representative acceptable/repetitive examples if a measured comparison is selected.

## Proposed Opus 5.5 effort tiers and actual enforcement

These are initial workload hypotheses, not claimed measured optima.

| Work type | Initial effort | Reason / escalation |
|---|---|---|
| Mechanical inventory, status formatting, extracting approved tokens, emitting fixed handoffs | low | Bounded transformation with deterministic checks. Prefer a script where reasoning adds nothing. |
| Ordinary planning, copy adaptation, routine implementation, bounded annotation repair, ordinary audit triage | medium | Model-specific starting point. Escalate on a named complexity or failed evaluation. |
| Homepage direction selection and first full creative build; difficult cross-file implementation; ambiguous visual diagnosis | high candidate, compare with medium | Quality-sensitive judgment. Higher effort is an experiment, not a guarantee of originality. |
| Long migrations, difficult architecture/debugging with interacting constraints | xhigh selectively | Use only when actual task complexity and measured benefit warrant it. |
| Exceptional unresolved analysis | max explicitly chosen | No blanket default; monitor diminishing returns and completion time. |

Observed inventory: a read-only frontmatter scan of `.claude/skills/*/SKILL.md` found 64 pinned Opus 4.8 entries including the template, 11 Fable 5.1 entries, one `sonnet` alias, all with medium effort, plus seven entries without explicit model/effort. Five of the latter are pooled batch slots. The top-level agent folder contains README plus a nested template, not a populated collection of specialist models. Its template pins Opus 4.8/low.

The local `skill.schema.yaml` required fields are name/version/description/argument-kind (`:5-9`); it contains no model/effort field definitions. Searches for `model|effort` in the skill registry, shape scanner and enforcement rules did not reveal a policy validator for these values. The only `effort` hit in hook entrypoint was an unrelated “best-effort” comment. Do not call the current policy hook-enforced.

A concrete bypass matters: `.claude/skills/meta-batch-slot-1/SKILL.md:1-15` has no model/effort and renders the worker body. `_shared/scripts/inject-context.ts:218-238` reads the worker file then strips frontmatter before printing it. Thus worker `model: claude-opus-5-5`/`effort: high` cannot become slot runtime configuration through this injection. The model/effort destination must own the slot execution solution, not merely bulk-edit worker YAML. Options include workload-specific configured slots or verified dispatch-time configuration; choose the smallest supported mechanism after inspecting the actual caller. Add static valid-value coverage and an actual invocation trace, including pooled execution and environment/cap precedence.

The other chart reportedly owns moving skills to Opus 5.5. Coordinate with that owner: this map contributes effort classification and execution evidence, not a duplicate competing bulk model migration. A direct-API client must separately use API fields; Claude Code frontmatter is not a universal backend configuration.

## Deletion and downstream risk inventory

**D1 — Delete the taxonomy and its requirements together.** `design-create-mockup/libraries/design-dna.md`, loading references in SKILL context maps, industry-fit/compatibility/style-avoid selection, nine-dimension assignments, style-category requirements, DNA HTML metadata, DNA notes columns and DNA-specific verification. Direct consumers include planner, builder, whole-skill route, assembler, targeted-change instructions, quickref/contracts and template. Finalizer reads dimensions/categories at `subroutines/finalize/variant-assembler.md:72-77`; deleting only the library breaks that contract. Update generated context-loading coverage and design-system references/templates that still assign decisions to DNA.

**D2 — Candidate deletions after choices:** duplicated mandatory industry-search steps, unconditional loading of unused animation libraries, duplicated explanatory notes, and any aesthetic prescription before exploration that is neither a client requirement nor a functional check. Preserve motion/accessibility primitives and worker artifact/status contracts until their replacements are explicit.

**D3 — Preserve or adapt the real consumers.** `design-create-components` expects selected HTML + design-system path. Page planner/build routes expect a locked chosen aesthetic. Lens publishes a variant set and returns selection/annotations. Content verification expects every paragraph; build assembly consumes the refined chosen page. A revised slim brand file cannot silently replace `tokens.yaml` everywhere. Keep compatibility adapters small and assign them to the design destination. Satellite token output uses the same design-system skill (`SKILL.md:357`) and must remain valid.

**R7 — New constraints can recreate the old problem.** A universal “no rounded buttons / no cream / no cards” list may converge on a different stock aesthetic. Use specific observed feedback, not an ever-growing replacement DNA.

**R8 — Previews must remain implementable.** Preserve brand assets, responsive navigation, real content, reduced motion and faithful downstream extraction. More unusual art direction can expose component/build assumptions even if the HTML preview looks good.

**R9 — Migration must cover both direct and batch routes.** Homepage-variants executes inline; blueprint variant-planner dispatches workers; landing-variants adds validation; page-mockups and mockup-refine are different contracts. Update both generation mechanisms or explicitly remove one, rather than letting old DNA return through Direct Mode.

## Practitioner questions to carry into the operator round

**P1:** Does “repeat themselves” mean within a client's option set, across clients in one industry, or both? Show two rejected examples and one accepted direction. This controls the comparison, not whether DNA can be removed.

**P2:** Are references intended to preserve an existing client's site, express taste, or fill missing content? Those require different fidelity rules.

**P3:** Are supplied fonts/colors exact requirements, or can the client approve alternatives? Who supplies font files and confirms their use rights when not Google-hosted?

**P4:** Is the review budget three full responsive options, or more? Who judges distinction and what is the acceptable time/cost per accepted direction?

**P5:** Must every supplied copy section retain its order, or only its content and purpose? Advertising-page conversion requirements may legitimately constrain sequence more than an exploratory corporate homepage.

**P6:** Which actual invocation paths run in production: direct Skill, pooled slots, or another harness? A frontmatter policy needs evidence on those paths.

## Proposed split

**C1 — Design-phase revamp:** client brand facts → concise distinct directions → responsive HTML alternatives → rendered review/selection → chosen design propagated to components/build. Includes DNA retirement, input/fidelity precedence, count, prompt/context simplification and directly affected audits/downstream contracts. Potential leaves can separate generation from compatibility/verification once interfaces are settled. File overlap alone is not a dependency.

**C2 — Model/effort tiering:** merge into or coordinate with the existing Opus-everywhere chart. Deliver a workload map, valid configuration and evidence that direct and pooled execution apply it. Do not duplicate its model migration.

No hard implementation dependency requires C1 to wait for C2: the revised design contract can run on the current model. A claim specifically about Opus 5.5 quality/cost does depend on verified Opus 5.5 execution. Conversely C2 can migrate and measure routine work without waiting for new design prompts. Compare design approaches at a fixed model/effort, then tune effort, to avoid confusing the two effects.

Challenge: deleting the taxonomy is well supported by the requested outcome, but neither this map nor vendor benchmarks prove the new flow will look better. The strongest immediate simplification is to remove mandatory industry classifications and reference-fidelity constraints from exploration while retaining the existing thin brand boundary. The operator must settle the remaining freedom, count and evaluation forks before implementers can avoid guessing.
