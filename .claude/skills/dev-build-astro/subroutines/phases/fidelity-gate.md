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
  - key: site_media_map_path
    type: path
    description: "Path to the committed site-media-map.json; when bound, Gate 1 runs the site-media URL provenance check."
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
| `site_media_map_path` | string | No | Path to committed `site-media-map.json` for the media URL provenance check |

## Process

### Gate 1: Mockup Fidelity Check (Phase 7B)

For each component derived from mockup:

**Verification checklist (blocking):**
- [ ] Every mockup `data-section` exists as a component
- [ ] Each section's content (headings, copy, list items) is present in the component or its data
- [ ] Each interactive element and data binding the mockup declares exists

**If blocking mismatch:** fix the component, or HALT. Blocking failures name the component file and the missing section, content or binding.

**Non-blocking:** form differences — class string order, attribute order, element order, tag choice on non-section elements, paraphrase preserving meaning — are recorded as review findings in `fidelity_report`, not fixed and not halted.

**Media URL rule** (when `site_media_map_path` is bound):
- [ ] Every local asset URL literal in `src/` is a proven `site-media-map.json` `url`; an unproven local URL change fails the gate

```bash
bun .claude/skills/dev-build-astro/scripts/site-media-publisher.ts check --project-path <project> --map-path <map> [--offer-slug <offer_slug>]
```

A non-zero exit reports `SITE_MEDIA_URL_UNPROVEN:<file>:<url>` per offending literal and fails Gate 1.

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

The URL gate checks the media lanes (`/media/`, `/images/`, bundle `assets/` references and offer media equivalents). Other public owners, including `/fonts/`, offer fonts and root SEO files, keep their own validation and are excluded from media provenance checking.

When `offer_slug` is bound, check scans only `src/offers/<slug>/` using that offer’s map. Unbound checks exclude offer sources because each offer has its own gate.
