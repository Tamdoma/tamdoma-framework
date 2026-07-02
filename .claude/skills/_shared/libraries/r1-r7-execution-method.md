---
type: methodology
title: R1–R7 Execution Method
description: The engine-free per-stage method for R1 Reach through R7 Reality — artifact schemas, discipline rules, scope variants, and the four report fan-in laws.
tags: [7r, execution, r1-r7, artifacts, fan-in, methodology]
timestamp: 2026-06-18
---

# R1–R7 Execution Method

The engine-free method for the seven-stage (7R) marketing reasoning that the blueprint's R1–R7 phases and skills run. This document is knowledge, not an engine: it carries each stage's purpose, conceptual inputs, the named artifact schema it produces, the method steps, the discipline rules, and the scope variants — with all runtime machinery stripped. A reader with the source factory repo closed can reconstruct each stage from this document alone.

## Boundary

**What this is.** One closed-source reference for the R1 Reach → R7 Reality method: per-stage how-to knowledge, named artifact schemas, scope variants, the cross-doctrine web-copy obligation at content depth, and the four synthesis laws that govern how the stage outputs fan into a single report.

**What this is not.**

- Not an engine. No handoff frontmatter (`inputs:`/`produces:`/`handoff`), no checkpoint or HALT enforcement, no subroutine dispatch tables, no deliverable-path wiring, no API credentials, no runner scripts, no inline shell, no HTML assembly. What was stripped is recorded under `## Excluded Machinery` so the boundary stays auditable.
- Not the humanizer canon. The anti-AI-smell contract lives in `.claude/skills/_shared/libraries/humanizer-contract/` and is referenced, never copied here.
- Not the report document-craft. The deliverable→section synthesis map, the 17-section report spine, the services-catalog doctrine, report-language rule, trust-placement, the `.foryou` footer, headline formula, branding/shell, charts, pricing, the HTML output contract, and report-QA belong to the report document-craft doctrine ([`report-structure.md`](report-structure.md) and [`report-build-method.md`](report-build-method.md)). This document restates none of them; it owns only the four fan-in laws under `## Report Fan-In Logic`.

**Shape.** A single file `r1-r7-execution-method.md` is the shape: it reads cleanly as one document and is kept single-file rather than split into a folder.

## Source Map

Per-stage source-fidelity trail. Each row records where the method came from, the artifact schema captured, the discipline retained, the scope variants, the cross-stage/report obligation, and the engine details intentionally dropped. This table is the capture matrix: a stage is only complete when its row is filled.

| Stage | Source (factory skill) | Captured artifact schema | Method steps | Discipline retained | Scope variants | Cross-stage / report obligation | Stripped machinery |
|---|---|---|---|---|---|---|---|
| R1 Reach | `test-audit-technical-seo` (reach-audit-guide, severity-classification, 7 dimension guides) | `reach-audit.md` (Channel Map / Keyword Universe / Segments / Technical Baseline) + technical-SEO audit (Executive Summary + finding-IDs + severity) | Two labeled layers: reach doctrine; 7-dimension technical audit | Evidence cited; estimates labeled; rank by severity × effort; deterministic before judgment | Single-language sites mark International SEO `n/a`; live-site vs codebase methods | Feeds the R1 row of the fan-in table; SEO/technical is one slice | Spider/crawl runners, batch orchestration, handoff/log contracts, `Implementation Skill:` pointers |
| R2 Relevance | `arch-create-ia` (message-architecture-guide, IA libraries, detection subroutines) | `relevance-architecture.md` (Positioning + Message Map) + IA site-tree (TYPE · pageType · URL · keyword) | Positioning with mandatory trade-off; VOC-traced message map; scope/model detection → site-tree + pageTypes | "Deliberately NOT" line mandatory; pains cite VOC; one keyword per page | LOCAL (PLB/SAB) · NATIONAL (B2B/B2C/B2B2C/D2C) · ECOMMERCE; `has_ecommerce` addon | Feeds the R2 row; whitespace + JTBD message-match | Kit/template routing, subroutine dispatch, handoff/log contracts, JS uniqueness snippet |
| R3 Relatability | `write-content` (brand-voice-guide) | `relatability-content.md` (Narrative / Tone of Voice / Content Pillars) | Three-beat narrative; 3–5 voice attributes with do/don't; 3–5 content pillars | Customer vocabulary (recognition over translation); one idea per section; show with evidence | Scope selects the artifact (relatability vs resonance) | Carries the web-copy obligation (shared with R4); feeds R3 row | Scope-switch JSON, batch writer, manifest init, validator runners |
| R4 Resonance | `write-content` (brand-voice-guide) + `design-create-design-system` (identity-system-guide) | `manifesto.md` (150–400-word manifesto + 3–6 beliefs) + `identity-worldview.md` (Worldview Seed + Identity) | Belief-first manifesto; worldview seed (Enemy/Belief/Shift/Role/one-line); identity with every token tied to a belief | Every identity choice traces to a belief or is cut; distinctiveness test | Beliefs seed the worldview; worldview seed feeds R5 and R7 | Carries the web-copy obligation; feeds R4 row; worldview seed is a cross-stage input | Token/Tailwind/font emission machinery, handoff/log contracts |
| R5 Relationship | `write-nurturing-flows` (nurturing-flows-guide) + `arch-crm-model` (crm-model-guide) | Nurturing flows (per-stage schema) + Consistency Playbook + `crm-model.md` | One flow per lifecycle stage; always-on consistency layer; CRM model with entry/exit signals | Cadence tied to a stage goal not a sending habit; trace to VOC behavior | Lifecycle stages awareness→advocacy; scope selects CRM vs reliance | Flows express the worldview (from R4); feeds R5 row | Scope dispatch, handoff/log contracts, return-format contract |
| R6 Reliance | `arch-crm-model` (crm-model-guide) | `reliance-system.md` (Habit Loops / Ecosystem Plan / Default Positioning) | Habit loops cue→routine→reward; ecosystem plan; default positioning argument + proof | Default positioning needs proof not assertion; loops trace to VOC behavior | Scope selects reliance artifact | Default positioning is the reliance claim R7 makes real; feeds R6 row | Scope dispatch, handoff/log contracts |
| R7 Reality | `write-pr-backlink-plan` (pr-category-guide) + `test-audit-backlink-portfolio` (backlink-audit-guide) | `reality-plan.md` (Category Definition / Thought Leadership / PR Plan) + `backlink-portfolio-audit.md` (Snapshot / Quality Breakdown / Gap vs Claim / Findings) | Coin/own a category; POV from worldview seed; audit portfolio against the plan's claim | Claim must be earnable, tied to default-positioning proof; angles from worldview not features | Audit runs against whatever the reality-plan claims | Builds on R4 worldview seed + R6 ecosystem/default-positioning; feeds R7 row | Ahrefs pull/connector/credential/quota machinery, signal-reference kit, subroutine table, `.spec` paths |
| Report fan-in | `dev-build-report` (SKILL + report-build-guide) + `_shared/libraries/report-structure.md` | The four 05p-owned synthesis laws + the 7R × channel prescription table | VOC-distillation is the spine; finding→do→channel; honesty law; SEO is one slice | Never fabricate numbers; tag unmeasured as directional/analyst | One report; SEO/technical confined to R1/R7 rows | Document-craft (17-section spine, shell, `.foryou`, pricing, QA) is the report document-craft doctrine — cross-referenced only | HTML assembly, report-QA gate, office-extract/report-qa shell, handoff/log contracts |

