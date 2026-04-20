# Subroutine: ascii/wireframe-generation

## Purpose

Build complete single-page ASCII wireframe with compression strategy.

## When to Use

Invoke during Step 7 of arch-design-landing-wireframe.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `sections` | array | Yes | Sections from previous steps |
| `cta_strategy` | object | Yes | CTA placement plan |
| `social_proof_map` | object | Yes | Proof placement plan |

## Process

### Standard Landing Page Structure

```
┌─────────────────────────────────────────────────┐
│  [Trust Badge]          [Phone: XXX-XXX-XXXX]  │ <- Sticky header
├─────────────────────────────────────────────────┤
│              HERO - ABOVE FOLD                  │
│  ┌──────────────────────┐  ┌─────────────────┐ │
│  │  H1: Ad Promise      │  │                 │ │
│  │  Value Proposition   │  │  Relevant       │ │
│  │  ★★★★★ 4.9 (500+)   │  │  Image          │ │
│  │  [PRIMARY CTA]       │  │                 │ │
│  └──────────────────────┘  └─────────────────┘ │
├─────────────────────────────────────────────────┤
│           BENEFITS / WHY CHOOSE US              │
│  ✓ Benefit 1    ✓ Benefit 2    ✓ Benefit 3    │
├─────────────────────────────────────────────────┤
│              HOW IT WORKS                       │
│    1. Step     2. Step     3. Step             │
├─────────────────────────────────────────────────┤
│         SOCIAL PROOF / TESTIMONIALS             │
│  "Quote" - Name     "Quote" - Name             │
├─────────────────────────────────────────────────┤
│         OFFER DETAILS / GUARANTEE               │
│  [PRIMARY CTA] (repeated)                      │
├─────────────────────────────────────────────────┤
│              FAQ (3-5 questions)                │
├─────────────────────────────────────────────────┤
│         FINAL CTA SECTION                       │
│  [PRIMARY CTA] (final push)                    │
├─────────────────────────────────────────────────┤
│  FOOTER: Privacy | Terms | Contact             │
└─────────────────────────────────────────────────┘
```

### Key Differences from Regular Website

- No main navigation menu
- Single-page scroll (target: 3-5 screen heights max)
- CTA repeated 3 times minimum
- Every section drives toward one action
- Footer minimal (legal links only)

### ASCII Conventions

| Symbol | Meaning |
|--------|---------|
| `┌─┐` | Section boundaries |
| `[...]` | Interactive element |
| `✓` | Bullet point |
| `★` | Rating star |
| `│` | Vertical line |

### Section Annotation

Each section in wireframe should note:
- Purpose (why this section exists)
- Content (what goes here)
- Conversion role (which objection it addresses)

## Output

Returns complete ASCII wireframe with section annotations.

## Validation

- [ ] All sections from strategy included
- [ ] CTA appears 3+ times
- [ ] No navigation menu
- [ ] Footer minimal
- [ ] 3-5 screen heights max
- [ ] Every section has conversion purpose
