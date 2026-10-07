# Slot B independent opening territory map

Read 2026-10-07. Framework root `F = /home/ivan/Work/infra/tamdoma/framework`. Consumer root `C = /home/ivan/Work/personal/MDConsultingNY/Archival Aesthetics`. Relative paths below resolve under F unless prefixed C. Line numbers refer to the inspected working files, not the consumer release described in an issue. Only this return file was written. No peer map was read.

## Findings and intake boundary

**F1. The central change is authority, not a better sentence checklist.** Today contracts explicitly outrank brand voice (`.claude/skills/_principles/principles-write.md:23-28`, `write-content/libraries/humanizer-seo-reconciliation.md:51-53`, all skill paths below begin `.claude/skills/` unless stated otherwise). The operator wants client audience and voice to govern writing, with Copyhackers customer research informing the message. Removing the blueprint alone leaves its rules in quickref, units, shared libraries, audits, and a pre-write hook. The smallest defensible end state removes that competing authority everywhere it reaches the chosen writing lanes, while preserving artifact contracts consumed by the pipeline.

**F2. #187 and #189 belong together but have independently checkable outcomes.** #187 reports unusable formulaic copy and logs a strip-down experiment (`issues/seeds/187-write-content-service-copy-repeats-one.md:9-45,292-340`). #189 reports repeated writing/research/audit cost and criteria drift (`issues/seeds/189-write-content-fact-checking-runs-as.md:9-20,39-49`). Removing style constraints can land without inventing a research pool. Shared research can land without adopting strict uniqueness or sentence controls.

**F3. #188 is off this route.** It is missing maintenance inputs, a wrong config filename, and a fake ideation path, rather than a modern model constrained by writing instructions (`issues/seeds/188-write-satellite-publish-cadence-cannot.md:11-31`). Framework code still reads `network-config.json` at `write-satellite-publish-cadence/scripts/run-drip-cadence.ts:773` and emits seasonal-guide, maintenance-note, and fake replacement URL templates at :660,687,715. Fix it as a separate cadence issue. Calling that code freer copywriting would not supply its inputs or make a model call.

**F4. No other newest seed 176-194 belongs to this category.** I read these reports. 176-178 concern deployment paths, account registry, and remote branch state. 179-180 concern analytics election/input reachability. 181-182 concern gate argument/log path parsing. 183 is a review deploy route. 184 is an outbound-link liveness check reading the wrong shape. 185 is unsupported Wrangler invocation. 186 is EmDash conversion compatibility. 190-192 concern fixture paths, browser installation policy, and effort pins. 193 is URL redirect/canonical behavior. 194 is frozen-network compatibility. Their observations are at each respective `issues/seeds/<number>-*.md:9` onward. 184 concerns content links, but supplies no evidence of sentence over-constraint. None should be pulled into this writing reform merely because it blocks a writing-related workflow.

**F5. The local test is evidence, not a patch to copy wholesale.** C's quickref really is v2.0.0, with audience/voice, true claims/research, VOC, and structural necessities (`C/.claude/skills/write-content/kit/quickref.md:1-41`). The eight named methodology/research files are absent in C, and the paragraph hook is absent. Direct file comparison confirms that. But C's contracts also differ in unrelated/stale ways: national/ecommerce `brand` vs F's `business`, narrower page-type enum, manifest-write instructions, batch-count algorithm. Evidence locations: F `write-content/kit/contracts.md:120-123,164-166,273,365-366,405-407,415-417` versus C :119-122,163-165,272,362-363,402-404,412-414. Port the operator's decisions onto current contracts, not the consumer tree.

**F6. The test demonstrates improvement and remaining defects, not proven superiority of a model or complete production success.** R12 reports a rendered page and green verifiers, but missing customer language and unconfirmed clinical details (`#187:321-347`). R21 still found weak geographic links, repetition, unsupported clinical numbers (`#187:416-424`). R25 attributes the main problem to task shape and differing judgments, despite changing the local model (`#187:449-458`). The model/version assertions here are reported session evidence, not independently reproduced runtime tests.

## Constraint inventory

Classes: **remove** means remove as writing authority in the selected scope. **keep** means an existing parser, renderer, schema, or workflow consumes the requirement, or it preserves source identity rather than prescribing prose. **unclear** means an operator choice is needed. Keeping a source/factual requirement is distinct from claiming it is a parser necessity.

### Blueprint mechanics and mirrored prose

