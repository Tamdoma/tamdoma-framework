# Scan — slice B (subroutines prep/research/seo/structure/conversion/finalize/targeted, libraries, scripts)

Candidate rows for write-content. Path root: `.claude/skills/write-content/`. Classes: `true` / `look-alike` / `unsure`. Provenance: same-file / cross-file / excluded-surface. Kind: contradiction / stale-fact / wrong-fact. All quotes verbatim, re-verified at the cited line.

## B1 — units_per_agent_per_round: 5 vs 8

- Side A: `subroutines/prep/extract-unit-specs.md:729` — `  units_per_agent_per_round: 5  # Context window safety limit` (same intent repeated :737 `units_per_agent_per_round = config.units_per_agent_per_round  # 5`).
- Side B: `subroutines/prep/extract-unit-specs.md:789` — `  units_per_agent_per_round: 8` (candidate file example); also `SKILL.md:175` — `    units_per_agent_per_round: 8  # Context window safety limit per round`; `kit/contracts.md:413` — `  units_per_agent_per_round: 8  # Context window safety limit`.
- Class: `true`. Provenance: same-file (primary pair inside extract-unit-specs.md) and cross-file (vs SKILL.md:175, kit/contracts.md:413).
- Kind: contradiction.
- Same situation: all four statements set the same config key, the context-window cap on units per agent per round for batching, applied at Step 8 of the same prep flow. (Outside code evidence exists: `.claude/skills/_shared/scripts/repairs-envelope.ts:42-50` defaults to 8 — evidence only, not an edit target.)

## B2 — total_batches formula: ceil(units/batch-size) vs min(units, parallel_max)

- Side A: `subroutines/prep/extract-unit-specs.md:740` — `total_batches = ceil(total_units / units_per_agent_per_round)` (8.2: "Batch count from units and batch size only (no pool-size cap)"); exercised example `subroutines/prep/extract-unit-specs.md:790` — `  total_batches: 7` for 50 units.
- Side B: `kit/contracts.md:416` — `  total_batches: number      # Computed: min(total_units, parallel_max)`; same formula `kit/contracts.md:366` and `subroutines/prep/init-manifest.md:79` — `  total_batches: [M]           # min(total_units, parallel_max)`.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: all sides define how total_batches is computed for the same _batch-assignments/manifest batching block. Divergent results for any total_units > parallel_max × batch size (50 units → A yields 7, B yields 5).

## B3 — Who writes unit statuses to the manifest

- Side A: `subroutines/prep/init-manifest.md:219` — `- Unit writers update manifest after completing each page`.
- Side B: `SKILL.md:351` — `- The writer never touches the manifest. After the round the orchestrator runs `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>`, which marks a unit complete when its page file exists and pending otherwise`.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: both assign the duty of writing per-unit status to manifest.yaml during unit execution. A cannot hold with B.

## B4 — Unit writer reads the manifest: required vs zero calls

- Side A: `kit/contracts.md:36` — `| Run manifest | Status tracking | Yes |` (Allowed Reads table: manifest read required).
- Side B: `kit/contracts.md:235` — `| (manifest) | 0 | Orchestrator syncs from disk after the round |` (Tool-Use Budget: zero manifest calls); reinforces SKILL.md:351 writer never touches manifest.
- Class: `true`. Provenance: same-file.
- Kind: contradiction.
- Same situation: both describe the unit-execution tool-call contract for the manifest file in the same contract document.

## B5 — Manifest status transitions vs sync behavior and reachability

- Side A: `kit/contracts.md:380-385` — status transitions table: `pending | in_progress | Unit writer starts`, `in_progress | complete | Unit writer succeeds`, `in_progress | failed | Unit writer fails`, `failed | in_progress | Retry attempt`.
- Side B: `subroutines/finalize/sync-manifest.md:40` — `The script resolves the output directory from the manifest's `output_dir:` key (falling back to the manifest directory), sets each unit's `status:` to `complete` when its `<output_dir>/<path>` file exists and `pending` otherwise`. The script performs pending→complete and failed→pending, neither in the table; and the table's writer-driven transitions presuppose a writer that touches the manifest (see B3/B4).
- Class: `unsure`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: both enumerate which status changes may occur on a manifest unit during execution. Unsure because the table's actor scope ("unit writer") may intentionally exclude orchestrator-driven sync transitions; if the table is exhaustive it is violated.

## B6 — Buying-guide output directory: guide-pages vs buying-guides

