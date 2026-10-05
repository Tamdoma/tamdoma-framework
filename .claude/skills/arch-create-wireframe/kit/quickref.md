---
version: "3.0.0"
skill: arch-create-wireframe
bindings:
  - path: libraries/section-patterns.md
  - path: libraries/national-section-patterns.md
  - path: libraries/ecommerce-section-patterns.md
---

# Wireframe Quick Reference

Default-loaded context. The three libraries are injected automatically for the definition, patterns, wireframe-merge and targeted subroutines (and the `full` target); no manual loading needed.

## What This Skill Produces

**Section lists** — an ordered list of section identifiers (kebab-case IDs) per wireframe. Nothing more. No element contracts, no paragraph mandates, no layout prescriptions.

Section IDs use the format from `/.claude/skills/_shared/constants/section-markers.json`.

## Template-to-Wireframe Mapping

See `kit/contracts.md` for complete mapping tables per scope (local, national, e-commerce).

**Rule:** One wireframe per manifest row (one per emitted stem). A template type may expand to multiple stems; `manifest.yaml` is the authoritative stem list.

## Section Pattern Library Routing

| Scope | Pattern Library |
|-------|----------------|
| Local (PLB/SAB) | `libraries/section-patterns.md` |
| National (B2B/B2C) | `libraries/national-section-patterns.md` |
| E-commerce | `libraries/ecommerce-section-patterns.md` |

All scopes also use `libraries/section-patterns.md` for common patterns (hero, CTA, footer, FAQ).

## Research-Enriched Flow

After IA extraction (Step 2) and before section definition (Step 4), run Step 2.5: **Research Section Intelligence**.

**Three intelligence sources:**
1. **Competitive analysis** — WebSearch + browser automation to extract section structure from top-ranking competitor pages
2. **Domain knowledge** — `/.spec/shared/business/` files (USPs, audience, conversion goals)
3. **Expert methodology** — Covert, NN/g, Krug, Baymard, CXL frameworks

**Gap analysis output (`_section-research.yaml`):**
- **Consensus** (must-have) — majority of competitors have it
- **IA gaps** (recommended) — competitors have it, IA doesn't
- **Opportunity** (domain-driven) — competitors lack it, but domain knowledge warrants it
- **Anti-patterns** — competitors have it, but expert methodology says avoid it

## Section ID Guidelines

- Kebab-case (e.g., `hero`, `service-intro`, `faq`, `cta-banner`)
- Consistent across templates — same ID for same concept
- Match library names where possible
- Descriptive and specific (e.g., `service-benefits` not `content-area`)

## Quality Criteria

**Good wireframes:**
- Clear section purposes (WHY, not just WHAT)
- Consistent naming across all wireframes
- Section order reflects user journey
- Minimal — just names and order

**Bad wireframes:**
- Vague section names ("content-area")
- Element contracts (Required/Optional lists)
- Word/element counts
- Inconsistent section naming across templates
