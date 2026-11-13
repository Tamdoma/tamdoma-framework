---
name: arch-design-landing-wireframe
description: |
  Creates conversion-optimized wireframes for advertising landing pages designed to receive paid traffic. Focuses on single-page conversion funnels with no navigation, strong above-the-fold CTAs, compressed page length, and strategic social proof placement. Produces wireframe structures optimized for ad campaigns that guide content writing and mockup creation.
version: "1.1.0"
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: architecture
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/conversion-patterns.md
      purpose: High-converting layout patterns for landing pages
    - path: libraries/section-library.md
      purpose: Section types optimized for conversion funnels
# CC2.x Skill Tool Configuration
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/conversion-patterns.md
        - libraries/section-library.md
    subroutines:
      ascii/wireframe-generation:
        libraries:
          - libraries/conversion-patterns.md
          - libraries/section-library.md
      conversion/path-mapping:
        libraries: []
      layout/above-fold-strategy:
        libraries:
          - libraries/conversion-patterns.md
          - libraries/section-library.md
      social/proof-placement:
        libraries:
          - libraries/conversion-patterns.md
          - libraries/section-library.md
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
# Input Manifest
inputs:
  required:
    - key: offer_description
      type: string
      description: "What is being promoted (product/service/lead magnet)"
    - key: target_audience
      type: string
      description: "Who the ads are targeting"
    - key: primary_cta_goal
      type: string
      description: "Primary action (call, form submission, purchase)"
    - key: ad_campaign_context
      type: string
      description: "Which platform, campaign type"
    - key: output_path
      type: path
      description: "Where to write wireframe deliverables"
  optional:
    - key: existing_ad_copy
      type: string
      description: "Existing ad copy or messaging"
    - key: social_proof_available
      type: string
      description: "Testimonials, stats, badges available"
    - key: form_requirements
      type: string
      description: "Lead capture fields if form is CTA"
routes:
  default:
    - layout/above-fold-strategy
    - conversion/path-mapping
    - social/proof-placement
    - ascii/wireframe-generation
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" arch-design-landing-wireframe "$ARGUMENTS" --page 10`


# Create Landing Page Wireframe
## Subroutines
| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `ascii/wireframe-generation` | Build the complete single-page ASCII wireframe with compression strategy. | The conversion path, above-fold strategy, CTA hierarchy, and proof placement are ready to assemble. | yes | sections, cta_strategy, social_proof_map | ASCII wireframe with section annotations |
| `conversion/path-mapping` | Map visitor journey from ad click to conversion. | The ad promise, landing expectation, primary conversion, secondary conversion, and exit intent need conversion-path documentation. | yes | offer, target_audience, primary_cta, campaign_context | conversion path documentation |
| `layout/above-fold-strategy` | Define the critical top 600-800 pixels for conversion impact. | The hero needs message-match, CTA, trust-signal, and supporting-visual placement. | yes | offer, primary_cta, trust_signals | above-fold layout specification |
| `social/proof-placement` | Place social proof by conversion stage. | Testimonials, stats, ratings, badges, or media proof need strategic page placement. | yes | available_proof, primary_cta | social proof placement map |
> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss — handoff inputs and business assets will not be loaded.
## Dispatch and Local Planning
See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`
When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.
When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route for a full landing page wireframe, or choose a narrower advertised subroutine when the objective clearly names one. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Purpose

Creates conversion-first wireframes for advertising landing pages optimized for paid traffic. Unlike traditional websites, these pages eliminate navigation, prioritize above-the-fold conversion, compress content length, and strategically place social proof to maximize conversion rates from ad campaigns.

## When This Skill Is Used

Orchestrator spawns arch-agent with this skill when:
- Creating landing pages for paid advertising campaigns (Google Ads, Facebook Ads)
- Building conversion-focused pages without site navigation
- Optimizing single-page funnels for specific offers
- A/B testing variations need structural templates

## Input

What this skill needs to start:

- **Required:** Offer description (what's being promoted)
- **Required:** Target audience (who the ads are targeting)
- **Required:** Primary CTA goal (call, form submission, purchase)
- **Required:** Ad campaign context (which platform, campaign type)
- **Optional:** Existing ad copy or messaging
- **Optional:** Social proof available (testimonials, stats, badges)
- **Optional:** Form requirements (lead capture fields)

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

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

**This step runs first, before any other work.**

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### 1. Input Validation (BLOCKING)

Before proceeding, verify all required inputs.

**Required Inputs:**
- [ ] Offer description: [value or MISSING]
- [ ] Target audience: [value or MISSING]
- [ ] Primary CTA goal: [value or MISSING]
- [ ] Ad campaign context: [value or MISSING]

**Validation Process:**

1. **Check provided inputs** - Verify each required input was passed by orchestrator
2. **Search for missing inputs** - If any required input is missing:
   - Check `/.spec/shared/business/campaigns/` for campaign info
   - Check `/.spec/shared/business/goals/` for objectives and audience
   - Check orchestrator context for offer details
3. **HALT if still missing** - If any required input is MISSING after search:
   - Do not proceed with invented data
   - Return immediately: "HALT: MISSING_INPUT: [list of missing inputs]"
   - Orchestrator will gather inputs and re-spawn

**Required output (before proceeding to Step 2):**

Output this validation block before any processing:

```
INPUT VALIDATION
================
✓ Offer: Free HVAC inspection + 10% service discount
✓ Target audience: Homeowners 35-65, household income $75K+
✓ Primary CTA: Phone call for appointment
✓ Campaign: Google Search Ads - emergency HVAC repair
✓ Social proof available: 4.9 Google rating, 500+ reviews, BBB A+
✓ Form fields: Name, Phone, Address, Issue description

