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

Writes a single solution/product page for a national brand based on a pre-generated unit spec. Produces one markdown file with all required sections and SEO evidence. Focuses on topical authority, solution-keyword targeting, and feature-based long-tail terms.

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
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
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

# [Solution]

[Solution-first hook - mention solution name + category in first sentence]

[Value proposition with brand anchor - what problem it solves, for whom]

[Vectorized CTA: "Request a demo of [Solution Name]" or "Start your free trial"]
```

**Render-ready interpolation rule:** Replace the hero H1 source verbatim with the canonical source field for this unit type per `kit/contracts.md` §Render-Ready Field Contract.

**Display-line mapping:** the hook paragraph is the display line, the value-proposition paragraph the supporting text, and the CTA line the button label when the design shows a button. The display line may be short and may contain keywords; it must be persuasive, never bland. Never fill a missing line from props; report it missing.

**Apply:**
- Context Injection (specific industry scenario, not abstract)
- Token Proximity (brand within 7 words of benefit)
- Entity Anchoring (brand + solution name in section)

### Step 5: Write Solution Overview Section

```markdown
<!-- section: solution-overview -->

## What Is [Solution Name]?

[Citation Nugget - 40-60 words, purely factual, no marketing language]

[SPO explanation - what the solution does, who needs it, how it works]

[Category positioning - where it fits in the market landscape]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Citation Nugget (exactly one, factual)
- SPO Integrity (clear subject-verb-object)
- Information Gain (specific capabilities, not vague claims)

### Step 6: Write Features/Capabilities Section

```markdown
<!-- section: features-capabilities -->

## Key Features

### [Feature Name 1]
[Feature description with concrete benefit - bursty vector]
[Specific use case example]

### [Feature Name 2]
[Feature description - Russian Doll from previous feature]
[Integration or workflow context]

### [Feature Name 3]
[Feature description - conclude with measurable outcome]
```

**Apply:**
- Information Gain & Density (specific feature names, not "powerful tools")
- Russian Doll (feature → benefit → outcome chaining)
- Vector Space (feature-based semantic neighbors: "[solution] [feature] capabilities")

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

**Apply:**
- Context Injection (realistic scenarios with specifics)
- Trojan Horse (emotion wrapping logic)
- Double Duty (algorithm targets + reader persuasion)

### Step 8: Write Integration/Platform Details Section

```markdown
<!-- section: integration -->

## Integrations & Platform

[Platform overview - deployment options, tech stack compatibility]

[Key integrations list with context on each]

[API/extensibility note if applicable]
```

**Apply:**
- Technical Hygiene (structured integration list)
- Information Gain (specific integration names)

### Step 9: Write Social Proof Section

```markdown
<!-- section: social-proof -->

## Trusted by [Industry/Type] Teams

[Case study highlight with measurable result - metric + context]

[Customer quote or testimonial]

[Logos or trust signal indicators]
```

**Apply:**
- Conversion Patterns (social proof as objection handling)
- Entity Anchoring (brand in proof context)

### Step 10: Write FAQ Section

```markdown
<!-- section: faq -->

## Frequently Asked Questions About [Solution Name]

**[Question with solution keyword]?**
[Answer with SPO integrity - 2-3 sentences]

**[Question about pricing/implementation]?**
[Answer with specific details, link to pricing if applicable]

**[Question about comparison/alternatives]?**
[Answer positioning strengths honestly]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Conversion Patterns ("Even if..." objection handling)
- Entity Anchoring (brand in answers)
- Double Duty (FAQ targets featured snippets + answers real questions)

### Step 11: Write CTA Section

```markdown
<!-- section: cta -->

## Get Started with [Solution Name]

[Conversion-focused closing with benefit summary]

[Primary CTA: "Schedule a Demo" / "Start Free Trial" / "Contact Sales"]

[Secondary CTA: "Download datasheet" / "Watch product tour"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- CTA Vectorization (action + solution + benefit)
- Conversion Patterns (urgency or scarcity where honest)

### Step 12: Add Internal Links

Insert links from `inputs.internal_links`:
- Related solution pages (cross-sell)
- Industry pages that reference this solution
- Resource pages (guides, case studies)
- Pricing page
- Minimum 3 internal links per page

### Step 12a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 12b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 13: Generate SEO Evidence Table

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

### Step 14: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, word count, SEO evidence]
- Decisions: [voice choices, feature emphasis, CTA type]
- Open: [any missing social proof, suggested follow-ups]
```

### Step 15: Validate Output

Run validation shortcuts:
- [ ] Solution name in first 100 words
- [ ] Brand re-anchored every 3 sentences
- [ ] Exactly 1 Citation Nugget
- [ ] CTAs vectorized with solution name + benefit
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence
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
- [ ] SEO evidence table complete (12 rows)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Feature grid includes benefits, not just names
- [ ] Social proof includes at least one metric (if provided)

## Notes

- Produces exactly ONE page per execution
- Load full library only if quickref insufficient
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Keyword pattern targets: "[solution name]", "[solution] software", "[solution] platform"
- Focus on topical authority through depth, not keyword stuffing
