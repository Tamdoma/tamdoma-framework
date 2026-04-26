---
name: "[partition]/[name]"
parent_skill: "[skill-name]"
version: "1.0.0"
description: |
  [1-2 sentence description of what this subroutine does. Be specific about the transformation or action performed.]
inputs:
  required:
    - key: "[input_name]"
      type: "[path|string|object|array|number|boolean]"
      description: "[What this input provides]"
  optional:
    - key: "[input_name]"
      type: "[path|string|object|array|number|boolean]"
      description: "[What this input provides]"
outputs_written:
  - path: "[path or pattern written to disk]"
    description: "[What file or directory this subroutine writes]"
outputs:
  - key: "[output_name]"
    type: "[path|string|object|array]"
    description: "[What this output contains]"
---

# Subroutine: [partition]/[name]

## Purpose

[1-2 sentence description of what this subroutine does. Be specific about the transformation or action performed.]

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `[input_name]` | [path/string/yaml/boolean] | [What this input provides] |

## Procedure

### Step 1: Validate Inputs

Check all required inputs are present:

- [ ] `[input_1]`: [value or MISSING]
- [ ] `[input_2]`: [value or MISSING]

If ANY input is MISSING:
```
HALT: MISSING_INPUT: [list of missing inputs]
```

### Step 2: [Primary Action]

[Describe the main action with numbered substeps]

1. [Substep 1]
2. [Substep 2]
3. [Substep 3]

### Step 3: [Secondary Action]

[If applicable, describe follow-up actions]

1. [Substep 1]
2. [Substep 2]

### Step 4: Write Output

Write the result to the output location:

- Path: `[output_path]`
- Format: [markdown/yaml/json/etc.]

Include required frontmatter if applicable:
```yaml
---
created: [YYYY-MM-DD]
subroutines: ["[partition]/[name]"]
status: complete
---
```

## Outputs

`outputs_written` in frontmatter declares file outputs written to disk. `outputs` remains the return-value surface. Use `outputs_written[].ownership: shared` only when the subroutine's primary deliverable should auto-promote after QA.

| Output | Location | Description |
|--------|----------|-------------|
| [output_name] | `[path or pattern]` | [What this output contains] |

## Verification

After completion, verify:

- [ ] [Binary check 1 - can be answered yes/no]
- [ ] [Binary check 2]
- [ ] [Binary check 3]

## HALT Conditions

- `HALT: MISSING_INPUT: [required inputs]` – One or more required inputs not provided
- `HALT: [CONDITION_NAME]: [description]` – [When this condition applies]
