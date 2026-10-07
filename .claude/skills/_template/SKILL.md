---
# TEMPLATE INSTRUCTIONS:
# 1. Replace all [BRACKETED] values
# 2. Delete these instruction comments after filling
# 3. Placeholders are REQUIRED in template files

name: [prefix]-[action]-[object]     # e.g., arch-create-wireframe, dev-build-astro
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  [Clear, discoverable description. Write 2-4 sentences (40-80 words) that:

  Apply the 6 LLM-Friendly Principles:
  1. VECTOR DENSITY: Include specific domain examples users would search for (plumber, dentist, not just "businesses")
  2. SPO INTEGRITY: Clear Subject -> Verb -> Object in each sentence
  3. PROPOSITION DENSITY: Remove glue words, maximize content words
  4. TOKEN PROXIMITY: Keep related terms within 5-7 words
  5. RUSSIAN DOLL: Object of sentence A = Subject of sentence B
  6. ENTITY ANCHORING: Re-anchor to key deliverable every 2-3 clauses

  AVOID: Generic categories, keyword lists, "Use when:", passive voice
  PREFER: Dense prose with action verbs + specific outputs + domain examples + methods

  See: /.claude/skills/meta-create-skill/libraries/semantic-description-guide.md]
model: claude-opus-5-5               # pinned default model
effort: medium                       # pinned default effort
tools: Read, Write, Glob, Grep       # Tools available when executing this skill
output-type: [artifact|log]          # artifact = deliverable IS the work
                                     # log = work elsewhere, this documents it
workspace: [arch|meta|design|dev|write|cast|test]
                                     # Category-based workspace matching skill folder

# CC2.x Skill Tool Configuration
context: fork                        # Isolate skill execution from orchestrator context
allowed-tools: [Read, Write, Glob, Grep]  # Tools available in forked context
# lane: [script|fork]                # Optional. Absent means fork. script = the orchestrator
                                     # runs the skill itself with no worker; use only for
                                     # skills whose work is one runnable script per route.
                                     # Script-lane skills omit context/allowed-tools.
argument-hint: "[handoff-json-path]" # UX hint for slash command autocomplete
argument-kind: [positional|handoff]  # positional = name/flag/no args, handoff = handoff JSON path

kit:
  quickref: kit/quickref.md
  # 80/20 guidance (default-loaded)
  # contracts: kit/contracts.md      # Optional: schemas and hard rules
  # templates: kit/templates.md      # Optional: output skeletons
libraries:
  # Optional: deep reference bindings (with digests)
  required: []
# If libraries.required is non-empty, add complete target bindings (one entry per subroutine file):
# context_loading:
#   mode: conditional
#   always:
#     libraries: []
#   targets:
#     full:
#       libraries: []
#     subroutines:
#       [partition]/[name]:
#         libraries: []
# docs:                              # Optional: external doc lookups (at most five entries).
#   - library: astro                 # Entry shape: {library, query, version_source, source_url?}
#     query: upgrade guide           # Lookup query.
#     version_source: installed:astro  # installed:<package> | file:<repo-relative path> | literal:<value>
#     source_url: https://docs.example/  # Optional override.
# The skill's first phase preloads the list once per run.
# routes:                            # REQUIRED when subroutines/ exists: map of route name
#   default:                         #   to ordered subroutine targets (partition/name).
#     - phases/whole-skill-default   # `default` = whole-skill outcome path; blueprint
#   [route-name]:                    #   phases name a route or nothing (= default).
#     - [partition]/[name]           # See skill-shape-contract.md#named-routes
# cli_tools: []                      # Optional: CLI tools this skill uses
                                     # Example: [wrangler] for Cloudflare deploy tasks
# mcp_tools: []                      # Optional: MCP tools this skill needs
                                     # See /.claude/mcp-tools.json for registry
                                     # Example: [mcp__server__tool_name]
# NOTE: Only add cli_tools/mcp_tools when the skill has actual dependencies

# Input Manifest (handoff.inputs.* contract)
# This manifest is OPTIONAL - skills work without it.
# When present, it enables:
#   1. Lightweight input validation without reading full SKILL.md
#   2. Hook-level enforcement (handoff rejected if required inputs missing)
#   3. Path security hardening (type: path inputs are validated)
# See: /.claude/workflow/orchestrator/input-manifest.md for full schema
#
# inputs:
#   required:                             # Inputs the skill cannot proceed without
#     - key: business_info_path           # The handoff.inputs.* key name
#       type: path                        # string|path|boolean|number|integer|array|enum|object
#       description: "Business info file" # Human-readable description
#   optional:                             # Inputs with defaults or graceful fallbacks
#     - key: include_nav
#       type: boolean
#       default: true
#   variants:                             # Conditional requirements based on other inputs
#     - when:                             # Condition: matches handoff.inputs value or a top-level handoff field (e.g. route)
#         route: ["forms"]
#       required:                         # Additional required inputs when condition matches
#         - key: form_action
#           type: string
#           description: "Form submission endpoint"
#
#   one_of:                                # "At least one" / "exactly one" constraints (optional)
#     - mode: any_of                       # any_of|exactly_one
#       keys: [design_system_path, use_smart_defaults]
#       description: "Provide a design system path OR set use_smart_defaults=true"

