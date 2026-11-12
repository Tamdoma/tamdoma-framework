---
name: meta-create-blueprint
description: |
  Generates multi-phase workflow blueprints with skill sufficiency analysis. Creates project templates defining phase responsibilities, skill sequences, deliverable dependencies, and identifies skill gaps. Analyzes whether existing framework skills can execute the workflow and suggests new skills to create with reasoning. Use it when a reusable multi-phase workflow needs a pure blueprint manifest.
version: 2.1.0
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
      description: "Blueprint name (lowercase-hyphenated)"
    - key: description
      type: string
      description: "Summary of what projects this blueprint serves"
    - key: phases
      type: array
      description: "Phases array (min 2)"
    - key: handoffs
      type: array
      description: "Handoffs between phases"
    - key: checkpoints
      type: array
      description: "User checkpoints array (min 1)"
    - key: prerequisites
      type: array
      description: "Prerequisites (skills, folders, user inputs, external services)"
  optional:
    - key: version
      type: string
      description: "Blueprint version (optional; defaults to 1.0.0)"
    - key: subroutine
      type: string
      description: "Optional dispatcher target (partition/name)"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/blueprint-quickref.md
      purpose: Quick reference for blueprint structure and patterns
    - path: libraries/skill-gap-analysis.md
      purpose: Patterns for identifying and suggesting missing skills
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/blueprint-quickref.md
        - libraries/skill-gap-analysis.md
    subroutines:
      analysis/semantic-matching:
        libraries:
          - libraries/skill-gap-analysis.md
      analysis/skill-gap:
        libraries:
          - libraries/skill-gap-analysis.md
      detection/subroutine-scanning:
        libraries:
          - libraries/blueprint-quickref.md
      validation/skill-existence:
        libraries: []
routes:
  default:
    - detection/subroutine-scanning
    - analysis/skill-gap
    - analysis/semantic-matching
    - validation/skill-existence
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" meta-create-blueprint "$ARGUMENTS" --page 10`


# Create Blueprint

## Overview

Generate complete blueprint files for multi-phase project workflows. Blueprints define orchestration sequences and include skill gap analysis to identify missing capabilities before execution.

## When This Skill Is Used

Orchestrator spawns this skill when:
1. User requests a new project type or workflow template
2. A multi-phase process needs formal definition
3. Existing workflow needs documentation as a reusable blueprint

## Input

- **name:** lowercase-hyphenated (e.g., `website-content`, `api-development`)
- **description:** 20+ character summary of what projects this blueprint serves
- **version:** (optional) defaults to 1.0.0
- **phases:** (min 2) array with: number, name, purpose, skill, checkpoint, output-type, deliverable-path, optional actor, optional scope, optional ownership, optional parallelizable, optional parallel-with, optional route, optional repairs_with
- **handoffs:** context and validation criteria between phases
- **checkpoints:** (min 1) user review points with approval/rejection actions
- **prerequisites:** required skills, folders, user inputs, external services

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

## Output

### Deliverable Location
- Named workspace package: `/.claude/workspaces/<package>/blueprints/[name].md`
- Global package: `/.claude/workspaces/global/blueprints/[name].md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/meta/logs/meta-create-blueprint/2026-01-22-local-business-website.md`

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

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

### 1. Validate Input Fields

- name follows pattern: `[a-z][a-z0-9-]*` (no tamdoma prefix)
- description is 20+ characters
- At least 2 phases with: number, name, skill, output-type, deliverable-path, checkpoint
- At least 1 checkpoint defined
- Phase numbers sequential (1, 2, 3... or 1a, 1b for parallel)
- No circular dependencies in handoffs
- HALT if the same blueprint slug already exists in any workspace package unless the user selected an explicit package-qualified target

### 2. Load Template and Verify Structure

- Read `/.claude/workspaces/global/blueprints/_template.md`. `_template.md` is always a global-package authoring template and must not be workspace-shadowed.
- Extract required section structure
- Estimate size: `500 + (phases * 400) + (handoffs * 300) + (checkpoints * 200) + 600`

### 2.1 Placement Metadata Contract

