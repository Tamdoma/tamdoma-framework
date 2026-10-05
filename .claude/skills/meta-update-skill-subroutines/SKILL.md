---
name: meta-update-skill-subroutines
model: claude-opus-5-5
effort: medium
version: 1.1.0
_schema_version: "3.0.1"
description: |
  Adds and updates subroutines in existing tamdoma skills deterministically. Enforces dispatcher-compatible paths with exactly two kebab-case segments like analytics/ga4 or units/service-page. Validates YAML specs against hard gates for ID format, target path, and required sections. Updates SKILL.md subroutine tables with lexicographic ordering. Creates feature subroutines, prep subroutines for unit extraction, and unit writers for parallel execution. Halts on missing inputs rather than inferring or improvising.
output-type: artifact
workspace: meta
tools: Read, Write, Edit, Glob, Grep, Bash
inputs:
  optional:
    - key: subroutine_spec_path
      type: path
      description: "Path to YAML spec file (mutually exclusive with subroutine_spec)"
    - key: subroutine_spec
      type: string
      description: "Inline YAML spec content (mutually exclusive with subroutine_spec_path)"
    - key: context_targets
      type: object
      description: "Required when the target skill uses context_loading.mode: conditional; maps new subroutine targets to complete library load sets"
  one_of:
    - mode: exactly_one
      keys: [subroutine_spec_path, subroutine_spec]
      description: "Provide exactly one: subroutine_spec_path OR subroutine_spec"
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
kit:
  quickref: kit/quickref.md
  templates: kit/feature-subroutine-template.md
  spec-template: kit/subroutine-spec-template.yaml
libraries:
  required:
    - path: libraries/subroutine-spec-schema.md
      purpose: Full schema documentation for spec validation
    - path: libraries/dispatcher-contract.md
      purpose: Orchestrator path rules and ID format requirements
context_loading:
  mode: conditional
  always:
    libraries:
      - libraries/dispatcher-contract.md
  targets:
    full:
      libraries:
        - libraries/subroutine-spec-schema.md
    subroutines:
      migration/legacy-structure:
        libraries: []
      spec/validate-schema:
        libraries:
          - libraries/subroutine-spec-schema.md
      updater/skill-table:
        libraries: []
      writer/subroutine-file:
        libraries:
          - libraries/subroutine-spec-schema.md
