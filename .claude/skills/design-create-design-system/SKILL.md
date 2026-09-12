---
name: design-create-design-system
description: |
  Creates the brand design system for a client: color palette, design tokens with full brand color scales, typography scale with font families, and a semantic Tailwind CSS token palette. Establishes the visual identity foundation that mockups, components, and builds consume.
version: "3.0.0"
_schema_version: "3.0.1"
model: claude-fable-5-1
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
workspace: design
output_scope: shared
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/tailwind-colors.md
      purpose: Tailwind CSS color palette reference
    - path: libraries/wcag-contrast.md
      purpose: WCAG accessibility contrast requirements
# PE2: Parallel Execution Flags (parallel-skill-execution-review.md)
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/tailwind-colors.md
        - libraries/wcag-contrast.md
    subroutines:
      finalize/brand-tokens:
        libraries:
          - libraries/tailwind-colors.md
      finalize/satellite-tokens:
        libraries:
          - libraries/tailwind-colors.md
      targeted/apply-change:
        libraries:
          - libraries/tailwind-colors.md
          - libraries/wcag-contrast.md
      tokens/color-system:
        libraries:
          - libraries/tailwind-colors.md
          - libraries/wcag-contrast.md
      tokens/typography-scale:
        libraries: []
parallelizable: false
parallel_reason: "Produces single coordinated design system with interdependent tokens"
sequential_only: true
# Input Manifest
# Note: brief_path OR discovery_answers required (enforced by hook one_of)
inputs:
  required:
    - key: output_path
      type: path
      description: "Where to write design system deliverables"
    - key: business_name
      type: string
      description: "Business name"
    - key: business_type
      type: string
      description: "Business type/category"
    - key: brand_colors
      type: object
      description: "Brand colors object with primary, secondary, accent"
    - key: logo
      type: string
      description: "Logo file path OR 'text logo' flag"
  optional:
    - key: brief_path
      type: path
      description: "Path to completed brief YAML (alternative to discovery_answers)"
    - key: discovery_answers
      type: object
      description: "Discovery answers object (alternative to brief_path)"
    - key: reference_websites
      type: array
      items_type: string
      description: "URLs for design inspiration"
    - key: existing_brand_guidelines
      type: path
      description: "Path to existing brand guidelines file"
    - key: brand_assets_path
      type: path
      description: "Path to brand assets directory"
    - key: media_path
      type: path
      description: "Path to user-provided photos directory. When present, design system generates photo treatment tokens (overlay, filter, aspect ratio, object-fit defaults) alongside color and typography tokens."
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
  one_of:
    - mode: any_of
      keys: [brief_path, discovery_answers]
      description: "Provide brief_path OR discovery_answers"
routes:
  default:
    - tokens/color-system
    - tokens/typography-scale
    - finalize/brand-tokens
  satellite:
    - finalize/satellite-tokens
  targeted:
    - targeted/apply-change
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# Create Design System

This skill guides creation of distinctive, production-grade brand identity token systems that avoid generic "AI slop" aesthetics. Produce production-grade tokens with exceptional attention to aesthetic details and creative choices.

The user provides brand identity requirements: a brand identity and token system to define. They may include context about the purpose, audience, or technical constraints.

## Design Thinking

Before defining tokens, understand the context and commit to a BOLD aesthetic direction:
- **Purpose**: What problem does this brand identity solve? Who uses it?
- **Tone**: Pick an extreme: brutally minimal, maximalist chaos, retro-futuristic, organic/natural, luxury/refined, playful/toy-like, editorial/magazine, brutalist/raw, art deco/geometric, soft/pastel, industrial/utilitarian, etc. There are so many flavors to choose from. Use these for inspiration but design one that is true to the aesthetic direction.
- **Constraints**: Technical requirements (framework, performance, accessibility).
- **Differentiation**: What makes this UNFORGETTABLE? What's the one thing someone will remember?

Choose a clear conceptual direction and execute it with precision. Bold maximalism and refined minimalism both work - the key is intentionality, not intensity.

Then produce production-grade tokens (YAML + markdown) that are:
- Production-grade and functional
- Visually striking and memorable
- Cohesive with a clear aesthetic point-of-view
- Meticulously refined in every detail

