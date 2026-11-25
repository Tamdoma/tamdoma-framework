---
name: units/product-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes individual product page content for e-commerce. Accepts unit spec,
  produces single page file. Emphasizes product-specific SEO, schema markup
  guidance, variant handling, and conversion-oriented descriptions.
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

# Product Page Writer

## Purpose

Writes a single product page based on a pre-generated unit spec. Produces one markdown file with one section per `inputs.sections` id, in order.

## When to Use

- Orchestrator dispatches with `subroutine: units/product-page`
- Unit spec has `unit_type: product-page`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| Every `source_paths` entry (`inputs.voice.sources`, then `inputs.voc.research_path`, then the record files) | Voice sources, customer-words research, then the business records this unit's facts live in, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | SEO data lives in the SEO plan; specs carry no SEO keys and the build reads the plan |
| Product catalog | It should be in `inputs.product_*` fields |
| Business-folder files outside the unit's `source_paths` entries | Records the writer needs are on the unit's `source_paths` list; anything missing is a prep defect, name it under Open |
| Other unit specs | Cross-unit work belongs in Finalize phase |

### Failure Mode

If required data is missing from unit spec:
1. **Do NOT** read shared files to find it
2. **DO** update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
3. **DO** exit immediately (fail fast)

This surfaces the problem to prep phase where it belongs.

---

## Input

**Required (from spawn):**
- `unit_spec_path`: Path to unit spec YAML
- `output_path`: Base path for output
- `manifest_path`: Path to manifest.yaml

**From Unit Spec (all required unless noted):**
- `unit_id`: Product slug
- `route`: Route path
- `inputs.sections`: Ordered section ids (from wireframes)
- `inputs.page_brief`: Stem blocks, prohibited topics and prohibited sections
- `sections.<id>.brief`: Per-section brief (`required_topics`, `resolution_brief`, `word_ceiling`, optional `heading_directive`)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.product_record_path`: Repo-rooted product record path (provenance only; the record is never read) (used when present)
- `inputs.usage_instructions`: Usage or care instructions (optional)
- `inputs.cross_sell`: Related products for cross-sell/upsell (optional)
- `inputs.review_guidance`: Review integration notes (optional)
- `inputs.schema_hints`: Additional structured data hints (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)
- `inputs.record_paths`: Business-record files the writer reads whole through `source_paths`; facts come from these records, never from spec copies

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `product-page`
2. All required `inputs.*` fields are present

**Required fields check:**
```yaml
required:
  - inputs.voice
  - inputs.sections
  - sections.<id>.brief
  - inputs.page_brief
  - inputs.internal_links
  - inputs.product_record_path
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

**Purchase-fact rule:** every purchase-facts entry (`sale_quantity`, `storage_handling`, `bundle_fulfilment`) with `state: known` in the product record at `inputs.product_record_path` MUST be stated in the page's visible copy before `<!-- METADATA -->`, in the writer's own words with the entry's `value` meaning preserved verbatim. The record text is the sanctioned statement of the fact; sentence framing and wording are the writer's. An entry with `state: not_applicable` is never surfaced as a copy claim. Product facts (name, price, features, specifications, description material) likewise come from that record file, never from spec copies.

### Step 14b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 16: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, schema notes]
- Decisions: [description angle, feature emphasis, cross-sell selections]
- Open: [missing review data, pending variant details, suggested follow-ups]
```

### Step 17: Validate Output

Run validation shortcuts:
- [ ] One section per `inputs.sections` id, in order

### Step 18: Write Output File

Write to `[output_path]/product-pages/[unit_id].md`

### Step 19: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/product-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] One section per `inputs.sections` id, in order
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Variant handling follows one-canonical-URL rule

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- One canonical page per product, variant selector for options
