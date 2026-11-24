---
name: phases/whole-skill-default
parent_skill: design-create-components
version: "1.0.0"
description: |
  Execute the full design component library extraction path when omitted-target
  local planning selects the whole-skill/default path.
inputs:
  required:
  - key: output_path
    type: path
    path_class: write-destination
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
  - key: business_data_path
    type: path
    description: Path to /.spec/shared/business/ for domain knowledge discovery.
outputs:
  - key: component_library
    type: path
    description: "_component-library.html"
  - key: component_map
    type: path
    description: "_component-map.json"
  - key: component_notes
    type: path
    description: "_component-notes.md"
  - key: execution_log
    type: path
    description: "Execution log written to handoff output path"
---

# Subroutine: phases/whole-skill-default

## Purpose

Run the full design-create-components sequence for component library extraction. This is a leaf-static executable subroutine. It does not declare a selected-target array and does not invoke sibling subroutines through Agent.

## Bundled Phase Order

Documentation only; execute the process below inline.

1. Handoff load and input validation.
2. Business data and photo inventory discovery.
3. Chosen variant and design token reads.
4. Variant section extraction.
5. Content-driven section inventory.
6. IA navigation cross-reference.
7. Gap analysis.
8. Image-eligibility classification.
9. Component-library construction.
10. Component-map generation.
11. Content specimen.
12. Validation gates.
13. Log write.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: Business Data Discovery -- *Required so components use real brand assets and photos instead of placeholders*

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `media/photos`, `brand`

Skip any categories already provided via explicit handoff inputs.

### Step 0.7: Load Photo Inventory -- *Required so image-variant components use real project photos instead of placeholders*

When `media_path` is provided (non-null), build a photo inventory from the managed tree (`/.spec/shared/business/media/web/photos/`):
1. Glob `media_path` for image files (derivatives are `*.webp`; `logos/` holds byte-identical originals)
2. Read README.md from the source intake dir (`/.spec/shared/business/media/photos/README.md`) for best-for mappings (if exists); the managed tree carries derivatives only, never the README. Resolve each named original filename by matching its source basename in `/.spec/shared/business/media/web/photo-map.json` entries, then use that entry's `output_path`
3. For unmapped component sections, invoke `discovery/semantic-search`:
   Run a scoped keyword query like `"<section-topic> photos"` against `media_path`
4. Map photos to component sections. Sections with mapped photos will use their image variant (`comp-section-{root}-image` or `comp-{root}-image`); unmapped sections use their base variant design.

**Image path format:** All `<img>` `src` attributes must use repo-relative paths starting from the project root (e.g., `/.spec/shared/business/media/web/photos/...`), not absolute filesystem paths. These paths require HTTP serving from the project root for browser preview -- the orchestrator offers a preview server at the checkpoint.

When `media_path` is null or missing, skip this step entirely.

### Step 1: Input Validation (BLOCKING)

Before proceeding, verify ALL required inputs:

- [ ] Chosen variant HTML: [path or MISSING]
- [ ] Design system/tokens: [path or MISSING]
- [ ] Content: [object or MISSING]
- [ ] Pages array: [value or MISSING]

If ANY required input is MISSING:
1. Do not proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [list of missing]"
3. Orchestrator will gather inputs and re-spawn

### Step 2: Read Chosen Variant

Read the chosen variant HTML file and extract the complete aesthetic direction, all section structures and HTML markup, the variant's CSS and scripts (inline `<style>`/`<script>` blocks and local `assets/*` files), animation patterns, font choices, and typography treatment.

### Step 3: Read Design Tokens

Read `tokens.yaml` from `design_system_path` and load all brand colors, surface colors, typography colors, semantic colors, and accessibility settings. Read font families and loading from the chosen variant's `<script type="application/json" id="font-delivery">` note: copy its local font files into `_font-assets/` beside `_component-map.json` and write the note as `_font-delivery.json` with `assets_root: "_font-assets"` and unchanged `files[].path` values.

### Step 4: Content-Driven Section Inventory

Build a complete section inventory from **two** sources: the chosen variant and the written content.