| Finding | Rule and inspected location | What it forces | Class |
|---|---|---|---|
| F7 | `write-content/libraries/seo-conversion-blueprint.md:15,36-44` | Every paragraph carries double-duty language and real data or a simulated concrete scene. No evidence means mandatory simulated specificity. | Remove. Real evidence remains an input, fabricated customer experience does not. |
| F8 | Same :58-85 | One rare entity per five normal semantic neighbors and brand/benefit within 5-7 words. | Remove. |
| F9 | Same :89-113 | Strict active SPO syntax for technical claims. | Remove. Clear meaning remains judgment, not a sentence frame. |
| F10 | Same :117-165 | Emotional hook + SPO + benefit, every VOC phrase gets a topic neighbor, obscure terms require immediate explanation by specified formulas. | Remove. |
| F11 | Same :169-197 | Synonym ladder, hard brand anchors at section starts and after three emotional pronoun sentences. | Remove. |
| F12 | Same :201-217 | Two or three object-to-subject two-sentence chains per page. | Remove. |
| F13 | Same :221-245 | Dense sentence after two or three emotional fragments, replace abstract nouns in 90% of instances. | Remove. |
| F14 | Same :249-270 | Exactly one 40-60 word factual definition as first paragraph after main H2, entire nugget section below 300 words. | Remove. No parser inspected consumes a “Citation Nugget”. |
| F15 | Same :274-312 | Every paragraph supplies emotion, industry term and SPO, plus Finally/Even-if/Without formulas. | Remove. |
| F16 | Same :324-354 | Image alt limited to 5-8 words, headings must be entities/questions, pricing/comparison data must be tables with bold captions. | Remove arbitrary length/heading/content-format rules. Keep meaningful accessibility content and a table only when selected role requires a table. See K4. |
| F17 | Same :356-365 | Ordered markup for sequence and unbroken heading hierarchy. | Keep where the selected structural role/parser needs it. Do not keep the accompanying claim that SEO requires this exact universal formatting. |
| F18 | Same :371-410,456-466 | 45-word, 3-sentence, one-21+-word-sentence limits, prescribed break points, 25-word jargon break trigger, 1-2 rare terms per paragraph. | Remove. |
| F19 | Same :468-504 | Preserve rather than cut content to meet caps and run paragraph checks before all other SEO checks. | Remove. This creates an additional rewrite pass rather than useful judgment. |
| F20 | `write-content/kit/quickref.md:48-158,164-187,207-227`; `kit/templates.md:59,87,105-106,256,367` | Same principles/checks as draft-time context, plus emotional/local hooks, repeated entity headings and 2-3 sentence answers in examples. | Remove mechanics from every mirror. Keep only role-selected markup in skeletons. |
| F21 | `write-content/kit/contracts.md:451-501,505-540` | Mandatory separate restructuring pass and 12 quoted principle examples, vectorized CTA labels with service/location/brand/proof/trust signals. | Remove. CTA destination/link shape stays. |
| F22 | `write-content/kit/contracts.md:590-609` | Location in first 100 words, minimum 2 links, minimum 2 case-study metrics, minimum 3 product specs/picks, feature-benefit mapping and pillar-spoke obligations. | Remove generic quotas. Keep explicitly supplied page requirements and real referenced routes. SEO section policy belongs to later work. |
| F23 | `write-content/libraries/humanizer-seo-reconciliation.md:9-49,51-53` | SEO wins keyword conflicts, humanizer elsewhere, both precede voice, six detailed repair carve-outs. | Remove from website drafting. A new competing reconciliation layer is unnecessary when that conflict is removed. |
| F24 | `_principles/principles-write.md:5-18,23-28` | Simple words, short sentences, cut hedges/modifiers, fixed information-first patterns, draft-time humanizer supremacy. | Remove universal sentence/register directions. Keep audience/voice and properly sourced identities at :20-21. |

### All sixteen unit writers

**F25. Each unit is a separate place where restrictions can survive.** Every one contains an active paragraph rewrite pass. Do not remove only its evidence table or the parent's bindings. The inventory below locates the pass and additional constraints. Role-specific content should be judged against the actual spec, not this old generic section recipe.

| Unit under `write-content/subroutines/units/` | Inspected constraint locations | Class |
|---|---|---|
| `service-page.md` | :193-289 formulas in hero, intro, benefits and FAQ, :300 rewrite pass, :324 SEO table, :357-361 geo/anchor/nugget/CTA/cap checks | Remove mechanics and table, preserve selected section IDs/role patterns. |
| `location-page.md` | :165 city in first sentence, :183-225 canned local/service/trust frames, :249 rewrite pass, :280 first-50-word check | Remove sentence/geo positioning, keep specified place facts and real service links. |
| `solution-page.md` | :204-205 proximity/anchors, :240-249 chaining, :317 2-3 sentence answers, :364 rewrite pass, :388 table, :421-428 quotas | Remove. |
| `industry-page.md` | :201 proximity, :256-258 2-3 sentence challenge/solution, :335 pass, :359 table, :392-398 anchors/nugget/metric quotas | Remove quotas. Real case-study facts stay sourced. |
| `resource-page.md` | :220,255 chaining, :302 anchored CTA, :314 pass, :338 table, :371-377 topic/nugget/soft-CTA/link policy | Remove generic writing and quota rules. |
| `case-study-page.md` | :199 1-2 sentence impact summary, :266 nugget, :326 pass, :350 table, :383-388 first-100/anchor/two-metric/vectorized-CTA/cap | Remove quotas. Named customer/results require actual evidence. |
| `product-page.md` | :213-214 entity H1/proximity, :384 pass, :408 table, :441-449 first-50/nugget/cap/minimum-three-links | Remove mechanics. Keep actual purchase action and product identity from source. |
| `category-page.md` | :207 150-300 words, :219 nugget, :305 pass, :329 table, :362-370 first-50/word/link quotas | Remove. |
| `buying-guide.md` | :213 nugget, :235-267 repeated 2-3 sentence items, :355 pass, :379 table, :412-417 first-100/nugget/caps | Remove, keep chosen comparison/pick structures only. |
| `comparison-page.md` | :216 proximity, :309 3-5 sentence dimension, :377 pass, :401 table, :434-441 first-100/nugget/caps | Remove. |
| `core-homepage.md` | :151-161 mandatory split/restructure/nugget handling | Remove. |
| `core-about.md` | :128 company/location hook, :144-154 split/restructure/nugget handling | Remove. |
| `core-contact.md` | :144-154 split/restructure, :180 approximate 500 words | Remove. Functional contact/form content remains. |
| `core-pricing.md` | :300 pass, :324 table, :357-361 first-100/CTA per tier/caps | Remove quota/cap. Keep purchase links where actual tiers require them. |
| `commerce-functional.md` | :337 pass, :361 table, :399-401 CTA/cap/two-link checks | Remove mechanics. Keep cart/checkout/account states/labels supplied by functional design. |
| `legal-page.md` | :110-116 precedence/verbatim branch, :120 source unchanged, :124 humanizer, :143-147 restructuring | Keep verbatim supplied legal body and required identity/date/contact values, remove humanizer/restructure from generated branch. Analytics privacy-context owner remains locked. |

### Humanizer, hooks, gates, scripts, and audits

