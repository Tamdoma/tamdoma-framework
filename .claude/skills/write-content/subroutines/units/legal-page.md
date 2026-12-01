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
| Every `source_paths` entry (`inputs.voice.sources`, then `inputs.voc.research_path`, then the record files) | Voice sources, customer-words research, then the business records this unit's facts live in, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| Business info files | They are on the unit's `source_paths` list when prep put them there; read the record, never the folder |
| Business-folder files outside the unit's `source_paths` entries | Records the writer needs are on the unit's `source_paths` list; anything missing is a prep defect, name it under Open |

### Failure Mode

If required data is missing: update manifest `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only; batch workers never read or write the manifest).

---

## Input

**From Unit Spec (all required unless noted):**
- `unit_id`: "privacy" | "terms" | "disclaimer"
- `inputs.sections`: Ordered section ids (from wireframes)
- `inputs.page_brief`: Stem blocks, prohibited topics and prohibited sections
- `sections.<id>.brief`: Per-section brief (`required_topics`, `resolution_brief`, `word_ceiling`, optional `heading_directive`)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)
- `inputs.record_paths`: Business-record files the writer reads whole through `source_paths`; facts come from these records, never from spec copies
- `inputs.legal_source_path`: Repo-rooted path of the verbatim legal source file (optional; absent means standard content). When present the file is one of the unit's `source_paths` entries: read it whole and copy its text byte-identical into the page's legal sections.
- `inputs.privacy_context_path`: Repo-rooted path of the privacy-context record (optional; absent means fall back to the business address in `business/info.md`). When present the file is on `source_paths` and carries `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`/`targeted`, and optional `advertising`.

## Process

### Step 1: Load and Validate

A spec arriving with `status: failed` is already failed — batch workers log `unit_id: <reason>` and write nothing; direct dispatch sets manifest `status: failed` with that reason and writes nothing.

Verify `unit_type` is `legal-page`. Check all required `inputs.*` fields present.
**If missing:** set `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only for manifest; batch workers fail the unit in the batch log).
Update manifest to `in_progress` (direct dispatch only; batch workers skip manifest updates).

### Step 1.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

Write every section per `libraries/writer-brief.md`: voice, customer words, facts from records, the page job and approved text.

When `inputs.legal_source_path` is present, voice application does not touch the verbatim body.

### Step 2: Write the Page

Write the hero and every other section per `libraries/writer-brief.md` § 4, from `inputs.sections` and the section briefs, placing `inputs.internal_links` per § 7. This file adds no section and no heading.

The legal text fills the spec sections after the hero, in order.

When `inputs.legal_source_path` is present, the file it names is copied byte-identical into those sections in order, no rewording and no business insertions.

When `inputs.legal_source_path` is absent, write standard legal content for `unit_id`. A section brief's topics win over this list:
- `privacy`: Data collection, usage, third parties, contact
- `terms`: Service terms, limitations, governing law
- `disclaimer`: General disclaimer, liability limitations

Business name, contact information, address and effective date come from the core record `business/info.md` (on `source_paths`). Governing law and jurisdiction come from the privacy-context record at `inputs.privacy_context_path` when the key is present:
- Governing law for terms: use the record's `governing_law`, even when `legal_jurisdiction` is absent.
- State/jurisdiction: use the record's `legal_jurisdiction` when present; otherwise derive from the business address state in `business/info.md`.

When `unit_id` is `privacy` and the record's `advertising` is `on`, the page says that Google may use the site's analytics data for advertising, including ad measurement and ad personalization, and names how to opt out: Google's ad settings at https://myadcenter.google.com and the Google Analytics opt-out browser add-on. When `inputs.legal_source_path` is present, the verbatim text stays unchanged, and a verbatim source without this disclosure is listed as a gap in the log's Handoff Notes.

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

- [ ] One section per `inputs.sections` id, in order
