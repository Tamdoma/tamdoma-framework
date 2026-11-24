# Subroutine: analysis/shape-merge

## Purpose

Merge and deduplicate the sampled content shape manifests into a unified section inventory. Select the best representative sample per shape type and count frequency across sampled pages.

## When to Use

Invoke during Step 4c of design-create-components. Runs after the inline `prep/content-shape-extraction` extraction over the sampled pages completes.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `shape_manifests` | array | Yes | Per-page manifests from the sample set |
| `variant_sections` | array | Yes | Sections extracted from variant HTML (Step 4a) |
| `block_shapes` | object | No | Block-shape evidence for every completed unit, supplied by Step 4b |

## Process

### Step 1: Aggregate Shapes Across Pages

Collect all shapes from all page manifests. Manifests now have two-level structure (section → blocks):
- Group by block shape `type` across all sections
- Count how many pages each shape type appears on
- Track which page types and which section IDs use each shape
- Track block-level frequency (how many content units of this type exist across all pages)

### Step 2: Deduplicate

For each semantic type name:
- If `faq` appears on 9 pages → 1 entry with `frequency: 9`
- If `pricing-table` appears on 3 pages → 1 entry with `frequency: 3`
- If `credentials-list` appears on 5 pages → 1 entry with `frequency: 5`
- Merge entries only when they share the same `type` value — the `type` IS the semantic identity. Do not merge `pricing-table` with `comparison-table` just because both use table layouts; they are semantically distinct content

### Step 3: Select Best Sample

For each deduplicated shape:
- Prefer the sample from a CUSTOM pageType page (more likely to have rich content)
- If no CUSTOM page has it, use the most content-rich sample (highest word count)
- Store the selected sample as the canonical example

### Step 4: Match Against Variant Sections

For each content shape, check if an equivalent section exists in the variant:
- `faq` → variant may have an FAQ accordion section
- `pricing-table` → variant may have a pricing/plans section
- `stat-callouts` → variant may have a stats/metrics section
- `team-profile-grid` → variant may have a team cards section
- `credentials-list` → unlikely to match — mark `unmatched`

Matching logic:
- Semantic type match — match by what the content IS, not just its layout (e.g., `pricing-table` matches a variant pricing section, not any table)
- Structural similarity as secondary signal (grid with 3 items → 3-column card section)
- Mark each shape as `matched` (has variant equivalent) or `unmatched` (needs new component)

### Step 5: Write Section Inventory

Output `_section-inventory.yaml`:

```yaml
version: 1
total_shapes: N
total_unique: N
block_shapes:
  plumbing-services:
    stem: SERVICE
    sections:
      service-intro: [heading-plus-prose, feature-list]
      faq: [faq]
  electrical-services:
    stem: SERVICE
    sections:
      service-intro: [heading-plus-prose, heading-plus-prose]
shapes:
  - type: faq
    frequency: 9
    page_types: [SERVICE, LOCATION, SOLUTION]
    variant_match: comp-section-faq
    status: matched
    best_sample:
      from_page: plumbing-services
      heading: "Frequently Asked Questions"
      item_count: 6
  - type: stat-callouts
    frequency: 5
    page_types: [HOME, ABOUT, SERVICE]
    variant_match: null
    status: unmatched
    best_sample:
      from_page: home
      stats: ["500+ clients", "15 years experience", "99% satisfaction"]
  - type: comparison-table
    frequency: 3
    page_types: [SOLUTION, PRICING]
    variant_match: null
    status: unmatched
    best_sample:
      from_page: pricing
      columns: 4
      rows: 8
```

Carry `block_shapes` into the inventory when Step 4b supplies it. Key it by unit ID and retain the resolved stem and the ordered labels for each writer section. Step 6 uses it as evidence for `consumes_shape` declarations. Frequency, matching, and sample selection use the sampled manifests.

## Output

- `_section-inventory.yaml` written to the component output directory
- Contains all unique content shapes with frequency, page type distribution, variant match status, `block_shapes` evidence, and best sample

## Validation

- [ ] Every shape type from all manifests is represented in the inventory
- [ ] Frequencies are accurate (sum matches actual page counts)
- [ ] Best sample selected per shape (preferring CUSTOM pageType pages)
- [ ] Variant matching attempted for all shapes
- [ ] `status` is either `matched` or `unmatched` for every entry
- [ ] No duplicate semantic type names in output — each unique `type` value appears exactly once
