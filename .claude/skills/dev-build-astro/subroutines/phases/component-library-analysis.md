---
name: phases/component-library-analysis
parent_skill: dev-build-astro
version: "1.0.0"
description: |
  Cross-reference component library comp-* definitions against existing Astro
  components to detect gaps, drift, and establish the component library as the
  authoritative source for component internal structure.
inputs:
  required:
    - key: component_library_path
      type: path
      description: "Path to design component library HTML (_component-library.html with comp-* IDs)"
  optional:
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory. When present, _navigation-spec.json is checked for navigation hierarchy coverage"
outputs:
  - key: component_gap_report
    type: object
    description: "Component gap report with comp-* ID to Astro component mapping and status for each entry"
  - key: updated_component_map
    type: object
    description: "Updated component map (if gaps or drift were found)"
---

# Subroutine: phases/component-library-analysis

## Purpose

Cross-reference component library `comp-*` definitions against existing Astro components to detect gaps, drift, and establish the component library as the authoritative source for component internal structure.

## When to Use

Invoke when `component_library_path` is provided. This is Phase 3B of dev-build-astro, executed after Phase 3 (Mockup Analysis) and before Phase 4 (Content Extraction).

**When `component_library_path` is not provided:**
- **Blueprint chain** (design chain includes `design-create-components`): `component_library_path` MUST be provided. If absent, HALT with `HALT: MISSING_INPUT: [component_library_path] — blueprint design chain requires component library output from design-create-components`. The library is the authoritative source for component structure; without it, mockup fidelity cannot be verified.
- **Standalone/legacy/ad-hoc mode**: Skip this phase entirely. The existing mockup-only workflow continues unchanged.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `component_library_path` | string | Yes | Path to design component library HTML (`_component-library.html` with `comp-*` IDs) |
| `composition_maps_path` | string | No | Path to composition maps directory. When present, `_navigation-spec.json` is checked for navigation hierarchy coverage |

## Process

### Step 1: Parse Component Library

Extract all `comp-*` sections from the library HTML:
- Find every element with an `id` matching `comp-*`
- For each, capture the canonical HTML markup (tag structure, class strings, element hierarchy)

### Step 2: Read Component Map

Load `_component-map.json` if co-located with the library file:
- Validate schema (`$schema: "component-map-v1"`)
- Extract `astroComponent`, `status`, `category`, `notes`, `contentArea`, and `thin_form` for each `comp-*` entry
- When `contentArea` is present, expose `proseClasses` and `overflow` (if any) for downstream consumption by component builders

If `_component-map.json` is not present, proceed with library HTML only.

### Step 3: Gap Analysis

For each `comp-*` entry:
- **If `status: matched`** — verify the corresponding `.astro` component exists and its markup aligns with the library definition
- **If `status: inline`** — verify the component is embedded within its documented parent (no separate file needed)
- **If `status: needs-creation`** — flag for creation during the components phase
- **Drift detection** — compare tag structure, class strings, and element hierarchy between library definition and `.astro` component; flag mismatches
- **Styling-mechanism drift** — flag Astro components that put Tailwind-expressible properties (spacing, typography, colors, layout, sizing, borders, transitions) in scoped `<style>` blocks instead of using Tailwind utility classes in HTML markup. When the component library defines styling via Tailwind classes in `class` attributes, the Astro component must preserve that approach — not move properties into `<style>`

**Navigation hierarchy coverage** (when `composition_maps_path` provided):
- Check for `_navigation-spec.json` in `composition_maps_path`
- If present and specifies `type: "dropdown"` or `type: "mega-menu"` items:
  - Verify navigation coverage using EITHER of two compliant strategies:
    - **Strategy A (standalone):** Standalone nav components (`comp-dropdown-*`, `comp-mega-menu-*`) exist in the component library and are wired to the header — pass
    - **Strategy B (embedded):** Header component HTML includes hierarchical dropdown markup (`<details>`, `<ul>` nesting, grid/flex with category headings) — pass
  - **Fail condition:** Flat-only header (simple `<a>` links) with no standalone nav components when IA specifies dropdowns
  - For `type: "mega-menu"` (either strategy): verify multi-column dropdown structure exists (grid/flex with category headings)
  - **Strict mode**: HALT with `HALT: NAV_COVERAGE_FAILED: [list of unsupported nav types]` if neither strategy provides dropdown/mega-menu coverage
  - **Standard mode**: Emit WARN if neither strategy provides coverage, with a note listing the required nav item types

### Step 4: Output Component Gap Report

Produce a summary:
- Total `comp-*` entries in library
- Count by status: matched, inline, needs-creation, drift
- Detail for each drift/gap item

## Naming Convention: `comp-*` → `data-section`

Library component IDs use the three-prefix convention. The `data-section` root is derived by stripping the prefix in specificity order (`comp-section-`, `comp-block-`, `comp-`):

| Library ID | Astro `data-section` |
|------------|---------------------|
| `comp-section-hero` | `data-section="hero"` |
| `comp-block-feature-item` | `data-section="feature-item"` |
| `comp-footer` | `data-section="footer"` |

This convention is enforced by `verify-mockup-fidelity.js` (`compIdToRoot()`) during Gate 1 (Phase 7B). The `data-section` attribute is the link between the design library definition and the built component — both producer (design-create-components) and consumer (dev-build-astro) must use this naming rule.

## Authority Rule

**The component library is authoritative for component internals; `composition_maps_path` is authoritative for page-level composition (section order, backgrounds, decorations per template type).** When `mockup_path` and component library disagree on a component's internal structure, the component library wins. The library contains isolated, canonical definitions; mockups may contain context-specific variations.

## Output

- Component gap report with:
  - `comp-*` ID → Astro component mapping
  - Status for each entry (matched/inline/needs-creation/drift)
  - Drift details where applicable
- Updated component map (if gaps or drift were found)

## Validation

- [ ] Every `comp-*` ID in the library has been analyzed
- [ ] All `matched` components verified against library markup
- [ ] All `needs-creation` items documented for Phase 7
- [ ] No unresolved drift between library and built components
- [ ] No styling-mechanism drift (Tailwind-expressible properties not moved to `<style>` blocks)
- [ ] Authority rule applied where page mockup conflicts with library

## Reference

See: `libraries/mockup-to-components-guide.md` (Step 6: Component Library Cross-Reference)
