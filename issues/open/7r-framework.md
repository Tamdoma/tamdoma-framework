# Seeded Issue

## User Intent Snapshot

The operator wants the **complete 7R marketing methodology — the knowledge, not the machinery** — extracted out of this factory repo (`7r-extract`) into a portable, engine-independent knowledge pack. The pack will be consumed by a separate repo (`tamdoma-framework`) that **already has its own orchestration engine** (orchestrator, enforcement hooks, blueprint-resolution, blueprint skills); that repo will build its own machinery *around* the extracted knowledge. The operator explicitly does **not** want any of this repo's runtime, hooks, handoff wiring, or skill-execution lane carried over. The extraction is intended to be authored as a complex, parallelizable issue series because the knowledge separates cleanly into disjoint document bundles.

## Observed Symptom

The 7R methodology has **no engine-independent representation**. Every piece of durable methodology knowledge in this repo is physically and structurally welded to the factory's execution machinery:

- Persuasion doctrine lives in `_shared/libraries/*.md` but is *delivered* only via the library-injection hook into forked skill prompts.
- Per-stage method knowledge is embedded inside `SKILL.md` bodies that are dominated by engine wiring (frontmatter `inputs`/`produces`/`handoff`, context-loading contracts).
- The audience+concept substrate ontology lives in a `concept/` design doc, the OCEAN trait knowledge lives inside TypeScript (`ocean-lexicon.ts`), and the canonical R0→R7 sequence lives inside an engine-format blueprint (`blueprints/7r-journey.md`) whose phase entries are skill-binding instructions, not portable knowledge.

There is no single artifact a different framework could read to learn "the 7R methodology" without also inheriting this repo's orchestration model.

## Expected Behavior

A portable **7R methodology knowledge pack** should exist as a coherent set of engine-free documents that fully captures:

- the persuasion law (old → limbic → new brain ordering) and its two companion gates (relatability/recognition, three-brain page blueprint),
- the AUDIENCE + CONCEPT substrate ontology that fuels every 7R prescription,
- the canonical R0→R7 journey (stage definitions, customer questions, sequence, scopes, checkpoints, dependency order, and the per-R prescription × channel map),
- the per-stage execution method for R0 intel and R1–R7,
- the copy/report craft doctrine and the per-domain principles,

…such that `tamdoma-framework` can build *its own* skills, blueprint runner, and hooks around this knowledge without reading any of `7r-extract`'s machinery. Each knowledge bundle should be faithful to its source and independently verifiable, and the whole set should cohere (cross-references resolve, vocabulary is consistent, no machinery leaks in).

## Violated Intent

The framework's design intent is that **the 7R methodology is reusable canon and the factory is one engine that runs it** — the methodology should be portable across engines. Today that separation exists only conceptually: knowledge and engine are co-located and co-dependent, so the methodology cannot move without the machinery. The intent that "the recipe outlives any one kitchen" is violated by the absence of a recipe artifact that stands on its own.

## Why This Is Systemic

This is not a defect in one file. It is a missing **boundary contract** across the entire knowledge surface: nowhere does the codebase draw a clean, enforced line between *methodology knowledge* (portable) and *execution machinery* (engine-specific). The same entanglement repeats in every skill, every library, the substrate doc, the OCEAN runtime, and the blueprint. Any attempt to reuse the methodology elsewhere hits the same wall, which is the signature of a systemic contract gap rather than a local bug.

## Broken Systemic Contract

**Contract:** "Methodology knowledge is representable independently of the engine that executes it."

**Reality:** No engine-independent representation of the 7R methodology exists. Knowledge is only retrievable by reading through engine-coupled carriers (hook-injected libraries, wiring-heavy `SKILL.md` bodies, a runtime TS lexicon, an engine-format blueprint). The portable/engine boundary is undefined and therefore unenforceable.

## Scope Of The Problem

**In scope — the knowledge to extract (faithful capture, engine-stripped):**

