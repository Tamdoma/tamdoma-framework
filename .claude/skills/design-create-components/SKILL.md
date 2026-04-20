---
name: design-create-components
description: |
  Extracts reusable design component library from chosen mockup variant. Creates comp-* design component definitions as isolated blocks. Builds component map JSON with Astro mapping. Produces Atomic Design taxonomy categorized design components. Creates developer handoff component system for build.
version: "1.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: design
kit:
  quickref: kit/quickref.md
libraries:
  required: []
# PE2: Parallel Execution Flags
parallelizable: true
parallel_max: 5
parallel_reason: "Content shape extraction (prep round) is parallelizable; build and finalize are sequential"
unit_execution:
  # No per-unit spec files -- batch assignments and manifest live in output_path
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/compute-batch-assignments"
parallel_dimension: pages
output_structure: per-page
shared_inputs:
  - design_system_path
  - content_path
  - chosen_variant_path
unique_inputs:
  - batch_assignments_path
  - batch_id
parallel_notes: |
  Only the prep round (content-shape-extraction) is parallelizable.
  Build and finalize rounds are sequential and must not be batch-spawned.
# Input Manifest
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write component library deliverables"
    - key: chosen_variant_path
      type: path
      description: "Path to the selected variant HTML file"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: pages
      type: array
      description: "All page types to build components for"
  optional:
    - key: brand_assets_path
      type: path
      description: "Path to logo/images"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory (hero images, team portraits, location shots). When present, mapped sections use their image variant with real photos. Component library HTML uses repo-relative `src` paths (e.g., `/.spec/shared/business/media/photos/...`). These paths require HTTP serving from the project root for browser preview -- the orchestrator offers a preview server at the checkpoint."
    - key: ia_path
      type: path
      description: "Path to IA deliverable. When present and IA specifies dropdown/mega-menu navigation, component library must include navigation components capable of rendering the specified hierarchy."
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory. When present, _navigation-spec.json guides navigation component requirements."
    - key: subroutine
      type: string
      description: "Subroutine to execute (e.g., analysis/section-extraction)"
  variants:
    - when:
        subroutine: "batch/shape-extraction-batch"
      required:
        - key: batch_id
          type: number
          description: "Batch number (1-based) to process"
        - key: manifest_path
          type: path
          description: "Path to manifest.yaml for status tracking"
        - key: batch_assignments_path
          type: path
          description: "Path to _batch-assignments.yaml"
---

# Create Component Library

This skill guides creation of distinctive, production-grade component library definitions that avoid generic "AI slop" aesthetics. Implement real working component definitions with exceptional attention to aesthetic details and creative choices.

The user provides component library requirements: a chosen variant HTML file, design system tokens, and page content. They may include context about the purpose, audience, or technical constraints.

## Design Thinking

Before extracting components, understand the context and commit to preserving the variant's BOLD aesthetic direction:
- **Purpose**: What design vision does the chosen variant embody? What made the client pick THIS one?
- **Tone**: Identify the variant's aesthetic: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc. There are so many flavors to choose from. Use these for inspiration but preserve what is true to the variant's aesthetic direction.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Preserve the variant's clear conceptual direction and execute component extraction with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

Then implement working component definitions (HTML/CSS with Tailwind) that are:
- Production-grade and functional
- Visually striking and memorable
- Cohesive with a clear aesthetic point-of-view
- Meticulously refined in every detail

## Terminology

This skill produces **design components** -- HTML/CSS reference definitions in `_component-library.html` that show what each component looks like. These are distinct from **Astro components** -- `.astro` files with props, slots, and framework logic produced by `dev-build-astro`. The design component library is the authoritative visual reference; the Astro components are the implementation.

## Tailwind-Only Rule (CRITICAL)

All visual properties MUST be expressed as Tailwind utility classes in HTML `class` attributes. Components must NOT use `<style>` blocks for properties that Tailwind can express.

**Allowed in `<style>` blocks (ONLY these):**
- `::before` / `::after` pseudo-elements with `content` other than empty string
- `@keyframes` animations
- `:global()` selectors (for styling slotted/external content, JS-toggled states, markdown output)
- Parent-hover-child selectors that cross component boundaries (e.g., dropdown visibility on parent hover)

