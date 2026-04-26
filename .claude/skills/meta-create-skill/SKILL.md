---
name: meta-create-skill
description: |
  Builds new skills with complete folder structures and SKILL.md definitions. Generates validation checklists, numbered process steps, input specifications, and quality criteria. Scaffolds template directories and reference guides following framework robustness patterns.
version: 1.1.0
_schema_version: "3.0.0"
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: meta
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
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
    - key: subroutine
      type: string
      description: "Optional dispatcher target (partition/name)"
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
      default_load: true
      purpose: skill description writing guide
    - path: libraries/skill-quickref.md
      default_load: true
      purpose: Quick reference for skill creation patterns
context_loading:
  mode: legacy_full
---

# Create Skill

## Subroutines

| Subroutine | Description |
|------------|-------------|
| `semantic/description-generation` | Apply 6 description-writing principles for discoverable skill descriptions |
| `validation/placeholder-scanning` | Scan output for remaining placeholder text |

> **BLOCKING PREREQUISITE:** Before dispatching, execute Step 0 and all Step 0.x steps in ## Process. Skipping causes silent data loss - handoff inputs will not be loaded.

**Subroutine Dispatcher:**
When invoked with `subroutine: [partition]/[name]`, load and execute:
`subroutines/[partition]/[name].md`

## Overview

Generate complete, ready-to-use skill folders following all framework robustness patterns. Skills are WHAT - specific deliverables with detailed processes, validation checklists, and quality criteria.

**Convention:** Skills producing markdown deliverables MUST use the `<!-- METADATA -->` boundary convention to separate renderable content from internal metadata (see `_shared/subroutines/conventions/deliverable-metadata-boundary.md`).

## When This Skill Is Used

Orchestrator spawns meta-agent with this skill when:

1. User requests a new skill
2. An agent needs a new capability for producing specific outputs
3. A knowledge artifact needs to be converted into executable process

## When NOT to Use

- **Updating existing skills with new subroutines**: Use `meta-update-skill-subroutines` instead
- **Modifying an existing skill's process or validation**: Edit the SKILL.md directly
- **Adding kit files to existing skills**: Edit directly or use update-skill-subroutines for subroutines

## Input

- **name:** lowercase, hyphenated (e.g., `write-homepage`, `code-review`)
- **description:** one sentence describing what this skill produces
- **output-type:** `artifact` (deliverable IS the work) or `log` (work happens elsewhere)
- **process-steps:** 5-10 actionable steps for producing the output
- **validation-checks:** 3+ domain-specific verification items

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

`/.claude/skills/[prefix]-[name]/SKILL.md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/meta/logs/create-skill/[YYYY-MM-DD]-[skill-name].md`

### Folder Structure

All skills use the kit/libraries structure (with `kit/quickref.md` default-loaded):

```
/.claude/skills/[prefix]-[name]/
|-- SKILL.md
|-- scripts/
|   \-- .gitkeep
|-- kit/
|   \-- quickref.md
|-- libraries/            # optional (deep reference docs)
|-- assets/               # optional
\-- subroutines/          # optional (unit execution)
    |-- prep/
    \-- units/
```

**Always create:**
- `scripts/.gitkeep`
- `kit/quickref.md`

**Add when needed:**
- `libraries/` + SKILL frontmatter `libraries.required` (bind with digests)
- `kit/contracts.md` and/or `kit/templates.md` (schemas/templates)
- `subroutines/` + SKILL frontmatter `unit_execution:` (parallel unit execution)

### Format

Use the canonical template from `/.claude/skills/_template/SKILL.md`. Key frontmatter fields:

```yaml
---
name: [prefix]-[action]-[object]  # e.g., arch-create-wireframe, dev-build-astro
version: "1.0.0"
_schema_version: "3.0.0"
description: |
  [Semantic description clear and discoverable. 40-80 words, 2-4 sentences.
  Include specific domain examples users would search for.]
model: sonnet  # opus|sonnet|haiku
tools: Read, Write, Glob, Grep
output-type: artifact  # artifact|log
workspace: [prefix]  # arch|cast|design|dev|improve|meta|test|write

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"

# Input Manifest (OPTIONAL - only add when accurate)
# inputs:
#   required:
#     - key: business_info_path
#       type: path
#       description: "Business info file"
#   optional:
#     - key: include_nav
#       type: boolean
#       default: true

kit:
  quickref: kit/quickref.md
libraries:
  required: []
# Add context_loading.mode when libraries.required is non-empty.
---
```

