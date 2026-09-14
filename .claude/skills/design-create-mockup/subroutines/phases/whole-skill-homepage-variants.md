---
name: phases/whole-skill-homepage-variants
parent_skill: design-create-mockup
version: "1.0.0"
description: |
  Execute the full homepage variant exploration path when Direct Mode selects
  the variant flow. This bundles prep, build, finalization, and validation
  inline without sibling dispatch.
inputs:
  required:
  - key: pages
    type: array
    description: 'Array of page types to create variants for (initially: [''homepage''])'
  - key: content_path
    type: path
    description: Path to content deliverable directory (manifest.yaml + page files)
  - key: output_path
    type: path
    description: Where to write variant mockups
  - key: design_system_path
    type: path
    description: Path to design system with tokens.yaml
  optional:
  - key: ia_path
    type: path
    description: Path to IA deliverable (for navigation structure)
  - key: brand_assets_path
    type: path
    description: Path to logo/images
  - key: asset_map
    type: object
    description: 'Per-section asset metadata: dimensions, aspect ratios, prominence, design notes. When present, enforces content-first layout decisions.'
  - key: media_path
    type: path
    description: Path to user-provided photos directory. When present, variants use real photos and photo treatment decisions are documented in _photo-treatments.yaml.
  - key: variant_styles
    type: array
    items_type: string
    description: Specific DNA named styles to explore
  - key: component_library_path
    type: path
    description: Path to component library directory (page-mockups mode)
  - key: chosen_variant_path
    type: path
    description: Path to client-chosen variant HTML (page-mockups mode -- locked aesthetic source)
  - key: composition_maps_path
    type: path
    description: Path to composition maps directory (page-mockups mode -- required for section mapping)
  - key: annotations_path
    type: path
    description: Path to the pulled Lens annotation snapshot JSON (mockup-refine mode). On round N re-entry, chosen_variant_path names the prior final.html.
  - key: reference_site_path
    type: path
    description: Path to the built reference site (src/components plus dist or rendered output); never a static mockup when a built site exists
  - key: reference_url
    type: string
    description: Live URL of the reference site; alternative to reference_site_path
  - key: business_data_path
    type: path
    description: Path to /.spec/shared/business/ for domain knowledge discovery.
  one_of:
  - mode: exactly_one
    keys:
    - reference_site_path
    - reference_url
    description: 'Provide exactly one reference site source: reference_site_path OR reference_url'
outputs:
  - key: variant_files
    type: path
    description: "variant-NN-[style-name].html files"
  - key: execution_log
    type: path
    description: "Execution log written to handoff output path"
---

# Subroutine: phases/whole-skill-homepage-variants

## Purpose

Run the full Homepage Variant Exploration path when `chosen_variant_path` and `composition_maps_path` are both absent. This is a leaf-static executable subroutine. It does not declare a selected-target array and does not invoke sibling subroutines through Agent.

## Bundled Phase Order

Documentation only; execute the process below inline.

1. Load handoff and validate inputs.
2. Load all design tokens.
3. Research industry trends.
4. Select three diverse Design DNA combinations.
5. Build variant HTML files.
6. Write notes and optional photo treatments.
7. Validate outputs and write the execution log.

## Process

### Step 0: Load Handoff (BLOCKING)

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 0.5: User Data & Media Discovery -- *Required so mockup variants use real project photos instead of placeholders*

If the handoff includes `media_path` (non-null):
1. Glob `media_path` for image files (`*.jpg`, `*.jpeg`, `*.png`, `*.webp`, `*.avif`)
2. Read README.md from `media_path` for best-for mappings (if exists)
3. Build a photo inventory mapping available images to section types

If the handoff includes `business_data_path` (non-null):
1. Discover relevant user data per `/.claude/skills/_shared/business-data-discovery.md`
   **Data categories for this skill:** brand voice, visual preferences, photography style

Skip if neither path-based input is present.

### Step 1: Input Validation (BLOCKING)

Verify ALL required inputs:
- [ ] Design system path: [path or MISSING]
- [ ] Pages array: [value or MISSING]
- [ ] Content path: [path or MISSING]
- [ ] Output path: [path or MISSING]

If ANY required input is MISSING:
1. Do not proceed with invented data
2. Return immediately: "HALT: MISSING_INPUT: [list of missing]"

### Step 2: Load Design Tokens (ALL of them)

Read `tokens.yaml` from `design_system_path` and inject **ALL** token values:
- Brand colors (primary, secondary, accent -- full 50-950 scales)
- Neutral scale (full 50-950)
- Semantic colors (success, warning, error, info -- light/DEFAULT/dark)
- Surface colors (base, card, elevated)
- Typography colors (primary, secondary, muted, inverse)
- Border colors (default, subtle)
- Font families (heading, body, mono)
- Google Fonts URL
- Accessibility settings (contrast, focus, touch target, reduced motion)

