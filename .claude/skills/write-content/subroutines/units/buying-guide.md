---
name: units/buying-guide
parent_skill: write-content
version: "1.0.0"
description: |
  Writes "Best X for Y" and "How to choose" content-commerce pages. Accepts
  unit spec, produces single page file. Blends informational and transactional
  intent with product links and comparison criteria.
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

# Buying Guide Writer

## Purpose

Writes a single buying guide page ("Best X for Y" or "How to choose X") based on a pre-generated unit spec. Produces one markdown file that blends informational and transactional intent, linking to at least 3 product pages with comparison criteria and expert recommendations.

## When to Use

- Orchestrator dispatches with `subroutine: units/buying-guide`
- Unit spec has `unit_type: buying-guide`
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
| Product catalog | It should be in `inputs.top_picks` and `inputs.comparison_criteria` |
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
- `unit_id`: Guide slug (e.g. "best-running-shoes-for-flat-feet")
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "best [category] for [use case]", "how to choose [product type]")
- `inputs.business.name`: Brand/store name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.guide_topic`: Topic of the guide
- `inputs.target_audience`: Who this guide is for (use case or persona)
- `inputs.comparison_criteria`: Factors that matter when choosing (e.g. durability, price, comfort)
- `inputs.top_picks`: Product recommendations (at least 3), each with name, route, key strengths, and key weaknesses
- `inputs.verdict`: Overall recommendation summary
- `inputs.faq_items`: FAQ items about the topic (optional)
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Buying guide skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `buying-guide`
2. All required `inputs.*` fields are present
3. `inputs.top_picks` contains at least 3 products

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.sections
  - inputs.internal_links
  - inputs.guide_topic
  - inputs.target_audience
  - inputs.comparison_criteria
  - inputs.top_picks
  - inputs.verdict
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

**If `inputs.top_picks` contains fewer than 3 products:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Fewer than 3 products in inputs.top_picks"`
2. Exit immediately

### Step 2: Update Manifest (In Progress, direct dispatch only)

Set unit status to `in_progress` in manifest (direct dispatch only; batch workers skip this step).

### Step 3: Apply Kit Context

From `kit/quickref.md`:
- Review 12 SEO principles summary
- Focus on blended informational + transactional intent
- Note buying guide keyword patterns

From `kit/contracts.md`:
- Follow paragraph structure rules
- Apply CTA vectorization (shop now, view product)
- Use required section markers

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use knowledgeable, helpful advisor tone.

### Step 4: Write Hero Section

```markdown
<!-- section: hero -->

# [Guide Title: "Best [Category] for [Use Case]" or "How to Choose [Product Type]"]

[Hook: empathize with the reader's decision — why this choice matters]

[Promise: what they will learn and how it helps them decide]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Context Injection (specific buyer scenario)
- Information Gain (promise of actionable recommendations)

### Step 5: Write Introduction Section

```markdown
<!-- section: introduction -->

## What to Look For in [Product Type]

[Citation Nugget — 40-60 words, factual overview of the product category]

[Why this guide exists: the buying decision is complex, here is how to simplify it]

[Quick preview of top picks for scanners]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Citation Nugget (exactly one, factual)
- SPO Integrity (clear explanation of the guide's purpose)
- Russian Doll (problem → criteria → picks chain)

### Step 6: Write Comparison Criteria Section

```markdown
<!-- section: comparison-criteria -->

## What Matters Most When Choosing [Product Type]

### [Criterion 1: e.g. Durability]
[Why this matters for [target audience] — 2-3 sentences]

### [Criterion 2: e.g. Price/Value]
[Why this matters — 2-3 sentences]

### [Criterion 3: e.g. Comfort]
[Why this matters — 2-3 sentences]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Information Gain & Density (specific criteria, not vague "quality")
- Vector Space (criteria as semantic neighbors to the category)
- Trojan Horse (education wrapping buying motivation)

### Step 7: Write Top Picks Section

```markdown
<!-- section: top-picks -->

## Our Top Picks

### 1. [Product Name] — Best Overall
[Why it is the top pick — 2-3 sentences]
[Link to product page]

### 2. [Product Name] — Best for [Use Case]
[Why it excels at this use case — 2-3 sentences]
[Link to product page]

### 3. [Product Name] — Best Value
[Why it is the best value — 2-3 sentences]
[Link to product page]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Entity Anchoring (brand/store in pick context)
- Token Proximity (product name + benefit close together)
- Conversion Patterns (clear recommendation framing)

### Step 8: Write Detailed Reviews Section

```markdown
<!-- section: detailed-reviews -->

## Detailed Look at Each Pick

### [Product Name 1]
**Pros:**
- [Pro 1]
- [Pro 2]

**Cons:**
- [Con 1]
- [Con 2]

**Our Take:** [Summary assessment — 2-3 sentences]
[Link to product page]

### [Product Name 2]
[Same structure]

### [Product Name 3]
[Same structure]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Double Duty (reviews serve SEO comparison terms + buyer decision)
- Information Gain (specific pros/cons, not generic)
- Technical Hygiene (consistent review structure)

### Step 9: Write Verdict/Recommendation Section

```markdown
<!-- section: verdict -->

## Final Verdict

[Overall recommendation: which pick for which buyer]

[Quick decision matrix: "If you want X, choose Y"]

[CTA: "Shop [top pick]" or "View all [category]"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Conversion Patterns (clear path from decision to action)
- SPO Integrity (unambiguous recommendations)

### Step 10: Write FAQ Section (If Applicable)

```markdown
<!-- section: faq -->

## Buying Guide FAQ

**[Question about the category]?**
[Helpful, concise answer]

**[Question about choosing]?**
[Actionable guidance]
```

### Step 11: Add Internal Links

Insert links from `inputs.internal_links`:
- All recommended product pages (at least 3)
- Category page for this product type
- Related buying guides
- Minimum 4 internal links (3 products + 1 category)

### Step 11a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 11b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 12: Generate SEO Evidence Table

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

### Step 13: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, word count, SEO evidence, picks count]
- Decisions: [ranking rationale, criteria weighting, verdict framing]
- Open: [product availability, pricing updates needed, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] Guide topic in first 100 words
- [ ] Brand anchored as the store/recommender
- [ ] Exactly 1 Citation Nugget
- [ ] At least 3 product pages linked
- [ ] Each pick has genuine pros AND cons
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence
- [ ] Blends informational + transactional intent

### Step 15: Write Output File

Write to `[output_path]/buying-guides/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/buying-guides/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] SEO evidence table complete (12 rows)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] At least 3 product pages linked
- [ ] Pros and cons included for each pick

## Notes

- Produces exactly ONE page per execution
- Load full library only if quickref insufficient
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Must link to at least 3 product pages
- Blends informational + transactional intent
- Keyword targets: "best [category] for [use case]", "how to choose [product type]"
