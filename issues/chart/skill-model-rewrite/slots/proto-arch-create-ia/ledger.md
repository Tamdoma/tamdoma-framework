# arch-create-ia rewrite ledger

Format: `fact → new location`. "same" means same file. Headings are given after `#`. Unchanged files are listed at the end.

## SKILL.md

- Frontmatter (all keys and values) and the `!` inject line → same, byte-identical (first 186 lines; checked with `cmp`)
- H1 "Website Information Architecture" → same
- Subroutines table: 6 columns, 15 ids, purpose, use-when, multi-fit=yes → same #Subroutines. Wording shortened.
- Catalog "key inputs" cells held parser leftovers (`business_model`, `confidence` in business-model; `business_type`, `confidence`, `clarification_needed` in business-type; `ecommerce_model`, `confidence` in ecommerce-model; `has_accounts = true`, `has_wishlist = true` in commerce-pages; `/locations/summit-nj/` in url-design) → removed from inputs. The output names moved to "key outputs" (they are the subroutine Output fields). `category_hub_pages` added to the plb/sab inputs from their Input tables.
- Catalog "key outputs" cells → same, filled with full Output enums from each subroutine's Output section
- BLOCKING PREREQUISITE blockquote (do startup and handoff validation before dispatch or local planning, otherwise silent data loss because inputs and output paths are not loaded) → same, plain paragraph after the Subroutines table
- Two See lines for common-boilerplate dispatch and subroutine-execution contracts → same #Dispatch and Local Planning
- Route with entries: array order, no substitution, startup first, read and execute each `subroutines/<partition>/<name>.md` inline, no reorder/skip/replace/whole-skill fallback → same #Dispatch and Local Planning
- Route without entries: local-plan from `handoff.objective` + resolved inputs. Whole-skill default route for full outcome, else best-fit subroutine or ordered set. `NEEDS_CLARIFICATION` only when no safe advertised route → same
- `execution_log_entry` yaml shape (`chosen_plan`, `rationale`) → same, verbatim
- Subroutine Execution Contract See line, Step 0 and Step 0.x before targeted dispatch, dispatch only requested subroutines, skip unrelated post-dispatch sequencing → same #Subroutine Execution Contract
- Step 0 heading and items 1-5 (read `$ARGUMENTS`, `HALT: MISSING_INPUT: [handoff_path]`, `$schema` = `handoff-v1`, extract `handoff.inputs.*`/`handoff.outputs.*`, `HALT: INVALID_HANDOFF`) → same #Step 0. Items 1-2 merged into one numbered line.
- Step 0.5 heading (verbatim), `business_data_path`, link to business-data-discovery.md, 5 data categories, skip categories already given → same #Step 0.5
- Step 1 heading, 4 inputs to check, use discovery results then previous deliverables, `HALT: MISSING_INPUT: [list]` → same #Step 1
- Step 2: load quickref decision tree, business-scope returns `{scope, has_ecommerce}`, 5-row kit table, scope-specific detection (LOCAL→business-type, NATIONAL→business-model, ECOMMERCE→ecommerce-model) "if needed by the process kit" → same #Step 2
- Step 3: follow kit, each kit has step numbering, mapping subroutines, template assignment, checklist. contracts.md holds registry, emoji legend, URL depth, nav ordering → same #Step 3
- Step 3.5: every page gets pageType, it drives composition strategy, CUSTOM/SECONDARY/named template definitions → same #Step 3.5
- `**Classification rules:**` table (8 rows, header and separator) → same, row-for-row identical (parser in render-ready-core.ts still yields 7 slugs)
- Template type registry output (chrome: header variant, footer variant, sidebar presence. Content area description) → same #Step 3.5
- Step 4: 5 template paths per scope, 5-column site tree per contracts.md, write `handoff.outputs.deliverable_path`, create navigation companion file → same #Step 4
- Final Step: log to `handoff.outputs.log_path` with Summary, Deliverables Created, Decisions, Handoff Notes → same #Final Step
- Return Format block `DONE` / `Log: [handoff.outputs.log_path]`, nothing else (no samples, explanations, summaries, next steps) → same #Return Format. "Do NOT include" became "Return only this. No ...".

## kit/quickref.md