1. **Persuasion doctrine (the spine):** old→limbic→new ordering law and its old-brain priming + tagging rubric; "mirror before you lead" recognition gate and its mechanisms/test/anti-patterns; the four-brain-system six-part page blueprint plus the FCB grid and diffusion-of-innovation/chasm analysis components.
2. **Substrate ontology (entire `audience-concept-substrate.md`, §§1–10):** the full AUDIENCE (geography, culture, psychology, JTBD) + CONCEPT (brand-job, tone, brand+audience OCEAN, archetype, category codes, whitespace, awareness journey, demand landscape, channel-presence, trust/objection ledger, values/worldview) input ontology; the dependency graph; the order-of-operations pipeline; the conditional/branching rules; the per-element production procedure; the intelligent-harvest source map; the §7 7R×prescription×channel table; the §8 locked decisions (notably that the brand-vs-audience OCEAN **match/mismatch** is itself a first-class signal for tone and message); the §9 RawDoc/corpus **evidence schema** (the data shape and distillation tags, not the TS); and the §10 premium "saturation-not-sampling" research posture with its depth-floor table and saturation loop. Plus the OCEAN trait knowledge (EN/DE/HR high/low-pole lexicon — preserving the **Neuroticism = affect-words-only** validity rule — and the evidence-bounded scoring rubric: the `MIN_HITS=3` null-when-thin threshold and the exact score and range formulas), separated from its TS implementation.
3. **7R journey canon:** the R0→R7 stage definitions and customer questions; the "unknown → default choice of category" thesis; the v1-linear / v2 (R4→R7 skip, R7→R1 flywheel) roadmap; the canonical phase sequence with scopes and checkpoint positions; the per-phase input-dependency order; and the 7R-element × prescription × digital-marketing-channel map.
4. **R0 intel method:** brief-ingestion intake discipline (the seven intake categories + the "unknown — to gather in R0 intel" hypothesis-labeling rule); harvest-plan (incl. the SERP-map strategic fallback and brain-layer tagging); VOC mining including the Market-Voice (category-convention teardown) and Gaps (content/message/trust/whitespace) output taxonomy; input distillation (16 inputs, old→limbic→new priming, verbatim relatability-fuel designation); SERP/native recon; recon collection; intel-source capability reasoning including the direct-vs-indirect indicator taxonomy and the Ahrefs non-substitution doctrine; and keyword-opportunity method knowledge including the fork-seeds downstream-propagation law and the KD-vs-DR / lead-with-emotion read norms. These live across library guides, `kit/quickref.md` files, and `SKILL.md` method bodies.
5. **R1–R7 execution method:** reach/technical-SEO audit (R1), message architecture & positioning (R2), brand-voice/narrative (R3), resonance identity system (R4), nurturing flows + CRM model (R5/R6 by scope), and PR/category-definition + backlink-portfolio audit (R7).
6. **Craft & principles:** conversion-copy rules, SEO-conversion fusion manual, report section/narrative structure, the report-build method knowledge (the deliverable→section synthesis map, the services-catalog doctrine — four funnel stages, named service lines, no-organic-SMM rule, gap→offer derivation — the report-language rule, the 17-section headline formula, and the "7R Tamdoma Framework" method-branding requirement), universal usability/readability hard limits, and the per-domain principles (arch, design, dev, intel, test, write).

**Out of scope — machinery (explicitly excluded):** the orchestrator/handoff/spawn lane; the enforcement hooks and their rules; the `_shared/intel/` TypeScript runtime (fetchers, connectors, corpus store, capability registry, Ahrefs/GSC/office/secret-env clients, the OCEAN *implementation*); `SKILL.md` frontmatter/wiring and the engine-format blueprint phase bindings; the report-QA script; the Tamdoma brand visual shell (HUD CSS tokens, SVGs, brand doc) as delivery chrome; and the `meta-*` factory-construction knowledge (skill/blueprint authoring) and `principles-meta`, which describe building the engine, not the methodology.

## Recommended Direction

Extract the knowledge as a **complex, parallelizable issue series**. The six knowledge bundles are file-disjoint (each owns a distinct set of source documents and produces a distinct output), runtime-independent (static knowledge authoring with no execution coupling), and acceptance-independent (each verified for fidelity against its own sources). A single sequential **integration leaf** then stitches the bundles into one coherent pack with a master index, resolves cross-references (relatability→resonance gate, substrate→7R feed, macro 7R ↔ micro page self-similarity), enforces consistent vocabulary, and audits that no excluded machinery leaked in.

Why a series and not one issue: the determining test (per `consult-issue`) is parallelizability, not size. These bundles pass all three claims. A dependency barrier is required only for the integration leaf, which must run after all extraction leaves complete.

### Issue Series Breakdown