**Must be Tailwind utilities (NOT in `<style>`):**
- Spacing (padding, margin, gap)
- Typography (font-family, font-size, font-weight, letter-spacing, line-height, text-transform)
- Colors (background, text color, border color)
- Layout (display, flex, grid, position, z-index, overflow)
- Sizing (width, height, max-width, min-height)
- Borders (border-width, border-radius)
- Transitions and transforms (transition, hover transforms)
- Responsive variants (use `md:` prefix)

**Global stylesheet cascade rule (Tailwind v4):** When generating a global stylesheet (`app.css`), all custom global styles must be inside `@layer base/components/utilities`. Unlayered author styles silently defeat Tailwind utilities. See `dev-build-astro/libraries/tailwind-integration.md` Section CSS Cascade Layer Discipline.

**Arbitrary values:** Use `text-[1.375rem]`, `max-w-[780px]`, `p-[2.5rem]` when no standard utility matches.
**Opacity shortcuts:** Use `text-white/80` for `rgba(255,255,255,0.8)`.
**Design token references:** Use token names from `@theme` -- e.g., `bg-wine`, `text-gold`, `font-heading`.

**Required Tailwind Plugins:** Always load the pinned Tailwind v3 preview script tag `https://cdn.tailwindcss.com/3.4.17?plugins=typography` (preview/prototyping only -- production uses pinned local dependencies). The Content Specimen section is always present and requires `prose` styling. All `contentArea.proseClasses` specifications also depend on this plugin.

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics; unexpected, characterful font choices. Pair a distinctive display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.
- **Motion**: Use the tiered animation strategy: Tailwind CSS transitions (Tier 1, default), GSAP (Tier 2, for scroll pinning/timelines), or Motion.js (Tier 3, for spring physics). Only one JS library per page. Preserve the variant's animation tier choice. Focus on high-impact moments: one well-orchestrated page load with staggered reveals creates more delight than scattered micro-interactions.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, custom cursors, and grain overlays.

NEVER use generic AI-generated aesthetics like overused font families (Inter, Roboto, Arial, system fonts), cliched color schemes (particularly purple gradients on white backgrounds), predictable layouts and component patterns, and cookie-cutter design that lacks context-specific character.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics. NEVER converge on common choices (Space Grotesk, for example) across generations.

**Section Padding Ownership**: The `<section>` element owns all edge spacing (top, bottom, left, right) via `py-*`/`px-*` utilities. Child components inside a section contribute zero external padding -- they handle only internal content spacing. Section padding is part of the component's canonical definition in the library and must be included on the `<section>` wrapper in deliverables. If a component IS a section itself (e.g., full-bleed hero), it owns its own padding; components inside a section defer to the parent.

**IMPORTANT**: Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.

Remember: Claude is capable of extraordinary creative work. Don't hold back, show what can truly be created when thinking outside the box and committing fully to a distinctive vision.

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `prep/compute-batch-assignments` | Partition pages into batches, write `_batch-assignments.yaml` and initial manifest |
| `prep/content-shape-extraction` | Content shape extraction logic (internal -- invoked inline by batch subroutine) |
| `batch/shape-extraction-batch` | Process a batch of pages for content-shape-extraction (parallel via batch protocol) |
| `analysis/section-extraction` | Parse variant HTML to extract section inventory |
| `analysis/shape-merge` | Deduplicate shapes across pages into unified section inventory |
| `analysis/gap-analysis` | Cross-reference sections against component needs for all pages |
| `build/component-construction` | Build component library HTML and component map |
| `validation/visual-validation` | Browser-based visual validation of component library |

**Execution pattern:** Prep -> Build -> Finalize
- **Round 1 (prep + parallel):** `prep/compute-batch-assignments` -> `batch/shape-extraction-batch` (parallel -- one agent per batch via batch protocol)
- **Round 2 (sequential):** `analysis/section-extraction` -> `analysis/shape-merge` -> `analysis/gap-analysis` -> `build/component-construction`
- **Round 3 (sequential):** `validation/visual-validation`

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0, 0.5, and 0.7 in ## Process. Skipping causes silent data loss -- handoff inputs won't load and image variants will use placeholders instead of real project photos.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

## Purpose

Extracts and formalizes a component library from a client-chosen mockup variant. After the client picks their preferred variant from the mockup skill's output, this skill isolates every reusable component, categorizes them using Atomic Design taxonomy, and produces the authoritative component definitions that `dev-build-astro` consumes. The component library is the single source of truth for component internal structure.