Generated blueprint frontmatter must include:

```yaml
workspace_package: <package-name>
workspace_scope: <named|global>
artifact_root: <target-directory/>
planning_root: <.spec/workspaces/package-name/>
```

- Named-workspace blueprints must use `artifact_root: <workspace-package>/`
- Global blueprints must use an explicit repo-root `artifact_root` such as `docs/` or `integrations/`

### 2.2 Pure-Manifest Convention (Co-located Domain Artifacts)

Blueprint manifests are **one markdown file, frontmatter + prose only**, 50-200 lines. The `.claude/workspaces/<package>/blueprints/` directory holds **only the manifest markdown files**, never sibling JSON, schemas, examples, templates, contracts, or any other domain artifact. This rule mirrors the existing pattern visible in every shipped blueprint (e.g., `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md`) and the `_template.md` shape.

When a blueprint requires co-located domain artifacts (JSON Schemas, reference examples, directory templates, contracts, READMEs documenting conventions), they live in a **sibling umbrella folder** at:

```text
.claude/workspaces/<package>/<blueprint-name>/
```

This umbrella folder is a sibling to `.claude/workspaces/<package>/blueprints/`, not nested inside it. Concretely:

```text
GOOD:
.claude/workspaces/seo/
├── blueprints/
│   └── satellite-network-v2.md       # the pure manifest (one .md)
└── satellite-network/                # sibling umbrella for domain artifacts
    ├── schemas/
    ├── examples/
    ├── per-site-template/
    └── README.md

BAD (do not produce these shapes):
.claude/workspaces/seo/blueprints/satellite-network-v2/     # nested under blueprints/, collides with the .md path
.claude/workspaces/seo/blueprints/satellite-network-v2.md  # plus a sibling satellite-network-v2/ inside blueprints/
```

The manifest body references co-located artifacts by their umbrella-folder path. The manifest body does **not** embed schemas, JSON, directory trees, or other domain content inline.

Per-blueprint initialization (validate operator-supplied config, create runtime state directories, copy templates into runtime artifact roots, write initial ledger) is implemented as the **first phase of the blueprint manifest**, not as a separate `admin-*` bootstrap skill. The framework precedent is `backlink-preflight` as the first phase of `backlink-portfolio-audit`. Generating a sibling admin skill for per-blueprint init is redundant once the blueprint owns its own first phase.

### 3. Analyze Skill Sufficiency

For each phase in the blueprint:

**3a. Check Existence**
- Search `/.claude/skills/*/[prefix]-[skill-name]/SKILL.md`
- Record status: Exists / Missing

**3b. Retrieve Skill Manifest** (if skill exists)
```bash
bun .claude/hooks/infrastructure/skill-registry.ts manifest [prefix]-[skill-name]
```
- If manifest exists: extract `inputs.required`, `inputs.optional`, `inputs.variants`
- If manifest is null: note "manifest missing" (continue without input validation)

**3c. Description Match** (if skill exists)
Assess phase-skill fit by reading the referenced skill description and comparing it to the phase purpose:
```bash
Read relevant skill descriptions under `.claude/skills/` and compare them to the phase purpose
```
Score confidence:
- **High**: Referenced skill is top result
- **Medium**: Referenced skill in top 3
- **Low**: Referenced skill not in top results

**3d. Contract Gap Analysis** (if manifest exists)
Compare blueprint phase inputs against skill manifest:
- List required inputs from manifest that blueprint must provide
- Flag "contract gaps" if blueprint intends to pass inputs not in manifest
- Add required inputs to Prerequisites section per phase
- Include variant-triggered inputs if applicable

**3e. Identify Gaps**
For phases with Missing or Low confidence:
- Search for alternative skills in same/adjacent categories
- If no good alternatives: mark for skill suggestion