## R1 Reach

**Purpose.** Answer one question: can the audience even find the brand? R1 turns a parsed brief plus a health snapshot into a reach baseline. It uses technical-SEO audit discipline, widened to channels and demand — the technical audit is necessary but not sufficient. The stage is two distinct layers, kept labeled and separate.

**Conceptual inputs.** The parsed brief (who the audience is, where they are), a live-site or codebase health snapshot, and demand signals (search-console/backlink data when present, web estimates otherwise — labeled as estimates).

### Layer A — Reach doctrine

**Artifact shape.** One consolidated `reach-audit.md` with four parts:

```
## Channel Map
| channel | present? | role | current state | opportunity |
(channels: organic search, local/maps, paid, social, referral, email)

## Keyword Universe
- Core terms, by intent (informational / commercial / navigational / local)
- Demand signal per cluster (from data if present, else web estimate — labeled)
- Topical gaps vs competitors

## Segments
- The audience segments reachable per channel (ties back to the brief)

## Technical Baseline Audit
| check | status | severity | evidence | remediation |
(checks: indexability; site speed / core web vitals; metadata / structured data; mobile / crawlability)
```

**Method.** Inventory every reachable channel and record presence, primary/secondary role, a factual current-state snapshot with metrics, and the opportunity gap; then rank the channels Bullseye-style — score all of them for expected impact and flag the two or three most promising for cheap tests before any deeper commitment (Weinberg & Mares, *Traction*, 2015). Catalog demand by intent and attach a per-cluster demand signal. Identify the segments each channel reaches, sizing each one — a segment earns a row only when it is measurable, substantial, and accessible, with any sizing estimate labeled (Kotler & Keller, *Marketing Management*, 2016). Fold a baseline technical checklist into the reach doc, which bridges into Layer B.

### Layer B — Technical-SEO audit

**Artifact shape.** An audit report opening with the Executive Summary table, then per-dimension findings. Each dimension is paired-method: a live-site check (fetch/headers/SERP observation) and a codebase check (search of source), each with a per-finding severity.

The seven dimensions:

1. **Crawling & Indexation** — robots.txt validity and non-blocking; XML sitemap validity, 200s, no noindex URLs, size limits; canonical tags present, self-referential, non-conflicting, never to a 404/redirect; noindex/nofollow not on important pages, staging noindex removed.
2. **International SEO / hreflang** — applies only to multi-language/multi-region sites (else `n/a`): hreflang presence, correct `<link rel="alternate" hreflang>` format with ISO codes + `x-default`, bidirectional reciprocity, per-region content differentiation.
3. **Mobile Indexing** — viewport meta present and correct; desktop↔mobile content parity (headings, structured data, links, images); responsive layout (no horizontal scroll, readable fonts, sized tap targets); no blocked mobile resources.
4. **On-Page Elements** — title tags present, unique, 50–60 chars, keyworded, no duplicates; meta descriptions present, unique, 150–160 chars, with CTA; one H1 per page and a logical H1→H6 hierarchy; produces a page-by-page meta-mapping table (Current vs Recommended title/meta).
5. **Schema & Structured Data** — JSON-LD present, valid, complete per type (LocalBusiness subtype, Article, FAQPage, BreadcrumbList, Product); the self-contained-page rule (every `@id` defined on the page that references it; consistent organization `@id`).
6. **Security & Technical** — HTTPS enforced with HTTP→HTTPS redirect, no mixed content, valid cert; security headers (HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy); correct HTTP status codes; redirect-chain analysis (chain ≥2 medium, ≥5 high, loop critical).
7. **Site Architecture** — clean URL structure; internal linking with key pages within ~3 clicks and no orphans; clear navigation hierarchy with breadcrumbs; site depth mostly within 4 levels.

