# Subroutine: seo/blueprint-application

## Purpose

Apply the 12 SEO conversion principles from the blueprint during content writing. Ensures every section demonstrates vectorized, conversion-focused copy.

## When to Use

Invoke during Step 4a (Apply SEO Blueprint) of write-content, while writing each section.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `section_content` | string | Yes | The section being written |
| `business_name` | string | Yes | Brand name for entity anchoring |
| `geographical_vectors` | object | Yes | From entity-extraction subroutine |
| `topical_vectors` | object | Yes | From entity-extraction subroutine |

## Process

Apply each of the 12 principles from `libraries/seo-conversion-blueprint.md`:

### The 12 Principles

| # | Principle | Application |
|---|-----------|-------------|
| 1 | **Context Injection & Simulated Specificity** | Use real data or specific hypothetical scenarios, never abstract fluff |
| 2 | **Vector Space & Semantic Clustering** | Use semantic neighbors plus 1 "Bursty" entity per 5 standard keywords |
| 3 | **SPO Integrity** | Clear Subject-Verb-Object in technical claims |
| 4 | **Trojan Horse Strategy** | Hide SPO logic inside emotional hooks; define Bursty terms immediately |
| 5 | **Entity Anchoring** | Re-anchor to brand every 3 sentences using Synonym Ladder |
| 6 | **Russian Doll Logic** | Chain reasoning where Object A becomes Subject B |
| 7 | **Information Gain & Density** | Remove glue words; replace abstract nouns with specific entities |
| 8 | **Citation Nugget** | ONE per page for primary term only (40-60 words, factual) |
| 9 | **Double Duty Rule** | Every sentence serves algorithm AND reader |
| 10 | **Conversion Pattern Integration** | Vectorize "Finally...", "Even if...", "Without..." patterns with specific nouns |
| 11 | **Technical Hygiene** | Functional alt text (max 5-8 words); entity-based headers; tables for comparisons |
| 12 | **Paragraph Structure & Readability** | Max ~45 words/para; max 1 long sentence; max 3 sentences; break after hooks/completions |

### Local SEO Additions

- Include location in title/H1
- Mention service area in opening paragraph
- Use "near [landmark]" patterns where natural
- Include neighborhoods and ZIP codes if available
- Add local trust signals (community involvement, local reviews)

### Documentation Requirement

As you write, note specific examples from your content for the SEO Principles Applied table.

Create evidence for each principle:

```markdown
## SEO Principles Applied

| Principle | Example from Content |
|-----------|---------------------|
| 1. Context Injection & Simulated Specificity | "[Quoted example showing real data or simulated specificity]" |
| 2. Vector Space & Semantic Clustering | "[Quoted example showing semantic neighbors + a Bursty entity]" |
| ... | ... |
```

## Output

Returns:
- Written content with principles applied
- SEO Principles Applied table with 12 quoted examples
- Principle coverage percentage

## Validation

- [ ] All 12 principles demonstrated with quoted examples
- [ ] Examples are ACTUAL quotes from written content (not generic)
- [ ] Each quote clearly demonstrates the principle
- [ ] Citation Nugget appears exactly once (40-60 words)
- [ ] Entity anchoring occurs every 3 sentences maximum

## Reference

Load from skill's libraries folder: `libraries/seo-conversion-blueprint.md`
