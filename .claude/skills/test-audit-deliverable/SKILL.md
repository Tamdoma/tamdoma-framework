---
name: test-audit-deliverable
version: "1.1.0"
_schema_version: "3.0.1"
description: |
  Validates skill deliverables against their specifications before handoff or phase transition. It checks completeness, quality criteria, category rules, and domain principles with parameterized rule packs, then writes structured QA reports with severity counts, concrete findings, and the existing pass, fail, or needs-revision verdict contract.
model: claude-sonnet-5-5
effort: medium
tools: Read, Write, Glob, Grep
output-type: artifact
workspace: testing
inputs:
  required:
    - key: target_skill
      type: string
      description: "Name of the skill whose deliverables are being audited"
    - key: deliverable_paths
      type: array
      items_type: path
      description: "One or more deliverable file/directory paths"
  optional:
    - key: category
      type: string
      description: "Category name (optional; inferred if missing)"
    - key: scope
      type: enum
      values: [structure-only, full, principles-only]
      description: "Validation depth (default: full)"
    - key: execution_log_path
      type: path
      description: "Path to the target skill's execution log (optional)"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/rules/architecture.md
    - path: libraries/rules/design.md
    - path: libraries/rules/development.md
    - path: libraries/rules/meta.md
    - path: libraries/rules/testing.md
    - path: libraries/rules/writing.md
# PE2: Parallel Execution Flags
context_loading:
  mode: conditional
  always:
    libraries: []
  targets:
    full:
      libraries:
        - libraries/rules/architecture.md
        - libraries/rules/design.md
        - libraries/rules/development.md
        - libraries/rules/meta.md
        - libraries/rules/testing.md
        - libraries/rules/writing.md
    subroutines:
      checks/category-rules:
        libraries:
          - libraries/rules/architecture.md
          - libraries/rules/design.md
          - libraries/rules/development.md
          - libraries/rules/meta.md
          - libraries/rules/testing.md
          - libraries/rules/writing.md
      checks/quality-criteria:
        libraries: []
      checks/universal:
        libraries: []
      finalize/check-merge:
        libraries: []
      prep/compute-check-batches:
        libraries: []
      reporting/qa-report:
        libraries: []
parallelizable: true
parallel_dimension: check-categories
parallel_max: 5
parallel_notes: |
  Three independent check categories (universal, quality-criteria, category-rules)
  run concurrently. Finalize (check-merge) aggregates into unified QA report.
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/_batch-assignments.yaml"
  subroutine_path: "test-check-batch"
  batching:
    units_per_agent_per_round: 3
  allowed_prep:
    - "prep/compute-check-batches"

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
argument-hint: "[handoff-json-path]"
argument-kind: handoff
routes:
  default:
    - checks/universal
    - checks/category-rules
    - checks/quality-criteria
    - reporting/qa-report
  prep:
    - prep/compute-check-batches
  finalize:
    - finalize/check-merge
---

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 1`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 2`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 3`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 4`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 5`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 6`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 7`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 8`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 9`
!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" test-audit-deliverable "$ARGUMENTS" --page 10`

# Deliverable QA

## Purpose

Validate that skill deliverables meet their specifications. This is a parameterized QA engine that works across all categories by loading category-specific rule packs at runtime. Produces structured reports matching the code-review format.

## When This Skill Is Used

Orchestrator spawns this skill when:

1. User requests QA validation of deliverables
2. Blueprint phase requires quality gate before transition
3. Pre-handoff verification needed between skills
4. Post-batch validation for multiple deliverables

## Input

### Required

- **target_skill**: Name of skill whose output is being reviewed (e.g., `arch-create-ia`)
- **deliverable_paths**: One or more paths to deliverable files or directories

### Optional

- **category**: Category name (inferred from skill location if not provided)
- **scope**: Validation depth - `structure-only`, `full`, or `principles-only` (default: `full`)
- **execution_log_path**: Path to skill's execution log for consistency check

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

If the resolved route carries no entries, local-plan from the objective and resolved inputs before choosing an advertised audit route.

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

