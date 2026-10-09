---
name: units/core-homepage
parent_skill: write-content
version: "1.0.0"
description: |
  Writes homepage content. Primary brand positioning and service overview.
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write deliverables
  - key: ia_path
    type: path
    description: Path to IA deliverable (provides structure and page taxonomy)
  - key: wireframes_path
    type: path
    description: Path to wireframe deliverables directory (provides canonical section names and order per template type)
  - key: unit_spec_path
    type: path
    description: Unit spec YAML for the specific page.
  - key: manifest_path
    type: path
    description: Path to manifest.yaml for status tracking.
  optional:
  - key: business_name
    type: string
    description: Business name (can be derived from IA)
  - key: business_type
    type: enum
    values:
    - PLB
    - SAB
    - B2B
    - B2C
    - ECOMMERCE
    description: Business type (PLB/SAB for local, B2B/B2C for national, ECOMMERCE for e-commerce)
  - key: business_scope
    type: enum
    values:
    - LOCAL
    - NATIONAL
    - ECOMMERCE
    description: Business scope (auto-detected from business_type if absent)
  - key: has_ecommerce
    type: boolean
    description: True if business has ecommerce addon pages (product, category, etc.)
  - key: brand_voice_path
    type: path
    description: Path to brand voice guidelines file
    embed_as: inputs.voice
---

# Homepage Writer

## Purpose

Writes the homepage with brand-first messaging, service overview, and primary conversion paths.

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`, then `inputs.voc.research_path`) | Voice sources, then customer-words research, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| Business info files | It should be in `inputs.business.*` |
| IA deliverable | It should be in `inputs.services`, `inputs.internal_links` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
| Team overview | It should be in `inputs.team.*` |

### Failure Mode

If required data is missing: update manifest `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only; batch workers never read or write the manifest).

---

## Input

**From Unit Spec (all required unless noted):**
- `unit_id`: "homepage"
- `inputs.seo.title`: SEO title
- `inputs.seo.description`: Meta description
- `inputs.business.name`: Business name
- `inputs.business.usps`: Unique selling points
- `inputs.team.people`: Approved team names, aliases, credentials, affiliations, and roles
- `inputs.sections`: Sections list (null — homepage uses hardcoded structure below)
- `inputs.primary_location`: Primary service area
- `inputs.services`: All services offered (optional)
- `inputs.internal_links`: Links to service and location pages
- `inputs.value_proposition`: Core value proposition (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

## Process

### Step 1: Load and Validate

Verify `unit_type` is `core-homepage`. Check all required `inputs.*` fields present.
**Exception:** `inputs.sections` is null for homepage — this is expected, not an error.
**If other fields missing:** set `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only for manifest; batch workers fail the unit in the batch log).
Update manifest to `in_progress` (direct dispatch only; batch workers skip manifest updates).

### Step 1.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

Write every section per `libraries/writer-brief.md`: voice, customer words, facts from records, the page job and approved text.

### Step 2: Write Hero Section

```markdown
<!-- section: hero -->

# [Business Name]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

Brand-first hook with:
- Primary value proposition
- Service category overview
- Location context
- Primary CTA

### Step 3: Write Services Overview

Brief overview of each service category with internal links.

### Step 4: Write Why Choose Us

Trust signals, differentiators, years in business.

### Step 5: Write Service Area

Service area overview with links to location pages. When the spec carries `inputs.area_facts`, local area content comes only from those rows: a `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written. Make no area claim beyond those rows.

### Step 5b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 7: Write and Update Manifest (manifest update is direct dispatch only)

Write to `[output_path]/core-pages/homepage.md`. Set status to `complete` (direct dispatch only for manifest; batch workers skip manifest updates).

## Output

- `[output_path]/core-pages/homepage.md`
- Updated manifest (direct dispatch only)

## Notes

- Homepage has most internal links (to all key pages)