## Frontend Aesthetics Guidelines

Focus on:
- **Typography**: Choose fonts that are beautiful, unique, and interesting. Avoid generic fonts like Arial and Inter; opt instead for distinctive choices that elevate the frontend's aesthetics; unexpected, characterful font choices. Pair a distinctive display font with a refined body font.
- **Color & Theme**: Commit to a cohesive aesthetic. Use CSS variables for consistency. Dominant colors with sharp accents outperform timid, evenly-distributed palettes.
- **Motion**: Use the tiered animation strategy: Tailwind CSS transitions (Tier 1, default), GSAP (Tier 2, for scroll pinning/timelines), or Motion.js (Tier 3, for spring physics). Only one JS library per page. Focus on high-impact moments: one well-orchestrated page load with staggered reveals creates more delight than scattered micro-interactions.
- **Spatial Composition**: Unexpected layouts. Asymmetry. Overlap. Diagonal flow. Grid-breaking elements. Generous negative space OR controlled density.
- **Backgrounds & Visual Details**: Create atmosphere and depth rather than defaulting to solid colors. Add contextual effects and textures that match the overall aesthetic. Apply creative forms like gradient meshes, noise textures, geometric patterns, layered transparencies, dramatic shadows, decorative borders, custom cursors, and grain overlays.

Do not use generic AI-generated aesthetics like overused font families (Inter, Roboto, Arial, system fonts), cliched color schemes (particularly purple gradients on white backgrounds), predictable layouts and component patterns, and cookie-cutter design that lacks context-specific character.

Interpret creatively and make unexpected choices that feel genuinely designed for the context. No design should be the same. Vary between light and dark themes, different fonts, different aesthetics. Do not converge on common choices (Space Grotesk, for example) across generations.

Match implementation complexity to the aesthetic vision. Maximalist designs need elaborate code with extensive animations and effects. Minimalist or refined designs need restraint, precision, and careful attention to spacing, typography, and subtle details. Elegance comes from executing the vision well.

## Purpose

Defines brand identity guardrails: colors, typography, and accessibility. Produces both human-readable specification documents and machine-readable token files. This skill covers only brand identity. It does not make aesthetic or industry decisions (those belong to the mockup skill's Design DNA library) and does not define spacing, shadows, border radius, or component specs (those are creative decisions made per-variant by the mockup skill).

## When This Skill Is Used

Use this skill when:
- A new project requires a brand identity foundation
- Existing brand guidelines need Tailwind token implementation
- Brand colors, fonts, and accessibility tokens need to be established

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
- `output_path`: Where to write deliverables (e.g., `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/`)
- `business_name`: Business name
- `business_type`: Business type/category (passed through to tokens.yaml metadata so mockup skill can use it for industry research)
- `brand_colors`: { primary, secondary, accent } - NO smart defaults for brand identity
- `logo`: File path OR "text logo" flag

**Design Input (one of):**
- `brief_path`: Path to completed brief YAML (from `kit/pattern-brief-template.yaml`)
- `discovery_answers`: Object with answers to discovery questions

**Optional:**
- `reference_websites`: Array of URLs for design inspiration
- `existing_brand_guidelines`: Path to existing brand guidelines file
- `brand_assets_path`: Path to brand assets directory
- `media_path`: Path to user-provided photos directory (when present, generates photo treatment tokens)

**Note:** This skill receives resolved inputs. It does NOT:
- Detect operating mode (blueprint vs direct)
- Ask user for preferences (orchestrator already gathered)

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `finalize/brand-tokens` | Write the final design-system deliverables into the canonical brand-tokens directory so the orchestrator ca... | Invoke as the Step 5 finalize surface when the orchestrator wants an explicit subroutine-owned contract for... | yes | output_path, deliverable_dir | Returns the canonical deliverable directory written to disk. |
| `finalize/satellite-tokens` | Write the final design-system deliverables into the satellite site's `05-design-system/` directory. | Invoke as the finalize surface for the `per-site-design-system` phase. | yes | output_path, deliverable_dir | Returns the satellite design-system directory written to disk. |
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing design-system token edits. | A bounded token or design-system documentation change is requested without rerunning the brand identity process. | yes | design_system_path | affected_files |
| `tokens/color-system` | Define complete color palette with surfaces, typography, brand, and semantic colors. Verify WCAG AA contras... | Invoke during Step 3 of design-create-design-system. | yes | brand_colors, theme_mode | Returns complete color token structure for both tokens.yaml and design-system.md. |
| `tokens/typography-scale` | Establish font families with Google Fonts enforcement. | Invoke during Step 4 of design-create-design-system. | yes | see subroutine file | Returns typography token structure with Google Fonts import URL. |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `handoff.subroutines` is present and non-empty, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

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

### Step 0.5: Business Data Discovery — *Required so design tokens and components use real brand assets and logos instead of defaults*

If `business_data_path` is present in handoff inputs, discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).