**Input Manifest Guidance:**
- Add `inputs:` manifest only when the contract is known and accurate
- Do NOT add manifest if unsure - skills work without it (backward compatible)
- Do NOT mark object-valued inputs as `type: path`
- Do NOT require values in handoff that can be derived from a required file input
- See `/.claude/workflow/orchestrator/input-manifest.md` for full schema

**Shared Output Opt-In:** Most skills should omit `output_scope`; omitted means project-local output that is not shared-promoted. Add `output_scope: shared` only when this skill's runtime outputs are reusable cross-workspace deliverables, such as design tokens, brand identity, shared configuration, or reusable identity assets. This field controls the generated skill's future runtime outputs, not the generated `SKILL.md` file.

Skill descriptions are the discoverability surface. Write them clearly enough that humans can choose the right skill without a separate discovery corpus.

## Subroutine Execution Contract

See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `subroutine` is present, dispatch only the requested subroutine after startup and skip unrelated post-dispatch sequencing.

If no `subroutine` is provided, `HALT: INVALID_HANDOFF: subroutine required`.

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

### 0.5. Choose Skill Shape

Before generating files, answer:

1. Is this a small single-purpose skill with one stable default path?
2. Does the skill have repeated units, branches, phases, or target-specific procedures?

If question 1 is yes and question 2 is no, generate the whole-skill shape from `kit/skill-template.md`. If question 2 is yes, generate the partitioned shape from `kit/partitioned-skill-template.md`. Whole-skill remains first-class; do not add subroutines just to be safe.

### 1. Validate Input

Verify:
- **Scope Fit Gate:** Read `## Scope Fit Gates` from `_principles/principles-meta.md`. Evaluate the proposed skill against the 3 skill gates. If any gate fails: `HALT: SCOPE_GATE_FAILED: [gate] - [reason]`
- Name follows pattern: `[prefix]-[a-z0-9-]+` (prefix: admin|arch|cast|design|dev|improve|meta|test|write)
- Description is substantial (10+ characters)
- output-type is either `artifact` or `log`
- At least 5 process steps provided
- At least 3 domain-specific validation checks provided
- No existing folder at target location

### 2. Read Existing Skill Patterns

Read for pattern matching (adjust paths based on project root):
- `/.claude/skills/test-review-code/SKILL.md`

Extract patterns:
- Section order and structure
- Process step format (numbered, actionable, specific)
- Validation Checklist format (binary checks)
- Quality Criteria format (Good vs Bad examples)
- Appropriate size for the declared shape

### 3. Generate Skill Content

Load template from `kit/skill-template.md` and populate:

- Replace ALL placeholders with actual values
- **CRITICAL:** Ensure Input Validation (BLOCKING) section is FIRST in Process
- Input Validation MUST include the 2-step protocol:
  1. Check Provided Inputs (checklist with value or MISSING)
  2. HALT if Missing ("HALT: MISSING_INPUT: [list]")
- Skills should NOT search for missing inputs - orchestrator resolves inputs before spawning
- Process steps must be numbered, specific, and actionable
- Validation Checklist must have 7+ items (including 3+ domain-specific)
- Validation Checklist MUST include Input Validation section
- Quality Criteria must have Good AND Bad examples

### 4. Apply Semantic Description Optimization

Load guide from `libraries/semantic-description-guide.md`.

Apply the 6 LLM-friendly principles to the YAML description:

1. **Vector Density** - Include specific domain examples users would search for
2. **SPO Integrity** - Use clear Subject -> Verb -> Object in each sentence
3. **Proposition Density** - Remove glue words, maximize content words
4. **Token Proximity** - Keep related terms within 5-7 words of each other
5. **Russian Doll** - Object of sentence A = Subject of sentence B
6. **Entity Anchoring** - Re-anchor to skill's key deliverable every 2-3 clauses

Use the 3-Layer Expansion technique:
- Layer 1: Action + Output (what the skill produces)
- Layer 2: Specific Examples (domains/industries/use cases)
- Layer 3: Methods + Deliverables (how it works, what files it creates)