**3f. Generate Skill Suggestions**
For each gap, determine:
- Suggested name: `[prefix]-[verb]-[domain]`
- Purpose (one sentence)
- Category and priority (High/Medium/Low)
- Reasoning (why existing skills don't fit)

See `libraries/skill-gap-analysis.md` for patterns.

**3g. Detect Available Subroutines**

Execute subroutine scanning per `subroutines/detection/subroutine-scanning.md`.

For each phase with an existing skill (not `manual`), the scanner returns validated, scope-filtered identifiers in user-declared spec order. Preserve that order for any hard-pinned phase targets; do not sort selected targets by catalog order.

Cross-check any recorded subroutine identifier against `.claude/hooks/tests/context-loading-coverage.md` when the skill appears there as `conditional`; do not emit a phase target that lacks scanner coverage.

### 4. Generate Blueprint Content

Generate all sections:
- Workflow Diagram (ASCII showing phase flow and checkpoints)
- Communication Flow
- Phases (each with skill, checkpoint, optional actor/scope/parallelizable/parallel-with, output-type, deliverable-path, and route when applicable)
- Agent + Skill Assignments table
- Handoffs (context, 2-4 validation criteria, failure action)
- Phase Contracts
- User Checkpoints (review points, approval/rejection actions)
- Constraints and Prerequisites

**Frontmatter Phase Contract:**
- Keep phase keys flat: `name`, `skill`, `checkpoint`, optional `actor`, `scope`, `ownership`, `parallelizable`, `parallel-with`, `route`, `repairs_with`
- Do not add nested execution wrappers or a phase-level `agent` field
- A phase that hard-pins targets must emit a `route:` key naming an entry in the skill's `routes:` map. A phase that delegates target choice must omit the `route:` key entirely (the skill's `default` route applies).
- Never emit a `subroutines:` key on a phase; subroutine selection is expressed only through `route:`.
- Blueprint Mode and Direct Mode use the same dispatch rule: a resolved route's entries are mandatory exact ordered execution; omission delegates local planning to `SKILL.md`.
- Do not produce a hidden internal execution order anywhere downstream of the parse step.
- Use optional `ownership` values `workspace` or `shared` only when the phase should explicitly override the skill's declared `output_scope`. Should this phase's output be promoted to shared scope after QA?

**Convention:** Producer skills with `output-type: artifact` that emit markdown deliverables must use the `<!-- METADATA -->` boundary convention (see `_shared/subroutines/conventions/deliverable-metadata-boundary.md`).

**Route Selection in Frontmatter:**
See `subroutines/detection/subroutine-scanning.md` for canonical rules.

Quick reference:
- Set `route` only when the phase hard-pins exact targets; the value must be a key in the skill's `routes:` map.
- Omit `route` when the phase delegates to SKILL.md local planning or is `manual`; the skill's `default` route applies.
- Conditional context loading: subroutines reachable through the selected route must also appear in the scanner coverage matrix for that skill

### 4.1 Generate Phase Contracts (BLOCKING)

Every generated blueprint must include a `## Phase Contracts` section using the scaffold from `/.claude/workspaces/global/blueprints/_template.md`.

Rules:
- Every frontmatter phase appears in exactly one of `### Blocking`, `### Advisory`, or `### No Blocking Cross-Phase Contract`.
- Every cross-phase promise that an existing enforcement layer owns gets a `### Blocking` row. Do not describe blocking behavior only in prose.
- Blocking rows use the existing `enforced_by` and `blocks_at_kind` enum values accepted by `bun run contracts:verify`; do not invent new owners.
- `source_artifact` and `consumer_artifact` are paired: both resolve on disk, or both use `-` when the contract is not artifact-file based.
- `handoff-schema` evidence is `.claude/hooks/validation/validate-handoff-schema.ts`.
- `deterministic-deliverable-verification` evidence is `.claude/workflow/orchestrator/verification.md`.
- Every `parallel-with` cohort whose downstream phase depends on both branches must have paired blocking rows with `enforced_by: deterministic-deliverable-verification`, `blocks_at_kind: phase`, `evidence: .claude/workflow/orchestrator/verification.md`, and the same downstream `blocks_at_target`.
- If a runtime owner does not exist yet, classify the boundary as advisory and include both `owner created by issue <slug>` and a `Promotion criterion:` sentence.
- Phases with no blocking cross-phase promise use `### No Blocking Cross-Phase Contract` and must include a concrete reason.