- Side A: `SKILL.md:426` — `|-- guide-pages/[slug].md      # E-commerce` (Output Structure).
- Side B: `SKILL.md:235` — units/buying-guide writes `[output_path]/buying-guides/[unit_id].md`; `kit/contracts.md:642` — `├── buying-guides/[slug].md        # Ecommerce`; `subroutines/prep/init-manifest.md:134` — `- `[output_path]/buying-guides/``; extract-unit-specs.md:623 `buying-guides/`.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: all state the directory that receives written buying-guide pages under [output_path]. Also incompatible with SKILL.md:185 `output_path_pattern` `[content-type]-pages/[slug].md` under any reading (chosen side lacks the -pages suffix).

## B7 — Commerce-functional output directory: functional-pages vs commerce-functional

- Side A: `SKILL.md:428` — `|-- functional-pages/[slug].md # E-commerce`.
- Side B: `SKILL.md:238` — units/commerce-functional writes `[output_path]/commerce-functional/[unit_id].md`; `kit/contracts.md:644` — `└── commerce-functional/[slug].md  # Ecommerce`; `subroutines/prep/init-manifest.md:136` — `- `[output_path]/commerce-functional/``.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: all state the directory receiving commerce-functional pages. Same -pages pattern mismatch as B6.

## B8 — core-pricing output directory: core-pages vs pricing-pages

- Side A: `SKILL.md:243` — units/core-pricing `Page file at `[output_path]/core-pages/pricing.md` - Updated manifest entry`.
- Side B: `kit/contracts.md:639` — `├── pricing-pages/[slug].md        # National`; `subroutines/prep/init-manifest.md:129` — `- `[output_path]/pricing-pages/`` (National scope dirs); `subroutines/prep/extract-unit-specs.md:623` — `pricing-pages/` for `core-pricing`.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: all state where the pricing page file lands under [output_path]. SKILL.md:415-430 Output Structure names no pricing dir (core-pages is listed "All scopes", which could host pricing per side A).

## B9 — Unit spec seo.keywords shape: flat array vs primary/secondary object

- Side A: `kit/contracts.md:74` — `    keywords: [string]       # Target keywords` (Required Unit Spec Fields, all unit types).
- Side B: `subroutines/prep/extract-unit-specs.md:300-302` — `    keywords:
      primary: "[primary keyword]"
      secondary: ["[kw1]", "[kw2]"]` (identical shape at :393-395 and :505-507 in all three spec templates).
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: both define the type of the same field inputs.seo.keywords in the unit spec every unit writer consumes.

## B10 — legal-page requires inputs.business.name vs national/ecommerce templates emit only brand.*

- Side A: `kit/contracts.md:209` — `Required inputs: `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date`.` under "For `unit_type: legal-page` (All scopes)".
- Side B: `subroutines/prep/extract-unit-specs.md:386,468` — national and ecommerce spec templates carry `brand:` `    name: "[Brand Name]"` with no `business:` block; :597 says all three scope templates get the legal fields added to the same shape.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: a legal-page unit in a national or ecommerce project is generated by the B template and must satisfy the A contract. The spec cannot carry both contract-satisfying business.name and template-only brand.name without contradicting one side.

## B11 — _batch-assignments.yaml written directly in prep vs candidate-then-publish flow

- Side A: `kit/contracts.md:400-401` — ``_batch-assignments.yaml` is written once during the prep phase and is read-only during execution.` and :435 — `3. **Write _batch-assignments.yaml** with all assignments computed` (Batch Assignment Algorithm).
- Side B: `subroutines/prep/extract-unit-specs.md:784` — `prep/init-manifest` runs the `batch-lane.ts fit` check ... and publishes it as `_batch-assignments.yaml` only when every batch passes` (writes `_batch-assignments.candidate.yaml` at :773); `subroutines/prep/init-manifest.md:154-156` — rename candidate to `_batch-assignments.yaml` on fit pass; on refusals the candidate is rewritten or removed.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: both describe the step that produces the batch-assignments file during prep. A writes the canonical filename directly and forbids later prep-phase mutation; B stages a candidate, conditionally rewrites it, and publishes it under the canonical name only after a gate.

## B12 — sections list values: kebab-case wireframe IDs vs Title-Case labels

- Side A: `subroutines/prep/extract-unit-specs.md:166` — `sections = wireframe_file.parse_sections_list()  # Ordered list of kebab-case IDs` (Step 2.6: wireframes are "the SINGLE authoritative source for section names and order", :162).
- Side B: `subroutines/prep/extract-unit-specs.md:332-336` — spec template shows `  sections:
    - "Hero Section"
    - "Service Intro Section"
    - "Process Section"
    - "Benefits Section"` (Title-Case prose labels; same style at :418-420, :518-520).