**Target:** 40-80 words, 2-4 sentences

**Disambiguation:** If similar skills exist, add distinguishing context or explicit negation ("Does NOT implement code").

### 5. Verify Process Steps Quality

Each step must be actionable and verifiable:

**Bad:** "Make it good"
**Good:** "### 3. Validate Output Format\n- Check YAML frontmatter has all required fields\n- Verify no placeholder text remains\n- Confirm file is under 150 lines"

### 6. Create Folder Structure

Create the base kit/libraries structure:

```
/.claude/skills/[prefix]-[name]/
|-- SKILL.md
|-- scripts/.gitkeep   # Always create (part of architecture)
\-- kit/quickref.md    # Always create (default-loaded)
```

If the skill needs deep reference docs, also create `libraries/` and bind them in:
- SKILL frontmatter `libraries.required`
- SKILL frontmatter `context_loading.mode` (`legacy_full` by default)
- `kit/quickref.md` frontmatter `bindings`

**For unit-execution skills**, see Step 6a below.

### 6a. Create Unit-Execution Structure (Optional)

**3-Question Parallelism Gate:**

Before creating unit-execution structure, answer these questions:

1. **Multi-item?** Will this skill produce/update N similar items in one run?
   - No -> `parallelizable: false`, use standard template (`kit/skill-template.md`)
   - Yes -> Continue to question 2

2. **Independent?** Can each item complete with disjoint write set, without consulting other items?
   - No -> Not parallelizable as units; redesign or make coupled work a Finalize step
   - Yes -> `parallelizable: true`, continue to question 3

3. **Prereqs/coupling?** Do units need shared prerequisites or cross-unit consistency checks?
   - Prerequisites -> Add `parallel_condition:` for phased execution
   - Cross-unit checks -> Add `subroutines/finalize/` scaffold
   - Neither -> Simple parallel execution

**Decision Matrix:**

| Q1 Multi-item | Q2 Independent | Q3 Prereqs/Coupling | Action |
|---------------|----------------|---------------------|--------|
| No | - | - | Standard skill template |
| Yes | No | - | Redesign or add Finalize phase |
| Yes | Yes | None | Simple parallel (`partitioned-skill-template.md`) |
| Yes | Yes | Prerequisites | Add `parallel_condition:` |
| Yes | Yes | Cross-unit | Add `subroutines/finalize/` |
| Yes | Yes | Both | Add both |

**If unit execution is needed:**

1. Expand `kit/` with operational docs:
```
kit/
|-- quickref.md      # 80/20 guidance (default-loaded)
|-- contracts.md     # Schemas and hard rules (MUST include Parallel Unit Contract)
\-- templates.md     # Unit skeletons (optional)
```

   **IMPORTANT:** Create `kit/contracts.md` from `kit/contracts-template.md`. The template includes:
   - Parallel Unit Contract (Prep -> Units -> Finalize model)
   - Allowed/Forbidden Reads tables
   - Failure mode (fail-fast, not ad-hoc reads)
   - Unit spec schema
   - Manifest contract

   Customize the `[placeholders]` for your skill's domain.

2. Create `libraries/` folder for deep reference (on-demand):
```
libraries/
\-- [domain]-reference.md
```

3. Create subroutines (including batch support):
```
subroutines/
|-- prep/
|   |-- extract-unit-specs.md
|   |-- init-manifest.md
|   \-- compute-batch-assignments.md
|-- batch/
|   \-- batch-writer.md
|-- units/
|   \-- [unit-type].md
\-- finalize/        # Optional: cross-unit work
    \-- [name].md
```

4. Add to SKILL.md frontmatter:

   **REQUIRED:** If `parallelizable: true`, you MUST include either `unit_execution.batching` or `parallel_mode: internal`.

```yaml
kit:
  quickref: kit/quickref.md
  contracts: kit/contracts.md
  templates: kit/templates.md
libraries:
  required:
    - path: libraries/[name].md
      default_load: true
context_loading:
  mode: legacy_full
unit_execution:
  spec_path_pattern: "/.spec/[workspace]/context/[project]/unit-specs/"
  manifest_path_pattern: "[output_path]/manifest.yaml"
  batch_assignments_pattern: "[output_path]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 5
  allowed_prep:
    - "prep/compute-batch-assignments"
```

