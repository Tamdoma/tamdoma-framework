---
name: test-review-code
version: "2.1.0"
_schema_version: "3.0.0"
description: |
  Performs systematic code review using Google's 3-pass methodology for comprehensive validation. Identifies bugs, security vulnerabilities, and maintainability issues through structured analysis. Categorizes findings by severity with actionable fix recommendations. Validates coding standards compliance, error handling patterns, and architectural consistency before merge approval.
model: opus
tools: Read, Write, Glob, Grep, Bash
output-type: artifact
workspace: testing
inputs:
  required:
    - key: review_paths
      type: array
      items_type: path
      description: "Files or directories to review"
    - key: review_scope
      type: enum
      values: [full, security-only, standards-only]
      description: "Review depth/scope"
  optional:
    - key: change_description
      type: string
      description: "Change description/requirements (optional)"
    - key: language_context
      type: string
      description: "Language/framework context (optional)"
    - key: style_guide_path
      type: path
      description: "Project-specific style guide path (optional)"
    - key: known_issues
      type: array
      items_type: string
      description: "Known issues to verify (optional)"
    - key: subroutines
      type: array
      description: "Optional ordered subroutine targets to execute exactly. Omit or pass [] for Direct Mode local planning."
kit:
  quickref: kit/quickref.md
sources:
  - https://google.github.io/eng-practices/review/reviewer/
  - https://addyosmani.com/blog/code-reviews/
libraries:
  required: []
# CC2.x Skill Tool Configuration
context: fork
allowed-tools: [Read, Write, Glob, Grep, Bash]
disable-model-invocation: true
argument-hint: "[handoff-json-path]"
---

# Code Review

## Overview

Perform systematic code review using Google's proven 3-pass methodology. Produces a categorized findings report with severity levels, specific line references, feedback prefixes, and recommended fixes.

## When This Skill Is Used

Orchestrator spawns test-agent with this skill when:

1. Developer requests self-review before handoff
2. Pre-merge validation needed
3. User explicitly requests code quality check
4. Post-bug-fix verification required

## Input

What this skill needs to start (handoff inputs):

- **Required:** `review_paths` - Files/directories to review
- **Required:** `review_scope` - `full` | `security-only` | `standards-only`
- **Optional:** `change_description` - Change description/requirements
- **Optional:** `language_context` - Language/framework context
- **Optional:** `style_guide_path` - Project-specific style guide path
- **Optional:** `known_issues` - List of known issues to verify

**File Type Scope:**
- **Code files** (.js, .ts, .py, etc.): Full review (all 10 categories)
- **Config files** (.yaml, .json, .toml): Correctness and consistency only
- **Documentation** (.md): Excluded unless explicitly requested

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

This skill runs Step 0 and any Step 0.x startup/context-loading steps before targeted dispatch. When `handoff.subroutines` is present and non-empty, dispatch only the requested subroutines after startup and skip unrelated post-dispatch sequencing.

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

### Phase 1: Preparation

Before diving into code:

1. **Scope Analysis**
   - List files to review
   - Count files, estimate effort
   - Identify file types and languages

2. **Scope Assessment**
   - If >30 files: Recommend scope reduction or batch into multiple reviews
   - Large reviews reduce quality; smaller focused reviews are more effective
   - Consider splitting by: feature area, file type, or priority

3. **Read Project Context**
   - Check for `.eslintrc`, `prettier.config.js`, or similar style configs
   - Identify test files and testing patterns in use
   - Note existing code patterns (naming, structure)

### Phase 2: Overview Pass

**Purpose:** Understand intent, catch fundamental issues early.

1. Read change description/requirements (if provided)
2. Skim all changed files to understand the overall change
3. Ask yourself: **"Does this change make sense?"**
   - Is the approach reasonable?
   - Does it belong in this codebase?
   - Is the timing appropriate?

4. **If fundamentally flawed:**
   - Stop review immediately
   - Provide feedback courteously with reasoning
   - Suggest alternative direction
   - Do NOT proceed to detailed review

### Phase 3: Main Components Pass

**Purpose:** Review significant files first, catch design flaws early.

1. Identify the most significant files (largest logical changes)
2. Review these files first for:
   - **Design:** Architecture, system integration, component interactions
   - **Functionality:** Does it achieve intended purpose?
   - **Complexity:** Is it over-engineered?

3. **If major design problems exist:**
   - Flag immediately
   - Note that remaining code may need rework
   - Continue but deprioritize detailed review of dependent code

### Phase 4: Systematic Pass

**Purpose:** Complete review of all remaining files.

1. Review remaining files in logical order
2. **Read tests BEFORE implementation** to understand intended behavior
3. Apply the 10-category checklist to each file

### Final Step: Write Execution Log

Write log exactly to: `handoff.outputs.log_path`

