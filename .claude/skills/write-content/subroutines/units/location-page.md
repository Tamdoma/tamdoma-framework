---
name: units/location-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes location page content. Accepts unit spec, produces single page file.
  Emphasizes local details and local trust signals.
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

Writes a single location page based on a pre-generated unit spec. Emphasizes local landmarks and service area details from the records.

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
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`, then `inputs.voc.research_path`) | Voice sources, then customer-words research, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Business info files | It should be in `inputs.business.*`, `inputs.location_details.*` and `inputs.area_facts` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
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
- `inputs.location_details.services`: Services available at this location
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)
- `inputs.area_facts`: Area rows for this location's places, from prep Step 5b (optional)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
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

Follow `libraries/writer-brief.md` for every section below: voice, customer words, facts from records, the page job and approved text. Use the section markers and the render-ready field contract in `kit/contracts.md`.

### Step 3.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Location]

[Location-first hook]

[Services available statement]

[CTA line: the spec's next step, as the button label]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the services-available statement the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

### Step 5: Write Location Intro Section

```markdown
<!-- section: location-intro -->

## Serving [Location] and Surrounding Areas

[Area facts from `inputs.area_facts` tied to the page subject, per writer-brief § 5]

[Service area boundaries - what's included]

[Local expertise with trust signals - years serving area]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Area rows:** area content (neighbourhoods, landmarks, community, local history, local market) comes only from `inputs.area_facts`: a `research` row's `statement` is used only within its `qualifications` (place and time), and a `folder` row's `text` is the owner's own words, used as written. Make no area claim beyond those rows.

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

### Step 8: Add Internal Links

- Link to all service pages
- Link to adjacent location pages
- Minimum 3 internal links

### Step 8b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 10: Add Handoff Notes

Standard format with local-specific decisions noted.

### Step 11: Validate Output

- [ ] Every area claim comes from an `inputs.area_facts` row
- [ ] Service links present
- [ ] Local trust signals included

### Step 12: Write Output File

Write to `[output_path]/location-pages/[unit_id].md`

### Step 13: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/location-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] Internal links to services
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
