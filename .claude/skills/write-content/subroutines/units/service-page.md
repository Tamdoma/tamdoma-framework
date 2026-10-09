---
name: units/service-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes service page content. Accepts unit spec, produces single page file.
  Applies SEO blueprint principles with evidence documentation.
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

# Service Page Writer

## Purpose

Writes a single service page based on a pre-generated unit spec. Produces one markdown file with all required sections and SEO evidence.

## When to Use

- Orchestrator dispatches with `subroutine: units/service-page`
- Unit spec has `unit_type: service-page`
- Part of parallel execution wave

---

## Spec-First Execution Contract

**This unit follows the Parallel Unit Contract from `kit/contracts.md`.**

### Allowed Reads

| File | Purpose |
|------|---------|
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data (including voice) |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Content research | It should be in `inputs.sections` |
| Brand voice file | It should be in `inputs.voice.*` |
| Team overview | It should be in `inputs.team.*` |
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
- `unit_id`: Page slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords
- `inputs.business.name`: Business name
- `inputs.business.type`: PLB or SAB
- `inputs.business.usps`: Unique selling points
- `inputs.team.people`: Approved team names, aliases, credentials, affiliations, and roles
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.primary_service`: Service being described
- `inputs.primary_location`: Target location
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Service page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `service-page`
2. All required `inputs.*` fields are present

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.business.type
  - inputs.business.usps
  - inputs.team.people
  - inputs.sections
  - inputs.internal_links
  - inputs.primary_service
  - inputs.primary_location
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

From `kit/quickref.md`:
- Review 12 SEO principles summary
- Check validation shortcuts
- Note common gotchas to avoid

From `kit/contracts.md`:
- Follow paragraph structure rules
- Apply CTA vectorization requirements
- Use required section markers

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use professional neutral tone.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Service]

[Emotional hook with location context - mention service + location in first sentence]

[Value proposition with brand anchor - SPO integrity]

[Vectorized CTA: "Schedule your [service] consultation in [location]"]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

**Apply:**
- Context Injection (specific scenario, not abstract)
- Token Proximity (brand within 7 words of benefit)
- Entity Anchoring (brand in section)

### Step 5: Write Service Intro Section

```markdown
<!-- section: service-intro -->

## What Is [Service]?

[Citation Nugget - 40-60 words, purely factual, no marketing]

[SPO explanation - what the service does, who needs it]

[Benefits with entity anchoring - re-anchor to brand]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Citation Nugget (exactly one, factual)
- SPO Integrity (clear subject-verb-object)
- Russian Doll (chain reasoning)

### Step 6: Write Process Section

```markdown
<!-- section: process-steps -->

## Our [Service] Process

**1. [Step Name]**
[Description with specific details - bursty vector if applicable]

**2. [Step Name]**
[Description - Russian Doll from previous step]

**3. [Step Name]**
[Description - conclude with benefit]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Information Gain (specific nouns, not "solutions")
- Russian Doll (object → subject chaining)
- Technical Hygiene (numbered list)

### Step 7: Write Benefits Section

```markdown
<!-- section: benefits -->

## Benefits of [Service]

### [Benefit Title]
[Trojan Horse: emotion + SPO logic + outcome]

### [Benefit Title]
[Token Proximity: brand within 5-7 words of benefit]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Trojan Horse (emotion wrapping logic)
- Vector Space (semantic neighbors)
- Double Duty (algorithm + reader)

### Step 8: Write FAQ Section

```markdown
<!-- section: faq -->

## Common Questions About [Service]

**[Question with service keyword]?**
[Answer with SPO integrity - 2-3 sentences]

**[Question with location context]?**
[Answer with local specifics]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Conversion Patterns ("Even if..." objection handling)
- Entity Anchoring (brand in answers)

### Step 9: Add Internal Links

Insert links from `inputs.internal_links`:
- Service → Location links
- Related service links
- Minimum 2 internal links per page

### Step 9a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 9b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 10: Generate SEO Evidence Table

```markdown
## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| 1. Context Injection & Simulated Specificity | "[actual quote from page]" |
| 2. Vector Space & Semantic Clustering | "[actual quote]" |
| 3. SPO Integrity | "[actual quote]" |
| 4. Trojan Horse Strategy | "[actual quote]" |
| 5. Entity Anchoring | "[actual quote]" |
| 6. Russian Doll Logic | "[actual quote]" |
| 7. Information Gain & Density | "[actual quote]" |
| 8. Citation Nugget | "[actual quote]" |
| 9. Double Duty Rule | "[actual quote]" |
| 10. Conversion Pattern Integration | "[actual quote]" |
| 11. Technical Hygiene | "[actual quote]" |
| 12. Paragraph Structure & Readability | "[actual quote]" |
```

**Critical:** ALL 12 principles must have quoted evidence from THIS page.

### Step 11: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, word count, SEO evidence]
- Decisions: [voice choices, section variations]
- Open: [any missing info, suggested follow-ups]
```

### Step 12: Validate Output

Run validation shortcuts:
- [ ] Location in first 100 words
- [ ] Brand re-anchored every 3 sentences
- [ ] Exactly 1 Citation Nugget
- [ ] CTAs vectorized with service + location
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence

### Step 13: Write Output File

Write to `[output_path]/service-pages/[unit_id].md`

### Step 14: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/service-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] SEO evidence table complete (12 rows)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Load full library only if quickref insufficient
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
