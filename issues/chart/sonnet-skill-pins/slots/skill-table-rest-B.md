# Remaining skill choices — B, 2026-09-29

This round decides which remaining skills deserve a Sonnet 5.5 trial and where to start. My recommendation is to try the repeated, clearly specified work first, include ordinary wireframes, and leave small commands and broad judgment jobs on their current Opus pins for now. These are recommendations, not recorded operator answers.

There are **61 undecided skills**, listed once below. The inventory has 85 operational skills. The other 24 are the 11 already covered by T1/T2/T4, eight excluded inline script skills, and five batch-slot shells covered by P1. The template is not an operational skill. T1/T2's medium-first trials and T4's stay-Opus decisions remain unchanged. Sources: `forks/skill-table.md:17`, `forks/destination-and-gate.md:34`, `forks/batch-pool.md:26`, and the skill definitions below. Chart-relative citations start at `issues/chart/sonnet-skill-pins/`. Skill citations such as `name/SKILL.md:58` start at `.claude/skills/`; a bare `SKILL.md` citation refers to the skill named in that sentence.

## What makes a trial worth doing

**Research, operator tier, read 2026-09-29:** Addy Osmani's [Building with Claude Sonnet 5.5](https://claude.dev/blog/building-with-claude-sonnet-5-5/), published 2026-09-28, recommends Sonnet for scoped, repeatable work with a clear specification and a checkable result. It recommends medium for well-specified agentic work and high for harder work, while retaining Opus for complex, sustained judgment. Its 30% speed/cost claims compare with Sonnet 5, not Opus 5.5. The Epic Games example supports trying reviews, but its comparator is an unnamed higher-tier model and it does not establish parity on our skills. I read the article directly today through HTTP after the browser reader failed.

**Research, better-than-training tier, read 2026-09-29:** [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing) lists Sonnet 5.5 at $2 input/$10 output per million tokens, versus Opus 5.5 at $4/$20. Cache reads cost the same, $0.20. Cheaper tokens therefore do not guarantee a cheaper accepted result. Extra thinking, retries and repairs can erase the saving. API-priced estimates are not evidence of a lower subscription bill.

**Binding operator research, read 2026-09-29:** D2-D5 in `forks/destination-and-gate.md:34` require every route of each changed skill to pass its own paired comparison, against that skill's current Opus effort. Quality must hold and measured cost **or** elapsed time per accepted result must fall. Record token/cache categories and wall time, including retries and repairs. Mechanical checks cover only what they test. Remaining quality goes to the blind, randomly ordered Opus 5.5/high judge. An undecided judgment does not pass.

I have no usage receipts establishing actual token totals or run frequency. The low-return judgments below are estimates from each skill's job, not measured claims. A short command can still load a large uncached context, and a small per-run saving can matter across many sites. Prioritize trials where expected repeat use could repay the evaluation work. That is a trial-priority recommendation, not a new promotion condition replacing D5.

For the new medium-first choices below, I propose the same trial sequence as T3: medium, then high if medium fails, then keep the current Opus pin if high fails. A high-first choice tests high only. Neither sequence permits a pin change without D2-D5. No Sonnet low, xhigh or max is proposed.

## 1. Should we try Sonnet medium for pitch writing and repeated page work?

These eight skills have concrete inputs and outputs: approved pitch sections, page data, Astro pages, metadata, schema choices, or checks against a supplied specification. Repeated page work offers the clearest chance to save enough model output and time to justify testing.

| Skill and source | Current Opus effort |
|---|---|
| `write-draft-pitch-copy` ([definition](../../../../.claude/skills/write-draft-pitch-copy/SKILL.md:6)) | medium |
| `dev-assemble-batch` ([definition](../../../../.claude/skills/dev-assemble-batch/SKILL.md:3)) | medium |
| `dev-extract-batch` ([definition](../../../../.claude/skills/dev-extract-batch/SKILL.md:3)) | medium |
| `arch-discover-page-schema` ([definition](../../../../.claude/skills/arch-discover-page-schema/SKILL.md:4)) | medium |
| `test-meta-tag-batch` ([definition](../../../../.claude/skills/test-meta-tag-batch/SKILL.md:3)) | medium |
| `test-schema-batch` ([definition](../../../../.claude/skills/test-schema-batch/SKILL.md:3)) | medium |
| `test-verify` ([definition](../../../../.claude/skills/test-verify/SKILL.md:6)) | medium |
| `test-check-batch` ([definition](../../../../.claude/skills/test-check-batch/SKILL.md:3)) | medium |

