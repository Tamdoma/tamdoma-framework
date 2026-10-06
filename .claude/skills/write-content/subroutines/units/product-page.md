---
name: units/product-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes individual product page content for e-commerce. Accepts unit spec,
  produces single page file. Emphasizes product-specific SEO, schema markup
  guidance, variant handling, and conversion-oriented descriptions.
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

# Product Page Writer

## Purpose

Writes a single product page based on a pre-generated unit spec. Produces one markdown file with compelling product descriptions, specifications, features/benefits, and SEO evidence. Includes schema markup guidance and variant handling.

## When to Use

- Orchestrator dispatches with `subroutine: units/product-page`
- Unit spec has `unit_type: product-page`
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
| Product catalog | It should be in `inputs.product_*` fields |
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
- `unit_id`: Product slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[product name]", "buy [product name]")
- `inputs.business.name`: Brand/store name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.product_name`: Product name
- `inputs.product_category`: Category the product belongs to
- `inputs.product_description_brief`: Short product description (for above-the-fold)
- `inputs.product_features`: Feature list with benefits
- `inputs.product_specifications`: Technical specifications (dimensions, materials, weight, etc.)
- `inputs.product_price`: Price or price range
- `inputs.product_variants`: Variant options — color, size, etc. (optional)
- `inputs.usage_instructions`: Usage or care instructions (optional)
- `inputs.cross_sell`: Related products for cross-sell/upsell (optional)
- `inputs.review_guidance`: Review integration notes (optional)
- `inputs.schema_hints`: Additional structured data hints (optional)
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Product page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `product-page`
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
  - inputs.product_name
  - inputs.product_category
  - inputs.product_description_brief
  - inputs.product_features
  - inputs.product_specifications
  - inputs.product_price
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
- Focus on product-specific keyword patterns
- Note e-commerce schema markup requirements

From `kit/contracts.md`:
- Follow paragraph structure rules
- Apply CTA vectorization (add to cart, buy now)
- Use required section markers

**Schema markup guidance to include:**
- Product schema (name, description, brand, sku)
- Offer schema (price, priceCurrency, availability)
- AggregateRating schema (if review data available)

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use engaging, benefit-focused product tone.

### Step 4: Write Product Title and Primary Description

```markdown
<!-- section: product-title -->

# [Product Name]

[Short compelling description — 1-2 sentences, benefit-led, keyword-rich]

[Price display: $[price] or "From $[price]"]