- Frontmatter (version 2.0.0, skill, 7 library bindings) → same, unchanged
- Default-loaded, load libraries only for deeper reference → same intro
- Decision tree steps 1-4 (ECOMMERCE if primary online product revenue. LOCAL if physical locations or local travel, detect PLB/SAB. NATIONAL if national/multi-region with no customer-facing locations, detect B2B/B2C. Else ask. has_ecommerce for any scope, loads addon) → same #Scope Detection Decision Tree, as a numbered list without the code block
- Process Routing table → removed as a duplicate. The pointer "Kit routing table: SKILL.md Step 2" is in #Scope Detection Decision Tree. SKILL.md Step 2 holds the identical table.
- Keyword Format Cheat Sheet (10 rows) → same, verbatim
- Good IA (5) and Bad IA (5) → same #Quality Criteria, as two sentences lists
- Common Gotchas 1-6 → same, reworded
- When To Load Full Libraries (7 rows) → same, verbatim heading

## kit/contracts.md

- Frontmatter → same, unchanged
- Template Type Registry: Local 8, National 6, E-commerce 9 types with emoji and description → same #Template Type Registry and Emoji Legend, merged into one table with a Scope column. Per-scope SECONDARY page lists kept in the SECONDARY row. CUSTOM 5-7 max, exception for `category_hub_pages = true` kept in the CUSTOM row (Local).
- Unified Emoji Legend → merged into the same table (the Emoji and Scope columns are the legend)
- URL Depth Rules table → same, verbatim
- Navigation ordering for PLB, SAB, B2B, B2C, E-commerce, with TOP PRIORITY marker → same #Navigation Ordering Rules, one table. Bold item = top priority.
- Slug Format (5 rules + ✓/✗ examples) → same #Slug Format, one paragraph
- Navigation Output Contract (non-clickable: no URL, not counted, not in tree, breadcrumbs skip. Clickable: counted, in tree. Two code examples) → same, code examples verbatim
- Site Tree format line → same, verbatim
- pageType Values list → pointer to SKILL.md Step 3.5, plus "CUSTOM means unique layout per page" and "named template type matches TYPE column (e.g., SERVICE, LOCATION, PRODUCT)" kept in #Site Tree Format Specification
- Second Classification rules table → removed as a duplicate of SKILL.md Step 3.5. Its only extra content, the contact split (local PLB/SAB with location details, map, service CTAs → CUSTOM. National/ecommerce generic form-only → SECONDARY), is kept in #Site Tree Format Specification.
- Tree Structure Rules (├── └── │, indent to align, same depth aligns, exactly five columns) → same #Site Tree Format Specification
- NEW home for the Category Pages Rule (moved here from 4 files, see process-local, plb-locations, sab-service-areas, url-design) → #Category Pages Rule (Local)

## kit/process-local.md

- Frontmatter → same, unchanged
- Detect business type first via business-type subroutine → same #Business Type Detection
- PLB-1 count locations, single vs multi → same #PLB-1
- PLB-2 / SAB-3: 3-5 categories, each service is a page → contracts.md #Category Pages Rule (Local). Pointers in same #Shared Local Rules, #PLB-2, #SAB-3.
- Category Pages Rule (duplicated in both branches) → contracts.md #Category Pages Rule (Local)
- PLB-3 question text verbatim, SERVICE-LOCATION 3-level for competitive markets → same #PLB-3
- PLB-4 and SAB-5 template lists → same, tables. CUSTOM 5-7 limit and its exception moved to #Shared Local Rules (stated once).
- PLB-5 keywords (3 formats with examples) → same #PLB-5
- PLB-6 and SAB-7 navigation 5 items, geo hub first, before Services → same #Shared Local Rules. #PLB-6 and #SAB-7 name the hub.
- SAB-1 base location goes in parentheses → same #SAB-1
- SAB-2 parent geo county, see geo-hierarchy-guide → same #SAB-2
- SAB-4 question text verbatim, SERVICE-AREA-COMBO 3-level → same #SAB-4
- SAB-6 keywords → same #SAB-6
- Common Steps 3 (url-design, max 2, combo 3), 4 (site tree, format line, sections go in page detail tables not the tree), 5 (validate) → same, headings kept
- Common checklist 13 items → same #Common. "All URLs max 2 levels" and "CUSTOM <= 7" merged into one line. "Tree diagram included" and "correct emojis" merged.
- Category Hub checklist 4 items → "false: no category URLs" and "false: flat service URLs" are covered by the Category Pages Rule line in #Common. "Categories not in site tree" and "true: hubs exist and count in CUSTOM" kept as #Common items.
- PLB-specific 3 and SAB-specific 3 checks → same, verbatim meaning
- Good/Bad PLB and SAB quality criteria → same #Quality Criteria, one table