```yaml
series_slug: methodology-knowledge-extraction
phases:
  - phase_folder: 01-knowledge-extraction
    is_integration_phase: false
    parallelization_claim:
      files_disjoint: each leaf owns a disjoint source-document set (incl. the relevant SKILL.md method bodies and kit/quickref, engine-stripped) and writes a distinct output doc; the substrate doc is owned solely by 02p, the blueprint+phase-map solely by 03p — no source file is read by two leaves
      runtime_independent: static knowledge authoring, no execution or runtime coupling between leaves
      acceptance_independent: each leaf is verified for fidelity against only its own source documents; no two leaves share an acceptance surface
    leaves:
      - leaf_slug: persuasion-doctrine
        leaf_file: 01p-persuasion-doctrine.md
        execution_mode: parallel
        summary: Extract the brain-ordering persuasion spine into one engine-free doctrine doc.
        scope: resonance-model (old→limbic→new law, the three-layer gate-questions/drives table, the old-brain priming checklist — self-centered, contrast, tangible, beginning-and-end, visual, emotional — and the recon-corpus tagging rubric where old+limbic = primary fuel, tagged by brain-layer/valence/signal-type), relatability-model (mirror-before-lead gate, its seven mechanisms, the relatability test, the anti-patterns), three-brain-blueprint (the six-part four-brain page blueprint with its part→brain-system mapping and three-way trust decomposition + lead-with-Relevance rationale, the FCB grid with its four quadrants' learn/feel/do copy orders, the diffusion-of-innovation segments and Moore's chasm bridge mechanism) — knowledge only.
        observed_symptom: The persuasion law exists only as hook-injected library files, not as standalone doctrine.
        expected_behavior: A portable doctrine doc states old→limbic→new, mirror-before-lead, and the six-part four-brain page blueprint (parts mapped to brain systems, with the three-way trust decomposition) plus the FCB quadrants and the diffusion/chasm components.
        recommended_direction: Capture each law verbatim-faithful with its rubric/test/anti-patterns; preserve BOTH honesty laws (brain mapping is heuristic not anatomy; every unmeasured FCB/diffusion placement is labeled directional/analyst-judgement) and the rule that page-blueprint copy is VOC-sourced/verbatim, never invented.
        acceptance_criteria: A reader can reproduce the ordering law, the old-brain priming checklist and tagging rubric, the relatability gate/test/anti-patterns, the six-part page sequence with its part→brain mapping and trust decomposition, the FCB four-quadrant copy orders, and the diffusion/chasm bridge — without the source repo.
        constraints_and_exclusions: No library-injection wiring, no skill frontmatter, no Tamdoma shell references, and not the brain.svg embed mechanics (viewBox/clip-path/region coordinates) which are brand-shell machinery.
      - leaf_slug: substrate-ontology
        leaf_file: 02p-substrate-ontology.md
        execution_mode: parallel
        summary: Extract the entire AUDIENCE+CONCEPT substrate (all of audience-concept-substrate.md, incl. the §7 prescription×channel table) plus the OCEAN trait knowledge.
        scope: the WHOLE audience-concept-substrate.md — §0 entry-point-flip thesis (audience+concept replaces the SEO-audit as the factory front door, SEO demoted to one R1/R7 channel input), ontology (§1) with each input's 7R-feed column, dependency graph (§2) AND its if→then consequence rules incl. the VOC-overrides-assumptions-everywhere law, pipeline (§3), conditional/branching rules (§4), per-element procedure (§5), harvest source map (§6), §7 7R×prescription×channel table, §8 locked decisions (incl. brand+audience OCEAN match/mismatch as a first-class signal), the RawDoc evidence schema and distillation tags that live EMBEDDED in the §9 build-plan section (data shapes only), §10 premium saturation posture + depth-floor table + saturation-loop — PLUS OCEAN lexicon/signals as knowledge.
        observed_symptom: The substrate is a pre-build concept doc and the OCEAN knowledge is trapped in TypeScript; the §0 thesis, §2 consequence rules, §7 channel table, §8 decisions, §9 evidence schema, and §10 posture risk being skipped as build-plan context.
        expected_behavior: A portable ontology doc defines every audience/concept input and its 7R feed, the §0 entry-point flip, the dependency graph + consequence rules + pipeline/branching/procedure, the §7 prescription×channel table, the brand/audience OCEAN match-mismatch signal, the RawDoc evidence schema, the saturation depth-floors, and the OCEAN trait lexicon + reproducible scoring.
        recommended_direction: Lift §0 + §§1–10 intact; sole owner of audience-concept-substrate.md. Extract the RawDoc shape and distillation tags from WITHIN the §9 build-plan section while leaving §9's TS-runtime/connectors/corpus-store/orchestrator layers behind as machinery. Transcribe the EN/DE/HR trait lexicon (preserving the Neuroticism = affect-words-only validity rule, not topic words — topic-fears route to the trust-ledger; N stays least-reliable) and the exact scoring rubric — MIN_HITS=3 → null-when-thin, score = round(clamp(50 + 50×(high−low)/total,0,100)), range half = round(clamp(35/sqrt(total),4,30)), range = [clamp(score−half,0,100), clamp(score+half,0,100)] — as data+method, dropping the TS.
        acceptance_criteria: The §0 thesis, every substrate input, the §2 consequence rules, the §7 channel map, §8 decisions, §9-embedded evidence schema, and §10 depth-floors are captured, and OCEAN scoring (threshold + score/half/range formulas + N-affect-only rule) is reproducible from the doc alone.
        constraints_and_exclusions: No harvest TS runtime, no connectors, no corpus-store/capability-registry/ocean implementation code — data shapes and rubrics only.
      - leaf_slug: journey-canon
        leaf_file: 03p-journey-canon.md
        execution_mode: parallel
        summary: Extract the canonical R0→R7 journey structure (the 17-phase sequence, scopes, checkpoints, dependency order, thesis, roadmap, operating laws) — NOT the substrate doc.
        scope: the 17-phase canonical order (r0-intake-brief → r0-harvest → r0-recon → r0-intel-sweep → r0-keywords → r0-substrate → r1-reach → r2-relevance-ia → r3-relatability → r4-resonance-manifesto → r4-resonance-identity → r5-relationship-nurture → r5-relationship-crm → r6-reliance → r7-reality-pr → r7-reality-audit → report-build); each stage's customer question; the category-default thesis; v1-linear / v2 (R4→R7 skip, R7→R1 flywheel) roadmap; the FIVE checkpoint positions (r0-substrate, r1-reach, r4-resonance-identity, r7-reality-audit, report-build); the FOUR scope-bearing phases (r3-relatability=relatability, r4-resonance-manifesto=resonance, r5-relationship-crm=relationship, r6-reliance=reliance); the operating laws (R0 runs autonomously after the client brief, first operator checkpoint is the resonance substrate; frame-before-inform — lead old→limbic, neocortex justifies); and the phase-input dependency order incl. report-build as the synthesis fan-in. Sources — blueprints/7r-journey.md, 7r-journey/phase-input-map.json, README. Does NOT read audience-concept-substrate.md.
        observed_symptom: The journey canon exists only as an engine-format blueprint of skill bindings plus scattered README fragments.
        expected_behavior: A portable canon doc states the 17-phase sequence, each stage's customer question, the five checkpoints and four scopes, the operating laws, and the dependency order (incl. report-build fan-in) as knowledge, not skill wiring; it cross-links to the §7 prescription×channel map owned by the substrate bundle (resolved at integration) rather than re-extracting it.
        recommended_direction: Re-express the blueprint phases and phase-input map as a methodology sequence; preserve the frame-before-inform spine (cross-linked to 01p); reference (do not duplicate) the substrate bundle's prescription×channel table.
        acceptance_criteria: The full 17-phase order, the four scopes, the five checkpoints (incl. report-build), the dependencies (incl. report-build fan-in), customer questions, thesis, roadmap, and operating laws are readable without the blueprint engine; the channel-map cross-reference points at the substrate bundle.
        constraints_and_exclusions: No skill-name bindings, no blueprint frontmatter, no handoff/checkpoint enforcement mechanics, and no re-extraction of the substrate doc.
      - leaf_slug: intel-method
        leaf_file: 04p-intel-method.md
        execution_mode: parallel
        summary: Extract the R0 intelligence method knowledge — brief intake through keyword opportunity — from the library guides AND the skill method bodies/kits.
        scope: brief-ingestion intake method (7 categories — business identity, offerings, audience, goals, constraints, differentiators, known assets — plus the "unknown — to gather in R0 intel" hypothesis-labeling rule); harvest-plan (SERP-map as strategic fallback + brain-layer tagging of winners + the saturation loop, the per-source depth-floor table, and the noveltyThreshold cutoff where <10% new docs stops a source class; depth-of-research is itself a trust signal); voc-mining + the Market-Voice (category-convention teardown) and Gaps (content/unanswered-questions/message/trust/whitespace) taxonomy that live in the SKILL.md body + kit; input-distillation (16 inputs, old→limbic→new priming with old+limbic primary, verbatim relatability-fuel designation, a one-line prescription-seed per input, and confidence-tagging of inferences); recon collection (serp-recon + recon-collect) tagged on FOUR axes — theme/intent/valence/brain-layer — with the valence taxonomy (pain·fear, desire·aspiration, trust·distrust, delight·pride) and the breadth-first-then-distill rule; intel-sources (direct vs. indirect indicator taxonomy + Ahrefs non-substitution doctrine); keyword-opportunity (fork-seeds downstream-propagation law + KD≠difficulty-to-you + lead-with-emotion read + the intent→brain-layer map + the opportunity-score = demand × winnability × brand-fit, winnability ≈ 100−KD tempered by DR, surfacing quick-wins = high volume × low KD × high fit).
        observed_symptom: R0 method knowledge is split across skill libraries, kit/quickref files, and wiring-heavy SKILL.md bodies, and several interpretive norms (saturation cutoff, valence taxonomy, intent→brain-layer map, prescription-seed rule) live only in the SKILL.md bodies/guides.
        expected_behavior: A portable intel-method doc captures brief intake, harvest-to-saturation with its depth-floors and novelty cutoff, VOC mining incl. market-voice/gaps, input distillation with its ordering + prescription-seed + confidence doctrine, recon with its four tagging axes and valence taxonomy, the capability/non-substitution reasoning, and keyword opportunity with its propagation law, intent map, and scoring formula.
        recommended_direction: Consolidate the R0 guides, kits, AND SKILL.md method bodies into one method doc, keeping procedures, rubrics, taxonomies, tables, and interpretive norms; drop inputs/produces/handoff wiring and the Ahrefs breaker/HALT exit-code mechanics (keep the non-substitution doctrine).
        acceptance_criteria: Each R0 method (incl. brief intake, harvest depth-floors + novelty cutoff, market-voice/gaps, recon valence taxonomy + four axes, distillation prescription-seed + confidence, non-substitution rule, fork-seeds propagation, intent→brain-layer map, opportunity-score formula) is reproducible from the doc; capability reasoning is described without the registry implementation.
        constraints_and_exclusions: No Ahrefs/GSC client code, no secret-env mechanics, no skill-execution lane or handoff frontmatter.
      - leaf_slug: execution-method
        leaf_file: 05p-execution-method.md
        execution_mode: parallel
        summary: Extract the R1–R7 per-stage execution method knowledge from the per-stage guides AND skill method bodies/kits.
        scope: reach-audit (R1) — the channel-map/keyword-universe/segments layer (reach-audit-guide) PLUS the technical-SEO audit checks and severity classification (crawling-indexation, international-seo/hreflang, mobile-indexing, on-page-elements, schema-structured-data, security-technical, site-architecture, severity-classification guides); message-architecture (R2) — the positioning statement with its mandatory "deliberately NOT" trade-off line and the VOC-traced message map, PLUS the IA structural method (scope detection LOCAL/NATIONAL/ECOMMERCE → PLB/SAB and B2B/B2C/D2C, pillar-spoke content-hub, pageType classification, URL-depth rules, geo-hierarchy); brand-voice/narrative (R3) — incl. the rule that R3/R4 web copy composes under the seo-conversion-blueprint (12 principles) reconciled with the humanizer via the humanizer-seo-reconciliation carve-outs (the canon humanizer-contract itself is target-owned, excluded); identity-system (R4); nurturing-flows + crm-model (R5/R6 by scope); pr-category + backlink-audit (R7) guides — engine-stripped, plus any interpretive norms that live only in the SKILL.md bodies.
        observed_symptom: Per-stage execution method is embedded in skill libraries and SKILL.md bodies bound to scopes and handoffs; some governance (e.g. write-content's compose-under-seo-conversion-blueprint + humanizer-seo-reconciliation obligation) lives only in the skill body, and the R1 technical-audit checks and R2 IA-structure method sit in sibling guides a naive extractor would miss.
        expected_behavior: A portable execution-method doc gives the method for each R1–R7 stage including the scope-selected variants (relationship/reliance, relatability/resonance), the R1 technical-audit discipline, the R2 IA-structure method, and the cross-doctrine copy obligation (seo-conversion-blueprint + humanizer-seo-reconciliation).
        recommended_direction: Capture each stage's method, scope variants, and body-level norms as knowledge keyed to the R it serves, dropping engine scope-routing; mine the R7 backlink SKILL body for nothing but its guide's knowledge (the rest is Ahrefs pipeline machinery).
        acceptance_criteria: Every R1–R7 stage has a reproducible method, its scope variants are described, the R1 technical-audit checks + severity classification and the R2 IA-structure method are captured, and the write-content → seo-conversion-blueprint + humanizer-seo-reconciliation obligation is preserved with the correct library names.
        constraints_and_exclusions: No handoff scope routing, no skill frontmatter, no deliverable-path wiring.
      - leaf_slug: craft-principles
        leaf_file: 06p-craft-principles.md
        execution_mode: parallel
        summary: Extract the copy/report craft doctrine (incl. the report synthesis & services doctrine) and the per-domain principles.
        scope: conversion-copy (the in-scope 7R digest of the Joanna-Wiebe/Copyhackers method; the underlying copywriting/joanna-wiebe-methodology.md is canon the target already owns, excluded), seo-conversion-manual (the report-copy variant), report-structure, usability-readability + the per-domain principles (arch, design, dev, intel, test, write) + the report-build method knowledge — specifically the deliverable→section synthesis map, the 17-section report spine/sequence (PAS arc, ordered old→limbic→new) and the trust-signal-placement-at-hesitation-points table, the `.foryou` plain-language-footer doctrine (every narrative section ends with a label + 2–4 everyday sentences + a bold action line, in report_language, adding explanation but changing no data), the services-catalog doctrine (four funnel stages Discover/Capture/Convert/Trust-return, the named service lines, the no-organic-SMM rule, the gap→offer derivation), the report-language rule (copy in report_language; VOC quotes stay in source tongue), the 17-section headline formula (tension/benefit/claim, ~6–12 words, never a bare category label), and the "7R Tamdoma Framework" method-branding requirement.
        observed_symptom: Craft rules and domain principles are delivered only by hook injection; the report-build guide mixes genuine synthesis/services/structure method with build machinery, risking over-stripping.
        expected_behavior: A portable craft-and-principles doc states the copy/report craft rules, the synthesis map, the 17-section spine + trust-placement table + .foryou footer, the services doctrine, the report-language and headline rules, and the per-domain philosophy.
        recommended_direction: Consolidate the craft libraries, the report-build method knowledge, and the six methodology principles into one doctrine doc; preserve the synthesis/structure/services/language/headline/.foryou rules as method, not machinery.
        acceptance_criteria: The craft rules, synthesis map, 17-section spine + trust-placement table + .foryou footer, services doctrine, report-language rule, headline formula, and the six per-domain principles are readable and applicable without the injection engine or the report-QA script.
        constraints_and_exclusions: Exclude the report-QA script and any office-extract/pricing-extraction code; exclude the canon copywriting/joanna-wiebe-methodology.md (target-owned); exclude principles-meta, principles-cast, principles-improve, and meta-* authoring knowledge (non-journey/machinery); no Tamdoma brand visual shell.
  - phase_folder: 02-coherence-integration
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    dependency_barrier: runs only after all 01-knowledge-extraction leaves are complete
    is_integration_phase: true
    leaves:
      - leaf_slug: coherence-pack
        leaf_file: 07s-coherence-pack.md
        execution_mode: sequential
        summary: Stitch the six bundles into one coherent portable methodology pack and audit the boundary.
        scope: master index/spine over all six bundles; cross-reference resolution; vocabulary consistency; machinery-exclusion audit.
        observed_symptom: Independently extracted bundles risk dangling cross-references, inconsistent terms, and leaked machinery.
        expected_behavior: One indexed methodology pack whose cross-references resolve (relatability→resonance, substrate→7R, macro↔micro), whose vocabulary is consistent, and which contains zero excluded machinery.
        recommended_direction: Build the index and spine, walk every cross-reference, normalize shared terms, and run a final exclusion audit against the out-of-scope list.
        acceptance_criteria: All cross-references resolve, terminology is consistent across bundles, and the exclusion audit finds no machinery; the pack reads as one methodology.
        constraints_and_exclusions: Integration only — does not re-extract source knowledge or introduce engine wiring.
```