**Research:** operator tier, Osmani article above, read 2026-09-29, supports scoped drafting, coding and review. Better-than-training tier, the linked definitions, read 2026-09-29, establish these jobs and their current medium baselines. `write-draft-pitch-copy/SKILL.md:58` requires an approved outline, source manifest, proper-noun evidence and narration. It is pitch copy, not the website-copy decision T1. `dev-assemble-batch/SKILL.md:23` declares page assembly and repair work. `test-check-batch/SKILL.md:3` is a reviewer, not merely a script runner. This supports medium trials with different quality checks for each skill.

- **1a (recommended):** Trial all eight at **Sonnet medium**. Repeated generated output makes savings plausible, and each has a stated contract to compare.
- **1b:** Trial all eight at **Sonnet high**. It may help harder assembly or review cases, but spends more before establishing whether medium is enough.
- **1c:** Keep all eight at their current Opus pins. This avoids trial work but leaves the strongest remaining savings candidates untouched.

**Checks and pitfalls:** Compare pitch persuasion, evidence accuracy and spoken narration, not just valid fields. For assembly, compare rendered behavior and fidelity as well as build success. For extraction/schema, check missing fields, wrong identities and unsupported recommendations. Test reviewers on both clean artifacts and planted defects, including missed defects and invented findings. A fluent audit report is not proof of review quality. Cover each worker's create/review/repair modes where advertised, not only its default invocation. Five of these are pool workers: `dev-assemble-batch`, `dev-extract-batch`, `test-meta-tag-batch`, `test-schema-batch`, `test-check-batch`.

## 2. Should ordinary wireframes start at medium, with landing-page strategy at high?

Ordinary wireframes choose section names and order from supplied research and patterns. Landing-page wireframes also decide the conversion path, message match, proof placement and CTA priority. These are open boundary decisions, not silently added to T2. Landing wireframes are separate from the landing-copy skill already held on Opus by T4.

| Skill and source | Current Opus effort |
|---|---|
| `arch-create-wireframe` ([definition](../../../../.claude/skills/arch-create-wireframe/SKILL.md:4)) | high |
| `arch-template-build-batch` ([definition](../../../../.claude/skills/arch-template-build-batch/SKILL.md:3)) | medium |
| `arch-design-landing-wireframe` ([definition](../../../../.claude/skills/arch-design-landing-wireframe/SKILL.md:4)) | medium |

**Research:** operator tier, the partial answer in `forks/skill-table.md:26`, read 2026-09-29, explicitly leaves wireframe membership open. Better-than-training tier, `arch-create-wireframe/SKILL.md:5` describes simple section structure; `arch-template-build-batch/SKILL.md:19` and `:44` identify template units and create/review/repair modes; `arch-design-landing-wireframe/SKILL.md:236` through its conversion steps establish strategic choices. All read 2026-09-29. The article's medium-for-scoped/high-for-harder guidance supports treating them differently.

- **2a (recommended):** Trial `arch-create-wireframe` and `arch-template-build-batch` at **Sonnet medium**. Trial `arch-design-landing-wireframe` at **Sonnet high**. Ordinary section structure is bounded enough for medium; conversion strategy deserves a stronger starting comparison.
- **2b:** Trial all three at **Sonnet medium**, then high on failure. This tests the cheapest allowed starting point, at the cost of a possible second landing-wireframe trial.
- **2c:** Keep all three at their current Opus pins. This avoids extending the design trial beyond the explicit T2 list.

