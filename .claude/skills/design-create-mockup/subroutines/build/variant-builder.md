---
name: variant-builder
parent_skill: design-create-mockup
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
  - key: assignments_path
    type: path
    description: Path to page/variant assignments file.
  - key: master_handoff_path
    type: path
    description: Path to the master handoff JSON.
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
  one_of:
  - mode: exactly_one
    keys:
    - reference_site_path
    - reference_url
    description: 'Provide exactly one reference site source: reference_site_path OR reference_url'
---

# Subroutine: build/variant-builder

## Purpose

Build ONE complete variant HTML mockup from a pre-computed DNA assignment. Each build agent operates in isolation -- it reads only its own variant assignment from `_variant-assignments.yaml` and produces a single `variant-NN-[style-name].html` file. This prevents context pollution between variants and preserves creative diversity.

## When to Use

Invoke during the build phase of the three-phase parallel flow. The orchestrator spawns up to `parallel_max` (5) build agents concurrently, each with a per-variant handoff containing `variant_number` and `assignments_path`.

---

> **Isolation rule:** This agent reads only its own variant assignment from `_variant-assignments.yaml` and does not read other variant HTML files. This keeps each variant a fresh creative execution.

---

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `variant_number` | number | Yes | Which variant to build (1-based) |
| `assignments_path` | string | Yes | Path to `_variant-assignments.yaml` written by prep agent |
| `master_handoff_path` | string | Yes | Path to master handoff JSON (for ia_path + other references) |
| `pages` | array | Yes | Page types to build (hooks enforce at `validate-handoff-schema.ts:468`) |
| `content_path` | path | Yes | Path to content deliverable directory (read content files directly) |
| `output_path` | string | Yes | Where to write the variant HTML file |
| `design_system_path` | string | Yes | Path to design system with `tokens.yaml` (hooks enforce) |

**Note:** The per-variant handoff must include `user_confirmation.proceed: true` -- required by hooks at `validate-handoff-schema.ts:720`.

## Process

### Step 1: Read Variant Assignment

Read `_variant-assignments.yaml` from `assignments_path`. Extract only the entry matching `variant_number`:

- `style_name` -- kebab-case name for the output filename
- `category` -- baseline / industry-recommended / adjacent / unconventional
- `dna_dimensions` -- all 9 DNA dimension choices
- `rationale` -- why this combination was selected
- `client_direction` -- optional guidance specific to this variant

Also read `shared_context` for reference paths (tokens, composition maps, IA, template).

### Step 2: Read Content and Navigation

Read content directly from `content_path` (the content deliverable directory):
- Read manifest.yaml to identify available pages and their file paths
- Read the page file(s) needed for this variant (headlines, body copy, CTAs)

Read master handoff from `master_handoff_path` to extract:
- `ia_path` for navigation structure (read navigation section from the IA document)
- `asset_map` if present (enforces content-first section design when available; do NOT HALT if absent, but log reduced content-first guarantees)
- `media_path` if present (path to user-provided photos directory; when available, build a photo inventory before building HTML: Glob `media_path` for image files, read any `README.md` for "Best For" mappings, categorize by subdirectory, and use `discovery/semantic-search` for semantic gap-fill when structural matching leaves sections unmapped)

### Step 3: Load ALL Brand Tokens

Read `tokens.yaml` from `design_system_path` and load every token category listed in `kit/contracts.md` > "Required Token Categories" (brand colors, neutral scale, semantic colors, surface colors, typography colors, border colors, font families, Google Fonts URL, accessibility settings).

Inject every received token into the Tailwind config. Do not hardcode a subset.

### Step 4: Read Reference Files (Variant-01 Only)

If `variant_number == 1` and `shared_context.reference_mockup` is set:
- Read the reference mockup HTML for structural inspiration
- Read the reference design system if available
- Use as a starting point, then refine per DNA dimensions

For all other variants, skip this step entirely.

### Step 5: Read Animation Library

Determine the animation tier from the DNA `motion` sub-type using the mapping table in `libraries/animation-strategy.md`:

| DNA Motion Sub-type | Recommended Tier |
|---------------------|------------------|
| Static | 1 (Tailwind) |
| Micro-Interactions | 1 (Tailwind) |
| Parallax | 2 (GSAP) or 3 (Motion.js) |
| Kinetic Typography | 2 (GSAP) |
| Scrollytelling | 2 (GSAP) |
| Cinematic | 2 (GSAP) or 3 (Motion.js) |
| Playful / Bouncy | 3 (Motion.js) or 2 (GSAP) |

