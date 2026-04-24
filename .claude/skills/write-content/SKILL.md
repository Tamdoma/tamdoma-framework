---
name: write-content
version: "4.0.0"
_schema_version: "3.0.0"
description: Writes website copy for any business scope — local (PLB/SAB), national (B2B/B2C), and e-commerce. Creates service pages, location pages, solution pages, industry pages, product pages, category pages, buying guides, comparison pages, and all standard pages (homepage, about, contact, legal). Does NOT create website structure, URL hierarchy, or information architecture — only writes text content.
model: opus
tools: Read, Write, Glob, Grep, Bash, WebSearch, WebFetch
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch, WebFetch]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: writing

# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write deliverables"
    - key: ia_path
      type: path
      description: "Path to IA deliverable (provides structure and page taxonomy)"
    - key: wireframes_path
      type: path
      description: "Path to wireframe deliverables directory (provides canonical section names and order per template type)"
  optional:
    - key: business_name
      type: string
      description: "Business name (can be derived from IA)"
    - key: business_type
      type: enum
      values: [PLB, SAB, B2B, B2C, ECOMMERCE]
      description: "Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)"
    - key: business_scope
      type: enum
      values: [LOCAL, NATIONAL, ECOMMERCE]
      description: "Business scope (auto-detected from business_type if absent)"
    - key: has_ecommerce
      type: boolean
      description: "True if business has ecommerce addon pages (product, category, etc.)"
    - key: brand_voice_path
      type: path
      description: "Path to brand voice guidelines file"
      embed_as: "inputs.voice"  # Hook checks unit spec has this field populated
    - key: unit_spec_path
      type: path
      description: "Path to unit spec YAML (for unit execution mode)"
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., prep/extract-unit-specs)"
  variants:
    - when:
        subroutine: "units/service-page"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "units/location-page"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "units/core-homepage"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "units/core-about"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "units/core-contact"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "units/legal-page"
      required:
        - key: unit_spec_path
          type: path
          description: "Unit spec YAML for the specific page"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: unit_id
          type: string
          description: "Unit identifier matching manifest entry"
    - when:
        subroutine: "batch/batch-writer"
      required:
        - key: batch_id
          type: number
          description: "Batch number (1-based) to process"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: batch_assignments_path
          type: path
          description: "Path to _batch-assignments.yaml"

kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - path: libraries/seo-conversion-blueprint.md
      default_load: true
context_loading:
  mode: legacy_full
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/writing/[project]/unit-specs/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  subroutine_path: "subroutines/units/"
  batching:
    # batch_count derives from parallel_max (default 5)
    units_per_agent_per_round: 15  # Context window safety limit per round

# PE2: Parallel Execution Flags
parallelizable: true
parallel_dimension: pages
parallel_max: 5
output_structure: per-page
output_path_pattern: "/.spec/workspaces/[workspace]/deliverables/writing/pages/[project]/[content-type]-pages/[slug].md"
shared_inputs:
  - business_name
  - business_type
  - services
  - locations
  - brand_voice_path
  - ia_path
unique_inputs:
  - unit_spec_path
parallel_notes: |
  Each page is an independent artifact with no shared state.
  Multiple pages can be written concurrently with shared context.
  Recommended: 5 pages per wave for optimal performance.
---

# Local Business Content

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `prep/extract-unit-specs` | Parse IA to generate unit spec YAMLs + batch assignments |
| `prep/init-manifest` | Initialize manifest.yaml at output path |
| `batch/batch-writer` | Process batch of units sequentially (bounded parallelization) |
| `units/service-page` | Write service page from unit spec (local) |
| `units/location-page` | Write location page from unit spec (local) |
| `units/core-homepage` | Write homepage from unit spec (all scopes) |
| `units/core-about` | Write about page from unit spec (all scopes) |
| `units/core-contact` | Write contact page from unit spec (all scopes) |
| `units/legal-page` | Write legal page — privacy, terms (all scopes) |
| `units/solution-page` | Write solution/product page (national) |
| `units/industry-page` | Write industry vertical page (national) |
| `units/resource-page` | Write resource/blog page — pillar or spoke (national) |
| `units/case-study-page` | Write customer case study (national) |
| `units/core-pricing` | Write pricing page (national) |
| `units/product-page` | Write product page (e-commerce) |
| `units/category-page` | Write category page (e-commerce) |
| `units/buying-guide` | Write buying guide — "best X for Y" (e-commerce) |
| `units/comparison-page` | Write product comparison (e-commerce) |
| `units/commerce-functional` | Write functional page micro-copy (e-commerce) |
| `research/page-section-intelligence` | Competitive + domain + expert content research briefs |
| `research/competitor-analysis` | WebSearch + word count analysis |
| `research/entity-extraction` | Geographical + topical entity vectors |
| `seo/blueprint-application` | 12 SEO principles application |
| `structure/paragraph-validation` | Token-proximity paragraph rules |
| `conversion/cta-vectorization` | Entity-based CTA transformation |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss — handoff inputs and business assets will not be loaded.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

## Purpose

Creates ready-to-use markdown website copy for local businesses, optimizing for both topical entity vectors (services, expertise) and geographical entity vectors (locations, service areas). Produces content that ranks in local search while converting visitors through emotionally resonant copy.