### Input Validation (BLOCKING)

**Step 1: Check Provided Inputs**

- [ ] `target_skill` provided and matches pattern `[prefix]-[a-z-]++`
- [ ] `deliverable_paths` provided and non-empty
- [ ] Paths exist (use Glob to verify)

**Step 2: Resolve Category**

If `category` not provided:
1. Search for skill in `/.claude/skills/[target_skill]/SKILL.md`
2. Extract category from skill prefix (e.g., `arch-` → `architecture`)
3. If not found: HALT

**Step 3: HALT if Missing**

If any required input is missing or invalid:
```
HALT: MISSING_INPUT: [list of missing inputs]
Reason: [explanation]
```

### Phase 1: Load Specification Sources

1. **Read target skill definition**
   - Path: `/.claude/skills/[target_skill]/SKILL.md`
   - Extract: Output section, Validation Checklist, Quality Criteria

2. **Read category principles** (if exists)
   - Path: `/.claude/skills/_principles/principles-[prefix].md` (derive prefix from skill name)
   - Note: Some categories may not have principles; proceed without

3. **Read category rule pack**
   - Path: `libraries/rules/[category].md`
   - Contains category-specific validation rules

### Phase 2: Universal Checks

Run these checks for ALL deliverables regardless of category:

1. **Existence Check**
   - All declared deliverable paths exist
   - Files are non-empty