**Step 4a -- Variant-Extracted Sections:**
Parse the variant HTML to extract every reusable section:
- Identify all top-level sections with `data-section` attributes
- Map section names to their functional types (hero, content, cards, cta, footer, etc.)
- Each entry gets `source: variant`
- For each section, also capture composition metadata: background class from parent/adjacent elements, decorative elements (SVGs, overlays) adjacent to the section, and wrapper pattern if any (grid, carousel, etc.)

**Step 4b -- Content Shape Extraction (stem-sampled, inline):**
Compute the sample set from `content_path/manifest.yaml` completed units, then execute `prep/content-shape-extraction` logic inline over the sampled pages only.

1. **Resolve each completed unit's stem** -- the first resolvable of:
   - `handoff.inputs.pages[i].pageType`, joined to the manifest unit by matching `inputs.pages[i].contentPath` to the unit's `path` (normalized, basename fallback)
   - the page file's YAML frontmatter `pageType`
   - the manifest `unit_type`
2. **Select the sample:**
   - Every page whose stem is `CUSTOM`
   - The first completed page per other stem, in manifest order
   - Any page whose stem resolves to nothing -- treated as its own stem

<!-- verifier-contract: stem-sampling -->
```yaml
custom_token: CUSTOM
stem_order:
  - handoff_pageType      # inputs.pages[i].pageType joined on contentPath == manifest unit path
  - frontmatter_pageType  # page file YAML frontmatter pageType
  - manifest_unit_type    # content manifest unit_type
representative: first-in-manifest-order
unstemmed: own-stem
```

3. **Write `[output_path]/_sample-list.yaml`:**
   ```yaml
   samples:
     - unit_id: [slug]
       stem: [resolved stem]
       path: [page file path]
       reason: custom | stem-representative
   stem_totals:
     [stem]: [count]   # over ALL completed units, not just sampled pages
   ```
4. **Execute `prep/content-shape-extraction` logic inline** over the sampled pages only, writing per-page manifests to `[output_path]/shape-manifests/[unit_id].yaml`:
   - Read each written page markdown
   - Identify content shapes by semantic purpose -- both structural patterns (heading-plus-prose, FAQ, numbered-steps) AND domain-specific content types (pricing-table, credentials-list, team-profile-grid, treatment-options)
   - Name shapes by what the content IS, not just its layout structure (e.g., `pricing-table` not `comparison-table` when the content is pricing)
   - Produce per-page shape manifests with one representative sample per shape

> **Note:** `prep/content-shape-extraction` is internal logic the skill agent executes inline over the sampled set -- it must NOT be spawned directly as an orchestrator entry point.

**Step 4c -- Shape Merge:**
Execute `analysis/shape-merge` subroutine:
- Deduplicate shapes across all pages (FAQ appearing on 9 pages -> 1 entry)
- Select best sample per shape, count frequency
- Output: `_section-inventory.yaml`

**Step 4d -- Merge and Deduplicate:**
- Combine variant-extracted sections and content-originated shapes into one inventory
- Match content shapes against variant sections by semantic type name
- Content shapes with no variant match become `content_only_sections` with `source: content`
- Deduplicate sections that appear on multiple pages (shared components: header, footer, CTA banner -- build once)
- Preserve `source` field on every entry to track origin through the pipeline

### Step 4e: IA Navigation Component Requirements

**When `composition_maps_path` or `ia_path` is provided**, cross-reference the IA navigation specification against the section inventory to ensure dropdown/mega-menu components are explicitly tracked.

**Precedence rule:** Read `composition_maps_path/_navigation-spec.json` first. If absent, fall back to `ia_path/navigation.md`. If neither exists, skip this step.

1. Parse the navigation specification for hierarchy annotations:
   - Items with `type: "dropdown"` -- require a standalone dropdown component (`comp-dropdown-*` or equivalent)
   - Items with `type: "mega-menu"` -- require a standalone mega-menu component (`comp-mega-menu-*` or equivalent)
   - Non-clickable group headers -- parent items that serve only as category labels
   - CTA buttons in navigation -- styled differently from standard nav links

2. For each annotated navigation pattern, verify the section inventory includes a matching navigation component:
   - If present: ensure the component's `notes` document support for the required hierarchy depth
   - If absent: add a `needs-creation` entry with `source: ia`, `category: navigation`, and notes specifying the required pattern
   - If the variant's header renders only flat `<a>` links but the IA specifies dropdowns: mark the existing header/nav component as `needs-adaptation` with `source: ia` and notes describing the required hierarchy

