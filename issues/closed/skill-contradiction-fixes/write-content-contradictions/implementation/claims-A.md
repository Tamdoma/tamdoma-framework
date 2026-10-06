# Claims — slice A (skill spine)

Normalized checkable propositions from assigned files: `SKILL.md`, `kit/contracts.md`, `kit/quickref.md`, `kit/templates.md`, plus shared-context `subroutines/prep/extract-unit-specs.md` (claims marked [shared]).
Paths relative to `.claude/skills/write-content/`. Line numbers verified at base e612d10ee.

## SKILL.md frontmatter

| id | proposition | file:line | value |
|---|---|---|---|
| CA1 | skill name | SKILL.md:2 | write-content |
| CA2 | skill version | SKILL.md:3 | "4.0.0" |
| CA3 | schema version | SKILL.md:4 | "3.0.1" |
| CA4 | model | SKILL.md:6 | claude-sonnet-5-5 |
| CA5 | effort | SKILL.md:7 | high |
| CA6 | tools == allowed-tools | SKILL.md:8, :12 | Read, Write, Glob, Grep, Bash, WebSearch |
| CA7 | argument-kind | SKILL.md:14 | handoff |
| CA8 | workspace | SKILL.md:15 | writing |
| CA9 | required inputs | SKILL.md:19-28 | output_path, ia_path, wireframes_path |
| CA10 | business_type enum | SKILL.md:35 | [PLB, SAB, B2B, B2C, ECOMMERCE] |
| CA11 | business_scope enum | SKILL.md:39 | [LOCAL, NATIONAL, ECOMMERCE] |
| CA12 | variants declare unit_spec_path+manifest_path+unit_id for 6 unit subroutines | SKILL.md:51-123 | service-page, location-page, core-homepage, core-about, core-contact, legal-page |
| CA13 | kit file paths | SKILL.md:124-127 | kit/{quickref,contracts,templates}.md |
| CA14 | required libraries | SKILL.md:129-132 | seo-conversion-blueprint, humanizer-contract INDEX, humanizer-seo-reconciliation |
| CA15 | press-release INDEX optional library | SKILL.md:134 | libraries/press-release/INDEX.md |
| CA16 | context_loading units/* targets inject all 3 required libs | SKILL.md:153-168 | blueprint + humanizer-contract + reconciliation |
| CA17 | context_loading prep/research/finalize/structure targets | SKILL.md:142-149 | libraries [] except entity-extraction, page-section-intelligence, blueprint-application, paragraph-validation get blueprint only |
| CA18 | context_loading conversion + targeted targets | SKILL.md:141, :150-152 | cta gets blueprint only; targeted/* get all 3 |
| CA19 | spec_path_pattern | SKILL.md:170 | /.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/ |
| CA20 | manifest_path_pattern | SKILL.md:171 | [output_path]/manifest.yaml |
| CA21 | subroutine_path | SKILL.md:172 | write-batch |
| CA22 | units_per_agent_per_round | SKILL.md:175 | 8 ("Context window safety limit per round") |
| CA23 | batch_count derives from parallel_max | SKILL.md:174 | comment |
| CA24 | allowed_prep | SKILL.md:176-178 | prep/extract-unit-specs, prep/init-manifest |
| CA25 | parallelizable / dimension / max | SKILL.md:181-183 | true / pages / 5 (concurrency only, equals slot-group capacity) |
| CA26 | output_path_pattern | SKILL.md:185 | .../writing/pages/[project]/[content-type]-pages/[slug].md |
| CA27 | unique_inputs | SKILL.md:193-194 | unit_spec_path only |
| CA28 | recommended pages per wave | SKILL.md:198 | 5 |
| CA29 | routes.default order (8 entries) | SKILL.md:200 | extract-unit-specs, init-manifest, competitor-analysis, entity-extraction, page-section-intelligence, blueprint-application, paragraph-validation, cta-vectorization |
| CA30 | routes prep/finalize/targeted | SKILL.md:201-203 | [extract,init] / [sync-manifest] / [apply-change, missing-sections, violations] |
| CA31 | inject-context pages | SKILL.md:206-215 | pages 1-10 |

## SKILL.md body

| id | proposition | file:line | value |
|---|---|---|---|
| CA32 | subroutine table row count | SKILL.md:223-250 | 25 subroutines + write-batch implicit |
| CA33 | cta-vectorization invoked at | SKILL.md:223 | "Step 8 of write-content" |
| CA34 | competitor-analysis invoked at | SKILL.md:227 | "Step 4" |
| CA35 | entity-extraction invoked at | SKILL.md:228 | "Steps 5-6" |
| CA36 | page-section-intelligence invoked at | SKILL.md:229 | "Step 0.7" |
| CA37 | blueprint-application invoked at | SKILL.md:230 | "Step 7" |
| CA38 | paragraph-validation invoked at | SKILL.md:231 | "Step Na" of each unit writer subroutine |
| CA39 | unit outputs include updated manifest | SKILL.md:235-250 | "Updated manifest entry" on every units/* row |
| CA40 | buying-guide output path | SKILL.md:235 | [output_path]/buying-guides/[unit_id].md |
| CA41 | commerce-functional output path | SKILL.md:238 | [output_path]/commerce-functional/[unit_id].md |
| CA42 | core-pricing output path | SKILL.md:243 | [output_path]/core-pages/pricing.md |
| CA43 | Scaling line | SKILL.md:277 | Max Concurrent 5; Threshold "10+ pages mandatory parallel" |
| CA44 | Step 0 halts | SKILL.md:299, :306 | MISSING_INPUT: [handoff_path]; INVALID_HANDOFF |
| CA45 | business_data mandatory content types | SKILL.md:312 | homepage, about, service-page, location-page, solution-page, industry-page, case-study-page, resource-page |
| CA46 | mandatory discovery categories | SKILL.md:318 | business + team, MISSING_BUSINESS_DATA: business / : team |
| CA47 | Steps 0.5/0.7 skipped for write-batch worker | SKILL.md:310 | writer must not read business_data_path |
| CA48 | Input validation halt | SKILL.md:333 | HALT: MISSING_INPUT: [list] |
| CA49 | writer never touches manifest; orchestrator syncs | SKILL.md:351 | batch-lane.ts sync marks complete when page file exists |
| CA50 | 12 principle names | SKILL.md:360-371 | incl. "2. Vector Space & Semantic Clustering", "8. Definition Nugget", "9. Double Duty Rule", "12. Paragraph Structure & Readability" |
| CA51 | humanizer rule ids | SKILL.md:376-386 | 11 ids |
| CA52 | evidence table required in every page output | SKILL.md:388 | — |
| CA53 | return format | SKILL.md:399-402 | DONE + Log: [handoff.outputs.log_path] |
| CA54 | output tree dirs | SKILL.md:417-430 | manifest.yaml + service/location/solution/industry/resource/case-study/product/category/guide/comparison/functional-pages + core-pages + legal-pages |
| CA55 | every page includes | SKILL.md:440-444 | frontmatter (page_type, slug, route), sections, METADATA delimiter, SEO Principles Applied, Handoff Notes |
| CA56 | METADATA delimiter parser contract | SKILL.md:446 | consumers truncate at delimiter |
| CA57 | render-ready contract | SKILL.md:448 | see contracts.md render-ready-field-contract |
| CA58 | validator scope | SKILL.md:452 | body between frontmatter and METADATA only |
| CA59 | pv-skip rule | SKILL.md:456 | empty reason halts EMPTY_SKIP_REASON; no accept_all_and_advance |
| CA60 | checklist evidence table rows | SKILL.md:475 | all 12 principles |
| CA61 | checklist pass-1 hard-fail rules | SKILL.md:476 | chatbot-artifacts, knowledge-cutoff |
| CA62 | checklist density-capped rules | SKILL.md:477 | 7 rules |
| CA63 | strong content | SKILL.md:484 | location in first 100 words; brand re-anchoring every 3 sentences |
| CA64 | weak content signal | SKILL.md:486 | citation nuggets on every H2 |

## kit/contracts.md

| id | proposition | file:line | value |
|---|---|---|---|
| CA65 | unit allowed reads | contracts.md:33-37 | spec YAML, run manifest, existing artifact (rewrites) |
| CA66 | unit forbidden reads | contracts.md:43-49 | IA, meta-mapping, content research, brand voice, other specs |
| CA67 | missing-spec-data failure mode | contracts.md:55-58 | set status failed + reason in manifest; do NOT read shared files |
| CA68 | unit spec common fields | contracts.md:64-94 | unit_id is "page slug"; inputs.seo/voice/sections/internal_links |
| CA69 | inputs.seo.keywords shape | contracts.md:74 | keywords: [string] flat list |
| CA70 | inputs.sections | contracts.md:83 | [string] or null; "null for core-homepage" |
| CA71 | unit status enum | contracts.md:92 | pending, in_progress, complete, failed |
| CA72 | CANONICAL_SOURCE_VIOLATION | contracts.md:96 | prep refuses structured IA-owned entity fields |
| CA73 | local spec business.type enum | contracts.md:104 | PLB or SAB |
| CA74 | national spec uses inputs.brand.* | contracts.md:117-121 | solution/industry/resource/case-study/core-pricing |
| CA75 | ecommerce spec uses inputs.brand.* | contracts.md:161-165 | product/category/buying-guide/comparison/commerce-functional |
| CA76 | buying-guide top_picks minimum | contracts.md:182 | Min 3 |
| CA77 | page_function enum | contracts.md:202 | cart, checkout, account, wishlist, order |
| CA78 | legal-page required inputs | contracts.md:209 | seo.title, business.name, business_address, contact_email, effective_date |
| CA79 | LEGAL_SOURCE_EMPTY | contracts.md:224 | whitespace-only source → status failed, both fields omitted |
| CA80 | tool-use budget | contracts.md:232-238 | baseline 3, target 6-8, manifest 0 |
| CA81 | prohibited authoring-label prefixes | contracts.md:246 | Local anchor:, Internal anchor:, Anchor:, TODO:, Note to editor: |
| CA82 | disclaimer placement | contracts.md:248 | never in narrative; only disclaimer field on client-gallery/child-listing; SECTION_DISCLAIMER_IN_NARRATIVE |
| CA83 | render-eligible display fields | contracts.md:250 | 12 named fields; slug title-casing forbidden |
| CA84 | conventional-title exemption pages | contracts.md:252 | home, about, pricing, 404, privacy, terms, contact |
| CA85 | hero H1 canonical sources | contracts.md:254 | per-type map, core-*→inputs.business.name |
| CA86 | H1 hygiene halt | contracts.md:256 | HERO_H1_EYEBROW_DUPLICATION |
| CA87 | prep render-ready halt | contracts.md:258 | RENDER_READY_SOURCE_VIOLATION (Step 2.6d) |
| CA88 | artifact frontmatter fields | contracts.md:269-277 | created, skill, status draft|review|approved, business, page_type, slug, route trailing slash, target_location, target_word_count optional |
| CA89 | page_type enum | contracts.md:273 | service | location | core | legal |
| CA90 | required page sections order | contracts.md:282-288 | markers → content sections → METADATA → 12-row SEO table → Handoff Notes |
| CA91 | section marker id form | contracts.md:294, :318 | own line before hero H1 or section H2; kebab-case ids from wireframe |
| CA92 | heading hierarchy | contracts.md:322-325 | H1 title; H2 per section; H3 content blocks; H4 sub-points |
| CA93 | section pattern → shape_kind map | contracts.md:334-341 | 7 mappings incl. process-steps = H3 + numbered ordered list |
| CA94 | manifest schema | contracts.md:355-375 | incl. batch_id 1-based, batch_sequence 0-based |
| CA95 | manifest batching | contracts.md:365-366 | parallel_max 5; total_batches = min(total_units, parallel_max) |
| CA96 | manifest unit_type enum | contracts.md:370 | 16 values |
| CA97 | status transitions | contracts.md:380-385 | pending→in_progress→complete/failed; failed→in_progress |
| CA98 | manifest status rules | contracts.md:389-390 | in_progress iff any pending/in_progress; complete iff all complete |
| CA99 | batch assignments file | contracts.md:398, :402 | _batch-assignments.yaml written once in prep, read-only in execution |
| CA100 | batch assignments schema | contracts.md:411-428 | config{parallel_max 5, units_per_agent_per_round 8, total_units, total_batches} + batches[] only — no rounds key |
| CA101 | units_per_agent_per_round | contracts.md:415 | 8 ("Context window safety limit") |
| CA102 | batch count algorithm | contracts.md:433 | min(total_units, parallel_max) |
| CA103 | batch status determination | contracts.md:439-447 | derived from manifest |
| CA104 | paragraph hard limits pointer | contracts.md:453-455 | "45 words, max 1 long sentence, max 3 sentences" |
| CA105 | paragraph-validation pass | contracts.md:463-467 | every unit subroutine runs fix_mode: true before METADATA |
| CA106 | SEO evidence table labels | contracts.md:478-494 | "2. Vector Space & Semantic Embeddings", "4. Trojan Horse", "6. Russian Doll", "8. Citation Nugget", "9. Double Duty", "12. Paragraph Structure" |
| CA107 | evidence rules | contracts.md:498-500 | quotes from content, 1-2 sentences, ALL 12 principles |
| CA108 | CTA vectorization tables | contracts.md:509-532 | local/national/ecommerce pairs |
| CA109 | CTA requirements | contracts.md:536-540 | service or solution/product keyword, location for local, brand for homepage |
| CA110 | voice application rules | contracts.md:546-554 | null → professional neutral |
| CA111 | audience language contract | contracts.md:572-578 | meta-jargon-prohibitions.json; visible body + matched seo metadata |
| CA112 | local scope content reqs | contracts.md:590-594 | location in first 100 words "of relevant pages"; ≥2 internal links |
| CA113 | national scope reqs | contracts.md:597-601 | ≥2 internal links; case studies ≥2 metrics; pillar↔spoke |
| CA114 | ecommerce scope reqs | contracts.md:604-608 | ≥3 specs per product page; ≥3 product links in buying guides |
| CA115 | output dirs | contracts.md:630-644 | core-pages, legal-pages, service/location/solution/industry/resource/case-study/product/category-pages, pricing-pages, buying-guides, comparison-pages, commerce-functional |
| CA116 | slug rules | contracts.md:649-652 | lowercase, hyphens, match route slug |

## kit/quickref.md

| id | proposition | file:line | value |
|---|---|---|---|
| CA117 | quickref version | quickref.md:2 | "1.2.0" |
| CA118 | bindings | quickref.md:5 | seo-conversion-blueprint.md |
| CA119 | required libraries table | quickref.md:16 | blueprint only listed |
| CA120 | libraries injected at spawn | quickref.md:18 | per context_loading |
| CA121 | decision tree local | quickref.md:30-36 | service-*→service, location-*/service-area-*→location, privacy/terms→legal |
| CA122 | decision tree national | quickref.md:39-47 | + solution-*, industry-*, resource-*, case-study-*; pricing→"pricing"→units/core-pricing |
| CA123 | decision tree ecommerce | quickref.md:50-58 | buying-guide-*→"guide", comparison-*→"comparison", cart/checkout/*→"functional" |
| CA124 | when to load full library | quickref.md:63-68 | on-demand conditions |
| CA125 | default library behavior | quickref.md:274 | "Use quickref only. Full library is on-demand." |
| CA126 | principle summaries | quickref.md:76-134 | "2. Vector Space & Semantic Embeddings" :81; "8. Citation Nugget (One Per Page)" :111; 40-60 words :113; ~45/1 long/3 sentences :133 |
| CA127 | quick checks run always | quickref.md:142-150 | geo first 100 words; re-anchor every 3; nugget "Exactly 1 per page"; no [TODO] |
| CA128 | paragraph summary | quickref.md:156-160 | ~45 words; ≤20 → max 3 sentences |
| CA129 | gotchas | quickref.md:166-189 | pronoun drift 5+; token distance 10+ bad, fix 5-7; nugget ONE per page |
| CA130 | mini service template | quickref.md:197-232 | frontmatter {page_type, slug, route} only; "### X Section" headings; no markers; no METADATA |
| CA131 | mini location template | quickref.md:236-262 | same omissions; page_type: location |

## kit/templates.md

| id | proposition | file:line | value |
|---|---|---|---|
| CA132 | service template frontmatter | templates.md:10-19 | all 9 contract fields; page_type: service; route /services/[slug]/ |
| CA133 | service template markers | templates.md:24, :34, :49 | section markers for hero, service-intro, process-steps |
| CA134 | service template unmarked sections | templates.md:67, :81 | "### Benefits Section", "### FAQ Section", no markers |
| CA135 | service process steps format | templates.md:53-63 | "### [Step Name]" + "**2. [Step Name]**" bold lines (not ordered list) |
| CA136 | location template | templates.md:126-204 | page_type: location; 4 "### … Section" H3 headings, no markers; METADATA :189 |
| CA137 | homepage template frontmatter | templates.md:212-222 | page_type: core; slug homepage; route /; target_location present |
| CA138 | homepage template headings | templates.md:226-266 | 4 "### … Section" H3s, no markers |
| CA139 | pattern map table | templates.md:293-301 | same 7 shape_kind mappings as contracts |
| CA140 | client-gallery block | templates.md:305-328 | keys homepage, service-detail, industry-detail, geo-page |
| CA141 | service-area-grid block | templates.md:332-360 | canonical_section_props.service-area-grid, same 4 page-type keys |
| CA142 | reusable blocks | templates.md:362-393 | FAQ/process/benefits/trust table |
| CA143 | marker reference | templates.md:399-413 | kebab-case ids, own line before section H2 |
| CA144 | metadata delimiter | templates.md:421-424 | METADATA + SEO Principles Applied + Handoff Notes |
| CA145 | solution template | templates.md:432-440 | page_type: solution; route /solutions/[slug]/ |
| CA146 | industry template | templates.md:525-533 | page_type: industry; route /industries/[slug]/ |
| CA147 | resource template | templates.md:593-601 | page_type: resource; route /resources/[pillar]/[slug]/ or /blog/[slug]/ |
| CA148 | product template | templates.md:663-671 | page_type: product; route /products/[slug]/ |
| CA149 | category template | templates.md:738-746 | page_type: category; route /shop/[dept]/[category-slug]/ |
| CA150 | buying-guide template | templates.md:778-786 | page_type: buying-guide; route /guides/[guide-slug]/ |
| CA151 | comparison template | templates.md:841-851 | page_type: comparison; route /compare/[comparison-slug]/ |
| CA152 | SEO table elision | templates.md:99-112 vs :193-198 | service template lists 12 named rows; later templates use "| ... | ... |" |

## Shared context — subroutines/prep/extract-unit-specs.md

| id | proposition | file:line | value |
|---|---|---|---|
| CA153 | spec_output_path default [shared] | extract-unit-specs.md:18, :70 | /.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/ |
| CA154 | batch_assignments staged as candidate [shared] | extract-unit-specs.md:50, :780-784, :863 | _batch-assignments.candidate.yaml published by prep/init-manifest after fit |
| CA155 | input file sizes [shared] | extract-unit-specs.md:87-91 | meta-mapping ~42KB, IA ~11KB, research ~10KB, business ~7KB, team ~3KB |
| CA156 | seo_lookup shape [shared] | extract-unit-specs.md:148-153 | keywords = [primary_kw] + secondary_kws flat list |
| CA157 | sections from wireframes are kebab-case ids [shared] | extract-unit-specs.md:166-172 | parse_sections_list(); HALT MISSING_INPUT: wireframes_path :175 |
| CA158 | sections written into spec [shared] | extract-unit-specs.md:332-337, :417-420, :518-520 | "Hero Section", "Service Intro Section" Title-case strings |
| CA159 | seo.keywords in emitted spec [shared] | extract-unit-specs.md:300-302, :393-395, :504-507 | keywords {primary, secondary[]} object |
| CA160 | business types by scope [shared] | extract-unit-specs.md:122-129 | national B2B/B2C/B2B2C/D2C; ecommerce B2C/DTC/Marketplace/B2B Commerce |
| CA161 | team/overview halt [shared] | extract-unit-specs.md:133 | MISSING_BUSINESS_DATA: team |
| CA162 | legal source rules [shared] | extract-unit-specs.md:269-275, :597 | absent→omit; whitespace-only→failed LEGAL_SOURCE_EMPTY; chomping indicators \|, \|-, \|+ |
| CA163 | content_origin values [shared] | extract-unit-specs.md:281-286 | authored | preserved; legacy → unknown |
| CA164 | IA→unit_type table [shared, excluded surface per brief-1 §5] | extract-unit-specs.md:602-620 | blog-*→resource-page, guide-*→buying-guide, vs-*→comparison-page, cart/checkout/account/wishlist/order-*→commerce-functional |
| CA165 | canonical output dirs per unit_type [shared] | extract-unit-specs.md:623 | pricing-pages for core-pricing; buying-guides; commerce-functional; else [type]-pages |
| CA166 | units_per_agent_per_round [shared] | extract-unit-specs.md:727-729, :737 | 5 ("Context window safety limit", "# 5") |
| CA167 | total_batches formula [shared] | extract-unit-specs.md:740 | ceil(total_units / units_per_agent_per_round), "no pool-size cap" |
| CA168 | spec batch fields [shared] | extract-unit-specs.md:760-763, :775-777 | batch.batch_id / batch.sequence 0-based |
| CA169 | candidate yaml example [shared] | extract-unit-specs.md:786-816 | units_per_agent_per_round 8; total_units 50 → total_batches 7; batches 8 units; rounds block units_in_round 50 |
| CA170 | Step 8.6 manifest update [shared] | extract-unit-specs.md:818-834 | "Update the manifest at [output_path]/manifest.yaml" during extract |
| CA171 | manifest existence during extract [shared] | extract-unit-specs.md:873 | "the manifest does not exist yet" during this subroutine |
| CA172 | Step 6.5 severities [shared] | extract-unit-specs.md:660-665 | null→info; []/empty→warning; no HALT |
| CA173 | token savings claim [shared] | extract-unit-specs.md:856 | ~90% reduction vs N-agents |
| CA174 | units_per_batch code default (outside evidence) | _shared/scripts/repairs-envelope.ts:42-50 | units_per_batch, else config.units_per_agent_per_round, else 8 |
