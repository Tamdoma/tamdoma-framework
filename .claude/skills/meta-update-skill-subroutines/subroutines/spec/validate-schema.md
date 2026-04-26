# Subroutine: spec/validate-schema

## Purpose

Validate a subroutine spec YAML against the required schema, enforcing hard gates for ID format, target path validity, and content completeness. Returns a validation report with pass/fail status and specific errors.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `spec_content` | yaml | Parsed YAML content of the subroutine spec |

## Procedure

### Step 1: Validate Inputs

Check required inputs are present:

- [ ] `spec_content`: [value or MISSING]

If `spec_content` is MISSING:
```
HALT: MISSING_INPUT: [spec_content]
```

### Step 2: ID Gating

Validate the `subroutine_id` field:

1. **Check field exists**: If `subroutine_id` is missing → FAIL
2. **Check segment count**: Split by `/` - must have exactly 2 segments
   - `analytics/ga4` → PASS (2 segments)
   - `forms/contact/formspark` → FAIL (3 segments)
   - `analytics` → FAIL (1 segment)
3. **Check segment format**: Both segments must match `^[a-z][a-z0-9-]*$`
   - No uppercase letters
   - No underscores
   - No spaces
   - Must start with lowercase letter
4. **Check segments non-empty**: Neither segment can be empty string

If ANY check fails:
```
HALT: INVALID_ID: [subroutine_id] - [specific reason]
```

### Step 3: Path Gating

Validate the `target_skill_path` field:

1. **Check field exists**: If `target_skill_path` is missing → FAIL
2. **Check path prefix**: Must start with `/.claude/skills/`
   - `/.claude/skills/dev-build-astro` → PASS
   - `./skills/astro` → FAIL
   - `/some/random/path` → FAIL
3. **Check prefix matches category**: Extract prefix from skill name, compare to `target_category`
   - Skill: `dev-build-astro` with `target_category: dev` → PASS
   - Skill: `dev-build-astro` with `target_category: write` → FAIL
4. **Check SKILL.md exists**: Read `[target_skill_path]/SKILL.md`
   - If file exists → PASS
   - If file missing → FAIL

If ANY check fails:
```
HALT: INVALID_PATH: [target_skill_path] - [specific reason]
```

### Step 4: Content Gating

Validate required content fields:

1. **Check `target_skill_name`**: Must be non-empty string
2. **Check `purpose`**: Must be non-empty string
3. **Check `use_when`**: Must be non-empty string
4. **Check `multi_fit`**: Must be `yes`, `no`, or `ordered-only`
5. **Check `target_category`**: Must be valid category name
   - Valid: `meta`, `development`, `writing`, `design`, `architecture`, `testing`, `broadcasting`, `improvement`
6. **Check `inputs_required`**: Must be non-empty array
   - Each item must have `name`, `type`, `description`
7. **Check `inputs_optional`**: If present, must be an array with valid items
   - Each item must have `name`, `type`, `description`
   - No duplicate `name` values with `inputs_required`
8. **Check `outputs_written`**: Must be non-empty array
   - Each item must have `path`, `description`
   - If `ownership` is present, it must be `workspace` or `shared`
   - If `path` ends with `.md`, each item MUST include `metadata_boundary` as a boolean
   - If `path` ends with `.md` and does NOT include `/logs/`, `metadata_boundary` MUST be `true`
   - If `path` does NOT end with `.md`, `metadata_boundary` MUST be absent or `false`
9. **Check `procedure_steps`**: Must be non-empty array
   - Each item must be a string describing a step
   - First step should be input validation
   - At least 3 steps required
10. **Check `halt_conditions`**: Must be non-empty array
   - At least one must contain `MISSING_INPUT`
11. **Check `verification`**: Must have at least 3 items
12. **Check `direct_mode_or_whole_skill_impact`**: Must be non-empty string; use `none` only when behavior is unchanged
13. **Check `skill_table_update`**: Must include `id`, `purpose`, `use_when`, and `multi_fit` matching this spec
14. **Check `context_targets`**: Required when target skill uses `context_loading.mode: conditional`

If ANY check fails:
```
HALT: MISSING_REQUIRED_FIELD: [field_name] - [specific reason]
```

If markdown output metadata boundary checks fail:
```
HALT: MISSING_METADATA_BOUNDARY: [outputs_written.path] - markdown deliverable is missing required metadata boundary flag
```

If metadata boundary flag is invalid for output type:
```
HALT: INVALID_METADATA_BOUNDARY_FLAG: [outputs_written.path] - metadata_boundary true is only valid for markdown outputs
```

### Step 5: Generate Validation Report

Compile results into structured report:

```yaml
validation_result:
  status: [PASS|FAIL]
  id_gating:
    status: [PASS|FAIL]
    subroutine_id: [value]
    errors: [list or empty]
  path_gating:
    status: [PASS|FAIL]
    target_skill_path: [value]
    skill_md_exists: [true|false]
    errors: [list or empty]
  content_gating:
    status: [PASS|FAIL]
    fields_checked:
      target_skill_name: [PASS|FAIL]
      purpose: [PASS|FAIL]
      use_when: [PASS|FAIL]
      multi_fit: [PASS|FAIL]
      target_category: [PASS|FAIL]
      inputs_required: [PASS|FAIL]
      inputs_optional: [PASS|FAIL|SKIPPED]
      outputs_written: [PASS|FAIL]
      metadata_boundary: [PASS|FAIL]
      procedure_steps: [PASS|FAIL]
      halt_conditions: [PASS|FAIL]
      verification: [PASS|FAIL]
    errors: [list or empty]
```

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| Validation report | Returned to caller | YAML structure with pass/fail and errors |

## Verification

After validation:

- [ ] All three gating categories evaluated (ID, Path, Content)
- [ ] Each failed check has specific error message
- [ ] Overall status is PASS only if all gates pass
- [ ] HALT issued for any failed gate
- [ ] Markdown outputs include valid metadata_boundary flags

## HALT Conditions

- `HALT: MISSING_INPUT: [spec_content]` – No spec content provided
- `HALT: INVALID_ID: [id]` – ID doesn't have exactly 2 kebab-case segments
- `HALT: INVALID_PATH: [path]` – Path not under `/.claude/skills/` or SKILL.md missing
- `HALT: MISSING_REQUIRED_FIELD: [field]` – Required spec field missing or invalid
- `HALT: INSUFFICIENT_VERIFICATION: [count]` – Fewer than 3 verification items
- `HALT: MISSING_METADATA_BOUNDARY: [path]` – Markdown deliverable output missing required `metadata_boundary: true`
- `HALT: INVALID_METADATA_BOUNDARY_FLAG: [path]` – Non-markdown output incorrectly marked with `metadata_boundary: true`
- `HALT: INVALID_OWNERSHIP: [path]` – `outputs_written[].ownership` must be `workspace` or `shared`
