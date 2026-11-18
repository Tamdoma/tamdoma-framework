# Intake: serp-wireframing

## Scope

Revamp the wireframing phase for every website buildout (local, national/B2B/SaaS, e-commerce) into a data-driven SERP process backed by DataForSEO, and streamline the SEO Planning phase to technical output that never mutates wireframe sections. DataForSEO becomes a standing entry in `.env.example` for reuse by later blueprints. The main wireframing skill keeps only universal rules and routes everything else to subroutines by site type and blueprint phase, built to the framework's existing skill, subroutine and script patterns. Useful parts of the current wireframing process merge in; on principle clashes the new process wins. Proposed grouping: one chart, split into destinations after the map.

## Provenance

- Operator: 2026-11-14 door message (chart-issues invocation, slot setup and notes)
- Operator: 2026-11-14 mid-turn message 1 ("technical aspects must fit the framework")
- Operator: 2026-11-14 mid-turn message 2 ("technical aspects" defined)
- Operator: 2026-11-14 mid-turn message 3 (ignore URL structure, recorded in ia-revamp/INTAKE.md)
- Operator-placed material: `wireframe-change.md` at repo root (committed in 84e53c1e11), an earlier wording of the pasted brief

## Source: operator 2026-11-14 door message

- Spawn slot B consultant, which is Codex, default model, slot C consultant, which is Pi with default model, and slot D consultant, which is Claude Code with Fable 5.2 on high effort. Slot D is the most creative model, so put a little bit more weight into its decisions. Manual mode (no autopilot charting)
- I want to revamp the wireframing phase for all website buildouts.
- Below is the prompt that the other agent, where I was doing research, gave me. Most of it is correct but don't take anything for granted. Instead of that let's chart out every piece including the ones below if needed but also whatever else you think might be important because you have the knowledge of the entire framework.
- My intent is to have data for SEO integrated into the framework, and then what we need to do is we need to have data-driven approach based on what's being done below.
- Even outside of this specific blueprint, we need data for SEO to be a staple in the .env example file so we can put the API key there quickly. This is because we will be using it for multiple blueprints in the future.
- Also, when you're doing research, focus on Google Engineer patents that are mentioned in the brief below.
- Make sure everything is modular, which means that the main wireframing skill should always be the skill that encompasses everything. So only the rules that encompass everything and then split everything into subroutines based on what we are doing, like the type of the website. Use all of the framework techniques, do not come up with stuff unless it's necessary. That means you're calling in subroutines as subcommands inside of the skill, based on what needs to be called, based on what phase of what blueprint we are in.
- Look at how the skills look like and look at skill-generation and subroutine-generation rules inside of the framework.
- If there is anything useful in the current wireframing process, we can try merging it, but without overcomplicating the whole thing. If the principles clash, give more weight to the new process we're building (example: gap analysis on the old vs what shouldn't be here from the new process)


------ From the agent -----

# Wireframing & SEO Planning Redesign: Universal SERP Intent-Shape System

## 1. Main Intent

Currently, the wireframing phase relies on agents eyeballing a handful of competitor sites and guessing which sections a page needs. We are replacing that guesswork with **automated SERP reverse-engineering powered by the DataForSEO API**.

Instead of inventing sections arbitrarily, the wireframing skill will pull live Google search results (Page 1) and scrape the top 10 organic pages for each target keyword. It will identify the mandatory sub-topics ("intent shapes") Google rewards, rescue high-value granular problem triggers (Information Gain), count and assign required UI elements (images, videos, comparison tables, diagnostic accordions, lists), calibrate realistic section word budgets, and compile a **Negative Space Blacklist** so downstream writers never add off-topic drift.

Because Wireframing now locks the topical section structure and heading goals from empirical search data, the downstream **SEO Planning** phase is streamlined to handle technical metadata, flat URL slugs, schema, and core internal linking without renaming or clashing with wireframe sections.

---

## 2. Universal Scope Across All Website Types

While local service examples appear below, this exact workflow applies universally across **every website type we build**:
* **Local Business Websites** (e.g., *Botox in Summit, NJ*, *Emergency Roof Repair Houston*)
* **National, B2B & SaaS Websites** (e.g., *Automated AP Invoice Software*, *SOC 2 Compliance Platform*)
* **E-Commerce Websites** (e.g., *Compact Standing Desks for Small Bedrooms* — category, collection, and product landing pages)

The core engine remains identical across every vertical. Only the **search location scope** sent to DataForSEO (city/radius coordinates for local vs. country-wide for national/e-commerce) and the **page list** selected by the operator change.

---

## 3. What Needs to Be Done in the Wireframing Phase

### Step 1: Operator Intake (Pages & Search Scope)
Before executing DataForSEO calls, the agent confirms with the operator:
1. **Target Pages & Primary Queries:** Which specific pages require wireframes in this run (e.g., Single-Location Homepage, Location Pages, Core Service Pages, SaaS Feature Pages, or E-Commerce Category Pages) and the primary target keyword for each.
2. **Geographic Scope:** Exact city/region coordinates (for local builds) or national/country code (for national, B2B, and e-commerce builds).

