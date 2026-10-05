# Claims — slice B (subroutines prep/research/seo/structure/conversion/finalize/targeted, libraries, scripts)

Normalized checkable propositions from the assigned files plus the two shared-context files (SKILL.md, kit/contracts.md). Path root: `.claude/skills/write-content/` (worktree write-content-contradictions-u2). One claim = one line: id | proposition | file:line | claimed value.

## SKILL.md (shared context)

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-S1 | business_type enum | SKILL.md:33-35 | PLB, SAB, B2B, B2C, ECOMMERCE |
| C-S2 | business_scope enum | SKILL.md:38-40 | LOCAL, NATIONAL, ECOMMERCE |
| C-S3 | unit_execution.batching.units_per_agent_per_round | SKILL.md:175 | 8 ("Context window safety limit per round") |
| C-S4 | parallel_max | SKILL.md:183 | 5 |
| C-S5 | output_path_pattern | SKILL.md:185 | `[content-type]-pages/[slug].md` |
| C-S6 | Recommended wave size | SKILL.md:198 | 5 pages per wave |
| C-S7 | default route order | SKILL.md:200 | extract-unit-specs, init-manifest, competitor-analysis, entity-extraction, page-section-intelligence, blueprint-application, paragraph-validation, cta-vectorization |
| C-S8 | prep route | SKILL.md:201 | extract-unit-specs, init-manifest |
| C-S9 | finalize route | SKILL.md:202 | finalize/sync-manifest |
| C-S10 | targeted route | SKILL.md:203 | apply-change, missing-sections, violations |
| C-S11 | cta-vectorization invoked "during Step 8" | SKILL.md:223 | Step 8 (does not exist in Process) |
| C-S12 | competitor-analysis invoked "during Step 4" | SKILL.md:227 | Step 4 (Process Step 4 is draft-time contracts) |
| C-S13 | entity-extraction invoked "during Steps 5-6" | SKILL.md:228 | Steps 5-6 (do not exist in Process) |
| C-S14 | page-section-intelligence invoked "during Step 0.7" | SKILL.md:229 | Step 0.7 |
| C-S15 | blueprint-application invoked "during Step 7" | SKILL.md:230 | Step 7 (does not exist in Process) |
| C-S16 | units/buying-guide output path | SKILL.md:235 | `[output_path]/buying-guides/[unit_id].md` |
| C-S17 | units/commerce-functional output path | SKILL.md:238 | `[output_path]/commerce-functional/[unit_id].md` |
| C-S18 | units/core-pricing output path | SKILL.md:243 | `[output_path]/core-pages/pricing.md` |
| C-S19 | Scaling line | SKILL.md:277 | Max Concurrent 5; Threshold 10+ pages mandatory parallel |
| C-S20 | Step 0.5 scope list for mandatory business_data_path | SKILL.md:312 | homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page |
| C-S21 | Mandatory discovery categories | SKILL.md:316 | business, team (HALT MISSING_BUSINESS_DATA) |
| C-S22 | Step 0.7 runs page-section-intelligence before Input Validation | SKILL.md:322-324 | Step 0.7 precedes Step 1 |
| C-S23 | Press-release units load press-release INDEX | SKILL.md:341 | press-release units exist and load libraries/press-release/INDEX.md |
| C-S24 | Writer never touches manifest | SKILL.md:351 | orchestrator runs batch-lane.ts sync after round |
| C-S25 | SEO principle 8 name | SKILL.md:367 | Definition Nugget |
| C-S26 | Output structure dirs | SKILL.md:415-430 | service-pages, location-pages, solution-pages, industry-pages, resource-pages, case-study-pages, product-pages, category-pages, guide-pages, comparison-pages, functional-pages, core-pages, legal-pages |
| C-S27 | Density-capped rule list | SKILL.md:477 | em-dash, banned-words, formulaic-sentences, promotional-tone, vague-attribution, hedging, formatting-tells (7 rules) |
| C-S28 | Brand re-anchoring cadence | SKILL.md:484 | every 3 sentences |
| C-S29 | Location in first 100 words | SKILL.md:484 | 100 words |
| C-S30 | HALT codes in Process | SKILL.md:298-306,312-316 | MISSING_INPUT, INVALID_HANDOFF, MISSING_BUSINESS_DATA |

