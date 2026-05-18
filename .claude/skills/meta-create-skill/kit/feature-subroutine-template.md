# Subroutine: [partition]/[name]

## Purpose

[1-2 sentence description of what this subroutine does. Be specific about the transformation or action performed.]

If this subroutine is the parent skill's focused-change surface, use `targeted/apply-change` and make it a thin wrapper over `/.claude/skills/_shared/subroutines/targeted/apply-change.md` instead of duplicating the shared process.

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

If output format is markdown and it is consumed by downstream skills, include the metadata boundary delimiter before internal-only notes/metadata sections (per `/_shared/subroutines/conventions/deliverable-metadata-boundary.md`):

```markdown
<!-- METADATA -->
```

Include required frontmatter if applicable:
```yaml
---
created: [YYYY-MM-DD]
subroutines: ["[partition]/[name]"]
status: complete
---
```

## Outputs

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
