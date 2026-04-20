# Subroutine: passes/overview

## Purpose

Execute the overview pass to understand intent and catch fundamental issues early.

## When to Use

Invoke during Phase 2 of test-review-code.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `file_paths` | array | Yes | Files to review |
| `change_description` | string | No | Description of the changes |

## Process

### Overview Pass Goals

1. Read change description/requirements (if provided)
2. Skim all changed files to understand the overall change
3. Answer: **"Does this change make sense?"**

### Key Questions

- Is the approach reasonable for this codebase?
- Does this change belong here?
- Is the timing appropriate?
- Is the scope appropriate (not too broad or narrow)?

### Fundamental Issues to Catch

- Wrong architectural approach
- Feature doesn't fit system design
- Major security concerns
- Significant performance implications
- Breaking changes to public API

### If Fundamentally Flawed

1. **STOP review immediately**
2. Provide feedback courteously with reasoning
3. Suggest alternative direction
4. Do NOT proceed to detailed review

### Deliverable

Document overview findings:
- Overall impression
- Fundamental issues (if any)
- Recommendation to proceed or stop

## Output

Returns:
- Overview assessment
- Proceed flag (yes/no)
- Fundamental issues list (if stopping)

## Validation

- [ ] Change description read (if provided)
- [ ] All files skimmed
- [ ] "Does this make sense?" answered
- [ ] Fundamental issues flagged if found
- [ ] Clear proceed/stop recommendation