## When This Skill Is Used

Orchestrator spawns design-agent with this skill when:
- Client has chosen a variant from the mockup skill's output
- Component library extraction is needed before development
- Developer handoff requires formalized component definitions
- Component taxonomy and mapping are needed for Astro build

## Input

What this skill needs (RESOLVED BY ORCHESTRATOR):

### Handoff JSON (CC2.x Pattern)

This skill receives all inputs via a handoff JSON file passed as `$ARGUMENTS`.

**BLOCKING: Read Handoff First**
```
1. Read handoff JSON from path: $ARGUMENTS
2. Validate: schema must be "handoff-v1"
3. Extract inputs from handoff.inputs.*
4. Extract output paths from handoff.outputs.*
5. HALT if $ARGUMENTS is empty or handoff is invalid
```

**Required:**
- `chosen_variant_path`: Path to the selected variant HTML file
- `design_system_path`: Path to design system with `tokens.yaml`
- `content_path`: Path to content deliverable directory (manifest.yaml + page files). Skill reads content directly from this path.
- `pages`: Array of all page types to build components for
- `output_path`: Where to write component library deliverables

**Optional (null if not provided):**
- `brand_assets_path`: Path to logo/images

**Note:** This skill receives resolved inputs. It does NOT:
- Detect operating mode (blueprint vs direct)
- Check if paths exist (orchestrator verified)
- Ask user for preferences (orchestrator already gathered)

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

## Process

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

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

When `media_path` is provided (non-null), build a photo inventory:
1. Glob `media_path` for image files (`*.jpg`, `*.jpeg`, `*.png`, `*.webp`, `*.avif`)
2. Read README.md from `media_path` for best-for mappings (if exists)
3. For unmapped component sections, invoke `discovery/semantic-search`:
   Run a scoped keyword query like `"<section-topic> photos"` against `media_path`
4. Map photos to component sections. Sections with mapped photos will use their image variant (`comp-section-{root}-image` or `comp-{root}-image`); unmapped sections use their base variant design.

**Image path format:** All `<img>` `src` attributes must use repo-relative paths starting from the project root (e.g., `/.spec/shared/business/media/photos/team/photo.jpg`), not absolute filesystem paths. These repo-relative paths resolve correctly when served over HTTP from the project root. They will 404 under `file:///` -- this is expected and handled by the orchestrator's checkpoint preview server.

When `media_path` is null or missing, skip this step entirely.

### Step 1: Input Validation (BLOCKING)

Before proceeding, verify ALL required inputs:

- [ ] Chosen variant HTML: [path or MISSING]
- [ ] Design system/tokens: [path or MISSING]
- [ ] Content: [object or MISSING]
- [ ] Pages array: [value or MISSING]

If ANY required input is MISSING:
1. DO NOT proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [list of missing]"
3. Orchestrator will gather inputs and re-spawn

### Step 2: Read Chosen Variant

Read the chosen variant HTML file and extract:
- The complete aesthetic direction (spacing, shadows, border radius, animations, layout patterns)
- All section structures and their HTML markup
- Tailwind config with design tokens
- Animation patterns used (per tier: CSS/GSAP/Motion.js)
- Font choices and typography treatment

### Step 3: Read Design Tokens

Read `tokens.yaml` from `design_system_path` and load:
- Brand colors (primary, secondary, accent + full scales)
- Surface colors (base, card, elevated)
- Typography colors (primary, secondary, muted, inverse)
- Semantic colors (success, warning, error, info)
- Font families (heading, body, mono)
- Google Fonts URL
- Accessibility settings (contrast ratios, focus ring, touch targets, reduced motion)

### Step 4: Content-Driven Section Inventory

Build a complete section inventory from **two** sources: the chosen variant and the written content.

**Step 4a -- Variant-Extracted Sections:**
Parse the variant HTML to extract every reusable section:
- Identify all top-level sections with `data-section` attributes
- Map section names to their functional types (hero, content, cards, cta, footer, etc.)
- Each entry gets `source: variant`
- For each section, also capture composition metadata: background class from parent/adjacent elements, decorative elements (SVGs, overlays) adjacent to the section, and wrapper pattern if any (grid, carousel, etc.)