### Step 2: Scrape the SERP & Top 10 Pages (DataForSEO API)
For each page in the batch, query DataForSEO to harvest two data layers:
1. **SERP-Level Modules (Pages 1 / Positions 1–10):**
   * Capture universal SERP features ("Glue" signals): AI Overviews (AIO) consensus points, People Also Ask (PAA) questions, Image Packs, Video Carousels, Local Map Packs, Shopping/Product grids, and ranking Reddit/Forum threads.
   * Capture basic ranking metadata (rank position, domain authority/backlink tier where available, titles, and snippets for positions 1–20).
2. **Rendered On-Page DOM & Elements (Top 10 Organic Pages):**
   * Scrape the full content and structural elements of the top 10 organic URLs:
     * Complete heading hierarchy (`H1`, `H2`, `H3`) and the text passages beneath each heading.
     * Media counts: total content images, custom diagrams/galleries, embedded videos, and interactive maps.
     * Functional UI blocks: comparison tables, bulleted/numbered lists, FAQ accordions, pricing/spec matrices, interactive calculators, trust/credential badges, and review blocks.

### Step 3: Classify, Filter & Synthesize the Wireframe
The agent processes the scraped data into an ordered page wireframe using five rules:

1. **Mandatory Breadth Sections (Consensus & Fan-Out Facets):**
   * Cluster competitor sections and SERP modules into distinct user sub-intents (e.g., visual/structural specs, operational friction/risks, suitability/compatibility, transparent pricing, experiential proof).
   * Any sub-intent cluster appearing across **most of the top 10 pages ($\ge 60\%$)**—or highlighted directly in the AI Overview—becomes a **mandatory section** in the wireframe.
2. **Harvest Granular Problem Triggers (Information Gain Rescue):**
   * Look beyond broad headings during the top-10 scrape to extract domain-specific identifiers, exact troubleshooting symptoms, technical tolerances, compatibility parameters, or edge-case failure modes that users search when facing an immediate problem.
   * Pay special attention to **low-authority domains or forum threads ranking on Page 1**: they beat bigger brands because they answer these exact micro-problems. Flag these granular triggers as high-priority **Information Gain** requirements even if fewer than 6 competitors include them.