| Finding | Rule and location | What it forces | Class |
|---|---|---|---|
| F26 | `write-content/SKILL.md:128-168,337-387`; `write-batch/SKILL.md:15-17` | Library injection into parent, unit and repair contexts, twelve principles and eleven humanizer IDs. | Remove corresponding bindings as well as prose. Keep unaffected route/schema wiring. |
| F27 | `_shared/libraries/humanizer-contract/INDEX.md:7-17` and rule files | Hard-fail chatbot/cutoff phrases, density caps for punctuation/vocabulary/formula/promotion/attribution/hedging/formatting, filler substitutions and voice/rhythm advisory. | Unwire all from website prose. Clear, finished copy can be judged without a report-calibrated lexical gate. Retain package for unrelated consumers unless K1 expands scope. |
| F28 | `_shared/libraries/humanizer-contract/rules/formulaic-sentences.md:35-50`; `heuristics/voice-and-rhythm.md:19-34` | Stable-term reuse over synonym variation, cap 10/1000 words and 2/paragraph, varied lengths, analyst opinions, contractions/first person. Calibration references backlink-report fixtures. | Remove website authority. These are not brand-neutral necessities. |
| F29 | `_shared/libraries/humanizer-validator/scripts/lib/rule-runner.ts:22-38,48-52` | Phrase substring matches, per-file/per-paragraph density failures, 45 words and max one long sentence. | Remove website invocation. Shared substring bug is a separate repair if still needed by other lanes, not a prerequisite to unhooking it. |
| F30 | Same `kit/rules/paragraph-structure.yaml:1-12`; `validator-core.ts:13-18`; `rule-loader.ts:6-14` | Paragraph hard-fail, tables/quotes exempt. Empty selected rule IDs means ALL adapters, not none. | Remove website paragraph enforcement. Do not “disable” by passing an empty list. |
| F31 | `.claude/hooks/validation/validate-paragraph-rhythm.ts:55-61,139-171,186-200`; `.claude/hooks/index.ts:41,131`; `infrastructure/validation-profile.ts:37,52,57,70` | Pre-write cap, max three sentences, one long sentence, two consecutive 40-word paragraphs treated as wall of text, profile-controlled BLOCK/WARN/OFF. | Remove this writing constraint and its registrations/tests. Do not merely turn BLOCK to WARN and continue injecting it. |
| F32 | `.claude/workspaces/website/blueprints/local-business-website.md:47-58`; national/ecommerce :51 onward; `.claude/workflow/patterns.md:82` | A second writing verification phase sends failures back to write-batch before design. | Unclear gate disposition, K4. Remove style gate, preserve required non-style checking by a named owner. |
| F33 | `test-content-quality/scripts/content-quality-core.ts:69-104` | Calls humanizer plus render-ready, proper-noun, meta-description, jargon and depth checks, writes reports/repairs. | Split decision by rule, not blanket delete. See K4. |
| F34 | Same `content-depth-core.ts:7-25`; `write-content/subroutines/research/competitor-analysis.md:45-115` | 60% depth fraction, per-type floors of 180-1800 words, competitor averages and fallback ranges as targets. | Remove writing authority and advisories that recreate mandatory length. No inspected renderer requires these word totals. |
| F35 | Same `meta-description-core.ts:4-17` | 160 Unicode-character cap on SEO source description. | Unclear. SEO metadata policy, not a parser limit, K5. Keep title/description fields even if cap removed. |
| F36 | Same `meta-jargon-core.ts:16-26,52-83`; `write-content/kit/contracts.md:570-578`; prep `extract-unit-specs.md:117` | Framework vocabulary blocklist for body/title/description, exact whole-term exemptions only from capped voice vocabulary, USPs restated or omitted. | Remove universal lexical block as sentence authority. Keep judgment that product copy makes sense to its audience and distinguish internal labels from actual customer terminology. |
| F37 | `test-audit-deliverable/libraries/rules/writing.md:9-62` | Critical twelve-row table, actual quotes, industry term per paragraph, first-100 geo, three-sentence anchor, nugget, vectorized CTA, caps, three-paragraph service structure. | Remove all style checks. |
| F38 | Same :19-22,64-77,83-116,122-144 | Frontmatter, placeholders, Handoff Notes, internal-link map, unit files/manifest/kit/subroutines, heading hierarchy, log. | Keep actual artifact/coverage requirements, not stale schema assertions. Internal-link-map necessity unclear. Placeholder word matching belongs to locked leaf. Audit `pages[]` at :142 conflicts with current `units[]` contract at `write-content/kit/contracts.md:368`; do not copy this stale audit shape. |
| F39 | `test-verify/subroutines/verify/content-writing-coverage.md:49-58` | Required section coverage plus primary keyword substring in writer title. | Keep section coverage. Title-keyword rule is unclear SEO policy, K5. Local test expressly kept it (`#187:317`). |
| F40 | `.claude/hooks/validation/validate-body-blocks.ts:4-5,28-40,109-117`; `validate-section-contract.ts:4-7,47-49`; `validate-yaml-frontmatter.ts:195-202` | Nonempty body blocks, wireframe IDs/list sequence, declared schema required fields. | Keep functional structure. These are not paragraph word caps. Do not change neighboring gates merely because the rhythm hook is removed. |
| F41 | `package.json:28,122-129,144,151` | `test:content-quality`, humanizer fixture/rule-consistency checks, unrelated coverage/security/path validators in verification suite. | Keep functional verification. Decide style test disposition with actual consumers. Do not delete all `validators:*`. R12 restored the repair route mapping after deleting it broke another user (`#187:339`). |

### Shared and adjacent writing authorities

**F42. Shared docs claim broader authority than proven automatic loading.** `usability-readability.md:9-14` says it is injected into every skill. I found explicit consumers in `test-audit-journey-strategy/subroutines/phases/build-relevance.md:31-36`, `build-reach.md:31-36`, and strategy reference packs, but no corresponding automatic reference in inspected shared context-loader/hook sources. Treat universal injection as a documentation claim to verify, not an established mechanism. Its content still governs named readers.

