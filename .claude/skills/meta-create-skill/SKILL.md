---
name: meta-create-skill
description: |
  Builds new skills with complete folder structures and SKILL.md definitions. Generates validation checklists, numbered process steps, input specifications, and quality criteria. Scaffolds template directories and reference guides following framework robustness patterns. Use it whenever the framework needs a new skill folder rather than an edit to an existing skill.
version: 1.1.0
_schema_version: "3.0.1"
model: claude-opus-5-5
effort: medium
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: meta
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
inputs:
  required:
    - key: name
      type: string
      description: "Skill name suffix (lowercase-hyphenated, with [prefix]- prefix)"
    - key: description
      type: string
      description: "One sentence describing what this skill produces"
    - key: output-type
      type: enum
      values: [artifact, log]
      description: "Output type"
    - key: process-steps
      type: array
      description: "5-10 actionable process steps"
    - key: validation-checks
      type: array
      description: "3+ domain-specific verification items"
  optional:
kit:
  quickref: kit/quickref.md
  skill-template: kit/skill-template.md
  partitioned-skill-template: kit/partitioned-skill-template.md
  quickref-template: kit/quickref-template.md
  unit-subroutine-template: kit/unit-subroutine-template.md
  contracts-template: kit/contracts-template.md
libraries:
  required:
    - path: libraries/semantic-description-guide.md
      purpose: skill description writing guide
    - path: libraries/skill-quickref.md
      purpose: Quick reference for skill creation patterns
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/semantic-description-guide.md
        - libraries/skill-quickref.md
    subroutines:
      phases/whole-skill-default:
        libraries:
          - libraries/semantic-description-guide.md
          - libraries/skill-quickref.md
      semantic/description-generation:
        libraries:
          - libraries/semantic-description-guide.md
      validation/placeholder-scanning:
        libraries: []
routes:
  default:
    - phases/whole-skill-default
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-skill "$ARGUMENTS" --page 10`


# Create Skill

## Purpose

Generate complete, ready-to-use skill folders following framework robustness patterns. The skill keeps Direct Mode usable by selecting `phases/whole-skill-default` when the resolved route carries no entries and required creation inputs are present.

## Startup Contract

Before dispatching or local-planning, read the handoff JSON from `$ARGUMENTS`, validate `$schema: handoff-v1`, resolve `handoff.inputs.*`, `handoff.outputs.*`, and required input paths, then run startup checks before any output is written. Write execution logs exactly to `handoff.outputs.log_path`.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `phases/whole-skill-default` | Execute the full skill creation pipeline. | Direct Mode/default creation or full generated skill output. | no | name, description, output-type, process-steps, validation-checks | skill folder, SKILL.md, quickref, log |
| `semantic/description-generation` | Apply description-writing principles for discoverable skill descriptions. | A description needs optimization or surgical regeneration. | yes | draft description, skill purpose | optimized description |
| `validation/placeholder-scanning` | Scan generated output for remaining placeholder text. | Generated skill files need placeholder validation. | yes | generated skill folder | placeholder findings |

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When the resolved route carries no entries, local-plan from `handoff.objective` plus resolved inputs. Choose `phases/whole-skill-default` when `name`, `description`, `output-type`, `process-steps`, and `validation-checks` are present. Choose `semantic/description-generation` or `validation/placeholder-scanning` only when the objective clearly names that surgical rerun. Halt with `NEEDS_CLARIFICATION` when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Universal Rules

| rule | invariant | executable owner |
|---|---|---|
| Startup first | Handoff load, schema validation, input resolution, and log path resolution happen before targeted dispatch or local planning. | `SKILL.md`, all subroutines |
| Whole-skill first-class | Small single-purpose skills use the whole-skill template without a catalog. | `phases/whole-skill-default`, `kit/skill-template.md` |
| Partition only when needed | Repeated units, branches, phases, or target-specific procedures use the partitioned template. | `phases/whole-skill-default`, `kit/partitioned-skill-template.md` |
| Route-selected targets | Generated partitioned skills select targets through `routes:` maps resolved from the phase `route:` key or `handoff.route`, never a handoff-carried target field. | `phases/whole-skill-default`, templates |
| Semantic descriptions | Skill descriptions remain 40-80 words, specific, discoverable, and disambiguated from neighbors. | `semantic/description-generation`, `libraries/semantic-description-guide.md` |
| Placeholder gate | Generated files contain no placeholder text before success. | `validation/placeholder-scanning` |
| Required scaffolding | Every generated skill includes `scripts/.gitkeep` and `kit/quickref.md`. | `phases/whole-skill-default` |
| Focused-change default | Generated artifact-producing `arch-`, `design-`, `dev-`, and `write-` skills include `targeted/apply-change` as a default subroutine wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md`; other prefixes may include it when the generated skill can participate in mini-blueprint walks. | `phases/whole-skill-default`, templates |

## Prohibited Operations

| prohibition | rationale | enforcement owner |
|---|---|---|
| Inventing missing skill inputs | Generated skills must reflect real requested work. | startup, `phases/whole-skill-default` |
| Adding subroutines just to be safe | Whole-skill output remains valid and simpler when there are no branches or repeated units. | `phases/whole-skill-default` |
| Omitting targeted apply-change from artifact-producing categories | Mini-blueprint walks require a bounded edit surface for produced artifacts. | `phases/whole-skill-default`, templates |
| Recreating singular selected-target fields | The framework contract uses plural ordered arrays. | templates, final placeholder/residue scan |
| Leaving placeholders or TODO markers | Generated skills must be ready to use. | `validation/placeholder-scanning` |
| Duplicating template prose across generated branches | Branch-specific procedure belongs in subroutines. | `kit/partitioned-skill-template.md` |
| Updating existing skills through this creator | Existing skill updates use direct edits or update-skill-subroutines. | `kit/orchestration.md` |

## Final Verification

Before completing, verify the generated folder exists, `SKILL.md` and `kit/quickref.md` exist, placeholders are absent, the execution log exists, and the return is only:

```text
DONE
Log: [handoff.outputs.log_path]
```

For this migration, also run the two-trial self-test, then `bun run skills:scan --json`, `bun run hooks:typecheck`, and `bun run framework:verify` from the framework repository.

## Sources

- `/.claude/workflow/skill-shape-contract.md#mode-independent-dispatch`
- `/.claude/workflow/skill-shape-contract.md#omitted-target-local-planning`
- `/.claude/workflow/skill-shape-contract.md#skill-md-allowed-content`
- `/.claude/workflow/skill-shape-contract.md#plural-subroutines-field`
- `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
- `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`
- `kit/orchestration.md`
- `kit/skill-template.md`
- `kit/partitioned-skill-template.md`
- `kit/quickref-template.md`
- `kit/contracts-template.md`
- `libraries/semantic-description-guide.md`
- `libraries/skill-quickref.md`
