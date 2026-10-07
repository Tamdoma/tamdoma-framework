# Territory map, slot A (written blind, before reading map-B and map-C)

Intake: operator note 2026-10-07 plus mid-turn addition "focus on what the issues are mentioning that needed to be fixed as well. Take all of it into context as a systems thinker would." Seeds #187, #189 in scope, #188 checked.

## Findings

F1. Constraints live in four layers, not one library.
- Writer context (prose rules the model reads): `_principles/principles-write.md` (auto-injected into every `write-*` skill by `_shared/scripts/context-build.ts:209-213`), write-content `kit/quickref.md:70-182`, `kit/contracts.md:461-590` (paragraph pass, 12-row SEO evidence table, CTA vectorization, geo in first 100 words), `libraries/seo-conversion-blueprint.md` (12 principles: Simulated Specificity :29-44, Token Proximity :75, SPO :89, Trojan Horse :117-137, Entity Anchoring :177-189, fragments :233, citation nugget :249-269, Even If :296-312, chunking :371-388), `libraries/humanizer-seo-reconciliation.md`, `humanizer-contract/INDEX.md`, 16 `subroutines/units/*.md`.
- Deterministic gates: `content-quality-check` phase in the 3 website blueprints (LBW :53, NBW/ECOM :51) running humanizer-validator (45 words, 3 sentences hardcoded `rule-runner.ts:65`, substring density caps `rule-runner.ts:22-33`), meta-jargon, proper-noun, render-ready; `advance-phase.ts:385-388` refuses to advance until repairs are empty. Paragraph-rhythm hook `validate-paragraph-rhythm.ts` (warn under default profile, block under strict). Placeholder hook `validate-placeholders.ts:74-90` blocks by default and lists the ordinary phrase "simpler than". Title must contain the primary keyword (`test-verify/.../content-writing-coverage.md:51,58`). Satellite banned-token substring scans plus reroll budgets (`write-satellite-content/scripts/assemble-page.ts:296-345`).
- Audits: `test-audit-deliverable/libraries/rules/writing.md:9-131` checks the 12-row table, entity anchoring, citation nugget, 45/3/21. It is wired to no blueprint phase, reachable through mini-blueprints (the route #187 used).
- Authoring guidance and reservoirs that can re-seed the rules: `_shared/libraries/seo-conversion-manual.md:24-45`, `usability-readability.md:16-24`, `r1-r7-execution-method.md:447-519` (verbatim copies of the 12 principles, loaded by journey-strategy audit phases); `_template/SKILL.md`, `schemas/skill.schema.yaml:28-31`, `meta-create-skill/.../description-generation.md:27-67`, `docs/creating-components.md:263-281` (SPO, Token Proximity, Entity Anchoring for skill descriptions).

F2. Voice is ranked last and arrives compressed. "Composition order is contracts first, brand voice underneath" (`principles-write.md:28`), "Apply both contracts before brand voice" (`humanizer-seo-reconciliation.md:53`). Prep compresses voice to 5 sample phrases and 10 vocabulary words (`write-content/subroutines/prep/extract-unit-specs.md:240-267`). Null voice means "professional neutral tone" (`kit/contracts.md:554`). The batch writer may not read the business folder (`write-batch/SKILL.md:74`), so the full voice file and the owner's own copy never reach the page writer. `brand_voice_path` has no `skill-dependencies.yaml` contract, so it does not auto-resolve (`workflow/orchestrator/handoff-drafting.md:76`).

F3. The framework's own Wiebe library is the wrong carrier. `_shared/libraries/copywriting/joanna-wiebe-methodology.md` (loaded by write-draft-landing-copy and write-draft-pitch-copy) is a formula summary: "Rewrite every sentence starting with 'you'" (:63), "[Benefit], even if [objection]" (:71-77), PAS "twist the knife" (:86), "sentence fragments for rhythm" (:143), one CTA (:47). These are the shapes #187 blamed (C14 fragments, C15 Even If and confessional reassurance). Pointing writers at this file as "Wiebe style" re-imports formulas.

F4. Wiebe's own method starts with research, not formulas. Practitioner: Wiebe, "A super-speedy formula to find VoC fast", copyhackers.com, 2019-09-03, read 2026-10-07: "Voice-of-customer data is what we use as a starting point when we're writing copy", mined from reviews of competitor and related products. "How to Find Your Message Using Review Mining", copyhackers.com/2014/10/amazon-review-mining (rehab headline "If you think you need rehab, you do" came from reviews of related books). Copyhackers, Hans, "AI's trust problem" (copyhackers.com/2025/12/ai-messaging-trust-saas): "AI is a tool for execution. Your message should come from customers." Effect: VOC copy needs customer words as an input, and those words can come from public reviews of the client and its competitors, not only from the client.

F5. No skill puts customer words where the writer can see them. `.spec/shared/business/` has `producer_skill: null` (`skill-dependencies.yaml:43-55`). Testimonials have three paths: `media/testimonials.md` (website blueprint tree `local-business-website.md:596-622`), `customers/testimonials.md` (`_shared/business-data-discovery.md:19-32`), `voc/testimonials.md` (landing). The journey-strategy audit already mines reviews into a verbatim lexicon (`_shared/libraries/r0-intel-method/voc-mining.md:19-76`), but it lands in a workspace deliverable and write-content prep ignores `strategy_path`. #187 R12 confirms on a real site: "the shared folder holds no real customer words".

F6. A tested reference patch exists. Consumer commit f5f9e45a in "Archival Aesthetics" changed 57 vendored framework files (+572/−3729): deleted the blueprint, reconciliation, 6 subroutines and the paragraph-rhythm hook, removed `content-quality-check` from the 3 website blueprints, reduced quickref to a 3-rule brief (audience, voice, VOC) plus "bare necessities", fixed tests. R12 records 8 verifiers green. It was cut against release 3285e9a1, so it is evidence and a checklist, not a cherry-pick.

F7. Removing form rules exposed the real failure classes, which are about truth and sense, not sentence shape. R5 literal-sense errors, R13-R17 invented or forced place ties, R17 false dated fact, R21-R24 cross-page repeats, R14 the agent mislabelling the client's complaint. Every time a rule banned a form to stop one misuse, the model avoided the whole form (R1 passive voice, R9 stopped saying "you", R13 no research, R16 flat panels). The lesson the log states six times: state the intent and the failure, never ban a form.

F8. Cost and loops (#189) come from task shape. Facts and cross-page uniqueness were open judgment split across writer and auditor, research ran per page, and the auditor invented "theme" matching. Measured: per-page research runs 26-68 web calls; audits 105-148K tokens each; a 40-line script checked 117 pool entries in under a second (R26). Fact pool built once in prep and checked by script was the cheapest working shape (R23, R26).

F9. Issue-named fixes beyond the rules, grouped by system (operator's mid-turn ask):
- Writer cannot see the rendered page (#187 R3): service template imports text-only components so image fields are dead, `hero.body` and the hero eyebrow never render, extractor writes text twice (rendered field plus `blocks[0].content`), no slot clamps. Writer spends words on invisible text. Partly near composition-contract leaves (agent-content-extraction, hero-role-fields); ownership must be checked line by line.
- Batch lane cannot run a partial rewrite (#187 R19-R20): `batch-lane.ts:90` `validatePartition` needs every manifest unit; existing outputs are dropped as written; prep handoff fails because `batch_assignments_path` must exist before `extract-unit-specs` creates it (no `outputs_written`, `validate-handoff-schema.ts` provenance); the unit-spec read cap truncated 3 specs; `write-batch` writes markdown only, so JSON sites need a separate sync phase; the hub spec did not embed sibling pages' current hero text (stale summaries). Missing execution log at `outputs.log_path` (R1). The `.spec` grep block is already owned by bash-capabilities/bash-guard-removal.
- Writer model (R22, R25): `write-content/SKILL.md:6-7` is `claude-sonnet-5-5`, effort `high`. Frontmatter is honored in Claude Code 2.1.292. The site switched to `claude-opus-5-5` medium. A per-handoff override was asked for and then judged lower priority.
- Build and deploy (R27): `dev-build-astro/kit/pattern-astro-config-template.mjs:28-30` (and the emdash variant :22) import `.cjs` helpers as ESM and fail under Astro 7.3.3 with "require is not defined"; no record of the Cloudflare account (no `deploy.yaml`, no `account_id`). Not a writing problem.
- #188: config filename mismatch (`run-drip-cadence.ts:773` reads `network-config.json`), no producer for the pools, inventories and domain lists, and `liveDrafts` hard-coded idea strings with `model_used: "local-deterministic"`. Functional breakage in a satellite maintenance engine, not over-constraint. It shares one smell with this intake: a deterministic template stands in for model work.
- Satellite writer gets no voice at all: `prepare-briefs.ts:778-801` emits no persona fields, `personaPromptFragment()` (`content-weaver-contract.ts:445-465`) has no callers, while banned-token scans and rerolls still run.

F10. Removal breaks tests that pin counts and wording: `phase-actor.test.ts:102,281`, `hook-state.test.ts:200-684`, `parallel-execution-mandate.test.ts:495,516` (catalog 88), `phase-decomposition-rules.test.ts:149-170,230`, `scan-skill-shape.test.ts:483`, `inject-context.test.ts:420-421`, `validate-paragraph-rhythm.test.ts`, `gate-repairs-adapter.test.ts:97,178-187`. LESSONS 2026-09-12 (doc rewrite vs verbatim test assertion) applies.

F11. Collisions with in-flight leaves (worktrees running now):
- repair-owners/gate-run-receipts done-criterion 4: "content-quality ... keep working unchanged". Removing the phase contradicts it unless sequenced or the criterion is amended.
- composition-contract leaves rewrite `kit/contracts.md:331-342` and `kit/templates.md:289-296`.
- analytics-setup/privacy-context-record edits `units/legal-page.md` and `extract-unit-specs.md:593`.
- workflow-point-repairs/apply-change-routes retires write-content's `targeted` route.
- placeholder-scope/placeholder-binding-scope changes test-audit-deliverable's completion judgment.

F12. Model-vendor guidance supports the intent. Anthropic, "Prompting best practices" (platform.claude.com, read 2026-10-07): newer models follow instructions precisely; "If your prompts were designed to reduce undertriggering ... these models may now overtrigger. The fix is to dial back any aggressive language"; "Tell Claude what to do instead of what not to do"; "Providing context or motivation behind your instructions ... can help". This is tier better-than-training and matches F7.

## Forks

K1. How far does "the writing aspect" reach?
- a: website page lane only (write-content, write-batch, their gates), as the site test did. Cheap, proven. Leaves landing, pitch and satellite on formulas.
- b (pick): every lane that writes client-facing copy: website, landing, pitch, satellite pages, plus retiring the reservoirs in F1 that teach the same formulas. Keeps one writing stance across the framework. Leaves report-prose validators (cast-draft-changelog, backlink audit) alone because they are not client voice copy.
- c: b plus removing humanizer everywhere, including reports. Wider than asked.
Later risk: a leaves two contradicting stances; c breaks report lanes nobody complained about.

K2. What carries "Wiebe voice of customer"?
- a (pick): one short method statement in the brief: research customer language first, build the message from customers' words, motivations, outcomes and objections, prove claims with what is true; the client voice sets the register and wins. Replace the formula library for writing lanes or rewrite it to that method. No formulas.
- b: keep `joanna-wiebe-methodology.md` as is. Re-imports Even If, PAS, fragments (F3).
- c: a long faithful library of her teaching. Grows into the next rulebook.

K3. Where do customer words come from?
- a: client folder only; when it has none, the writer says so under Open. R12 showed the owner's description then masquerades as VOC.
- b (pick): one VOC research pass per client that mines public reviews of the client and competitors (Google, Yelp, RealSelf, Reddit) into one fixed shared-folder file with verbatim quotes and source tags, reusing `r0-intel-method/voc-mining.md`; one testimonials path replaces the three. Writers read it. Matches Wiebe's own practice (F4).
- c: operator gathers it by hand.
Later risk: b adds a step and a file schema; a produces owner-voice copy labelled VOC.

K4. Which deterministic checks stay?
- a (pick): keep only checks that a parser, renderer or truth needs: frontmatter, section markers, heading levels, render-ready strings, real links, bracket placeholders, writer-to-mockup-to-render coverage, one H1, proper-noun evidence. Remove humanizer gate, paragraph rhythm hook, density caps, meta-jargon, banned-token rerolls, placeholder phrase list ("simpler than"), the SEO evidence table, geo-in-first-100. Title keyword and title/description length become part of the operator's later SEO framework, not writing.
- b: remove every check including coverage. Breaks mockup and build fidelity.
- c: keep checks but make them advisory. Still costs tokens and still steers the model if it reads them.

K5. After the strip, what catches nonsense and false facts?
- a: nothing beyond the writer. R5, R17 show both happen.
- b (pick): facts and repeats checked by script against a fact record (K6); one batched reading pass per site for plain sense and voice only, over extracted visible copy, returning findings in the fix-route shape (#187 R8). No format rules in the reader.
- c: keep test-audit-deliverable per page. 105-148K tokens a run and non-converging (F8).

K6. How are place and subject facts researched?
- a (pick): one research pass in prep builds a per-site fact pool (fact, source, quote, theme), prep assigns distinct entries per page, writers phrase only, a script verifies (R22-R26).
- b: each writer researches freely. Expensive and repeats (R19, R24).
- c: no research. Generic panels (R21).
Question for the operator: is the pool only for location panels, or for every factual claim?

K7. Voice evidence order: owner-written approved copy first, voice file second (R7, R9 X1), or the voice file as sole authority. Pick owner copy first; it needs a declared place for "owner copy" (homepage or a named sample).

K8. Default writer model: keep Sonnet 5.5 high, or Opus 5.5 medium as the site chose (R25). Needs measured cost per page from the site logs before choosing.

K9. Design fit: should the writer see slot facts? Pick: the writer gets which fields render and roughly how much room they hold as information, never a word budget (X3 made budgets padding rules); dead and duplicated fields get fixed at the source (dev and extraction), not worked around by the writer.

K10. #188: off route for this chart, its own destination (satellite cadence inputs and real ideation). K11: R27 astro config and deploy account: off route, kit or deploy destination.

## Pitfalls over the work's lifetime

P1. Ban generalization (R1, R9, R13, R16): every "don't" invites avoiding the whole form. Remove: brief states intent plus the failure to avoid, and every leaf's done-criteria check that no new form ban was added.
P2. Re-seeding from reservoirs (F1, LESSONS 2026-09-18 stale authoring guidance regenerates a defect): seo-conversion-manual, usability-readability, r1-r7 copies, `_template` description formulas, the Wiebe formula file. Remove: retire or rewrite each in the same leaf, with a repo-wide grep done-criterion for the principle names.
P3. Pinned tests (F10): remove by deriving counts from blueprint YAML, as the site's codex did, rather than editing numbers.
P4. Shared gate users: `gate-repairs.ts` mapping and `test-content-quality` serve other users (R12 had to restore it); humanizer serves changelog and backlink reports. Remove only the website wiring.
P5. In-flight collisions (F11): sequence after or carve out; gate-run-receipts criterion 4 must be resolved explicitly.
P6. VOC versus mind-reading (R11 open conflict): VOC names objections in customers' words; the client rejected mind-reading. Remove: quotes must come from a source in the VOC file, so objections are attributed, never imagined.
P7. Unmeasured regression: once gates go, nothing shows quality moved. Remove: a done-criterion pilot on a fixture business with real voice and review files, compared with the Archival Aesthetics before and after, judged by the operator.
P8. Cost loops (#189): unbounded targeted runs and per-page research. Remove: batch lane with fact pool, one site-level read.
P9. The later SEO section framework: it decides which sections exist (wireframe and section-library territory), so it must not re-enter as sentence rules in the writer. Do not build a placeholder seam now.
P10. Satellite voice gap (F9): stripping bans without wiring persona leaves generic copy. Wire the persona fields first or together.
P11. Consumers carrying local edits (Archival Aesthetics f5f9e45a) conflict on the next factory update. The release note should say which files were removed.

## Proposed split (destination: framework)

- writing-brief: one brief for every copy lane (audience, client voice with owner copy first, Wiebe VOC method, facts true), delete blueprint, reconciliation, formula subroutines, unit-subroutine style rules, Wiebe formula library, reservoirs; principles-write rewritten. Leaves per lane: website, landing and pitch, satellite (with persona wiring).
- copy-gates: remove website content-quality-check phase, rhythm hook, placeholder phrase list, meta-jargon and density rules from writing lanes; derive pinned counts. Blocked by gate-run-receipts or amends it.
- voc-source: VOC research pass and one shared-folder VOC file and testimonials path; voice and owner copy delivered whole to writers; `brand_voice_path` contract.
- fact-pool (#189): prep research pool, assignment, script check, one site-level sense-and-voice read.
- batch-rewrite-round (#187 R19-R20 gaps): partial rewrite round, prep provenance, spec cap, JSON sync, sibling context, execution log.
- render-fit (#187 R3): dead and duplicated fields at source, after checking composition-contract ownership.
- writer-model default (small, may fold into writing-brief).
Real dependencies: copy-gates and writing-brief are independent; fact-pool depends on the batch round fixes for its writers; voc-source feeds writing-brief's VOC sentence but the brief can ship first with "when no customer words exist, say so".
Off route: #188 (satellite cadence), R27 astro config and deploy account record.
