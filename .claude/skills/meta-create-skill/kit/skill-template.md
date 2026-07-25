---
name: [prefix]-[action]-[object]  # e.g., arch-create-wireframe, dev-build-astro
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  [Clear, discoverable description. Write 2-4 sentences (40-80 words) with specific outputs, domains, and methods.]
model: sonnet
tools: Read, Write, Glob, Grep
output-type: artifact
workspace: [arch|cast|design|dev|meta|test|write]

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

kit:
  quickref: kit/quickref.md
libraries:
  required: []
# If libraries.required is non-empty, add one context_loading block:
# context_loading:
#   mode: legacy_full
# OR, only when every full/subroutine target is explicitly bound:
# context_loading:
#   mode: conditional
#   always:
#     libraries: []
#   targets:
#     full:
#       libraries: []
#     subroutines:
#       units/service-page:
#         libraries: []

# Input Manifest (handoff.inputs.* contract)
# OPTIONAL: Only add when the contract is accurate. Skills work without it.
# When present, hooks enforce required inputs and harden `type: path`.
# See: /.claude/workflow/orchestrator/input-manifest.md
#
# inputs:
#   required:
#     - key: example_path
#       type: path                        # string|path|boolean|number|integer|array|enum|object
#       description: "Example input file"
#   optional:
#     - key: include_nav
#       type: boolean
#       default: true
#  # one_of:                               # any_of|exactly_one (optional)
#  #   - mode: any_of
#  #     keys: [design_system_path, use_smart_defaults]
#  #     description: "Provide a design system path OR set use_smart_defaults=true"
#   variants:
#     - when:
#         subroutines: ["units/service-page"]
#       required:
#         - key: unit_spec_path
#           type: path
#           description: "Unit spec YAML for the specific page"
---

# [Skill Name]

<!-- Cross-skill invocation: when body prose directs execution of another registered skill,
     append this sentence verbatim: Cross to that skill through the canonical lane: draft the
     handoff with `.claude/hooks/infrastructure/handoff-resolver.ts` and spawn through `Agent`.
     Native `Skill` invocation is rejected by design. -->

## Purpose

See: `/.claude/skills/_shared/craftsmanship.md`

[2-3 sentences: what this produces and why it's valuable]

## When This Skill Is Used

Orchestrator spawns [agent] with this skill when:
- [Trigger condition 1]
- [Trigger condition 2]

## Targeted Apply-Change Slot

Artifact-producing `arch-`, `design-`, `dev-`, and `write-` skills should include `subroutines/targeted/apply-change.md` as a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`. Other categories may include it when the skill can safely participate in mini-blueprint walks.

When this slot is emitted, add the matching `## Subroutines` catalog row:

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `targeted/apply-change` | Thin wrapper over the shared focused-change skeleton for existing artifact edits. | A bounded artifact change is requested without rerunning the full skill pipeline. | yes | [artifact_path] | affected_files |

## Dispatch

This skill has no subroutines; it always executes the whole-skill path documented below. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Input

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

### Required Inputs (from handoff)

- [Required input 1]
- [Required input 2]

### Optional Inputs (from handoff)

- [Optional input 1] (null if not provided)
- [Optional input 2] (null if not provided)

**Note:** This skill receives resolved inputs. It does NOT search for missing inputs. If required inputs are missing, it MUST HALT.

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

### Step 0.5: Semantic Discovery (when path-based inputs present)

If the handoff includes path-based inputs (`business_data_path`, `media_path`, or similar) -- *required so downstream steps operate on real business assets instead of placeholders*:

1. For `business_data_path`: discover relevant business data per [business-data-discovery.md](../_shared/business-data-discovery.md).
   **Data categories for this skill:** [list categories relevant to this skill's domain]
2. For other path-based inputs: invoke `discovery/semantic-search` to find relevant content within the path.
   Read: `/.claude/skills/_shared/subroutines/discovery/semantic-search.md`

Skip any categories already provided via explicit handoff inputs. If no path-based inputs exist, skip this step entirely.

### Input Validation (BLOCKING)

See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

Required inputs for this skill:
- [ ] [Input 1]: [value or MISSING]
- [ ] [Input 2]: [value or MISSING]

If ANY required input is missing:
`HALT: MISSING_INPUT: [list]`

### 1. [First Step]

[Specific, actionable instruction - SINGLE FLOW, no mode branching]

### 2. [Second Step]

[Include decision criteria if applicable - based on INPUT VALUES, not mode]

### 3. [Third Step]

[Continue as needed]

### 4. [Fourth Step]

[Aim for 5-10 steps total]

## Output

### Deliverable Location (artifact-type skills)

Write to a path under `handoff.outputs.deliverable_path` or `handoff.outputs.deliverable_dir` as provided by orchestrator.

### Structure

```
[output_path]/
|-- [primary-deliverable].md
\-- [secondary-deliverable].md (if applicable)
```

### Format

```markdown
---
created: [YYYY-MM-DD]
skill: [prefix]-[skill-name]
status: draft
---

# [Deliverable Title]

## [Section 1]

[Content structure]

<!-- METADATA -->
<!-- Everything below is producer-internal metadata per the deliverable metadata boundary convention -->

## Handoff Notes

- Completed: [what was done]
- Decisions: [choices made and why]
- Open: [questions or incomplete items]
```

## Validation Checklist

Before completing, verify:

### Input Validation
- [ ] Step 0 (Load Handoff) executed first
- [ ] Input Validation block printed and verified
- [ ] No invented data used for missing inputs (HALT instead)

### Deliverable Quality
- [ ] Output file exists at correct path
- [ ] All frontmatter fields populated (no placeholders)
- [ ] [Domain-specific check 1]
- [ ] [Domain-specific check 2]
- [ ] [Domain-specific check 3]
- [ ] Handoff Notes section included with all three items
- [ ] No placeholder text remains

## Quality Criteria

**Good outputs:**
- [Quality indicator 1]
- [Quality indicator 2]
- [Quality indicator 3]

**Bad outputs:**
- [Anti-pattern 1]
- [Anti-pattern 2]
- Mode detection or branching logic in skill
- Searching for missing inputs instead of HALT

## Handoff Requirements

The receiving agent needs:

- [What context to pass along]
- [What decisions were made]
- [What's incomplete or needs attention]