- Class: `unsure`. Provenance: same-file.
- Kind: contradiction.
- Same situation: both describe the value written into inputs.sections of generated specs. Unsure because template literals may be illustrative placeholders rather than the emitted value shape; the kebab-case claim is explicit, the labels are examples.

## B13 — Humanizer rules cited by number vs contract's named rule_ids

- Side A: `libraries/humanizer-seo-reconciliation.md` — :17 "Humanizer rule 10", :23 "Humanizer rules 1 and 7", :29 "Humanizer rule 28", :35 "Humanizer rule 8", :41 "Humanizer rule 26", :47 "Humanizer rule 14". File declares it "binds `humanizer-contract@2.5.1`" (:3).
- Side B (current outside fact): `.claude/skills/_shared/libraries/humanizer-contract/INDEX.md:5-17` — the bound contract's rule table is keyed by string `rule_id` (chatbot-artifacts, knowledge-cutoff, em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells, filler-substitutions, voice-and-rhythm); 11 rules, no numbering.
- Class: `true`. Provenance: cross-file (outside side is evidence only — file is outside the skill).
- Kind: wrong-fact.
- Same situation: both name the rule set of the same bound contract. Even under sequential numbering of the table, the cited numbers mis-map (position 10 = filler-substitutions, not "rule-of-three" phrasing; 14 = hedging-position overrun — there is no 14th rule; 26 and 28 do not exist).

## B14 — Principle 8 name: Definition Nugget vs Citation Nugget

- Side A: `SKILL.md:367` — `8. Definition Nugget`; `libraries/seo-conversion-blueprint.md:249` — `## 8. Definition Nugget (For AI Overviews)`.
- Side B: `kit/contracts.md:489` — `| 8. Citation Nugget | "[Quoted example]" |` (required SEO evidence table); `subroutines/seo/blueprint-application.md:32` — `| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |`; `SKILL.md:486` — `citation nuggets on every H2`.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: all sides name principle 8 of the same 12-principle blueprint as it appears in the mandatory evidence table and principle lists.

## B15 — CTA location requirement: unconditional vs local-only

- Side A: `subroutines/conversion/cta-vectorization.md:17` — `| `location` | string | Yes | Primary location for this page |` and :81 — `- [ ] All CTAs include location reference`; invoked "for every CTA in the content" (:9).
- Side B: `kit/contracts.md:537` — `- MUST include location keyword for local pages` (scoped to local only, with separate national/ecommerce requirements at :539-540).
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: the subroutine runs for every CTA on every page type; on a national or ecommerce page side A demands a location input and a location reference that side B does not require and may not exist.

## B16 — Route order places page-section-intelligence after research it feeds

- Side A: `SKILL.md:200` — `  default: [prep/extract-unit-specs, prep/init-manifest, research/competitor-analysis, research/entity-extraction, research/page-section-intelligence, seo/blueprint-application, structure/paragraph-validation, conversion/cta-vectorization]` — page-section-intelligence is fifth, executed after extract-unit-specs.
- Side B: `SKILL.md:322-324` — Step 0.7 page-section-intelligence runs before Input Validation (Step 1); `subroutines/research/page-section-intelligence.md:57` — `Invoke during Step 0.7 of write-content, after Business Data Discovery (Step 0.5) and before Input Validation (Step 1).`; extract-unit-specs consumes its output via optional input `content_research_path` (:31-32).
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: both fix the position of the same subroutine in the default/whole-skill execution order relative to extract-unit-specs and input validation. Under the declared order, content_research_path can never be populated when specs are generated.

## B17 — Stale step numbers: four "Invoke during Step N" cites that no longer exist

- Side A: `subroutines/research/competitor-analysis.md:9` — `Invoke during Step 4 of write-content`; `subroutines/research/entity-extraction.md:55` — `Invoke during Steps 5-6 of write-content`; `subroutines/seo/blueprint-application.md:9` — `Invoke during Step 7 of write-content`; `subroutines/conversion/cta-vectorization.md:9` — `Invoke during Step 8 of write-content`. Same text is echoed into the SKILL.md catalog (:223, :227-228, :230).
- Side B: `SKILL.md:296-390` — the current Process section numbers only Step 0, 0.5, 0.7, 1-5; Step 4 is now "Apply Draft-Time Writing Contracts" and Steps 5-8 do not exist.
- Class: `true`. Provenance: cross-file.
- Kind: contradiction (both sides are live in-skill text; the subroutine asserts a position the current numbered process does not offer).
- Same situation: each cite claims the same subroutine's dispatch point inside the same skill's process. Step 4 exists but denotes a different phase; 5-8 exist not at all.

