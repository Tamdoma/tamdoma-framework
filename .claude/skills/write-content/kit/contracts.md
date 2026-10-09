# Content Contracts

Hard rules and schemas for `write-content`. All unit writers MUST follow these contracts.

---

## Parallel Unit Contract

For parallel unit execution (`parallelizable: true`), units follow the Prep → Units → Finalize model.

### Execution Model

```
PREP (Sequential)          UNIT EXECUTION (Parallel)       FINALIZE (Sequential)
─────────────────────────  ─────────────────────────────   ─────────────────────
Read IA, meta-mapping,  →  SPEC-FIRST: Unit spec has       Handle cross-unit work
  IA + content research      everything needed             - Internal link validation
  ONCE
Extract ALL data        →  If spec complete → no need      - Consistency checks
Write complete specs       to read shared files           - Manifest rollup
```

### Spec-First Principle

Unit specs must contain all **INPUT DATA** the unit agent needs. Libraries are injected automatically by `context_loading`; each subroutine target declares the libraries it receives.

**Token efficiency:** Comes from units not making READ tool calls to shared files—NOT from libraries being absent. Units have full methodology context; they just don't need to fetch input data.

### Allowed Reads (Unit Execution)

These are FILE READS (tool calls). Libraries are injected separately and always available.

| Read | Purpose | Required |
|------|---------|----------|
| Unit spec YAML | All page-specific data (including voice) | Yes |
| Run manifest (direct dispatch only) | Status tracking | Yes |
| Existing artifact | Rewrites only | If rewriting |

### Forbidden Reads (Unit Execution)

Do NOT make Read tool calls to these files. Their data should already be in the unit spec.

| File | Why Forbidden | Where It Belongs |
|------|---------------|------------------|
| IA deliverable | Contains ALL pages; extract target page into spec | Prep phase |
| meta-mapping.md | Contains ALL SEO data; extract target row into spec | Prep phase |
| Content research | Structure for page types; extract sections into spec | Prep phase |
| Brand voice file | Voice data extracted once; embed in spec as `inputs.voice` | Prep phase |
| Other unit specs | Cross-unit data; handle in Finalize | Finalize phase |

### Failure Mode

If unit spec is missing required data:

1. **Do NOT** read shared files to find the data
2. **Do NOT** ship partial output to stay under budget
3. **DO** set `status: failed` + `reason: "Missing [field]"` in manifest (direct dispatch only; batch workers never read or write the manifest)
4. **DO** fail fast and let prep phase be corrected

### Required Unit Spec Fields

#### Common fields (all unit types)

```yaml
unit_id: string              # Required: page slug
unit_type: string            # Required: subroutine type
output_relpath: string       # Required: relative output path
route: string                # Required: final route

inputs:
  seo:                       # Required: from meta-mapping.md
    title: string            # SEO title
    description: string      # Meta description
    keywords: [string]       # Target keywords
  voice:                     # Optional: from brand voice file (null if not provided)
    core_theme: string       # Core tagline/message
    tone: [string]           # Tone descriptors (e.g., elevated, serene)
    sample_phrases: [string] # Approved brand phrases (max 5)
    page_guidance: string    # Page-type specific notes
    vocabulary:
      use: [string]          # Approved words (max 10)
      avoid: [string]        # Words to avoid (max 10)
  sections: [string] | null   # Required: from wireframes (null for core-homepage)
  internal_links:            # Required: from IA
    - to_route: string
      anchor_text: string

source:
  path: string               # IA path reference
  section: string            # Section in IA

status: pending | in_progress | complete | failed
reason: string | null        # Failure reason if status=failed
```

Canonical entity inventories that already live in IA navigation must not be duplicated as structured writer inputs. Prep refuses those fields with `CANONICAL_SOURCE_VIOLATION`; use composition `dataSource` and `.claude/docs/canonical-data-sources.md` instead.

#### For `unit_type: service-page | location-page` (Local)

```yaml
inputs:
  business:                  # Required: from business data
    name: string
    type: PLB | SAB
    usps: [string]           # Unique selling points
  primary_service: string    # Render-ready display label for service pages
  primary_location: string   # Render-ready display label for location pages
  location_details:          # For location pages
    address: string
    phone: string
    hours: string
    neighborhoods: [string]
    landmarks: [string]
    services: [string]
```

#### For `unit_type: solution-page | industry-page | resource-page | case-study-page | core-pricing` (National)

