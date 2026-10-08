---
version: "1.2.0"
skill: write-content
bindings:
  - path: libraries/seo-conversion-blueprint.md
---

# Write Content Quick Reference

Default-loaded context for `write-content`. Provides 80/20 guidance for page writing.

## Required Libraries

| Library | Purpose |
|---------|---------|
| `libraries/seo-conversion-blueprint.md` | 12 SEO principles for copywriting (incl. Paragraph Structure) |

**Note:** Libraries are injected at spawn time per the `context_loading` bindings of the selected subroutine target.

---

## Decision Tree

### Unit Type Selection

```
Page Type → Unit Type → Subroutine
──────────────────────────────────
LOCAL SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
service-*       → service   → units/service-page
location-*      → location  → units/location-page
service-area-*  → location  → units/location-page
privacy/terms   → legal     → units/legal-page   # verbatim-source when inputs.legal_source present

NATIONAL SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
solution-*      → solution  → units/solution-page
industry-*      → industry  → units/industry-page
resource-*      → resource  → units/resource-page
case-study-*    → case-study → units/case-study-page
pricing         → pricing   → units/core-pricing
privacy/terms   → legal     → units/legal-page   # verbatim-source when inputs.legal_source present

ECOMMERCE SCOPE:
homepage        → core      → units/core-homepage
about           → core      → units/core-about
contact         → core      → units/core-contact
product-*       → product   → units/product-page
category-*      → category  → units/category-page
buying-guide-*  → guide     → units/buying-guide
comparison-*    → comparison → units/comparison-page
cart/checkout/* → functional → units/commerce-functional
privacy/terms   → legal     → units/legal-page   # verbatim-source when inputs.legal_source present
```

### Full Library

`libraries/seo-conversion-blueprint.md` is injected at spawn for every unit writer — no manual load. It covers:
- [ ] Deep SEO principle explanation
- [ ] Edge cases not covered in quickref
- [ ] Training or onboarding new patterns

---

## Core SEO Principles Summary

These rules are extracted from `libraries/seo-conversion-blueprint.md` and MUST be applied in every page. Evidence of application required in output.

### 1. Context Injection & Simulated Specificity

**Rule:** Never write abstract fluff. Use real data or specific hypothetical scenarios.
**Evidence:** Specific numbers, names, dates, or concrete scenarios in content.

### 2. Vector Space & Semantic Clustering

**Rule:** Use semantic neighbors + 1 "Bursty" entity per 5 standard keywords.
**Evidence:** Include uncommon industry-specific terms alongside standard vocabulary.

### 3. SPO Integrity

**Rule:** Technical claims use strict Subject-Verb-Object structure.
**Evidence:** Clear "X does Y to Z" sentences for service descriptions.

### 4. Trojan Horse Strategy

**Rule:** Hide SPO logic inside emotional hooks. Define Bursty terms immediately.
**Evidence:** Emotional opening + technical claim + reader benefit in same section.

### 5. Entity Anchoring

**Rule:** Re-anchor to brand every 3 sentences using Synonym Ladder.
**Evidence:** Brand name, category synonym, then pronouns in rotation.

### 6. Russian Doll Logic

**Rule:** Object of Sentence A becomes Subject of Sentence B.
**Evidence:** Chained reasoning in process/benefit sections.

### 7. Information Gain & Density

**Rule:** Remove glue words. Replace abstract nouns with specific entities.
**Evidence:** Specific service names, equipment, certifications vs. generic "solutions".

### 8. Citation Nugget (One Per Page)

**Rule:** 40-60 word factual definition block for primary term after H2.
**Evidence:** Pure factual definition without marketing language.

### 9. Double Duty Rule

**Rule:** Every sentence serves algorithm AND reader emotion.
**Evidence:** Technical accuracy + emotional resonance in same sentence.

### 10. Conversion Pattern Integration

**Rule:** Vectorize "Finally...", "Even if...", "Without..." with specific nouns.
**Evidence:** Conversion hooks contain industry-specific terms.

### 11. Technical Hygiene

**Rule:** Functional alt text (5-8 words), entity-based headers, tables for comparisons.
**Evidence:** Headers name specific services/entities, not abstract concepts.

### 12. Paragraph Structure & Readability

