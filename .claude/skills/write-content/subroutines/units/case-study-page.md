---
name: units/case-study-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes customer success story content. Accepts unit spec, produces single
  page file. Emphasizes measurable results, social proof signals, and
  challenge-solution-result narrative structure.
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

# Case Study Page Writer

## Purpose

Writes a single customer case study page based on a pre-generated unit spec. Follows the challenge-solution-result narrative arc with mandatory measurable metrics. Produces one markdown file with all required sections.

## When to Use

- Orchestrator dispatches with `subroutine: units/case-study-page`
- Unit spec has `unit_type: case-study-page`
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
| Other business-folder files | Facts should be in the spec; voice arrives through `source_paths` |
| Other unit specs | Cross-unit work belongs in Finalize phase |
| Team overview | It should be in `inputs.team.*` when named people, credentials, or affiliations are used |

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
- `unit_id`: Case study slug (e.g. "acme-corp-case-study")
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[customer name] case study")
- `inputs.business.name`: Brand name
- `inputs.team.people`: Approved team names, aliases, credentials, affiliations, and roles when the case study names people
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.customer_name`: Customer/company name
- `inputs.customer_industry`: Customer's industry
- `inputs.customer_description`: Brief about the customer (size, type, market)
- `inputs.challenge`: The problem the customer faced (before state)
- `inputs.solution`: How the product was implemented
- `inputs.results`: Measurable outcomes (at least 2 metrics required)
- `inputs.customer_quote`: Customer testimonial (optional)
- `inputs.implementation_details`: Timeline, team size, rollout notes (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Case study page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `case-study-page`
2. All required `inputs.*` fields are present
3. `inputs.results` contains at least 2 measurable metrics

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.sections
  - inputs.internal_links
  - inputs.customer_name
  - inputs.customer_industry
  - inputs.customer_description
  - inputs.challenge
  - inputs.solution
  - inputs.results
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

**If `inputs.results` contains fewer than 2 measurable metrics:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Fewer than 2 measurable metrics in inputs.results"`
2. Exit immediately

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

Follow `libraries/writer-brief.md` for every section below: voice, customer words, facts from records, the page job and approved text. Use the section markers and the render-ready field contract in `kit/contracts.md`.

### Step 3.5: Apply Voice Sources

Apply the files in `inputs.voice.sources` (the first entries of the unit's `source_paths`), read whole and in order, per `libraries/writer-brief.md` § Voice. When `sources` is empty, write plainly under the recorded `neutral_draft_approval` and name it in the log.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# How [Customer Name] [Achieved Headline Result] with [Brand]

[Impact summary with key metric and industry context]

[Quick stats bar: 2-3 headline metrics]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 5: Write Challenge Section

```markdown
<!-- section: challenge -->

## The Challenge

[Before state: what was the customer's situation before [Brand]]

[Pain point specifics: operational, financial, or strategic problems]

[Stakes: what was at risk if the problem persisted]
```

### Step 6: Write Solution Section

```markdown
<!-- section: solution -->

## The Solution

[Why [Brand]: what led the customer to choose [Brand]]

[Implementation: how [Brand] was deployed or adopted]

[Key capabilities used: specific features or configurations]
```

### Step 7: Write Results Section

```markdown
<!-- section: results -->

## The Results

**[Metric 1 headline]**: [specific number with context]
[What this metric means and why it matters]

**[Metric 2 headline]**: [specific number with context]
[What this metric means and why it matters]

[Additional qualitative outcomes]
```

**Requirement:** At least 2 measurable metrics with specific numbers.

### Step 8: Write Customer Quote Section

```markdown
<!-- section: customer-quote -->

> "[Customer quote about their experience with [Brand]]"
>
> — [Name], [Title], [Customer Name]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

If `inputs.customer_quote` is not provided, omit this section entirely. Do not fabricate quotes.

### Step 9: Write About the Customer Section

```markdown
<!-- section: about-the-customer -->

## About [Customer Name]

[Brief company description: industry, size, market, notable details]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 10: Write CTA Section

```markdown
<!-- section: cta -->

## See Similar Results for Your [Industry] Team

[Conversion-focused closing connecting reader to customer's success]

[Primary CTA: "Schedule a Demo" / "Talk to Sales" / "Read More Case Studies"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 11: Add Internal Links

Insert links from `inputs.internal_links`:
- Solution page for the product featured
- Industry page matching the customer's vertical
- Related case studies
- Minimum 2 internal links

### Step 11b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 13: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, metrics count]
- Decisions: [narrative angle, metric emphasis, quote placement]
- Open: [missing customer approval, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] At least 2 measurable metrics with specific numbers
- [ ] No fabricated quotes (only use provided quote or omit)

### Step 15: Write Output File

Write to `[output_path]/case-study-pages/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/case-study-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] At least 2 measurable metrics included
- [ ] Customer quote not fabricated

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Must include at least 2 measurable metrics
- Never fabricate customer quotes — use provided or omit