```yaml
inputs:
  business:                  # Required: from business data
    name: string
    usps: [string]           # Unique selling points
  # Solution page fields
  solution_name: string      # Render-ready display label
  solution_category: string
  features: [string]
  use_cases: [string]
  integrations: [string]     # Optional
  # Industry page fields
  industry_name: string      # Render-ready display label
  industry_challenges: [string]
  solution_fit: string
  case_study_ref:            # Inline case study reference
    customer: string
    result: string
    metric: string
  # Case study page fields
  customer_name: string      # Render-ready display label
  customer_industry: string  # Render-ready display label
  customer_description: string
  challenge: string
  solution: string
  results:                   # Structured metrics
    - metric: string
      value: string
  # Resource page fields
  resource_topic: string     # Render-ready display label
  # Pricing page fields
  value_proposition: string
  pricing_tiers:
    - name: string
      price: string
      features: [string]
  feature_matrix: object
  faq_items:
    - question: string
      answer: string
```

#### For `unit_type: product-page | category-page | buying-guide | comparison-page | commerce-functional` (Ecommerce)

```yaml
inputs:
  business:                  # Required: from business data
    name: string
  # Product page fields
  product_name: string       # Render-ready display label
  product_category: string   # Render-ready display label
  product_description_brief: string
  product_features: [string]
  product_specifications: {} # Key-value pairs
  product_price: string
  # Category page fields
  category_name: string      # Render-ready display label
  category_hierarchy: [string] # [root, parent, current]
  category_description_points: [string]
  # Buying guide fields
  guide_topic: string        # Render-ready display label
  target_audience: string
  comparison_criteria: [string]
  top_picks:                 # Min 3
    - name: string
      route: string
      strengths: [string]
      weaknesses: [string]
  verdict: string
  # Comparison page fields
  comparison_category: string # Render-ready display label
  products:                  # Structured product list
    - name: string
      route: string
      key_features: [string]
      specifications: {}
      price: string
      pros: [string]
      cons: [string]
      best_for: string
  comparison_criteria: [string]
  quick_verdict: string
  # Commerce functional fields
  page_function: string      # cart|checkout|account|wishlist|order
  trust_signals: [string]
  support_contact: string
```

#### For `unit_type: legal-page` (All scopes)

Required inputs: `seo.title`, `business.name`, `business_address`, `contact_email`, `effective_date`. Optional: `legal_source`, `legal_source_path`.

```yaml
inputs:
  seo:
    title: string            # Required
  business:
    name: string             # Required
  business_address: string   # Required
  contact_email: string      # Required
  effective_date: string     # Required
  legal_source: string       # Optional: verbatim legal text, byte-identical to the source file
  legal_source_path: string  # Optional: repo-rooted source path, provenance only
```

Prep failure: a whitespace-only legal source writes the spec with `status: failed` + `LEGAL_SOURCE_EMPTY` and both legal fields omitted.

### Tool-Use Budget (Diagnostic)

Targets are diagnostic guardrails, not hard caps:

| Operation | Budget | Notes |
|-----------|--------|-------|
| Read spec | 1 | Mandatory |
| Read unit subroutine | 1 | Once per unit type |
| Write artifact | 1 | Mandatory |
| (manifest) | 0 | Orchestrator syncs from disk after the round |
| **Baseline** | **3** | Minimum for any unit |
| Optional reads | 1-2 | Existing artifact (rewrites only) |
| **Target total** | **6-8** | Log warning if exceeded |

---

## Render-Ready Field Contract

Render-eligible field values are visible-copy strings that downstream consumers may render verbatim: H1 hero text, H2 section headings, `[text](href)` anchor text inside body content, CTA labels, section labels, and any field whose value is interpolated verbatim into a downstream component prop.

Render-eligible values MUST NOT begin with authoring labels. The data source for forbidden authoring-label prefixes is `.claude/skills/_shared/constants/render-ready-prohibitions.json`; the current seed prefixes are `Local anchor:`, `Internal anchor:`, `Anchor:`, `TODO:`, and `Note to editor:`.

Disclaimer placement: legal, privacy, or compliance copy (privacy-policy references, opt-out language, personal-information handling, written-permission notices) MUST NOT appear in narrative fields — never in `blocks[].content`, `items[].description`, card summaries, or paragraph arrays, and never as a parenthesized aside inside them. Its only sanctioned home is the optional `disclaimer` field on a role that declares it (`client-gallery`, `child-listing`) per `.claude/skills/_shared/schemas/section-shape-contract.md` § Field-Type Purity. The build gate HALTs with `SECTION_DISCLAIMER_IN_NARRATIVE` on violations.