3. **Assign Required UI Elements & Structured Reference Blocks:**
   * Map concrete UI requirements to every section based on SERP and competitor evidence (boosting Google's `contentEffort` and structured passage extraction):
     * Specify target **image counts** or **video embed slots** when SERP image/video carousels appear.
     * Whenever ranking pages present multi-variable trade-offs ($\ge 3$ options across $\ge 2$ criteria), pricing tiers, dense technical parameters, or symptom-to-solution mappings, automatically mandate a structured reference block (`table` or `accordion`) pairing each trigger/option directly with its resolution.
     * Assign `numbered_list` strictly for sequential procedures and `bullet_list` for non-sequential specs.
4. **Calibrate Section Depth (Discount Authority Outliers):**
   * Assign a concise word-count range to each section based on non-outlier Page 1 winners:
     * **Ignore Encyclopedic Giants:** Discount massive reference domains (like Wikipedia or `DA > 75` media giants) so we never copy 2,000-word history lessons.
     * **Ignore Thin Brand Monopolies:** Exclude giant household brands ranking on brand fame with only 1–2 sparse sentences per section.
5. **Compile the Negative Space Blacklist (Anti-Drift):**
   * Run a differential check comparing **Page 1 winners (positions 1–5)** against **Page 2 stragglers (positions 11–20)**.
   * Flag off-target trivia that appears repeatedly on Page 2 but is absent from the top 5 (e.g., celebrity trivia, ancient industry history, generic dictionary definitions).
   * For commercial/transactional pages, also blacklist free "do-it-yourself" tutorials that attract non-buyers and dilute commercial intent.

### Step 4: Produce the Wireframe Contract Output
Output an ordered list of named sections per page (plus page-level media/asset totals). Every section object must contain:
* **`section_name`:** The shared contract identifier used by Copywriting, Design, and Development.
* **`heading_directive`:** The concrete user question, decision criterion, or outcome the `H2`/`H3` must address (never a bare noun like *"Overview"* or *"Pricing"*).
* **`resolution_brief`:** What decision or anxiety this section resolves, mandatory granular parameters/entities to include, and a **first-sentence verdict directive** so the writer answers immediately in sentence one.
* **`required_ui_elements`:** Explicit structural blocks and media counts (e.g., `1 comparison_table`, `2 custom_images`, `1 video_embed`, `4 faq_accordions`).
* **`depth_word_range`:** Minimum and maximum word target to keep the passage dense and self-contained.
* **`banned_topics`:** Negative space blacklist items forbidden on this page/section.

---

## 4. What Needs to Be Done in the SEO Planning Phase

Because Wireframing now ingests live SERP data and defines the exact heading vectors and topical sections, **SEO Planning must never add, delete, or rename wireframe sections**.

Streamline SEO Planning so it consumes the IA + Wireframing outputs and produces strictly technical on-page SEO deliverables:
* **Flat, 1:1 Root-Level URL Slugs:** Strip unnecessary nested subfolders (e.g., use `/botox-summit-nj/` or `/standing-desk-small-bedroom/` instead of `/services/aesthetic-treatments/injectables/botox/`) locked 1:1 to the primary target query.
* **1:1 Title Tags & H1 Locks:** Formulate exact-scope `Title` and `H1` tags aligned with the target query without stuffing secondary services onto the same URL.
* **Meta Descriptions & Social Preview Tags.**
* **JSON-LD Structured Data Plans:** Map exact schema types to the page and its wireframe elements (`LocalBusiness`, `MedicalBusiness`, `Service`, `Product`, `FAQPage`, etc.).
* **Media SEO Specs:** Descriptive filenames and alt-text targets mapped to the image/video slots declared in the wireframe.
* **Core Internal Linking Map:** Contextual link targets and anchor rules connecting the site's core buildout pages.

---

## 5. How Downstream Phases Are Affected

* **What Stays the Same:** `section_name` remains the universal contract across the pipeline. Automated gates stay strictly structural (verifying file existence, schema validity, and SERP research traceability without judging prose style).
* **Copywriting:** Receives a high-precision engineering brief per section. Writers write self-contained passages under each `section_name`, open with a direct factual answer in sentence one, weave in the granular problem triggers, stay inside the word budget, and omit all `banned_topics`.
* **Design System, Components & Mockups:** Designers know upfront which sections require comparison tables, diagnostic accordions, step lists, trust badges, video containers, and exact image counts—eliminating layout guesswork.

---

## 6. Verification Criteria (How to Tell the Change Worked)

1. Every wireframed page (including single-location homepages, service pages, product/category pages, and location pages chosen by the operator) traces directly to saved DataForSEO SERP + Top-10 scrape data.
2. Every wireframe section includes `section_name`, `heading_directive`, `resolution_brief`, `required_ui_elements`, `depth_word_range`, and page/section `banned_topics`.
3. Granular problem triggers or multi-variable comparisons discovered in the scrape are paired with structured UI blocks (`table` or `accordion`).
4. SEO Planning outputs flat 1:1 root-level slugs, metadata, schema, and internal links with zero mutations to wireframe section names or order.

## Source: operator 2026-11-14 mid-turn message 1

I forgot to add that all of the technical aspects must fit the framework and not invent new mechanisms.

## Source: operator 2026-11-14 mid-turn message 2

When I say technical aspects, I mean subroutines, scripts, how the skills are built,  etc. Do it all according to the framework patterns.

## Agent findings

- `wireframe-change.md` (repo root, 108 lines, committed in 84e53c1e11) is an earlier wording of the pasted brief (line 18 "Right now, the wireframing phase relies on agents eyeballing..." vs pasted "Currently, ..."; line 88 SEO Planning "uses the DataForSEO data" where the pasted brief says it "consumes the IA + Wireframing outputs"). Pasted brief is treated as current; the file is operator-placed material for research.
- No DataForSEO reference exists in framework code or `.env.example` (grep 2026-11-14). The only mentions are chart records: `issues/chart/client-voice-writing/forks/voice-voc.md:61` records the operator's earlier lock that DataForSEO lands as `integrations/dataforseo/` per framework integration rules, with nothing blocking it.
- Integrations live under `integrations/<slug>/` (lens, pagespeed, portal, seo-spider, formspark, hyperframes) per `integrations/docs/README.md`; `.env.example` groups keys by account/integration with comment headers.
- Current wireframing skill: `.claude/skills/arch-create-wireframe/` with kit (contracts, process-wireframing, quickref, wireframe-template), libraries (section-patterns, national-, ecommerce-), subroutines (prep, research, patterns, extraction, definition, finalize, targeted) and scripts (verify-section-traceability). SEO planning lives in `test-audit-technical-seo` (planning mode). Related: `arch-create-ia`, `arch-design-landing-wireframe`, `write-content`, `design-create-compositions`.
- Lessons relevant to subroutine/manifest edits: LESSONS.md:67, :69, :89, :105 (stale kit docs, routed manifest replacement, dead variant conditions, stale catalog rows) and :291 (new skill `.ts` scripts are not type-checked by any configured check).
- URL slugs: the brief's section 4 flat `/botox-summit-nj/` slugs conflict with the landed URL Rule (`issues/chart/website-url-rule`, #620: at most 2 segments, service in town at `/<service>/<town>/`). Operator mid-turn message 3 (ia-revamp intake) says the URL structure is already resolved; A applies that here too, so SEO Planning keeps the URL Rule and owns no slug design. Confirm in signposts.

## Autopilot switch 2026-11-15 (operator, verbatim)

"autopilot, but give me the signposts for both first, and then you do full autopilot. I want to steer in the right direction. The signposts can be detailed, so the steering is where I want it to go."

## Source: operator (relayed by watch t1xw, 2026-11-17)

"f3, f4 and f5 -> these need to be fixed. There should be no slop checks and tests." and "Everything that the model needs to decide should be loose, and not suffocated by endless tests."
