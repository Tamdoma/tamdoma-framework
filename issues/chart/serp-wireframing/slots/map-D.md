# Map D: serp-wireframing + ia-revamp

Paths are relative to the repo root. Skill paths drop `.claude/skills/`. Outside sources were read 2026-11-14 through a research agent and summarised by a fetch tool, so spot-check any number a fork depends on. `.env.example` could not be read (permission denied).

## 1. Material forks

**F1. Is a wireframe per template type or per page?** Today it is per template type and the homepage is excluded (`arch-create-wireframe/kit/contracts.md`, Template-to-Wireframe Mapping). Design and dev share one composition per template type (`arch-create-ia/SKILL.md`, Step 3.5). The brief wants one per page and query.
- a) Per page everywhere. Breaks template compositions and dynamic routes. Thirty service pages give thirty section lists.
- b) Per template from one sample query. Page-level triggers and banned topics are lost.
- c) Two layers: the section list stays per template type, built from pooled SERP data of that template's pages. A per-page brief, keyed by section id, carries the heading directive, triggers, word range and banned topics. CUSTOM pages with a target query get their own list.
- Recommend c. It invites one sub-question: may a page omit a template section (operator S1 "punished" case)?

**F2. Where do the new fields live?** The public file is a numbered kebab-case list, enforced by a write hook (`.claude/hooks/validation/validate-section-contract.ts`), and "traceability metadata must not be embedded" (`kit/contracts.md`, Section Source Sidecar Contract).
- a) Extend the public markdown. Touches the hook, `write-content/subroutines/prep/extract-unit-specs.md` and every model reader.
- b) A sidecar next to the existing `_section-source-map/<stem>.yaml`. Readers get fields through unit specs.
- Recommend b. `write-batch` and `dev-extract-batch` are forbidden from reading wireframes and take everything from the spec, so one prep change reaches them. `word_count_targets` is already a write-content input with no producer.

**F3. Which engine fetches the top pages?**
- a) DataForSEO `content_parsing/live`. Returns headings, text under them and tables. No fields for images, lists, video or accordions. Default user agent is a bot string.
- b) The existing `connectors/browser-automation` plus the extraction script in `subroutines/research/page-section-intelligence.md`, which already detects accordions, video, tables and FAQ schema. Needs a local debug Chrome and cannot be replayed in tests.
- c) DataForSEO raw HTML or markdown plus a framework counting script.
- Recommend a with c for element counts. One vendor, recordable, no local browser. Needs proof E3 first.

**F4. Does competitor text reach the model?** Today the script returns "only normalized structural metadata", never page text. Granular triggers need text.
- a) Scripts write a capped digest per page (headings, counts, short excerpts). The model reads digests only.
- b) The model reads full passages.
- Recommend a. Twenty pages per query will not fit in context anyway, and b invites prompt injection and committed competitor text (N6).

**F5. What is the authority signal for the outlier rule?** SERP items carry no authority field. It needs a third API (`backlinks/bulk_ranks/live`, $0.024 per task).
- a) Add the Backlinks API.
- b) Drop authority. Scripts flag outliers by measured shape (words per section far from the median) and by SERP item type.
- Recommend b. It removes an API and a Moz metric Google does not use.

**F6. Section identity and source tiers.** SERP clusters must become stable ids (`_shared/constants/section-markers.json`). Free naming per page breaks "same ID for the same concept" (`subroutines/definition/section-skeleton.md`) and component reuse. Hero, CTA and forms never come from a SERP.
- a) Pattern libraries become the id vocabulary. New ids are allowed with a record. The gate's closed tier enum grows to cover SERP consensus, SERP gain, IA lock, client fact and fixed pattern.
- b) Free ids, tiers unchanged.
- Recommend a.

**F7. Who owns sections?** Three claimants today. IA requires "every page has sections listed" (`arch-create-ia/kit/process-local.md`, Validation Checklist). Wireframe extraction reads IA "Sections:" blocks that the PLB template does not contain (`subroutines/extraction/ia-deliverable.md` vs `kit/architecture-template-physical-location-business.md`).
- a) IA owns no sections, only named locks (GBP secondary categories, trust facts).
- b) IA keeps section lists.
- Recommend a. It deletes the `ia_gap` tier and a dead extraction.

**F8. How does IA hand pages to wireframing?** The tree has five columns and four script parsers (`write-content/scripts/map-unit-types.ts`, `arch-create-ia/scripts/check-keyword-duplicates.ts`, `design-create-compositions/scripts/check-candidate-bindings.js`, `dev-build-astro/scripts/check-extracted-entries.js`).
- a) Sixth column `page_role`. Every parser changes.
- b) Derive the role from TYPE by a rule table.
- c) A YAML page plan beside `architecture.md`: role, query, search location, locks, scrape yes or no.
- Recommend c. Paid calls should not hang on parsing a markdown tree, and the tree stays untouched.