Writers MUST use explicit display fields verbatim for primary entities: `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`, `product_name`, `product_category`, `category_name`, `guide_topic`, and `comparison_category`. Deriving render-eligible strings from `route` or `unit_id` is forbidden. Title-casing a slug is forbidden as a derivation strategy for any render-eligible string.

Conventional titles that intentionally combine a route segment with a generic title particle are allowed on standard pages, whose slugs are defined by the classification-rules table in `.claude/skills/arch-create-ia/SKILL.md` (home, about, pricing, 404, privacy, terms, contact). The exemption is slug-scoped: on a standard page the first route segment is the page itself, never a taxonomy, so no title is pair-keyed to a JSON list; the same title text on a non-standard route segment still leaks.

Hero H1 canonical sources: `service-page` -> `inputs.primary_service`; `location-page` -> `inputs.primary_location`; `solution-page` -> `solution_name`; `industry-page` -> `industry_name`; `resource-page` -> `resource_topic`; `core-homepage` -> `inputs.business.name`; `core-about` -> `inputs.business.name`; `core-contact` -> `inputs.business.name`.

H1 hygiene: the hero H1 is the bare canonical entity or title string from its canonical source, never prefixed by category, service-family, eyebrow, breadcrumb, route-family, or section-label text. Labels live in their own fields (`eyebrow`, `category`, `serviceCategory`); duplicating a label into the H1 (`Commercial Cleaning — Office Cleaning`) is a defect even when the label is accurate. H1 purity checks the bound H1 value itself: the gate resolves the H1 through the section binding and HALTs with `HERO_H1_EYEBROW_DUPLICATION` only when that value starts with a same-entry label value followed by a separator and more text. An H1 exactly equal to its label is allowed, and a prop named `eyebrow` is accepted and never fails purity by name.

Hero display line: on a detail page whose approved design picks the small-H1 hero, the H1 above renders small and the first post-H1 paragraph is the display line, rendered as a large paragraph (optionally inside hgroup, never an H2). The hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. A missing hook, value, or CTA line is reported as a named missing value; props never fill a missing writer line.

Prep enforces source quality in `prep/extract-unit-specs.md` Step 2.6d. If the IA source is slug-only or lacks a render-ready editorial display label for a primary-entity field, prep halts with `RENDER_READY_SOURCE_VIOLATION` instead of normalizing, title-casing, or stripping route particles.

The producer contract binds the full render-eligible field class. The deterministic `test-content-quality` validator covers markdown headings and markdown anchor text inside the body region. CTA labels and downstream component props are covered by this producer contract, the prep halt, and unit-subroutine wording when those values are emitted into parseable markdown body content.

---

## Unit Artifact Contract

### Required Frontmatter Fields

```yaml
created: YYYY-MM-DD          # Required
skill: write-content  # Required, exact value
status: draft                # Required: draft | review | approved
business: "[Business Name]"  # Required
page_type: "[type]"          # Required: service | location | core | legal | solution | industry | resource | product | category | buying-guide | comparison
slug: "[page-slug]"          # Required: path-safe identifier
route: "/[path]/"            # Required: final route with trailing slash
target_location: "[Location]" # Required for service/location pages
target_word_count: [number]  # Optional: from competitor analysis
```

### Required Sections (All Pages)

Every page MUST include these sections in order:

1. **Section markers** — `<!-- section: {id} -->` before each section (see below)
2. **Content sections** — Section heading (H2) + content blocks (H3/H4)
3. **`<!-- METADATA -->`** delimiter (REQUIRED — hard boundary between content and metadata)
4. **SEO Principles Applied** - `## SEO Principles Applied` with 12-row table
5. **Handoff Notes** - `## Handoff Notes` with Completed, Decisions, Open

> **Note:** The `<!-- METADATA -->` delimiter is a parser contract. Everything after this line is writer-internal metadata and MUST NOT appear in rendered pages.

### Section Markers

Use `<!-- section: {id} -->` metadata markers to delimit sections. The `{id}` is the kebab-case section identifier from the wireframe. Place the marker on its own line before the hero H1 or the section's H2 heading.