**Rule:** Max ~45 words per paragraph. Max 1 long sentence (21+ words). Max 3 sentences. Break after emotional hooks, Trojan Horse completions, Russian Doll chains.
**Evidence:** Paragraphs comply with chunking limits.

---

## Validation Shortcuts

### Quick Checks (Run Always)

| Check | Pass Condition | Fail Action |
|-------|----------------|-------------|
| Geo in first 100 words | Location mentioned | Add location reference |
| Brand re-anchoring | Every 3 sentences max | Insert brand/synonym |
| Citation Nugget | Exactly 1 per page | Add or remove as needed |
| CTA vectorized | Contains service + location | Rewrite with specifics |
| No placeholder text | Zero `[TODO]` patterns | Replace all placeholders |
| No disclaimer copy in narrative | Legal/privacy text only in a `disclaimer` field | See `kit/contracts.md` § Render-Ready Field Contract (disclaimer placement) |
| H1 is bare title; hook is the display line | No label prefix on the bound H1 value; first post-H1 paragraph is the display line | See `kit/contracts.md` § Render-Ready Field Contract (H1 hygiene) |

### Paragraph Structure Rules

**See blueprint §12 for full rules.** Quick summary:

- Max ~45 words per paragraph
- Long sentence (21+) present → max 1 long sentence per paragraph
- All short/medium (≤20) → max 3 sentences
- Break after emotional hooks, Trojan Horse completions, Russian Doll chains
- **Priority:** Paragraph structure > all other SEO principles

---

## Common Gotchas

### 1. Pronoun Drift

**Problem:** Using "we" or "they" for 5+ sentences without brand anchor.
**Fix:** Reset to brand name or category synonym after 3 sentences.

### 2. Generic CTAs

**Problem:** "Contact us today" without service/location keywords.
**Fix:** "Schedule your [service] consultation in [location]".

### 3. Citation Nugget Overuse

**Problem:** Factual definitions on every H2 (dilutes topical focus).
**Fix:** ONE citation nugget for primary term only.

### 4. Token Distance Violations

**Problem:** Brand and benefit 10+ words apart.
**Fix:** Restructure to bring brand within 5-7 words of benefit.

### 5. Abstract Headers

**Problem:** "Our Services" or "What We Do".
**Fix:** "Electrical Panel Upgrades in West Chester" (entity-based).

---

## Unit Templates (Quick Reference)

### Service Page Structure

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: service
slug: [service-slug]
route: /services/[service-slug]/
target_location: [Location]
---

<!-- section: hero -->
# [Service Name] in [Location]
[Emotional hook + service intro + location context]

<!-- section: service-intro -->
## What Is [Service]?
[Citation Nugget - 40-60 words, factual]
[SPO explanation paragraphs]

<!-- section: process-steps -->
## Our [Service] Process
**1. [Step]** [Description]
**2. [Step]** [Description]

<!-- section: benefits -->
## Benefits of [Service]
[Entity-anchored benefit paragraphs]

<!-- section: faq -->
## Common Questions
[Q&A format with vectorized answers]

<!-- METADATA -->

## SEO Principles Applied
[12-row evidence table]

## Handoff Notes
[Completed, Decisions, Open]
```

### Location Page Structure

```markdown
---
created: [YYYY-MM-DD]
skill: write-content
status: draft
business: [Business Name]
page_type: location
slug: [location-slug]
route: /locations/[location-slug]/
target_location: [Location]
---

<!-- section: hero -->
# [Business] Serving [Location]
[Location-first hook + service context]

<!-- section: location-intro -->
[Neighborhood details, local landmarks, service area]

<!-- section: services-available -->
[Service list with location-specific notes]

<!-- section: local-trust -->
[Local trust signals, community involvement]

<!-- METADATA -->

## SEO Principles Applied
[12-row evidence table]

## Handoff Notes
[Completed, Decisions, Open]
```

---

## Full Library Coverage

The injected `libraries/seo-conversion-blueprint.md` adds:
- [ ] Detailed explanation of any principle
- [ ] Uncommon page types not covered here
- [ ] Training new execution patterns
- [ ] QA deep-dive requiring full checklist

**Default behavior:** No manual load — the blueprint is already in context via `context_loading` injection.
