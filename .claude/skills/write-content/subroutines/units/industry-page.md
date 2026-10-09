---
name: units/industry-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes industry vertical page content for national B2B brands. Accepts unit
  spec, produces single page file. Emphasizes industry-specific pain points,
  solution fit, and "[solution] for [industry]" keyword patterns.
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

# Industry Page Writer

## Purpose

Writes a single industry vertical page based on a pre-generated unit spec. Targets "[solution] for [industry]" keywords, uses industry-specific terminology, and must include at least one case study reference.

## When to Use

- Orchestrator dispatches with `subroutine: units/industry-page`
- Unit spec has `unit_type: industry-page`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`) | Voice sources, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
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
- `unit_id`: Industry slug (e.g. "healthcare", "financial-services")
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[solution] for [industry]")
- `inputs.business.name`: Brand name
- `inputs.business.usps`: Unique selling points
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.industry_name`: Industry vertical name
- `inputs.industry_challenges`: Key pain points for this industry
- `inputs.solution_fit`: How the product solves industry problems
- `inputs.case_study_ref`: At least one case study reference (customer, result, metric)
- `inputs.industry_features`: Industry-specific features or configurations (optional)
- `inputs.compliance_notes`: Compliance, regulatory, or integration requirements (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Industry page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `industry-page`
2. All required `inputs.*` fields are present

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.business.usps
  - inputs.sections
  - inputs.internal_links
  - inputs.industry_name
  - inputs.industry_challenges
  - inputs.solution_fit
  - inputs.case_study_ref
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

Apply the files in `inputs.voice.sources` (the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

### Step 4: Write Industry Hero Section

```markdown
<!-- section: hero -->

# [Industry]

[Industry-first hook - name the industry and its core challenge in first sentence]

[Value proposition: how [Brand] solves this for [industry] teams]

[CTA line: the spec's next step, as the button label]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

### Step 5: Write Industry Challenges Section

```markdown
<!-- section: industry-challenges -->

## Challenges Facing [Industry] Teams

### [Challenge 1]
[Pain point description using industry terminology]

### [Challenge 2]
[Pain point with specific operational or regulatory context]

### [Challenge 3]
[Pain point with measurable cost or risk if unresolved]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 6: Write Solution Fit Section

```markdown
<!-- section: solution-fit -->

## How [Brand] Solves [Industry] Problems

[Solution mapping: each challenge from Step 5 paired with how the product addresses it]

[Workflow description specific to industry use cases]

[Differentiation: what makes this approach unique for [industry]]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 7: Write Case Study Highlight Section

```markdown
<!-- section: case-study-highlight -->

## [Customer Name] Achieves [Key Result] with [Brand]

[Challenge: what the customer faced - 2-3 sentences]

[Solution: how they implemented [Brand] - 2-3 sentences]

[Result: measurable metric + qualitative outcome]

[Customer quote if available]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Requirement:** At least one case study reference with at least one measurable metric.

### Step 8: Write Industry-Specific Features Section

```markdown
<!-- section: industry-features -->

## Built for [Industry]

[Feature 1 with industry-specific context]

[Feature 2 with compliance/regulatory relevance if applicable]

[Feature 3 with integration or workflow detail]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 9: Write Compliance/Integration Section (If Applicable)

```markdown
<!-- section: compliance -->

## [Industry] Compliance & Integrations

[Regulatory compliance details relevant to the industry]

[Key integrations used in the industry]

[Security or data handling assurances]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 10: Write CTA Section

```markdown
<!-- section: cta -->

## Ready to Transform Your [Industry] Operations?

[Conversion-focused closing with industry-specific benefit summary]

[Primary CTA: "Schedule an [industry] demo" / "Talk to an [industry] specialist"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 11: Add Internal Links

Insert links from `inputs.internal_links`:
- Solution pages that serve this industry
- Related industry pages
- Case study full page (if exists)
- Resource pages relevant to the industry
- Minimum 3 internal links per page

### Step 11b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 13: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written]
- Decisions: [industry tone, terminology choices, case study emphasis]
- Open: [any missing compliance details, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] At least 1 case study reference with measurable metric
- [ ] Industry terminology used throughout (not generic language)

### Step 15: Write Output File

Write to `[output_path]/industry-pages/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/industry-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Case study reference present with metric
- [ ] Industry-specific terminology used

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Must include at least one case study reference
