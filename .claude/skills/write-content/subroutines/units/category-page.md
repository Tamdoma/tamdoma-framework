---
name: units/category-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes product category/department page content for e-commerce. Accepts
  unit spec, produces single page file. Emphasizes unique category
  descriptions, breadcrumb hierarchy, and category-level SEO.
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

# Category Page Writer

## Purpose

Writes a single product category page based on a pre-generated unit spec. Produces one markdown file with a unique SEO-optimized category description, subcategory links, and product grid guidance. Category descriptions must be unique per category (not templated).

## When to Use

- Orchestrator dispatches with `subroutine: units/category-page`
- Unit spec has `unit_type: category-page`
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
| Product catalog | It should be in `inputs.subcategories` and `inputs.product_grid_guidance` |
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
- `unit_id`: Category slug
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[category name]", "shop [category]")
- `inputs.business.name`: Brand/store name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.category_name`: Category display name
- `inputs.category_hierarchy`: Breadcrumb path (e.g. Home > Department > Category)
- `inputs.subcategories`: Child categories with names and routes (optional)
- `inputs.category_description_points`: Key points to cover in the category description
- `inputs.product_grid_guidance`: Notes on product grid layout (optional)
- `inputs.filter_sort_guidance`: Filter and sort options to describe (optional)
- `inputs.related_categories`: Related category links (optional)
- `inputs.target_word_count`: Word count target (optional)
- `inputs.voice`: Brand voice guidelines (optional, null if not provided)

**From Kit (pre-loaded):**
- `kit/quickref.md`: SEO principles summary
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Category page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `category-page`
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
  - inputs.category_name
  - inputs.category_hierarchy
  - inputs.category_description_points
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
- Focus on category-level keyword patterns
- Note unique description requirement (no templated copy)

From `kit/contracts.md`:
- Follow paragraph structure rules
- Apply CTA vectorization (shop now, browse)
- Use required section markers

From the bound `humanizer-contract/INDEX.md` and `libraries/humanizer-seo-reconciliation.md`: compose under humanizer pass-1 rules at draft time; see the reconciliation file for SEO/humanizer conflict carve-outs.

### Step 3.5: Apply Brand Voice (If Present)

Apply brand voice per `kit/contracts.md` §Brand Voice Application Rules.

If `inputs.voice` is null, use inviting, helpful shopping tone.

### Step 4: Write Category Hero Section

```markdown
<!-- section: hero -->

# [Category Name]

[Breadcrumb: Home > [Department] > [Category]]

[Category-first hook — what this category offers and why to shop here]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Entity Anchoring (store brand + category name)
- Context Injection (shopping scenario relevant to category)

### Step 5: Write Category Description Section

```markdown
<!-- section: category-description -->

## [Category Name] at [Brand]

[Unique category description — 150-300 words, SEO-optimized]

[What types of products are in this category]

[Who shops this category and what they are looking for]

[Quality, selection, or value differentiators]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Citation Nugget (factual category statement, 40-60 words)
- Information Gain (specific product types, materials, use cases mentioned)
- SPO Integrity (clear subject-verb-object)
- Vector Space (category-level semantic neighbors: "[category] products", "shop [category]")

**Critical:** Each category description must be unique. Do NOT use a templated fill-in-the-blank approach. Write original copy tailored to the specific category.

### Step 6: Write Subcategory Links Section (If Applicable)

```markdown
<!-- section: subcategory-links -->

## Browse [Category Name]

- [Subcategory 1](/route) — [brief description]
- [Subcategory 2](/route) — [brief description]
- [Subcategory 3](/route) — [brief description]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Apply:**
- Technical Hygiene (clean navigation structure)
- Russian Doll (category → subcategory hierarchy)

### Step 7: Write Product Grid Guidance

```markdown
<!-- section: product-grid -->

## [Category Name] Products

[Guidance for product grid component: default sort order, products per row, pagination]

[Featured or promoted products to highlight if specified]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 8: Write Filter/Sort Guidance (If Applicable)

```markdown
<!-- section: filter-and-sort -->

[Available filters: price range, brand, material, size, color, rating]

[Default sort: recommended / best-selling / newest]

[Filter display guidance for development handoff]
```

### Step 9: Write Related Categories Section

```markdown
<!-- section: related-categories -->

## Related Categories

[Link to sibling categories or complementary departments]
```

### Step 10: Write CTA Section

```markdown
<!-- section: cta -->

[Soft CTA encouraging browsing or shopping]

[Seasonal or promotional callout if applicable]
```

**Apply:**
- Conversion Patterns (encourage exploration, not hard push)

### Step 11: Add Internal Links

Insert links from `inputs.internal_links`:
- Subcategory pages
- Featured product pages
- Parent department page
- Buying guides relevant to this category
- Related categories
- Minimum 3 internal links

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

- Completed: [sections written, word count, SEO evidence]
- Decisions: [description angle, subcategory grouping, grid layout]
- Open: [product grid data source, filter implementation, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] Category name in first 50 words
- [ ] Brand anchored in description
- [ ] Exactly 1 Citation Nugget
- [ ] Category description is unique (not templated)
- [ ] Description is 150-300 words
- [ ] No paragraph > 45 words
- [ ] All 12 principles have evidence
- [ ] Breadcrumb hierarchy present
- [ ] At least 3 internal links

### Step 15: Write Output File

Write to `[output_path]/category-pages/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/category-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] SEO evidence table complete (12 rows)
- [ ] Paragraph structure rules followed
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] Category description is unique (not templated copy)

## Notes

- Produces exactly ONE page per execution
- Load full library only if quickref insufficient
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Keyword pattern targets: "[category name]", "shop [category]", category-level keywords
- Category descriptions MUST be unique per category — no fill-in-the-blank templates