5. Use `context_loading.mode: legacy_full` by default for generated library-bearing skills. Generate `conditional` only when complete `targets.full` and `targets.subroutines` bindings are provided.
```

Use templates from `kit/skill-template.md` (single deliverable) or `kit/partitioned-skill-template.md` + `kit/quickref-template.md` + `kit/contracts-template.md` (unit execution).

### 6.5. Populate Partitioned Subroutines Catalog

For partitioned skills only, populate `## Subroutines` from input metadata:

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|

Required columns are `id`, `purpose`, `use when`, and `multi-fit`. Include `key inputs` and `key outputs` only when the spec provides useful routing data. Sort rows lexicographically by `id`.

### 6.6. Insert Partitioned Dispatch Guidance

For partitioned skills only, insert the Direct Mode local-planning paragraph and `## Dispatch` section from `kit/partitioned-skill-template.md`.

The paragraph must name all four delegated choices: pick the best advertised subroutine, run an ordered set, run the whole-skill/default path, or HALT with `NEEDS_CLARIFICATION`. It must end with `See: /.claude/skills/_shared/common-boilerplate.md#dispatch-contract`.

On the whole-skill branch, assert the generated skill does not carry a `## Subroutines` catalog and uses only the one-line whole-skill dispatch statement.

Partitioned-template anti-patterns:
- No long reference manuals in `SKILL.md`
- No every-target-specific steps in the skill body
- No duplicated template prose across subroutines
- No branch-specific instructions in the body that belong in `subroutines/[partition]/[name].md`

### 7. Build Validation Checklist

Minimum 7 items including:
- Output file exists at correct path
- All frontmatter fields populated
- 3+ domain-specific checks (from input)
- Handoff Notes section included
- No placeholder text remains

### 8. Create Quality Criteria

Add concrete Good and Bad examples:
- Good examples show what success looks like
- Bad examples show common failures to avoid
- Both should be specific to this skill's domain

### 9. Apply Robustness Layers

**Layer 1:** Validation Checklist with 7+ items
**Layer 2:** YAML frontmatter matches schema
**Layer 3:** NO placeholder text `[...]` in final output

### 10. Final Placeholder Check

Scan output for ANY remaining placeholders:
- `[name]`, `[agent]`, `[skill]`
- `[TBD]`, `[TODO]`
- Any `[...]` pattern

If found, replace with actual values or remove.

If `## Subroutines` is present and its table header includes `multi-fit`, verify the header contains all required columns: `id`, `purpose`, `use when`, and `multi-fit`. Legacy two-column catalogs do not match this gate and are owned by the migration issues.

### 11. Prepare Handoff

Provide parent agent Skills table entry:
```
| [prefix]-[name] | [What it produces] |
```

### 12. Final Discoverability Check

Review the YAML `description:` and confirm it gives a future user enough signal to choose the skill explicitly.

- Include the primary action, output, and target domains or use cases.
- Prefer concrete examples over generic categories.
- Distinguish the skill from similar neighbors when confusion is likely.
- Do not create extra discovery artifacts outside the skill folder.

### 13. Add Stub QA Rule Pack Section

Add a stub section to the category rule pack to prevent QA drift:

**Rule Pack Path:** `/.claude/skills/test-audit-deliverable/libraries/rules/[category].md`

**If rule pack exists**, append this section:

```markdown
---

## When `target_skill = [new-skill-name]`

### Required Deliverables Exist
- **Rule:** Deliverables exist at expected paths per Output section
- **Check:** Verify file paths
- **Severity:** Critical

### Execution Log Exists
- **Rule:** Log exists at `/.spec/[category]/logs/[skill]/`
- **Check:** Verify log file path
- **Severity:** High

### No Placeholder Text
- **Rule:** No [TBD], [TODO], placeholder patterns
- **Check:** Scan for placeholder patterns
- **Severity:** Critical

### Handoff Notes Complete
- **Rule:** Handoff Notes has Completed, Decisions, Open
- **Check:** Verify all 3 items
- **Severity:** Medium
```

**If rule pack does not exist:**
1. Create it with the category header boilerplate
2. Add the stub section

