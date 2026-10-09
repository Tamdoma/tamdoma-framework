---
name: units/comparison-page
parent_skill: write-content
version: "1.0.0"
description: |
  Writes side-by-side product comparison content for e-commerce. Accepts
  unit spec, produces single page file. Emphasizes objectivity, structured
  feature matrices, genuine pros/cons, and comparison-specific SEO targeting
  "[product A] vs [product B]" queries.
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

# Comparison Page Writer

## Purpose

Writes a single product comparison page based on a pre-generated unit spec. Produces one markdown file with a quick verdict, structured feature-by-feature comparison table, detailed per-product analysis with genuine pros/cons, head-to-head sections, and a final verdict. Must remain objective and link to all compared product pages.

## When to Use

- Orchestrator dispatches with `subroutine: units/comparison-page`
- Unit spec has `unit_type: comparison-page`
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
| Product catalog | It should be in `inputs.products` fields |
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
- `unit_id`: Comparison slug (e.g. "product-a-vs-product-b")
- `route`: Route path
- `inputs.seo.title`: SEO title (from meta-mapping)
- `inputs.seo.description`: Meta description (from meta-mapping)
- `inputs.seo.keywords`: Target keywords (e.g. "[product A] vs [product B]", "[category] comparison")
- `inputs.business.name`: Brand/store name
- `inputs.sections`: Required sections list (from wireframes)
- `inputs.internal_links`: Links to include (from IA)
- `inputs.comparison_category`: Product category being compared (e.g. "wireless earbuds")
- `inputs.products`: Array of products being compared (at least 2), each with:
  - `name`: Product name
  - `route`: Link to product page
  - `key_features`: Feature list
  - `specifications`: Technical specs
  - `price`: Price or price range
  - `pros`: Genuine advantages (at least 2)
  - `cons`: Genuine disadvantages (at least 1)
  - `best_for`: Ideal use case or buyer persona
- `inputs.comparison_criteria`: Factors used for comparison (e.g. sound quality, battery life, comfort)
- `inputs.quick_verdict`: One-line summary of which product wins and why
- `inputs.head_to_head_topics`: Specific aspects to compare in depth (optional)
- `inputs.faq_items`: FAQ items about the comparison (optional)
- `inputs.voice`: Voice sources (`sources`, `neutral_draft_approval`)

**From Kit (pre-loaded):**
- `kit/quickref.md`: Unit type map and quick checks
- `kit/contracts.md`: Page structure rules
- `kit/templates.md`: Comparison page skeleton

## Process

### Step 1: Load Unit Spec and Validate

Read spec from `work.items[].spec_path` (batch) or `unit_spec_path` (direct). Verify:
1. `unit_type` is `comparison-page`
2. All required `inputs.*` fields are present
3. `inputs.products` contains at least 2 products
4. Each product has `pros` (at least 2) and `cons` (at least 1)

**Required fields check:**
```yaml
required:
  - inputs.seo.title
  - inputs.seo.description
  - inputs.seo.keywords
  - inputs.business.name
  - inputs.sections
  - inputs.internal_links
  - inputs.comparison_category
  - inputs.products
  - inputs.comparison_criteria
  - inputs.quick_verdict
```

**If any required field is missing or null:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Missing [field]"`
2. Exit immediately (do NOT read shared files to find it)
3. Return: `FAILED: Missing inputs.[field] in unit spec`

**If `inputs.products` contains fewer than 2 products:**
1. Update manifest (direct dispatch only): `status: failed`, `reason: "Fewer than 2 products in inputs.products"`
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

# [Product A] vs [Product B]: Which Is Right for You?