## Scaling

**Parallelizable:** Yes | **Max Concurrent:** 5 | **Threshold:** 10+ pages mandatory parallel

## When This Skill Is Used

Orchestrator spawns write-agent with this skill when:
- Creating website copy for a local business
- Writing location-specific service pages
- Developing page content from an information architecture

## Input

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

**Required:**
- `output_path`: Where to write deliverables

**For Prep Phase:**
- `ia_path`: Path to IA deliverable
- `business_name`, `business_type`, `services`, `locations`
- `wireframes_path` (required): Path to wireframe deliverables — provides canonical section names and order per template type. Section definitions come from wireframes.

**For Unit Execution:**
- `unit_spec_path`: Path to unit spec YAML (from prep phase)
- `manifest_path`: Path to manifest.yaml

**Optional:**
- `brand_voice_path`: Path to brand voice guidelines file
- `competitor_urls`: Skip WebSearch if provided

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

## Process

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery — *Required so written content uses real business voice, testimonials, and service details instead of generic copy*

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `business`, `solutions`, `industries`, `customers/testimonials`, `brand/voice`

Skip any categories already provided via explicit handoff inputs.

### Step 0.7: Page Section Intelligence — *Research-informed content structure*

Execute `research/page-section-intelligence` subroutine to produce `_content-research.yaml`.

**Input:** page types from IA, user data path, business type, industry.
**Output:** `_content-research.yaml` at the output directory — consumed by unit writers as optional context for research-informed section structure and content depth.

This step uses WebSearch + WebFetch for competitive analysis. If external research fails, the subroutine degrades gracefully to domain-only mode (user data + expert methodology).

### 1. Input Validation (BLOCKING)

Verify required inputs exist. HALT if missing: "HALT: MISSING_INPUT: [list]"

### 2. Load Kit Context

Load `kit/quickref.md` (default context). Required libraries are injected at spawn time.

### 3. Dispatch Based on Subroutine

**If prep phase:**
- `prep/extract-unit-specs` → Generate unit spec YAMLs from IA
- `prep/init-manifest` → Initialize manifest with pending units

**If unit execution:**
- Route to `units/[unit-type]` based on `unit_spec_path`
- Each unit subroutine writes one page and updates manifest

### 4. Apply SEO Blueprint

All content applies 12 principles from `libraries/seo-conversion-blueprint.md`:
1. Context Injection & Simulated Specificity
2. Vector Space & Semantic Clustering
3. SPO Integrity
4. Trojan Horse Strategy
5. Entity Anchoring
6. Russian Doll Logic
7. Information Gain & Density
8. Definition Nugget
9. Double Duty Rule
10. Conversion Pattern Integration
11. Technical Hygiene
12. Paragraph Structure & Readability

Evidence table required in every page output.

### 5. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Return log path: `Log: [handoff.outputs.log_path]`

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Structure

```
[output_path]/
├── manifest.yaml              # Unit inventory (REQUIRED)
├── service-pages/[slug].md    # Local
├── location-pages/[slug].md   # Local
├── solution-pages/[slug].md   # National
├── industry-pages/[slug].md   # National
├── resource-pages/[slug].md   # National
├── case-study-pages/[slug].md # National
├── product-pages/[slug].md    # E-commerce
├── category-pages/[slug].md   # E-commerce
├── guide-pages/[slug].md      # E-commerce
├── comparison-pages/[slug].md # E-commerce
├── functional-pages/[slug].md # E-commerce
├── core-pages/[slug].md       # All scopes
└── legal-pages/[slug].md      # All scopes
```

### Manifest Format

See `kit/contracts.md` for schema.

### Page Format

See `kit/templates.md` for skeletons. Every page includes:
- YAML frontmatter with page_type, slug, route
- Required sections per page type
- `<!-- METADATA -->` delimiter (REQUIRED — hard boundary between content and metadata)
- `## SEO Principles Applied` evidence table
- `## Handoff Notes`

> **Parser contract:** Everything after `<!-- METADATA -->` is writer-internal metadata. Downstream consumers truncate at this delimiter per the [deliverable metadata boundary convention](../_shared/subroutines/conventions/deliverable-metadata-boundary.md). Content after it MUST NOT appear in rendered pages.

## Validation Checklist

### Execution
- [ ] Log exists at correct path
- [ ] Task output includes `Log: [handoff.outputs.log_path]`

### Input Validation
- [ ] Input Validation (BLOCKING) executed first
- [ ] No invented data for missing inputs

### Partitioned Execution
- [ ] Kit/quickref.md loaded
- [ ] Required libraries loaded
- [ ] Manifest.yaml exists and current
- [ ] All units have corresponding files

### Content Quality
- [ ] SEO evidence table has all 12 principles
- [ ] Paragraph structure per `kit/contracts.md`
- [ ] CTAs vectorized with service + location
- [ ] No placeholder text remains

## Quality Criteria

**Strong content:** Location in first 100 words, vectorized CTAs, brand re-anchoring every 3 sentences, evidence table complete.

**Weak content:** Generic CTAs, pronoun drift, missing geographical vectors, citation nuggets on every H2.

## Handoff Requirements

- Manifest path for verification
- Completed pages list
- Any missing info or follow-up needed

