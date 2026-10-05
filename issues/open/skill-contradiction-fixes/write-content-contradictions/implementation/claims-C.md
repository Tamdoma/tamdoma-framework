# Claims — scan slice C (unit subroutines)

Scope: all 16 files under `.claude/skills/write-content/subroutines/units/` (brief lists 18; the directory contains 16 — no additional files exist). Paths below are repo-relative under `.claude/skills/write-content/`. Each row is a checkable proposition stated by the file.

## Cross-unit boilerplate (applies to all unit files unless noted)

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-1 | Dispatch inputs from spawn are unit_spec_path, output_path, manifest_path | units/*.md (all 16) | 3 paths |
| CL-2 | Spec read via work.items[].spec_path (batch) or unit_spec_path (direct) | e.g. units/buying-guide.md:131 | two modes |
| CL-3 | Run manifest is read "direct dispatch only"; batch workers never read/write manifest | all 16 (e.g. units/buying-guide.md:76,448) | contract-scoped |
| CL-4 | Failure mode: status: failed + reason "Missing [field]", fail fast, never read shared files | all 16 (e.g. units/case-study-page.md:93-97) | — |
| CL-5 | Paragraph validation pass applies structure/paragraph-validation fix_mode: true before METADATA | all 16 | fix_mode: true |
| CL-6 | Paragraph rule: no paragraph > 45 words | e.g. units/buying-guide.md:417 | 45 words |
| CL-7 | Metadata delimiter <!-- METADATA --> is hard boundary; content after it never rendered | all 16 (e.g. units/buying-guide.md:382) | — |
| CL-8 | Evidence table: ## SEO Principles Applied, 2 columns (Principle | Example from Content), 12 rows, quoted evidence from this page | all except commerce-functional/legal-page | 12 rows |
| CL-9 | Handoff Notes shape: Completed / Decisions / Open | units (e.g. buying-guide.md:403) | 3 bullets |
| CL-10 | Hero H1 interpolation: verbatim canonical source per kit/contracts.md §Render-Ready Field Contract; no route/unit_id derivation, no title-casing | all 16 | — |
| CL-11 | Produces exactly ONE page per execution | all 16 Notes | 1 |
| CL-12 | Frontmatter inputs.required: output_path, ia_path, wireframes_path, unit_spec_path, manifest_path (unit_id absent) | all 16 frontmatter | 5 required |
| CL-13 | business_type enum in frontmatter: PLB, SAB, B2B, B2C, ECOMMERCE | all 16 frontmatter | 5 values |
| CL-14 | business_scope enum: LOCAL, NATIONAL, ECOMMERCE | all 16 frontmatter | 3 values |

## units/buying-guide.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-15 | Output file path is [output_path]/buying-guides/[unit_id].md | units/buying-guide.md:423,431 | buying-guides/ |
| CL-16 | inputs.top_picks must contain at least 3 products; fewer fails the unit | :137,160-161 | ≥3 |
| CL-17 | At least 3 product pages linked; minimum 4 internal links (3 products + 1 category) | :348,351 | ≥4 links |
| CL-18 | inputs required incl. seo.keywords, guide_topic, target_audience, comparison_criteria, top_picks, verdict; faq_items optional | :141-153 | 11 fields |
| CL-19 | Guide topic in first 100 words | :412 | 100 words |
| CL-20 | Citation Nugget: exactly 1, 40-60 words | :414,174 | 1 × 40-60 words |
| CL-21 | Section markers used: hero, introduction, comparison-criteria, top-picks, detailed-reviews, verdict, faq | :166-310 | 7 ids |

## units/case-study-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-22 | Output path [output_path]/case-study-pages/[unit_id].md | :392,400 | case-study-pages/ |
| CL-23 | inputs.results must contain ≥2 measurable metrics | :140,162-163 | ≥2 |
| CL-24 | Required-check list: seo.title, seo.description, brand.name, sections, internal_links, customer_name, customer_industry, challenge, solution, results (customer_description omitted despite prose-required) | :143-154 | 10 fields |
| CL-25 | inputs.customer_description listed required (not marked optional) | :119 | required |
| CL-26 | inputs.customer_quote optional; omit section, never fabricate | :123,282 | optional |
| CL-27 | Minimum 2 internal links | :320 | ≥2 |
| CL-28 | Customer name in first 100 words | :381 | 100 words |

## units/category-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-29 | Output path [output_path]/category-pages/[unit_id].md | :374,382 | category-pages/ |
| CL-30 | Category description 150-300 words, unique per category | :207,366,400 | 150-300 |
| CL-31 | Required check: seo.title, seo.description, seo.keywords, brand.name, sections, internal_links, category_name, category_hierarchy, category_description_points | :192-202 | 9 fields |
| CL-32 | Category name in first 50 words | :362 | 50 words |
| CL-33 | Minimum 3 internal links | :301 | ≥3 |

## units/commerce-functional.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-34 | Output path [output_path]/commerce-functional/[unit_id].md | :408,416 | commerce-functional/ |
| CL-35 | unit_id enum: cart, checkout, account, wishlist, order-tracking | :109 | 5 ids |
| CL-36 | inputs.page_function enum: cart, checkout, account, wishlist, order-tracking; unknown value fails with reason "Unknown page_function" | :116,135,156 | 5 values |
| CL-37 | seo.keywords absent from Input list and required check | :110-147 | not required |
| CL-38 | Evidence table has 3 columns (Principle | Example | Applicable?) and permits "N/A — functional page"; principles 3,5,10,11,12 must have evidence | :361-381 | variant shape |
| CL-39 | These pages are noindex or thin SEO | :166,433 | claim of external fact |
| CL-40 | Minimum 2 internal links | :333,403 | ≥2 |
| CL-41 | Order-tracking status labels: Order Placed, Processing, Shipped, Out for Delivery, Delivered | :302-307 | 5 labels |

## units/comparison-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-42 | Output path [output_path]/comparison-pages/[unit_id].md | :447,455 | comparison-pages/ |
| CL-43 | inputs.products ≥2, each with pros ≥2 and cons ≥1 | :149-154 | ≥2 products |
| CL-44 | Required check incl. seo.keywords, comparison_category, products, comparison_criteria, quick_verdict | :160-171 | 10 fields |
| CL-45 | Minimum 4 internal links (N products + 1 category or guide) | :373 | ≥4 |
| CL-46 | Both/all product names in first 100 words | :434 | 100 words |

## units/core-about.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-47 | Output path [output_path]/core-pages/about.md | :171 | core-pages/about.md |
| CL-48 | unit_id is "about" | :90 | fixed slug |
| CL-49 | Required inputs incl. business.name, business.usps, team.people, company_history, team_info; certifications optional | :89-99 | — |
| CL-50 | Hero H1 "# About [Business Name]" | :112 | — |
| CL-51 | Evidence step: all 12 principles with quoted evidence | :165-167 | 12 rows |

## units/core-contact.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-52 | Output path [output_path]/core-pages/contact.md | :171 | core-pages/contact.md |
| CL-53 | unit_id is "contact" | :90 | fixed slug |
| CL-54 | Required inputs incl. phone, email, hours, service_area, internal_links; address optional | :89-100 | — |
| CL-55 | Page ~500 words | :180 | ~500 |
| CL-56 | Evidence step: all 12 principles with quoted evidence | :165-167 | 12 rows |

## units/core-homepage.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-57 | Output path [output_path]/core-pages/homepage.md | :178 | core-pages/homepage.md |
| CL-58 | unit_id is "homepage" | :92 | fixed slug |
| CL-59 | inputs.sections is null for homepage — expected, not an error | :97,109 | null allowed |
| CL-60 | Required inputs incl. services, primary_location, team.people; value_proposition optional | :91-102 | — |

## units/core-pricing.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-61 | Output path [output_path]/core-pages/pricing.md | :366,374 | core-pages/pricing.md |
| CL-62 | unit_id is "pricing" | :107 | fixed slug |
| CL-63 | Required check: seo.title, seo.description, brand.name, sections, internal_links, value_proposition, pricing_tiers, feature_matrix, faq_items (seo.keywords prose-listed but omitted) | :138-147 | 9 fields |
| CL-64 | Render-ready rule applies to hero/pricing-tiers/enterprise headings citing unit-type analogue from contracts.md | :188,223,286 | — |
| CL-65 | Minimum 2 internal links | :295 | ≥2 |
| CL-66 | Brand name in first 100 words | :356 | 100 words |

## units/industry-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-67 | Output path [output_path]/industry-pages/[unit_id].md | :402,410 | industry-pages/ |
| CL-68 | Required check incl. seo.keywords, industry_name, industry_challenges, solution_fit, case_study_ref (brand.usps prose-listed but omitted) | :139-150 | 10 fields |
| CL-69 | inputs.brand.usps listed required | :113 | required |
| CL-70 | ≥1 case study reference with ≥1 measurable metric | :114,318 | ≥1 |
| CL-71 | Minimum 3 internal links | :330 | ≥3 |
| CL-72 | Industry name in first 100 words | :391 | 100 words |
| CL-73 | Brand re-anchored every 3 sections | :392 | 3 sections |

## units/legal-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-74 | Output path [output_path]/legal-pages/[unit_id].md | :170,174 | legal-pages/ |
| CL-75 | unit_id enum: "privacy", "terms", "disclaimer" | :88 | 3 ids |
| CL-76 | Required inputs: seo.title, business.name, business_address, contact_email, effective_date; legal_source optional | :88-97 | — |
| CL-77 | Spec arriving status: failed → batch workers log unit_id and write nothing | :102 | — |
| CL-78 | legal_source present → body copied verbatim byte-identical, no insertions, skip validation pass | :121 | verbatim |
| CL-79 | Evidence step: "Apply principles where applicable (entity anchoring, technical hygiene)" — no 12-row mandate | :164-166 | relaxed |
| CL-80 | File contains zero <!-- section: --> markers | (grep count) | 0 markers |

## units/location-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-81 | Output path [output_path]/location-pages/[unit_id].md | :288,296 | location-pages/ |
| CL-82 | Required inputs incl. business.name, team.people, primary_location, location_details.neighborhoods/services; landmarks optional | :106-118 | — |
| CL-83 | Location in first 50 words | :280 | 50 words |
| CL-84 | Minimum 3 internal links | :245 | ≥3 |
| CL-85 | Evidence step: all 12 principles with quoted evidence | :258 | 12 rows |

## units/product-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-86 | Output path [output_path]/product-pages/[unit_id].md | :453,461 | product-pages/ |
| CL-87 | Required check: seo.title/description/keywords, brand.name, sections, internal_links, product_name, product_category, product_description_brief, product_features, product_specifications, product_price | :159-173 | 12 fields |
| CL-88 | Product description 150-300 words | :239 | 150-300 |
| CL-89 | One canonical URL per product; variants share the page | :350-354 | canonical rule |
| CL-90 | Schema guidance: Product, Offer, AggregateRating, Breadcrumb | :196-200,363-370 | 4 types |
| CL-91 | Product name in first 50 words | :441 | 50 words |
| CL-92 | Minimum 3 internal links | :380 | ≥3 |

## units/resource-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-93 | Output path [output_path]/resource-pages/[unit_id].md | :384,392 | resource-pages/ |
| CL-94 | inputs.resource_type enum: "pillar" or "spoke"; required | :115,135,146 | 2 values |
| CL-95 | Required inputs: resource_type, topic, key_takeaways (+ pillar_ref/spoke_refs conditional) | :113-121,142-150 | — |
| CL-96 | Word counts: pillar 2000-4000, spoke 800-1500 | :120,173-174,380 | ranges |
| CL-97 | Internal links: min 3 per spoke, 5+ per pillar; pillar→all spokes, spoke→pillar | :312 | — |
| CL-98 | Topic in first 100 words | :373 | 100 words |

## units/service-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-99 | Output path [output_path]/service-pages/[unit_id].md | :362,370 | service-pages/ |
| CL-100 | Required check: seo.title, seo.description, business.name, sections, internal_links, primary_service, primary_location (seo.keywords, business.type, business.usps, team.people prose-listed but omitted) | :141-149 | 7 fields |
| CL-101 | Prose list marks business.type, business.usps, team.people, seo.keywords as required | :114-118 | required |
| CL-102 | Failure-Mode reason hardcodes "Missing inputs.seo.title" while Step 1 uses "Missing [field]" | :95 vs :152 | inconsistent |
| CL-103 | Location in first 100 words | :353 | 100 words |
| CL-104 | Brand re-anchored every 3 sentences | :354 | 3 sentences |
| CL-105 | Minimum 2 internal links per page | :292 | ≥2 |

## units/solution-page.md

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-106 | Output path [output_path]/solution-pages/[unit_id].md | :431,439 | solution-pages/ |
| CL-107 | Required check: seo.title/description/keywords, brand.name, sections, internal_links, solution_name, solution_category, features, use_cases (brand.usps prose-listed but omitted) | :142-153 | 10 fields |
| CL-108 | inputs.brand.usps listed required | :116 | required |
| CL-109 | Minimum 3 internal links | :359 | ≥3 |
| CL-110 | Solution name in first 100 words | :420 | 100 words |
| CL-111 | Brand re-anchored every 3 sections | :421 | 3 sections |

## Context-file claims referenced by scan rows

| claim id | proposition | file:line | value |
|---|---|---|---|
| CL-112 | SKILL output tree: guide-pages/, functional-pages/, core-pages/, legal-pages/; no pricing-pages entry | SKILL.md:416-430 | tree |
| CL-113 | contracts file-naming: buying-guides/, commerce-functional/, pricing-pages/ | kit/contracts.md:642,644,639 | — |
| CL-114 | extract output_relpath rule: "pricing-pages/ for core-pricing" and commerce-functional/ | prep/extract-unit-specs.md:623 | — |
| CL-115 | contracts page_function enum: cart|checkout|account|wishlist|order | kit/contracts.md:202 | "order" |
| CL-116 | contracts common spec: keywords: [string] flat list; internal_links required; sections "from IA + content research" null for core-homepage | kit/contracts.md:74,83-84 | — |
| CL-117 | extract spec templates emit keywords as map {primary, secondary} | prep/extract-unit-specs.md:300-302,393-395,505-507 | map |
| CL-118 | contracts SEO Evidence Contract: fixed 2-column table; "ALL 12 principles MUST have evidence"; quotes are actual content text | kit/contracts.md:473-500 | mandatory |
| CL-119 | contracts allowed reads: Run manifest required = Yes; budget (manifest) = 0, orchestrator syncs | kit/contracts.md:36,235 | — |
| CL-120 | SKILL: writer never touches manifest; orchestrator runs batch-lane.ts sync | SKILL.md:351 | — |
| CL-121 | contracts H1 canonical map covers 8 unit types only (no core-pricing, buying-guide, comparison-page, category-page, product-page, case-study-page, commerce-functional, legal-page) | kit/contracts.md:254 | 8 mapped |
| CL-122 | contracts legal-page block: required inputs seo.title, business.name, business_address, contact_email, effective_date | kit/contracts.md:209 | — |
| CL-123 | extract emits only resource_topic for resource pages; no resource_type/topic/key_takeaways | prep/extract-unit-specs.md:465 | — |
| CL-124 | extract mapping: "privacy, terms → legal-page"; "cart, checkout, account, wishlist, order-* → commerce-functional" | prep/extract-unit-specs.md:611,620 | — |
| CL-125 | extract Step 2.6: wireframes are "the SINGLE authoritative source for section names and order" | prep/extract-unit-specs.md:162,175 | — |
| CL-126 | contracts artifact frontmatter page_type enum: service | location | core | legal | kit/contracts.md:273 | 4 values |
| CL-127 | templates page_type values used: service, location, core, solution, industry, resource, product, category, buying-guide, comparison | kit/templates.md:15-849 | 10 values |
| CL-128 | contracts batch counts: total_batches = min(total_units, parallel_max) | kit/contracts.md:366,433 | formula A |
| CL-129 | extract batch math: total_batches = ceil(total_units / units_per_agent_per_round) | prep/extract-unit-specs.md:740 | formula B |
| CL-130 | units_per_agent_per_round: 8 (SKILL.md:175, contracts.md:415, extract:789) vs 5 (extract:729,737) | — | 8 vs 5 |
| CL-131 | National-scope business types include B2B2C/D2C | prep/extract-unit-specs.md:122-123 | D2C/B2B2C |
| CL-132 | SKILL quality criterion: brand re-anchoring every 3 sentences | SKILL.md:484 | 3 sentences |
| CL-133 | extract spec template emits sections as display names ("Hero Section", "Service Intro Section"), not kebab IDs | prep/extract-unit-specs.md:333-334 | display names |
| CL-134 | SKILL output_path_pattern ends "[content-type]-pages/[slug].md" | SKILL.md:185 | pattern |