**Step 4b -- Content Shape Extraction (parallel via batch protocol):**
Execute `prep/compute-batch-assignments` to partition pages into batches, then spawn `batch/shape-extraction-batch` agents (one per batch) to process pages in parallel. Each batch agent executes `prep/content-shape-extraction` logic inline for its assigned pages:
- Read each written page markdown
- Identify content shapes by semantic purpose -- both structural patterns (heading-plus-prose, FAQ, numbered-steps) AND domain-specific content types (pricing-table, credentials-list, team-profile-grid, treatment-options)
- Name shapes by what the content IS, not just its layout structure (e.g., `pricing-table` not `comparison-table` when the content is pricing)
- Produce per-page shape manifests with one representative sample per shape

> **Note:** `prep/content-shape-extraction` is internal logic executed inline by batch agents -- it must NOT be spawned directly as an orchestrator entry point. The enforced flow is: `prep/compute-batch-assignments` -> `batch/shape-extraction-batch` (parallel).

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

### Step 5: Gap Analysis

Cross-reference section inventory against all pages in `pages` array:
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

For each component identified in the gap analysis:

1. **Create wrapper:** `<div id="comp-section-{root}" class="comp-wrapper">` (or `comp-block-{root}` for blocks, `comp-{root}` for standalone)
2. **Apply taxonomy category** as section grouping
3. **Build semantic HTML** preserving the variant's aesthetic -- **Section padding exception:** edge rhythm utilities (`py-*`, `pt-*`, `pb-*`, `px-*`, `pl-*`, `pr-*`) must live on the `<section>` wrapper, not on child content elements. Preserve all other markup verbatim.
4. **Apply Tailwind classes** using design system tokens
5. **Add interaction states** (hover, focus, transitions)
6. **Use real content** from `content` object (never lorem ipsum)
7. **Subsection variant rule:** When creating OverflowContent or any subsection component, its `variant` (background) must differ from the parent section's background. Use a transitional color one step away on the palette (e.g., warm gold parent -> beige subsection, beige parent -> offwhite subsection). A subsection sharing the same background as its parent produces an undifferentiated blob -- this is a violation.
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
        "proseClasses": "prose prose-lg max-w-3xl text-navy/80 prose-headings:text-navy prose-a:text-primary",
        "overflow": {
          "wrapperClasses": "bg-beige py-16",
          "containerClasses": "max-w-6xl mx-auto px-6",
          "contentClasses": "prose prose-lg max-w-3xl text-navy/80"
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
    "bodyBackground": "bg-white",
    "svgSymbols": ["leaf-1", "petal-cluster"],
    "globalDecorations": ["linen-texture-overlay"],
    "pages": ["homepage"],
    "sections": [
      { "component": "comp-hero-home-image", "background": "", "decorations": ["bg-blob-1"], "wrapper": null },
      { "component": "comp-section-services", "background": "bg-beige", "decorations": [], "wrapper": null },
      { "component": "comp-section-about-preview", "background": "", "decorations": ["leaf-accent-right"], "wrapper": null },
      { "component": "comp-cta-banner", "background": "bg-primary", "decorations": [], "wrapper": null }
    ]
  }
}
```

**Composition generation rules:**
- **Homepage composition:** Extract directly from the variant HTML section order -- each `data-section` element becomes a `sections` entry, preserving the exact sequence from the variant. Background and decoration metadata come from the composition metadata captured in Step 4a.
- **Non-homepage compositions:** Derive from content shape analysis combined with the variant's aesthetic rhythm. Use the alternating background pattern from the variant (e.g., white -> beige -> white) and decoration density from the variant vocabulary. Section order follows the content structure.
- **One entry per IA template type:** Every template type defined in the IA gets exactly one `pageComposition` entry.
- **`pages` array:** Lists all page slugs that use each template composition (e.g., `"service"` template may list `["plumbing", "electrical", "hvac"]`).

### Step 8: Add Content Specimen

Include Content Specimen section demonstrating all HTML elements that `md()` can produce:
- **Tier 1 (visible):** Real content preview -- h3 heading + body paragraphs with bold and links
- **Tier 2 (collapsed `<details>`):** Complete element reference -- h4, ul, ol, blockquote, table, hr, a, strong
- Covers all elements needed for downstream `contentAreaClasses` validation

### Step 9: Validate Output (BLOCKING)

Run through validation checklist before completing.

**Tailwind Utility Gate (BLOCKING):**
Scan the generated `_component-library.html` for Tailwind utility class usage. Components must use Tailwind utility classes for styling -- not scoped CSS.

1. Count Tailwind utility patterns in the library HTML (e.g., `class="..."` attributes containing utility-like tokens: `bg-`, `text-`, `p-`, `m-`, `flex`, `grid`, `gap-`, `font-`, `rounded-`, `border-`, `shadow-`, `hover:`, `md:`, `max-w-`, `min-h-`, `w-`, `h-`, `z-`, `transition-`, `duration-`, `opacity-`, `translate-`, `overflow-`).
2. If utility count is **zero**: `HALT: TAILWIND_GATE_FAILED -- component library contains no Tailwind utility classes. Components must express visual properties as Tailwind utilities, not scoped CSS.`
3. If utility count is **low** (< 3 per component on average): WARN and flag for manual review.

This gate prevents non-Tailwind component libraries from passing into the dev-build-astro pipeline where they would create dual-source-of-truth drift.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Components extracted, variant source, taxonomy breakdown
- **Deliverables Created**: Paths to component library files
- **Decisions**: Component categorization rationale, gap analysis results
- **Handoff Notes**: Developer instructions for Astro component creation

Return log path in Task output: `Log: /.spec/workspaces/[workspace]/logs/design/components/[filename].md`

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Deliverable Location

Write to `output_path` provided by orchestrator.

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/design/components/[YYYY-MM-DD]-[project].md`