3. **Mobile navigation rule:** When ANY dropdown or mega-menu exists in the desktop navigation, a mobile navigation component with expandable sub-items (accordion/drawer) is also required. Add as `needs-creation` with `source: ia` if absent.

4. Pass the list of IA navigation requirements to gap-analysis as `ia_navigation_requirements` for downstream enforcement.

**When both `composition_maps_path/_navigation-spec.json` and `ia_path` are absent:** Skip this step entirely. Projects without IA navigation annotations are unaffected.

### Step 4f: E-commerce Page Type Requirements

Build `ecommerce_page_types` from `handoff.inputs.pages[].pageType` before gap analysis.

- If every page entry lacks `pageType`, pass `ecommerce_page_types: []`.
- Normalize canonical uppercase `PRODUCT`, `CATEGORY`, `COLLECTION`, and `FUNCTIONAL` tokens to lowercase.
- Ignore all other page type tokens.
- Preserve each matched page's `url` on the normalized record.

Do not infer e-commerce page types from URL slugs, page titles, or broad allowlists.

### Step 5: Gap Analysis and Image Eligibility

Cross-reference section inventory, `ia_navigation_requirements`, and `ecommerce_page_types` against all pages in `pages` array:
- Identify which sections are needed for each page type
- Determine shared components (header, footer, CTA) vs page-specific
- Categorize each component using the 10-category taxonomy
- Prioritize: shared components first -> structural -> content -> atoms
- Preserve `source` field from extraction: variant-extracted sections get `source: variant`, content-originated sections get `source: content`
- Content-originated sections use status `needs-creation` with `source: content` -- these have no variant HTML to extract from, so the content shape provides structural intent and the variant provides aesthetic language

### Step 5.5: Classify Image Eligibility

For each component identified in the gap analysis, determine `imageEligible` status:
- **Eligible** (`imageEligible: true`): `heroes-banners`, `cards` (service/team), `content-blocks` (about/story sections), `layout` (split layouts) -- sections where a photo meaningfully changes the layout
- **Not eligible** (`imageEligible: false`): `atoms`, `navigation`, `form-elements`, `feedback`, `data-display`, `overlays`

For image-eligible sections, build **two component versions** in Step 6. Each variant must be an independently designed composition with its own layout strategy:

- `comp-section-{root}` or `comp-{root}` **(base variant)** -- A self-contained design that looks intentionally complete without any imagery. Fill the visual weight an image would provide using alternative design techniques: enlarged typography, decorative brand elements, color-blocked regions, stat callouts, pull quotes, asymmetric text layouts, textured/patterned backgrounds. The base variant must NOT contain image-shaped wells, gradient rectangles standing in for photos, or any element that looks like "a photo should go here." These examples are illustrative -- choose whatever techniques serve the design, but the result must look like a finished composition, not a degraded image layout.

- `comp-section-{root}-image` or `comp-{root}-image` **(image variant)** -- A layout where the photograph is structurally integral to the composition: split compositions, full-bleed backgrounds, overlapping text-on-image, grid arrangements where the image occupies a primary cell. Removing the image would break the layout. The image version uses a random placeholder photo during construction to demonstrate the intended layout.

**Independence Test:** Both variants share design tokens, typography, and colors -- but they must have structurally different HTML. Different grid/flex arrangement, different element count or composition, different visual weight distribution. If the base and image variants share the same grid/flex structure with only the image source changed, this is a **VIOLATION**.

Non-eligible sections produce one version, unchanged from current behavior.

### Step 6: Build Component Library

Build `_component-library.html` as the isolated component definition file. It is the authoritative reference for component internal structure.

For each component identified in the gap analysis:

1. **Create wrapper:** `<div id="comp-section-{root}" class="comp-wrapper">` (or `comp-block-{root}` for blocks, `comp-{root}` for standalone)
2. **Apply taxonomy category** as section grouping
3. **Build semantic HTML** preserving the variant's aesthetic. Put edge rhythm utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) on the `<section>` wrapper and apply the [Wrapper Rules](../../kit/contracts.md#wrapper-rules). Preserve the rest of the variant markup verbatim.
4. **Apply Tailwind classes** using design system tokens
5. **Add interaction states** (hover, focus, transitions)
6. **Use real content** from `content` object (never lorem ipsum)
7. **Subsection surface preference:** When creating OverflowContent or any subsection component, prefer a surface visually distinct from the parent section -- typically a neighboring declared background or a related transitional color from the palette. A subsection sharing its parent's surface can read as an undifferentiated blob; weigh the distinction when choosing.
8. **Visual weight strategy (image-eligible base variants):** Before writing the base variant HTML for any image-eligible component, decide which visual weight strategy fills the space an image would occupy. Document the chosen strategy in `_component-notes.md` (e.g., "comp-hero base: enlarged headline typography + color-blocked CTA region"). This decision must happen BEFORE construction -- do not build the image variant first and then strip the image.
9. **Content area specification (section-level components):** For components whose canonical HTML contains a prose content region -- body paragraphs, long-form descriptions, or any area where the dev skill will render writer-provided markdown -- determine:
   - **proseClasses**: Tailwind prose classes for rendering markdown
   - **maxParagraphs**: Paragraph count threshold before overflow activates (e.g., 4 for service descriptions, 6 for about pages). Omit for components with no overflow concern.
   - **overflow**: Subsection treatment classes (wrapper background, container width, content typography) -- required when `maxParagraphs` is set
   - **overflowStrategies**: Ordered list of overflow strategies. Values: `"subsection"` (new visual block), `"accordion"` (collapsible regions), `"readmore"` (truncate + toggle). First entry is default. Omit to default to `["subsection"]`.
     Content-shape analysis: examine the component's expected content to determine which strategies are appropriate. Components receiving structured data (FAQ items, feature grids, category lists -- anything with repeated title+description units) should include `"accordion"` in `overflowStrategies`. Components receiving long-form prose should use `"subsection"` (default). Components with compact overflow may use `"readmore"`. Order strategies by preference -- first entry is the default the dev skill will use when no composition override is specified.
   Record as fields in the `contentArea` object for the component map (see Step 7). Same judgment pattern as `imageEligible`: atoms, navigation, form-elements, and purely structural components do not need this.

### Step 7: Build Component Map

Generate `_component-map.json` with:

```json
{
  "$schema": "component-map-v1",
  "components": {
    "comp-section-{root}": {
      "astroComponent": "",
      "status": "needs-creation",
      "source": "variant",
      "category": "[taxonomy-category]",
      "notes": "[any notes]",
      "imageVariant": "comp-section-{root}-image",
      "contentArea": {
        "proseClasses": "prose prose-lg max-w-3xl text-role-body prose-headings:text-role-heading prose-a:text-role-link",
        "overflow": {
          "wrapperClasses": "bg-surface-linen py-16",
          "containerClasses": "max-w-6xl mx-auto px-6",
          "contentClasses": "prose prose-lg max-w-3xl text-role-body"
        }
      }
    },
    "comp-section-{root}-image": {
      "astroComponent": "",
      "status": "needs-creation",
      "source": "variant",
      "category": "[taxonomy-category]",
      "imageVariantOf": "comp-section-{root}",
      "requiresImage": true,
      "imageTreatment": {
        "objectFit": "cover",
        "overlay": "rgba(0,0,0,0.3)",
        "filter": "none",
        "aspectRatio": "16/9",
        "cropGravity": "center"
      },
      "notes": "[any notes]"
    }
  }
}
```

The `source` field tracks component origin: `"variant"` for components extracted from the chosen variant HTML, `"content"` for components created from content shape analysis, `"ia"` for components required by IA navigation specification (dropdown/mega-menu hierarchy). The `imageVariant`, `imageVariantOf`, `requiresImage`, `imageTreatment`, and `contentArea` fields are optional. Only image-eligible sections include the image fields. Only section-level components that render writer markdown include `contentArea` -- see contracts.md for the full schema. The `overflow` sub-object within `contentArea` is also optional; include it when the component's content may overflow into a subsection. Non-eligible sections use the standard entry format without these fields.

### Step 7b: Build Page Composition Specs (Legacy -- Superseded by `design-create-compositions`)

> **Note:** For website blueprint flows, the authoritative source for page composition is the separate composition map JSON files produced by `design-create-compositions` (referenced via `composition_maps_path`). The `pageComposition` key below is retained for backward compatibility and standalone/direct-mode workflows where the full composition skill is not run.

