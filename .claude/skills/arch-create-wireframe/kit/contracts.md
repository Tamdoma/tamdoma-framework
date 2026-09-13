---
version: "2.0.0"
skill: arch-create-wireframe
purpose: Wireframe contracts for all scopes
---

# Wireframe Contracts

## Section List Format

Every wireframe must use this simplified format — section names and order only:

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

Traceability metadata must not be embedded in public `wireframes/<wireframe_stem>.md` files. The public markdown contract remains only the numbered `## Sections` list.

## What Wireframes Do Not Contain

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

## Section Source Sidecar Contract

Each manifest row carries both the canonical research key and the public file stem:

```yaml
units:
  - unit_id: SERVICE-AREA/service-area-county
    unit_type: template-type
    path: wireframes/service-area-county.md
    template_type: SERVICE-AREA
    wireframe_stem: service-area-county
    status: complete
  - unit_id: SERVICE-AREA/service-area-city
    unit_type: template-type
    path: wireframes/service-area-city.md
    template_type: SERVICE-AREA
    wireframe_stem: service-area-city
    status: complete
```

`template_type` is the canonical IA, research, and waiver scope key. `wireframe_stem` is the mapped lowercase file stem from the template-to-wireframe table below, without `.md`.

A template type may expand to multiple stems as multiple `units[]` rows — one row per emitted stem. Split rows share `template_type` and use a unique `unit_id` of `<template_type>/<wireframe_stem>`; single-stem rows keep the plain template type as `unit_id`. `manifest.yaml` is the authoritative stem list for downstream skills.

Each template wireframe has a template-local sidecar at:

```text
output_path/_section-source-map/<wireframe_stem>.yaml
```

The sidecar records the source backing for the public section IDs:

```yaml
sections:
  - id: [section-id]
    source_tier: consensus | ia_gap | opportunity | ia_extraction
    source_name: [upstream section_key]
omission_waivers:
  - section_id: [omitted public section id]
    source_tier: consensus
    source_name: [consensus section_key]
    reason: [specific rationale]
    template: [template_type]
```

`source_tier` is a closed enum. `source_name` references the tier-appropriate upstream `section_key`: `_section-research.yaml` for `consensus`, `ia_gap`, and `opportunity`, and normalized IA extraction sections for `ia_extraction`.

## Omission Waiver Contract

Waivers are omission-only. They can clear a missing consensus section when the template has a specific rationale, but they cannot add or legitimize unbacked emitted sections. A waiver matches the omitted consensus source by `{ template, source_tier: consensus, source_name }`; `section_id` records the omitted public section ID that would have been emitted and does not need to equal `source_name`.

Validated waiver records are promoted from each template sidecar into `_wireframe-notes.md` by `finalize/wireframe-merge` after `finalize/section-traceability` clears.

## Pre-Write Size Check Thresholds

| Deliverable Size | Action |
|------------------|--------|
| < 20K tokens | Ideal — write all wireframes in one pass |
| 20-30K tokens | Near limit, batch if many custom pages |
| > 30K tokens | Batched delivery required |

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
| SERVICE-AREA * | `service-area.md` |
| SERVICE-AREA-COMBO * | `service-area-combo.md` |
| SECONDARY | `secondary.md` |

\* Expandable: maps to one or more stems per the IA (e.g., a county/city split). All other rows map to exactly one stem.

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
