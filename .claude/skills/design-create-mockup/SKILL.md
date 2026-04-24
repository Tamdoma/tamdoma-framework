---
name: design-create-mockup
description: |
  Creates multiple homepage variants different styles. Generates diverse design explorations visual directions. Produces variant mockups client chooses direction. Creates interactive HTML prototypes browser preview. Builds responsive homepage variants Tailwind tiered animations (CSS/GSAP/Motion.js). Explores aesthetic directions brutalist luxury minimal editorial.
version: "3.0.0"
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash, WebSearch
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash, WebSearch]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
workspace: design

# Input Manifest (handoff.inputs.* contract)
inputs:
  required:
    - key: pages
      type: array
      description: "Array of page types to create variants for (initially: ['homepage'])"
    - key: content_path
      type: path
      description: "Path to content deliverable directory (manifest.yaml + page files)"
    - key: output_path
      type: path
      description: "Where to write variant mockups"
    - key: design_system_path
      type: path
      description: "Path to design system with tokens.yaml"
  optional:
    - key: ia_path
      type: path
      description: "Path to IA deliverable (for navigation structure)"
    - key: brand_assets_path
      type: path
      description: "Path to logo/images"
    - key: asset_map
      type: object
      description: "Per-section asset metadata: dimensions, aspect ratios, prominence, design notes. When present, enforces content-first layout decisions."
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. When present, variants use real photos and photo treatment decisions are documented in _photo-treatments.yaml."
    - key: variant_styles
      type: array
      items_type: string
      description: "Specific DNA named styles to explore"
    - key: component_library_path
      type: path
      description: "Path to component library directory (page-mockups mode)"
    - key: chosen_variant_path
      type: path
      description: "Path to client-chosen variant HTML (page-mockups mode -- locked aesthetic source)"
    - key: composition_maps_path
      type: path
      description: "Path to composition maps directory (page-mockups mode -- required for section mapping)"
    - key: subroutine
      type: string
      description: "Subroutine to execute"

# Subroutine-specific required inputs (in addition to manifest required inputs)
subroutine_inputs:
  prep/variant-planner:
    # No extra required inputs -- reads everything from master handoff
  build/variant-builder:
    required:
      - key: variant_number
        type: number
        description: "Which variant to build (1-based)"
      - key: assignments_path
        type: path
        description: "Path to _variant-assignments.yaml written by prep agent"
      - key: master_handoff_path
        type: path
        description: "Path to master handoff JSON"
  finalize/variant-assembler:
    required:
      - key: assignments_path
        type: path
        description: "Path to _variant-assignments.yaml written by prep agent"
      - key: master_handoff_path
        type: path
        description: "Path to master handoff JSON"
  prep/page-planner:
    required:
      - key: composition_maps_path
        type: path
        description: "Path to composition maps directory (page-mockups mode requires compositions for section mapping)"
  build/page-builder:
    required:
      - key: page_type
        type: string
        description: "Which page type to build (e.g., homepage, about, service)"
      - key: assignments_path
        type: path
        description: "Path to _page-assignments.yaml written by page-planner"
      - key: master_handoff_path
        type: path
        description: "Path to master handoff JSON"
  finalize/page-assembler:
    required:
      - key: assignments_path
        type: path
        description: "Path to _page-assignments.yaml written by page-planner"
      - key: master_handoff_path
        type: path
        description: "Path to master handoff JSON"

kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/design-dna.md
      default_load: true
      purpose: Multi-dimensional design classification system for variant generation
    - path: libraries/motion-patterns.md
      default_load: true
      purpose: Motion.js animation patterns reference (Tier 3)
    - path: libraries/gsap-patterns.md
      default_load: true
      purpose: GSAP animation patterns reference (Tier 2)
    - path: libraries/animation-strategy.md
      default_load: true
      purpose: Tiered animation library selection strategy
# PE2: Parallel Execution Flags
context_loading:
  mode: legacy_full
parallelizable: true
parallel_dimension: variants
parallel_max: 5
unit_execution:
  spec_path_pattern: "[output_path]/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/variant-planner"
    - "prep/page-planner"
shared_inputs:
  - design_system_path
  - ia_path
  - brand_assets_path
unique_inputs:
  - variant_style
  - variant_dna_dimensions
parallel_notes: |
  Each variant is an independent HTML file with its own aesthetic direction.
  Multiple variants can be created concurrently after tokens are loaded.
  Recommended: 5 variants per wave for optimal performance.