**Data categories for this skill:** `brand`, `media/photos/logos`

Skip any categories already provided via explicit handoff inputs.

### Step 1: Input Validation (BLOCKING)

Before proceeding, verify ALL required inputs:

- [ ] Business name: [value or MISSING]
- [ ] Business type: [value or MISSING]
- [ ] Brand colors (primary, secondary, accent): [values or MISSING]
- [ ] Logo: [path or "text logo" flag or MISSING]

If brand identity inputs are MISSING:
1. Do not use smart defaults for brand colors
2. Return immediately: "HALT: MISSING_INPUT: Brand colors and logo are required"
3. Orchestrator will gather brand inputs from user and re-spawn

### Step 2: Establish Brand Identity

Load design brief (from `brief_path` or `discovery_answers`) and establish:
- Vision statement (one sentence)
- 3-5 design principles
- Visual archetype and emotional goal

### Step 3: Define Color System

Complete palette: brand colors (primary, secondary, accent with full 50-950 scales), neutral scale, semantic colors (success, warning, error, info), surface colors (base, card, elevated), typography colors (primary, secondary, muted, inverse), border colors. Verify WCAG AA contrast.

### Step 4: Establish Typography

Google Fonts only.
- Primary font: Must be a Google Font
- Secondary font: Must be a Google Font
- Include Google Fonts import URL in output

**Only exception:** if `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, use system font stacks for operator UI and set `google_fonts_url: null`. Do not emit a Google Fonts import URL for that exception.

**REJECTED fonts (system fonts):**
- system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif (as primary)

This rejection still applies to every non-operator-tooling mode.

Font families (heading, body, mono), Google Fonts import URL.

### Step 4.5: Photo Treatment Tokens (when `media_path` provided)

When `media_path` is provided and contains image files, define brand-level photo treatment defaults that ensure consistent photo presentation across all downstream skills:

1. **Inventory awareness:** Glob `media_path` for image files to understand what photography exists (hero shots, team portraits, location photos, etc.)
2. **Define photo treatment tokens** as defaults that downstream skills may override per-variant for creative effect:
   - `photo.overlay_color`: Brand-derived overlay color + opacity (e.g., `rgba(primary-900, 0.3)`)
   - `photo.filter_default`: CSS filter string (e.g., `contrast(1.05) saturate(0.9)`) — subtle brand-tone adjustment
   - `photo.aspect_hero`: Recommended hero image aspect ratio (e.g., `16/9`)
   - `photo.aspect_portrait`: Recommended portrait aspect ratio (e.g., `3/4`)
   - `photo.object_fit_default`: Default object-fit for photos (`cover` or `contain`)
   - `photo.border_radius`: Image border radius token (e.g., `0.5rem` or `0`)
3. **Add `photo_treatment` section to `tokens.yaml`** after the accessibility section
4. **Document in `design-system.md`** under a "Photo Treatment" section

When `media_path` is absent or empty, skip this step entirely. Photo treatment tokens are optional — their absence is non-blocking for all downstream skills.

### Step 5: Generate Dual Output

Write both files using templates:
- `design-system.md`: Brand identity + colors + typography + accessibility documentation
- `tokens.yaml`: Slim token file (meta, colors, typography, accessibility, motion)

Ensure consistency between markdown spec and YAML tokens.

This skill declares shared output scope (`output_scope: shared`). Design tokens auto-promote to shared scope after QA. The `finalize/brand-tokens` subroutine remains available for explicit orchestrator dispatch as the strongest shared-contract path.

**Not in tokens (creative decisions for mockup skill):** spacing, shadows, border radius, z-index, blur, animation choreography, scroll effects, font size scale, component specs. These are intentionally omitted — the mockup skill makes these creative decisions per-variant using the Design DNA library. Motion primitives and accessibility defaults are the bounded exception: duration scale, easing names, reveal distance, stagger step, and reduced-motion values belong in `tokens.yaml` and `design-system.md`.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: System name, theme mode, business type
- **Deliverables Created**: Paths to design-system.md and tokens.yaml
- **Decisions**: Color choices, typography rationale
- **Handoff Notes**: What the mockup skill needs to know

Return log path in Agent output: `Log: /.spec/workspaces/[workspace]/logs/design/design-system/[filename].md`

### Return Format (CC2.x Uniform)

Return exactly this format:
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
- Client-brand dispatch: `/.spec/workspaces/[workspace]/deliverables/design/systems/[project]/` with `design-system.md` and `tokens.yaml`.
- Satellite `per-site-design-system` dispatch selecting `finalize/satellite-tokens`: `[output_path]/05-design-system/` with `design-system.md` and `tokens.yaml`.

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/design/design-system/[YYYY-MM-DD]-[project].md`

