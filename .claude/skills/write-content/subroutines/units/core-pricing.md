---
name: units/core-pricing
parent_skill: write-content
version: "1.0.0"
description: |
  Writes pricing page content for national brands. Accepts unit spec,
  produces single page file. Focuses on clarity, conversion, and tier
  comparison with lighter SEO depth.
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

# Pricing Page Writer

## Purpose

Writes a pricing page with tier comparison, feature matrix, and conversion-focused content. Prioritizes clarity and conversion over SEO depth.

## When to Use

- Orchestrator dispatches with `subroutine: units/core-pricing`
- Unit spec has `unit_type: core-pricing`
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
| Brand voice file | It should be in `inputs.voice.*` |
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
- `unit_id`: "pricing"
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description
- `inputs.seo.keywords`: Target keywords (e.g. "[brand] pricing", "[solution] pricing", "[solution] cost")
- `inputs.business.name`: Brand name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.value_proposition`: Core pricing value proposition
- `inputs.pricing_tiers`: Tier definitions (name, price, features, CTA per tier)
- `inputs.feature_matrix`: Feature comparison across tiers
- `inputs.faq_items`: Pricing FAQ items (billing, trials, enterprise)
- `inputs.enterprise_contact`: Enterprise/custom pricing contact info (optional)
- `inputs.trial_details`: Free trial or freemium details (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `core-pricing`
2. All required `inputs.*` fields are present

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.sections
  - inputs.internal_links
  - inputs.value_proposition
  - inputs.pricing_tiers
  - inputs.feature_matrix
  - inputs.faq_items
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

From `kit/quickref.md`:
- Review SEO principles — apply lightly (pricing pages are conversion-first)
- Focus on clarity, scannability, and trust

From `kit/contracts.md`:
- Follow paragraph structure rules
- Apply CTA vectorization per tier

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use clear, confident, professional tone.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Value Proposition Headline]

[One-line subhead: what you get and why it is worth it]

[If trial: "Start your free trial" CTA prominent]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Entity Anchoring (brand in hero)
- SPO Integrity (clear value statement)

### Step 5: Write Pricing Tiers Section

```markdown
<!-- section: pricing-tiers -->

## Choose Your Plan

### [Tier 1 Name] — $[price]/mo
[Brief description: who this is for]
- [Key feature 1]
- [Key feature 2]
- [Key feature 3]
[CTA: "Get Started" / "Start Free Trial"]

### [Tier 2 Name] — $[price]/mo ★ Most Popular
[Brief description: who this is for]
- [Everything in Tier 1, plus:]
- [Key feature 4]
- [Key feature 5]
[CTA: "Get Started" / "Start Free Trial"]

### [Tier 3 Name] — $[price]/mo
[Brief description: who this is for]
- [Everything in Tier 2, plus:]
- [Key feature 6]
- [Key feature 7]
[CTA: "Get Started" / "Contact Sales"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Technical Hygiene (structured, scannable tier layout)
- Double Duty (tier structure serves comparison + conversion)
- Conversion Patterns (highlight recommended tier)

### Step 6: Write Feature Matrix Section

```markdown
<!-- section: feature-matrix -->

## Compare Plans

| Feature | [Tier 1] | [Tier 2] | [Tier 3] |
|---------|----------|----------|----------|
| [Feature A] | ✓ | ✓ | ✓ |
| [Feature B] | — | ✓ | ✓ |
| [Feature C] | — | — | ✓ |
```

**Apply:**
- Technical Hygiene (clean table format)
- Information Gain (specific feature names)

### Step 7: Write FAQ Section

```markdown
<!-- section: faq -->

## Pricing Questions

**Can I change plans later?**
[Clear answer about upgrading/downgrading]

**Is there a free trial?**
[Trial details: duration, limitations, credit card requirement]

**What payment methods do you accept?**
[Payment options]

**Do you offer enterprise pricing?**
[Enterprise contact or custom quote process]
```

**Apply:**
- Conversion Patterns (objection handling through FAQ)
- SPO Integrity (direct, unambiguous answers)

### Step 8: Write Enterprise Contact Section (If Applicable)

```markdown
<!-- section: enterprise -->

## Enterprise & Custom Plans

[Enterprise offering description]

[Custom pricing process]

[CTA: "Contact Sales" / "Request a Quote"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 9: Add Internal Links

Insert links from `inputs.internal_links`:
- Solution pages (what they are paying for)
- Feature/capability pages
- Case studies (proof of value)
- Contact/demo page
- Minimum 2 internal links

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

- Completed: [sections written, word count, SEO evidence, tier count]
- Decisions: [tier naming, recommended tier choice, CTA wording]
- Open: [pending pricing confirmation, enterprise details needed]
```

### Step 12: Validate Output

Run validation shortcuts:
- [ ] Brand name in first 100 words
- [ ] Each tier has its own CTA
- [ ] Feature matrix is complete and accurate
- [ ] FAQ addresses billing, trials, enterprise
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence
- [ ] Pricing is clear (no hidden costs or ambiguous language)

### Step 13: Write Output File

Write to `[output_path]/pricing-pages/pricing.md`

### Step 14: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/pricing-pages/pricing.md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] SEO evidence table complete (12 rows)
- [ ] Pricing tiers clearly structured
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)

## Notes

- Produces exactly ONE page per execution
- Clarity and conversion take priority over SEO depth
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Keyword targets: "[brand] pricing", "[solution] pricing", "[solution] cost"
- Highlight the recommended/most-popular tier visually