After writing the blueprint, run:

```bash
bun run contracts:verify
```

If it fails, fix the blueprint Phase Contracts before returning `DONE`. Do not emit a successful log while `contracts:verify` still reports a finding for the generated blueprint.

### 4.5. Document Per-Phase Dispatch Behavior

For each generated phase, add prose in the phase section stating whether the frontmatter delegates target selection to `SKILL.md` local planning or hard-pins the named `route:` for mandatory exact ordered execution.

**Verification Awareness:**
Use explicit `test-verify` phases after outputs that are lossy, fidelity-sensitive, or expensive to debug later.
- Prefer `verify/content-writing-coverage` after writing phases that expand IA or wireframes into real copy.
- Prefer `verify/content-extraction-coverage` after extraction or normalization phases that reshape source content into structured data.
- Prefer `verify/component-coverage` after phases that turn composition references into concrete component files.
- Prefer `verify/render-coverage` after rendered page assembly or equivalent build-heavy output.
- Manual/internal phases (`skill: manual` or `skill: internal`) do not get automatic verification phases.

Document each inserted `test-verify` phase in the Workflow Diagram and keep it adjacent to the phase whose output it verifies.

**Phase Decomposition Rules:**
Before finalizing the blueprint, evaluate each phase against the SPLIT/NO-SPLIT rules in `/.claude/workflow/phase-decomposition-rules.md`. Key rules:
- **SPLIT-01:** Skills with prep/batch/finalize lifecycle must split into sub-phases.
- **SPLIT-02:** Internal DAGs with fork/join barriers must split at the barrier; pre-barrier sub-phases use `parallel-with`.
- **SPLIT-03:** Hard gate subroutines (credentials, environment) must split into preflight + execution.
- **NO-SPLIT-01:** Phases with ≤3 subroutines, no prep/batch, no DAG, no hard gates must not be split.
- **NO-SPLIT-02:** Setup steps producing no verifiable disk artifacts must not be split.

Sub-phase naming convention: `[parent]-[purpose]` (e.g., `development-data-extraction`). Include `scope` field for duplicate-skill disambiguation and `parallel-with` for concurrent sub-phases.

### 5. Generate Skill Gap Analysis Section

Add after Prerequisites section:

**Sufficiency Assessment Table:**
| Phase | Referenced Skill | Status | Confidence | Manifest | Required Inputs | Gap Type |

**Recommended New Skills:** (if gaps exist)
| Skill Name | Purpose | Phase | Priority | Category |

**Gap Analysis Details:**
For each missing/weak skill:
- Required capability for the phase
- Available alternatives and why they don't fit
- Specific recommendation

### 6. Final Validation and Cleanup

- Remove SETUP section or populate with project-specific setup
- Remove template comments and placeholder text
- Validate against `/.claude/schemas/blueprint.schema.yaml`
- Ensure 50-200 lines

### 7. Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Include:
- **Summary**: Blueprint created, phase count, checkpoint count, skill gaps found
- **Deliverables Created**: Path to blueprint file
- **Decisions**: Agent/skill assignments, phase ordering, skill suggestions
- **Handoff Notes**: Missing components, skill creation priority, ready-to-use status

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

## Subroutines

| id | purpose | use when | multi-fit |
|----|---------|----------|-----------|
| `analysis/semantic-matching` | Assess phase-skill fit. | Step 3c needs confidence scoring. | yes |
| `analysis/skill-gap` | Generate suggestions for gaps. | Steps 3e-3f identify missing or weak skills. | yes |
| `detection/subroutine-scanning` | Extract and validate subroutines from skills. | Step 3g needs phase target candidates. | yes |
| `validation/skill-existence` | Verify referenced skills exist. | Step 3a checks skill availability. | yes |

### Dispatch

Run startup before dispatch. The resolved route's entries execute as the mandatory ordered target list; an empty resolved route delegates local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Validation Checklist