---

# Create Mockup Variants

This skill guides creation of distinctive, production-grade homepage variant mockups that avoid generic "AI slop" aesthetics. Implement working HTML mockups with exceptional attention to aesthetic details and creative choices.

The user provides mockup variant requirements: homepage variants to explore. They may include context about the purpose, audience, or technical constraints.

## Design Thinking

Before coding, understand the context and commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this interface solve? Who uses it?
- **Tone**: Pick an extreme: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc. There are so many flavors to choose from. Use these for inspiration but design one that is true to the aesthetic direction.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

**CRITICAL**: Choose a clear conceptual direction and execute it with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

Then implement working code (HTML/CSS/JS with Tailwind + tiered animations) that is:
- Production-grade and functional
- Visually striking and memorable
- Cohesive with a clear aesthetic point-of-view
- Meticulously refined in every detail

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics; unexpected, characterful font choices. Pair a distinctive display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.
- **Motion**: Use the tiered animation strategy (see `libraries/animation-strategy.md`). Start with Tailwind CSS transitions and keyframes (Tier 1). Escalate to GSAP (Tier 2) for scroll pinning, scrubbing, or complex timelines. Escalate to Motion.js (Tier 3) for spring physics or declarative `inView`/`scroll`. Only ONE JS library per page. Focus on high-impact moments: one well-orchestrated page load with staggered reveals creates more delight than scattered micro-interactions.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, custom cursors, and grain overlays.

NEVER use generic AI-generated aesthetics like overused font families (Inter, Roboto, Arial, system fonts), cliched color schemes (particularly purple gradients on white backgrounds), predictable layouts and component patterns, and cookie-cutter design that lacks context-specific character.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics. NEVER converge on common choices (Space Grotesk, for example) across generations.

**IMPORTANT**: Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.

Remember: Claude is capable of extraordinary creative work. Don't hold back, show what can truly be created when thinking outside the box and committing fully to a distinctive vision.

## Subroutines

| Subroutine | Mode | Description |
|------------|------|-------------|
| `research/industry-trends` | Homepage | WebSearch for design trends |
| `prep/variant-planner` | Homepage | Loads tokens, researches trends, selects DNA combos, writes assignments |
| `build/variant-builder` | Homepage | Builds ONE variant HTML from assignment |
| `finalize/variant-assembler` | Homepage | Creates notes, validates variants, writes execution log |
| `prep/page-planner` | Page | Reads IA, component library, chosen variant; extracts locked aesthetic; writes page assignments |
| `build/page-builder` | Page | Composes ONE page HTML from locked aesthetic + component library + content |
| `finalize/page-assembler` | Page | Validates component fidelity, checks placeholders, writes notes + execution log |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss -- handoff inputs and business assets will not be loaded.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

## Purpose

Generates 3 diverse homepage variant mockups for client choice. Each variant uses a different aesthetic direction derived from the Design DNA library, combining brand tokens with creative decisions about spacing, shadows, layout, and motion. Clients review the variants and pick their preferred direction, which then feeds into the component extraction skill.

This skill **owns the Design DNA library** -- it reads `business_type` from tokens.yaml metadata and uses the DNA industry fit guide to determine what aesthetics work for this industry.

## When This Skill Is Used

Orchestrator spawns design-agent with this skill when:
- Visual preview needed before development
- Client approval checkpoint reached (variant selection)
- Multiple aesthetic directions need exploration
- Industry-specific design research required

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
- `pages`: Array of page types (initially: `["homepage"]`)
- `content_path`: Path to content deliverable directory (manifest.yaml + page files). Skill reads content directly from this path.
- `output_path`: Where to write variant mockups
- `design_system_path`: Path to design system with `tokens.yaml` (REQUIRED in blueprint chain -- no smart defaults)

**Optional (null if not provided):**
- `ia_path`: Path to IA deliverable (for navigation structure -- skill reads navigation from here)
- `brand_assets_path`: Path to logo/images
- `media_path`: Path to user-provided photos directory. When present, variants use real photos and photo treatment decisions are documented in `_photo-treatments.yaml`. **Photo `<img src>` paths must be computed as relative paths from `output_path` to files under `media_path`** -- see "Photo Path Resolution" in the Validation Checklist.
- `asset_map`: Per-section asset metadata (dimensions, aspect ratios, prominence, design notes). When present, enforces content-first layout decisions. When absent, falls back to `brand_assets_path` with reduced content-first guarantees.
- `variant_styles`: Specific DNA named styles to explore