[Hook: empathize with the reader's dilemma -- choosing between these products is hard]

[Promise: an objective, side-by-side breakdown to help them decide]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 5: Write Quick Verdict Section

```markdown
<!-- section: quick-verdict -->

## The Short Answer

**Winner:** [Product Name] — [one-line justification from inputs.quick_verdict]

| | [Product A] | [Product B] |
|---|---|---|
| Best For | [ideal buyer/use case] | [ideal buyer/use case] |
| Price | [price] | [price] |
| Top Strength | [#1 advantage] | [#1 advantage] |
| Top Weakness | [#1 drawback] | [#1 drawback] |

[caveat: "But if [scenario], [other product] is the better choice."]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 6: Write Comparison Table Section

```markdown
<!-- section: comparison-table -->

## Feature-by-Feature Comparison

| Feature | [Product A] | [Product B] |
|---------|-------------|-------------|
| [Criterion 1] | [specific detail] | [specific detail] |
| [Criterion 2] | [specific detail] | [specific detail] |
| [Criterion 3] | [specific detail] | [specific detail] |
| [Criterion N] | [specific detail] | [specific detail] |
| Price | [price] | [price] |
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 7: Write Detailed Analysis Section

For each product in `inputs.products`:

```markdown
<!-- section: detailed-analysis -->

## [Product Name]: In-Depth Look

[overview of this product -- what it is and who it targets]

**What It Does Well:**
- [Pro 1 with supporting detail]
- [Pro 2 with supporting detail]

**Where It Falls Short:**
- [Con 1 with honest assessment]
- [Con 2 if applicable]

**Best For:** [Specific buyer persona or use case]

[Link to full product page]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

**Critical:** Include genuine pros AND cons for each product. Do NOT write puff pieces. Credibility depends on honest assessment.

### Step 8: Write Head-to-Head Sections

If `inputs.head_to_head_topics` is provided, write focused comparisons:

```markdown
<!-- section: head-to-head -->

## [Topic]: [Product A] vs [Product B]

[Direct comparison on this specific dimension]

[Verdict for this dimension: which product wins and why]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 9: Write Final Verdict Section

```markdown
<!-- section: final-verdict -->

## Final Verdict

[Summarize the overall recommendation -- which product for which buyer]

**Choose [Product A] if:** [specific scenarios]

**Choose [Product B] if:** [specific scenarios]

[CTA: links to both product pages]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 10: Write FAQ Section

```markdown
<!-- section: faq -->

## Comparison FAQ

**Is [Product A] worth the extra cost over [Product B]?**
[Concise, honest answer]

**Can I use [Product A] for [use case]?**
[Specific guidance]

**Which [category] is better for [common scenario]?**
[Actionable recommendation]
```

**Render-ready interpolation rule:** `[Service]` / `[Location]` / `[Solution]` / etc. in the heading template above MUST be replaced verbatim with the value of `inputs.primary_service` (or the unit-type analogue from `kit/contracts.md` §Render-Ready Field Contract). Do NOT derive the heading from `route`, `unit_id`, or any slug. Do NOT title-case or transform.

### Step 11: Add Internal Links

Insert links from `inputs.internal_links`:
- All compared product pages (required -- every product must be linked)
- Category page for this product type
- Buying guide that covers this category
- Related comparison pages
- Minimum 4 internal links (N products + 1 category or guide)

### Step 11b: Output Metadata Delimiter

Output the `<!-- METADATA -->` delimiter on its own line. This marks the hard boundary between page content and writer-internal metadata. Everything after this line (Handoff Notes) will be stripped by downstream consumers per the framework deliverable metadata boundary convention and MUST NOT appear in rendered pages.

```markdown
<!-- METADATA -->
```

### Step 13: Add Handoff Notes

```markdown
## Handoff Notes

- Completed: [sections written, products compared]
- Decisions: [verdict rationale, criteria weighting, head-to-head topic selection]
- Open: [pricing updates, new product variants, suggested follow-ups]
```

### Step 14: Validate Output

Run validation shortcuts:
- [ ] All compared product pages linked
- [ ] Each product has genuine pros AND cons
- [ ] Comparison table present with all criteria
- [ ] Quick verdict present with clear winner
- [ ] Tone is balanced and objective

### Step 15: Write Output File

Write to `[output_path]/comparison-pages/[unit_id].md`

### Step 16: Update Manifest (Complete, direct dispatch only)

Set unit status to `complete` in manifest (direct dispatch only; batch workers skip this step).

## Output

- Page file at `[output_path]/comparison-pages/[unit_id].md`
- Updated manifest entry (direct dispatch only)

## Validation

- [ ] All required sections present
- [ ] No placeholder text
- [ ] Manifest updated (direct dispatch only)
- [ ] All compared products linked to their product pages
- [ ] Genuine pros and cons for every product (no puff pieces)
- [ ] Comparison table covers all criteria from inputs

## Notes

- Produces exactly ONE page per execution
- Always update manifest even on failure (direct dispatch only; batch workers never read or write the manifest)
- Objectivity is non-negotiable -- include real weaknesses for every product
- Must link to ALL compared product pages
- Quick verdict at top for scanners, detailed analysis below for researchers