**F9. Which homepages get wireframed?** National and e-commerce homepages rank for the brand name, so their SERP is useless. Recommend role-based: only a page whose plan row carries a non-brand query.

**F10. Where do GBP facts come from and who writes them?** No record holds categories, services, prices or licences (`_shared/business-data-discovery.md`; `.spec/shared/business/` holds one test file).
- a) A new record in the `## Facts` format of `admin-add-business-records`, proposed from `my_business_info/live`, approved at the IA checkpoint.
- b) Operator types it.
- Recommend a. Open point: which phase writes it, research (`write-research-voc` already writes `facts/local.md`) or IA. A wrong listing match poisons everything, so match by place id.

**F11. Integration shape.** Rules: `config.yaml`, `README.md`, `index.ts`, `commands/`, mandatory `doctor` (`integrations/docs/add-integration.md`).
- a) Thin commands per endpoint, raw response saved with a manifest (seo-spider pattern). Reduction lives in skill scripts.
- b) One fat `collect` (pagespeed pattern).
- Recommend a, since later blueprints reuse it. Two secrets are needed. Profile resolution reads only `api_key_env`, and extra `credentials.*_env` are read by the command (`integrations/docs/integration-contract.md`, portal example). Use live endpoints, not the task queue. A second client pattern exists (`_shared/libraries/ahrefs-client/index.ts`). Do not copy it.

**F12. What does SEO planning become?** It reads only the IA and never opens a wireframe (grep, zero hits). It writes no H1 or H2. So the work is additions: read wireframes, media SEO (absent), a link map for local and e-commerce (only national has `planning/content-cluster-mapping.md`), FAQ schema from real sections. H1 has three claimants (IA spec, wireframe directive, SEO brief). Recommend: IA sets the query, SEO planning writes Title and H1 together, wireframing owns H2 and H3 directives.

**F13. Does wireframing get a checkpoint?** It has none today (`.claude/workspaces/website/blueprints/local-business-website.md`, phase list). S3 stops, waivers and dropped GBP sections all need the operator. Recommend `checkpoint: true`.

**F14. Mid-build projects.** With F2b old public files stay valid. Recommend: readers require the sidecar, and unfinished projects rerun wireframing.

**F15. IA speed.** Measured waste: the `default` route runs both `mapping/plb-locations` and `mapping/sab-service-areas`. `kit/process-local.md` repeats the subroutine text. Detection subroutines "ask the user" inside a forked skill.
- a) One home per step, kit process as an index, business type read from records with a halt when missing.
- b) Also split routes per business type.
- Recommend a. LESSONS :89 warns that route changes leave dead variant conditions.

**F16. Service-area businesses.** The spec covers storefronts only. SAB keywords today are county-level with the base town in parentheses (`process-local.md`, SAB-6). That is not a query anyone types, so it cannot be sent to a SERP API. Decide the SAB landing page and a searchable keyword form.

**F17. Support hub.** An empty indexable `/resources` page at launch is a thin page. Options: build it noindex, or reserve the route and add the footer link with the first article. Recommend reserve.

**F18. Trust factors.** A section, or required facts inside a section's brief? Recommend required facts bound to business records. A section appears only when SERP data or a record supports it. A missing fact is a recorded gap (S1).

## 2. Practitioner questions

- Q1. Mobile or desktop SERP?
- Q2. Top-10 local results are often directories (Yelp, Angi). Are they filtered before counting?
- Q3. One query per page, or the primary plus two variants? One SERP of ten pages is noisy.
- Q4. Is the client's current page excluded when it already ranks?
- Q5. When is saved SERP data stale, and does a targeted change refetch?
- Q6. Does a location page compete with the homepage for the same query under Keyword Ownership?
- Q7. How does the forked skill stop one page and finish the rest? Waivers today are section-level only.
- Q8. Do raw responses live in the project spec folder, and how large are they?
- Q9. Should IA fetch the SERP once to validate its query, with wireframing reusing the saved file?
- Q10. Which check type-checks new skill scripts (LESSONS :291)?

## 3. Pitfalls

- P1. Contract mirrors go stale (LESSONS :67, :69, :105). Mirrors: kit contracts, subroutine manifests, catalog, the hook, `test-audit-deliverable/libraries/rules/architecture.md`, three blueprints, `skill-dependencies.yaml`. Fix: one leaf lists and owns all of them.
- P2. Vendor shape changes (depth billing changed September 2025). Fix: parse once in the integration against a schema, with recorded fixtures.
- P3. Defaults harden into gates. Fix: one data file with source or "unsourced" per number (S5).
- P4. Every page converges on the SERP average. Fix: keep the business-record opportunity tier.
- P5. A stop mid-batch leaves partial output. Fix: per-unit status in the manifest, and merge refuses stopped units.
- P6. Competitor text or real business names committed in recordings (N6).