### Structure

```
[output_path]/
|-- _component-library.html    # Isolated comp-* components (authoritative)
|-- _component-map.json        # comp-* -> Astro mapping with status + category
\-- _component-notes.md        # Component decisions, taxonomy, handoff notes
```

## Component Taxonomy (Framework Standard)

The component library uses a **10-category taxonomy** based on Atomic Design principles. This taxonomy applies to all projects and is the enforceable contract for component categorization.

Categories are ordered from smallest/simplest to largest/most complex. Every component must belong to exactly one category.

| # | Category | Slug | Description |
|---|----------|------|-------------|
| 1 | Atoms | `atoms` | Smallest indivisible elements (buttons, labels, badges, icons, dividers) |
| 2 | Content Blocks | `content-blocks` | Small compositions of 2-4 atoms forming a semantic unit (section headers, stat items, breadcrumbs) |
| 3 | Form Elements | `form-elements` | Input-related components (form fields, textareas, selects, checkboxes, search bars) |
| 4 | Cards | `cards` | Self-contained content units with a visual boundary (team cards, service cards, testimonials, FAQ items) |
| 5 | Heroes & Banners | `heroes-banners` | Full-width page sections at 1440px+ (heroes, CTA banners, feature banners) |
| 6 | Navigation | `navigation` | Global wayfinding -- menus shown as standalone components (nav bar, dropdowns, mega menus, footer) |
| 7 | Feedback | `feedback` | Status communication components (alerts, modals, spinners, progress bars, empty states) |
| 8 | Data Display | `data-display` | Structured/tabular data presentation (tables, comparison grids, pricing tables, timelines) |
| 9 | Layout | `layout` | Structural spatial organization components (section wrappers, grid containers, split layouts) |
| 10 | Overlays | `overlays` | Components floating above main content (modals, drawers, tooltips, popovers, cookie banners) |

### Allowed Category Values

The `category` field in `_component-map.json` must be one of:
```
atoms, content-blocks, form-elements, cards, heroes-banners, navigation, feedback, data-display, layout, overlays
```

### Category Assignment Rules

1. **One category per component** -- if it could fit two, pick the more specific one
2. **Cards vs Content Blocks** -- if it has a visual boundary (border, bg, shadow), it's a Card
3. **Heroes vs Cards** -- if it's full-width (1440px+), it's a Hero
4. **Form Elements vs Content Blocks** -- if it wraps an input element, it's a Form Element
5. **Navigation vs Layout** -- if it contains links/wayfinding, it's Navigation
6. **Overlays vs Feedback** -- if it floats above content, it's an Overlay; if inline, it's Feedback

### HTML File Section Order