## kit/process-national.md

- Frontmatter → same
- Scope Characteristics, 6 contrasts → same, table
- Business model definitions B2B/B2C/B2B2C/D2C with examples → same #Business Model Detection
- NAT-B2B-1 to 6 (3-7 solutions, persona/problem grouping, URL patterns. 4-8 industries, cross-links, case studies URL. 3-5 pillars, 5-10 spokes, URLs, bidirectional links. Template list with CUSTOM 7-10 pages and emojis. 4 keyword formats. 7-item nav with dropdown contents) → same, headings kept
- NAT-B2C-1 to 5 → same, headings kept
- Common Steps 3 (max_depth 4, 8 URL patterns), 4 (national emoji set), 5 → same, URL patterns as a table
- Checklists Common 8, B2B 5, B2C 4 → same. The two pillar/spoke link lines merged. "Industry cross-links" and "case studies linked" merged.
- Good (5) and Bad (5) quality → same #Quality Criteria

## kit/process-ecommerce.md

- Frontmatter → same
- Scope Characteristics 6 → same, table
- Model definitions 4 → same #E-commerce Model Detection
- ECOM-1 levels, counts, URLs, size thresholds (<50 flat, 50-500 hierarchical, 500+ subcategories) → same, table
- ECOM-2 collections and brands URLs, cross-link → same
- ECOM-3 6 FUNCTIONAL pages with URLs and descriptions, 2 SECONDARY policy pages → same
- ECOM-4 guides/compare/blog with title patterns, URLs, links → same, table
- ECOM-5 8 types, CUSTOM 5-8 → same, table
- ECOM-6 6 keyword rows, functional pages no targeting (noindex or thin) → same, table
- ECOM-7 7-item nav and 3 nav tiers → same
- Common Steps 3 (max_depth 5, 9 URL patterns), 4 (emoji set), 5 → same
- Checklists Common 5, Catalog 4, Content-Commerce 3, Functional 3, Navigation 3 → same. Guide and comparison links merged into one line. Cart/checkout/account and shipping/returns merged.
- Good (5) and Bad (5) quality → same #Quality Criteria

## kit/process-ecommerce-addon.md

- Frontmatter → same
- When to use, extends not replaces, 4 examples → same #When to Use
- What gets added (5 items, categories only if 10+ products) → same, table
- What does not change (3 points) → same, heading kept
- ADDON-1 catalog-size table → same, verbatim
- ADDON-2 LOCAL and NATIONAL nav orders → same
- ADDON-3 per-product fields and cross-links → same
- ADDON-4 required cart/checkout, account/orders only if > 30 → same
- ADDON-5 policies if absent → same
- ADDON-6 add Shop branch with e-commerce emojis → same
- Checklist 7 items → same

## kit/architecture-template-*.md (5 files)

- All content → unchanged. They define output document formats.

## subroutines/detection/business-scope.md

- Purpose, When to Use (before business-type, first detection step) → same
- Input table 5 rows → same, verbatim
- LOCAL 7 indicators + examples, NATIONAL 7 + examples, ECOMMERCE 7 + examples → same #Scope Indicators, one table
- has_ecommerce rule and 5-row table → same. The Reasoning column was dropped: dropped as general knowledge, each reason only restated the row ("sells products online" / "no products sold online").
- Detection flow 6 steps (LOCAL first, then ECOMMERCE, then NATIONAL, has_ecommerce independent, question text verbatim) → same #Detection Flow, 4 steps
- 4 ambiguous cases with thresholds (2-3 states vs 10+) → same
- Output 4 fields with enums → same
- Validation checklist 7 items → covered by Detection Flow steps (extract geo/delivery, evaluate signals, has_ecommerce independent, ask if ambiguous, confirm final scope). Revenue model check is in the indicators.

## subroutines/detection/business-model.md