Status: ALL VERIFIED - Proceeding to Step 2
```

Or if missing inputs:

```
INPUT VALIDATION
================
✓ Offer: Free consultation
✗ Target audience: MISSING - searched /.spec/shared/business/goals/
✗ Primary CTA: MISSING - no campaign context found
✓ Campaign: Facebook Ads

Status: HALT - MISSING INPUTS
HALT: MISSING_INPUT: [Target audience, Primary CTA goal]
Reason: Cannot optimize conversion structure without knowing who to convert and to what action
```

### Execution Progress Tracking

Output a progress checklist at key milestones (after validation, before writing, after completion), covering Steps 1-11 in this format:

```
PROGRESS: Step 2 of 11 - Analyzing Conversion Path
[✓] Step 1: Input Validation
[→] Step 2: Analyze Conversion Path (IN PROGRESS)
[ ] Step 3: Define Above-Fold Strategy
[ ] (remaining steps through Step 11: Write Execution Log)
```

### 2. Analyze Conversion Path

Use `subroutines/conversion/path-mapping.md` to map the visitor journey from ad click to conversion (ad scent, landing expectation, primary conversion, secondary conversion, exit intent) and to document message match from ad to page.

### 3. Define Above-Fold Strategy

Use `subroutines/layout/above-fold-strategy.md` for the required hero elements, the space-allocation percentages, and the no-navigation rules that keep the top 600-800 pixels focused on conversion.

### 4. Structure Social Proof Placement

Use `subroutines/social/proof-placement.md` to place proof by conversion stage — immediate trust above fold, consideration proof mid-page, trust badges near the form/CTA — and to distribute it across the page instead of clustering it in one section.

### 5. Design Form/CTA Hierarchy

Commit to one primary action — call OR form, never both equally weighted — repeated 2-3 times down the page with identical color, message, and prominence.

Use `libraries/conversion-patterns.md` (Form Sections, CTA Sections) and `libraries/section-library.md` (sections 8-11) for field limits, benefit-driven form labels and submit copy, privacy notes, click-to-call requirements, phone font sizing, hours display, and callback fallbacks.

### 6. Map Objection Handling

Landing pages must preemptively address why visitors DON'T convert:

**Common Objections:**
- "Is this legitimate?" → Trust signals, social proof
- "Is it worth it?" → Benefit bullets, value proposition
- "What if I'm not satisfied?" → Guarantee, money-back promise
- "Why should I choose you?" → Differentiators, unique selling points
- "What happens next?" → Process steps, expectations

Each section should counter an objection. Document which objection each section addresses.

### 7. Create ASCII Wireframe

Build complete single-page wireframe showing compression strategy.

Use `subroutines/ascii/wireframe-generation.md` for the standard landing page ASCII structure, section annotation rules, and ASCII validation obligations.

### 8. Reference Conversion Patterns

Load `libraries/conversion-patterns.md` for proven high-converting layouts (hero, benefits, social proof, form, CTA, urgency/scarcity, FAQ, footer).

Use these patterns as starting points. Document any deviations in wireframe notes.

### 9. Write Wireframe File

Use `kit/wireframe.template.md` format.

The wireframe must follow this structure:

1. **Page Wireframe (Full Page ASCII)** - Complete page layout showing all sections
2. **Section Explanations** - Purpose, Content, Conversion Role for each section
3. **Conversion Notes** - Objection mapping, CTA strategy, social proof rationale

**Format:**
```markdown
## Page Wireframe (Full Page ASCII)
[Complete ASCII wireframe showing compressed single-page layout]