**Savings and pitfalls:** Ordinary template batches repeat work, and the parent currently runs Opus high, so savings are plausible. The landing skill typically emits about 2,000–3,000 tokens according to its own estimate (`arch-design-landing-wireframe/SKILL.md:364`), not usage receipts. A rarely used campaign skill may not repay a full trial. The judge must compare section usefulness, missing user needs and conversion reasoning. Valid ASCII or the right section count cannot prove quality. The parent's pass cannot qualify `arch-template-build-batch`, nor can the worker's pass qualify the parent.

## 3. Should bigger judgment jobs and framework changes stay on Opus for now?

These 18 skills plan across several concerns, judge broader quality, gather evidence, or change the framework's own workflows. They are not all equally hard. The reason to defer is that proving every route could cost more than testing the narrower jobs first.

| Skill and source | Current Opus effort |
|---|---|
| `admin-design-mini-blueprint` ([definition](../../../../.claude/skills/admin-design-mini-blueprint/SKILL.md:6)) | high |
| `arch-create-analytics-config` ([definition](../../../../.claude/skills/arch-create-analytics-config/SKILL.md:6)) | medium |
| `arch-create-ia` ([definition](../../../../.claude/skills/arch-create-ia/SKILL.md:4)) | high |
| `arch-discover-providers` ([definition](../../../../.claude/skills/arch-discover-providers/SKILL.md:3)) | medium |
| `dev-build-astro` ([definition](../../../../.claude/skills/dev-build-astro/SKILL.md:6)) | medium |
| `dev-create-pitch` ([definition](../../../../.claude/skills/dev-create-pitch/SKILL.md:6)) | medium |
| `meta-create-blueprint` ([definition](../../../../.claude/skills/meta-create-blueprint/SKILL.md:4)) | medium |
| `meta-create-extension` ([definition](../../../../.claude/skills/meta-create-extension/SKILL.md:4)) | medium |
| `meta-create-skill` ([definition](../../../../.claude/skills/meta-create-skill/SKILL.md:4)) | medium |
| `meta-update-skill-subroutines` ([definition](../../../../.claude/skills/meta-update-skill-subroutines/SKILL.md:8)) | medium |
| `test-audit-backlink-portfolio` ([definition](../../../../.claude/skills/test-audit-backlink-portfolio/SKILL.md:6)) | medium |
| `test-audit-deliverable` ([definition](../../../../.claude/skills/test-audit-deliverable/SKILL.md:6)) | medium |
| `test-audit-design-impeccable` ([definition](../../../../.claude/skills/test-audit-design-impeccable/SKILL.md:6)) | medium |
| `test-audit-journey-strategy` ([definition](../../../../.claude/skills/test-audit-journey-strategy/SKILL.md:6)) | high |
| `test-audit-satellite-network` ([definition](../../../../.claude/skills/test-audit-satellite-network/SKILL.md:6)) | medium |
| `test-audit-technical-seo` ([definition](../../../../.claude/skills/test-audit-technical-seo/SKILL.md:6)) | high |
| `test-rendered-satellite-batch` ([definition](../../../../.claude/skills/test-rendered-satellite-batch/SKILL.md:3)) | medium |
| `write-network-link-plan` ([definition](../../../../.claude/skills/write-network-link-plan/SKILL.md:5)) | medium |

**Research:** operator tier, Osmani article above, read 2026-09-29, retains Opus for complex judgment but also supports trying well-defined repeated reviews. Better-than-training tier, the linked definitions and `test-audit-journey-strategy/SKILL.md:16`, `test-audit-technical-seo/SKILL.md:6`, `dev-create-pitch/SKILL.md:6`, read 2026-09-29, show broad route coverage and mixed responsibilities. `meta-update-skill-subroutines/SKILL.md:8` is deliberately constrained, so its deferral is about likely volume and whole-contract evaluation, not a claim that deterministic edits require Opus intelligence.

- **3a (recommended):** Keep all 18 on their current Opus pins in this round. Finish the narrower writing/design and repeated-output trials first. Revisit the costly, frequently used members if receipts show meaningful savings potential.
- **3b:** Trial these skills at **Sonnet high**. This prioritizes preserving difficult reasoning while testing whether Sonnet's lower token prices still reduce accepted-result cost. It requires each skill's complete route coverage, not one representative audit.
- **3c:** Trial these skills at **Sonnet medium**, then high on failure. This gives the cheapest allowed setting a chance but risks paying for two broad evaluations per skill.