Extract `business_type` from `meta.business_type` for industry research.

Inject every received token into the Tailwind config. Do not hardcode a subset.

### Step 3: Research Industry Trends

**Mandatory WebSearch** using extracted `business_type`:
- Query 1: `"[business_type] website design trends 2025"`
- Query 2: `"[business_type] website examples modern"`
- Document 3-5 applicable trends in `_mockup-notes.md`

### Step 4: Industry-First DNA Selection

Using `libraries/design-dna.md`:

1. **Consult the Industry Fit Guide** (12-industry table) for `business_type`
2. **Consult the "Styles to Avoid" table** to filter out bad combinations
3. **Use the Compatibility Matrix** for internal coherence
4. **Select 3 diverse DNA dimension combinations**, weighted by industry fit:
   - **1 variant:** Industry-recommended aesthetic (high fit score)
   - **1 variant:** Adjacent/unexpected aesthetic (moderate fit, creative risk)
   - **1 variant:** Deliberately unconventional (low fit but bold -- the "what if?" option)

5. **Diversity constraint:** No two variants share the same Layout + Depth + Typography combination

### Step 4.5: Map Reference Sections (BLOCKING)

The handoff carries exactly one of `reference_site_path` or `reference_url` (enforced by `one_of`).

1. Resolve the reference source from `reference_site_path` or `reference_url` in the handoff.
2. Apply `kit/contracts.md` → "Reference Section Mapping" before writing any HTML.
3. Record each unmapped reference section as an `UNMAPPED_REFERENCE_SECTION: [name]` finding — never silently drop it.

### Step 5: Build Each Variant

For each variant (using `kit/pattern-mockup-template.html` as base):

1. **Commit to a bold aesthetic direction** per the DNA combination
2. **Make creative decisions** for this variant: spacing, shadows, border radius, animations, font size scale, layout structure -- these are NOT in tokens, they're per-variant creative choices
3. **Build complete homepage HTML** (Tailwind CDN + animation tier per DNA motion sub-type)
4. **Use real content** from `content_path` (never lorem ipsum)
5. **Analyze content density per section** -- do not map content sections 1:1 to visual sections. Split when a section has 3+ paragraphs, 4+ parallel items with supporting copy, or mixes unrelated concepts. Preserve parent heading as H2 anchor, use sub-sections. Signal grouping with shared background banding. One focal point per visual section.
6. **Content-first asset analysis** (when `asset_map` is present) -- before designing any section, read its `asset_map` entry for dimensions, aspect ratios, prominence, and `design_note`. Design containers around the specific assets, not templates. Every `prominence: "primary"` asset must have dominant visual placement. Portrait assets must render in portrait containers. Screenshot/proof assets must display as authentic images, not styled counters.
7. **Apply ALL brand colors** from tokens into Tailwind config
8. **WebSearch for industry trends** specific to this aesthetic direction
9. **Responsive layout** (mobile-first, 44px touch targets)
10. **Reduced-motion fallbacks** (from accessibility tokens)
11. **Navigation** from `ia_path` or derive from pages
12. **Animations (per tier):** Hero fade-in, scroll reveals, hover states -- use tier from `animation-strategy.md`

### Step 6: Create Variant Notes

Write `_variant-notes.md` with comparison table:

```markdown
## Variant Comparison

| Variant | DNA Style | Layout | Depth | Color | Typography | Rationale |
|---------|-----------|--------|-------|-------|------------|-----------|
| 01 | Neo-Brutalism | Anti-Grid | Flat | High Contrast | Display | Industry-recommended bold direction |
| 02 | Quiet Luxury | Editorial | Light Skeu | Muted | High-Contrast Serif | Premium positioning for [business] |
| ...
```

Include for each variant:
- DNA dimension choices across all 9 dimensions
- Industry fit score (high/moderate/low)
- Variant category (industry-recommended / adjacent / unconventional)
- Key creative decisions (spacing system, shadow approach, animation style)

### Step 7: Create Mockup Notes

Write `_mockup-notes.md` with:
- Design source (tokens.yaml path)
- All tokens consumed (confirmation that ALL were injected)
- Industry trends applied (table with Trend, Source, How Applied)
- Per-variant creative decisions
- Deployment instructions (Cloudflare Pages)
- Handoff Notes

### Step 8: Validate Output

Run through validation checklist before completing.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Variant count, business type, design source
- **Deliverables Created**: Paths to all variant HTML files
- **Decisions**: DNA selection rationale, industry research applied
- **Handoff Notes**: Instructions for client variant selection

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

## Output

### Deliverable Location