## kit/contracts.md (shared context)

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-C1 | Run manifest read required | kit/contracts.md:36 | Yes (Allowed Reads) |
| C-C2 | seo.keywords shape | kit/contracts.md:74 | `keywords: [string]` flat array |
| C-C3 | sections field | kit/contracts.md:83 | `[string] | null`, null for core-homepage |
| C-C4 | legal-page required inputs | kit/contracts.md:209 | seo.title, business.name, business_address, contact_email, effective_date (all scopes) |
| C-C5 | (manifest) budget | kit/contracts.md:235 | 0 calls; orchestrator syncs from disk after round |
| C-C6 | Baseline/target tool calls | kit/contracts.md:237-238 | Baseline 3; Target total 6-8 |
| C-C7 | Manifest schema top-level fields | kit/contracts.md:356-366 | project, created, skill, status, total_units, updated, batching (no blueprint) |
| C-C8 | Manifest unit entry fields | kit/contracts.md:369-376 | unit_id, unit_type, path, route, status, batch_id, batch_sequence (no spec_path/title) |
| C-C9 | batching.total_batches formula | kit/contracts.md:366 | min(total_units, parallel_max) |
| C-C10 | unit_type enum | kit/contracts.md:370 | 16 values; includes commerce-functional; no press-release type |
| C-C11 | Status transitions | kit/contracts.md:380-385 | pending→in_progress, in_progress→complete, in_progress→failed, failed→in_progress |
| C-C12 | batch-assignments written once during prep | kit/contracts.md:400-401 | written once during prep; read-only during execution |
| C-C13 | batch-assignments config.units_per_agent_per_round | kit/contracts.md:413 | 8 |
| C-C14 | batch-assignments total_batches formula | kit/contracts.md:416 | min(total_units, parallel_max) |
| C-C15 | Batch algorithm writes canonical file | kit/contracts.md:434-436 | "Write _batch-assignments.yaml" |
| C-C16 | Paragraph hard limits | kit/contracts.md:453-455 | 45 words, max 1 long sentence, max 3 sentences |
| C-C17 | SEO evidence table principle 8 name | kit/contracts.md:489 | Citation Nugget |
| C-C18 | CTA requirements | kit/contracts.md:536-540 | location keyword only for local pages; brand name for homepage; national value-prop; ecommerce trust signal SHOULD |
| C-C19 | Local scope content requirements | kit/contracts.md:591-594 | location in first 100 words; ≥2 internal links |
| C-C20 | National scope requirements | kit/contracts.md:597-600 | ≥2 internal links; ≥2 measurable metrics (case studies); pillar-spoke linking |
| C-C21 | E-commerce requirements | kit/contracts.md:603-607 | ≥3 product specs; ≥3 product-page links in buying guides |
| C-C22 | Output dirs (File Naming Contract) | kit/contracts.md:630-645 | core-pages, legal-pages, service-pages, location-pages, solution-pages, industry-pages, resource-pages, case-study-pages, pricing-pages, product-pages, category-pages, buying-guides, comparison-pages, commerce-functional |
| C-C23 | Render-ready forbidden prefixes seed | kit/contracts.md:247 | Local anchor:, Internal anchor:, Anchor:, TODO:, Note to editor: |
| C-C24 | Slug rules | kit/contracts.md:649-652 | lowercase, hyphens, no special chars, match route slug |
| C-C25 | shape_kind map | kit/contracts.md:333-341 | bullets, cards, qa-pairs, quote-attribution, card-grid (table), paragraphs, process-steps |