## Acceptance Criteria

- A portable methodology knowledge pack exists that captures every in-scope knowledge item above, faithful to its source.
- The pack contains **no execution machinery**: no orchestrator/handoff/hook logic, no intel TS runtime, no skill frontmatter/wiring, no engine-format blueprint bindings, no brand visual shell, no meta authoring knowledge.
- Each knowledge bundle is independently verifiable against its source documents.
- The integrated pack coheres: cross-references resolve, vocabulary is consistent, and the macro (7R journey) ↔ micro (six-part page) self-similarity and the substrate→7R feed are preserved and stated.
- A different framework (e.g. `tamdoma-framework`) can build its own skills, blueprint runner, and hooks from the pack alone, without reading `7r-extract`'s machinery.

## Constraints And Exclusions

- Extraction only. This issue does **not** port the knowledge into `tamdoma-framework`, does not author that repo's skills/blueprint/hooks, and does not build any machinery. Those are downstream work, deliberately out of scope.
- No machinery is carried over (full exclusion list in `## Scope Of The Problem`).
- **Canon-craft boundary (target already owns).** The shared craft libraries `copywriting/joanna-wiebe-methodology.md`, `humanizer-contract/`, `humanizer-validator/`, `digital-pr-angles/`, `motion-vocabulary/`, `impeccable-design-contract/`, `html-artifact-fidelity.md`, `markdown-leak-walker/`, and `meta-slice/` are upstream Tamdoma canon that `tamdoma-framework` **already carries** in its own `_shared/libraries/` (verified by inspection); they are **excluded** from extraction even though 7R skills wire into them. The governing rule is: *extract the 7R-journey methodology plus the craft the deliverables depend on AND the target lacks (`conversion-copy.md`, `seo-conversion-manual.md`, `report-structure.md`, `usability-readability.md`); exclude craft the target already owns, and all machinery.* Canon origin alone does not decide membership — **target-ownership + journey-dependency** does (this is why `conversion-copy.md`, despite its canon origin, is in scope: the target does not carry it).
- **Non-journey production skills are out of scope.** The single `7r-journey.md` blueprint binds only the 17 R0–R7 skills; the wireframe / landing-wireframe / analytics-config / component / mockup / composition / draft-landing-copy / draft-pitch-copy / build-astro / content-quality / audit-deliverable skills and the PBN / cast / pitch families are not journey phases and the target already owns them, so their craft is **not** extracted. Only the journey-bound 17 skills' method bodies are in scope. The six in-scope principle domains are arch, design, dev, intel, test, write; `principles-cast`, `principles-improve`, and `principles-meta` are excluded as non-journey/machinery.
- The boundary between "knowledge" and "machinery" is itself a deliverable judgment: borderline carriers (OCEAN lexicon, blueprint sequence, SKILL.md method bodies) are mined for their *knowledge* and stripped of their *wiring*; the wiring is left behind.
- This is a feature-shaped extraction, not a runtime bug; the seed-report's symptom/contract framing describes a missing portability boundary, not a crash.