Components in library files must follow this section order:
```html
<body>
  <!-- 1. Atoms -->
  <!-- 2. Content Blocks -->
  <!-- 3. Form Elements -->
  <!-- 4. Cards -->
  <!-- 5. Heroes & Banners -->
  <!-- 6. Navigation -->
  <!-- 7. Feedback -->
  <!-- 8. Data Display -->
  <!-- 9. Layout -->
  <!-- 10. Overlays -->
  <!-- 11. Content Specimen (md() element reference) -->
</body>
```

Not all projects will have components in every category. Empty categories are omitted.

**Key principle:** Navigation menus (dropdowns, mega menus, mobile drawers) are shown as **standalone components**, not attached to the nav bar. This makes each independently referenceable by developer skills.

## Naming Convention

Components use a prefix that identifies their role in the container + block pattern. The root name is the shape type from content-shape-extraction -- this root never changes across pipeline stages.

| Type | Design ID | Astro File | data-section |
|---|---|---|---|
| Standalone | `comp-{root}` | `{PascalRoot}.astro` | `{root}` |
| Section container | `comp-section-{root}` | `Section{PascalRoot}.astro` | `{root}` |
| Block | `comp-block-{root}` | `Block{PascalRoot}.astro` | `{root}` |

Image variants append `-image` to the design ID:
`comp-section-{root}-image` -> `Section{PascalRoot}Image.astro`

Blocks do NOT have separate `-image` variants. They receive an optional `image` prop from the section container.

An agent at any pipeline stage can derive all other names from the root. No lookup table is needed.

| Library HTML | Astro Component |
|-------------|----------------|
| `id="comp-section-hero"` | `data-section="hero"` |
| `id="comp-block-team-card"` | `data-section="team-card"` |
| `id="comp-cta-banner"` | `data-section="cta-banner"` |

The `comp-section-`, `comp-block-`, or `comp-` prefix is stripped (in that specificity order) when mapping to `data-section`. This naming convention is enforced by `verify-mockup-fidelity.js`.

## Pre-Write Size Check

**Before writing deliverable content**, estimate output size:

| Content Type | Tokens Each |
|--------------|-------------|
| Component library HTML | ~3000-5000 |
| Component map JSON | ~500 |
| Component notes | ~500 |

| Deliverable Size | Action |
|------------------|--------|
| < 25K tokens | Write all files in single response |
| 25-30K tokens | Write _component-library.html first, then rest |
| > 30K tokens | Use batched delivery |

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/design/components/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Input Validation
- [ ] Chosen variant path verified (file exists)
- [ ] Design system tokens loaded successfully
- [ ] Content path verified (manifest.yaml + page files exist)
- [ ] Pages array is non-empty

### Component Library (`_component-library.html`)
- [ ] Contains every reusable component rendered in isolation with a `comp-*` ID wrapper
- [ ] Each component wrapper includes a visible label and the component's canonical markup
- [ ] Design tokens are applied consistently (same stylesheet/context as variant)
- [ ] `_component-library.html` is the authoritative reference for component internal structure
- [ ] Content Specimen section included
- [ ] Specimen uses two-tier `<details>/<summary>` progressive disclosure layout
- [ ] Components ordered by taxonomy category (Atoms -> Overlays -> Specimen)

### Component Map (`_component-map.json`)
- [ ] Co-located with `_component-library.html` in output folder
- [ ] Schema: `{ "$schema": "component-map-v1", "components": { ... } }`
- [ ] Every `comp-*` ID in library has a corresponding entry
- [ ] Status values are one of: `matched`, `inline`, `needs-creation`
- [ ] `source` values are one of: `variant`, `content`, `ia` (tracks component origin through pipeline)
- [ ] `category` values are from the 10 allowed taxonomy values
- [ ] Unknown or missing `category` values are rejected
- [ ] Optional image fields valid when present: `imageVariant`, `imageVariantOf`, `requiresImage`, `imageTreatment`
- [ ] Section-level components that render writer markdown have `contentArea` field with `proseClasses`
- [ ] `contentArea.overflow` (when present) includes `wrapperClasses`, `containerClasses`, `contentClasses`
- [ ] `pageComposition` present with one entry per IA template type (legacy; superseded by `design-create-compositions` in blueprint flows)
- [ ] Homepage composition matches variant HTML section order
- [ ] All `comp-*` references in `pageComposition.sections` exist in `components` map
- [ ] All page slugs covered by at least one template's `pages` array