Read the corresponding pattern library:
- Tier 2: `libraries/gsap-patterns.md`
- Tier 3: `libraries/motion-patterns.md`
- Tier 1: No additional library needed (Tailwind transitions + CSS keyframes)

**One-Library Rule:** At most ONE JavaScript animation library per page.

### Step 6: Read Base Template

Read `kit/pattern-mockup-template.html` for the HTML structure skeleton. Use it as the starting point for the variant build.

### Step 7: Commit to Bold Aesthetic

Per the DNA dimensions assigned to this variant:
1. **Commit to the aesthetic direction** -- bold maximalism and refined minimalism both work; the key is intentionality
2. **Make creative decisions** that are NOT in tokens (these are per-variant):
   - Spacing system (generous vs compact)
   - Shadow approach (none, subtle, dramatic)
   - Border radius (sharp, rounded, pill)
   - Animation intensity and timing
   - Font size scale (large display vs restrained)
   - Layout structure (grid, editorial, anti-grid, etc.)
3. **Document these creative decisions** in an HTML comment at the top of the file
4. **Content-first layout constraint** (when `asset_map` is present): Before choosing layout structure, review each section's `asset_map` entry. The asset's dimensions, aspect ratio, and `design_note` must inform the container design — not the other way around. Every `prominence: "primary"` asset must receive dominant visual placement (not cropped to strips, not shrunk to avatar size). Portrait assets (aspect < 1.0) must render in portrait-oriented containers. Proof screenshots must display as authentic images, not be converted to styled counters.

### Step 8: Analyze Content Density

Before building HTML, review each content section for density overload. Do not map content sections 1:1 to visual sections — dense sections must be split into multiple visual sections.

**When to split a content section:**
- 3+ long paragraphs under one heading
- 4+ feature items with supporting copy (not just a short list)
- Mixed unrelated concepts under one heading (e.g., services overview + pricing)
- Narrative copy mixed with data-rich elements (stats, testimonials, comparison tables)

**How to split:**
- Preserve the parent heading as an H2 anchor in the first sub-section
- Use sub-headings to break content into focused sub-sections
- One focal point per visual section — if a section has two things competing for attention, split it
- Chunk by concept, not word count — a short but conceptually distinct block deserves its own section

**Signal grouping across splits:**
- Use shared background color banding so split sub-sections are visually tied to the same parent topic
- Alternating layouts (zig-zag: image-left/text-right alternating) for sequential content+asset sections within a topic

**Progressive disclosure:**
- For 4+ parallel items (FAQ entries, feature comparisons, plan tiers), use accordions, tabs, or expandable cards instead of rendering everything flat

**Spacing rule:**
- Section-to-section spacing (e.g., `py-24`) must exceed inner-element spacing (e.g., `space-y-6`) to maintain visual hierarchy between topics

**`data-section` naming:**
- Use wireframe section IDs as `data-section` values when wireframe is available (e.g., `data-section="service-intro"`, `data-section="benefits"`)
- For content density splits within a section, suffix the wireframe ID: `data-section="services-overview"`, `data-section="services-detail"`
- Each content unit sub-block within a section should be a visually distinct sub-section in the variant HTML

**Document decisions:**
- In the HTML comment block (from Step 7), note which content sections pass through as-is and which get split, with brief rationale

### Step 8.5: Map Reference Sections (BLOCKING)

The handoff carries exactly one of `reference_site_path` or `reference_url` (enforced by `one_of`).

1. Resolve the reference source from `reference_site_path` or `reference_url` in the master handoff (`master_handoff_path`).
2. Apply `kit/contracts.md` → "Reference Section Mapping" before writing any HTML.
3. Record each unmapped reference section as an `UNMAPPED_REFERENCE_SECTION: [name]` finding — never silently drop it.

### Step 9: Build Complete Homepage HTML

Build the full homepage using Tailwind CDN + the selected animation tier:

