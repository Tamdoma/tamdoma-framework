# Map A: serp-wireframing + ia-revamp

Evidence: Explore inventories 2026-11-14 (wireframe consumers, IA skill, build rules), DataForSEO docs read 2026-11-14 (URLs below), direct reads of arch-create-wireframe/SKILL.md and arch-create-ia/SKILL.md. Patent/leak research still running at writing; marked model-knowledge where used.

## A. Facts that shape the forks

- A1 Integration pattern already solves the `.env.example` ask. `integrations/<slug>/config.yaml` declares `credentials.*_env`; integration-contract.md:31 collects every such name from active/planned integrations into root `.env.example`, and `_shared/libraries/secret-env/scripts/verify-secret-env-index.ts` fails on drift (env-example-drift). So `integrations/dataforseo/` with `status: active` forces the `.env.example` entry; no separate step. Commands run as `bun run integration dataforseo <cmd>` (package.json `integration` → integrations/_runner.ts). pagespeed is the closest model (api_key_env, doctor + collect, RETRY_WAITS_MS with structured warn logs, commands/collect.ts).
- A2 DataForSEO auth is Basic login + API password (docs.dataforseo.com/v3/auth/), so two env names (e.g. `DATAFORSEO_LOGIN`, `DATAFORSEO_PASSWORD`). Base `https://api.dataforseo.com/v3/`; sandbox `https://sandbox.dataforseo.com/v3/` is free and returns dummy data with the production shape (v3/appendix/sandbox/).
- A3 SERP: `POST serp/google/organic/live/advanced` takes `keyword`, `location_code` | `location_name` | `location_coordinate` ("lat,lng,radius"), `language_code`, `depth` (default 10, max 200), `device`, `load_async_ai_overview` (+$0.002), `people_also_ask_click_depth`. Item types include organic, ai_overview, people_also_ask, images, video, short_videos, local_pack, map, popular_products, discussions_and_forums, perspectives. Live $0.002 per SERP of 10 results (dataforseo.com/apis/serp-api). Depth 20 covers the page-2 test signpost S1 needs.
- A4 Page parsing: `POST on_page/content_parsing/live` returns `page_content` blocks with `h_title`/`level`, `table_content`, optional `page_as_markdown`; `on_page/instant_pages` returns `htags`, `images_count`, word count. Neither documents video, list, accordion or FAQ counts (UNCONFIRMED). The framework's browser-core connector (canonical operations navigate/eval/snapshot) can count rendered DOM blocks with no paid call.
- A5 Authority: Backlinks `summary/live` returns `rank` 0-1000 (price UNCONFIRMED, may need its own plan); Labs `domain_rank_overview/live` $0.012/task. The brief's "DA > 75" names a Moz metric DataForSEO does not sell.
- A6 GBP: `POST business_data/google/my_business_info/live` returns `category`, `additional_categories`, `category_ids` for a business by name+location or `cid:`/`place_id:`. This is the data the local IA spec needs, and signpost S4 wants the agent to propose it into `/.spec/shared/business/` for operator approval. No business record field holds GBP categories today (IA inventory: GBP appears only at detection/business-scope.md:32).
- A7 Wireframe today is a section list per template type, by design: SKILL.md description "No element contracts, no paragraph mandates - just section identity and sequence", v3.0.0. Output `wireframes/<template>.md` with a numbered `## Sections` list, a `_section-source-map/` YAML sidecar, `_section-research.yaml`, `_wireframe-notes.md`. Gate: finalize/section-traceability + scripts/verify-section-traceability.ts (halts SOURCE_MAP_MISSING, UNBACKED_SECTION, INVALID_SOURCE_TIER, UNADDRESSED_CONSENSUS_SECTION). Hook validate-section-contract.ts parses `## Sections` numbered list; the same regex is duplicated in verify-section-traceability.ts:79-85.
- A8 Readers: write-content extract-unit-specs.md:219-236 globs `wireframes_path/*.md`, reads frontmatter `template-type`, `parse_sections_list()`; section IDs travel as `<!-- section: id -->` markers read by dev-build-astro extract-template-family.ts:70, check-extracted-entries.js:79, write-review-copy check-review-edit.ts:37, design-create-components content-shape-extraction.md:54. No reader reads the sidecars. test-audit-technical-seo planning reads `ia_path` only, not wireframes, and reads slugs from IA rather than deciding them.
- A9 IA: routes default (local: business-type, plb-locations, sab-service-areas, url-design, site-tree), ecommerce, national-brand, targeted. Kit holds four process files plus five architecture templates that restate subroutine steps; scope-check order already disagrees between detection/business-scope.md:77-79 and kit/quickref.md:20-31. Categories get no URL when `category_hub_pages = false` (plb-locations, sab-service-areas). IA rows are parsed by `parseIaRows` (write-content/scripts/map-unit-types), also used by check-keyword-duplicates.ts.
- A10 Build rules: meta-update-skill-subroutines Step 8/8.1 (route variants, context_targets when context_loading is conditional), catalog table sorted and path-checked (dispatcher-contract.md:130-146), subroutine specs need ≥3 procedure steps starting with input validation, MISSING_INPUT halt, metadata_boundary for downstream .md. Guide vs schema disagree on required frontmatter and description length (creating-skills.md:40-45 vs skill.schema.yaml:5-23). New skill `.ts` files are not type-checked unless added to the fixed `skills:typecheck` list (LESSONS.md:291). Routed subroutine manifests replace the skill manifest (LESSONS.md:69); dropped keys leave catalog rows stale (:105).

