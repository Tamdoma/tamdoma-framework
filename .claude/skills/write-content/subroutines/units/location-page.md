---
name: units/location-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes location page content. Accepts unit spec, produces single page file.
  Emphasizes geographical vectors and local trust signals.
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

# Location Page Writer

## Purpose

Writes a single location page based on a pre-generated unit spec. Emphasizes geographical entity vectors, local landmarks, and service area details.

## When to Use

- Orchestrator dispatches with `subroutine: units/location-page`
- Unit spec has `unit_type: location-page`
- Part of parallel execution wave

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
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Business info files | It should be in `inputs.business.*` and `inputs.location_details.*` |
| Brand voice file | It should be in `inputs.voice.*` |
| Team overview | It should be in `inputs.team.*` |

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
- `unit_id`: Location slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description
- `inputs.business.name`: Business name
- `inputs.team.people`: Approved team names, aliases, credentials, affiliations, and roles
- `inputs.sections`: Required sections list
- `inputs.internal_links`: Links to include
- `inputs.primary_location`: Location being described
- `inputs.location_details.neighborhoods`: Neighborhoods in service area
- `inputs.location_details.landmarks`: Local landmarks (optional)
- `inputs.location_details.services`: Services available at this location
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Location page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `location-page`
2. All required `inputs.*` fields are present

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

Focus on geographical vectors:
- Primary: City, county, state
- Secondary: Neighborhoods, landmarks, ZIP codes
- Patterns: "near [landmark]", "[service] in [location]"

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use professional neutral tone.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Location]

[Location-first hook - city name in first sentence]

[Services available statement with brand anchor]

[Vectorized CTA: "Call [Brand] for [service category] in [location]"]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the services-available statement the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

**Apply:**
- Context Injection (specific location details)
- Entity Anchoring (brand + location)

### Step 5: Write Location Intro Section

```markdown
<!-- section: location-intro -->

## Serving [Location] and Surrounding Areas

[Neighborhood context - specific areas, ZIP codes]

[Service area boundaries - what's included]

[Local expertise with trust signals - years serving area]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Vector Space (geographical semantic neighbors)
- Information Gain (specific neighborhood names)

### Step 6: Write Services Available Section

```markdown
<!-- section: services-available -->

## Our Services in [Location]

### [Service Category 1]
[Brief description with location-specific note]
[Internal link to service page]

### [Service Category 2]
[Brief description with local context]
[Internal link to service page]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Token Proximity (service + location close together)
- Technical Hygiene (entity-based headers)

### Step 7: Write Local Trust Section

```markdown
<!-- section: local-trust -->

## Why [Location] Homeowners Choose [Brand]

| What We Provide | Why It Matters |
|-----------------|----------------|
| [Local offering] | [Location-specific benefit] |
| [Local offering] | [Location-specific benefit] |

[Community involvement paragraph - local awards, sponsorships]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Double Duty (trust signals serve SEO + conversion)
- Conversion Patterns (local social proof)

### Step 8: Add Internal Links

- Link to all service pages
- Link to adjacent location pages
- Minimum 3 internal links

### Step 8a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 8b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 9: Generate SEO Evidence Table

All 12 principles with quoted evidence from THIS page.

### Step 10: Add Handoff Notes

Standard format with local-specific decisions noted.

### Step 11: Validate Output

- [ ] Location in first 50 words
- [ ] Neighborhood names included
- [ ] Service links present
- [ ] Local trust signals included
- [ ] All 12 principles evidenced

### Step 12: Write Output File

Write to `[output_path]/location-pages/[unit_id].md`

### Step 13: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/location-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] Geographical vectors prominent
- [ ] Internal links to services
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Emphasize geographical over topical vectors
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
