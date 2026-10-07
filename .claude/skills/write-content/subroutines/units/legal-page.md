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
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data (including voice) |
| Run manifest (direct dispatch only) | Status tracking |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| Business info files | It should be in `inputs.*` |
| Brand voice file | It should be in `inputs.voice.*` |

### Failure Mode

If required data is missing: update manifest `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only; batch workers never read or write the manifest).

---

## Input

**From Unit Spec (all required unless noted):**
- `unit_id`: "privacy" | "terms" | "disclaimer"
- `inputs.seo.title`: SEO title
- `inputs.business.name`: Business name
- `inputs.business_address`: Business address
- `inputs.contact_email`: Contact email
- `inputs.effective_date`: Policy effective date
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)
- `inputs.legal_source`: Verbatim legal text (optional; absent means standard content)
- `inputs.legal_source_path`: Provenance only (optional; never read, never open any file other than the spec)
- `inputs.privacy_context`: Confirmed privacy-context record (optional; `governing_law`, `legal_jurisdiction`, `consent_scope.regions`, `territories.operating`/`targeted` — absent means fall back to business address)

## Process

### Step 1: Load and Validate

A spec arriving with `status: failed` is already failed — batch workers log `unit_id: <reason>` and write nothing; direct dispatch sets manifest `status: failed` with that reason and writes nothing.

Verify `unit_type` is `legal-page`. Check all required `inputs.*` fields present.
**If missing:** set `status: failed`, `reason: "Missing [field]"`, exit immediately (direct dispatch only for manifest; batch workers fail the unit in the batch log).
Update manifest to `in_progress` (direct dispatch only; batch workers skip manifest updates).

### Step 1.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules, but **lightly** for legal pages:
- Focus on vocabulary avoidance and professional tone
- Clarity and completeness take precedence over brand voice

If `inputs.voice` is null, use professional neutral tone.

When `inputs.legal_source` is present, voice application does not touch a verbatim body.

### Step 2a: Verbatim Legal Source (When `inputs.legal_source` Is Present)

The page body is the source text unchanged: copy `inputs.legal_source` exactly, no rewording. No Step 3 business insertions into the body, no Step 3a validation/restructuring. Continue at Step 3b.

### Step 2b: Standard Legal Content (When `inputs.legal_source` Is Absent)

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

Based on `unit_id`:
- `privacy`: Data collection, usage, third parties, contact
- `terms`: Service terms, limitations, governing law
- `disclaimer`: General disclaimer, liability limitations

### Step 3: Customize for Business

Insert:
- Business name
- Contact information
- Effective date
- Governing law for terms: use `inputs.privacy_context.governing_law` when the privacy context is present, even when `legal_jurisdiction` is absent.
- State/jurisdiction: use `inputs.privacy_context.legal_jurisdiction` when present; otherwise derive from `inputs.business_address` (address state)

### Step 3a: Paragraph Validation Pass

Applies only to Step 2b output; skip for verbatim-source pages.

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 3b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 4: Generate SEO Evidence

All 12 principles with quoted evidence.

### Step 5: Write and Update Manifest (manifest update is direct dispatch only)

Write to `[output_path]/legal-pages/[unit_id].md`. Set status to `complete` (direct dispatch only for manifest; batch workers skip manifest updates).

## Output

- `[output_path]/legal-pages/[unit_id].md`
- Updated manifest (direct dispatch only)

## Notes

- Legal pages have less SEO emphasis
- Focus on clarity and completeness
- Include all required legal disclosures
