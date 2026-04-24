---
name: test-audit-deliverable
version: "1.1.0"
_schema_version: "3.0.0"
description: |
  Validates skill deliverables against specifications for completeness, quality criteria compliance, and domain principle adherence. Reviews outputs from any category skill using parameterized rule packs. Produces structured QA reports with severity classifications and actionable remediation. Use for quality gates, pre-handoff verification, and blueprint phase transitions.
model: opus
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
    - key: subroutine
      type: string
      description: "Optional dispatcher target (partition/name)"
kit:
  quickref: kit/quickref.md
libraries:
  required:
    - path: libraries/rules/architecture.md
      default_load: true
    - path: libraries/rules/broadcasting.md
      default_load: true
    - path: libraries/rules/design.md
      default_load: true
    - path: libraries/rules/development.md
      default_load: true
    - path: libraries/rules/improvement.md
      default_load: true
    - path: libraries/rules/meta.md
      default_load: true
    - path: libraries/rules/testing.md
      default_load: true
    - path: libraries/rules/writing.md
      default_load: true
# PE2: Parallel Execution Flags
context_loading:
  mode: legacy_full
parallelizable: true
parallel_dimension: check-categories
parallel_max: 3
parallel_notes: |
  Three independent check categories (universal, quality-criteria, category-rules)
  run concurrently. Finalize (check-merge) aggregates into unified QA report.
unit_execution:
  spec_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/unit-specs/"
  manifest_path_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/manifest.yaml"
  batch_assignments_pattern: "/.spec/workspaces/[workspace]/context/testing/[project]/_batch-assignments.yaml"
  subroutine_path: "subroutines/batch/"
  batching:
    units_per_agent_per_round: 3
  allowed_prep:
    - "prep/compute-check-batches"

# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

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
   - No placeholder text: `[TODO]`, `[TBD]`, `[PLACEHOLDER]`, `Lorem ipsum`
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

| Identifier | Purpose | When to Use |
|------------|---------|-------------|
| `checks/universal` | Run checks for all deliverables | Phase 2 |
| `checks/quality-criteria` | Compare against skill's Quality Criteria | Phase 3 |
| `checks/category-rules` | Load and apply category-specific rules | Phase 4 |
| `reporting/qa-report` | Generate structured QA report | Phase 6 |
| `prep/compute-check-batches` | Partition 3 check categories into batches for concurrent execution | Pre-batch |
| `batch/check-batch` | Execute one check category per batch agent | Batch |
| `finalize/check-merge` | Aggregate per-category findings into unified QA report | Post-batch |

### Dispatcher

If `subroutine` parameter provided:
1. Load `subroutines/[partition]/[name].md`
2. Execute subroutine with provided inputs
3. Return subroutine output

Supported partitions: `checks`, `reporting`, `prep`, `batch`, `finalize`

## Output

### Deliverable Location

`/.spec/workspaces/[workspace]/deliverables/testing/qa-reports/[YYYY-MM-DD]-[target_skill].md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/testing/deliverable-qa/[YYYY-MM-DD]-[target_skill].md`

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

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Log must include:
- **Summary**: Target skill, deliverables reviewed, verdict
- **Deliverables Created**: Path to QA report
- **Decisions**: Severity classifications, rule pack applied
- **Handoff Notes**: Priority issues to address

Return log path: `Log: [handoff.outputs.log_path]`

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
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/testing/deliverable-qa/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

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
- [ ] No placeholder text in report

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