## B. Material forks

serp-wireframing
- W1 Wireframe unit: per page with a target query (S2) vs per template type (today) vs template base plus per-page section overrides. Per page fits the SERP data; it breaks write-content's `template-type` keying and multiplies compositions. Overrides keep readers but add a merge step. Breaks later: per-template wireframes for 40 service×town pages would share sections that Google treats differently.
- W2 Where the new per-section fields live (heading directive, resolution brief, UI elements, word range, banned topics): in the wireframe .md under each numbered section, vs a YAML sidecar per page next to `_section-source-map`, vs one JSON per page parsed by a script. The hook and two readers parse the numbered list, so the list must stay; a sidecar invites drift between list and sidecar unless one script writes both.
- W3 SERP capture owner: scripts in arch-create-wireframe/scripts calling the integration (fetch, cache, count), vs the integration owning analysis commands. Pattern: integrations are app bridges; analysis belongs to the skill.
- W4 Page parsing source: DataForSEO content_parsing/instant_pages vs browser-core render and DOM count vs both (DataForSEO text, browser-core element counts only when the SERP shows media). UI-element counts are UNCONFIRMED in DataForSEO.
- W5 Outlier and authority rule: paid authority metric (Backlinks rank or Labs) vs statistics on the scraped pages only (word-count median and spread, known reference domains list). Statistics cost nothing and need no second API plan.
- W6 Negative space: page-2 vs top-5 differential (brief) feeds both banned topics and the S1 punish test. Needs depth 20 on every scraped query. Which topics count as "consistently on page 2": a named default per S5.
- W7 Old subroutines fate: research/page-section-intelligence (353 lines, WebSearch + browser) replaced; definition/section-skeleton, patterns/section-referencing reduced to fixed pages (S2); prep/compute-template-batches and arch-template-build-batch kept or replaced by per-page units; traceability gate kept and retargeted to saved SERP files.
- W8 Route design: one universal SKILL.md plus routes per site type (local, national, ecommerce) that differ only in location scope and page roles, vs routes per blueprint phase. Brief says engine identical, so routes may collapse to one route plus a scope parameter, which contradicts the operator's "subroutines per site type" unless per-type rules exist (GBP H2 locks are local-only).
- W9 Readers: write-content consumes word range, directive, banned topics; compositions consume UI elements and image counts; design-bootstrap-image-slots; SEO planning consumes image slots and FAQ elements for schema. Each reader's change is a leaf.
- W10 Mid-build projects (S6 sub-point): rerun wireframing vs readers accept both formats.
- W11 Cost guard: per-build spend cap enforced by the script (count calls before running, refuse over cap) vs report only.
- W12 SEO planning: brief section 4 is mostly already true (slugs from IA, no section edits). Real changes: read wireframes for media and FAQ schema; who owns Title/H1 (wireframe heading directive for H2/H3 only; H1 stays SEO planning's meta-mapping).

ia-revamp
- I1 Page role: new `page_role` column vs extend existing TYPE/pageType vocabulary (gbp_landing, brand_home, trust, support_hub). A new column touches parseIaRows and every IA reader; pageType already drives unit types (lesson 2026-10-05).
- I2 Single vs multi-location: PLB route already maps locations; the change is homepage role (GBP landing for one location, brand page for many) and H1/H2 locks. Detection: a business record field vs an operator question at IA start.
- I3 GBP H2 locks: where recorded (IA row field vs business record read by wireframing), and how the S1 punish test overrides (wireframing owns it, since it holds page-2 data).
- I4 Profit filter: business record list of unwanted services read by mapping subroutines.
- I5 Trust: pages (about/credentials) are IA's; trust sections on core pages are wireframing's universal rule where research shows need (S7). Split ownership explicitly.
- I6 Support hub: reuse content-hub mapping (national has `/resources/`) for every route, footer-only nav placement, empty at launch; navigation.md placement field.
- I7 Efficiency: delete kit process files that restate subroutines, fix scope-check order, one source per rule; measure as fewer files loaded per route and one fewer agent pass, not seconds.
- I8 GBP fetch: who calls `my_business_info` and writes business records (info-gathering-research phase, admin-add-business-records, or IA itself). Business records are create-only via admin-add-business-records.

## C. Practitioner questions

- Is SERP consensus copying the goal, or the floor plus information gain? Content-scoring tools (Surfer, Clearscope) push consensus; critics argue it produces sameness. The brief does both; the order matters for the writer brief.
- Local SERPs for "service city" often show directories and the map pack on top; top-10 organic may be Yelp/Healthgrades. Do directory pages count toward section consensus?
- A query's SERP is one day's snapshot. Cache lifetime and rerun policy?
- Mobile vs desktop SERP differ for local; which device?

## D. Claims to correct or prove

- D1 "DA > 75": Moz metric, not in DataForSEO (A5). Replace with an available measure or statistics.
- D2 DataForSEO "rendered DOM elements" counts (videos, accordions, lists): not documented (A4).
- D3 `contentEffort`, information gain patent, `clutterScore`: model knowledge says contentEffort is a leak attribute ("LLM-based effort estimation for article pages") and the information-gain patent covers next-document selection in an assistant, not proven web ranking; awaiting research with sources. Useful as design rationale, never as a gate.
- D4 Word-count targets: Google says word count is not a ranking factor (model knowledge, to source). Word ranges are a writer budget, not an SEO rule.
- D5 SEO Planning "never renames sections": already true (A8).

## E. Keep vs remove

Keep: section IDs and markers contract; numbered `## Sections` list (hook, readers); traceability gate idea and source tiers; fixed-page pattern libraries for about/contact/legal/hub; targeted/apply-change. Remove or replace: WebSearch competitor research, guessed competitor counts (max_competitors_per_template 3), template-only unit where pages have queries, kit process text that restates subroutines (both skills).

## F. Proposed split

1. dataforseo-integration (prerequisite): `integrations/dataforseo/` config, doctor, serp, page-parse, business-info commands, retries, `.env.example` via the verifier. Proof: sandbox shape now, live calls after N1.
2. business-records-gbp: GBP category, additional categories, services, unwanted services, location count fields in business records; fetch through 1. Blocked by 1.
3. ia-local-route: GBP landing role, H2 locks, profit filter, trust page, support hub. Blocked by 2.
4. ia-efficiency: one source per rule across routes, scope order fix. Independent.
5. wireframe-serp-capture: scripts that fetch, cache and count per page. Blocked by 1.
6. wireframe-skill-rework: universal SKILL.md, subroutines, output contract, gate. Blocked by 5 and the IA contract in 3.
7. readers: write-content, compositions, image slots, dev extraction. Blocked by 6.
8. seo-planning-inputs: wireframes input for media/FAQ schema. Blocked by 6.

## G. Operations needing proof (all wait on N1 except sandbox and locations)

`POST serp/google/organic/live/advanced` (depth 20, location_coordinate and location_code, load_async_ai_overview); `POST on_page/content_parsing/live`; `POST on_page/instant_pages`; `POST business_data/google/my_business_info/live`; `GET serp/google/locations/us` (free); Backlinks `summary/live` only if W5 picks it; `bun run integration dataforseo doctor`.

## H. Patent and leak research (returned after writing; read 2026-11-14)

- Information gain, US11354342B2 (patents.google.com/patent/US11354342B2/en): claim 1 is an automated assistant choosing the next document by information gain over documents already shown; search ranking appears only in a dependent claim. Use in web ranking unconfirmed. Design use: rationale for "say something the top 10 do not", never a gate.
- contentEffort: leak field in QualityNsrPQData, "LLM-based effort estimate for article pages" (google-api-content-warehouse.hexdocs.pm 0.4.0). Weights and use unconfirmed (Hobo, Searchable). Design use: original data, expert input, custom visuals as a cheap bet.
- clutterScore exists: QualityNsrNsrData "Delta site-level signal in Q* penalizing sites with a large number of distracting/annoying resources" (site level, not navigation clutter as the IA brief frames it). titlematchScore, siteAuthority, smallPersonalSite, chardEncoded exist. siteFocusScore/siteRadius only via iPullRank (practitioner).
- Query fan-out: documented in developers.google.com/search/docs/appearance/ai-features ("issuing multiple related searches across subtopics"). Design use: one self-contained section per subtopic.
- Passage ranking documented (ranking-systems-guide). Word count: Google "(No, we don't.)" prefer a word count (creating-helpful-content). So depth ranges are a writer budget only (D4 confirmed).
- Content-score consensus: Ahrefs study (ahrefs.com/blog/seo-content-score-study/, May 2025) found weak correlations for Surfer, Clearscope, Frase and others. Consensus sections are a floor, not a target.
- GBP categories: Google lists relevance, distance, prominence (support.google.com/business/answer/7091), categories not named; Darren Shaw (Whitespark, 2025) ranks primary category as top factor (practitioner).