- Purpose, When to Use with 4 pattern summaries → same
- Input table → same
- B2B (7 indicators), B2C (6), B2B2C (5), D2C (6) with nav patterns and key page types → same #Model Indicators, one table
- Detection flow 5 steps and question text verbatim → same
- Output 2 fields and enums → same
- Validation 7 items → covered by Detection Flow steps 1-5 and "Confirm the final model"

## subroutines/detection/business-type.md

- Purpose, "Invoke during Step 1 of arch-create-ia" → same (wording kept, see report on Step 1 vs Step 2)
- Input → same
- PLB 10 example groups, SAB 10 example groups → same #Type Lists
- Detection keywords PLB 9, SAB 7 → same #Type Lists, Keywords column
- 5 ambiguous cases → same
- Detection flow 4 steps, question verbatim → same, 3 steps
- Output 3 fields → same
- Validation 5 items → covered by Detection Flow

## subroutines/detection/ecommerce-model.md

- Purpose, When to Use → same
- Input → same
- 4 models with indicators, nav patterns, page types, URL patterns, style examples (Amazon, Warby Parker, Etsy, Grainger) → same #Model Indicators, one table
- Detection flow 5 steps, question verbatim → same
- Output 2 fields → same
- Validation 7 items → product type, seller model, buyer, platform check folded into Detection Flow steps 1-3. Rest covered.

## subroutines/mapping/buying-guides.md

- Purpose, When (ECOM-4), Input 3 rows → same
- ECOM-4a: 1-2 guides per major category, 4 title patterns with intents, electronics example, at least 3 product links, informational or commercial intent, skip categories with < 5 products → same #ECOM-4a
- Checklist "No duplicate topics across guides" and "major categories have at least one guide" → same #ECOM-4a, as rules
- ECOM-4b: 3 patterns, max 3 products, 4 rules → same #ECOM-4b
- ECOM-4c URL table → same, verbatim
- ECOM-4d funnel diagram, example funnel code block, 3 prioritization rules → same #ECOM-4d. The generic 3-line funnel block became one sentence. The concrete example block is kept verbatim.
- ECOM-4e cross-link table 6 rows → same. "No orphaned content pages" from the checklist kept as a rule.
- Output 6 items → same
- Validation 7 items → each is a rule in ECOM-4a/4b/4c/4d/4e

## subroutines/mapping/commerce-pages.md

- Purpose, When (ECOM-3), Input 3 rows → same
- ECOM-3a 2 required pages with notes → same, merged table (Step column = 3a)
- Multi-step checkout = one FUNCTIONAL page, 3 example sub-URLs → same
- ECOM-3b 4 conditional pages → same, merged table (3b)
- ECOM-3c 2 policy pages typed FUNCTIONAL with notes → same, merged table (3c). FUNCTIONAL kept although process-ecommerce says SECONDARY (see report).
- ECOM-3d SEO directives and 8-row index table with rationales → same, Index column of the merged table plus one rationale paragraph
- Template Assignment → same
- Output 4 items → same
- Validation 8 items → each is a row condition in the merged table

## subroutines/mapping/content-hub.md

- Purpose, When to Use → same. The sentence "Content hubs build topical authority through systematic internal linking" is dropped: general knowledge, the Purpose line already says it.
- Input → same
- Step 1: 3-5 pillars, 5-10 spokes each, aligned to solutions/categories, 2,000-5,000 words, high-volume competitive keyword, volume > 1,000 or niche threshold, broad, commercial/informational not navigational, 4 example pillars → same #Step 1
- Step 2: 5-10 spokes, unique long-tail, intent mix, no shared keyword, 8 example spokes → same #Step 2
- Step 3: 4 linking rules → same, verbatim meaning
- Step 4: 4 phases, cadence 2-4 per month per pillar → same
- Step 5: strategies A and B with patterns, example table, choose one consistently, trade-off → same, one table
- pageType RESOURCE for pillar and spoke → same #Step 5
- Keyword assignment with examples, no cannibalization → same
- Output 8 items → same
- Validation 8 items → each is a rule in Steps 1-5. "Cross-links between sibling spokes" is folded into the Output internal-linking item.

## subroutines/mapping/industry-verticals.md