## subroutines/prep/extract-unit-specs.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-E1 | required inputs | :9-24 | ia_path, business_data_path, spec_output_path, output_path, meta_mapping_path, wireframes_path |
| C-E2 | business_data_path required unconditionally | :13, :69 | required input for all scopes |
| C-E3 | missing wireframes_path halts | :170 | HALT MISSING_INPUT: wireframes_path |
| C-E4 | missing team/overview.md halts | :133 | HALT MISSING_BUSINESS_DATA: team |
| C-E5 | CANONICAL_SOURCE_VIOLATION trigger | :185-190 | structured inputs.* fields duplicating IA entity sets |
| C-E6 | Local-business trigger | :198 | business.type PLB/SAB AND industry plumbing/hvac/electrical/roofing AND IA carries homepage plus service-detail or industry-detail pages |
| C-E7 | RENDER_READY_SOURCE_VIOLATION unit types | :232-235 | service-page, location-page, solution-page, industry-page, product-page, category-page, core-pricing, buying-guide, comparison-page, case-study-page |
| C-E8 | legal source path | :269-275 | `<business_data_path>/legal/<unit_id>.md`; chomping |, |-, |+ by trailing newlines |
| C-E9 | spec seo.keywords shape | :300-302 | `keywords: {primary, secondary}` object |
| C-E10 | national/ecommerce brand block | :399, :511 | inputs.brand.name/usps (not business.*) |
| C-E11 | spec sections list style | :332-336, :418-420, :518-520 | Title-Case labels ("Hero Section", "Solution Overview Section", "Product Title") |
| C-E12 | sections field null convention | :599 | fields set null with a note when data missing |
| C-E13 | IA Page Type → unit_type map | :603-620 | 17 mapping rows |
| C-E14 | canonical output dir for core-pricing | :623 | pricing-pages/ |
| C-E15 | Step 8.1 declared default | :727-729 | parallel_max 5; units_per_agent_per_round 5 |
| C-E16 | Step 8.2 batch formulas | :739-743 | total_batches = ceil(total_units / units_per_agent_per_round); units_per_batch = ceil(total_units / total_batches) |
| C-E17 | batch_id/sequence | :756-759 | batch_id 1-based; batch_sequence 0-based |
| C-E18 | candidate file name | :773-784 | _batch-assignments.candidate.yaml, published as _batch-assignments.yaml by init-manifest after fit |
| C-E19 | candidate example values | :788-801 | parallel_max 5; units_per_agent_per_round 8; total_units 50; total_batches 7; 8 units per batch |
| C-E20 | 8.6 manifest batching example | :824-826 | parallel_max 5, total_batches 7 |
| C-E21 | 8.7 summary example | :839-848 | 7 batches, ~8 units per batch, batch 7 = 2 units |
| C-E22 | Step 6.5 depth-gap field sets | :652-662 | per-type depth fields table |
| C-E23 | Step 6.5 gap classification | :665-666 | null→info; []/empty/blank→warning |

## subroutines/prep/init-manifest.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-I1 | required inputs | :9-22 | spec_path, output_path, project, batch_assignments_path |
| C-I2 | batch_assignments_path points at candidate | :21, 49 | _batch-assignments.candidate.yaml |
| C-I3 | glob exclusions | :57 | excludes internal-links.yaml, _batch-assignments.yaml, _batch-assignments.candidate.yaml |
| C-I4 | manifest has top-level blueprint key | :66 | blueprint: from handoff.blueprint |
| C-I5 | manifest unit entry extras | :83-85 | spec_path (repo-rooted), title |
| C-I6 | manifest batching comment | :78-79 | parallel_max 5; total_batches = min(total_units, parallel_max) |
| C-I7 | national output dirs | :124-129 | solution-pages, industry-pages, resource-pages, case-study-pages, pricing-pages |
| C-I8 | ecommerce output dirs | :132-136 | product-pages, category-pages, buying-guides, comparison-pages, commerce-functional |
| C-I9 | batch-lane fit command | :152 | `bun .claude/skills/_shared/scripts/batch-lane.ts fit [manifest] [candidate] write-batch` |
| C-I10 | fit exit-0 action | :154 | rename candidate to _batch-assignments.yaml; published file immutable |
| C-I11 | context-over-limit action | :155 | split batch, rewrite candidate, refresh manifest, re-run fit |
| C-I12 | other refusal action | :156 | remove candidate, keep existing _batch-assignments.yaml |
| C-I13 | validation requires blueprint key | :206 | manifest must have top-level blueprint: |
| C-I14 | "Unit writers update manifest" note | :219 | writers update manifest after each page |