This keeps skill->QA rule sync self-contained with no orchestrator changes needed.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Skill created, output type, category folder
- **Deliverables Created**: Path to skill folder and SKILL.md
- **Decisions**: Template patterns applied, description wording choices
- **Handoff Notes**: Parent agent table entry, QA rule-pack updates

### Return Format (CC2.x Uniform)

**CRITICAL: Return ONLY this format:**
```
DONE
Log: [handoff.outputs.log_path]
```

Do NOT include:
- Content samples or excerpts
- Explanations or summaries
- Next steps or chaining instructions

The orchestrator reads the log file for details. Keep the return minimal.

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/meta/logs/create-skill/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Skill Creation Validation
- [ ] Target folder created at `/.claude/skills/[prefix]-[name]/`
- [ ] SKILL.md exists with all required sections
- [ ] YAML frontmatter: name matches `[prefix]-[a-z0-9-]+` (prefix: admin|arch|cast|design|dev|improve|meta|test|write)
- [ ] YAML frontmatter: description is 40-80 words (semantic optimization)
- [ ] YAML frontmatter: description uses specific domain examples (not generic categories)
- [ ] YAML frontmatter: description has clear SPO structure (Subject -> Verb -> Object)
- [ ] YAML frontmatter: version is semver format
- [ ] Overview section explains what skill produces (2-3 sentences)
- [ ] When This Skill Is Used has specific trigger conditions
- [ ] Input section lists all required inputs
- [ ] Output section has Location AND Format
- [ ] Process has 5-10 numbered, actionable steps
- [ ] **Input Validation (BLOCKING) is FIRST section in Process**
- [ ] **Input Validation has 2-step protocol: check inputs, HALT if missing**
- [ ] **HALT format uses "HALT: MISSING_INPUT: [list]"**
- [ ] **Skills do NOT search for inputs - orchestrator resolves before spawning**
- [ ] Validation Checklist has 7+ items
- [ ] Validation Checklist has 3+ domain-specific checks
- [ ] **Validation Checklist has Input Validation section**
- [ ] Quality Criteria has Good AND Bad examples
- [ ] Skill body is appropriately sized for its declared shape (issue 04 owns the line-count threshold; do not block here)
- [ ] Empty subfolders have .gitkeep files
- [ ] NO placeholder text remains in output
- [ ] Handoff Notes section included
- [ ] Parent agent Skills table entry provided
- [ ] No removed-router artifact is created
- [ ] Description is specific enough for explicit human skill selection
- [ ] Category rule pack updated with stub section for new skill

### Kit/Libraries Structure
- [ ] `kit:` section with quickref and contracts paths
- [ ] `libraries:` section with required libraries
- [ ] Library-bearing SKILL.md includes `context_loading.mode`
- [ ] kit/quickref.md exists
- [ ] kit/contracts.md exists with schemas and rules
- [ ] **If parallelizable:** kit/contracts.md includes Parallel Unit Contract (allowed/forbidden reads, failure mode)
- [ ] All required library files exist in libraries/
- [ ] subroutines/prep/ has extract-unit-specs and init-manifest
- [ ] subroutines/units/ has at least one unit writer

## Quality Criteria

**Good skills:**
- 80-150 lines (enough detail, not bloated)
- Input Validation (BLOCKING) is FIRST in Process
- Input Validation has 2-step protocol (check, HALT if missing)
- Skills do NOT search for inputs - orchestrator resolves before spawning
- Process steps are numbered and actionable
- Validation Checklist is specific to this skill's domain
- Quality Criteria has concrete Good/Bad examples
- Self-contained and immediately usable

**Bad skills:**
- Under 80 lines (missing important detail)
- Over 150 lines (should be split)
- Missing Input Validation (BLOCKING) section
- Skills that "invent data" instead of halting
- Skills that search for missing inputs (should HALT and let orchestrator resolve)
- Contain placeholder text `[name]`, `[TBD]`
- Process steps that say "do it well" without specifics
- Generic validation like "check everything"
- Quality Criteria without concrete examples
- Include First Principles (those belong in agents)

## Handoff Requirements

The orchestrator needs:

- Path to created skill folder
- Parent agent Skills table entry
- Output type (artifact or log)
- Any decisions made during creation
- Whether parent agent needs updating to reference this skill