1. **Tailwind config:** Inject ALL brand tokens (colors, fonts) into `tailwind.config`
2. **Google Fonts:** Import from tokens URL
3. **Content:** Use verbatim copy read from `content_path` files -- never lorem ipsum, never paraphrase
4. **Navigation:** From `ia_path` or derive from pages
5. **Sections:** Every `<header>`, `<section>`, `<footer>` gets a `data-section` attribute
6. **Animations:** Hero fade-in, scroll reveals, hover states -- per the selected tier
7. **Reduced-motion:** CSS `prefers-reduced-motion` media query (mandatory for all tiers)
8. **Asset-mapped sections** (when `asset_map` present): For each section, check its `asset_map` entry before building the container. Reference the exact assets specified (file paths, YouTube IDs). Use `design_note` hints for layout decisions. Log which sections used `asset_map` guidance in the HTML comment block.
9. **Photo integration** (when `media_path` present): Use the photo inventory built in Step 2 to replace gradient placeholders with real `<img>` tags. Match photos to sections using README best-for mappings, subdirectory category, filename heuristics, or keyword-search gap-fill matches. When design system `photo_treatment` tokens are available (in `tokens.yaml`), apply them as defaults for overlay, filter, object-fit, and aspect ratio — override per-section for creative effect when the variant's aesthetic demands it. When tokens are absent, use heuristic: `object-fit: cover` for hero/banner images, `object-fit: contain` for proof/screenshot images. Add meaningful `alt` text. Unmapped sections retain CSS gradient backgrounds. Do NOT use external stock photo URLs (unsplash.com, pexels.com, placeholder.com).

   **Photo Path Resolution:** Every `<img src>` must use a correct relative path from the HTML file's directory to the photo file. Compute this as follows:
   1. Both `output_path` and `media_path` are relative to the project root.
   2. Find the longest common directory prefix shared by both paths.
   3. Count the remaining directory segments in `output_path` after the common prefix — each becomes one `../`.
   4. Append the remaining segments of the media file's path after the common prefix.

   **Worked example:**
   - `output_path` = `.spec/workspaces/[workspace]/deliverables/design/mockups/acme/` (HTML file lives here)
   - `media_path` = `.spec/shared/business/media/photos/`
   - Common prefix = `.spec/`
   - Remaining in output: `design/deliverables/mockups/acme/` -> 4 segments -> `../../../../`
   - Remaining in media: `shared/business/media/photos/`
   - Result: `<img src="../../../../shared/business/media/photos/hero.jpg">`

   Do not traverse past the output depth and then re-enter `.spec/shared/business/` again (e.g., `../../../../../shared/business/media/photos/` is WRONG).

### Step 9.5: Paragraph Census (advisory)

Authoritative content-completeness enforcement is performed by the phase-boundary verifier `test-verify/verify/mockup-content-coverage`. This in-skill census is an early-detection self-check:

1. For each content section identified in Step 2, count the paragraphs (text blocks separated by blank lines) in the source content file
2. In the built HTML, for each corresponding `data-section`, count the `<p>` elements (or equivalent rendered text blocks). When content density splitting (Step 8) distributes a source section across multiple `data-section` elements, aggregate paragraph counts across ALL split sub-sections — split-grouping rule: `data-section` names starting with the source section name + hyphen belong to the same census group (e.g., source `services` → group `services-overview`, `services-detail`, `services-pricing`)
3. If any section has fewer rendered paragraphs than source paragraphs:
   - Log the discrepancy as an advisory finding
   - Adjust the layout to accommodate all paragraphs before returning
   - Advisory: `CONTENT_CENSUS_ADVISORY: [section-name] has [N] source paragraphs but only [M] rendered`
4. Document the census results in the HTML comment block (from Step 7)

### Step 10: Apply Responsive and Accessibility

- **Responsive breakpoints:** 375px (mobile), 768px (tablet), 1024px (desktop), 1440px (wide)
- **Touch targets:** Minimum 44px on interactive elements
- **Mobile navigation:** Hamburger menu that works
- **Focus visible:** Styled outline from accessibility tokens
- **Reduced-motion:** All animation libraries respect `prefers-reduced-motion`

### Step 11: Write Output

Write the completed HTML to `output_path/variant-NN-[style-name].html`.

Write per-variant execution log to `outputs.log_path` with:
- Variant number and style name
- DNA dimensions applied
- Animation tier selected
- Creative decisions made
- Token injection confirmation

## Output

| File | Location | Description |
|------|----------|-------------|
| `variant-NN-[style-name].html` | `output_path` | Complete homepage HTML mockup |
| Per-variant log | `outputs.log_path` | Build decisions and confirmation |

## Validation

Run the **Per-Variant Validation Checklist** from `kit/contracts.md` as a self-check before returning. All checklist items must pass.

- [ ] Reference section mapping complete: every reference section mapped to a `data-section` or recorded as `UNMAPPED_REFERENCE_SECTION` before writing

## Return

```
DONE
Log: [outputs.log_path]
```