**Savings and pitfalls:** Architecture, research and repeated audits may consume enough tokens to justify a later high trial. I am not classifying them as low-spend. Framework creation and subroutine updates look less frequent by their role, but that needs usage evidence. Web search, crawling, rendering and narration time will not automatically shrink with a model change. `dev-build-astro` and `dev-create-pitch` must not inherit passes from their narrower workers or pitch-copy sibling. Visual review skills inspect design rather than create mockups, so T4 does not decide them. `test-rendered-satellite-batch` is a pool worker and remains unchanged unless it independently qualifies. None of these options changes the mandatory Opus high trial judge.

## 4. Should we skip trials for short commands and mostly scripted outputs unless usage shows a worthwhile return?

These 13 skills mostly select inputs, run an existing process and report results. They are still forked skills, so changing their pins can affect model cost. They are not the eight excluded inline script skills.

| Skill and source | Current Opus effort |
|---|---|
| `cast-draft-changelog` ([definition](../../../../.claude/skills/cast-draft-changelog/SKILL.md:4)) | medium |
| `admin-satellite-help` ([definition](../../../../.claude/skills/admin-satellite-help/SKILL.md:8)) | low |
| `arch-define-entity` ([definition](../../../../.claude/skills/arch-define-entity/SKILL.md:4)) | low |
| `test-content-quality` ([definition](../../../../.claude/skills/test-content-quality/SKILL.md:3)) | low |
| `write-satellite-content` ([definition](../../../../.claude/skills/write-satellite-content/SKILL.md:7)) | low |
| `arch-differentiate-satellite-anatomy` ([definition](../../../../.claude/skills/arch-differentiate-satellite-anatomy/SKILL.md:8)) | low |
| `write-satellite-publish-cadence` ([definition](../../../../.claude/skills/write-satellite-publish-cadence/SKILL.md:7)) | low |
| `design-bootstrap-image-slots` ([definition](../../../../.claude/skills/design-bootstrap-image-slots/SKILL.md:6)) | medium |
| `arch-plan-satellite-network` ([definition](../../../../.claude/skills/arch-plan-satellite-network/SKILL.md:6)) | medium |
| `cast-satellite-status-report` ([definition](../../../../.claude/skills/cast-satellite-status-report/SKILL.md:6)) | medium |
| `dev-render-satellite` ([definition](../../../../.claude/skills/dev-render-satellite/SKILL.md:6)) | medium |
| `dev-index-urls` ([definition](../../../../.claude/skills/dev-index-urls/SKILL.md:6)) | medium |
| `admin-satellite-status` ([definition](../../../../.claude/skills/admin-satellite-status/SKILL.md:8)) | medium |

**Research:** better-than-training tier, linked definitions, read 2026-09-29. `arch-define-entity/SKILL.md:60` delegates output generation to a deterministic core. `test-content-quality/SKILL.md:85` invokes preflight and the validator. `dev-render-satellite/SKILL.md:102` shells the CLI. `dev-index-urls/SKILL.md:6` delegates batching and pacing to its runner. Operator tier, D5 at `forks/destination-and-gate.md:37`, read 2026-09-29, specifically requires the six low-baseline comparisons to retain Opus low as the baseline. These facts weaken the old map's automatic enthusiasm for thin wrappers.

- **4a (recommended):** Keep all 13 at their current Opus pins for now. Their likely model contribution is small relative to the work needed to qualify every route. Reopen individual skills when frequent use or large uncached inputs make savings plausible.
- **4b:** Trial all 13 at **Sonnet medium**, including the six current Opus-low skills. This could pay off at network scale, but even identical artifacts do not establish lower cost or elapsed time.
- **4c:** Trial only named high-use members at **Sonnet medium** and keep the rest unchanged. Supply the names and the usage reason. This is preferable to 4b if existing receipts identify a real hotspot.