Generate the `pageComposition` key as a sibling of `components` in `_component-map.json`:

```json
"pageComposition": {
  "[template-type]": {
    "bodyBackground": "base",
    "svgSymbols": ["leaf-1", "petal-cluster"],
    "globalDecorations": ["linen-texture-overlay"],
    "pages": ["homepage"],
    "sections": [
      { "component": "comp-hero-home-image", "background": "", "decorations": ["bg-blob-1"], "wrapper": null },
      { "component": "comp-section-services", "background": "linen", "decorations": [], "wrapper": null },
      { "component": "comp-section-about-preview", "background": { "component_owned": { "component": "comp-section-about-preview", "variant": "banded" } }, "decorations": ["leaf-accent-right"], "wrapper": null },
      { "component": "comp-cta-banner", "background": "forest", "decorations": [], "wrapper": null }
    ]
  }
}
```

**Composition generation rules:**
- **Homepage composition:** Extract directly from the variant HTML section order -- each `data-section` element becomes a `sections` entry, preserving the exact sequence from the variant. Background and decoration metadata come from the composition metadata captured in Step 4a.
- **Non-homepage compositions:** Derive from content shape analysis combined with the variant's aesthetic rhythm and decoration density from the variant vocabulary. Section order follows the content structure.
- **One entry per IA template type:** Every template type defined in the IA gets exactly one `pageComposition` entry.
- **`pages` array:** Lists all page slugs that use each template composition (e.g., `"service"` template may list `["plumbing", "electrical", "hvac"]`).

### Step 8: Add Content Specimen

Include Content Specimen section demonstrating all HTML elements that `md()` can produce.
- **Tier 1 (visible):** Real content preview -- h3 heading + body paragraphs with bold and links
- **Tier 2 (collapsed `<details>`):** Complete element reference -- h4, ul, ol, blockquote, table, hr, a, strong
- Covers all elements needed for downstream `contentAreaClasses` validation

### Step 9: Validate Output (BLOCKING)

Run through validation checklist before completing.

**Styling Gate (BLOCKING):**
Scan the generated `_component-library.html` for styling. Components must be styled by Tailwind utility classes or by the variant's carried CSS -- not scoped CSS.

1. Count Tailwind utility patterns in the library HTML (e.g., `class="..."` attributes containing utility-like tokens: `bg-`, `text-`, `p-`, `m-`, `flex`, `grid`, `gap-`, `font-`, `rounded-`, `border`, `shadow`, `hover:`, `md:`, `max-w-`, `min-h-`, `w-`, `h-`, `z-`, `transition`, `duration`, `opacity`, `translate`, `overflow`).
2. If utility count is **zero** and `_variant-code/` carries no styles: `HALT: STYLING_UNRESOLVED -- component library has neither Tailwind utilities nor carried variant CSS.`
3. If utility count is **low** (< 3 per component on average) and carried CSS is not the styling source: WARN and flag for manual review.

This gate prevents unstyled component libraries from passing into the dev-build-astro pipeline where they would create dual-source-of-truth drift.

**Section Band Gate (BLOCKING):**
Check that the `data-section` root is a direct child of each `comp-section-*` `comp-wrapper` ([Wrapper Rules](../../kit/contracts.md#wrapper-rules)). A band or wrap div outside the root is lost when dev-build-astro copies from the root (#842).

```
bun .claude/skills/design-create-components/scripts/verify-section-root-band.ts --library [output_path]/_component-library.html
```

- On any `SECTION_BAND_OUTSIDE_ROOT` line: `HALT: SECTION_BAND_OUTSIDE_ROOT: [component id] -- the band/wrap element sits outside the data-section root. Move the band inside the root, or merge the sections sharing the band into one section with two blocks, then re-run.`

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Components extracted, variant source, taxonomy breakdown
- **Deliverables Created**: Paths to component library files
- **Decisions**: Component categorization rationale, gap analysis results
- **Handoff Notes**: Developer instructions for Astro component creation

Return log path in Agent output: `Log: /.spec/workspaces/[workspace]/logs/design/components/[filename].md`

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries

## Output

```
[output_path]/
|-- _component-library.html    # Isolated comp-* components (authoritative)
|-- _component-map.json        # comp-* -> Astro mapping with status + category
\-- _component-notes.md        # Component decisions, taxonomy, handoff notes
```

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