### Template Placeholder Conventions

The templates use three syntax types:

| Syntax | Meaning | Action |
|--------|---------|--------|
| `""` with comment | Empty value to fill | Replace with actual value |
| `{primitive.xxx}` | Token reference | Keep as-is (resolved at runtime) |
| `"value"  # Options:` | Default with alternatives | Change if needed |

## Validation Checklist

Before completing, verify:

### Input Validation
- [ ] Business name verified (not MISSING)
- [ ] Business type verified (not MISSING)
- [ ] Brand colors verified (primary, secondary, accent - not smart defaults)
- [ ] Logo verified (path or "text logo" flag - not MISSING)

### Execution Log
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/design/design-system/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Agent output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Design System Validation
- [ ] Both design-system.md AND tokens.yaml created
- [ ] All frontmatter fields populated (no placeholders)
- [ ] Design principles section has 3-5 principles
- [ ] Color system includes surfaces, typography, brand, semantic colors
- [ ] All text colors meet WCAG 2.1 AA contrast (4.5:1 body, 3:1 large)
- [ ] tokens.yaml structure matches design-system.md exactly
- [ ] No placeholder text remains in either file
- [ ] `business_type` included in tokens.yaml metadata (for mockup skill industry research)

### Typography Font Validation
- [ ] Primary font is a Google Font unless `typography_class: "system-fonts-operator-tooling"`
- [ ] Secondary font is a Google Font unless `typography_class: "system-fonts-operator-tooling"`
- [ ] Google Fonts import URL included in design-system.md unless `typography_class: "system-fonts-operator-tooling"`
- [ ] NO rejected system fonts used as primary fonts outside the operator-tooling exception
- [ ] Font families documented in both design-system.md and tokens.yaml

### Photo Treatment (when `media_path` provided)
- [ ] Photo treatment tokens defined in `tokens.yaml` under `photo_treatment` section
- [ ] Overlay color derived from brand palette (not arbitrary)
- [ ] Tokens documented in `design-system.md`

### Accessibility
- [ ] Focus states have visible indicators (ring or outline)
- [ ] Touch target minimums documented (44px)
- [ ] Reduced-motion values in accessibility section
- [ ] WCAG contrast ratios documented

## Quality Criteria

**Good design systems:**
- Brand colors form clear identity (not arbitrary)
- Every color choice has rationale
- Accessibility baked in (contrast, focus, reduced motion)
- Consistent with Tailwind conventions
- Slim and focused — only brand identity, not creative decisions

**Bad design systems:**
- Colors defined without contrast checking
- Missing focus states or reduced-motion support
- Over-specified (spacing, shadows, component specs belong in mockup variants)
- Using rejected system fonts as primary outside the operator-tooling exception