| Finding | Rule and location | What it forces | Class |
|---|---|---|---|
| F43 | `_shared/libraries/usability-readability.md:16-24,28-30,44-50` | Same paragraph caps, never delete only split, entity/question headings, replace abstract terms with numbers, benefit on every claim, no hedging/tells. | Remove writing mechanics in selected lanes. Keep UI usability/accessibility judgments without word-count rules. |
| F44 | `_shared/libraries/seo-conversion-manual.md:23-45`; `r1-r7-execution-method.md:454-515` | Twelve-principle restatement, master formula, paragraph checklist, reconciliation and caps. | Remove as writing authority. Do not remove strategic R-stage analysis or report schema merely because this portion contains bad sentence doctrine. |
| F45 | `_shared/libraries/conversion-copy.md:13-20,22-27,36-48` | Rule of One, verbatim owner/audience mirrors, seven separate line passes, one idea per sentence, benefit/proof/emotion/risk instructions. | Keep real research/provenance as input. Remove compulsory sentence and sweep controls if report writing is included. Scope is K1. |
| F46 | `_shared/libraries/copywriting/joanna-wiebe-methodology.md:13-34,38-87,98-134,138-150,186-199` | 99% research rule, every sentence starts with “you” exercise, one offer, Even-if/PAS formulas, every button “I want to”, seven distinct sweeps, no-nonsense-best-friend voice, numbers throughout, triggers at every CTA. | Remove universal mechanics. Retain a concise, sourced VOC method. Naming Copyhackers does not authorize copying all these directives into the new brief. |
| F47 | `_shared/libraries/persuasion-doctrine/INDEX.md:7-13`; `resonance-model.md:21-38,49-56`; `relatability-model.md:13-27,45-50`; `three-brain-blueprint.md:15-27,53-61` | Fixed brain ordering, emotional/trust-first law, name unspoken feelings/shared experience, fixed six-part sequence and ~2000 words. | Unclear analysis scope. Remove compulsory writing/page order where it overrides client voice/current wireframes. Keep evidence-backed research analysis if that separate product needs it. Later SEO sections must not inherit these as default. |
| F48 | `write-draft-landing-copy/SKILL.md:199-268,322-332`; `write-draft-pitch-copy/SKILL.md:67-71`; both library bindings at :23-30 and :34-40 respectively | Inferred “VOC” if data absent, one CTA, every benefit Even-if, top three objections, 3-5 form fields, separate sweeps, first-person buttons, PAS. Pitch adds TTS narrative needs. | Remove writing formulas if these lanes included. Keep offer/outline/real customer inputs and renderer/TTS artifact shapes. Inference is a hypothesis, not customer testimony. |
| F49 | `write-content/libraries/press-release/INDEX.md:52-76,78-112` | News/headline number and active-voice formula, prescribed sequence/paragraphs, 400-600 words, humanizer loop preserving paragraph count, zero em/en dashes, session-fetched verification for every claim. | Unclear whether optional press-release lane belongs in scope. Remove sentence mechanics if it does. Keep actual offer/source integrity and wire distribution format. This optional library is still declared at `write-content/SKILL.md:133-134`. |
| F50 | `cast-draft-changelog/SKILL.md:4,50,101`; `scripts/humanizer-wrapper.ts:10-31` | Nine humanizer rules and HALT on violations. Sources mapped to real changes. | Unclear non-website scope, K1. Preserve change truth/link identity even if relaxing style. Retain package while this consumer remains. `cast-satellite-status-report` is an operational report, not evidence for website sentence rules (#194 is separate). |
| F51 | `write-satellite-content/subroutines/targeted/page-kind-home.md:5`, `page-kind-service.md:5`; `scripts/assemble-page.ts:300-302`; `scripts/verify-network.ts:533-535`; `subroutines/shared/chrome-copy-instruction.md:7-10,28`; `disclaimer-instruction.md:7-12` | Persona voice, banned-word fragments, word bands, 1-3 word/22-character nav labels, no four-word peer repeats, one disclaimer sentence bound by hash. | Unclear separate satellite/editorial policy scope. Not safe to impose client's commercial voice on a separate editorial persona by implication. Keep declared link/evidence/body hashes and real identity, examine lexical/count requirements if K1 includes satellites. |
| F52 | `write-satellite-batch/SKILL.md:73`; page-kind topn_list :25-40 and provider_review :22-25 | Exact body-link sentinel location, source links, printed dossier claim bindings and body hash, planned rank/link placement. | Keep functional assembly/evidence contracts, independently of sentence freedom. `write-network-link-plan` is an input planner, not this sentence policy. |
| F53 | `_template/SKILL.md:15,168` | SPO for skill descriptions and 2-3 sentence skill purpose template. | Outside page-writing scope. #187 expressly left skill-description rules alone (:135). Do not spend this issue changing meta-authoring instructions. |

**F54. Design/dev searches found preservation and shape rules, not a second 45-word sentence engine in these skills.** Mockup builder requires content verbatim (`design-create-mockup/subroutines/build/variant-builder.md:132`), page builder preserves attributions (:192), components require paragraph census (`design-create-components/kit/contracts.md:330-335`) and define optional `maxParagraphs` overflow handling (:386-387). Dev parses markdown rather than leaking syntax (`dev-build-astro/kit/contracts.md:106-110`, `kit/quickref.md:26-29`). Keep these transfer/render requirements. Do not confuse a component overflow strategy with a writer sentence limit. Mockup refine writes changed copy back to writer source (`design-create-mockup/subroutines/phases/whole-skill-mockup-refine.md:175`), so it also needs the new audience/voice authority when actually editing copy.

## What must remain, and the consumer that needs it

**F55. Structural necessities have named consumers.** The table distinguishes verified data use from old rules merely labelled “technical”.

| Requirement | Producer/source | Inspected consumer and consequence |
|---|---|---|
| YAML boundaries and `page_type`, `slug`, route when meta lookup is used | `write-content/kit/contracts.md:266-278` | `dev-build-astro/scripts/extract-template-family.ts:118-129,494,529-544` parses/filter/selects pages. Missing type can skip a page, missing slug halts. Keep type enum distinctions between IA TYPE and artifact type (`prep/extract-unit-specs.md:106`). |
| SEO title/description/route records | Unit-spec `inputs.seo` at contracts :70-74 | Extractor meta lookup uses route (:494), writing coverage resolves a title/keyword (`test-verify/.../content-writing-coverage.md:46-58`). Fields are functional. Their exact wording/caps are policy choices. A `title` frontmatter field is useful in consumer quickref/report but was not proved universally necessary by this extractor. Do not shrink required frontmatter solely to four fields from the seed. |
| `<!-- section: id -->` stable unique IDs and spec membership/order | contracts :292-318 | Extractor :143-170,407-421 selects section markdown and rejects duplicate markers. Wireframes/compositions/coverage use those identities. Keep current section plan until separately changed. |
| `<!-- METADATA -->` | contracts :284-290 and `_shared/subroutines/conventions/deliverable-metadata-boundary.md:24-39` | Extractor :132-140 truncates metadata. Keep delimiter even after deleting the SEO evidence table. Handoff Notes are useful reporting, not rendered copy. |
| Role-compatible H1/H2/H3, FAQ pairs, ordered steps, quote+attribution, tables/list links, CTA link | contracts :320-342, templates :289 onward | Extractor :305-370 maps role to actual JSON keys, FAQ H3s -> question/answer, numbered text -> steps, table -> stats, link -> CTA. Keep current protocol until agent-content-extraction lands. That leaf can deliberately relax the pattern requirement without losing facts. |
| Manifest `units[]` and actual paths, spec identity, assignments | contracts :346-429 | `_shared/scripts/batch-lane.ts:90-109,223-238,484-504`; mockup coverage `writer-extractor.ts:28-53`. Removing manifest breaks batching/coverage. File existence in sync means complete, not voice/factual correctness. |
| Render-ready values, explicit entity display labels, source identity | contracts :242-260 | Prep halt at :258, content-quality render-ready check at core :85, build/H1 contracts referenced at :248-256. Keep authoring-label/shape correctness. Whether bare canonical H1 is editorial freedom remains coordinated with hero-role-fields. |
| JSON shapes, image/link/form/meta binding, canonical sources | contracts :96,242-260,611-621; C quickref :41 | Components render declared props. Prose-only is a safe existing-site rewrite scope, not a universal ban on editing headings. A handoff may authorize heading/CTA changes, but must synchronize actual rendered fields and Markdown. Do not preserve broken or unsupported prose by calling it structure. |
| Real named people, credentials, customer/result attribution | `_principles/principles-write.md:20-21`; pitch :68 | `test-content-quality/scripts/content-quality-core.ts:80-86`, proper-noun check and downstream consistency. Preserve the evidence principle. Gate placement must remain explicit if content-quality phase is retired. |
| Source-provided legal text and privacy context | contracts :207-224, legal-page :118-120 | Verbatim legal branch copies actual source. Analytics privacy-context-record owns injection. Keep source unchanged when requested, not speculative legal boilerplate under a free creativity instruction. |
| Logs/receipts/repair identities and success/partial states | `write-batch/SKILL.md:76-117`, contracts :401-407 | Orchestrator reads output/log/coverage, receipt readers under locked gate-run-receipts. Keep machine state/identity. Do not rework lifecycle logging in this issue. |
| Markdown rendering and content transfer parity | dev contracts :106-110, component contracts :330-335 | Prevents dropped content/raw Markdown. Removing paragraph caps should not disable content coverage. |

**F56. Frontmatter/audit contracts already disagree.** Audit requires created/skill/status/business/page_type/target_location (`writing.md:19-22`) while contracts make target_location local-specific and list more fields (:266-278). The local consumer retained that audit after stripping style. Functional enforcement must resolve against canonical current schemas, not preserve every pre-existing audit assertion as “bare necessity”.

## Material forks for the operator

### K1. Which writing products are in scope?

- **O1:** Website writing only: write-content/write-batch plus other skills when they edit those website artifacts. Unwire shared rules from this lane, leave reports/changelog/satellite lanes on their existing contracts. This is the smallest coherent port of R11, but the same mechanics remain elsewhere.
- **O2:** Every reader-facing writing product, including landing, pitch, strategy reports, changelog and satellites. Meets a literal “everything around writing” reading, but touches different voice owners, providers, render schemas and recently completed satellite contracts.
- **Pick:** Establish O1 as the immediate #187 destination, explicitly decide inclusion of landing/pitch next, and chart report/satellite changes independently if wanted. This is not permission to ignore them: F43-F52 expose the remaining authorities. Evidence: website bindings (`write-content/SKILL.md:128-168`), separate pitch/landing bindings, changelog wrapper, satellite persona/assembly contracts.

### K2. What happens without real customer words?

- **O1:** Proceed with owner/audience/business evidence, record that VOC is missing, never label owner assumptions as customer research. Lowest delay, but conversion messaging remains less evidenced.
- **O2:** Research relevant third-party customer language once, save attributed raw wording and distinguish market VOC from this business's proof. Better Copyhackers fit, adds research cost and scope/fit judgment.
- **O3:** Halt until client supplies interviews/reviews/inquiries. Strongest client-specific evidence, but blocks new businesses like this consumer.
- **Pick:** O1 by default with explicit O2 when prep research is included. Do not impose a universal halt. Copyhackers supports review mining when direct customers are unavailable, but the site's current folder has none (F57 below). This is an input gap, not license to simulate quotes.

### K3. Which voice evidence wins?

- **O1:** Current explicitly approved owner copy is the strongest voice sample, voice.md adds context, raw customer language supplies message content that can be phrased in that register.
- **O2:** Treat voice.md summary/wordlists as exhaustive grammar, override owner's approved copy and all VOC.
- **O3:** Preserve raw VOC verbatim even when brand register differs.
- **Pick:** O1, retaining explicit client-specific prohibitions. C voice.md:5-7 already gives approved copy precedence, while :19-21 compresses it into grammar limits. R9/R10 show that compression suppressed “you” (#187:244-286). The operator wants Wiebe's method, not Wiebe's personal best-friend register. Source labels and approval status matter more than a folder name.

### K4. Retire the whole content-quality phase or only its style rules?

- **O1:** Delete phase and website humanizer wiring like the local test. Lowest phase overhead. Loses independent proper-noun/render-ready/jargon/meta/depth checks unless moved to named existing owners.
- **O2:** Keep phase but only functional structural/evidence checks. Safer transition, still pays orchestration overhead and retains a second gate.
- **O3:** Move necessary functional checks to prep/coverage/build owners, then delete style phase. Cleaner final pipeline but larger coordination surface.
- **Pick:** O3 if existing owners can cover each retained check without new semantics, otherwise O2 for this landing step. Never delete the phase first and assume F33's other checks survive. Retain shared validator package and receipt reader compatibility for unrelated callers. Evidence: content-quality core :83-104, R12 restore at #187:339 and locked gate-run-receipts brief:13.

### K5. What is deferred SEO policy versus functional structure?

- **O1:** Keep existing IA/wireframe sections and SEO metadata inputs while dropping sentence/body quotas. Preserve current title-keyword behavior pending explicit operator decision.
- **O2:** Also remove primary keyword/title and meta character rules now, retain fields and proper heading semantics.
- **O3:** Replace all old controls with a new SEO section framework now.
- **Pick:** O1 as a narrow compatibility boundary. Ask the operator about the title/meta controls separately because they are policy, not render requirements. Reject O3 as scope expansion: operator said the section framework comes later. Wireframe requirements and title-keyword check are different owners (`contracts.md:584`, coverage :49-58, meta-description-core :4-17).

### K6. How should prep research work?

- **O1:** Reusable pool of sourced claims relevant to actual page needs, built once for the site/round and embedded into units. Reuse known stable records, research missing/high-risk claims. Writers retain freedom to select and phrase relevant material.
- **O2:** Port the exact R25 recipe: 117 page-area entries, unique fact/source/theme per area, literal quote containing every date/name/number, assigned service tie, phrase-only writer.
- **O3:** Every writer researches independently and auditors re-research.
- **Pick:** O1. O2 solves a site-specific no-repeat brief by constraining claims and angles again, and R26 demonstrates expensive pool construction (#187:455-464). O3 repeats the measured cost problem. A shared fact identity/provenance record is useful. Unique source/theme and one invented tie per panel are not universal requirements. Meaning and source support still need judgment.

### K7. How much quality review and how to stop loops?

- **O1:** One complete-page/site-visible-copy review for sense, true claims, audience and voice using the same brief as writer, plus scripts for functional parity and record coverage. Fix concrete findings against the same criteria. New requirements return to operator decision, not silently into a repair loop.
- **O2:** Generic deliverable audit with old format pack and repeated free theme/phrase judgments.
- **O3:** Scripts only, no contextual reading.
- **Pick:** O1. Audit source text in render order with field paths when feasible, see source records only for actual factual questions. O3 misses wrong relationships and awkward prose even when numbers match. O2 produced moving criteria and high costs (R6 :200-205, R24-26 :441-466). Choose an explicit acceptable review/cost boundary, not another sentence checklist.

### K8. Model/effort default

- **O1:** Keep current model pins while changing authority/task shape.
- **O2:** Opus 5.5 medium for prep/writer/judgment, matching consumer experiment.
- **O3:** Different prep/writer/reviewer models based on measured output/cost.
- **Pick:** O1 for causal testing of the strip-down, then decide O2/O3 from a bounded real writing sample and recorded costs. Consumer evidence supports that frontmatter control worked in its harness, not that all future runtimes or all lane pins behave the same (#187:451-453). Also change write-batch if intended: it currently independently pins Sonnet high (:7-8). Parent-only pin edit will not implement a batch-writer change.

### K9. Research contradicts the client folder

- **O1:** Folder always wins, as consumer quickref :22 says. Preserves client-specific business facts but can perpetuate errors in externally verifiable geography/history.
- **O2:** Business-owned facts require client resolution. Externally checkable facts use credible sources. Record contradictions and omit unresolved claims rather than assert a known falsehood.
- **Pick:** O2. The intent is no fabrication and no unsupported contradictions, not a client folder that defines geography. R14 omitted distance when the folder's 5-10 mile estimate conflicted with places about 20 miles out (#187:366). That omission was sensible. Ask what authority handles correction rather than hard-code “folder always wins” into all future claims.

### K10. What is an actual layout limit?

- **O1:** Fixed minima/exact sentence counts/word quotas per slot.
- **O2:** Renderer-backed field capacity/overflow handling and visual review against selected design, with guidance rather than arbitrary minima.
- **Pick:** O2. R3/R10 report invisible fields, no clamping and padding-causing budgets (#187:162-175,263). Components already allow overflow policy (:386-387). A genuine UI limit such as an approved navigation width needs a rendering reason. Do not preserve all old copy quotas as “design fit”.

## Practitioner inputs and the business folder

**F57. VOC requires real audience language, not only a demographic description.** Joanna Wiebe's primary article explains collecting interview transcripts, on-site open-ended responses, surveys and reviews of relevant alternatives, then using recurring audience concerns to choose messages. It also addresses businesses without existing customers. Source: [Joanna Wiebe, Amazon review mining for copywriting](https://copyhackers.com/2014/10/amazon-review-mining/), read 2026-10-07, article URL dated October 2014. This supports obtaining raw expressions of motivations, desired outcomes, worries and objections, with context showing who said them and about what. It does not establish a mandatory quota, fixed brand register, 99% research budget, or a rule that every sentence begins with “you”.

**F58. This consumer has a brand voice and a theory of its customers, not a customer-language corpus.** `C/.spec/shared/business/brand/voice.md:3-7` names owner-written approved copy. :9-32 gives register/examples and :56-65 gives owner mission/audience-facing tone. `goals/audience.md:3-31` describes demographics, fears and messaging implications. `media/testimonials.md:3-4` says no reviews, patient/email database or social presence. `business/info.md:6,51-59` lists operating gaps. R12 explicitly found no real customer words (#187:345). Folder presence alone does not make the writing VOC-based.

**F59. The prep extraction currently compresses away voice evidence.** `write-content/subroutines/prep/extract-unit-specs.md:242-267` extracts five sample phrases and ten use/avoid words, uses professional-neutral fallback, and builds generic page guidance. Contracts call voice optional at :75-82. Workers cannot reopen voice/audience folder (`write-batch/SKILL.md:68-74`). Therefore the authority change needs adequate voice/audience/approved samples inside permitted writer inputs. A path alone is insufficient for a worker forbidden to read it. Remove unsupported truncation quotas without abandoning measured context-fit checks. R20 reports 40-75KB specs and truncation (#187:408,412), so indiscriminately embedding the entire shared folder is also not a solution.

**F60. Named practitioner method and brand voice answer different questions.** VOC decides what matters and how customers describe it. Approved brand copy sets the brand's register. Preserve raw quotes in research rather than laundering them into invented testimony or treating customer complaints as permission to claim the business produces an outcome. The primary source above supports market review mining. Converting a market quote into this business's testimonial is unsupported. Our existing methodology's imposed conversational voice (:138-150) conflicts with a client whose approved register is luxury/editorial (C voice :9-10).

Practitioner questions for later operator rounds:

- **Q1:** Are available customer words actual quotes/transcripts/inquiries, owner paraphrases, or market reviews? Pick the evidence input before asking a writer to “use VOC”.
- **Q2:** If customer data is absent, should this run write honestly from business evidence or include one market-language research pass? No universal halt or invented customer quote should be inferred.
- **Q3:** Which approved samples are current and should resolve conflicts with voice.md summaries? Who approves explicit changes to client-specific bans?
- **Q4:** Must external evidence stay inside shared/business, or may prep maintain a site/round context record with links? Existing unit specs already hold page inputs and workers cannot read the folder independently (F59).

## Pitfalls through the work's lifetime

**P1. Replacing formulas with bans recreates the problem.** R1's no-repeat/service-name limits produced passive nonsense, R2 loosened them, R7's “we” rule suppressed subject range, R9 showed “you” misuse bans becoming avoidance of all direct address (#187:141-159,207-215,242-253). Do not add sibling opener quotas, mandatory active voice, or universal “intelligent reader = no explanation” rules.

**P2. Inferred client criticism is weaker than the client's actual words.** R14 corrects the labels “mind-reading/local color/science” as agent interpretations, not verbatim client requirements (#187:367). Those inferred labels became global bans in earlier passes. Keep actual client-specific approved evidence local, no transposition into framework-wide sentence policy.

**P3. Truthfulness can be overcorrected into no research.** R13 reports exactly that mistake and the unrelated treatment sentence it forced into neighborhood panels (#187:349-359). Allow research to establish facts, with appropriate provenance and contradiction handling. Do not reinstate “folder-only” by implication while claiming research is allowed.

**P4. Mandatory unique facts/themes and service ties can be another artificial writing brief.** R15 accuracy fixes became repetitive, R16 no-comparison ban removed creativity, R24 new thematic repeats emerged despite distinct facts (#187:369-388,441-447). A shared pool should reduce repeated work, not require 130 different neighborhood trivia facts or force a service analogy into every panel.

**P5. A token/date/name checker verifies record correspondence, not factual meaning.** R26's under-one-second script is promising for numbers/provenance/duplicates (#187:464), but a true number attached to the wrong place/subject can still pass. R17 had a correct 1960 film fact incorrectly phrased as the origin date (#187:386). Script output must state its actual property, not “all facts are correct”.

**P6. Prebuilding everything can cost more than checking the claims actually written.** R26's exhaustive quoted pool spawned eleven agents and ran 31 minutes (#187:462). No blanket verbatim quote for every possible claim, fixed source uniqueness, or repeated full-corpus refresh. Reuse records, research necessary gaps, distinguish observation date from stable fact and dynamic claim. The actual pool includes sources containing typos and combined URL/quote fragments (`C/.../area-fact-pool.yaml:9-27`). Source text needs provenance integrity, not a generic reliability assumption.

**P7. Cheap writers need sufficient inputs, not more invisible requirements.** R20 hub spec lacked current detail-page heroes, R21 parallel batches could not see each other's panels (#187:414,419-424). Supply relevant shared summaries/claims in prep. Do not allow unrestricted reads of every page or duplicate all page text merely to fix that one input defect.

**P8. The local test's “passes” include tests adapted to removed features.** R12 changed phase-index/catalog tests and restored a shared repair mapping (#187:336-340). Tests prove functional wiring only for their modified assertions. They do not prove superior copy or that absent gates have equivalent protection. Use current framework meaningful parity checks and a real rendered fixture, not word-for-word prompt assertions.

**P9. Phase deletion changes indices and can affect resumed consumers.** Current blueprint has quality at local :53 after writing verification. R12 identifies phase-actor/hook-state/spec-mutation/user-phase-gate assumptions (#187:337). Test names/phase state should resolve actual blueprint phases when needed. Do not broaden to every phase lifecycle bug from this issue.

**P10. The audit cannot keep adding standards during repairs.** R25 identifies differing writer/auditor judgments as the main loop condition (#187:453-457). The same brief must govern both. A new request for zero theme overlap is an operator decision, not a hidden Medium finding on every pass.

**P11. Style gates may be gone while their wrappers remain injected.** Parent libraries, batch libraries, unit checklists, optional press-release, shared writing principles and strategy manuals all carry rules (F20-F51). Closure requires inspection of actual generated worker context for the chosen lanes. A zero-count grep is useful for old references, not proof that rewritten prose has no arbitrary style rules.

**P12. Deleting shared packages breaks non-website users.** Changelog wrapper directly calls validator CLI (`humanizer-wrapper.ts:27,59-60`). R11 explicitly retained backlink/changelog packages (#187:316). Keep them until their own consumer decisions are made.

**P13. A future SEO section framework could undo this change by moving sentence quotas into section descriptions.** Existing structure authority is wireframe-derived (`contracts.md:584`) and section verification (:49-58). Later SEO planning should say what information belongs on a page, not require exact number of sentences, “emotional hook”, lexical proximity, or definition-paragraph placement. Today's leaf should leave that future decision open and not implement it early.

**P14. Rendered copy can diverge from writer Markdown or duplicate JSON fields.** R3 identified invisible hero/body/image fields and duplicate values, R20 needed a separate JSON sync and highlighted hub mismatch (#187:162-175,410-414). Keep structural/visible-content parity. Do not judge duplicate storage as repeated visible copy, and do not edit an invisible field and declare the page rewritten.

**P15. Existing approved claims may still need verification.** R21 identifies eighteen inherited clinical numbers with no business-folder source (#187:423), R25's higher model did not remove weak ties. Do not freeze baseline wording/facts under a structural-preservation check. This map does not independently establish their clinical accuracy.

## Destinations, leaves, real dependencies and locks

**F61. Framework is the implementation destination. Consumer is read-only evidence.** Source repo `akrogon.yaml:1` identifies `Tamdoma/tamdoma-framework`. No implementation write, live call, consumer patch, intake refresh or issue handoff was performed by this consultant. The door owns chart/import/registration workflow. Consumer page rewriting, production deployment and R27 config fixes are outside this map's requested outcome (`#187:468-472`).

Proposed leaves, after K1-K10 settle:

| Action | Independently checkable result | Dependencies |
|---|---|---|
| A1. Website writing authority | Audience/voice/true-claims/VOC brief, adequate permitted prep inputs, remove blueprint/reconciliation/humanizer mechanics across parent/batch/all sixteen units/kit/templates. Preserve current artifact contracts. | Depends on K1/K2/K3/K5/K9. Does not require implementing fact pool. Coordinate apply-change route owner, do not redo it. |
| A2. Website enforcement | Remove rhythm hook. Retire or narrow quality phase per K4. Replace audit's sentence/SEO-table checks with contextual writing judgment, retain named functional checks and receipts. | Depends on K4 and A1's final producer authority for coherent rule removal. Hook removal can be developed independently, integration checks need final phase shape. |
| A3. Reusable research inputs | Site/round claim pool with source records and relevant claim coverage, embed appropriate evidence into cheap workers, avoid per-page repeated research. | Depends on K6/K9 and chosen unit input contract from A1. No dependency on changing model pins or adding unique-theme rules. #189 can be its own issue. |
| A4. Bounded copy review and functional verification | Whole visible-copy review against same brief, source claims checked at appropriate depth, scripts for structure/sync/record coverage. Actual cost recorded, no free-form repeat-audit escalation. | Depends on agreed K7. Fact-record checks consume A3 only if pool chosen. Basic voice/sense review can land without A3. Coordinate completion-judgment owner. |
| A5. Optional adjacent writing authority | Landing/pitch/report/changelog/satellite changes scoped to their own voices/artifacts and actual consumers. | Depends only on K1 and product-specific choices. Separate destinations/leaves when independently checkable. Do not serialize simply because shared principles/docs overlap. |
| A6. Integration proof | Inspect spawned context, one representative current framework producer -> coverage -> design/extraction -> render path, representative non-local units, source-provided legal branch, retained unrelated validator users. Green relevant fixtures and before/after copy/cost evidence. | Real dependency on final A1/A2 outputs, plus A3/A4 only when included. Not a new generic verification framework. |

**F62. These in-flight contracts govern overlap and must not be reimplemented.** I inspected their brief files:

- `issues/open/workflow-point-repairs/apply-change-routes/brief.md:3-8,25-30` owns retirement of mixed targeted route and new apply-change route. Writing leaf must update final surviving route's context, no competing route redesign.
- `issues/open/composition-contract/agent-content-extraction/brief.md:16-25` owns removing strict extraction-pattern failures, preserving section H2/hero/content. Keep `write-content/kit/contracts.md:331-342` and `kit/templates.md:289-296` synchronized with its final producer/consumer contract, rather than double-owning a relaxation.
- `candidate-binding-check/brief.md:3-11` owns design-time field bindings, `finished-site-review/brief.md:3-14` owns rendered form/design judgment, `family-membership-resolver/brief.md:3-15` owns family planner/manifest membership, `hero-role-fields/brief.md:5-22` owns small keyword H1 and display-line roles. Preserve their structural choices, do not infer that “no sentence rules” eliminates H1 semantics or image/link bindings.
- `issues/open/analytics-setup/privacy-context-record/brief.md:4-11,17` owns legal/privacy-context input and writer injection. Styling change must preserve confirmed privacy context and source legal branch.
- `issues/open/placeholder-scope/placeholder-binding-scope/brief.md:12-15` owns stopping word-match blocks while keeping actual empty-field checks. Do not add a new “no placeholder phrase” gate under this writing issue.
- `issues/open/repair-owners/gate-run-receipts/brief.md:7-13` owns gate-run evidence readers. Quality gate callers must keep its receipt contract. Neither deleting a blueprint phase nor keeping the gate justifies redoing receipt work.

**F63. File overlap is not a reason to order independent leaves.** A1 input changes need to precede a pool writer consuming those inputs. A4 scripts need the final pool only for pool-specific checks. A2 phase proof needs its selected retained functional owners. In contrast, model choice, optional strategy report relaxation, or off-route #188 cadence repair need no ordering behind #187 by default. Coordinate locked sections at integration time without treating concurrent implementation as authorization to overwrite other work.

## Evidence limits and required closure evidence

This is a read-only territory map, not implementation or a completed runtime proof. The named current scripts, briefs, consumer files and seed logs were inspected. The consumer diff has release drift, so changes unrelated to writing intent were not treated as results of R11. External evidence used is a primary Copyhackers article, read today. No external model benchmark was run. No claim that every indirect runtime loader has been exercised is made.

Before handoff, the door must settle scope/authority/gate/research forks rather than require implementers to guess. Completion evidence should show the actual chosen worker context lacks removed mechanics, structural consumers still parse/render the artifacts, client voice governs a real sample without a replacement ban list, and cost measurement separates prep, drafting, syncing, review and fixes. The critical outcome is client-led, clear writing with working data contracts and no competing sentence authority.