routes:
  default:
    - spec/validate-schema
    - migration/legacy-structure
    - updater/skill-table
    - writer/subroutine-file
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-update-skill-subroutines "$ARGUMENTS" --page 10`


# meta-update-skill-subroutines

## Purpose

Deterministically add or update subroutines in existing skills. This skill enforces dispatcher-compatible file placement, consistent documentation in the target skill's SKILL.md table, and explicit input/output specifications. It prevents improvisation by requiring a complete subroutine spec and halting when required fields are missing.

It also preserves blueprint Phase Contracts when a created or updated subroutine is hard-pinned by a blueprint phase, or when the subroutine changes phase-level input/output semantics that downstream phases rely on.

## When to Use

- Adding a new feature subroutine to an existing skill
- Adding unit writer subroutines for parallel execution
- Adding prep subroutines for unit extraction or manifest initialization
- Adding validation or semantic subroutines
- Updating an existing subroutine's definition (with explicit overwrite policy)
- Migrating legacy subroutine structures to the flat format

**Convention:** Subroutines producing markdown deliverables consumed by downstream skills must set `metadata_boundary: true` in their spec and include `<!-- METADATA -->` in output (per `_shared/subroutines/conventions/deliverable-metadata-boundary.md`).

## When NOT to Use

- **Creating a new skill from scratch**: Use `meta-create-skill` instead
- **Major skill restructuring**: Manual editing is more appropriate
- **Changing skill frontmatter or process sections**: Edit SKILL.md directly
- **Renaming a skill**: Not supported; create new and migrate

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `migration/legacy-structure` | Migrate old subroutine patterns (nested folder structures like `subroutines/forms/formspark/SUBROUTINE.md`) to the new flat structure (`subroutines/forms/formspark.md`). Updates the SKILL.md table accordingly. |  | yes | target_skill_path, migration_policy, preserve, rename, delete |  |
| `spec/validate-schema` | Validate a subroutine spec YAML against the required schema, enforcing hard gates for ID format, target path validity, and content completeness. Returns a validation report with pass/fail status and specific errors. |  | yes | spec_content, analytics/ga4, forms/contact/formspark, analytics, /.claude/skills/dev-build-astro |  |
| `updater/skill-table` | Update the target skill's SKILL.md file to add or update an entry in the Subroutines table. Enforces stable ordering (lexicographic by ID) and respects the overwrite policy. |  | yes | target_skill_path, subroutine_id, purpose, use_when, multi_fit |  |
| `writer/subroutine-file` | Generate a subroutine markdown file from a validated spec by selecting the appropriate template, substituting all placeholders with spec values, and writing to the dispatcher-compatible path. |  | yes | validated_spec, target_skill_path, partition, name, feature |  |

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

## Input Validation (BLOCKING)

### Step 1: Check Provided Inputs

Exactly ONE of the following must be provided:

- [ ] `subroutine_spec_path`: [path or MISSING]
- [ ] `subroutine_spec`: [inline YAML or MISSING]

### Step 2: HALT if Missing

If NEITHER input is provided:
```
HALT: MISSING_INPUT: [subroutine_spec]
```

**Do not search for specs.** The orchestrator resolves inputs; skills receive them.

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

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `subroutine_spec_path` | path | Path to YAML spec file (mutually exclusive with `subroutine_spec`) |
| `subroutine_spec` | yaml | Inline YAML spec content (mutually exclusive with `subroutine_spec_path`) |

**Contract**: Exactly one of `subroutine_spec_path` or `subroutine_spec` must be provided. If both are provided, prefer `subroutine_spec` (inline). If neither is provided, HALT.

### Subroutine Spec Schema (Required Fields)

| Field | Type | Description |
|-------|------|-------------|
| `subroutine_id` | string | Exactly `<partition>/<name>`, kebab-case |
| `target_skill_name` | string | Exact target skill name |
| `target_skill_path` | path | Path to skill folder under `/.claude/skills/` |
| `target_category` | string | Category folder name, must match path |
| `purpose` | string | One-line purpose for SKILL.md catalog |
| `use_when` | string | Concrete trigger for choosing this subroutine |
| `multi_fit` | string | One of `yes`, `no`, or `ordered-only` |
| `inputs_required` | array | List of inputs with name, type, description |
| `outputs_written` | array | List of outputs with path, description |
| `procedure_steps` | array | Explicit numbered procedure steps (no inference allowed) |
| `halt_conditions` | array | List of HALT conditions including MISSING_INPUT |
| `verification` | array | At least 3 binary verification checks |
| `direct_mode_or_whole_skill_impact` | string | Behavior impact summary, or `none` |
| `skill_table_update` | object | Exact `id`, `purpose`, `use_when`, `multi_fit`, optional `key_inputs`, optional `key_outputs` |

### Optional Spec Fields

| Field | Default | Description |
|-------|---------|-------------|
| `subroutine_kind` | `feature` | One of: `feature`, `prep`, `unit`, `data`, `analysis` |
| `overwrite_policy` | `halt` | One of: `halt`, `version`, `overwrite` |
| `log_path` | null | Explicit log path if subroutine creates separate log |
| `kit_updates` | null | List of kit file updates |
| `library_bindings` | null | List of library bindings |
| `context_targets` | null | Required when target skill uses `context_loading.mode: conditional` |

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When the resolved route carries entries, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

## Process

### Step 0: Load Handoff (BLOCKING)

This step runs before any other work.

1. Read handoff JSON from `$ARGUMENTS`
2. If `$ARGUMENTS` is empty: `HALT: MISSING_INPUT: [handoff_path]`
3. Validate `$schema` is `handoff-v1`
4. Extract `handoff.inputs.*` for all input paths
5. Extract output paths:
   - `handoff.outputs.log_path` (required)
   - `handoff.outputs.deliverable_path` (single-file output) OR
   - `handoff.outputs.deliverable_dir` (batch/multi-file output with `work.items`)
6. If handoff is invalid or missing required fields: `HALT: INVALID_HANDOFF`

### Step 1: Validate Inputs
- **Scope Fit Gate:** Read `## Scope Fit Gates` from `_principles/principles-meta.md`. Evaluate the proposed subroutine against the 3 subroutine gates. If any gate fails: `HALT: SCOPE_GATE_FAILED: [gate] - [reason]`
Run Input Validation (BLOCKING) above. Halt if spec is missing.

### Step 2: Parse Subroutine Spec
Load and parse YAML from `subroutine_spec_path` or `subroutine_spec`.

### Step 3: Validate Spec Schema
Dispatch to `spec/validate-schema` subroutine. This enforces:
- **ID Gating**: Exactly 2 kebab-case segments
- **Path Gating**: Target under `/.claude/skills/`, SKILL.md exists
- **Content Gating**: Required fields present, verification has 3+ items

If validation fails → HALT with specific errors.

### Step 4: Verify Target Skill Exists
Read `[target_skill_path]/SKILL.md`. If missing → HALT: INVALID_TARGET_SKILL.

### Step 4.1: Blueprint Phase Contract Impact Gate (BLOCKING)

Before writing the subroutine file or updating the target `SKILL.md`, inspect hard-pinned blueprint usage:

```bash
rg -n -g "blueprints/*.md" "skill: [target_skill_name]|- [subroutine_id]" .claude/workspaces
```

This gate is triggered when either condition is true:
- Any blueprint phase hard-pins the exact `subroutine_id` in `subroutines:`.
- The subroutine spec's `direct_mode_or_whole_skill_impact` is not `none` and the target skill appears in any blueprint phase.

When triggered:
1. Read each affected blueprint's `## Phase Contracts` section.
2. Determine whether the new or changed subroutine changes a cross-phase promise, artifact shape, source artifact, consumer artifact, failure mode, or barrier semantics.
3. Update the affected blueprint's Phase Contracts rows in the same pass as the subroutine change.
4. If the update introduces or depends on a `parallel-with` barrier, ensure paired blocking rows exist with `enforced_by: deterministic-deliverable-verification`, `blocks_at_kind: phase`, and `evidence: .claude/workflow/orchestrator/verification.md`.
5. Run `bun run contracts:verify` after blueprint edits.

If affected blueprint contracts cannot be updated from the provided spec, HALT before writing:

```
HALT: PHASE_CONTRACT_UPDATE_REQUIRED: [blueprint_path] [subroutine_id]
```

If `bun run contracts:verify` fails after the Phase Contracts update, HALT:

```
HALT: CONTRACTS_VERIFY_FAILED: [finding_kind] [blueprint_path]
```

### Step 5: Check for Existing Subroutine
Check if `[target_skill_path]/subroutines/[partition]/[name].md` exists.
Apply `overwrite_policy`:
- `halt`: If exists → HALT: SUBROUTINE_EXISTS
- `version`: If exists → Append `-v2` (or increment) to name
- `overwrite`: Continue and replace

### Step 6: Generate Subroutine File
Dispatch to `writer/subroutine-file` subroutine.
- Select template by `subroutine_kind`
- Substitute all placeholders with spec values
- Create partition directory if needed
- Write to: `[target_skill_path]/subroutines/[partition]/[name].md`

### Step 7: Update SKILL.md Table
Dispatch to `updater/skill-table` subroutine.
- Find `## Subroutines` section in target SKILL.md
- Add/update entry for subroutine_id
- Sort table entries lexicographically by ID

### Step 8: Update Target Skill Manifest (CONDITIONAL)

When the new subroutine requires additional inputs beyond the base skill's requirements, update the target skill's input manifest:

**If target skill has `inputs:` manifest in frontmatter:**
1. Ensure `inputs.optional` includes `subroutine` (string) if not already present
2. Add a `variants` entry for the new subroutine:
   ```yaml
   variants:
     - when:
         route: ["[route-name]"]
       required:
         - key: [input_key]
           type: [string|path|boolean|array|enum|object]
           description: "[description]"
   ```
3. Derive variant required inputs from `inputs_required` in the subroutine spec

### Step 8.1: Update Context Loading Contract When Conditional

If the target skill has `context_loading.mode: conditional`, the subroutine spec must provide `context_targets` for every new or changed callable subroutine. Verify each target key is lowercase `partition/name`, each referenced library is already present in `libraries.required[]`, and every callable subroutine remains covered. If context targets are missing or incomplete, HALT:

`HALT: MISSING_CONTEXT_TARGETS: conditional target skill requires explicit context_loading target bindings`

**If target skill has NO `inputs:` manifest:**
- Option A: Add minimal manifest with only subroutine-related contract
- Option B: Leave manifest absent and document in execution log: "Target skill lacks input manifest; subroutine inputs not enforced by hooks"

**Skip this step if:**
- Subroutine uses only the base skill's existing required inputs
- Subroutine spec has empty or null `inputs_required`

### Step 9: Optional Kit Updates
If `kit_updates` provided in spec:
- Add subroutine reference to kit/quickref.md
- Add any specified bindings

### Step 10: Verify Outputs
- Confirm subroutine file exists at expected path
- Confirm SKILL.md table contains entry
- Confirm all required sections present in subroutine file

### Return Format (CC2.x Uniform)

Return exactly this format:
```
DONE
Log: [handoff.outputs.log_path]
```

Do not include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Output

### Primary Output
- Subroutine file: `[target_skill_path]/subroutines/[partition]/[name].md`

### Secondary Output
- Updated: `[target_skill_path]/SKILL.md` (table entry added)

### Output Format
```
SUBROUTINE CREATION COMPLETE
============================
Target Skill: [target_skill_path]
Subroutine ID: [partition]/[name]
Kind: [feature|prep|unit|data|analysis]

Files Written:
✓ [target_skill_path]/subroutines/[partition]/[name].md
✓ [target_skill_path]/SKILL.md (table updated)
[✓|—] [target_skill_path]/SKILL.md (manifest updated|no manifest|no new inputs)

Verification:
✓ File exists at dispatcher-compatible path
✓ SKILL.md table entry present
✓ All required sections present
✓ Manifest updated OR documented as absent
```