## Sanitized Evidence Summary

Across the codebase, durable methodology knowledge is only retrievable through engine-coupled carriers: persuasion and craft doctrine reach skills exclusively via prompt-injection at spawn time; per-stage method knowledge is interleaved with handoff/scope/produces wiring inside skill definitions; the audience+concept substrate is a pre-build concept artifact; OCEAN trait knowledge is embedded in runtime TypeScript; and the canonical R0→R7 journey is expressed as an engine-format sequence of skill bindings. No artifact represents the methodology independently of the engine, so the methodology cannot be reused by another framework without inheriting this one's machinery.

## Grounding Anchors

- REFERENCE.md
- README.md
- CLAUDE.md
- .claude/workflow/orchestrator.md
- .claude/skills/_shared/libraries/resonance-model.md
- .claude/skills/_shared/libraries/relatability-model.md
- .claude/skills/_shared/libraries/three-brain-blueprint.md
- .claude/skills/_shared/libraries/conversion-copy.md
- .claude/skills/_shared/libraries/seo-conversion-manual.md
- .claude/skills/_shared/libraries/report-structure.md
- .claude/skills/_shared/libraries/usability-readability.md
- concept/audience-concept-substrate.md
- .claude/skills/_shared/intel/harvest/ocean-lexicon.ts
- .claude/skills/_shared/intel/harvest/ocean-signals.ts
- .claude/workspaces/marketing/blueprints/7r-journey.md
- .claude/workspaces/marketing/7r-journey/phase-input-map.json
- .claude/skills/_principles/ (arch, design, dev, intel, test, write)
- .claude/skills/{intel-*,arch-*,design-*,write-*,dev-*,test-*}/libraries/*.md
- .claude/skills/{intel-*,arch-*,design-*,write-*,test-*}/SKILL.md and kit/quickref.md (method bodies + interpretive norms not in the library guides)
- .claude/skills/intel-ingest-brief/SKILL.md (brief-intake method; no library file)
- .claude/skills/dev-build-report/SKILL.md and libraries/report-build-guide.md (synthesis map, services catalog, language/headline/brand rules)
- .claude/skills/write-content/libraries/ (brand-voice-guide, seo-conversion-blueprint, humanizer-seo-reconciliation — the R3/R4 web-copy obligation)
- .claude/skills/test-audit-technical-seo/libraries/ (reach-audit + the technical-SEO check guides and severity-classification — R1)
- .claude/skills/arch-create-ia/libraries/ (message-architecture + the IA structural guides — R2)
- .claude/skills/intel-harvest/libraries/harvest-plan-guide.md and intel-recon/libraries/ (saturation depth-floors, novelty cutoff, recon valence taxonomy + four tagging axes)
- D:/Code/Tamdoma/tamdoma-framework/ (target repo — confirmed it already has its own engine: orchestrator, hooks, blueprint skills) and `.claude/skills/_shared/libraries/` (confirmed it already owns the canon craft libs — copywriting/joanna-wiebe, humanizer-*, digital-pr-angles, motion-vocabulary, impeccable-design-contract, html-artifact-fidelity, markdown-leak-walker, meta-slice — but NOT conversion-copy/seo-conversion-manual/report-structure/usability-readability)

## Doc/Code Tensions

- **OCEAN knowledge vs. code:** `ocean-lexicon.ts` / `ocean-signals.ts` carry genuine methodology knowledge (the trait lexicon and scoring rubric) inside a machinery file. Resolved term: the *lexicon + rubric* is knowledge (in scope); the *TS implementation* is machinery (excluded).
- **Blueprint vs. canon:** `7r-journey.md` is simultaneously the engine's run-order (machinery) and the canonical methodology sequence (knowledge). Resolved term: the *sequence/scopes/checkpoints/dependencies* are knowledge (in scope); the *skill bindings and frontmatter* are machinery (excluded).
- **SKILL.md duality:** each `SKILL.md` mixes method knowledge (in scope) with `inputs`/`produces`/`handoff` wiring (excluded). Resolved term: mine the body method, drop the contract frontmatter.
- **"Framework" terminology:** operator uses "framework" for the target repo and "blueprint" for the desired representation, while this repo calls itself the "factory/framework-template." Resolved term: here, *methodology knowledge pack* = the portable extraction; *machinery/engine* = orchestration runtime; the target `tamdoma-framework` supplies its own engine.
- **SKILL.md duality (extended):** several interpretive norms exist ONLY in `SKILL.md` method bodies or `kit/quickref.md`, not in the library guide a bundle would naively extract — e.g. the Ahrefs non-substitution rule (intel-sweep), KD≠difficulty-to-you and lead-with-emotion (intel-keywords), the old→limbic→new priming + verbatim relatability-fuel designation (intel-mine-voc), the Market-Voice/Gaps output taxonomy (intel-mine-voc kit), the brief-intake categories (intel-ingest-brief, no library), the report-language rule + headline formula + "7R Tamdoma Framework" branding (dev-build-report), and write-content's obligation to obey seo-conversion-manual. Resolved: each bundle's sources explicitly include the relevant SKILL.md method body and kit, engine-stripped — not just the library doc.
- **report-build-guide duality:** the guide mixes genuine method (deliverable→section synthesis map, services-catalog doctrine, language/headline/brand rules) with build machinery (the report-QA script, office-extract/pricing-extraction calls). Resolved: the synthesis/services/language/headline knowledge is in scope (06p); the QA script and extraction code are machinery (excluded).
- **OCEAN scoring reproducibility:** the "evidence-bounded scoring rubric" is only reproducible if the actual `MIN_HITS=3` threshold and the score/range formulas are transcribed, not just described qualitatively, and if the Neuroticism-affect-only validity rule is preserved as a design decision. Resolved: 02p must capture the threshold, the formulas, and the N-affect-only constraint.
- **substrate §7 ownership:** the §7 prescription×channel table physically lives inside `audience-concept-substrate.md` but is journey-level knowledge; an early draft claimed it for both 02p and 03p, violating files_disjoint. Resolved: 02p is the sole reader/owner of the whole substrate doc (incl. §7); 03p cross-references §7 at integration rather than re-extracting it.
- **Canon-craft vs. extract (the origin wrinkle):** several shared libraries (`copywriting/`, `humanizer-*`, `digital-pr-angles/`, `motion-vocabulary/`, `impeccable-design-contract/`, `html-artifact-fidelity`, `markdown-leak-walker/`, `meta-slice/`) are upstream Tamdoma canon that the target repo already owns, yet `conversion-copy.md` shares that same canon origin and *is* in scope. Resolved term: the boundary is not "canon origin = exclude." Extract craft the 7R deliverables depend on **that the target lacks** (`conversion-copy`, `seo-conversion-manual`, `report-structure`, `usability-readability`); exclude craft the target **already owns** and all machinery. Confirmed by inspection: `D:/Code/Tamdoma/tamdoma-framework/.claude/skills/_shared/libraries/` already contains every named canon lib but not those four 7R-dependent craft docs.
- **write-content copy obligation — library name:** the seed originally said R3/R4 narrative copy "obeys seo-conversion-manual." The live skill composes web copy under `seo-conversion-blueprint.md` (the 12-principle web manual) + the canon humanizer-contract, reconciled by `humanizer-seo-reconciliation.md`; `seo-conversion-manual.md` is the *report-copy* variant loaded by dev-build-report. Resolved: 05p names `seo-conversion-blueprint` + the `humanizer-seo-reconciliation` carve-outs for web copy (the canon humanizer-contract itself is target-owned, excluded); `seo-conversion-manual` stays 06p's report-copy obligation.
- **substrate §9 — schema vs. build-plan machinery:** §9 is titled "Build Plan — Harvest + VOC Engine (component #1)" and is predominantly machinery (TS-runtime layers, connectors, corpus-store, orchestrator); the RawDoc shape and distillation tags are two knowledge lines embedded inside it. Resolved: 02p extracts only those embedded data shapes; §9's runtime/connector/corpus-store/orchestrator layers are machinery, excluded — the leaf is worded so it cannot lift the whole of §9.
- None other observed.
```