## B18 — "Press-release units" do not exist in the unit model

- Side A: `SKILL.md:341` — `- Press-release units also load `libraries/press-release/INDEX.md``; frontmatter `libraries.optional: - libraries/press-release/INDEX.md` (:134).
- Side B (current in-skill fact): `kit/contracts.md:370` — unit_type enum has no press-release type; the Subroutines catalog lists no units/press-* entry (SKILL.md:235-250); no context_loading target loads press-release/INDEX.md for any unit (SKILL.md:141-167).
- Class: `true`. Provenance: same-file.
- Kind: stale-fact.
- Same situation: the sentence asserts a unit class that loads the library; no unit_type, subroutine, or context_loading target in the same file can instantiate it. (Library file itself exists and is kept per D8; only the "units load it" claim is stale.)

## B19 — business_data_path required for all units vs mandatory only for 8 content types

- Side A: `subroutines/prep/extract-unit-specs.md:13-14` — `business_data_path` is a required input (unconditional), restated :69.
- Side B: `SKILL.md:312` — `For in-scope content types (`homepage`, `about`, `service-page`, `location-page`, `solution-page`, `industry-page`, `case-study-page`, `resource-page`), `business_data_path` is mandatory.` — implying non-mandatory for the remaining unit types (contact, legal-page, core-pricing, ecommerce types).
- Class: `true`. Provenance: cross-file.
- Kind: contradiction.
- Same situation: for a unit whose type is outside the B list (e.g., legal-page, product-page), A requires the input and B does not; the prep step cannot both halt for it missing and accept its absence.

## B20 — entity-extraction frontmatter inputs vs body inputs

- Side A: `subroutines/research/entity-extraction.md:6-14` — frontmatter required: output_path, ia_path, wireframes_path (plus shared optional keys).
- Side B: `subroutines/research/entity-extraction.md:61-64` — body input table: `locations` (required), `services` (required), `user_files_path` (optional); none of the frontmatter-required trio appears.
- Class: `unsure`. Provenance: same-file.
- Kind: contradiction.
- Same situation: both blocks declare what inputs this subroutine requires. Unsure because no confirmed consumer reads subroutine frontmatter inputs (inject-context/context-build consume routes and context_loading only; the shape scanner validates field shape, not body agreement).

## B21 — page-section-intelligence frontmatter inputs vs body inputs

- Side A: `subroutines/research/page-section-intelligence.md:6-14` — frontmatter required: output_path, ia_path, wireframes_path.
- Side B: `subroutines/research/page-section-intelligence.md:61-70` — body requires business_type, page_types, ia_pages; none of the frontmatter-required trio appears in the body table.
- Class: `unsure`. Provenance: same-file.
- Kind: contradiction.
- Same situation: same as B20 — two declarations of the required input set for the same subroutine, no confirmed frontmatter consumer found.

## B22 — missing-sections/violations frontmatter vs body and catalog inputs

- Side A: `subroutines/targeted/missing-sections.md:6-20` and `subroutines/targeted/violations.md:6-20` — frontmatter requires output_path, ia_path, wireframes_path, path, spec_path.
- Side B: same files' bodies (:50-55) operate on `path`, `spec_path`, `output_path`, `repair` — `repair` is absent from frontmatter and ia_path/wireframes_path are unused; SKILL.md:233-234 catalog lists `path, spec_path, output_path, repair`.
- Class: `unsure`. Provenance: same-file (catalog mirror is cross-file).
- Kind: contradiction.
- Same situation: two declarations of each repair subroutine's input contract. Unsure on the same no-confirmed-consumer ground as B20/B21.

## B23 — Manifest schema omissions and the output_dir key

- Side A: `kit/contracts.md:355-377` — Manifest Schema lists top-level fields project, created, skill, status, total_units, updated, batching; unit entry fields unit_id, unit_type, path, route, status, batch_id, batch_sequence.
- Side B: `subroutines/prep/init-manifest.md:66` — `blueprint: "[blueprint name from handoff.blueprint]"` (validated required at :206); unit entries carry `spec_path` (:83) and `title` (:85); `subroutines/finalize/sync-manifest.md:40` — script "resolves the output directory from the manifest's `output_dir:` key", a key neither schema nor init-manifest writes.
- Class: `unsure`. Provenance: cross-file.
- Kind: stale-fact / contradiction (schema drift).
- Same situation: one document defines the manifest schema, others emit or consume fields the schema does not name. Unsure because the schema does not declare itself closed — extra fields may be tolerated extensions rather than violations.