## Validation Checklist

- [ ] Subroutine spec provided (not invented)
- [ ] Subroutine ID has exactly 2 segments separated by `/`
- [ ] Both ID segments are kebab-case (lowercase, hyphens only)
- [ ] Target skill path is under `/.claude/skills/`
- [ ] Target skill name is provided
- [ ] Target SKILL.md exists
- [ ] Hard-pinned blueprint usage checked before writing
- [ ] Affected blueprint Phase Contracts updated in the same pass, or `PHASE_CONTRACT_UPDATE_REQUIRED` halt emitted before writing
- [ ] `bun run contracts:verify` passes after any blueprint Phase Contracts edit
- [ ] purpose is non-empty
- [ ] use_when is non-empty
- [ ] multi_fit is one of `yes`, `no`, `ordered-only`
- [ ] inputs_required is non-empty array
- [ ] outputs_written is non-empty array
- [ ] halt_conditions includes MISSING_INPUT
- [ ] verification has at least 3 items
- [ ] direct_mode_or_whole_skill_impact is provided
- [ ] skill_table_update includes `id`, `purpose`, `use_when`, and `multi_fit`
- [ ] Subroutine file written to correct path
- [ ] SKILL.md table updated with new entry
- [ ] Table entries are sorted lexicographically
- [ ] If subroutine adds inputs: target manifest updated OR documented as missing
- [ ] If target skill is conditional: `context_loading.targets.subroutines` updated from explicit `context_targets`

## Quality Criteria

### Good: Deterministic Spec
```yaml
subroutine_id: analytics/ga4
target_skill_name: dev-build-astro
target_skill_path: /.claude/skills/dev-build-astro
target_category: dev
purpose: Add GA4 tracking to Astro projects
use_when: The target Astro project needs GA4 analytics wired into the build
multi_fit: ordered-only
inputs_required:
  - name: project_path
    type: path
    description: Root path of Astro project
outputs_written:
  - path: "[project_path]/src/components/Analytics.astro"
    description: GA4 tracking component
halt_conditions:
  - "HALT: MISSING_INPUT: [project_path]"
verification:
  - "Analytics.astro file exists"
  - "Component contains gtag script"
  - "No TypeScript errors"
direct_mode_or_whole_skill_impact: "none"
skill_table_update:
  id: analytics/ga4
  purpose: Add GA4 tracking to Astro projects
  use_when: The target Astro project needs GA4 analytics wired into the build
  multi_fit: ordered-only
  key_inputs: project_path
  key_outputs: Analytics component
```

### Bad: Vague Spec (Will HALT)
```yaml
subroutine_id: analytics  # Missing second segment
target_skill_path: ./astro  # Not under /.claude/skills/
# Missing: target_skill_name, purpose, use_when, multi_fit, inputs_required, outputs_written, halt_conditions, verification, direct_mode_or_whole_skill_impact, skill_table_update
```

## HALT Conditions

- `HALT: MISSING_INPUT: [subroutine_spec]` – No spec file or inline spec provided
- `HALT: INVALID_ID: [subroutine_id]` – ID doesn't have exactly 2 kebab-case segments
- `HALT: INVALID_PATH: [target_skill_path]` – Path not under `/.claude/skills/`
- `HALT: INVALID_TARGET_SKILL: [path]` – SKILL.md not found at target path
- `HALT: SUBROUTINE_EXISTS: [id]` – Subroutine exists and overwrite_policy is `halt`
- `HALT: PHASE_CONTRACT_UPDATE_REQUIRED: [blueprint_path] [subroutine_id]` – A hard-pinned or phase-impacting subroutine change needs blueprint Phase Contracts updates that cannot be derived from the provided spec
- `HALT: CONTRACTS_VERIFY_FAILED: [finding_kind] [blueprint_path]` – Phase Contracts edits do not pass the framework contract verifier
- `HALT: MISSING_REQUIRED_FIELD: [field]` – Required spec field is missing
- `HALT: INSUFFICIENT_VERIFICATION: [count]` – Fewer than 3 verification items

## Handoff Notes Template

```markdown
## Handoff Notes

- **Created**: Subroutine `[partition]/[name]` in `[target_skill]`
- **Kind**: [feature|prep|unit|data|analysis]
- **Overwrite Policy Applied**: [halt|version|overwrite]
- **Manifest Update**: [updated variants|added minimal manifest|no manifest (documented)|no new inputs]
- **Decisions**:
  - [Any naming decisions]
  - [Template customizations]
- **Open Items**:
  - [Any manual steps needed]
  - [Integration testing recommendations]
```