**Boundary items:** `cast-draft-changelog` is client update text, not website copy. Its actual process is a scripted proof/reconcile/render/validate/write pipeline (`SKILL.md:88`), with write and dry-run routes plus several proof modes (`:20`, `:56`). I would not spend a whole route evaluation on short, occasional notes without evidence of repeated cost. `write-satellite-content` is network prep/finalize/verify (`SKILL.md:58`), while the already-selected `write-satellite-batch` writes the bodies (`:101`). Its current Opus-low baseline makes the savings case weaker. `design-bootstrap-image-slots` forbids model-drawn SVG and uses deterministic renderers (`SKILL.md:69`); a successful run would prove orchestration, not Sonnet's design ability.

**Savings and pitfalls:** The clearest small-model-work candidates to defer are help/status receipts, entity generation, content validation, satellite prep/finalize, deterministic images and rendering. Quarterly cadence work also needs enough sites or repeated runs to justify testing. This is a forecast, not a measured token/frequency result. Network-scale calls could reverse it. Compare artifact contents, refusal behavior, missing-input cases and required state changes, not just file presence. Include changelog proof modes, content prep/finalize/verify, image regeneration and indexer direct/sitemap paths. Indexing API waits and render CPU time remain even if model reasoning is faster. Do not count savings from a separately invoked child skill twice.

## 5. Should setup, state changes and external actions stay on Opus unless their use is frequent enough to justify a medium trial?

These 19 skills activate accounts/workspaces, preserve state, move sites through review/publishing, connect services, deploy, purchase domains or tear sites down. A model swap is possible, but short receipts, human waiting and external services can leave little saving to capture.

| Skill and source | Current Opus effort |
|---|---|
| `admin-activate-partner` ([definition](../../../../.claude/skills/admin-activate-partner/SKILL.md:6)) | medium |
| `admin-activate-workspace` ([definition](../../../../.claude/skills/admin-activate-workspace/SKILL.md:8)) | medium |
| `admin-create-resume-state` ([definition](../../../../.claude/skills/admin-create-resume-state/SKILL.md:6)) | medium |
| `admin-satellite-approve` ([definition](../../../../.claude/skills/admin-satellite-approve/SKILL.md:8)) | medium |
| `admin-satellite-reject` ([definition](../../../../.claude/skills/admin-satellite-reject/SKILL.md:8)) | medium |
| `admin-satellite-discard` ([definition](../../../../.claude/skills/admin-satellite-discard/SKILL.md:6)) | medium |
| `admin-satellite-resume` ([definition](../../../../.claude/skills/admin-satellite-resume/SKILL.md:8)) | medium |
| `admin-satellite-republish` ([definition](../../../../.claude/skills/admin-satellite-republish/SKILL.md:6)) | medium |
| `admin-satellite-mark-handoff` ([definition](../../../../.claude/skills/admin-satellite-mark-handoff/SKILL.md:8)) | medium |
| `admin-satellite-publish-cadence` ([definition](../../../../.claude/skills/admin-satellite-publish-cadence/SKILL.md:8)) | medium |
| `admin-satellite-decommission` ([definition](../../../../.claude/skills/admin-satellite-decommission/SKILL.md:8)) | medium |
| `admin-satellite-decommission-abort` ([definition](../../../../.claude/skills/admin-satellite-decommission-abort/SKILL.md:8)) | medium |
| `admin-satellite-decommission-stage2` ([definition](../../../../.claude/skills/admin-satellite-decommission-stage2/SKILL.md:8)) | medium |
| `admin-satellite-network-decommission` ([definition](../../../../.claude/skills/admin-satellite-network-decommission/SKILL.md:7)) | medium |
| `dev-cf-domain-purchase` ([definition](../../../../.claude/skills/dev-cf-domain-purchase/SKILL.md:6)) | medium |
| `dev-cf-pages-deploy` ([definition](../../../../.claude/skills/dev-cf-pages-deploy/SKILL.md:6)) | medium |
| `dev-cf-workers-deploy` ([definition](../../../../.claude/skills/dev-cf-workers-deploy/SKILL.md:6)) | medium |
| `dev-cf-workers-setup` ([definition](../../../../.claude/skills/dev-cf-workers-setup/SKILL.md:6)) | medium |
| `dev-lens-connector` ([definition](../../../../.claude/skills/dev-lens-connector/SKILL.md:6)) | medium |