## B24 — business_type enum vs source vocabulary

- Side A: `SKILL.md:33-35` — `values: [PLB, SAB, B2B, B2C, ECOMMERCE]` for input business_type.
- Side B: `subroutines/prep/extract-unit-specs.md:119-126` — source business types read include B2B2C, D2C, marketplace, B2B Commerce ("Business type (B2B/B2C/B2B2C/D2C)", "Store model (B2C/DTC/Marketplace/B2B Commerce)").
- Class: `look-alike`. Provenance: cross-file.
- Kind: contradiction (apparent only).
- Same situation: both lists name business types, but they apply to different surfaces — A is the handoff enum for the skill's input; B enumerates raw values that may appear in business data files before mapping onto the enum. A mapping layer could exist; no rule forces the vocabularies to coincide.

## B25 — Re-anchor cadence: every 3 sentences vs after 3+ emotional sentences

- Side A: `subroutines/seo/blueprint-application.md:29` — `Re-anchor to brand every 3 sentences using Synonym Ladder`; `SKILL.md:484` — `brand re-anchoring every 3 sentences`.
- Side B: `libraries/seo-conversion-blueprint.md:189` — `After any emotional sequence of 3+ sentences using pronouns, RESET to a `Hard Anchor` immediately.` (conditional trigger, not a fixed cadence).
- Class: `look-alike`. Provenance: cross-file.
- Kind: contradiction (apparent only).
- Same situation: both govern brand anchoring rhythm, but A states a stricter superset — satisfying "every 3 sentences" also satisfies B's conditional reset, and A never prohibits B. They are compatible with A as the stronger local restatement.

## B26 — IA Page Type mapping vocabulary vs IA TYPE enum (excluded surface)

- Side A: `subroutines/prep/extract-unit-specs.md:603-620` — "IA Page Type" column carries values like `homepage`, `service-*`, `location-*`, `privacy, terms`, `pricing` mapped to unit_types.
- Side B (outside fact, evidence only): `.claude/skills/arch-create-ia/kit/architecture-template-physical-location-business.md:24-28` — IA TYPE enum is HOME / CUSTOM / SECONDARY; `contracts.md:159` "Every page has exactly five columns: Name | URL | TYPE | pageType | Keyword". Rows like "service-*" are not TYPE values; under TYPE alone about and pricing collapse into CUSTOM/SECONDARY.
- Class: `unsure`. Provenance: `excluded-surface` (mapping table owned by sibling leaf pagetype-forms; K4 5a records this is the known "TYPE alone is not enough" defect).
- Kind: contradiction.
- Same situation: the column claims to be the IA-side page type used to map pages to unit subroutines; it does not match the IA deliverable's TYPE vocabulary. Recorded for the merge; no classification commitment here.

## B27 — Local-business trigger page-type tokens (excluded surface)

- Side A: `subroutines/prep/extract-unit-specs.md:198` — trigger requires `the IA carries homepage plus `service-detail` or `industry-detail` pages`.
- Side B: `subroutines/prep/extract-unit-specs.md:603-620` — the mapping vocabulary this file uses is `service-*` / `industry-*` / `homepage`; "service-detail"/"industry-detail" are the design-components/IA pageType tokens, not the write-content mapping tokens.
- Class: `unsure`. Provenance: `excluded-surface` (trigger block owned by sibling leaf local-coverage-trigger).
- Kind: contradiction.
- Same situation: the trigger's page-type tokens must match whatever the IA provides; whether "service-detail" is a valid IA page-type token or a stale vocabulary is decided with the pagetype-forms mapping, not here.

## Non-candidates checked and dropped

- `competitor-content-metrics.js` output `summary.avgWordCount` (:109-116) matches competitor-analysis.md:56 — consistent.
- `section-shape-contract.ts` maps markdown table → `card-grid` (:54-58) — contracts.md:338 consistent.
- `sync-manifest` and `init-manifest` commands match real `batch-lane.ts` subcommands `fit`/`sync` (:8-9) — consistent.
- contracts.md:235 "(manifest) 0" vs SKILL.md:351 — counted inside B4/B3, not double-counted.
- Paragraph-validation "medium 16-20 / long 21+" aligns with blueprint 21+ long-sentence trigger — consistent.
- `output_path_pattern` `[content-type]-pages` mismatch is folded into B6/B7 evidence rather than a separate row (the concrete dir names are the real sides).
- Fallback-range and default-value claims (C-R6..C-R9, C-P4) have no competing side in-skill; recorded as claims only.