## subroutines/research/competitor-analysis.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-R1 | invoke point | :9 | Step 4 of write-content |
| C-R2 | inputs | :13-19 | pages_to_write, locations (req); services, keywords, competitor_urls (opt) |
| C-R3 | competitor count | :46 | 3-5 organic results |
| C-R4 | script invocation | :51 | `bun .claude/skills/write-content/scripts/competitor-content-metrics.js --urls ...` |
| C-R5 | output key consumed | :56 | summary.avgWordCount → target_word_count |
| C-R6 | local fallback ranges | :64-71 | homepage 900-1400; service 800-1300; location 800-1300; about 600-1000; contact 350-700 |
| C-R7 | national fallback ranges | :74-83 | homepage 1000-1600; solution 1200-2000; industry 1000-1600; resource pillar 2000-4000; spoke 800-1500; case-study 800-1200; pricing 600-1000; about 800-1200 |
| C-R8 | ecommerce fallback ranges | :87-94 | homepage 800-1200; product 300-800; category 150-400; buying-guide 1500-3000; comparison 1200-2500; functional 100-300 |
| C-R9 | token-word conversion | :96 | 1000 tokens ≈ 750 words |
| C-R10 | output shape | :102-109 | word_count_targets + source: competitor_analysis \| fallback |

## subroutines/research/entity-extraction.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-X1 | frontmatter required inputs | :6-14 | output_path, ia_path, wireframes_path |
| C-X2 | body required inputs | :61-64 | locations, services (user_files_path optional) |
| C-X3 | invoke point | :55 | Steps 5-6 of write-content |
| C-X4 | business_type enum | :19-25 | PLB, SAB, B2B, B2C, ECOMMERCE |

## subroutines/research/page-section-intelligence.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-P1 | frontmatter required inputs | :6-14 | output_path, ia_path, wireframes_path |
| C-P2 | body required inputs | :61-64 | business_type, page_types, ia_pages |
| C-P3 | invoke point | :57 | Step 0.7, after 0.5, before Input Validation (Step 1) |
| C-P4 | caps | :69-70 | max_competitors_per_type default 3; max_total_research_pages default 15 |
| C-P5 | research_status enum | :165 | complete \| degraded \| domain_only |
| C-P6 | output file | :163 | _content-research.yaml at content output directory |

## subroutines/seo/blueprint-application.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-A1 | invoke point | :9 | Step 7 of write-content |
| C-A2 | required inputs | :13-18 | section_content, business_name, geographical_vectors, topical_vectors |
| C-A3 | principle 2 rule | :27 | 1 bursty entity per 5 standard keywords |
| C-A4 | principle 5 rule | :29 | re-anchor every 3 sentences via Synonym Ladder |
| C-A5 | principle 8 rule | :32 | ONE citation nugget per page, 40-60 words |
| C-A6 | principle 11 alt text | :35 | max 5-8 words |
| C-A7 | principle 12 limits | :36 | ~45 words/para; max 1 long sentence; max 3 sentences |
| C-A8 | validation | :77-79 | nugget exactly once (40-60 words); anchoring every 3 sentences maximum |

## subroutines/structure/paragraph-validation.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-V1 | invoke point | :9 | Step Na, after content, before <!-- METADATA --> |
| C-V2 | sentence categories | :19-21 | short ≤15; medium 16-20; long 21+ |
| C-V3 | paragraph rules | :26-31 | long sentence → 1 long max, standalone; all ≤20 words → 1-3 sentences; any → max 3 |
| C-V4 | rhythm rules | :58-66 | ~45 words max; 21+ trigger; 3+ items → lists |
| C-V5 | fix_mode input | :15 | boolean, optional |
| C-V6 | output result enum | :119 | PASS \| FAIL |

## subroutines/conversion/cta-vectorization.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-T1 | invoke point | :9 | Step 8 of write-content, for every CTA |
| C-T2 | required inputs | :13-18 | cta_text, service, location, business_name (all Yes) |
| C-T3 | formula | :35 | [Action] + [Service] + [Location/Brand] |
| C-T4 | token proximity | :60, :82 | brand/service within 5-7 words of action verb |
| C-T5 | validation | :80-81 | all CTAs include service keyword and location reference |

