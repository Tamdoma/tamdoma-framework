---
name: validation/blocking-input
type: shared
version: "1.0.0"
description: |
  3-step input validation protocol used by all skills. Checks provided inputs,
  searches for missing ones, and HALTs if still missing.
---

# Blocking Input Validation

## Purpose

Ensures all required inputs are present before skill execution proceeds.
This subroutine prevents skills from proceeding with invented or missing data.

## Process

### Step 1: Check Provided Inputs

For each required input, determine its status:
- Check the spawn prompt for explicit values
- Check `/.spec/shared/business/` for user-provided data
- Check prior phase deliverables for inherited values

List each input with `[value]` or `MISSING`.

### Step 2: Search for Missing Inputs

If ANY input is MISSING:
1. Glob `/.spec/shared/business/**/*` for relevant files
2. Check `/.spec/[workspace]/deliverables/` for prior skill outputs
3. Grep for relevant terms across workspace

Document what was searched and results.

### Step 3: HALT if Still Missing

If ANY required input is STILL MISSING after searching:
1. DO NOT proceed with invented data
2. Return: `HALT: MISSING_INPUT: [list of missing inputs]`
3. Orchestrator will gather inputs and re-spawn

## Output

The subroutine MUST output this block before the skill proceeds:

```
INPUT VALIDATION
================
[checkmark] [Input Name]: [value found or path to file]
[x] [Input Name]: MISSING - [what was searched]

Status: ALL VERIFIED | HALT - MISSING INPUTS
```

## Return Values

- **ALL VERIFIED**: Proceed with skill execution
- **HALT - MISSING INPUTS**: Stop execution, return halt message

## Usage from Skills

Skills reference this subroutine via:
```markdown
### Input Validation (BLOCKING)

See: `/.claude/skills/_shared/common-boilerplate.md#input-validation`

Required inputs for this skill:
- [ ] [Input 1]: [value or MISSING]
- [ ] [Input 2]: [value or MISSING]

OUTPUT the INPUT VALIDATION block before proceeding.
```

## Notes

- This is the FIRST step of every skill execution
- Never invent data if inputs are missing
- Orchestrator will handle input gathering on HALT