```markdown
<!-- section: hero -->
# [Page Title]

[Hero content...]

<!-- section: service-intro -->
## [Section Heading]

### [Content Block Heading]
[Content...]

### [Content Block Heading]
[Content...]

<!-- section: faq -->
## Frequently Asked Questions

### [Question]
[Answer...]
```

Section IDs are defined in the wireframe deliverable and follow the format specified in `/.claude/skills/_shared/constants/section-markers.json`.

### Heading Hierarchy

- **H1** — Page title (one per page, inside the hero section)
- **H2** — Section headings (one per `<!-- section: -->` block)
- **H3** — Content subheading blocks within a section (as many as content needs)
- **H4** — Sub-points within an H3 block

Writers fill wireframe-defined sections with as many or as few H3 blocks as the content naturally requires. Writers should use H3 headings when content naturally has subheadings. Each H3 block should be a cohesive content unit for readability (e.g., a single benefit, a process step, a FAQ question, a team member profile). The design pipeline analyzes content structure independently.

### Section Structure Choice

The writer chooses the markdown structure each section's content needs: tables, feature rows, gallery framing, lists, or plain prose. The section's wireframe role is a hint, not a selector; the writer does not add `expected_shape` to unit spec frontmatter.

Canonical examples live in `kit/templates.md`. They illustrate the range, not a closed set: match the structure to the content, and keep every source block, price pairing, step order, link target, and image caption intact for extraction.

No verifier checks the chosen structure against the composition role. A form question (structure choice, mapping, position) is an agent finding the owning agent fixes or asks about, never a halt.

A real component-library gap — content no approved block can carry without flattening — routes to the design owner with the section, the content shape, and the nearest approved block. Never flatten structured content into prose to fit a block.

---

## Manifest Contract

### Manifest Location

Always at `[output_path]/manifest.yaml`

### Manifest Schema

```yaml
project: string              # Required: project identifier
created: YYYY-MM-DD          # Required: creation date
skill: write-content  # Required: exact skill name
status: in_progress | complete  # Required
total_units: number          # Required: count of units

updated: YYYY-MM-DD          # Required: last modification date

# Batching configuration (derived from SKILL.md parallel_max)
batching:
  parallel_max: 5            # Max concurrent forked workers (from SKILL.md parallel_max; bounded by the worker's slot-group capacity)
  total_batches: number      # Computed: ceil(total_units / units_per_agent_per_round)

units:                       # Required: array of unit entries
  - unit_id: string          # Required: slug
    unit_type: string        # Required: service-page | location-page | core-homepage | core-about | core-contact | legal-page | solution-page | industry-page | resource-page | case-study-page | core-pricing | product-page | category-page | buying-guide | comparison-page | commerce-functional
    path: string             # Required: relative path
    route: string            # Required: route path
    status: pending | in_progress | complete | failed
    batch_id: number         # Required: batch assignment (1-based)
    batch_sequence: number   # Required: sequence within batch (0-based)
```

### Status Transitions

| Current | Valid Next | Trigger |
|---------|------------|---------|
| `pending` | `in_progress` | Unit writer starts |
| `in_progress` | `complete` | Unit writer succeeds |
| `in_progress` | `failed` | Unit writer fails |
| `failed` | `in_progress` | Retry attempt |

### Manifest Status Rules

- `in_progress`: Any unit is pending or in_progress
- `complete`: All units are complete (none pending, none failed)

---

## Batch Assignments Contract

### Batch Assignments Location

Always at `[spec_output_path]/_batch-assignments.yaml` (alongside unit specs)

### Immutability

`_batch-assignments.yaml` is written once during the prep phase and is read-only during execution.

- Batch agents READ the file to get their unit assignments
- Batch agents do NOT write status updates to this file
- Manifest is the single source of truth for unit/batch status
- This prevents race conditions when multiple batch agents run in parallel

### Batch Assignments Schema

```yaml
# Batch assignments metadata (IMMUTABLE after prep phase)
config:
  parallel_max: 5            # From SKILL.md parallel_max
  units_per_agent_per_round: 8  # Context window safety limit
  total_units: number        # Total count of units
  total_batches: number      # Computed: ceil(total_units / units_per_agent_per_round)

# Batch definitions (READ-ONLY during execution)
batches:
  - batch_id: 1              # 1-based batch identifier
    unit_ids:                # Array of unit_ids assigned to this batch
      - "homepage"
      - "about"
      - "services-plumbing"
      # ... contiguous assignment
    unit_count: number       # Count of units in this batch

```