2. **Structure Check**
   - YAML frontmatter present and valid (if expected)
   - Required sections present (per skill's Output section)
   - Section order matches specification

3. **Completeness Check**
   - Unfinished authored content is a finding (e.g., a published body section left as "[Client Name] provides [service]"). Quoted client copy such as "Coming Soon" or "[Name]" inside a quotation is not a finding. Framework runtime records (state, logs, receipts, captured evidence) are outside this content review.
   - No empty sections (heading with no content)
   - Handoff Notes section present (if skill requires it)

4. **Execution Log Consistency** (if log path provided)
   - Log exists
   - Deliverable paths in log match actual files
   - Summary in log matches deliverable content

### Phase 3: Quality Criteria Check

Compare deliverable against skill's Quality Criteria:

1. **Good Pattern Matching**
   - Check if deliverable exhibits patterns from "Good" examples
   - Score: matches found / patterns expected

2. **Bad Pattern Detection**
   - Check if deliverable contains anti-patterns from "Bad" examples
   - Flag any matches as findings

### Phase 4: Category Rule Pack

Load and apply rules from `libraries/rules/[category].md`:

1. Read the rule pack file
2. Apply each rule to the deliverable
3. Classify findings by severity

### Phase 5: Principle Adherence (if principles exist)

For each principle in `_principles/principles-[prefix].md`:

1. Look for evidence of principle application
2. Flag violations with specific examples
3. Note: Advisory findings, not blocking

### Phase 6: Generate Report

Produce QA report at: `/.spec/workspaces/[workspace]/deliverables/testing/qa-reports/[YYYY-MM-DD]-[target_skill].md`

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `checks/category-rules` | Load and apply category-specific validation rules from rule pack. | Invoke during Phase 4 of test-audit-deliverable. | yes | category, target_skill, deliverable_content | Returns category rule findings. |
| `checks/quality-criteria` | Compare deliverable against skill's Quality Criteria section. | Invoke during Phase 3 of test-audit-deliverable. | yes | deliverable_content, quality_criteria | Returns quality criteria findings and score. |
| `checks/universal` | Run universal checks that apply to all deliverables regardless of category. | Invoke during Phase 2 of test-audit-deliverable. | yes | deliverable_paths, skill_output_spec | Returns universal check findings with severity. |
| `finalize/check-merge` | Aggregates findings from all three check category batch agents into a unified QA report. Handles cross-category severity escalation and produces the final structured output. |  | yes | manifest_path, output_path, target_skill, deliverable_paths, qa_report |  |
| `prep/compute-check-batches` | Partitions the three independent check phases (universal, quality-criteria, category-rules) into batches for concurrent execution. |  | yes | target_skill, deliverable_paths, category, scope, batch_assignments |  |
| `reporting/qa-report` | Generate structured QA report with findings, verdict, and handoff notes. | Invoke during Phase 6 of test-audit-deliverable. | yes | universal_findings, quality_findings, category_findings, principle_findings | Returns complete QA report as markdown. |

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

## Output

### Deliverable Location

`/.spec/workspaces/[workspace]/deliverables/testing/qa-reports/[YYYY-MM-DD]-[target_skill].md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/testing/test-audit-deliverable/2026-01-22-write-content.md`

### Report Format

```markdown
---
created: [YYYY-MM-DD]
skill: test-audit-deliverable
version: 1.0.0
target_skill: [skill name]
category: [category]
scope: [full|structure-only|principles-only]
status: complete
verdict: [pass|fail|needs-revision]
---

# QA Report: [Target Skill] Deliverables

## Summary

| Dimension | Status | Findings |
|-----------|--------|----------|
| Completeness | pass/fail | [n] issues |
| Quality Criteria | pass/fail | [n] issues |
| Category Rules | pass/fail | [n] issues |
| Principle Adherence | pass/fail/n-a | [n] issues |

**Verdict:** [pass|fail|needs-revision]
**Rationale:** [1-2 sentence explanation]

## Findings

### Critical
[Blocking issues - deliverable cannot be used]

### High
[Significant issues - should fix before handoff]

### Medium
[Recommendations for improvement]

### Low
[Minor polish suggestions]

## Deliverables Reviewed

| Deliverable | Path | Status |
|-------------|------|--------|
| [name] | [path] | pass/fail |

## Specification Sources

- Skill Definition: [path]
- Category Principles: [path or "none"]
- Rule Pack: [path]

## Handoff Notes

- **Completed:** [what was validated]
- **Decisions:** [classification rationale]
- **Open:** [items needing follow-up]
```

### Verdict Rules

| Condition | Verdict |
|-----------|---------|
| Critical findings > 0 | `fail` |
| High findings > 0 | `needs-revision` |
| Medium findings > 5 | `needs-revision` |
| Otherwise | `pass` |

`finalize/check-merge` uses its separate `PASS|FAIL|PARTIAL` merge status and owns the cross-category escalation rule for CRITICAL findings across 2+ categories.

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Target skill, deliverables reviewed, verdict
- **Deliverables Created**: Path to QA report
- **Decisions**: Severity classifications, rule pack applied
- **Handoff Notes**: Priority issues to address

Return log path: `Log: [handoff.outputs.log_path]`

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

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/testing/test-audit-deliverable/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Agent output includes `Log: [handoff.outputs.log_path]` for orchestrator

### Input Validation
- [ ] Input validation executed
- [ ] Target skill resolved to valid path
- [ ] Category determined (explicit or inferred)
- [ ] All deliverable paths verified to exist

### Specification Loading
- [ ] Target skill SKILL.md read successfully
- [ ] Quality Criteria extracted
- [ ] Validation Checklist extracted
- [ ] Category principles loaded (or noted as absent)
- [ ] Rule pack loaded

### Report Quality
- [ ] Report exists at correct path
- [ ] All four dimensions assessed
- [ ] Every finding has severity assigned
- [ ] Every finding has specific evidence (path, line, content)
- [ ] Verdict matches finding severity rules
- [ ] Specification sources documented
- [ ] Handoff Notes section included
- [ ] No unfinished authored content in the report (quoted client copy and framework runtime records are not findings)

## Quality Criteria

**Good QA report:**
- Specific findings with file:line references where applicable
- Severity appropriate to actual impact
- Evidence quoted from deliverable
- Actionable remediation suggestions
- Verdict clearly justified by findings
- Rule pack correctly applied

**Bad QA report:**
- Vague findings ("could be better")
- No evidence or examples
- Everything marked same severity
- Verdict doesn't match findings
- Missing dimensions in assessment
- Rule pack ignored or misapplied
