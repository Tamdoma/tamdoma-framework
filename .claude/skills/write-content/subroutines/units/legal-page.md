---
name: units/legal-page
parent_skill: write-content
version: "1.1.0"
description: |
  Writes legal page content (privacy policy, terms, disclaimer).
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

# Legal Page Writer

## Purpose

Writes legal pages with standard legal content customized for the business.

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
| Business info files | It should be in `inputs.*` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |

### Failure Mode

If required data is missing: update manifest `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only; batch workers never read or write the manifest).

---

## Input

**From Unit Spec (all required unless noted):**
- `unit_id`: "privacy" | "terms" | "disclaimer"
- `inputs.seo.title`: SEO title
- `inputs.seo.h1`: Hero H1 (meta-mapping)
- `inputs.business.name`: Business name
- `inputs.business_address`: Business address
- `inputs.contact_email`: Contact email
- `inputs.effective_date`: Policy effective date
- `inputs.sections`: Ordered section ids (from wireframes)
- `inputs.page_brief`: Stem blocks, prohibited topics and prohibited sections
- `sections.<id>.brief`: Per-section brief (`required_topics`, `resolution_brief`, `word_ceiling`, optional `heading_directive`)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)
- `inputs.legal_source`: Verbatim legal text (optional; absent means standard content)
- `inputs.legal_source_path`: Provenance only (optional; never read, never open any file other than the spec)
- `inputs.privacy_context`: Confirmed privacy-context record (optional; `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`/`targeted` — absent means fall back to business address)

## Process

### Step 1: Load and Validate

A spec arriving with `status: failed` is already failed — batch workers log `unit_id: <reason>` and write nothing; direct dispatch sets manifest `status: failed` with that reason and writes nothing.

Verify `unit_type` is `legal-page`. Check all required `inputs.*` fields present.
**If missing:** set `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only for manifest; batch workers fail the unit in the batch log).
Update manifest to `in_progress` (direct dispatch only; batch workers skip manifest updates).

### Step 1.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

Write every section per `libraries/writer-brief.md`: voice, customer words, facts from records, the page job and approved text.

When `inputs.legal_source` is present, voice application does not touch a verbatim body.

### Step 2: Write the Page

Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

The hero holds the H1 (`inputs.seo.h1`) and only what its brief asks for, such as the effective date. The legal text goes in the remaining spec sections, in order.

When `inputs.legal_source` is present, its text is copied unchanged into those sections in order, no rewording and no business insertions.

When `inputs.legal_source` is absent, write standard legal content for `unit_id`. A section brief's topics win over this list:
- `privacy`: Data collection, usage, third parties, contact
- `terms`: Service terms, limitations, governing law
- `disclaimer`: General disclaimer, liability limitations

Business name, contact information and effective date come from the spec. Governing law and jurisdiction, where `inputs.privacy_context` is the record a brief names:
- Governing law for terms: use `inputs.privacy_context.governing_law` when the privacy context is present, even when `legal_jurisdiction` is absent.
- State/jurisdiction: use `inputs.privacy_context.legal_jurisdiction` when present; otherwise derive from `inputs.business_address` (address state)

### Step 3b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 5: Write and Update Manifest (manifest update is direct dispatch only)

Write to `[output_path]/legal-pages/[unit_id].md`. Set status to `complete` (direct dispatch only for manifest; batch workers skip manifest updates).

## Output

- `[output_path]/legal-pages/[unit_id].md`
- Updated manifest (direct dispatch only)

## Validation

- [ ] H1 equals `inputs.seo.h1` verbatim
- [ ] One section per `inputs.sections` id, in order
