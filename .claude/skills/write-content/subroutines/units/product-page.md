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

Writes a single product page based on a pre-generated unit spec. Produces one markdown file with compelling product descriptions, specifications, features/benefits. Includes schema markup guidance and variant handling.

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
| Unit spec YAML at `work.items[].spec_path` (batch) or `unit_spec_path` input (direct) | All page data |
| `source_paths` entries (`inputs.voice.sources`, then `inputs.voc.research_path`) | Voice sources, then customer-words research, read whole and in order |
| Run manifest (direct dispatch only) | Status tracking |
| Existing artifact | Rewrites only |

### Forbidden Reads

| File | If You Need This Data... |
|------|--------------------------|
| IA deliverable | It should be in `inputs.internal_links` and `inputs.sections` |
| meta-mapping.md | It should be in `inputs.seo.*` |
| Product catalog | It should be in `inputs.product_*` fields |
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
- `inputs.purchase_facts`: The record's sale quantity, storage and handling, and bundle fulfilment entries (verbatim)
- `inputs.product_record_path`: Repo-rooted product record path (provenance only; the record is never read)
- `inputs.product_variants`: Variant options — color, size, etc. (optional)
- `inputs.usage_instructions`: Usage or care instructions (optional)
- `inputs.cross_sell`: Related products for cross-sell/upsell (optional)
- `inputs.review_guidance`: Review integration notes (optional)
- `inputs.schema_hints`: Additional structured data hints (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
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
  - inputs.purchase_facts
  - inputs.product_record_path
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

### Step 4: Write Product Title and Primary Description

```markdown
<!-- section: product-title -->

# [Product Name]

[Short description, benefit-led]

[Price display: $[price] or "From $[price]"]

[Primary CTA: "Add to Cart" / "Buy Now"]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 5: Write Product Description Section

```markdown
<!-- section: product-description -->

## About [Product Name]

[Extended product description]

[Key differentiator: what makes this product stand out]

[Use context: who is this product for, when to use it]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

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

**Purchase-fact rule:** every `inputs.purchase_facts` entry with `state: known` MUST be stated in the page's visible copy before `<!-- METADATA -->`, in the writer's own words with the entry's `value` meaning preserved verbatim. The record text is the sanctioned statement of the fact; sentence framing and wording are the writer's. An entry with `state: not_applicable` is never surfaced as a copy claim.

### Step 8: Write Usage/Care Instructions (If Applicable)

```markdown
<!-- section: usage -->

## How to Use [Product Name]

[Step-by-step usage instructions or care guidelines]

[Storage or maintenance notes]

[Warranty or guarantee mention if applicable]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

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

### Step 14b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 16: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, schema notes]
- Decisions: [description angle, feature emphasis, cross-sell selections]
- Open: [missing review data, pending variant details, suggested follow-ups]
```

### Step 17: Validate Output

Run validation shortcuts:
- [ ] Primary CTA present (Add to Cart / Buy Now)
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
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Schema markup guidance present (Product, Offer, AggregateRating)
- [ ] Variant handling follows one-canonical-URL rule

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- One canonical page per product, variant selector for options
- Schema markup: Product, Offer, AggregateRating
