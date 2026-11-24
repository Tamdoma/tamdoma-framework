---
name: units/buying-guide
parent_skill: write-content
version: "1.0.0"
description: |
  Writes "Best X for Y" and "How to choose" content-commerce pages. Accepts
  unit spec, produces single page file. Blends informational and transactional
  intent with product links and comparison criteria.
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

# Buying Guide Writer

## Purpose

Writes a single buying guide page ("Best X for Y" or "How to choose X") based on a pre-generated unit spec. Produces one markdown file with one section per `inputs.sections` id, in order.

## When to Use

- Orchestrator dispatches with `subroutine: units/buying-guide`
- Unit spec has `unit_type: buying-guide`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`, then `inputs.voc.research_path`) | Voice sources, then customer-words research, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Product catalog | It should be in `inputs.top_picks` and `inputs.comparison_criteria` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
| Other unit specs | Cross-unit work belongs in Finalize phase |

### Failure Mode

If required data is missing from unit spec:
1. **Do NOT** read shared files to find it
2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

---

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML
- `output_path`: Base path for output
- `manifest_path`: Path to manifest.yaml

**From Unit Spec (all required unless noted):**
- `unit_id`: Guide slug (e.g. "best-running-shoes-for-flat-feet")
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.h1`: Hero H1 (meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping) (used when present)
- `inputs.seo.keywords`: Target keywords (used when present)
- `inputs.business.name`: Brand/store name
- `inputs.sections`: Ordered section ids (from wireframes)
- `inputs.page_brief`: Stem blocks, prohibited topics and prohibited sections
- `sections.<id>.brief`: Per-section brief (`required_topics`, `resolution_brief`, `word_ceiling`, optional `heading_directive`)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.guide_topic`: Topic of the guide (render-ready display label)
- `inputs.target_audience`: Who this guide is for (use case or persona) (used when present)
- `inputs.comparison_criteria`: Factors that matter when choosing (e.g. durability, price, comfort) (used when present)
- `inputs.top_picks`: Product recommendations, each with name, route, key strengths, and key weaknesses (used when present)
- `inputs.verdict`: Overall recommendation summary (used when present)
- `inputs.faq_items`: FAQ items about the topic (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `buying-guide`
2. All required `inputs.*` fields are present

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.h1
  - inputs.business.name
  - inputs.voice
  - inputs.sections
  - sections.<id>.brief
  - inputs.page_brief
  - inputs.internal_links
  - inputs.guide_topic
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

Follow `libraries/writer-brief.md` for every section below: voice, customer words, facts from records, the page job and approved text. Use the section markers and the render-ready field contract in `kit/contracts.md`.

### Step 3.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

### Step 4: Write the Page

Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

### Step 11b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 13: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, picks count]
- Decisions: [ranking rationale, criteria weighting, verdict framing]
- Open: [product availability, pricing updates needed, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] H1 equals `inputs.seo.h1` verbatim
- [ ] One section per `inputs.sections` id, in order

### Step 15: Write Output File

Write to `[output_path]/buying-guides/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/buying-guides/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] One section per `inputs.sections` id, in order
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