**Note:** This skill receives resolved inputs. It does NOT:
- Detect operating mode (blueprint vs direct)
- Check if paths exist (orchestrator verified)
- Ask user for preferences (orchestrator already gathered)

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

## Process

### Three-Phase Parallel Flow

**Recommended for parallel execution.** Instead of building all 3 variants sequentially in a single agent (which causes context pollution), split execution into three phases using subroutines:

```
Phase 1: PREP (1 agent)                     Phase 2: BUILD (up to 5 parallel)      Phase 3: FINALIZE (1 agent)
-------------------                          ------------------------                ----------------------
subroutine: prep/variant-planner             subroutine: build/variant-builder       subroutine: finalize/variant-assembler
                                             (one agent per variant)
1. Load handoff + validate                   1. Read own assignment ONLY             1. Read assignments YAML
2. Load ALL tokens                           2. Read content + navigation            2. Verify all variant files exist
3. Extract business_type                     3. Load tokens                          3. Write _variant-notes.md
4. WebSearch industry trends                 4. Read reference (variant-01 only)     4. Write _mockup-notes.md
5. Read design-dna.md                        5. Select animation tier                5. Run per-variant validation
6. DNA selection (3 combos)               6. Read base template                   6. Write execution log
7. Write _variant-assignments.yaml           7. Commit to bold aesthetic
                                             8. Analyze content density
                                             9. Build complete HTML
                                             10. Responsive + accessibility
                                             11. Write variant-NN-[style].html
```

**Orchestrator flow:**
1. Spawn prep agent with master handoff -> outputs `_variant-assignments.yaml`
   - Prep handoff must include `outputs.deliverable_path` pointing to the assignments YAML (required by `validate-handoff-schema.ts:617`)
2. Read `outputs.deliverable_path` from prep handoff to locate `_variant-assignments.yaml`
3. Read assignments YAML to get `meta.total_variants` and per-variant entries
4. Create per-variant handoffs -- each MUST include:
   - ALL manifest-required inputs: `pages`, `content_path`, `output_path`, `design_system_path` (from master handoff)
   - Subroutine-specific inputs: `variant_number`, `assignments_path`, `master_handoff_path`
   - `subroutine: "build/variant-builder"`
   - `user_confirmation.proceed: true` (required by `validate-handoff-schema.ts:720`)
   - `outputs.deliverable_path` pointing to `variant-NN-[style-name].html`
   - `outputs.log_path` pointing to per-variant log
5. Spawn up to `parallel_max` (5) build agents concurrently
   - Wave 1: variants 1 through min(total_variants, parallel_max)
   - Wave 2+: remaining variants, if any
6. After all builds return DONE, spawn finalize agent with `assignments_path`, `output_path`, `master_handoff_path`, `design_system_path`

**Why this works:** Each build agent starts with a clean context (~10KB of tokens + ~2KB assignment) instead of inheriting 400K+ tokens from prior variants. Creative diversity is preserved because no agent sees another's output.

The steps below (0-8) remain the canonical reference for the monolithic fallback (when running in Direct mode).

---

### Page Mockups Mode (PHASE: page-mockups)

This skill operates in **two modes** depending on the blueprint phase:

| Mode | Phase | Purpose | Aesthetic |
|------|-------|---------|-----------|
| **Homepage Variant Exploration** | `PHASE: homepage-mockup` | Generate 3+ diverse homepage variants for client choice | **Open** -- each variant invents its own direction |
| **Page Mockup Composition** | `PHASE: page-mockups` | Compose definitive page mockups from approved components | **Locked** -- all pages share the chosen variant's aesthetic |

**Page Mockups Mode** uses a parallel flow identical in structure to the variant flow above:

```
Phase 1: PREP (1 agent)                     Phase 2: BUILD (up to 5 parallel)      Phase 3: FINALIZE (1 agent)
-------------------                          ------------------------                ----------------------
subroutine: prep/page-planner                subroutine: build/page-builder          subroutine: finalize/page-assembler
                                             (one agent per page type)
1. Read handoff + validate                   1. Read own page entry ONLY             1. Read assignments YAML
2. Read IA page inventory                    2. Read IA section order                2. Verify all page files exist
3. Read component library                    3. Read writer content                   3. Component class fidelity check
4. Extract locked aesthetic                  4. Read component library                4. Placeholder content check
5. Load tokens                               5. Load tokens + Tailwind config         5. Locked aesthetic consistency
6. Write _page-assignments.yaml              6. Compose page from components          6. Write _page-mockup-notes.md
                                             7. Apply locked aesthetic                7. Write execution log
                                             8. Write [page-type].html
```