- Purpose, When to Use, equivalent of service-area pages → same
- Input → same
- Step 1: 4-8 industries, 4 rules, "Healthcare" > "Hospital Systems", 6 examples → same
- Step 2: at least 2 solutions, primary highlight, configurations, 3-row table → same
- Step 3: 4 items per industry, why it matters → same
- Step 4: 1-3 case studies, content gap note, social proof → same
- Step 5: URL table and hub/individual pageTypes → same
- Keyword assignment 3 patterns with examples → same, table
- Cross-link strategy 4 targets (2-4 solutions, 1-3 case studies) → same
- Output 8 items → same
- Validation 8 items → each is a rule in Steps 1-5

## subroutines/mapping/plb-locations.md

- Purpose, When (PLB-1 to PLB-3), Input 6 rows → same
- PLB-1 single vs multi with hub rule → same
- PLB-2 3-5 categories and the hierarchy shape (Services Hub → Category → Service) → same #PLB-2. The illustrative ASCII tree with placeholder names became that one-line shape.
- Category Pages Rule (false: groupings only, no URLs, not counted, not in tree, nav.md non-clickable headers, flat service URLs. true: CUSTOM hubs, flat services, counted in CUSTOM) and the `/services/[category]/[service]/` anti-pattern → kit/contracts.md #Category Pages Rule (Local), pointer in #PLB-2
- PLB-3 example combo URL, 3-level allowed, question → same
- Template table → same, verbatim
- Keyword formats with examples → same, table
- Output 6 items → same
- Validation 5 items → covered by PLB-1 to PLB-3 rules and the tables

## subroutines/mapping/sab-service-areas.md

- Purpose, When (SAB-1 to SAB-4), Input 6 rows → same
- SAB-1 base location in parentheses, example → same
- SAB-2 parent geo, wrong/right, geo-hierarchy reference, county example tree → same, example tree verbatim
- SAB-3 like PLB without location service pages by default, example hierarchy → same, example as one sentence
- Category Pages Rule and anti-pattern → kit/contracts.md #Category Pages Rule (Local), pointer in #SAB-3
- SAB-4 combo example URL, 3-level → same
- Template table → same, verbatim
- Keyword formats → same, table
- Output 7 items → same
- Validation 5 items → covered by SAB-1 to SAB-4 rules

## subroutines/mapping/product-catalog.md

- Purpose, When (ECOM-1), Input → same
- ECOM-1a thresholds table → same, verbatim
- ECOM-1b 3-8 departments, mutually exclusive, customer language, avoid 80%, 15-30% each → same
- ECOM-1c 3-10 categories, distinct, shopping terms, at least 3 products, 5-20 → same
- ECOM-1d only 500+, only categories with 15+, one level, 5-15 → same
- ECOM-1e one canonical category, collections for multi-fit with examples, one product = one URL anti-pattern → same
- ECOM-1f strategy table and decision rule → same
- ECOM-1g breadcrumb rules and example → same
- Output 6 items → same
- Validation 7 items → each is a rule in ECOM-1a to 1g. "Consistent depth across similar branches" kept as a rule in #ECOM-1a.

## subroutines/mapping/solution-hierarchy.md

- Purpose, When to Use → same. "This maps the core solutions..." is dropped: it duplicates Purpose.
- Input → same
- Step 1: 3-7, distinct, merge > 70% overlap, buyer naming, B2B/B2C framing examples → same
- Step 2: example tree, 3 grouping strategies → same, table plus a one-line example
- Step 3: 4+ features, under parent, max 2 levels, example URLs → same
- Step 4: 3 cross-link types, document them → same
- Step 5 URL table, sub-solution pattern and pageType → same
- Keywords with examples, topical not geo → same
- Output 6 items → same
- Validation 8 items → each is a rule in Steps 1-5

## subroutines/output/site-tree-diagram.md

- Purpose, When (Common Steps Step 4), Input 3 rows → same
- Format line → kit/contracts.md #Site Tree Format Specification (identical duplicate), pointer in same #Format
- Emoji legend (14 rows) → kit/contracts.md #Template Type Registry and Emoji Legend. "HOME only for root" kept in same #Format.
- Tree structure rules (5) → kit/contracts.md #Site Tree Format Specification
- Four full examples (Local SAB, Local PLB, National B2B, E-commerce) → same, verbatim
- Generation algorithm (JS buildTree) → same #Generation Algorithm, as 4 numbered steps with the same logic (root, CUSTOM hubs with URL-prefix children, standalone non-CUSTOM/HOME pages outside hubs). The JS syntax is dropped: general knowledge, the steps hold the same logic.
- Output → same
- Validation 8 items → "included in deliverable" in #Output. Five columns, HOME, └──, full hierarchy in #Format. Correct emojis per scope come from the contracts.md legend.
- Use `-` for no keyword → added to #Format. It was implicit in the examples and is now stated.

