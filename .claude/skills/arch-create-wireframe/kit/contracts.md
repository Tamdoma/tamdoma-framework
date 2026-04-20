---
version: "2.0.0"
skill: arch-create-wireframe
purpose: Wireframe contracts for all scopes
---

# Wireframe Contracts

## Section List Format

Every wireframe MUST use this simplified format — section names and order only:

```markdown
---
template-type: [TYPE]
status: [draft|review|final]
---

# [PAGE TYPE] Wireframe

## Sections

1. hero
2. [section-id]
3. [section-id]
...
```

Section identifiers are **kebab-case** (e.g., `hero`, `service-intro`, `faq`, `testimonials`, `cta-banner`). These IDs are the canonical section identifiers used end-to-end: by the writer as `<!-- section: {id} -->` markers, by the composition skill for mapping, and by dev-build for content extraction.

See `/.claude/skills/_shared/constants/section-markers.json` for the formal section marker specification.

## What Wireframes Do NOT Contain

- **No Required/Optional element lists** — the writer decides what elements go in each section
- **No paragraph mandates** — content depth is determined by the writer
- **No content suggestions** — that guidance lives in the writer skill's contracts
- **No layout prescriptions** — that's the designer's domain

## Research-Informed Section Selection

When `_section-research.yaml` is available from the research subroutine, section selection is informed by:

| Tier | Marker | Rule |
|------|--------|------|
| Must-have | `[consensus]` | Section is included. Dropping it requires documented rationale. |
| Recommended | `[IA-gap]` | Section should be added. Omitting is acceptable if project context doesn't support it. |
| Opportunity | `[domain]` | Section is optional but encouraged when domain knowledge supports it. |
| Anti-pattern | `[avoid]` | Section should not appear. Including it requires documented justification. |

Tier markers are internal annotations for the research/definition process — they do NOT appear in the final wireframe output. Decisions are documented in `_wireframe-notes.md`.

## Pre-Write Size Check Thresholds

| Deliverable Size | Action |
|------------------|--------|
| < 20K tokens | Ideal — write all wireframes in one pass |
| 20-30K tokens | Near limit, batch if many custom pages |
| > 30K tokens | **MUST use batched delivery** |

### Estimation Formula

| Content Type | Tokens Each |
|--------------|-------------|
| Wireframe file (per template) | ~100-200 |
| Wireframe notes | ~400 |

Typical site: 5-10 wireframes = ~2K-4K tokens (well under limit).

## Template-to-Wireframe Mapping (All Scopes)

> **Note:** Homepage is excluded from wireframe generation. Its layout emerges from content and design direction.

### Local Scope

| Template Type | Wireframe File |
|---------------|----------------|
| CUSTOM (about) | `about.md` |
| CUSTOM (contact) | `contact.md` |
| LOCATION | `location.md` |
| SERVICE | `service.md` |
| SERVICE-LOCATION | `service-location.md` |
| SERVICE-AREA | `service-area.md` |
| SERVICE-AREA-COMBO | `service-area-combo.md` |
| SECONDARY | `secondary.md` |

### National Scope

| Template Type | Wireframe File |
|---------------|----------------|
| CUSTOM (about) | `about.md` |
| CUSTOM (contact) | `contact.md` |
| CUSTOM (pricing) | `pricing.md` |
| SOLUTION | `solution.md` |
| INDUSTRY | `industry.md` |
| RESOURCE (pillar) | `resource-pillar.md` |
| RESOURCE (spoke/article) | `resource-article.md` |
| SECONDARY | `secondary.md` |

### E-commerce Scope

| Template Type | Wireframe File |
|---------------|----------------|
| CUSTOM (shop hub) | `shop-hub.md` |
| PRODUCT | `product.md` |
| CATEGORY | `category.md` |
| COLLECTION | `collection.md` |
| BUYING-GUIDE | `buying-guide.md` |
| COMPARISON | `comparison.md` |
| FUNCTIONAL | `functional.md` |
| SECONDARY | `secondary.md` |