**Hard contracts (verbatim).** Finding IDs use category prefixes:

```
| Category | Prefix | Example |
| Crawling & Indexation | CRAWL | CRAWL-001 |
| Site Architecture | ARCH | ARCH-001 |
| Schema & Structured Data | SCHEMA | SCHEMA-001 |
| Security & Technical | SEC | SEC-001 |
| Mobile Indexing | MOB | MOB-001 |
| On-Page Elements | ONPAGE | ONPAGE-001 |
| International SEO | I18N | I18N-001 |
```

The severity scale:

```
Critical — Blocks indexing or causes immediate SEO damage; must fix before launch
High     — Significant negative impact on rankings or UX; fix as priority
Medium   — Best practice violation or suboptimal implementation; should fix
Low      — Minor optimization opportunity; optional improvement
```

Per-dimension status rules:

```
pass — No Critical or High issues, fewer than 5 Medium issues
fail — Any Critical or High issues, or 5+ Medium issues
n/a  — Dimension not applicable (e.g., International SEO for a single-language site)
```

The Executive Summary table opens every audit report — one row per dimension with Status and Critical/High/Medium/Low counts, a TOTAL row, and a `Verdict: [pass | needs-work | critical-issues]` with a one-to-two-sentence rationale.

**Discipline.** Every finding cites evidence; estimates are labeled (no false precision). Rank technical findings by severity × effort, scoring impact and ease explicitly rather than by gut feel, as in ICE prioritization (Ellis & Brown, *Hacking Growth*, 2017). Where a data source was unavailable, mark those rows as estimates. Run deterministic checks (indexability, metadata) before judgment calls (content gap).

**Scope variants.** International SEO is `n/a` for single-language/region sites. Every check supplies both a live-site method and a codebase method so the audit runs whether or not the site is live.

**Stripped machinery.** SEO-spider crawl/setup runners, batch/parallel orchestration, subroutine dispatch, handoff and execution-log contracts, deliverable-path wiring, and the per-finding `Implementation Skill:` downstream pointers.

## R2 Relevance

**Purpose.** Make the brand relevant to each segment: take a stance with a positioning statement and a VOC-traced message map, then express that relevance as a navigable information architecture. Two coupled outputs — the message architecture and the site IA.

**Conceptual inputs.** VOC lexicon and segments (from R1 reach + research), the business facts needed to detect scope and model.

### Message architecture

**Artifact shape.** One `relevance-architecture.md` with a `## Positioning` section and a `## Message Map` section.

**Method.** Write a positioning statement that takes a stance, using the seven-slot template — the "unlike" slot must name the real competitive alternative, what the segment would actually do or use instead (including "do nothing"), never a strawman competitor (Dunford, *Obviously Awesome*, 2019) — and trace one message-map row per segment to VOC:

```
- For [specific segment]
- who [situation / trigger / pain]
- [brand] is the [category / frame]
- that [singular differentiated promise]
- unlike [the alternative / status quo]
- because [proof / reason to believe]
- We are deliberately NOT [the trade-off — who/what we don't serve]
```

The trade-off slot is a hard contract: **"The 'deliberately NOT' line is mandatory. A position without a trade-off is a slogan."** The message map is one row per segment — `segment | core pain (VOC ref) | promise | proof | primary message` — and every core pain must cite a VOC lexicon reference; do not invent pains. The promise is singular — one differentiated idea the segment's mind can hold against the incumbent frame, never a feature list (Ries & Trout, *Positioning: The Battle for Your Mind*, 1981); the primary message uses the customer's vocabulary.

### Information architecture

**Artifact shape.** A site-tree where every row is `[emoji] Page Name | /url/ | TYPE | pageType | "target keyword"`, plus a template-type registry documenting each named template's chrome and content expectations.

**Method.** Detect business scope first, then model, then build the tree, assign a pageType to every page, set URLs within depth limits, and run a URL-uniqueness check before finalizing.

- **Scope detection** (run first): ECOMMERCE (products are primary revenue) · LOCAL (serves at physical locations or travels to customers) · NATIONAL (multi-region, no customer-facing locations). `has_ecommerce` is evaluated independently of primary scope (a local bakery with online ordering is LOCAL + `has_ecommerce`).
- **Model detection**: LOCAL → PLB (Physical Location Business — customers visit) vs SAB (Service Area Business — business travels). NATIONAL → B2B / B2C / B2B2C / D2C. ECOMMERCE → B2C / DTC / MARKETPLACE / B2B, each with its own URL pattern.
- **pageType taxonomy** (assign to every page):

```
CUSTOM             — Bespoke composition; each page gets its own composition
SECONDARY          — Simple prose wrapper; legal pages, terms, etc.
Named template type — Project-defined (e.g., SERVICE, LOCATION, PRODUCT, CATEGORY); shares a template composition
```

  Homepage, About, Pricing, 404, and local Contact pages are `CUSTOM`; dynamic route pages take the named template type matching their TYPE; legal pages are `SECONDARY`; when uncertain, `CUSTOM`. The named TYPE registry per scope: Local — `HOME, CUSTOM, LOCATION, SERVICE-AREA, SERVICE, SERVICE-LOCATION, SERVICE-AREA-COMBO, SECONDARY`; National — `HOME, CUSTOM, SOLUTION, INDUSTRY, RESOURCE, SECONDARY`; E-commerce — `HOME, CUSTOM, PRODUCT, CATEGORY, COLLECTION, BUYING-GUIDE, COMPARISON, FUNCTIONAL, SECONDARY`.
