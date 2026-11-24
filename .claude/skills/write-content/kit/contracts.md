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
| Unit spec YAML | All page-specific data | Yes |
| `source_paths` entries | Voice sources, then customer-words research, read whole and in order | Yes, when the list is not empty |
| Run manifest (direct dispatch only) | Status tracking | Yes |
| Existing artifact | Rewrites only | If rewriting |

### Forbidden Reads (Unit Execution)

Do NOT make Read tool calls to these files. Their data should already be in the unit spec.

| File | Why Forbidden | Where It Belongs |
|------|---------------|------------------|
| IA deliverable | Contains ALL pages; extract target page into spec | Prep phase |
| meta-mapping.md | Contains ALL SEO data; extract target row into spec | Prep phase |
| Content research | Structure for page types; extract sections into spec | Prep phase |
| Business-folder files outside `source_paths` | Facts are extracted into the spec; voice arrives through `source_paths` | Prep phase |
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
    h1: string               # Hero H1, from the meta-mapping row (prep Step 5c)
  voice:                     # Required: resolved by prep Step 0 (extract-unit-specs)
    sources: [string]        # Voice files in read order: approved-copy.md, then voice.md; [] only with an approval
    neutral_draft_approval: string | null  # Operator approval for a neutral draft, copied from the handoff
  voc:                       # Required: resolved by prep Step 0b (extract-unit-specs)
    research_path: string | null  # voc/research.md; null only with an approval
    no_customer_words_approval: string | null  # Operator approval to write without customer words, copied from the handoff
  sections: [string]         # Required for every unit type: the route's wireframe section ids in order (prep Step 5c)
  page_brief:                # Required: from the route's wireframe stem and page briefs (prep Step 5c)
    stem: string
    blocks: [string]
    prohibited_topics:       # Topics the page never covers
      - topic: string
        reason: punished | not_offered | operator
        source: string
    prohibited_sections:     # Sections the page never writes
      - section_id: string
        reason: operator
        source: string
  target_word_count: null    # Prep Step 5c; length comes from each section's word_ceiling
  internal_links:            # Required: from IA
    - to_route: string       # Route only, never a fragment
      href: string           # Optional: link target with the parent lock fragment (prep Step 5c); link to href when present, else to_route
      anchor_text: string
  reviews:                   # Required: page-assigned reviews from customers/google-reviews-by-page.md (prep Step 5d); [] when none
    - reviewer: string
      stars: number          # 1-5
      quote: string          # Verbatim from the record row
      source: string

sections:                    # One entry per inputs.sections id (prep Step 5c); Step 2.6c framing keys sit beside brief
  <section_id>:
    brief:
      required_topics:       # Topics the section must cover
        - topic: string
          source: {kind: string, ref: string}
      heading_directive: string  # Optional: what the H2 must say
      resolution_brief: string   # What the section must resolve for the reader
      word_ceiling: number | null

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
    services: [string]
  area_facts:                # Present only on area-using units (prep Step 5b)
    - origin: research       # A facts/local.md entry, copied whole (id, place, type, statement, qualifications, ...)
    - origin: folder         # No entry left: the owner's own text for the place
      place: string
      text: string
      source_path: string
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
  purchase_facts:            # Verbatim from the product record: sale_quantity, storage_handling, bundle_fulfilment; each is {state: known, value, source} or {state: not_applicable, reason}
  product_record_path: string # Repo-rooted record path, /.spec/shared/business/products/sample-products/[slug].md; provenance only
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

Prep failure: a product in scope with no record, or a record with an absent fact, writes the spec with `status: failed` and carries no `purchase_facts` (`PRODUCT_RECORD_MISSING` for the missing record, `PURCHASE_FACT_MISSING` for the absent fact).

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

#### For `unit_type: custom-page` (All scopes)

Required inputs: `seo.title`, `seo.description`, `seo.h1`, `business.name`, `page_title`, `has_child_pages`, `sections`, `internal_links`. `seo.keywords` is used when present, and `[]` or no key is valid. The unit follows `inputs.sections` and the section briefs like every other unit.

```yaml
inputs:
  page_title: string         # Required: render-ready display label
  has_child_pages: boolean   # Required: true when the IA places other pages under this route
  offices: [{label, phone}]  # Optional: label from the office's locations/<name>/info.md title, phone from facts/gbp-profiles.yaml, absent without that record
```

The writer never enumerates child pages (`CANONICAL_SOURCE_VIOLATION` applies at spec level); `has_child_pages` controls overview framing copy only.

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