### Execution Log
- [ ] Log exists at `/.spec/meta/logs/meta-create-blueprint/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes

### File and Structure
- [ ] Blueprint written to `/.claude/workspaces/<package>/blueprints/[name].md`
- [ ] Frontmatter: name, version, type="blueprint", phases array
- [ ] All required sections present (Workflow Diagram through Skill Gap Analysis)
- [ ] `## Phase Contracts` present with Blocking, Advisory, and No Blocking Cross-Phase Contract tables
- [ ] Every frontmatter phase classified in exactly one Phase Contracts table
- [ ] Every `parallel-with` cohort with a downstream barrier has paired deterministic-deliverable-verification blocking rows
- [ ] `bun run contracts:verify` passes after writing the blueprint
- [ ] 50-200 lines, no placeholder text
- [ ] No embedded JSON Schemas, reference examples, directory trees, or other domain artifacts in the manifest body (frontmatter + prose only)
- [ ] No sibling files or directories created under `/.claude/workspaces/<package>/blueprints/` other than the manifest `.md` itself
- [ ] If the blueprint references co-located domain artifacts (schemas, examples, templates, contracts, READMEs), they live under the sibling umbrella folder `/.claude/workspaces/<package>/<blueprint-name>/`, NOT under `/.claude/workspaces/<package>/blueprints/<blueprint-name>/`

### Content Quality
- [ ] Phase numbers sequential, all reference skills/manual phases
- [ ] Handoffs have 2-4 validation criteria based on complexity
- [ ] Prerequisites documents missing skills or external setup requirements
- [ ] Duplicate-skill phases have unique `scope` values
- [ ] Blueprint documents PHASE header requirement for duplicate-skill phases

### Skill Sufficiency
- [ ] All phases analyzed for skill coverage
- [ ] Each phase has confidence score (High/Medium/Low/Missing)
- [ ] Skill manifests retrieved where available (via skill-registry.js)
- [ ] Required inputs from manifests included in Prerequisites per phase
- [ ] Contract gaps flagged if blueprint inputs don't match manifest
- [ ] Missing/weak skills have suggestions with priority and reasoning
- [ ] Skill Gap Analysis section present in output

### Subroutine Population
- [ ] Skills with subroutines have `## Subroutines` table parsed
- [ ] Subroutine file existence validated for each identifier
- [ ] Conditional skills' referenced subroutines appear in context-loading coverage
- [ ] Scope filtering applied correctly (`planning` → `planning/*`, `validation` → `validation/*`, `full`/none → all)
- [ ] Hard-pinned frontmatter phases carry a `route:` key naming an entry in the skill's `routes:` map
- [ ] Delegated phases omit `route:` (the skill's `default` route applies)
- [ ] No generated phase emits a `subroutines:` key
- [ ] Manual phases do not have a `route:` field

### Verification Awareness
- [ ] Blueprint documents explicit `test-verify` phases where verification is warranted
- [ ] Workflow Diagram shows inserted verification sub-phases where they exist

## Quality Criteria

**Good blueprints:**
- Clear workflow diagram matching actual phases
- Specific phase purposes explaining WHY, not just WHAT
- Complete skill gap analysis with actionable suggestions
- Complete Phase Contracts coverage that passes `bun run contracts:verify`
- Validation criteria that are binary (pass/fail)
- Conform to the Pure-Manifest Convention (section 2.2): one manifest file, co-located domain artifacts, init as the blueprint's first phase

**Bad blueprints:**
- Phases with vague purposes ("Do the work")
- Missing skill gap analysis or generic suggestions
- Missing Phase Contracts section, prose-only cross-phase promises, or stale Phase Contracts that fail `contracts:verify`
- No handoff validation criteria
- Placeholder text remaining
- Violations of the Pure-Manifest Convention (section 2.2): embedded domain artifacts in the manifest body, sibling files under `blueprints/`, or a generated `admin-*` bootstrap skill for per-blueprint init

## Handoff Requirements

The orchestrator needs:
- Path to created blueprint: `/.claude/workspaces/<package>/blueprints/[name].md`
- Skill sufficiency status: all phases covered / gaps exist
- Suggested new skills list with priority order
- Missing skills or setup requirements list (for creation before use)
- Required folders under `/.spec/`
- Ready-to-use status: true if all skills exist with High confidence