Write to `output_path` provided by orchestrator.

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/design/mockup/[YYYY-MM-DD]-[project].md`

### Structure

```
[output_path]/
|-- variant-01-[style-name].html
|-- variant-02-[style-name].html
|-- variant-03-[style-name].html
|-- _variant-notes.md          # Comparison table: variant x DNA x rationale
|-- _mockup-notes.md           # Design source, trends applied, deployment notes
\-- _photo-treatments.yaml     # Per-section photo treatment decisions (when media_path present)
```

**Note:** Design component library outputs (`_component-library.html`, `_component-map.json`) are NO LONGER produced by this skill. They are produced by `design-create-components` after the client chooses a variant.

## Validation Checklist

Before completing, verify:

### Input Validation
- [ ] Design system path verified (tokens.yaml exists)
- [ ] All tokens loaded and injected into Tailwind config
- [ ] `business_type` extracted from tokens metadata
- [ ] Content path verified (manifest.yaml + page files exist)

### Variant Generation
- [ ] 3 variants generated
- [ ] Each variant uses a distinct DNA dimension combination
- [ ] No two variants share Layout + Depth + Typography combination
- [ ] Distribution: 1 industry-recommended, 1 adjacent, 1 unconventional
- [ ] Each variant includes `variant_style` and `variant_dna_dimensions` metadata

### Industry Research
- [ ] WebSearch performed for "[business_type] website design trends"
- [ ] WebSearch performed for "[business_type] website examples"
- [ ] 3-5 applicable trends documented in _mockup-notes.md

### Per-Variant Validation
- [ ] ALL tokens from tokens.yaml injected into Tailwind config (not just colors)
- [ ] Bold aesthetic direction committed to (not generic)
- [ ] Creative decisions documented (spacing, shadows, radius, animations)
- [ ] Responsive layout (test at 375px, 768px, 1024px, 1440px)
- [ ] Animations (per tier): hero fade-in, scroll reveals, hover states
- [ ] Real content used (no lorem ipsum)
- [ ] Copy is verbatim from content files at `content_path` (no paraphrasing)
- [ ] Paragraph census (advisory): for early detection only, aggregate rendered paragraph count >= source paragraph count. Authoritative content-completeness enforcement is `test-verify/verify/mockup-content-coverage`.
- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing
- [ ] No visual section is overloaded (dense content split into sub-sections with shared background banding)
- [ ] Every `<header>`, `<section>`, `<footer>` has `data-section` attribute
- [ ] Google Fonts import from tokens
- [ ] Reduced-motion CSS from accessibility tokens
- [ ] Mobile navigation (hamburger) works
- [ ] Touch targets minimum 44px
- [ ] Content-first layout when `asset_map` present: sections reference their mapped assets, `prominence: "primary"` assets have dominant placement, portrait assets in portrait containers, proof screenshots shown as authentic images

### Notes Files
- [ ] `_variant-notes.md` with comparison table (variant x DNA x rationale)
- [ ] `_mockup-notes.md` with design source, trends, deployment instructions
- [ ] Handoff Notes section included

### Photo Treatment Deliverable (when `media_path` present)
- [ ] `_photo-treatments.yaml` written with per-section treatment decisions
- [ ] Each photo-bearing section documents: `objectFit`, `overlay`, `filter`, `aspectRatio`, `cropGravity`
- [ ] Treatments are consistent with design system `photo_treatment` tokens (when available) -- overrides documented

### Photo Path Resolution (when `media_path` present)
- [ ] Every `<img src>` uses a correct relative path from the HTML file's directory to the photo file
- [ ] Relative path computed by: finding the longest common directory prefix of `output_path` and `media_path`, using one `../` per remaining `output_path` segment after that prefix, then appending the remaining `media_path` segments. Example: `output_path` = `.spec/workspaces/[workspace]/deliverables/design/mockups/acme/`, `media_path` = `.spec/shared/business/media/photos/` -> common prefix `.spec/` -> 4 `../` segments -> `../../../../shared/business/media/photos/[file]`
- [ ] No `<img src>` traverses past the output depth and then re-enters `.spec/shared/business/` (e.g., `../../../../../shared/business/...` is wrong when the output path only needs 4 `../` segments)
- [ ] Containment check: resolving each `<img src>` from the HTML file's directory produces a path that falls under `media_path` (not outside it, not under a sibling directory)

## Quality Criteria

**Good variant sets:**
- Each variant is visually distinct and memorable
- Industry research drives aesthetic choices
- Bold creative decisions (not safe/generic)
- Consistent brand colors across all variants
- Responsive and accessible
- Self-contained (open in browser, just works)

**Bad variant sets:**
- Variants that look similar to each other
- Generic aesthetics not informed by industry
- Lorem ipsum or placeholder text
- Broken responsive layouts
- Missing reduced-motion support
- Tokens partially applied (only using colors, ignoring typography)

## Return

```
DONE
Log: [handoff.outputs.log_path]
```
