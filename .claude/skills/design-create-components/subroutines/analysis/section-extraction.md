---
name: section-extraction
parent_skill: design-create-components
inputs:
  required:
  - key: output_path
    type: path
    description: Where to write component library deliverables
  - key: chosen_variant_path
    type: path
    description: Path to the selected variant HTML file
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: pages
    type: array
    description: All page types to build components for
  optional:
  - key: business_scope
    type: string
    description: Project business scope. PLB and SAB trigger the Local-Business Coverage Contract when paired with supported industry and pageType inputs.
  - key: industry
    type: string
    description: Project industry. plumbing, hvac, electrical, and roofing trigger the Local-Business Coverage Contract when paired with supported scope and pageType inputs.
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: media_path
    type: path
    description: Path to user-provided photos directory (hero images, team portraits, location shots).
  - key: ia_path
    type: path
    description: Path to IA deliverable. When present, navigation hierarchy must be represented.
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory.
---

# Subroutine: analysis/section-extraction

## Purpose

Parse the chosen variant HTML and Information Architecture (IA) deliverable to extract every section across every page type, producing a section inventory that feeds into gap analysis.

## When to Use

Phase 1 of the design-create-components 4-phase process. Runs first before any component work begins.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `chosen_variant_path` | string | Yes | Path to chosen variant HTML file |
| `ia_path` | string | No | Path to IA deliverable (page types and sections) |
| `pages` | array | Yes | All page types to build components for |

## Process

### Step 1: Read Chosen Variant HTML

Parse the variant HTML file to extract:
- All elements with `data-section` attributes
- Section ordering and hierarchy
- HTML structure patterns (layout, nesting, class usage)
- The aesthetic decisions embedded in the variant (spacing, shadows, animations)
- Framework motion attributes (`data-animate`, `data-delay`) so the build phase can preserve reveal behavior
- Inline `<style>` and `<script>` blocks
- Local `assets/*.css`, `assets/*.js`, and `assets/*.mjs` files the variant references
- External dependencies (`<link>`/`<script src>` pointing outside the variant directory)

For each extracted stylesheet record `file`, `order` (document order), and `selectors` (the selectors it defines that sections depend on). For each extracted script record `file`, `kind` (`classic` or `module`), `order` (document order), `deps` (external dependencies that must load before it), `selectors` (the DOM selectors it queries or mutates), `init` (entry point, run on page load and `pageshow` restore), and `cleanup` (teardown, run on `pagehide`). Rebase every relative URL in carried code to its carried location under `_variant-code/` and list each rewrite in the manifest's `rebased_urls` (`{from, to}`); external dependencies go in `dependencies` (`{url, kind, before: [file]}`).

### Step 2: Extract Section Inventory

For each section found, create a section record:

| Field | Description |
|-------|-------------|
| `section_id` | Kebab-case section identifier matching wireframe/content markers (e.g., `hero`, `team-grid`) |
| `section_type` | Functional type (hero, content, cards, cta, footer, etc.) |
| `source_page` | Which page(s) this section appears on |
| `position` | Order index within the page |
| `html_pattern` | Summary of the HTML structure (tag hierarchy, key classes) |
| `motion_attributes` | `data-animate` and `data-delay` values found in this section |
| `code` | Selectors from the variant's carried CSS and scripts that this section depends on |
| `motion` | This section's `_motion-record.json` entry (`description` + `scenarios`); absent when the section has no motion |
| `content_requirements` | What content this section needs (text, images, data, etc.) |
| `inner_blocks` | Array of sub-block structures within this section (from repeating content unit elements in variant HTML). Each block has `heading`, `html_pattern`, and `content_type`. Sections with multiple content units produce multiple inner blocks. |
| `background` | Background class for this section (from variant HTML parent/adjacent elements), or `component_owned` when the component paints its own surface |
| `decorations` | Array of decoration identifiers adjacent to this section (SVGs, overlays) |
| `wrapper` | Wrapper pattern if section uses one (grid, carousel, etc.) |

### Step 3: Cross-Reference with IA and Content Inventory

If `ia_path` provided:
- Match IA sections to variant sections
- Identify sections needed for OTHER pages that aren't in the variant
- Extract additional structural detail from `_section-inventory.yaml` (from analysis/shape-merge) for variant-matched sections

**Content-Only Section Discovery:**
For each page in the IA, identify sections that have NO equivalent in the variant-extracted inventory. For each content-only section, produce a structured entry in the `content_only_sections` list:

| Field | Description |
|-------|-------------|
| `section_name` | Kebab-case identifier derived from the IA section label (e.g., `team-grid`, `expertise-spotlight`) |
| `source_page` | Page type this section comes from |
| `functional_type` | Functional category (grid, spotlight, bio, split-layout, gallery, etc.) |
| `content_requirements` | What content this section needs, as specified by the IA and content inventory |
| `structural_hints` | Layout intent from the content shape: column count, hierarchy, content blocks, stacking behavior |
| `background` | Assigned per the three-state contract: inherit (empty), a declared background name, or `component_owned` |
| `decorations` | Decoration density/type from variant aesthetic vocabulary |
| `wrapper` | Wrapper pattern from content structural hints |

These entries are the input to gap analysis for creating `source: content` components. They must NOT be silently dropped or reduced to flags — each entry must carry enough detail for the construction phase to build a component from scratch.

### Step 4: Deduplicate Across Pages

Identify sections that appear on multiple page types:
- Shared components (header, footer, CTA banner) — build once
- Page-specific sections — unique to one page type
- Variant sections — same base with page-specific content

## Output

Section inventory document with:
- Total sections across all page types
- Unique section count (after deduplication)
- Shared vs page-specific breakdown
- Section list with page-type assignments (each entry includes `source: variant`)
- `content_only_sections` list — each entry includes `section_name`, `source_page`, `functional_type`, `content_requirements`, `structural_hints`, with implicit `source: content`

## Validation

- [ ] Every page type from `pages` array has sections identified
- [ ] Section names are kebab-case
- [ ] No duplicate section names within the same page
- [ ] Shared sections identified and flagged
- [ ] Content cross-reference completed against IA and content inventory
- [ ] `content_only_sections` list produced with complete metadata for every IA section that has no variant equivalent
- [ ] No content sections silently dropped — every section either matches a variant section or appears in `content_only_sections`
- [ ] Variant aesthetic patterns documented for preservation