[Primary CTA: "Add to Cart" / "Buy Now"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Entity Anchoring (product name in H1)
- Token Proximity (product name within 7 words of key benefit)
- SPO Integrity (clear what the product is and does)

### Step 5: Write Product Description Section

```markdown
<!-- section: product-description -->

## About [Product Name]

[Extended product description — compelling + SEO-optimized, 150-300 words]

[Key differentiator: what makes this product stand out]

[Use context: who is this product for, when to use it]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Citation Nugget (factual product statement, 40-60 words)
- Information Gain (specific materials, dimensions, capabilities)
- Trojan Horse (emotion wrapping product logic)
- Vector Space (product-specific semantic neighbors)

### Step 6: Write Specifications Table

```markdown
<!-- section: specifications -->

## Specifications

| Attribute | Detail |
|-----------|--------|
| Material | [specific material] |
| Dimensions | [L x W x H] |
| Weight | [weight with unit] |
| Color Options | [colors available] |
| [Spec N] | [detail] |
```

**Apply:**
- Technical Hygiene (structured table format)
- Information Gain (specific, measurable specs)

### Step 7: Write Features/Benefits Section

```markdown
<!-- section: features-benefits -->

## Features & Benefits

### [Feature 1]
[What it is] — [Why it matters to the buyer]

### [Feature 2]
[What it is] — [Why it matters to the buyer]

### [Feature 3]
[What it is] — [Why it matters to the buyer]
```

**Apply:**
- Double Duty (features serve SEO long-tail + buyer persuasion)
- Russian Doll (feature → benefit → outcome chain)
- Conversion Patterns (benefit-led framing)

### Step 8: Write Usage/Care Instructions (If Applicable)

```markdown
<!-- section: usage -->

## How to Use [Product Name]

[Step-by-step usage instructions or care guidelines]

[Storage or maintenance notes]

[Warranty or guarantee mention if applicable]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Technical Hygiene (numbered steps or clear structure)
- Information Gain (specific care details)

### Step 9: Write Reviews Integration Guidance

```markdown
<!-- section: reviews -->

## Customer Reviews

[Guidance for review widget integration]

[Placeholder for aggregate rating display]

[Schema markup note: AggregateRating with reviewCount and ratingValue]
```

### Step 10: Write Cross-Sell/Upsell Section

```markdown
<!-- section: cross-sell -->

## You May Also Like

[Related product 1 with link and brief description]

[Related product 2 with link and brief description]

[Complementary product with "Frequently bought together" framing]
```

**Apply:**
- Conversion Patterns (cross-sell as value add, not pushy)
- Entity Anchoring (store brand in recommendations)

### Step 11: Write FAQ Section

```markdown
<!-- section: faq -->

## Product Questions

**[Question about product use]?**
[Concise, helpful answer]

**[Question about shipping/returns]?**
[Clear policy reference]

**[Question about compatibility/sizing]?**
[Specific guidance]
```

**Apply:**
- Conversion Patterns (objection handling through FAQ)
- Double Duty (FAQ targets featured snippets + answers real questions)

### Step 12: Variant Handling Notes

If `inputs.product_variants` is provided:
- One canonical URL for the product
- Variant selector guidance (color, size dropdowns)
- Each variant shares the same page — no separate URLs
- SEO title and H1 use the base product name (not variant-specific)

### Step 13: Schema Markup Guidance Block

```markdown
### Schema Markup Notes

<!-- Schema guidance for developer handoff -->
- Product: name, description, brand, sku, image
- Offer: price, priceCurrency, availability, url
- AggregateRating: ratingValue, reviewCount (when reviews available)
- Breadcrumb: category hierarchy
```

### Step 14: Add Internal Links

Insert links from `inputs.internal_links`:
- Category page this product belongs to
- Related product pages (cross-sell)
- Buying guide that features this product
- Minimum 3 internal links per page

### Step 14a: Paragraph Validation Pass

Apply `structure/paragraph-validation` with `fix_mode: true` to all content written above.

Also apply `humanizer-contract` pass-1 mechanical checks to the content above. Pass-1 hard-fail rules (chatbot-artifacts, knowledge-cutoff) require zero matches; pass-1 density-capped rules are cumulative-signal — restructure when a section visibly clusters AI-tells. See `libraries/humanizer-seo-reconciliation.md` where a humanizer rule could conflict with an SEO blueprint requirement.

**This is a restructuring pass, not a self-check.** Re-read each section's paragraphs and actively split or redistribute content that violates paragraph rules. Do not skip restructuring because the content "reads well enough."

Use SEO Blueprint §12.3 reconciliation strategies to restructure violations while preserving meaning and SEO principles 1-11. Split content — never delete it.

**Common violation patterns and how to apply §12.3:**
- **Hero paragraphs:** Split emotional hook from positioning statement at the first topic shift
- **Citation Nugget paragraphs:** If a paragraph starts with a definitional nugget and has additional sentences, split after the nugget so it stands alone
- **Multi-entity paragraphs:** When listing multiple products/services with context, distribute one entity cluster per paragraph

### Step 14b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (SEO Principles, Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 15: Generate SEO Evidence Table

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

### Step 16: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, word count, SEO evidence, schema notes]
- Decisions: [description angle, feature emphasis, cross-sell selections]
- Open: [missing review data, pending variant details, suggested follow-ups]
```

### Step 17: Validate Output

Run validation shortcuts:
- [ ] Product name in first 50 words
- [ ] Brand anchored in description and features
- [ ] Exactly 1 Citation Nugget
- [ ] Primary CTA present (Add to Cart / Buy Now)
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence
- [ ] Specifications table complete
- [ ] Schema markup guidance included
- [ ] At least 3 internal links present

### Step 18: Write Output File

Write to `[output_path]/product-pages/[unit_id].md`

### Step 19: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/product-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] SEO evidence table complete (12 rows)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Schema markup guidance present (Product, Offer, AggregateRating)
- [ ] Variant handling follows one-canonical-URL rule

## Notes

- Produces exactly ONE page per execution
- Load full library only if quickref insufficient
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Keyword pattern targets: "[product name]", "buy [product name]", product-specific long-tail
- One canonical page per product, variant selector for options
- Schema markup: Product, Offer, AggregateRating