## subroutines/structure/url-design.md

- Purpose, When (Common Steps Step 3), Input 4 rows → same
- Depth rules per scope with all examples, including "E-commerce max_depth 3, exception 4-5" → same, table, every example kept
- Slug rules → kit/contracts.md #Slug Format (duplicate). The extra invalid example `/services/laser-hair-removal-1/` is kept in same #URL Format Guidelines.
- 9 hub pages and "hubs are CUSTOM" → same #Hub Pages, table
- E-commerce URL pattern table → same, verbatim
- Category hub rules (true and default false) → kit/contracts.md #Category Pages Rule (Local). The extra "visual groupings on the /services/ hub page" is kept in same #Hub Pages.
- Uniqueness JS check → same #URL Uniqueness, as one sentence with the same behavior (any duplicate is an error that lists the duplicates). The JS syntax is dropped: general knowledge.
- SEO considerations (5) → same #URL Format Guidelines. Keyword in URL, short but descriptive, flat product URLs for small catalogs. "Avoid stop words" and "match title intent" are in contracts.md #Slug Format.
- Output 3 items → same
- Validation 6 items → covered by the rules. "Product URL strategy consistent, not mixed" kept as a rule in #URL Format Guidelines.

## subroutines/targeted/apply-change.md

- All content → unchanged

## libraries/geo-hierarchy-guide.md

- Core principle (one level up) and 4 reasons → same #Core Principle, one sentence
- Examples table 5 rows → same, verbatim
- Keyword format, 3 examples, 3 reasons for the parentheses → same #Keyword Format
- Multi-county 3 rules and 3-county example → same
- 6 SERVICE-AREA page sections → same, numbered list kept
- Mistakes table 4 rows → same. "Targeting city level" and "Creating city pages" merged into one row.

## libraries/location-page-guide.md

- Definition (storefront, address, hours, parking, services) → same intro
- Keyword format and 3 examples → same
- 7 required sections → same, numbered list kept
- Mention surrounding areas and the example quote → same, quote verbatim
- 4 local details → same
- URL `/locations/{city-slug}` and 3 examples → same
- SERVICE-LOCATION rule, pattern, example, "only important services in competitive markets" → same

## libraries/content-hub-guide.md

- "What is pillar-spoke" definition and ASCII diagram → reduced to a 2-sentence intro. The diagram is dropped: general knowledge, the standard pillar-spoke concept.
- "Why it works" (topical authority, internal linking, keyword clustering, UX) → dropped: general knowledge, standard SEO rationale. "Distinct primary keyword per page" is kept in the intro.
- Pillar attributes table 7 rows (2,000-4,000 words) → same #Page Characteristics, Pillar column
- Pillar example (Home Security sections) → same #Page Characteristics
- Spoke attributes 6 rows (800-1,500 words) → same #Page Characteristics, Spoke column
- 5 example spokes → same
- Pillar count 3-5, more than 5 dilutes, size table 3 rows → same #How Many Pillars?
- Spokes min 5 / target 7-8 / max 10, under 5 too few, start with highest-value → same #How Many Spokes Per Pillar?
- Linking rules (required 2 with contextual anchor, recommended 2, sparingly 1) → same, table
- Link implementation diagram → dropped: general knowledge, it only illustrates the 5 rules in the table
- Planning steps 1-5 (1-2 spokes/week, update pillar per spoke, quarterly refresh, 4 prioritization criteria) → same #Content Planning Process
- URL options with patterns, examples, pros/cons, decision rule (3+ pillars with 7+ spokes → hierarchical) → same, one table
- Mistakes table 7 rows → same. The "why it fails" text is folded into the Mistake cell.
- Metrics table 6 rows with targets (top 10 in 6 and 3 months, 2+ internal links) → same #Measuring Success. "What to Track" was folded into the Metric cell.
- Tracking approach 4 steps → same, one paragraph

## libraries/ecommerce-ia-guide.md

