---
name: meta-create-extension
description: |
  Creates declarative extension definitions for blueprint composition. Normalizes extension intent into inserted phases and target-phase contributions, validates referenced skills, routes and route subroutines before writing, routes missing capabilities to the owning meta skill, and emits only the two registry files required for a schema-valid extension.
version: 1.0.0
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
    - key: extension_intent
      type: string
      description: "Operator request describing the extension to define"
  optional:
    - key: extension_id
      type: string
      description: "Kebab-case extension id when already chosen"
    - key: version
      type: string
      description: "Extension semantic version; defaults to 1.0.0"
    - key: phases
      type: array
      description: "Optional candidate inserted extension phases"
    - key: contributions
      type: array
      description: "Optional target-phase contributions"
    - key: candidate_target_blueprints
      type: array
      description: "Blueprint paths or package-qualified names used to validate contributions"
routes:
  default:
    - analysis/intent-normalization
    - validation/sufficiency-analysis
    - finalize/write-definition
    - finalize/routed-report
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-extension "$ARGUMENTS" --page 10`


# Create Extension

## Purpose

Create a definition-only extension under `.claude/extensions/<id>/`. The skill plans inserted phases and target-phase contributions, validates that every referenced skill-side execution target already exists, and writes only `extension.yaml` plus `extension.md` when sufficiency is clean.

## Hard Rule

Never create or edit a skill, consumer subroutine, blueprint, hook, schema, runtime mechanism, or workspace state. Missing phase skills route to `meta-create-skill`. Missing inserted-phase routes and route subroutines route to `meta-update-skill-subroutines`. Missing contribution target phases route back to `meta-create-extension` as an operator input correction. The output definition is written only after all referenced execution targets are sufficient.

## Startup Contract

Read the handoff JSON from `$ARGUMENTS` before any planning or file writes.

1. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
2. Validate `$schema: handoff-v1`.
3. Resolve `handoff.inputs.*` and `handoff.outputs.*`.
4. Require `handoff.inputs.extension_intent`.
5. Resolve the extension output directory as `.claude/extensions/<id>/` after intent normalization.
6. Halt with `INVALID_HANDOFF` when required fields or output authority are missing.

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `analysis/intent-normalization` | Normalize the operator request into a concrete extension definition candidate. | Every whole-skill run before sufficiency checks. | ordered-only | extension_intent, optional phases, optional contributions | normalized extension draft |
| `validation/sufficiency-analysis` | Prove referenced skills, routes and route subroutines exist before writing. | After intent normalization and before any output write. | ordered-only | normalized extension draft, candidate target blueprints | sufficiency findings |
| `finalize/routed-report` | Emit owner-routed blocking gaps and stop without writing a definition. | Sufficiency analysis finds any missing skill, route, route subroutine, or contribution target phase. | ordered-only | sufficiency findings | halt report |
| `finalize/write-definition` | Write `extension.yaml` and `extension.md` for a clean candidate. | Sufficiency analysis is clean. | ordered-only | normalized extension draft | extension registry files |

## Dispatch and Local Planning

When the resolved route carries entries, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to the whole-skill path.

When the resolved route carries no entries, run the whole-skill pipeline:

1. `analysis/intent-normalization`
2. `validation/sufficiency-analysis`
3. `finalize/routed-report` when sufficiency has blocking gaps
4. `finalize/write-definition` when sufficiency is clean
5. Inline verification

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["analysis/intent-normalization", "validation/sufficiency-analysis", "finalize/routed-report|finalize/write-definition"]
  rationale: "whole-skill extension definition pipeline"
```

## Extension Definition Contract

Write exactly these files on a clean run:

- `.claude/extensions/<id>/extension.yaml`
- `.claude/extensions/<id>/extension.md`

The manifest must use the schema field inventory from `.claude/schemas/extension.schema.yaml`: `id`, `version`, `description`, `activation_mode`, `nesting`, `phases`, and `contributions`. Use `activation_mode: insert-or-skip` and `nesting: forbidden`.

`extension.md` must include `## Phase Contracts` with a `### Coverage` table using only the `produced_by` and `consumed_by` columns for extension-internal phase boundaries.

## Inline Verification

After writing the two files, run:

```bash
bun .claude/hooks/tests/test-extension-verify-gates.ts
```

If the verifier reports findings, fix only the authored extension files and rerun the same command. Do not change the extension verifier, runtime composition, blueprints, or the production fixture to make the output pass.

## Return Format

On success, return only:

```text
DONE
Extension: .claude/extensions/<id>/
```

On routed insufficiency, return:

```text
HALT: EXTENSION_SUFFICIENCY_GAP
Report: [structured routed report]
```

## Validation Checklist

- [ ] Handoff loaded before planning.
- [ ] Extension id matches `^[a-z][a-z0-9-]*$`.
- [ ] Missing phase skills routed to `meta-create-skill`, not scaffolded.
- [ ] Missing inserted-phase routes and route subroutines routed to `meta-update-skill-subroutines`, not edited.
- [ ] Missing contribution target phases routed to `meta-create-extension` input correction, not blueprint edits.
- [ ] Contributions name at least one candidate target blueprint.
- [ ] `extension.yaml` contains only schema-valid extension fields.
- [ ] `extension.md` uses the extension `### Coverage` table grammar.
- [ ] `bun .claude/hooks/tests/test-extension-verify-gates.ts` passes after writing.