### Batch Assignment Algorithm

1. **Compute batch count:** `ceil(total_units / units_per_agent_per_round)`
2. **Contiguous assignment:** Distribute units across batches evenly
3. **Write _batch-assignments.yaml** with all assignments computed

### Batch Status Determination

Batch status is DERIVED from manifest unit statuses (not stored in `_batch-assignments.yaml`):

| Batch Status | Determination |
|--------------|---------------|
| `pending` | All units in batch have status `pending` |
| `in_progress` | Any unit in batch has status `in_progress` |
| `complete` | All units in batch have status `complete` |
| `partial` | Mix of `complete` and `failed` statuses |
| `failed` | All units in batch have status `failed` |

---

## Paragraph Structure Rules

**See `libraries/seo-conversion-blueprint.md` §12 "Paragraph Structure & Readability (The Chunking Protocol)"** for comprehensive rules including:
- Hard limits (45 words, max 1 long sentence, max 3 sentences)
- Breaking signals (when to start new paragraphs)
- Reconciliation strategies (SEO density + paragraph limits)
- Priority order (paragraph structure takes precedence)

---

## Post-Writing Validation Contract

After completing all content sections and before outputting the `<!-- METADATA -->` delimiter, every unit subroutine MUST apply `structure/paragraph-validation` with `fix_mode: true` to all written content.

This is a separate restructuring pass — not a self-check within the Validate Output step. The restructuring pass uses SEO Blueprint §12.3 reconciliation strategies to split violations while preserving meaning and SEO principles 1-11.

**Timing:** After the last content-writing step (internal links, cross-references), before `<!-- METADATA -->`.

**Ownership:** The unit subroutine owns this step. The batch writer inherits it through inline execution.

---

## SEO Evidence Contract

### Required Table Format

```markdown
## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| 1. Context Injection & Simulated Specificity | "[Quoted example]" |
| 2. Vector Space & Semantic Clustering | "[Quoted example]" |
| 3. SPO Integrity | "[Quoted example]" |
| 4. Trojan Horse Strategy | "[Quoted example]" |
| 5. Entity Anchoring | "[Quoted example]" |
| 6. Russian Doll Logic | "[Quoted example]" |
| 7. Information Gain & Density | "[Quoted example]" |
| 8. Citation Nugget | "[Quoted example]" |
| 9. Double Duty Rule | "[Quoted example]" |
| 10. Conversion Pattern Integration | "[Quoted example]" |
| 11. Technical Hygiene | "[Quoted example]" |
| 12. Paragraph Structure & Readability | "[Quoted example]" |
```

### Evidence Rules

- Quotes MUST be actual text from the written content
- Each quote: 1-2 sentences maximum
- ALL 12 principles MUST have evidence
- No generic examples - only quotes from this specific page

---

## CTA Vectorization Contract

### Transformation Rules

| Generic (Forbidden) | Vectorized (Required) |
|---------------------|----------------------|
| "Contact us" | "Schedule your [service] consultation in [location]" |
| "Learn more" | "Explore our [service] options for [area] homes" |
| "Get started" | "Book your free [service] estimate in [location]" |
| "Call now" | "Call [Brand] for emergency [service] in [location]" |

### National CTA Patterns

| Generic (Forbidden) | Vectorized (Required) |
|---------------------|----------------------|
| "Request a demo" | "See how [Solution] works for [industry] teams" |
| "Start free trial" | "Try [Solution] free for 14 days" |
| "Contact sales" | "Talk to a [Solution] specialist about [use case]" |
| "Download now" | "Get the [Topic] guide for [industry] leaders" |

### E-commerce CTA Patterns

| Generic (Forbidden) | Vectorized (Required) |
|---------------------|----------------------|
| "Add to cart" | "Add [Product] to cart — ships free" |
| "Buy now" | "Buy [Product] — [trust signal]" |
| "Compare" | "Compare [Product A] vs [Product B]" |
| "Read more" | "Read the [Category] buying guide" |

### CTA Requirements

- MUST include service keyword (local) or solution/product keyword (national/ecommerce)
- MUST include location keyword
- MUST include brand name for homepage CTAs
- National: MUST include value proposition or social proof signal
- E-commerce: SHOULD include trust signal (free shipping, return policy, etc.)

---

## Brand Voice Application Rules

When `inputs.voice` is present (not null), apply these rules throughout content writing:

