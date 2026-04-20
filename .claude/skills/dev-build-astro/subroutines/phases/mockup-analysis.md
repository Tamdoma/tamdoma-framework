---
name: phases/mockup-analysis
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Perform lossless translation from mockup HTML to Astro component map.
  Creates 1:1 mapping between mockup sections and components.
inputs:
  required:
    - key: mockup_path
      type: path
      description: "Path to HTML/Tailwind mockup file(s)"
outputs:
  - key: component_map
    type: object
    description: "Component map with section-to-component mapping and props interfaces"
  - key: section_count
    type: number
    description: "Total section count for coverage verification"
---

# Subroutine: phases/mockup-analysis

## Purpose

Perform lossless translation from mockup HTML to Astro component map. Creates 1:1 mapping between mockup sections and components.

## When to Use

Invoke when `mockup_path` is provided. This is Phase 3 of dev-build-astro.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `mockup_path` | string | Yes | Path to HTML/Tailwind mockup file(s) |

## Process

### Step 1: Create Component Map (1:1 with mockup sections)

Each top-level mockup element becomes exactly one `.astro` component:
- `<header>` → Header.astro
- `<section>` with class/id → SectionName.astro
- `<footer>` → Footer.astro
- Repeated patterns → Card.astro, Feature.astro

**Rules:**
- Do NOT merge/split/reorder sections unless the mockup does
- Maintain exact section order from mockup

### Step 2: Document Component Boundaries

Create a component map documenting each section:

```
mockup.html sections:
- header.navbar → Header.astro
- section.hero → HeroSection.astro
- section.features → FeaturesGrid.astro
- section.testimonials → Testimonials.astro
- section.cta → CallToAction.astro
- footer → Footer.astro
```

### Step 3: Identify Props

ONLY where the mockup contains literal content:
- Text nodes → string props (verbatim)
- Repeated blocks → array props (rendered HTML must remain identical)
- Links → href + label props
- Images → src + alt props

### Step 4: Fidelity Contract

**Non-negotiable:** Component output MUST match the mockup section when props contain the mockup strings/URLs.

## Output

- Component map document with:
  - Section → Component mapping
  - Props interface for each component
  - Any repeated pattern components identified
- Total section count for coverage verification

## Validation

- [ ] Every mockup `<header>`, `<section>`, `<footer>` has corresponding component
- [ ] No sections merged or split
- [ ] Props identified for all literal content
- [ ] Mockup fidelity contract documented

## Reference

See: `libraries/mockup-to-components-guide.md`

## Related

When `component_library_path` is provided, Phase 3B (Component Library Analysis) follows this phase. See `subroutines/phases/component-library-analysis.md`.