## Section Explanations
### [Section Name]
**Purpose**: Why this section exists
**Content**: What should go here
**Conversion Role**: Which objection this addresses or conversion stage this supports

### [Next Section]
...

## Conversion Notes
**Primary CTA Strategy**: [How CTAs are distributed]
**Social Proof Strategy**: [Where trust elements appear]
**Objection Handling**: [Which sections address which objections]
**Mobile Optimization**: [Critical mobile-first considerations]
```

### 10. Validate Against Checklist

Run through validation before completing.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Conventional path examples are illustrative only, not authoritative.

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Offer, audience, CTA goal
- **Deliverables Created**: Path to wireframe file
- **Conversion Strategy**: Above-fold approach, CTA placement, social proof strategy
- **Handoff Notes**: What writer needs to know about conversion optimization

### Return Format (CC2.x Uniform)

**Return only this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Pre-Write Size Check

**Before writing deliverable content**, estimate your output:

### Estimation Formula

| Content Type | Tokens Each |
|--------------|-------------|
| Landing page wireframe | ~1200-1500 |
| ASCII diagram | ~300 |
| Section specification | ~200 |
| Conversion notes | ~500 |

### Size Decision

| Deliverable Size | Action |
|------------------|--------|
| < 20K tokens | Ideal - write complete wireframe |
| 20-30K tokens | Single landing page should never exceed this |
| > 30K tokens | ERROR - landing pages are single-page by design |

Typical landing page: 1 wireframe = ~2K-3K tokens (well under limit)

## Output

### Deliverable Location

`/.spec/workspaces/[workspace]/deliverables/architecture/wireframes/landing-pages/[campaign-name]/`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/architecture/arch-design-landing-wireframe/2026-01-22-spring-campaign.md`

### Structure

```
wireframes/landing-pages/[campaign-name]/
|-- landing-page.md        # Single-page wireframe
`-- conversion-notes.md    # Strategy documentation
```

### Format

Load `kit/wireframe.template.md` and populate with conversion-first structure.

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/architecture/arch-design-landing-wireframe/`
- [ ] Log includes Summary, Deliverables, Conversion Strategy, Handoff Notes
- [ ] Agent output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Input Validation
- [ ] INPUT VALIDATION block was OUTPUT (not just checked internally)
- [ ] All required inputs show ✓ status with actual values
- [ ] No invented data used for missing inputs

### Wireframe Structure
- [ ] Full page ASCII diagram shows complete compressed layout
- [ ] Section explanations include Purpose, Content, Conversion Role
- [ ] Conversion Notes document CTA strategy and objection handling
- [ ] No navigation menu included (conversion-focused)
- [ ] Primary CTA appears 2-3 times minimum

### Conversion Optimization
- [ ] Above-fold section includes: H1, value prop, CTA, trust signal
- [ ] H1 matches ad promise (message continuity)
- [ ] Social proof distributed strategically (not clustered)
- [ ] Each section addresses a conversion objection
- [ ] Form fields minimal (3-5 max) if form is CTA
- [ ] Phone number prominent if phone is CTA
- [ ] Page length compressed (target 3-5 screen heights)
- [ ] Footer minimal (no navigation, legal only)

### Landing Page Characteristics
- [ ] No main navigation menu
- [ ] Single primary CTA (not multiple competing actions)
- [ ] Every section drives toward conversion
- [ ] Mobile-first CTA placement considered
- [ ] Trust signals appear before major conversion points
- [ ] Page flows logically from awareness → consideration → conversion

## Quality Criteria

**Good landing page wireframes:**
- Crystal clear above-fold CTA
- Message match from ad to H1
- Strategic social proof placement
- Minimal friction (short form, clear process)
- Every section has conversion purpose
- Mobile CTA accessibility

**Bad landing page wireframes:**
- Navigation menu that lets visitors leave
- Multiple competing CTAs
- Social proof buried below fold
- Long forms (8+ fields)
- Generic H1 that doesn't match ad
- Sections without conversion purpose

## Handoff Requirements

The writer (write-agent) needs:

- Path to wireframe file
- Original ad copy or promise (for message match)
- CTA goal and priority
- Available social proof (testimonials, stats)
- Objection handling map
- Form field requirements
- Any guarantee or offer details