### Image Variants -- Independence Test (when image-eligible sections exist)
- [ ] Image-eligible sections have both base (`comp-section-{root}` or `comp-{root}`) and image (`comp-section-{root}-image` or `comp-{root}-image`) versions in library
- [ ] Independence Test (BOTH directions): Base and image variants have structurally different HTML -- different grid/flex arrangement, different element count or composition, different visual weight distribution. Neither is a copy of the other with a single element swapped.
- [ ] Base variants look intentionally complete without imagery -- no empty image wells, no gradient rectangles in image-shaped holes
- [ ] Image variants have the photograph as structurally integral -- removing the image would break the layout
- [ ] Image variant entries include `imageTreatment` metadata with `objectFit`, `aspectRatio` at minimum
- [ ] Base and image variant cross-reference each other via `imageVariant`/`imageVariantOf` fields
- [ ] Tailwind Utility Gate runs on both versions independently

### Photo Integration (when `media_path` provided)
- [ ] Photo inventory built (Glob + README + keyword-search gap-fill)
- [ ] Mapped photos use real `<img>` tags with meaningful `alt` text
- [ ] Unmapped sections use their base variant design (no image wells); only mapped sections use image variant

### Tailwind-Only Compliance
- [ ] All components use Tailwind utility classes for spacing, typography, colors, layout, transitions
- [ ] No `<style>` blocks contain properties expressible as Tailwind utilities
- [ ] `<style>` blocks (if present) contain ONLY: `:global()`, `::before`/`::after`, `@keyframes`, or cross-boundary hover selectors
- [ ] Arbitrary values used where no standard utility matches (e.g., `text-[1.375rem]`)

### Subsection Compliance
- [ ] OverflowContent variant differs from parent section background (no same-background subsections)
- [ ] Parent section decorative boundaries (bottom rules/bars) are not hidden when subsection follows

### Content Completeness
- [ ] Real content used (no lorem ipsum or placeholder text)
- [ ] Copy is verbatim from content files at `content_path` (no paraphrasing)
- [ ] Paragraph census: for each section-level component, rendered paragraph count >= source content section paragraph count (zero dropped paragraphs).
- [ ] All components have appropriate interaction states (hover, focus, transitions)
- [ ] Layout variety rules satisfied in homepage tab
- [ ] Design tokens applied consistently across all components

### Content Shape Coverage Gate (BLOCKING)
- [ ] Every content shape in `_section-inventory.yaml` has a corresponding `comp-*` class in the component library
- [ ] If any content shape has no matching component: **HALT** with an explicit list of missing components -- do NOT silently skip content-originated sections
- [ ] All content-originated components have `source: content` in `_component-map.json`
- [ ] All variant-extracted components have `source: variant` in `_component-map.json`
- [ ] All IA navigation-originated components have `source: ia` in `_component-map.json`

### IA Navigation Coverage Gate (BLOCKING -- when `_navigation-spec.json` or `ia_path` provided)
- [ ] Every `(dropdown)` annotation in IA navigation has a corresponding `comp-dropdown-*` or `comp-mega-menu-*` in the library
- [ ] Dropdown/mega-menu components are standalone (not embedded in `comp-header`)
- [ ] Mobile menu component includes expandable sub-navigation for dropdown items
- [ ] If any IA-specified dropdown/mega-menu has no matching component: **HALT** with `NAV_COVERAGE_FAILED`

## Quality Criteria

**Good component libraries:**
- Every component is isolated and self-contained
- Taxonomy categories are accurately assigned
- Component map enables seamless Astro development handoff
- Variant's aesthetic direction is faithfully preserved in every component
- Content Specimen covers all downstream element needs

**Bad component libraries:**
- Components that depend on external context to render
- Incorrect taxonomy categorization
- Missing components that appear in the variant
- Lost aesthetic details from the original variant
- Placeholder or generic content

## Handoff Requirements

The developer (dev-agent) needs:
- Path to `_component-library.html` (authoritative component definitions)
- Path to `_component-map.json` (comp-* -> Astro mapping)
- Design system tokens (for Tailwind config)
- Component notes with taxonomy rationale
- Authority rule: when page mockup and component library disagree, the library wins