- **Content-hub model** (pillar-spoke): a broad pillar is the hub for a topic cluster; 3–5 pillars, 5–10 spokes each (target 7–8). Every spoke links to its pillar (non-negotiable); the pillar links to all spokes. One primary keyword per page to avoid cannibalization.
- **URL depth**: Local 2 levels (SERVICE-LOCATION / SERVICE-AREA-COMBO may reach 3); National 3 (deep resource hierarchies 4); E-commerce 3 (deep catalogs 4–5).
- **Geo-hierarchy** (SAB): pages target one geo level up from the physical base — the county, not the city — with the base in parentheses: `[service] [county] ([base location])`. One SERVICE-AREA page per county, home county first.

**Keyword-format rules (by scope and page type):**

```
Local PLB · Location          → [business type] in [city]          ("med spa in Summit NJ")
Local PLB · Service-Location   → [service] [city]                   ("botox Summit NJ")
Local SAB · Service-Area       → [service] [county] ([base])        ("plumber Somerset County (Franklin Township)")
National · Solution            → [solution name]                    ("project management software")
National · Industry            → [solution] for [industry]          ("CRM for healthcare")
National · Resource            → [topical keyword]                  ("how to improve team productivity")
E-commerce · Product           → [product] / buy [product]          ("buy ergonomic office chair")
E-commerce · Category          → [category] / shop [category]       ("shop office chairs")
E-commerce · Buying Guide      → best [category] for [use case]     ("best office chairs for back pain")
E-commerce · Comparison        → [A] vs [B]                         ("Herman Miller vs Steelcase")
```

**Priority gotchas (verbatim).**

```
1. Local SAB targeting city instead of county — SABs target PARENT GEO (county)
2. Local PLB: Services before Locations in nav — Locations MUST come first
3. National: no content hub — National sites need pillar-spoke architecture
4. E-commerce: flat product listing — Products need category hierarchy
5. Addon: shop displacing primary nav — Shop is additive, not primary
6. All scopes: duplicate URLs — Run uniqueness check before finalizing
```

Navigation ordering is load-bearing: PLB leads with Locations, SAB leads with Service Areas (top priority, before Services).

**Discipline.** Good IA: value-proposition pages first in nav, with labels in the customer's own words so every navigation choice is self-evident (Krug, *Don't Make Me Think*, 2000); consistent hierarchy depth; every page has a target keyword and a pageType; internal linking and breadcrumbs support SEO; no orphans. Bad IA: flat structure, inconsistent URL patterns, missing pages for core offerings, keyword cannibalization, placeholder content.

**Scope variants.** The detected scope and model select the template-type registry, the navigation order, the keyword formats, and the URL-depth ceiling above.

**Stripped machinery.** Handoff load and schema validation, the scope→kit routing and process-file loading, subroutine dispatch and local-planning contract, deliverable-path wiring, the business-data discovery hook, and the JS URL-uniqueness snippet (the rule is method; the implementation is machinery).

## R3 Relatability

**Purpose.** Make the brand sound human — derive a brand voice and narrative the audience recognizes as their own.