**Orchestrator flow (page-mockups mode):**
1. Spawn prep agent with master handoff -> outputs `_page-assignments.yaml`
   - Master handoff MUST include: `component_library_path`, `chosen_variant_path`, `ia_path`
   - Prep handoff must include `outputs.deliverable_path` pointing to the assignments YAML
2. Read `outputs.deliverable_path` from prep handoff to locate `_page-assignments.yaml`
3. Read assignments YAML to get `meta.total_pages` and per-page entries
4. Create per-page handoffs -- each MUST include:
   - ALL manifest-required inputs: `pages`, `content_path`, `output_path`, `design_system_path` (from master handoff)
   - Subroutine-specific inputs: `page_type`, `assignments_path`, `master_handoff_path`
   - `subroutine: "build/page-builder"`
   - `user_confirmation.proceed: true`
   - `outputs.deliverable_path` pointing to `[page-type].html`
   - `outputs.log_path` pointing to per-page log
5. Spawn up to `parallel_max` (5) build agents concurrently
   - Wave 1: pages 1 through min(total_pages, parallel_max)
   - Wave 2+: remaining pages, if any
6. After all builds return DONE, spawn finalize agent with `assignments_path`, `output_path`, `master_handoff_path`, `design_system_path`

**Page-mockups output directory:** `/.spec/workspaces/[workspace]/deliverables/design/page-mockups/[project]/` (separate from variant output at `/.spec/workspaces/[workspace]/deliverables/design/mockups/[project]/`)

---

### Step 0: Load Handoff (BLOCKING)

**CRITICAL: This step runs FIRST before any other work.**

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
1. DO NOT proceed with invented data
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

**CRITICAL: Inject ALL received tokens into the Tailwind config. Do NOT hardcode a subset.**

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

**CRITICAL: Return ONLY this format:**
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

## HTML Format

Each variant HTML file follows this structure:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>[Page Title] | [Business Name] -- Variant [N]: [Style Name]</title>

  <!-- Google Fonts (from tokens) -->
  <link href="[GOOGLE_FONTS_URL_FROM_TOKENS]" rel="stylesheet">

  <!-- Tailwind CSS Play CDN (preview/prototyping only -- production must use pinned local dependencies) -->
  <script src="https://cdn.tailwindcss.com/3.4.17?plugins=typography"></script>
  <script>
    tailwind.config = {
      theme: {
        extend: {
          colors: {
            // ALL colors from tokens.yaml injected here
          },
          fontFamily: {
            // Font families from tokens.yaml
          },
          // Variant-specific creative decisions:
          // spacing, borderRadius, boxShadow, etc.
        }
      }
    }
  </script>

  <!-- Animation Library (choose ONE per tier -- see animation-strategy.md) -->
  <!-- Tier 1: No JS needed -- Tailwind transitions + CSS keyframes + IntersectionObserver -->
  <!-- Tier 2/3: Include CDN Resilience Contract (fallback definition + onerror + guard) per animation-strategy.md -->
  <!-- Tier 2: <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/gsap.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->
  <!-- Tier 2: <script src="https://cdn.jsdelivr.net/npm/gsap@3/dist/ScrollTrigger.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->
  <!-- Tier 3: <script src="https://cdn.jsdelivr.net/npm/motion@11/dist/motion.min.js" crossorigin="anonymous" onerror="revealAllAnimatedElements()"></script> -->

  <style>
    /* Reduced motion preference (from accessibility tokens) */
    @media (prefers-reduced-motion: reduce) {
      * {
        animation-duration: 0.01ms !important;
        transition-duration: 0.01ms !important;
      }
    }
    /* Focus visible styles */
    :focus-visible {
      outline: 2px solid theme('colors.brand.primary.500');
      outline-offset: 2px;
    }
  </style>
</head>
<body>
  <!-- Full homepage with variant-specific aesthetic -->
</body>
</html>
```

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
- [ ] Paragraph census passed: for each content section, rendered paragraph count >= source paragraph count (zero dropped paragraphs). If layout cannot fit all paragraphs, adjust layout -- never drop content.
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
