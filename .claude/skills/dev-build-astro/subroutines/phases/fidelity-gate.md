---
name: phases/fidelity-gate
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Mockup fidelity checkpoint gate. Verifies component markup, classes,
  content, component-library parity, and composition-map parity before
  layouts proceed.
inputs:
  optional:
  - key: mockup_path
    type: path
    description: "Path to HTML/Tailwind mockup file(s) to convert"
  - key: chosen_variant_path
    type: path
    description: "Path to the client-chosen mockup variant HTML file for page-assembly fidelity authority"
  - key: component_library_path
    type: path
    description: "Path to design component library HTML (_component-library.html with comp-* IDs)."
  - key: composition_maps_path
    type: path
    description: "Path to composition maps directory (custom/ and templates/ JSON files from design-create-compositions)."
outputs:
  - key: fidelity_report
    type: object
    description: "Gate 1 verification outcome and checklist results"
---

# Subroutine: phases/fidelity-gate

## Purpose

Run the Gate 1 mockup fidelity check.

## When to Use

Invoke on the component-build route after phases/component-build and phases/islands, before layouts and page assembly proceed.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `mockup_path` | string | No | Path to original mockup for fidelity comparison |
| `chosen_variant_path` | string | No | Path to client-chosen mockup variant |
| `component_library_path` | string | No | Path to design component library HTML |
| `composition_maps_path` | string | No | Path to composition maps directory |

## Process

### Gate 1: Mockup Fidelity Check (Phase 7B)

For each component derived from mockup:

**Verification checklist:**
- [ ] Same outer tag/`id`/exact `class` string as mockup
- [ ] Same `data-section` value as mockup
- [ ] No added/removed/reordered elements/attributes
- [ ] JSON/content strings are verbatim (no paraphrase)

**If mismatch:** fix the component to match the mockup, or HALT.

**Automated check** (when `mockup_path` provided):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --strict
```

**Component library parity** (when `component_library_path` provided):
- [ ] Each `.astro` component mapped to a `comp-*` ID matches the library's canonical markup
- [ ] Authority: library definition takes precedence over `mockup_path` when they disagree
- [ ] `_component-map.json` status values are accurate (no `needs-creation` items remaining)
- [ ] `_component-map.json` source values are valid (`variant`, `content`, or `ia`) for all entries
- [ ] No styling-mechanism drift: styling stays in the mechanism the component library uses. When the library defines styling via Tailwind utility classes, Tailwind-expressible properties (spacing, typography, colors, layout, sizing, borders, transitions) stay in HTML `class` attributes, not moved to scoped `<style>` blocks. When the library styles through carried CSS (`_variant-code/`), its selectors and markup stay unchanged and the carried stylesheets mount through `src/styles/variant.css`, not converted to Tailwind utilities or scoped `<style>` blocks.

**Composition map parity** (when `composition_maps_path` provided — automated Check 16):
- [ ] All CUSTOM pages have corresponding composition files in `custom/`
- [ ] All named template types have corresponding composition files in `templates/`
- [ ] All `comp-*` references in composition sections exist in the component library

**CUSTOM page file strategy** (when `composition_maps_path` provided — automated Check 18):
- [ ] Every CUSTOM composition in `custom/` has a dedicated `.astro` page file (Check 18 — automated, BLOCKING)
- [ ] No CUSTOM page is served by a dynamic route (`[slug].astro` or `[...slug].astro`) (Check 18 — automated, BLOCKING)

**Overflow strategy alignment** (all pages):
- [ ] Components with `contentArea.overflow` have corresponding overflow rendering in page assembly
- [ ] Overflow content renders in the correct position relative to the parent section
- [ ] When `contentArea.maxParagraphs` is set, page assembly applies overflow when content exceeds threshold
- [ ] Overflow strategy matches resolution order: composition `overflowStrategy` > component `overflowStrategies[0]` > `"subsection"` default
- [ ] `"accordion"` overflow uses `<details>`/`<summary>` elements with proper open/close behavior
- [ ] `"readmore"` overflow has JS toggle and accessible show/hide state

**Automated check** (when `component_library_path` provided and `mockup_path` available):
```bash
bun .claude/skills/dev-build-astro/scripts/verify-mockup-fidelity.js . --mockup-path <mockup-path> --component-library-path <library-path> --strict
```

**When `mockup_path` is not available** (composition_maps_path-primary flow): skip mockup fidelity script; rely on component library parity and page composition parity checks above. The `composition_maps_path` checklist items are manually verified during Gate 1.

**Content Specimen structural check** (when `component_library_path` provided):
- [ ] Content Specimen present with two-tier `<details>/<summary>` structure
- [ ] All 10 required element types present (h3, h4, p, ul>li, ol>li, blockquote, table, hr, a, strong)

```bash
bun .claude/skills/dev-build-astro/scripts/verify-content-specimen.js <_component-library.html>
```