# PE2: Parallel Execution Flags (parallel-skill-execution-review.md)
# parallelizable: false              # true|false - Can multiple instances run concurrently?
# parallel_dimension: pages          # What can be parallelized: pages|components|tasks
# parallel_max: 5                    # Maximum recommended parallel executions
# parallel_condition: null           # Condition that must be met (e.g., "Layout must exist first")
# shared_inputs: []                  # Inputs that all parallel instances share (read-only)
#   - business_info                  # Example: business context
#   - brand_voice                    # Example: tone guidelines
# unique_inputs: []                  # Inputs that differ per parallel instance
#   - page_requirements              # Example: page-specific specs
#   - page_content                   # Example: page-specific content
# parallel_notes: |                  # Optional notes on parallel execution
#   Explain any conditions or caveats for parallel execution
#
# Unit Execution (bounded batching -- see /.claude/workflow/orchestrator/parallel.md)
# Enable this block when the skill processes independent units that benefit from parallel execution.
# IMPORTANT: One control plane only -- do NOT combine unit_execution with parallel_mode: internal.
# See: /.claude/workflow/orchestrator/parallel.md#adding-batch-support-to-an-existing-skill
#
# unit_execution:
#   spec_path_pattern: "/.spec/[workspace]/context/[project]/unit-specs/"
#   manifest_path_pattern: "/.spec/[workspace]/context/[project]/manifest.yaml"
#   batch_assignments_pattern: "/.spec/[workspace]/context/[project]/_batch-assignments.yaml"
#   subroutine_path: "<prefix>-<verb>-batch"   # Forked batch skill workers spawn
#   batching:
#     units_per_agent_per_round: 8    # Units each batch worker processes
#   allowed_prep:                     # Prep subroutines the validator will permit
#     - "prep/compute-batch-assignments"
#
# Batch allowed-tools rule (for batch skill frontmatter):
#   writer and composition batch skills:   allowed-tools: [Read, Write]
#   extraction and assembly batch skills:  allowed-tools: [Read, Write, Bash]
#   batch workers that do documentation lookups: add WebSearch, WebFetch to the lists above
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" [skill-name] "$ARGUMENTS" --page 10`

<!-- positional skills: delete the ! line above and reference $ARGUMENTS in the body -->

# [Skill Name]

<!-- Cross-skill invocation: when body prose directs execution of another registered skill,
     append this sentence verbatim at the adjacency position defined by
     /.claude/workflow/skill-shape-contract.md#cross-skill-lane-annotation:
     Cross to that skill through the canonical lane: draft the handoff with
     `.claude/hooks/infrastructure/handoff-resolver.ts` and invoke through the
     `Skill` tool with the handoff path as the argument. -->

## Purpose