- MECE definition and test → same #MECE. Short definition kept, the expanded explanation of each letter is dropped: general knowledge.
- Balanced depth problems table 3 rows → same
- Depth by catalog size 5 rows → same, verbatim
- Naming table 4 rows, research approach → same #User-Centric Naming, inline
- Category vs product ranking examples → same #Category Page SEO
- Category optimization 6 rows (150-300 words) → same, table
- 4 category mistakes → same
- Filters vs categories table, crawlability 4 rules (5×10 = 100,000), implementation block, exception → same #Faceted Navigation, one paragraph with all URLs
- "Why breadcrumbs" 3 purposes → dropped: general knowledge, standard breadcrumb benefits. The schema purpose stays in the rules table (rich snippets).
- Breadcrumb rules 4 rows → same, table
- Multi-path products → same
- Funnel diagram → same #Content-Commerce Integration, one line
- Buying guide 5 attrs, comparison 5 attrs → same, one two-column table
- Blog topic table 4 rows → same
- Product-level 4 and category-level 3 cross-link patterns → same #Cross-Sell / Upsell in IA, one table
- IA implications 4 bullets → same, one sentence
- Pagination problem, 3 options with trade-offs → same #Pagination Strategy
- 5 implementation rules (24-48 per page) and URL pattern block → same, block verbatim

## libraries/industry-page-guide.md

- Purpose paragraph → same intro, shortened
- 5 creation triggers (3+ customers ...) and the "do not create generic" rule → same #When to Create Industry Pages
- 7 required sections in order with all guideline rows, examples (headline/subheadline, 67%, before/after, Procore/Bluebeam/PlanGrid, HIPAA/SOC 2/GDPR, ROI calculator, logo strip) → same #Required Sections. "Purpose:" lines folded into each item.
- Terminology do/don't 4 rows → same #Content Strategy, one sentence
- 3 benchmark examples, source rule → same
- Compliance per 4 industries → same, verbatim
- Links FROM 5 rows and TO 5 rows → same #Cross-Linking Strategy, one table with a Direction column
- Primary/secondary/long-tail keyword tables 9 rows → same #Keyword Patterns, one table with a Tier column
- Mistakes 7 rows with why/correction (15+ pages, start with 3-5, refresh annually) → same #Common Mistakes

## libraries/national-keyword-guide.md

- Core principle → same intro
- 5 keyword types, 25 pattern rows, page mapping per type, monitor competitor brand ranking → same #Keyword Types for National Brands, one table
- Intent mapping 4 rows → same, verbatim
- Cluster definition, 4 build steps, email example 8 keywords with intents → same #Keyword Clustering
- Long-tail table 3 rows and 3 benefits → same
- Cannibalization problem, 4 rules, 3 detection signs → same
- B2B 6 and B2C 6 pattern rows → same, one table with a Model column

## libraries/product-page-guide.md

- 7 required elements with every guideline (50-70 chars, 150 words, 2-3 secondary keywords, at least 3 images, WebP/JPEG, CTA rules, spec table rules, review rules) → same #Product Page Required Elements, one table
- Description pattern block → same, verbatim
- Spec example table → same, one line
- Variant same-URL rule, CORRECT/INCORRECT block → same, block kept. The per-line reasons moved into the sentence above it.
- 3 scenarios for separate variant URLs → same
- Canonical examples → same, one line
- Variant image update (UX, client-side) → same
- Title tag and meta formulas with examples → same #SEO for Product Pages
- Keyword targeting 4 rows → same
- Unique descriptions do/don't 4 rows → merged into element 2 of the required elements table
- Product/Offer, AggregateRating, Review JSON → same #Schema Markup as a field table with the same field names, types and example values. The JSON syntax is dropped: general knowledge, Schema.org JSON-LD syntax.
- Rich snippet benefits 4 → same #Schema Markup, one parenthetical
- Cross-sell 4 patterns and upsell 2 patterns with source, display, placement, example (2-3, 4-8 carousel) → same #Cross-Sell and Upsell Patterns, one table
- Out-of-stock never 404, 5 actions → same #Out-of-Stock Handling
- Discontinued 301 after 3-6 months, schema `Discontinued` → same
- Content depth summary 7 rows → same, verbatim

## scripts/.gitkeep

- Unchanged
