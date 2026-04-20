---
name: [partition]/[name]
parent_skill: [prefix]-[skill-name]
version: "1.0.0"
description: |
  Generic subroutine template for skill-specific logic.
  Use this as the baseline for non-prep, non-batch, and non-finalize subroutines.
---

# [Subroutine Name]

## Purpose

[1-2 sentences describing what this subroutine does and where it fits in the skill flow.]

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| [input_key] | [type] | Yes | [What this input provides] |

## Process

### Step 1: Load Inputs

1. Read required inputs from `handoff.inputs.*`.
2. Validate any blocking prerequisites.
3. If required data is missing: `HALT: MISSING_INPUT: [key]`.

### Step 2: Execute Subroutine Logic

1. [Skill-specific operation A]
2. [Skill-specific operation B]
3. [Skill-specific operation C]

### Step 3: Write Outputs

1. Write output artifacts to the paths in `handoff.outputs.*`.
2. If writing shared artifacts, ensure this subroutine is single-writer by design.

### Step 4: Return

```text
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] Required inputs validated before execution
- [ ] Output paths resolved from handoff
- [ ] Return format matches `DONE\\nLog: [path]`