[2-3 sentences: what this produces and why it's valuable]

<!-- Domain Principles are defined at the category level in _principles.md -->
<!-- This skill inherits principles from its parent folder automatically -->

## Subroutines

<!-- Whole-skill shape: replace this entire section with:
This skill has no subroutines; it always executes the whole-skill path documented below.
-->

<!-- Partitioned shape: use this catalog only when the skill has subroutines. -->

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `[partition]/[name]` | [One-line purpose] | [Concrete trigger] | [yes/no/ordered-only] | [Optional inputs] | [Optional outputs] |

When the resolved route carries no entries, use `handoff.objective` and resolved `handoff.inputs.*` to choose the best advertised subroutine, run an ordered set, run the whole-skill/default path when that fits better, or HALT with `NEEDS_CLARIFICATION`. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Dispatch

Run Step 0 and every Step 0.x startup/context-loading step before dispatch. A resolved route with entries executes exact targets in order; a resolved route with no entries delegates local planning to this `SKILL.md`; `handoff.mode` does not decide dispatch behavior. See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

## Scaling

<!-- Only include this section if parallelizable: true in frontmatter -->
<!-- DELETE this section if the skill is NOT parallelizable -->

**Parallelizable:** [Yes/No]
**Max Concurrent Tasks:** [N] (parallel Tasks in flight at once)
**Items Per Agent:** [M] [items] per Agent (batch size)
**Threshold:** [X]+ items mandatory parallel, [Y]+ items recommended
**Dimension:** [pages|components|tasks] (description of atomic unit)

Before spawning this skill with multiple items, consult:
- `/.claude/workflow/orchestrator/parallel.md` for parallel execution protocol
- `/.claude/workflow/patterns.md#parallel-unit-execution-model` for token efficiency
- Frontmatter flags: `parallelizable: true`, `parallel_max: [N]`

**For [threshold]+ items:** Orchestrator MUST use parallel execution (will be blocked otherwise).

### Parallel Unit Contract

<!-- If parallelizable: true, add a Parallel Unit Contract section to kit/contracts.md -->
<!-- See: /.claude/workflow/patterns.md#parallel-unit-contract-skill-agnostic -->

For token-efficient parallel execution, skill must define in `kit/contracts.md`:
1. **Required unit spec fields** per `unit_type`
2. **Allowed reads** during unit execution (unit spec, manifest, brand voice, existing artifact)
3. **Forbidden reads** during unit execution (IA, meta-mapping, wireframes, large shared files)
4. **Failure mode:** Missing spec data -> `status: failed` + reason (do NOT read shared files)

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
- [Optional: input 3]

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
7. If `handoff.delta` present: apply delta scope (see `/.claude/skills/_shared/common-boilerplate.md#delta-acceptance`)

### Step 0.5: Semantic Discovery (when path-based inputs present) -- *Required so downstream steps operate on real business assets instead of placeholders*

<!-- DELETE this step if the skill has no path-based inputs (business_data_path, media_path, etc.) -->

If the handoff includes path-based inputs (`business_data_path`, `media_path`, or similar):

1. For `business_data_path`: discover relevant business data per `/.claude/skills/_shared/business-data-discovery.md`.
   **Data categories for this skill:** [list categories relevant to this skill's domain]
2. For other path-based inputs: invoke `discovery/semantic-search` to find relevant content within the path.
   Read: `/.claude/skills/_shared/subroutines/discovery/semantic-search.md`

Skip any categories already provided via explicit handoff inputs. If no path-based inputs exist, skip this step entirely.

### Input Validation (BLOCKING)

See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

### No Fill-In Contract

See: `/.claude/skills/_shared/common-boilerplate.md#no-fill-in-contract`

Required inputs for this skill:
- [ ] [Input 1]: [value or MISSING]
- [ ] [Input 2]: [value or MISSING]
- [ ] [Input 3]: [value or MISSING]

OUTPUT the INPUT VALIDATION block before proceeding.

### 1. [First step - be specific and actionable]

[Description]

### 2. [Second step - include decision criteria]

[Description]

### 3. [Third step - note any branches/conditions]

[Description]

### 4. [Continue as needed - aim for 5-10 steps]

[Description]

### Final Step: Write Execution Log

See: `/.claude/skills/_shared/common-boilerplate.md#log-requirements`

Write exactly to `handoff.outputs.log_path`
Conventional path examples below are examples only, not authoritative.

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
Coverage: <complete | residue: <obligation>[; <obligation>]>
```

The `Coverage:` line is the final line of the returned summary and matches the log's `## Summary` Coverage line. A residue run returns `PARTIAL` instead of `DONE`.

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Pre-Write Size Check

See: `/.claude/skills/_shared/common-boilerplate.md#size-check`

Estimate output before writing. If >30K tokens, use batched delivery.

## Output

### Deliverable Location (artifact-type skills)

`/.spec/[workspace]/deliverables/[skill-name]/[filename].md`

### Execution Log Path Example (ALL skills, example only)

Write exactly to `handoff.outputs.log_path`.

If you need a folder-shape example, a typical log path looks like:

`/.spec/[workspace]/logs/[skill-name]/[YYYY-MM-DD]-[task-name].md`

Workspace options (from frontmatter, matches skill folder):
- `architecture` - IA, structure, wireframes, reviews
- `meta` - Framework components (agents, skills, blueprints)
- `design` - Mockups, design systems
- `development` - Code, testing
- `writing` - Copy, SEO, marketing text
- `broadcasting` - External notifications
- `testing` - Code review, QA
- `connectors` - Third-party API integrations

### Format

```markdown
---
created: [YYYY-MM-DD]
skill: [prefix]-[skill-name]
status: [draft|review|final]
---

# [Deliverable Title]

## [Section 1]

[Expected content structure...]

## Handoff Notes

- Completed: [what was done]
- Decisions: [choices made and why]
- Open: [questions or incomplete items]
```

## Acceptance Criteria

See: `/.claude/skills/_shared/common-boilerplate.md#acceptance-criteria`

Skill-specific criteria:
- [ ] [Skill-specific required files]
- [ ] [Skill-specific content requirements]
- [ ] [Skill-specific quality gates]

**BLOCKING:** If ANY criterion fails, return `HALT: INCOMPLETE`.

## Validation Checklist

See: `/.claude/skills/_shared/common-boilerplate.md#validation-checklist`

Skill-specific checks:
- [ ] [Domain-specific check 1]
- [ ] [Domain-specific check 2]
- [ ] [Domain-specific check 3]

## Handoff Requirements

The next skill (or orchestrator) needs:

- [What context to pass along]
- [What decisions were made]
- [What's incomplete or needs attention]