Use template from `/.claude/workflow/templates/skill-log-template.md`

Log must include:
- **Summary**: Files reviewed, verdict, finding counts by severity
- **Deliverables Created**: Path to review document
- **Decisions**: Severity classifications, verdict rationale
- **Handoff Notes**: Priority items to address

Return log path in Task output: `Log: /.spec/workspaces/[workspace]/logs/testing/code-review/[filename].md`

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

## Subroutines

| id | purpose | use when | multi-fit | key inputs | key outputs |
|---|---|---|---|---|---|
| `passes/main-components` | Review significant files first to catch design flaws early. | Invoke during Phase 3 of test-review-code. | yes | file_paths | Returns: - Main components list |
| `passes/overview` | Execute the overview pass to understand intent and catch fundamental issues early. | Invoke during Phase 2 of test-review-code. | yes | file_paths, change_description | Returns: - Overview assessment |
| `passes/systematic-review` | Complete systematic review of all remaining files using 10-category checklist. | Invoke during Phase 4 of test-review-code. | yes | file_paths, file_types | Returns findings per file with category and severity. |
| `reporting/classify-findings` | Classify all findings by severity and apply feedback prefixes. | Invoke after all review passes complete in test-review-code. | yes | findings, Issue:, Suggestion:, Nit:, Question: | Returns classified findings grouped by severity. |
| `reporting/validate-verdict` | Determine review verdict based on finding counts and severity rules. | Invoke after findings are classified in test-review-code. | yes | findings | Returns: - Verdict (block, fix-required, approve) |

> **BLOCKING PREREQUISITE:** Before dispatching or local-planning, complete startup and handoff validation. Skipping causes silent data loss because handoff inputs and output paths will not be loaded.

## Dispatch and Local Planning

See: `/.claude/skills/_shared/common-boilerplate.md#dispatch-contract`
See: `/.claude/skills/_shared/common-boilerplate.md#subroutine-execution-contract`

When `handoff.subroutines` is non-empty, execute the listed targets in array order with no substitution. Run startup first, then read each `subroutines/<partition>/<name>.md` file and execute it inline. Do not reorder, skip, replace, or fall back to a whole-skill path.

When `handoff.subroutines` is omitted or empty, local-plan from `handoff.objective` plus resolved inputs. Use the whole-skill default route when the objective asks for the full skill outcome, or choose the best-fit advertised subroutine or ordered subroutine set when the objective clearly names narrower work. Halt with `NEEDS_CLARIFICATION` only when no safe advertised route exists.

Record local planning with this shape:

```yaml
execution_log_entry:
  chosen_plan: ["<subroutine-id>", ...]
  rationale: "<short string>"
```

## Review Categories (Google's Checklist)

For each file, evaluate:

| Category | What to Check |
|----------|---------------|
| **Design** | Architecture, system integration, component interactions. Does it fit the system? |
| **Functionality** | Intended behavior achieved? Edge cases? Concurrency issues? |
| **Complexity** | Quick to understand? Over-engineered? Speculative features? |
| **Tests** | Are tests included? Correct, sensible, useful? Simple assertions? (If no tests: note as finding) |
| **Naming** | Clear names that communicate purpose without being too long |
| **Comments** | Explain WHY, not WHAT. Clear English. Not redundant with code. |
| **Style** | Consistent with codebase. Follows style guide. No major style changes mixed with functionality. |
| **Documentation** | READMEs updated? API docs current? Guides reflect changes? |
| **Security** | Input validation? Injection risks? Sensitive data handling? Auth patterns? |
| **Performance** | Bottlenecks? Inefficient algorithms? Resource leaks? |

## Feedback Prefixes

Use these prefixes to clarify intent:

| Prefix | Meaning | Severity Mapping |
|--------|---------|------------------|
| `Issue:` | Must address before approval | Critical or High |
| `Suggestion:` | Recommended but not blocking | Medium |
| `Nit:` | Optional polish, can ignore | Low |
| `Question:` | Need clarification before deciding | N/A |
| `Praise:` | Acknowledge good practices | N/A |

**Communication Guidelines:**
- Focus on code, not developer ("This function could be simplified" not "You wrote this wrong")
- Provide specific, actionable suggestions
- Balance criticism with acknowledgment of good practices
- For non-blocking suggestions, explicitly state they can be deferred

## Severity Classification

| Severity | Definition | Action | Prefix |
|----------|------------|--------|--------|
| Critical | Security vulnerability or crash bug | Block merge | Issue: |
| High | Logic error or major functional gap | Fix before merge | Issue: |
| Medium | Standards violation or code smell | Should fix | Suggestion: |
| Low | Style inconsistency or minor improvement | Optional | Nit: |

## Verdict Rules

Determine verdict based on finding counts:

| Condition | Verdict | Rationale |
|-----------|---------|-----------|
| Critical > 0 | `block` | Security/crash issues must be fixed |
| High > 0 | `fix-required` | Logic errors need addressing |
| Medium > 10 | `fix-required` | Too many code smells indicate systemic issues |
| Otherwise | `approve` | Code is ready for merge |

## Output

### Deliverable Location

`/.spec/workspaces/[workspace]/deliverables/testing/reviews/[date]-[scope]-review.md`

### Execution Log Path Example

Write exactly to `handoff.outputs.log_path`.

Example only, not authoritative:
`/.spec/workspaces/[workspace]/logs/testing/code-review/[YYYY-MM-DD]-[scope].md`

### Format

```markdown
---
created: [YYYY-MM-DD]
skill: test-review-code
version: 2.0.0
scope: [files reviewed]
status: complete
verdict: [approve|block|fix-required]
---

# Code Review: [Scope Description]

## Summary

| Severity | Count |
|----------|-------|
| Critical | [n] |
| High | [n] |
| Medium | [n] |
| Low | [n] |

**Verdict:** [approve|block|fix-required]
**Rationale:** [1-2 sentence explanation]

## Praise

What was done well:

- **Praise:** [file:line] [positive observation]
- **Praise:** [aspect] [why it's good]

## Findings

### Critical

#### [CRIT-001] [Brief Title]
- **File:** [path]:[line]
- **Category:** [Design|Functionality|Security|etc.]
- **Issue:** [description of what's wrong]
- **Evidence:**
  ```[lang]
  [code snippet]
  ```
- **Recommendation:** [specific fix]

### High

#### [HIGH-001] [Brief Title]
- **File:** [path]:[line]
- **Category:** [category]
- **Issue:** [description]
- **Evidence:**
  ```[lang]
  [code snippet]
  ```
- **Recommendation:** [specific fix]

### Medium

#### [MED-001] [Brief Title]
- **File:** [path]:[line]
- **Category:** [category]
- **Suggestion:** [description]
- **Recommendation:** [specific improvement]

### Low

#### [LOW-001] [Brief Title]
- **File:** [path]:[line]
- **Nit:** [description]

### Questions

#### [Q-001] [Brief Title]
- **File:** [path]:[line]
- **Question:** [what needs clarification]
- **Context:** [why this matters for the review]

## Files Reviewed

| File | Findings | Notes |
|------|----------|-------|
| [path] | [n] | [any notes] |
| [path] | [n] | [any notes] |

## Review Process Notes

- **Overview Pass:** [Does change make sense? Any fundamental issues?]
- **Main Components:** [Which files reviewed first? Any design concerns?]
- **Tests Reviewed:** [Yes/No/None exist]

## Handoff Notes

- **Completed:** [what was reviewed]
- **Decisions:** [choices about scope, severity classification]
- **Open:** [areas not reviewed, needs follow-up]
```

## Validation Checklist

Before completing, verify:

### Execution Log
- [ ] Log exists at `/.spec/workspaces/[workspace]/logs/testing/code-review/`
- [ ] Log includes Summary, Deliverables, Decisions, Handoff Notes
- [ ] Task output includes `Log: [handoff.outputs.log_path]` for orchestrator

**Process:**
- [ ] Overview pass completed (change makes sense)
- [ ] Main components reviewed first
- [ ] Tests read before implementation (if tests exist)
- [ ] All 10 categories considered for each file

**Findings:**
- [ ] Every finding has file:line reference
- [ ] Every finding has category assigned
- [ ] Every finding has severity assigned
- [ ] Every finding uses correct prefix (Issue/Suggestion/Nit/Question)
- [ ] Every finding has specific recommendation
- [ ] Findings grouped by severity

**Positive Feedback:**
- [ ] At least one Praise item included (find something good)
- [ ] Feedback focuses on code, not developer

**Output:**
- [ ] Summary table counts match actual findings
- [ ] Verdict is one of: approve, block, fix-required
- [ ] Verdict rationale provided
- [ ] Verdict justified by findings
- [ ] Files Reviewed table populated
- [ ] Review Process Notes section completed
- [ ] Handoff Notes section included
- [ ] No placeholder text remains

## Quality Criteria

**Good code review:**
- Follows 3-pass methodology (overview → main → systematic)
- Specific line references for every finding
- Severity appropriate to impact
- Uses feedback prefixes correctly
- Recommendations are actionable (not "fix this")
- Includes at least one Praise item
- Verdict justified by findings
- Questions used for genuine clarification needs

**Bad code review:**
- Jumps straight to details without overview
- Vague findings ("code could be better")
- No line numbers
- Everything marked high severity
- Only negative feedback (no Praise)
- Prefix missing or misused
- Verdict doesn't match findings
