---
name: units/solution-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes national brand solution/product page content. Accepts unit spec,
  produces single page file. Emphasizes topical authority, feature-based
  long-tail keywords, and conversion-oriented social proof.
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

# Solution Page Writer

## Purpose

Writes a single solution/product page for a national brand based on a pre-generated unit spec. Produces one markdown file with all required sections. Focuses on topical authority, solution-keyword targeting, and feature-based long-tail terms.

## When to Use

- Orchestrator dispatches with `subroutine: units/solution-page`
- Unit spec has `unit_type: solution-page`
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
| Content research | It should be in `inputs.sections` |
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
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
- `unit_id`: Solution slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[solution name]", "[solution] software", "[solution] platform")
- `inputs.business.name`: Brand name
- `inputs.business.usps`: Unique selling points
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.solution_name`: Name of the solution/product
- `inputs.solution_category`: Category (e.g. CRM, ERP, analytics)
- `inputs.features`: Feature list with benefit descriptions
- `inputs.use_cases`: Target use cases or personas
- `inputs.integrations`: Platform/integration details (optional)
- `inputs.social_proof`: Case study highlights, metrics, logos (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Solution page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `solution-page`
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
  - inputs.solution_name
  - inputs.solution_category
  - inputs.features
  - inputs.use_cases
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

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Solution]

[Solution-first hook]

[Value proposition - what problem it solves, for whom]

[CTA line: the spec's next step, as the button label]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

### Step 5: Write Solution Overview Section

```markdown
<!-- section: solution-overview -->

## What Is [Solution Name]?

[What the solution is, in plain factual terms]

[What the solution does, who needs it, how it works]

[Category positioning - where it fits in the market landscape]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 6: Write Features/Capabilities Section

```markdown
<!-- section: features-capabilities -->

## Key Features

### [Feature Name 1]
[Feature description with concrete benefit]
[Specific use case example]

### [Feature Name 2]
[Feature description]
[Integration or workflow context]

### [Feature Name 3]
[Feature description - conclude with measurable outcome]
```

### Step 7: Write Use Cases Section

```markdown
<!-- section: use-cases -->

## How Teams Use [Solution Name]

### [Use Case / Persona 1]
[Scenario description with pain point → solution flow]

### [Use Case / Persona 2]
[Scenario description with specific workflow details]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 8: Write Integration/Platform Details Section

```markdown
<!-- section: integration -->

## Integrations & Platform

[Platform overview - deployment options, tech stack compatibility]

[Key integrations list with context on each]

[API/extensibility note if applicable]
```

### Step 9: Write Social Proof Section

```markdown
<!-- section: social-proof -->

## Trusted by [Industry/Type] Teams

[Case study highlight with measurable result - metric + context]

[Customer quote or testimonial]

[Logos or trust signal indicators]
```

### Step 10: Write FAQ Section

```markdown
<!-- section: faq -->

## Frequently Asked Questions About [Solution Name]

**[Question with solution keyword]?**
[Answer]

**[Question about pricing/implementation]?**
[Answer with specific details, link to pricing if applicable]

**[Question about comparison/alternatives]?**
[Answer positioning strengths honestly]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 11: Write CTA Section

```markdown
<!-- section: cta -->

## Get Started with [Solution Name]

[Conversion-focused closing with benefit summary]

[Primary CTA: "Schedule a Demo" / "Start Free Trial" / "Contact Sales"]

[Secondary CTA: "Download datasheet" / "Watch product tour"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 12: Add Internal Links

Insert links from `inputs.internal_links`:
- Related solution pages (cross-sell)
- Industry pages that reference this solution
- Resource pages (guides, case studies)
- Pricing page
- Minimum 3 internal links per page

### Step 12b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 14: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written]
- Decisions: [voice choices, feature emphasis, CTA type]
- Open: [any missing social proof, suggested follow-ups]
```

### Step 15: Validate Output

Run validation shortcuts:
- [ ] Features include concrete benefits (not just feature names)
- [ ] At least 3 internal links present

### Step 16: Write Output File

Write to `[output_path]/solution-pages/[unit_id].md`

### Step 17: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/solution-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Feature grid includes benefits, not just names
- [ ] Social proof includes at least one metric (if provided)

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