## 4. Claims that are wrong or unproven

- C1. "SEO Planning mutates sections." It does not (code). See F12.
- C2. Information gain. US11354342B2 scores new documents against ones the user already saw. Google has not confirmed ranking use (primary doc: patents.google.com/patent/US11354342B2).
- C3. `contentEffort` is "LLM-based effort estimation for article pages", with no weight known. `clutterScore` penalises "distracting/annoying resources", not navigation links, so the IA spec misreads it (primary doc: hexdocs.pm Content Warehouse 0.4.0).
- C4. The 60% line and the 1-5 vs 11-20 test have no primary or named-practitioner source (two searches). Six of ten pages is a small sample. Operator S1 builds on the test, so keep it as a counted default.
- C5. "DA > 75". See F5 (primary doc: docs.dataforseo.com).
- C6. First-sentence verdict. Google says passage ranking needs no site changes (Splitt, searchenginejournal.com). Keep it as writing guidance only.
- C7. "The scrape returns media counts and accordions." It does not. See F3.
- C8. "Mirror GBP categories 1:1." Google says "choose the fewest number of categories" and nothing about mirroring (support.google.com/business/answer/3038177). Whitespark 2026 ranks primary category first and landing-page title seventeenth (expert survey). Treat it as a default.
- C9. "The engine is identical across site types." Category SERPs are marketplaces and product grids with little prose, and catalogs are too large to scrape per page (model knowledge).
- C10. AI Overview as a section source. It is often absent, and async loads cost extra. Optional evidence only.
- C11. Cost. One page is a SERP at depth 20 ($0.004 live) plus twenty parses ($0.00015 to $0.0051 each), about $0.01 to $0.11. Time and tokens are the limit, not money (dataforseo.com pricing pages).
- C12. `required_ui_elements` clashes with the writer rule that a wireframe is "a hint, not a selector" (`write-content/kit/contracts.md`) and the audit rule banning counts. New wins, and both must change.

## 5. Keep and remove

Keep:
- Wireframing: section ids and the hook, the source-map sidecar, omission waivers, the traceability script, the batch model with `arch-template-build-batch`, business-record integration, the targeted route, pattern libraries as vocabulary.
- IA: URL Rule, Keyword Ownership and its script, the five-column tree, pageType, the navigation contract.

Remove:
- Wireframing: WebSearch discovery ("best [industry] website" finds showcases, not ranking pages), the three-competitor cap, degraded mode (clashes with S3), expert citations as section sources, "homepage excluded", the no-element-contract stance.
- IA: section lists, duplicated process text, in-fork questions, the parenthetical keyword form.

## 6. Split and dependencies

- D1. `integrations/dataforseo` with env rows and fixtures. No dependency.
- D2. Business records for GBP facts. Needs D1.
- D3. Local IA: roles, locks, page plan, single or multi-location, SAB, hub. Needs D2.
- D4. IA efficiency and trust factors on all routes. Same files as D3, so it runs after D3.
- D5. Wireframe contract and skill: routes, scripts, sidecar brief, gate tiers, hook. Needs D1 and D3.
- D6. Readers: write-content prep, compositions, landing wireframe and copy, test-verify, audit rules. Needs D5.
- D7. SEO planning, blueprint wiring and checkpoint. Needs D5 and D3. Also fix the e-commerce blueprint, whose prose contradicts its phase list.

Two schemas are the hubs: the page plan (F8) and the section brief (F2). Settle both in the chart before any leaf starts.

## 7. External operations needing proof

- E1. `POST /v3/serp/google/organic/live/advanced`, depth 20, `location_coordinate` for a small town: positions 11-20 returned, item types, radius unit (docs print "mm"), billed amount.
- E2. Same with `load_async_ai_overview: true`: hit rate and refund.
- E3. `POST /v3/on_page/content_parsing/live` on about 20 real ranking URLs, including a protected site and a category page: success rate with and without JavaScript, markdown or raw HTML for counting, tasks per call (docs conflict).
- E4. `POST /v3/business_data/google/my_business_info/live` by place id: `category`, `additional_categories`, `services` present.
- E5. Sandbox request shape for `doctor`, plus the real error bodies for bad auth and zero balance.
- E6. `bun run integration dataforseo doctor`, `bun run validators:verify-secret-env-index`, `bun test --isolate ./integrations/`.