1. **Tone guidance:** Use `voice.tone` descriptors to guide vocabulary choices
2. **Sample phrases:** Reference `voice.sample_phrases` for approved patterns and rhythms
3. **Page guidance:** Apply `voice.page_guidance` for page-type emphasis
4. **Vocabulary check:** Use words from `voice.vocabulary.use`, avoid words in `voice.vocabulary.avoid`
5. **Core theme:** Ensure `voice.core_theme` resonates in hero and CTA copy

**If `inputs.voice` is null:** Use professional neutral tone. No voice-specific adjustments needed.

### Expected Voice File Format

When users create a brand voice file at `/.spec/shared/business/brand/voice.md`, it should follow this structure:

| Section | Format | Required |
|---------|--------|----------|
| Core Theme | Single quoted tagline | Yes |
| Tone Descriptors | Bulleted list with explanations | Yes |
| Vocabulary Palette | USE: / AVOID: word lists | Yes |
| Sample Phrases | Bulleted quotes | Optional |
| Application by Page Type | Table with page type → emphasis | Optional |

---

## Audience Language Contract

Renderable body prose, `inputs.seo.title`, and `inputs.seo.description` use customer-visible benefit language rather than framework methodology vocabulary. The framework-owned blocklist is `.claude/skills/_shared/constants/meta-jargon-prohibitions.json`.

- `voice.vocabulary.avoid` retains its existing writer-side behavior and is not an input to this contract.
- A blocklisted term is allowed only when the whole normalized term is declared in `voice.vocabulary.use`; one declaration does not exempt another term.
- Prep restates source USPs as evidence-faithful customer benefits before writing renderable unit-spec fields. It omits untranslatable USPs and reports them as Step 7 DATA GAPS warnings without inventing claims.
- The blocking `meta-jargon` content-quality rule enforces this contract against visible markdown body text and matched unit-spec SEO metadata. Link destinations and content after `<!-- METADATA -->` are outside the visible-body scan; anchor labels remain in scope.
- `pv-skip` markers and `content_origin` do not suppress this rule.

---

## Page-Type-Specific Requirements

**Section lists come from the wireframe deliverable**, not from this file. The wireframe defines which sections appear on each template type and in what order. Writers fill those sections with content.

### Content Requirements by Scope

These are content quality requirements — not section lists. The wireframe determines structure; these requirements ensure content quality within that structure.

- Location in first 100 words of every page

#### Local Scope
- Service-specific terminology
- Neighborhood names and local landmarks on location pages
- At least 2 internal links per page

#### National Scope
- Solution-specific terminology on solution pages
- Feature-benefit mapping
- At least 2 internal links to related pages (industry, resource)
- Case studies: at least 2 measurable metrics
- Resource pages: pillar-spoke linking (pillar → all spokes, spoke → pillar)

#### E-commerce Scope
- Unique product descriptions (not manufacturer copy)
- At least 3 product specifications per product page
- Schema markup guidance (Product, Offer)
- Cross-sell/upsell product links
- Buying guides: links to at least 3 product pages with genuine pros/cons

#### Legal Pages (All Scopes)
- Business name and address
- Effective date
- Contact information

#### Commerce Functional Pages (E-commerce)
- **Cart**: empty cart message, line item labels, checkout CTA
- **Checkout**: step labels, trust signals, security messaging
- **Account**: welcome message, section labels
- **Wishlist**: empty state, sharing prompt
- **Order Tracking**: status labels, support info
- Focus: conversion and trust signals (minimal SEO)

---

## File Naming Contract

### Output Path Pattern

```
[output_path]/
├── core-pages/[slug].md           # All scopes
├── legal-pages/[slug].md          # All scopes
├── service-pages/[slug].md        # Local
├── location-pages/[slug].md       # Local
├── solution-pages/[slug].md       # National
├── industry-pages/[slug].md       # National
├── resource-pages/[slug].md       # National
├── case-study-pages/[slug].md     # National
├── pricing-pages/[slug].md        # National
├── product-pages/[slug].md        # Ecommerce
├── category-pages/[slug].md       # Ecommerce
├── buying-guides/[slug].md        # Ecommerce
├── comparison-pages/[slug].md     # Ecommerce
└── commerce-functional/[slug].md  # Ecommerce
```

### Slug Rules

- Lowercase only
- Hyphens for word separation
- No special characters
- Match route slug exactly
