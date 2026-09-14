---
name: subroutine-file
parent_skill: meta-update-skill-subroutines
inputs:
  required:
  - key: target_skill_path
    type: path
    description: Path to the target skill directory.
  optional:
  - key: subroutine_spec_path
    type: path
    description: Path to YAML spec file (mutually exclusive with subroutine_spec)
  - key: subroutine_spec
    type: string
    description: Inline YAML spec content (mutually exclusive with subroutine_spec_path)
  - key: context_targets
    type: object
    description: 'Required when the target skill uses context_loading.mode: conditional; maps new subroutine targets to complete library load sets'
  one_of:
  - mode: exactly_one
    keys:
    - subroutine_spec_path
    - subroutine_spec
    description: 'Provide exactly one: subroutine_spec_path OR subroutine_spec'
---

# Subroutine: writer/subroutine-file

## Purpose

Generate a subroutine markdown file from a validated spec by selecting the appropriate template, substituting all placeholders with spec values, and writing to the dispatcher-compatible path.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `validated_spec` | yaml | Subroutine spec that passed schema validation |
| `target_skill_path` | path | Path to target skill folder |

## Procedure

### Step 1: Validate Inputs

Check required inputs are present:

- [ ] `validated_spec`: [value or MISSING]
- [ ] `target_skill_path`: [value or MISSING]

If ANY input is MISSING:
```
HALT: MISSING_INPUT: [list of missing inputs]
```

### Step 2: Extract Spec Values

Parse the validated spec to extract:

```yaml
subroutine_id: [partition]/[name]
target_skill_name: [target_skill_name]
purpose: [purpose]
subroutine_kind: [feature|prep|unit|data|analysis]
inputs_required: [array]
inputs_optional: [array or empty]
outputs_written: [array]
halt_conditions: [array]
verification: [array]
```

Split `subroutine_id` into:
- `partition`: First segment (e.g., `analytics`)
- `name`: Second segment (e.g., `ga4`)

### Step 3: Select Template

Based on `subroutine_kind`:

| Kind | Template | Notes |
|------|----------|-------|
| `feature` | `kit/feature-subroutine-template.md` | Standard standalone subroutine |
| `prep` | Modified feature template | Add manifest update steps |
| `unit` | Modified feature template | Add unit spec loading, manifest status |
| `data` | Feature template | Data ingest or normalization contract |
| `analysis` | Feature template | Analysis contract or procedure |

Default to `feature` if kind not specified.

### Step 4: Generate Content

Generate the file content. **No inference allowed** - use only spec values:

1. **YAML Frontmatter**: Generate frontmatter block with `inputs:`, `outputs_written:`, and `outputs:` declarations:
   ```yaml
   ---
   name: "[partition]/[name]"
   parent_skill: "[target_skill_name]"
   version: "1.0.0"
   description: |
     [purpose from spec]
   inputs:
     required:
       - key: "[inputs_required[].name]"
         type: "[inputs_required[].type]"
         description: "[inputs_required[].description]"
     optional:
       - key: "[inputs_optional[].name]"
         type: "[inputs_optional[].type]"
         description: "[inputs_optional[].description]"
   outputs_written:
     - path: "[outputs_written[].path]"
       description: "[outputs_written[].description]"
   outputs:
     - key: "[derived from outputs_written[].path]"
       type: path
       description: "[outputs_written[].description]"
   ---
   ```
   - Map `inputs_required[].name` → `inputs.required[].key`
   - Map `inputs_optional[].name` → `inputs.optional[].key` (omit `optional:` section if empty)
   - Preserve `outputs_written[].ownership` only when the spec item includes it; omit absent ownership instead of writing `workspace`
   - Derive output `key` from the output path's semantic meaning (e.g., `[project_path]/src/components/Analytics.astro` → `analytics_component_path`)
2. **Header**: Replace `[partition]/[name]` with actual ID
3. **Purpose**: Use `purpose` from spec (verbatim)
4. **Required Inputs**: Build table from `inputs_required` array
   ```markdown
   | Input | Type | Description |
   |-------|------|-------------|
   | `[name]` | [type] | [description] |
   ```
5. **Procedure**: Use `procedure_steps` from spec (verbatim)
   - Convert array to numbered steps
   - Do not add, modify, or invent steps
   - If `procedure_steps` is empty or missing -> this should have been caught by validator
6. **Outputs**: Build table from `outputs_written` array
7. **Verification**: Convert `verification` array to checklist
8. **HALT Conditions**: Convert `halt_conditions` array to list

**Writer is a pure compiler**: template + substitution only. No generative content.

### Step 5: Create Partition Directory

Check if partition directory exists:

```
[target_skill_path]/subroutines/[partition]/
```

If directory does not exist:
1. Create it: `mkdir -p [target_skill_path]/subroutines/[partition]/`
2. Log: "Created partition directory: [partition]"

### Step 6: Write Subroutine File

Write generated content to:

```
[target_skill_path]/subroutines/[partition]/[name].md
```

Ensure:
- File uses UTF-8 encoding
- Line endings are LF (Unix-style)
- No trailing whitespace

### Step 7: Verify File Written

Confirm file exists and has expected content:

1. Read back the written file
2. Verify YAML frontmatter contains `inputs:` and `outputs:` declarations
3. Verify header matches: `# Subroutine: [partition]/[name]`
4. Verify all required sections present

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| Subroutine file | `[target_skill_path]/subroutines/[partition]/[name].md` | Generated subroutine markdown |

## Verification

After writing:

- [ ] File exists at `[target_skill_path]/subroutines/[partition]/[name].md`
- [ ] File header is `# Subroutine: [partition]/[name]`
- [ ] YAML frontmatter contains `inputs:` and `outputs:` declarations matching spec
- [ ] All 7 required sections present (Purpose, Required Inputs, Procedure, Outputs, Verification, HALT Conditions)
- [ ] Procedure Step 1 is input validation
- [ ] No placeholder brackets `[...]` remain (except in code examples)

## HALT Conditions

- `HALT: MISSING_INPUT: [validated_spec, target_skill_path]` – Required inputs not provided
- `HALT: TEMPLATE_NOT_FOUND: [kind]` – Template for subroutine kind not available
- `HALT: WRITE_FAILED: [path]` – Unable to write file to target path
- `HALT: VERIFICATION_FAILED: [reason]` – Written file doesn't match expected structure
