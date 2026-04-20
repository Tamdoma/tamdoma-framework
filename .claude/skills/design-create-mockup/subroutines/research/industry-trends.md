# Subroutine: research/industry-trends

## Purpose

Research current design trends for the business type using WebSearch. Ensures mockups reflect modern conventions.

## When to Use

Invoke during Step 4 of design-create-mockup, before building HTML.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `business_type` | string | Yes | Type of business (plumber, restaurant, etc.) |

## Process

### Step 1: WebSearch for Trends

**Query 1:** `"[business_type] website design trends 2025"`
- Extract: Layout patterns, hero section styles, navigation patterns
- Note: Modern conventions for this industry

**Query 2:** `"[business_type] website examples modern"`
- Extract: Color usage, imagery style, interaction patterns
- Note: What top competitors are doing

### Step 2: Evaluate Applicability

For each trend discovered:
1. Assess if appropriate for this business type and target audience
2. Consider brand alignment
3. Avoid trendy-but-impractical patterns:
   - All-video backgrounds (accessibility, load time)
   - Excessive parallax (motion sensitivity)
   - Auto-playing audio/video
   - Horizontal scrolling

### Step 3: Select 3-5 Trends

Choose the most applicable trends to incorporate into the mockup.

## Output

Returns trends document for _mockup-notes.md:

```markdown
## Trends Applied

| Trend | Source | How Applied |
|-------|--------|-------------|
| Asymmetric hero layouts | [search result URL] | Used offset image with overlapping text block |
| Micro-interactions on CTAs | [search result URL] | Added subtle scale and shadow on hover |
| Dark mode color scheme | [search result URL] | Applied dark surfaces with bright accents |
```

## Validation

- [ ] WebSearch performed for trends query
- [ ] WebSearch performed for examples query
- [ ] Trends evaluated for applicability
- [ ] 3-5 applicable trends selected
- [ ] Each trend documented with source URL
- [ ] Each trend has specific implementation note
