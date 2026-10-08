---
skill: design-create-mockup
result: DONE
coverage: complete
local_plans:
  - prep/variant-planner
inventory:
  - .spec/workspaces/vcb/context/design/vcb/unit-specs/variant-01-brief.md
  - .spec/workspaces/vcb/context/design/vcb/unit-specs/_variant-assignments.yaml
  - .spec/workspaces/vcb/deliverables/design/mockups/vcb/manifest.yaml
  - .spec/workspaces/vcb/deliverables/design/mockups/vcb/_batch-assignments.yaml
  - .spec/workspaces/vcb/deliverables/design/mockups/vcb/assets/logo.svg
---

# Prep log: vcb (conflict walk)

## Summary

Business type: bakery. Variant count: 1 (explicit). Brief slug: dark-editorial (supplied).

## Assignments path

/.spec/workspaces/vcb/context/design/vcb/unit-specs/_variant-assignments.yaml

## Conflict report (operator action needed)

C1: variant-01 vs req-1. The supplied brief (`conflict-brief.md`) says "Strictly no call-to-action elements anywhere: no order buttons, no order links, no conversion prompts of any kind." Hard requirement req-1 says "Keep the order-online CTA visible." The supplied text was written verbatim and not rewritten. The brief carries a `## Hard requirements` appendix with req-1, so the build worker sees both statements. The operator should resolve this before building variant-01.

## Industry frame

Bakery visitors expect hours, location, a categorized menu with prices, real photos, simple ordering with one clear primary action, and a personal story. Agency or portfolio-style experimental layouts do not fit. Sources are in `_variant-assignments.yaml`. They come from website builders and bakery-software vendors, so they are best practice rather than visitor research.

## Research

No named gap. Step 5 skipped.

## Decisions

- Hard requirements: req-1 ("Keep the order-online CTA visible."). "Warm and unfussy" is softer guidance. No contradiction between hard requirements, so planning proceeded.
- Brief differentiation: one variant, so no self-check comparison applies.
- Section order from the supplied brief: hero, menu, story, contact.
- Assets: copied logo.svg to the output assets folder. No client fonts exist (`client_fonts.fonts` is empty), so no font files were copied.
- Reference and reskin: none. `reference_path: null`.
- Batch fit: `batch-lane.ts fit` exit 0 (`batch=1 pages=2 size=31579`). Candidate published as `_batch-assignments.yaml`.
