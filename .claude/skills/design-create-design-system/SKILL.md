---
name: design-create-design-system
description: |
  Creates the brand design system for a client: color palette, design tokens with full brand color scales, typography scale with font families, and a semantic Tailwind CSS token palette. Establishes the visual identity foundation that mockups, components, and builds consume.
version: "3.0.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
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
      description: "Path to user-provided photos directory. When present, design system records client-supplied photo treatment rules alongside color and typography tokens."
  variants:
    - when:
        subroutines: ["targeted/apply-change"]
      required:
        - key: design_system_path
          type: path
          description: "Path to the design-system token directory consumed by the token-contrast gate."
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

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" design-create-design-system "$ARGUMENTS" --page 10`


# Create Design System

This skill records client-supplied brand facts as production-grade tokens: brand colors with full scales, client-supplied fonts, accessibility values, and client-supplied photo treatment rules. It invents no aesthetic direction; every recorded value names its source.

The user provides brand identity requirements: a brand identity and token system to define. They may include context about the purpose, audience, or technical constraints.

## Purpose

Defines brand identity guardrails: colors, typography, and accessibility. Produces both human-readable specification documents and machine-readable token files. This skill covers only brand identity. It does not define spacing, shadows, border radius, or component specs (those are creative decisions made per-variant by the mockup skill).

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
- `media_path`: Path to user-provided photos directory (when present, records client-supplied photo treatment rules)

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
| `tokens/typography-scale` | Record client-supplied fonts as delivery facts, from any source. | Invoke during Step 4 of design-create-design-system. | yes | see subroutine file | Returns typography token structure: font_family roles plus client_fonts entries. |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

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

Complete palette: brand colors (primary, secondary, accent with full 50-950 scales), neutral scale, semantic colors (success, warning, error, info), named backgrounds declared by the design, each with its own text colors, typography colors (primary, secondary, muted, inverse), border colors. Verify WCAG AA contrast.

### Step 4: Record Client Fonts

Record the fonts the client supplies via `existing_brand_guidelines` and `brand_assets_path`, per the `tokens/typography-scale` subroutine. Any `source` literal is valid (`local`, `provider-embed`, `google`, `system`); there is no preferred provider and no rejected-family list. When the client supplies no fonts, record `fonts: []` and leave `font_family.heading`/`body` empty.

**Only exception:** if `discovery_answers.typography_class` is exactly `"system-fonts-operator-tooling"`, record the single system entry with the system font stacks defined in the subroutine.

Emit a font `@import` only for a recorded entry with a non-null `embed_url`.

### Step 4.5: Photo Treatment Rules (when `media_path` provided)

When `media_path` is provided and contains image files:

1. **Inventory awareness:** Glob `media_path` for image files to understand what photography exists (hero shots, team portraits, location photos, etc.)
2. **Record client-supplied image rules only.** Write a `photo_treatment` section in `tokens.yaml` (after the accessibility section) and document it in `design-system.md` under "Photo Treatment" only when the client supplies image rules. Each recorded rule names its source. This skill defines no overlay, filter, aspect-ratio, object-fit, or radius defaults.

When `media_path` is absent or empty, or the client supplies no image rules, skip this step entirely. The `photo_treatment` section is optional — its absence is non-blocking for all downstream skills.

### Step 5: Generate Dual Output

Write both files using templates:
- `design-system.md`: Brand identity + colors + typography + accessibility documentation
- `tokens.yaml`: Slim token file (meta, colors, typography, accessibility)

Ensure consistency between markdown spec and YAML tokens.

This skill declares shared output scope (`output_scope: shared`). Design tokens auto-promote to shared scope after QA. The `finalize/brand-tokens` subroutine remains available for explicit orchestrator dispatch as the strongest shared-contract path.

**Not in tokens (creative decisions for mockup skill):** spacing, shadows, border radius, z-index, blur, animation choreography, scroll effects, font size scale, component specs. These are intentionally omitted — the mockup skill makes these creative decisions per-variant.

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

Last step, run gates: `bun .claude/hooks/scripts/run-verification-gates.ts --handoff $ARGUMENTS`; repeat until it reports the complete set.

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
- [ ] All frontmatter fields populated (no placeholders), including `logo:` carrying the logo file path or the "text logo" flag verbatim from the input
- [ ] Design principles section has 3-5 principles
- [ ] Color system includes surfaces, typography, brand, semantic colors
- [ ] All text colors meet WCAG 2.1 AA contrast (4.5:1 body, 3:1 large)
- [ ] tokens.yaml structure matches design-system.md exactly
- [ ] No placeholder text remains in either file
- [ ] `business_type` included in tokens.yaml metadata (for mockup skill industry research)

### Typography Font Validation
- [ ] Every client-supplied family is recorded with all 10 fields and a valid `source`
- [ ] `font_family.heading`/`body` are filled only for client-supplied roles
- [ ] Operator-tooling mode records the system entry with `access.status: not-needed` and `embed_url: null`
- [ ] `@import` emitted only for entries with a non-null `embed_url`
- [ ] Font families documented in both design-system.md and tokens.yaml

### Photo Treatment (when `media_path` provided)
- [ ] `photo_treatment` section present only when the client supplied image rules
- [ ] Every recorded rule names its source
- [ ] Rules documented in `design-system.md`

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
- Fonts recorded without a valid `source` or access status