## subroutines/finalize/sync-manifest.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-F1 | command | :38 | `bun .claude/skills/_shared/scripts/batch-lane.ts sync <manifest_path>` |
| C-F2 | output dir resolution | :40 | manifest's `output_dir:` key, fallback manifest directory |
| C-F3 | status rule | :40 | complete when file exists, pending otherwise |

## subroutines/targeted/*

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-D1 | apply-change wraps shared skeleton | targeted/apply-change.md:19 | /.claude/skills/_shared/subroutines/targeted/apply-change.md |
| C-D2 | apply-change input | :7-9 | content_path required |
| C-D3 | missing-sections repair.kind | targeted/missing-sections.md:51 | missing_sections |
| C-D4 | violations repair.kind | targeted/violations.md:51 | violations |
| C-D5 | targeted repairs change nothing else | missing-sections.md:55; violations.md:55 | no rewrites, no reflow, no manifest updates |

## libraries/seo-conversion-blueprint.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-L1 | version | :1 | 6.0 |
| C-L2 | principle 8 name | :249 | Definition Nugget (For AI Overviews) |
| C-L3 | nugget size/placement | :253,274,283 | 40-60 words; ONE per page; first paragraph after H2; section <300 words |
| C-L4 | bursty rule | :69 | 1 bursty entity per 5 standard neighbors |
| C-L5 | clustering window | :75 | subject-object within 5-7 words |
| C-L6 | anchor recovery | :189 | reset to Hard Anchor after 3+ emotional pronoun sentences |
| C-L7 | russian doll | :199-206 | 2-3 two-sentence chains per page |
| C-L8 | specific noun threshold | :229 | replace abstract nouns in 90% of instances |
| C-L9 | double duty | :293 | every paragraph ≥1 double-duty sentence; tables/lists/nuggets exempt |
| C-L10 | alt text | :335 | max 5-8 words |
| C-L11 | hard limits | :398-400 | ~45 words; max 3 sentences; max 1 long (21+) |
| C-L12 | nugget exception | :403 | nuggets may be 40-60 words single-paragraph |
| C-L13 | break-if-25 rule | :425 | define-term break if paragraph already 25+ words |
| C-L14 | scoring | :521-528 | 7/7 perfect; ≤4/7 rewrite required |

## libraries/humanizer-seo-reconciliation.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-H1 | bound versions | :3 | humanizer-contract@2.5.1, seo-conversion-blueprint@6.0 |
| C-H2 | default resolution | :11 | SEO wins on keyword-required anchor; humanizer wins otherwise |
| C-H3 | rule cites | :17,23,29,35,41,47 | Humanizer rules 1,7,8,10,14,26,28 (numeric) |

## libraries/press-release/INDEX.md

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-PR1 | length ideal | :77 | 400-600 words for wire distribution |
| C-PR2 | data-headline stat | :70 | data headlines outperform by ~36% |
| C-PR3 | peg freshness | :55 | external event < ~60 days old |
| C-PR4 | newsworthiness factors | :53 | 7 factors; at least 3 required |
| C-PR5 | FEMA figure | :68 | one inch floodwater = up to $25,000 damage |
| C-PR6 | em/en dash rule | :92,109 | zero em/en dashes in prose; dateline/divider exempt |
| C-PR7 | humanizer rule list | :86 | the 11 named rule IDs |

## scripts/competitor-content-metrics.js

| id | proposition | file:line | value |
|----|-------------|-----------|-------|
| C-J1 | defaults | :6-10 | timeoutMs 25000; maxBytes 2_500_000 |
| C-J2 | CLI | :13-34 | --urls, --timeout-ms, --max-bytes, --user-agent, --help |
| C-J3 | summary output | :109-116 | okCount, totalCount, avgWordCount (rounded mean of ok wordCounts) |
| C-J4 | no-url exit | :36-38 | prints usage to stderr, exit 1 |