**Research:** better-than-training tier, the linked definitions, read 2026-09-29. `admin-activate-partner/SKILL.md:7` is normally write-once/reuse. `admin-create-resume-state/SKILL.md:6` preserves prior authorizations and handoff evidence. `admin-satellite-network-decommission/SKILL.md:7` describes operator-triggered stages and cooldown. `dev-cf-workers-deploy/SKILL.md:163` separates preparation, review deployment and confirmed go-live. `dev-lens-connector/SKILL.md:6` spans doctor, provisioning, review and closure. These make lifecycle frequency and complete boundary testing more important than the apparent simplicity of the final message. The article supports medium for well-specified tool work if a trial is worthwhile.

- **5a (recommended):** Keep all 19 on their current Opus pins. Prioritize tasks that repeatedly generate substantial output. This is a return-on-testing judgment, not a claim that Sonnet cannot safely call tools.
- **5b:** Trial all 19 at **Sonnet medium**, then high on failure. This may pay off in a busy network factory, but requires much broader fixture coverage than switching a writer.
- **5c:** Trial only named frequently used members at **Sonnet medium**. Keep the others unchanged. Choose this if repeated deployments, review loops or state operations show enough model spend to justify their checks.

**Savings and pitfalls:** First-time partner/account setup and teardown/abort are the strongest likely low-frequency candidates to defer. Handoff marking, approval, resume and similar state receipts are likely low-output candidates. Workspace activation, deploys and Lens review loops can be frequent, so I cannot label them rare without receipts. Neither the domain purchase price nor time spent waiting for an operator is saved by switching models. Tests must preserve account/target selection, existing approvals, refusal before unauthorized writes, evidence freshness, retries and partial-failure state. Use the skill's supported scratch/fixture paths for paired work and preserve required live operation proof before handoff. A harmless dry-run does not qualify an untested mutating route. This round authorizes no purchase, deployment or deletion.

## How these answers become pin changes

Research: operator tier, `forks/destination-and-gate.md:33` and `forks/batch-pool.md:26`, read 2026-09-29. The decisions already define the mechanism. Selected skills are trialed in implementation leaves. Each skill keeps its current pin until its own record passes all routes and D5. The file pin and per-skill `{model, effort, basis}` oracle entry then change together, and verification reads the passing verdict. Deferred skills remain unchanged.

Seven undecided skills are pool-coupled: the five listed under question 1, `arch-template-build-batch`, and `test-rendered-satellite-batch`. Trials use scratch Sonnet slots. Production changes follow P1's static exact-pair groups, never a whole-pool flip: Opus medium slots 1–5, Sonnet medium 6–10, Sonnet high 11–15, with a Sonnet group generated only after a worker passes at that pair. A full compatible group waits and a missing group errors. There is no aggregate cap beyond five per group. Parent and child pins are separate decisions.

Compared with the earlier classifications in `slots/map-merged.md:34` and `slots/source-blog-merged.md:22`, I retain medium trials for bounded writing/code/review, remove every former Sonnet-low proposal, and defer thin wrappers on economic grounds rather than assuming easy work is automatically worth moving. The prior B high-trial suggestion for visual reviewers remains available in 3b but is not my first-wave recommendation. These research revisions do not reopen T1, T2, T4 or P1.

## Challenge check

The strongest challenge is that a thin wrapper may be called thousands of times, while a sophisticated planner may run once. Token/usage receipts could therefore reverse my priorities. Conversely, a technically passing Sonnet run with extra repairs may save nothing. No trial outcome or production saving has been demonstrated in this round. Passing each route can support a migration decision, not guarantee future quality on every possible input.

Reply **1a 2a 3a 4a 5a** to accept my recommendation, or choose different options or named subsets. That selects **11 new trials**: ten starting at medium and the landing-wireframe skill starting at high. It keeps the other **50** remaining skills on their current Opus pins.