**Conceptual inputs.** The VOC lexicon (the customer's own words), the positioning and message map from R2.

**Artifact shape.** One `relatability-content.md`:

```
## Narrative
The brand story arc: where the audience is now → the tension → the better state.
Written in customer language (from VOC), one idea per beat.

## Tone of Voice
- 3-5 voice attributes, each with a one-line "we sound like / we never sound like"
- A short do/don't example pair

## Content Pillars
3-5 pillars. Each: name, the audience question it answers, why it matters, example angles.
```

**Method.** Build a three-beat narrative arc in the customer's language, casting the customer as the hero and the brand as the guide — the brand never plays the hero (Miller, *Building a StoryBrand*, 2017). Derive 3–5 voice attributes, positioning each along the four tone-of-voice dimensions — funny vs. serious, formal vs. casual, respectful vs. irreverent, enthusiastic vs. matter-of-fact (Nielsen Norman Group, "The Four Dimensions of Tone of Voice," 2016) — each with a "we sound like / we never sound like" line and a do/don't pair. Define 3–5 content pillars, each naming the audience question it answers (drawn from VOC, not invented — a pillar without a demonstrated audience need is cut; Halvorson & Rach, *Content Strategy for the Web*, 2012), why it matters, and example angles.

**Discipline (shared with R4).**

```
- Customer vocabulary from the VOC lexicon; recognition over translation.
- One idea per section; vary rhythm; no walls of text.
- Show with evidence, not adjectives. No placeholder/filler text.
```

The web-copy obligation that governs how this voice becomes page copy is captured under `## Cross-Stage Obligations` — it applies to R3 and R4 equally.

**Scope variants.** The relatability artifact is produced when the relationship-relatability scope is active (resonance produces the R4 artifacts instead).

**Stripped machinery.** The scope-switch wiring, batch writer, manifest init, and the content-quality/humanizer validator runners.

## R4 Resonance

**Purpose.** Express belief — turn the brand's conviction into a manifesto, a generative worldview seed, and an identity. Resonance is what later stages (R5 relationship, R7 reality) expand from.

**Conceptual inputs.** The narrative and positioning (R2/R3), and the brand's actual convictions.

**Artifact shape.** Two artifacts.

`manifesto.md`:

```
## Manifesto
What the brand believes and why it matters — not what it sells. First-person, declarative,
specific enough to be ownable. Builds on the narrative and positioning. 150-400 words.
## Beliefs (bulleted)
- The 3-6 convictions the manifesto stands on (these seed the R4 worldview).
```

`identity-worldview.md`:

```
## Worldview Seed
- Enemy: what the brand stands against (the status quo it rejects)
- Belief: the core conviction (from the manifesto)
- Shift: the change the brand wants to cause in the world
- Role: the role the brand plays for the audience (guide, challenger, ally...)
- One-line worldview: a single sentence later phases can generate from

## Identity
- Verbal: name treatment, tagline candidates, key phrases, words we own / avoid
- Visual direction: 3-5 tokens (color meaning, type personality, motif) — each tied to a belief
- Distinctive assets: the ownable, recognizable elements
- Consistency rules: how the identity holds across touchpoints
```

**Method.** Write a 150–400-word first-person manifesto of belief (not of what the brand sells), standing on 3–6 named convictions — the manifesto opens with why the brand exists before any what or how (Sinek, *Start with Why*, 2009). Compress those into a worldview seed (Enemy / Belief / Shift / Role / one-line worldview) specific enough to generate copy, programs, and PR angles. Derive the identity from a single primary archetype rather than a blend — consistent archetypal meaning compounds over time; mixed archetypes blur it (Mark & Pearson, *The Hero and the Outlaw*, 2001) — binding each of the 3–5 visual tokens to a manifesto belief.

**Discipline.** Every identity choice traces to a manifesto belief (cite it); decoration without belief is cut. Apply the distinctiveness test — if the identity could be mistaken for a competitor, sharpen it; judge distinctive assets on uniqueness and fame with the audience, not on aesthetic preference (Romaniuk, *Building Distinctive Brand Assets*, 2018). Keep it small and coherent over sprawling and complete. The same writing discipline as R3 (customer vocabulary, one idea per section, show with evidence) applies.

**Scope variants.** The resonance artifacts are produced when the resonance scope is active. The worldview seed is a cross-stage input: R5 nurturing flows must sound like it, and R7's POV and PR angles come from it.

**Stripped machinery.** The design-system token/Tailwind/font emission machinery (R4 captures identity + worldview, not bare visual tokens), handoff and log contracts.

## R5 Relationship

**Purpose.** Stay present and nurture — design the lifecycle flows and the CRM model that keep the relationship alive between purchases.

**Conceptual inputs.** The worldview seed and tone of voice (R4), the segments and positioning (R2), real VOC behavior.

**Artifact shape.** Nurturing flows (one per lifecycle stage), a Consistency Playbook, and a `crm-model.md`.

Nurturing flow, per stage:

```
## Nurturing Flows
### Stage: [awareness | consideration | onboarding | retention | advocacy]
- Trigger: what enters the audience into this flow
- Goal: the one shift this flow drives
- Cadence: sequence + timing (e.g. 4 touches over 2 weeks)
- Channel(s): email / SMS / retargeting / community
- Message arc: beat-by-beat, in brand voice, expressing the worldview
- Exit: what advances them to the next stage
```

Consistency Playbook (the always-on layer):

```
## Consistency Playbook
- Cadence rules: how often the brand shows up per channel (and the floor it never drops below)
- Voice anchors: the phrases/beliefs repeated everywhere so the brand feels like one person
- Content-pillar rotation: how the R3 pillars map onto the always-on calendar
- Do/don't: the consistency failures to avoid
```

CRM model:

```
## CRM Model
- Segments: the audience segments the system tracks (from VOC/positioning)
- Lifecycle stages: the stages a contact moves through + the entry/exit signals
- Data model: the fields/events worth capturing per stage (and why)
- Touchpoint map: which flow/channel fires at each stage
- Health metrics: how the relationship is measured per stage
```

**Method.** Map the lifecycle, then design one flow per stage (trigger / goal / cadence / channels / message arc / exit); triggers and exits fire on observed behavior — an action taken, not time elapsed — so contacts advance by lifecycle stage, not by calendar (Halligan & Shah, *Inbound Marketing*, 2009). Define the always-on Consistency Playbook so the brand shows up coherently between flows. Build the CRM model: segments from VOC/positioning, lifecycle stages with explicit entry/exit signals, the data model worth capturing — a field earns its place only with a named decision it informs (Kumar & Reinartz, *Customer Relationship Management*, 2018) — the touchpoint map, and per-stage health metrics.

**Discipline.** Tie cadence to a stage goal, not to a sending habit — every touch must deliver value the recipient anticipates; permission, once granted, is spent by irrelevance (Godin, *Permission Marketing*, 1999). Every flow expresses the worldview; consistency is the relationship. Customer language from VOC; one idea per touch; no filler. Trace stages to real audience behavior (entry/exit signals), not wishful design.

**Scope variants.** The relationship scope produces the CRM model; the reliance scope produces the R6 reliance system (below). Lifecycle stages run awareness → consideration → onboarding → retention → advocacy.

**Stripped machinery.** Scope dispatch, handoff and log contracts, and the fixed return-format contract.

## R6 Reliance

**Purpose.** Become the default — make using the brand automatic so it is the default surface for the job-to-be-done, not a one-off purchase.

**Conceptual inputs.** The CRM model and lifecycle (R5), the worldview (R4), real VOC behavior, and the proof the brand can stand on.

**Artifact shape.** One `reliance-system.md` with three distinct named structures:

```
## Habit Loops
| cue | routine | reward | brand role |
The behavioral loops that make using the brand automatic.

## Ecosystem Plan
- How offerings, content, and touchpoints interlock so the brand becomes the
  default surface for the job-to-be-done (not a one-off purchase).

## Default Positioning
- The argument and proof for why this brand is the default choice in its category —
  the reliance claim that R7 Reality will make real.
```

**Method.** Design habit loops as cue → routine → reward, naming the brand's role in each and the specific cue that fires the loop — a loop without a named cue is a wish (Duhigg, *The Power of Habit*, 2012); a mature loop graduates from external prompts to internal triggers (Eyal, *Hooked*, 2014). Plan the ecosystem so offerings, content, and touchpoints interlock into the default surface for the job-to-be-done. State the default-positioning argument and its proof, leading with social proof — evidence of what similar others already do carries more force than self-assertion (Cialdini, *Influence*, 1984).

**Discipline.** Default positioning needs proof, not assertion — and the proof must be independently verifiable (reviews, third-party voices), since audiences trust peers and independent sources over brand self-claims (Edelman, *Trust Barometer*, 2024). Trace habit loops and lifecycle stages to real audience behavior (VOC), not wishful design. The default-positioning claim is what R7 Reality makes real — keep the three structures distinct, not folded into one line.

**Scope variants.** Produced under the reliance scope.

**Stripped machinery.** Scope dispatch, handoff and log contracts.

## R7 Reality

**Purpose.** Be the recognized standard — make the brand the category in reality. Two artifacts: a plan to define and own a category, and an audit of whether the backlink portfolio makes the claim credible.

**Conceptual inputs.** The worldview seed (R4) and the ecosystem plan + default-positioning proof (R6).

**Artifact shape.** Two artifacts.

`reality-plan.md`:

```
## Category Definition
- Category name: the name the brand wants to own (coin one if needed)
- Category rules: what defines this category and how it differs from the old frame
- Why this brand defines it: the credible claim to authorship (from default-positioning)

## Thought Leadership
- POV: the contrarian-but-true point of view (from the worldview-seed)
- Pillar pieces: 3-5 flagship ideas/assets that argue the category
- Spokesperson + platforms: who says it and where (owned, earned, stages)

## PR Plan
| target | angle (from worldview) | proof/asset | outcome |
- Backlink/authority targets: the domains whose links make the claim real
- Sequence: the order of outreach that builds momentum
```

`backlink-portfolio-audit.md`:

```
## Portfolio Snapshot
- Referring domains, DR/authority distribution, link velocity (label estimates when source data is absent)

## Quality Breakdown
| tier | count | examples | note |
| authoritative / editorial | ... | ... | the reality-defining links |
| relevant niche | ... | ... | ... |
| low value / risky | ... | ... | toxic or irrelevant |

## Gap vs Category Claim
- Does the current portfolio support the R7 category-definition and pr-plan?
- Which target publications / domains are missing to make the claim credible?

## Findings & Remediation
| finding | severity | evidence | action |
```

**Method.** Define or coin the category, its rules, and the credible authorship claim grounded in default-positioning proof — frame the problem the category solves before the solution, since the company that frames the problem defines the category (Ramadan, Peterson, Lochhead & Maney, *Play Bigger*, 2016). Set the POV from the worldview seed and name the pillar pieces and spokesperson; the POV must carry novel, evidence-backed insight — decision-makers reward fresh thinking and punish generic volume (Edelman & LinkedIn, *B2B Thought Leadership Impact Study*, 2020). Build the PR plan as target → angle → proof → outcome, naming the backlink/authority targets the audit will check; rank targets by topical relevance and by whether earned coverage there demonstrates experience, expertise, authoritativeness, and trust (Google, *Search Quality Rater Guidelines* E-E-A-T, 2022). Then audit the portfolio against that plan: snapshot referring domains and DR/authority distribution and velocity; break links into the three quality tiers; analyze the gap between the current portfolio and the category claim; and record findings with severity, evidence, and a concrete action.

**Discipline.** The category claim must be earnable, not grandiose; tie it to default-positioning proof. PR angles come from the worldview seed, not from product features. Name the links the audit checks — the plan is what the audit audits against. On the audit side: read the plan first; cite evidence and label estimates; rank findings by severity; tie every gap to a concrete PR/link action.

**Scope variants.** Quality tiers are qualitative (authoritative/editorial = the reality-defining links; relevant niche; low value/risky = toxic or irrelevant) — there are no fixed DR number bands. The portfolio snapshot degrades to a labeled visible-backlink estimate when authority data is unavailable.

**Stripped machinery.** The entire Ahrefs pull/connector/credential/quota apparatus (referring-domains/backlinks/anchors/competitor pulls, the credentials doctor, quota thresholds and cost projection, the `ahrefs-signal-reference` kit), the subroutine dispatch table, the diff/state-store path wiring, and all `.spec` deliverable paths. The audit schema survives; the data pipeline does not.

## Report Fan-In Logic

The 7R stage outputs synthesize into one report. This document owns only the four synthesis laws that govern that fan-in. The report's document craft — the 17-section spine, headline formula, branding/shell, the `.foryou` footer, pricing, charts, the HTML output contract, and report-QA — is the report document-craft doctrine ([`report-structure.md`](report-structure.md), [`report-build-method.md`](report-build-method.md)) and is **not** restated here; cross-reference it.

**Law 1 — voc-distillation is the spine.** The center of gravity is the audience/concept substrate: the sixteen voc-distillation inputs — geography, culture, psychology, JTBD, brand-job, tone, brand + audience OCEAN, archetype, category codes, whitespace, awareness, demand, channel-presence, trust-ledger, values. The SEO/technical audit is supporting evidence inside the R1/R7 rows, never the spine and never a standalone "what we found" section.

**Law 2 — 7R × channel prescription.** For each 7R element, state three things grounded in the substrate: (a) what the VOC shows (the finding), (b) what the brand must DO (the prescription, from the inputs' prescription seeds), and (c) which digital-marketing channel executes it. The canonical 7R × prescription × channel table is owned by the substrate ontology, §7 ([`audience-concept-substrate/audience-concept-substrate.md`](audience-concept-substrate/audience-concept-substrate.md)), and its report-render projection is in [`report-structure.md`](report-structure.md); the restatement below is for execution convenience and defers to those owners.

```
| R | What to DO | Channel(s) |
| R1 Reach        | be findable where demand originates, every locale     | SEO, SEA/PPC, paid-social prospecting, local/maps, OTA/marketplace |
| R2 Relevance    | match message to segment + JTBD; own the whitespace   | landing pages, audience targeting, message-match |
| R3 Relatability | mirror the audience's life in their own language      | content/blog, organic social, UGC, short video |
| R4 Resonance    | express belief + identity (archetype + OCEAN + values)| brand identity, manifesto/hero content, influencer, video |
| R5 Relationship | stay present, nurture, personalize                    | email/CRM, retargeting, messaging, community |
| R6 Reliance     | become the default; build habit + ecosystem           | review systems, retention, partnerships, lifecycle automation |
| R7 Reality      | be the recognized standard of the category            | digital PR, authority backlinks, thought leadership |
```

Each row is `finding (from VOC) → what to DO → channel`. This prescriptive body is the report's center of gravity.

**Law 3 — Synthesis honesty.** Express measured numbers as `score · range · n`. Tag every unmeasured neuro/positioning placement as **directional/analyst**; a `null` measured value renders as "not scorable." Where data is thin, mark it directional/planning rather than fabricate — never fabricate numbers. Honesty is the trust signal: a measured score with a visible range and n, plus an honest "evidence thin" note, beats a confident fake number; state the method.

**Law 4 — SEO/technical is one slice.** SEO/technical audit material is a single slice inside the R1/R7 playbook rows — never a standalone section and never the center of gravity. Law 4 is the negative complement of Law 1: the VOC substrate IS the spine; the audit is NOT.

**Partition guard.** This section restates none of the 06p report-document artifacts (the deliverable→section synthesis map, the 17-section spine, the services-catalog doctrine, the report-language rule, trust-placement, the `.foryou` mechanism, the headline formula, branding, charts, pricing, the HTML shell, report-QA). For those, cross-reference the report document-craft doctrine ([`report-structure.md`](report-structure.md), [`report-build-method.md`](report-build-method.md)). The OCEAN chart is the one item that straddles the seam: the honesty tagging of its series is Law 3 (here); its chart authoring and rendering is the report document-craft doctrine (cross-reference only).

## Cross-Stage Obligations

These obligations span stages and must hold wherever they apply.

**Web-copy obligation (R3 + R4, governs page copy everywhere).** When the brand voice (R3) and resonance (R4) become page copy, the copy must satisfy the conversion/SEO blueprint, reconciled against the humanizer canon. This is a content-depth obligation, not a name-only checklist.

The twelve conversion/SEO principles (canonical names, from the conversion blueprint):

```
 1. Context Injection & Simulated Specificity (The Anti-Average Protocol)
 2. Vector Space & Semantic Clustering
 3. Subject-Predicate-Object (SPO) Integrity
 4. The "Trojan Horse" Strategy (Semantic Sandwich)
 5. Entity Anchoring (The "Re-Anchoring" Rhythm)
 6. Russian Doll Logic (Chained Reasoning)
 7. Information Gain & Proposition Density
 8. Definition Nugget (For AI Overviews)
 9. The Double Duty Rule (Conversion + SEO Fusion)
10. Conversion Pattern Integration
11. Technical Hygiene & LLM Readiness
12. Paragraph Structure & Readability (The Chunking Protocol)
```

Per-principle operating rules:

1. **Context Injection & Simulated Specificity** — never leave a paragraph purely abstract; anchor it in real data (preferred) or, failing that, a specific hypothetical scenario with concrete nouns.
2. **Vector Space & Semantic Clustering** — cluster subject (brand/service) and object (benefit/outcome) within 5–7 words; per five standard semantic neighbors, spike one "bursty" rare-but-relevant entity.
3. **SPO Integrity** — write technical claims in strict active subject-predicate-object syntax so the triple is unbreakable.
4. **Trojan Horse Strategy** — hide SPO logic inside an emotional sentence (`emotional hook + SPO logic + user benefit`); bridge unknown jargon on first mention.
5. **Entity Anchoring** — use a synonym ladder (hard anchor → category synonym → pronoun); after 3+ pronoun sentences, reset to a hard anchor.
6. **Russian Doll Logic** — 2–3 two-sentence chains per page, where sentence B opens on the key noun sentence A ended on.
7. **Information Gain & Proposition Density** — remove glue words; every 2–3 emotional fragments are followed by one vector-dense sentence; prefer specific nouns.
8. **Definition Nugget** — for primary search terms, a 40–60-word factual definition immediately after the H2; one per page; the H2+nugget section stays under 300 words.
9. **The Double Duty Rule** — every paragraph carries at least one sentence serving both the reader's emotion and the algorithm's vector map (`emotional hook + industry vector + SPO logic`); tables, lists, and definition nuggets are exempt from the emotional requirement.
10. **Conversion Pattern Integration** — the "Finally…", "Even if…", and "Without…" hook patterns must name specific professionals/treatments/pain points, not generic friction.
11. **Technical Hygiene & LLM Readiness** — functional alt text only (max 5–8 words, no stuffing); data as Markdown tables with a bold caption, processes as ordered lists; unbroken heading hierarchy (never H2→H4).
12. **Paragraph Structure & Readability** — the chunking protocol; see the priority rule below.

**Per-principle evidence requirement.** Every page output carries a `## SEO Principles Applied` evidence table — twelve rows, one per principle, each with an actual quoted example from the written content (not a generic placeholder). Missing principles = failed content.

**Paragraph-structure priority (verbatim).**

```
Critical: Paragraph structure rules take PRECEDENCE over density optimization. A perfectly
optimized sentence inside an unreadable paragraph fails both SEO (bounce rate) and conversion
(no one reads it).
```

Hard limits: ~45 words per paragraph max; 3 sentences per paragraph max; at most one long (21+ word) sentence per paragraph; never two or more long sentences in one paragraph (automatic fail). Definition nuggets may run 40–60 words as a single paragraph. Never delete content to meet a limit — split into more paragraphs, then apply the principle across both.

**Humanizer ↔ SEO reconciliation.** The conversion blueprint is reconciled against the humanizer canon (`.claude/skills/_shared/libraries/humanizer-contract/`, cross-referenced, not copied). The cumulative-signals caveat is stored verbatim:

```
No single rule in this contract is dispositive on its own. Em dashes alone are not proof of AI.
Banned vocabulary alone is not proof. The contract works on cumulative signals, which is why
thresholds are density-based rather than binary. The kit must store this caveat verbatim so future
maintainers do not turn a probabilistic checklist into a brittle banlist.
```

The default resolution rule is the meta-rule and is stored verbatim:

```
SEO wins where a keyword-required anchor phrase contains a humanizer-flagged token. Humanizer wins
everywhere else. This default applies across every carve-out below unless a carve-out states a
narrower rule.
```

Six carve-outs apply the meta-rule to specific conflicts:

1. **Rule-of-three vs semantic clustering** — keep the semantic cluster, but do not force a repeated three-item cadence; use the number of entities the page needs, vary sentence shape, and break the cluster across sentences when density sounds patterned.
2. **Significance inflation vs entity anchoring** — anchor entities with concrete facts, use cases, locations, products, or audience needs instead of importance language; SEO wins only when a required entity phrase must appear, humanizer wins against inflated claims around it.
3. **Signposting vs conversion-funnel CTAs** — keep the CTA path but make the transition specific to the reader's next decision; avoid stock signposts ("in conclusion", "next, let's explore").
4. **Copula avoidance vs SPO integrity** — preserve clear subject-predicate-object meaning first; where "is/are" structures accumulate, revise the verb or order without breaking the relationship.
5. **Hyphenated word-pair overuse vs keyword-anchor compounds** — SEO wins where an exact keyword-required anchor phrase contains a humanizer-flagged token; humanizer wins everywhere else (drop ornamental hyphen pairs, use plain modifiers, or rewrite around the required phrase).
6. **Em-dash density vs authorial emphasis** — keep emphasis only when it changes meaning or momentum; replace clustered em-dashes with sentence breaks, colons, parentheses, or simpler clauses.

Composition order: apply both contracts before brand voice. Pass-1 hard-fail humanizer rules cannot be overridden by SEO or brand voice; density-capped rules are cumulative-signal constraints that brand voice can shape but not exempt.

**Worldview-seed propagation (R4 → R5, R7).** The R4 worldview seed is a generative input downstream: R5 nurturing flows must sound like it, and R7's POV and PR angles are derived from it. R6's default-positioning proof is the reliance claim that R7 makes real.

## Excluded Machinery

What was stripped, so the engine-free boundary is auditable:

- **Handoff frontmatter** — `inputs:`/`produces:`/`handoff` blocks, typed input/output keys, `output_path_pattern`, and the `$schema: handoff-v1` validation in every source skill.
- **Checkpoint and HALT enforcement** — blocking-prerequisite gates, `HALT: MISSING_INPUT` / `INVALID_HANDOFF` codes, per-scope checkpoint writes, and validation checklists used as enforcement.
- **Subroutine dispatch** — the subroutine registry tables, array-order execution contracts, `execution_log_entry` shapes, scope→plan routing, and `subroutines/<partition>/<name>.md` inline execution.
- **Deliverable-path wiring** — all `.spec/...` deliverable and log paths, kit/template file routing, navigation companion files, and the fixed `DONE\nLog:` return formats.
- **R1 crawl pipeline** — the SEO-spider doctor/pull runners, batch/parallel orchestration, and the per-finding `Implementation Skill:` downstream pointers.
- **R7 backlink pipeline** — the Ahrefs referring-domains/backlinks/anchors/competitor pull leaves, the credentials doctor, API credentials, quota thresholds and cost projection, the circuit/rate-limit gating, and the `ahrefs-signal-reference` kit.
- **Content/identity emission machinery** — the batch writer, manifest init, content-quality/humanizer validator runners, and the design-system token/Tailwind/font emission steps.
- **Report assembly** — the HTML output contract and assembly steps, the `office-extract` pricing extractor, the `report-qa` deterministic pre-ship gate, and inline shell invocations.
- **Skill runtime config** — `context: fork`, `allowed-tools`, `disable-model-invocation`, `argument-hint`, `model`, and `context_loading` frontmatter.