Disclaimer placement: legal, privacy, or compliance copy (privacy-policy references, opt-out language, personal-information handling, written-permission notices) MUST NOT appear in narrative fields — never in `blocks[].content`, `items[].description`, card summaries, or paragraph arrays, and never as a parenthesized aside inside them. Its only sanctioned home is the optional `disclaimer` field on a role that declares it (`client-gallery`, `child-listing`) per `.claude/skills/_shared/schemas/section-shape-contract.ts` § Field-Type Purity. The build gate HALTs with `SECTION_DISCLAIMER_IN_NARRATIVE` on violations.

Writers MUST use explicit display fields verbatim for primary entities: `inputs.primary_service`, `inputs.primary_location`, `solution_name`, `industry_name`, `customer_name`, `customer_industry`, `resource_topic`, `product_name`, `product_category`, `category_name`, `guide_topic`, and `comparison_category`. Deriving render-eligible strings from `route` or `unit_id` is forbidden. Title-casing a slug is forbidden as a derivation strategy for any render-eligible string.

Hero H1 canonical source: `inputs.seo.h1` (the meta-mapping H1) for every unit type.

H1 hygiene: the hero H1 is the bare canonical entity or title string from its canonical source, never prefixed by category, service-family, eyebrow, breadcrumb, route-family, or section-label text. Labels live in their own fields (`eyebrow`, `category`, `serviceCategory`); duplicating a label into the H1 (`Commercial Cleaning — Office Cleaning`) is a defect even when the label is accurate.

Hero display line: on a detail page whose approved design picks the small-H1 hero, the H1 above renders small and the first post-H1 paragraph is the display line, rendered as a large paragraph (optionally inside hgroup, never an H2). The hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. A missing hook, value, or CTA line is reported as a named missing value; props never fill a missing writer line.

Prep enforces source quality in `prep/extract-unit-specs.md` Step 2.6d. If the IA source is slug-only or lacks a render-ready editorial display label for a primary-entity field, prep halts with `RENDER_READY_SOURCE_VIOLATION` instead of normalizing, title-casing, or stripping route particles.

The producer contract binds the full render-eligible field class. The deterministic `check-writing-pages.ts` validator in test-verify covers markdown headings and markdown anchor text inside the body region. CTA labels and downstream component props are covered by this producer contract, the prep halt, and unit-subroutine wording when those values are emitted into parseable markdown body content.

---

## Unit Artifact Contract

### Required Frontmatter Fields

```yaml
created: YYYY-MM-DD          # Required
skill: write-content  # Required, exact value
status: draft                # Required: draft | review | approved
business: "[Business Name]"  # Required
page_type: "[type]"          # Required: service | location | core | legal | solution | industry | resource | product | category | buying-guide | comparison | custom
slug: "[page-slug]"          # Required: path-safe identifier
route: "/[path]"             # Required: final route in the form the project's URL policy serves (the `fileUrl` form — slash-free for the kit default `never`+`file`; read from `.build-published.json` on existing projects)
target_location: "[Location]" # Required for service/location pages
```

### Required Sections (All Pages)

Every page MUST include these sections in order:

1. **Section markers** — `<!-- section: {id} -->` before each section (see below)
2. **Content sections** — Section heading (H2) + content blocks (H3/H4)
3. **`<!-- METADATA -->`** delimiter (REQUIRED — hard boundary between content and metadata)
4. **Handoff Notes** - `## Handoff Notes` with Completed, Decisions, Open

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
    unit_type: string        # Required: service-page | location-page | core-homepage | core-about | core-contact | legal-page | custom-page | solution-page | industry-page | resource-page | case-study-page | core-pricing | product-page | category-page | buying-guide | comparison-page | commerce-functional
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

## Brand Voice Application Rules

Voice, customer words and approved text follow `libraries/writer-brief.md`.
`inputs.voice` carries `sources` (voice files read whole, in order) and `neutral_draft_approval`; see Required Unit Spec Fields.

---

## Page-Type-Specific Requirements

**Section lists come from the wireframe deliverable**, not from this file. The wireframe defines which sections appear on each template type and in what order. Writers fill those sections with content.

### Structural Requirements by Page Type

- Resource pages: pillar-spoke linking (pillar → all spokes, spoke → pillar)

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

---

## File Naming Contract

### Output Path Pattern

```
[output_path]/
├── core-pages/[slug].md           # All scopes
├── legal-pages/[slug].md          # All scopes
├── custom-pages/[slug].md         # All scopes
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
