---
name: legacy-structure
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

# Subroutine: migration/legacy-structure

## Purpose

Migrate old subroutine patterns (nested folder structures like `subroutines/forms/formspark/SUBROUTINE.md`) to the new flat structure (`subroutines/forms/formspark.md`). Updates the SKILL.md table accordingly.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `target_skill_path` | path | Path to skill folder to migrate |
| `migration_policy` | string | One of: `preserve` (default), `rename`, `delete`. Controls legacy file handling |

### Migration Policy Options

| Policy | Legacy File Behavior | Default |
|--------|---------------------|---------|
| `preserve` | Keep legacy files unchanged (copy-only migration) | Yes |
| `rename` | Rename legacy files to `.legacy` extension | No |
| `delete` | Delete legacy files after successful migration | No |

**Safety default**: `preserve` ensures no data loss. Use `delete` only after verifying migration.

## Procedure

### Step 1: Validate Inputs

Check required inputs are present:

- [ ] `target_skill_path`: [value or MISSING]

If `target_skill_path` is MISSING:
```
HALT: MISSING_INPUT: [target_skill_path]
```

### Step 2: Scan for Legacy Patterns

Search for legacy subroutine structures in target skill:

```
[target_skill_path]/subroutines/*/*/SUBROUTINE.md
[target_skill_path]/subroutines/*/*/subroutine.md
[target_skill_path]/subroutines/*/*/*/*.md  (3+ levels deep)
```

Legacy patterns to detect:
- `subroutines/forms/formspark/SUBROUTINE.md` → Should be `subroutines/forms/formspark.md`
- `subroutines/units/service/page.md` → Should be `subroutines/units/service-page.md`
- Any structure with more than 2 path segments after `subroutines/`

Build list of legacy files found.

### Step 3: Build Migration Map

For each legacy file, determine the target path:

| Legacy Path | Target Path | New ID |
|-------------|-------------|--------|
| `subroutines/forms/formspark/SUBROUTINE.md` | `subroutines/forms/formspark.md` | `forms/formspark` |
| `subroutines/units/service/page.md` | `subroutines/units/service-page.md` | `units/service-page` |

Rules:
1. Flatten to 2 segments: `partition/name`
2. Convert folder name to filename: `folder/SUBROUTINE.md` → `folder.md`
3. Merge nested folders with hyphen: `units/service/page` → `units/service-page`

### Step 4: Check for Ambiguous Mappings

Detect conflicts where multiple legacy files would map to same target:

Example conflict:
- `subroutines/forms/contact/email.md` → `subroutines/forms/contact-email.md`
- `subroutines/forms/contact-email/SUBROUTINE.md` → `subroutines/forms/contact-email.md`

If ANY ambiguous mapping exists:
```
HALT: AMBIGUOUS_MAPPING: [list of conflicts]
```

### Step 5: Check Target Path Conflicts

Before writing, check if target path already exists:

If `[target_skill_path]/subroutines/[partition]/[name].md` already exists:
```
HALT: TARGET_EXISTS: [path] - cannot overwrite existing file without explicit policy
```

### Step 6: Execute Migrations

For each non-conflicting migration:

1. **Read legacy file content**
2. **Update header**: Change `# Subroutine: [old-id]` to `# Subroutine: [new-id]`
3. **Write to new location**: `subroutines/[partition]/[name].md`
4. **Handle legacy file based on `migration_policy`**:
   - `preserve`: Leave legacy file unchanged
   - `rename`: Rename to `[original-path].legacy`
   - `delete`: Delete legacy file (only after confirming new file written)
5. **Do not remove directories** - leave cleanup to manual review

Track results:
```yaml
migrations:
  - legacy: subroutines/forms/formspark/SUBROUTINE.md
    target: subroutines/forms/formspark.md
    status: success
```

### Step 6: Update SKILL.md Table

For each successful migration:

1. Find old entry in Subroutines table (if exists)
2. Update path to new location
3. Ensure ID matches new 2-segment format
4. Sort table lexicographically

If table doesn't exist:
```
HALT: MISSING_SECTION: ## Subroutines section not found - add section manually before migration
```

### Step 7: Generate Migration Report

Compile results:

```markdown
## Migration Report

**Skill**: [target_skill_path]
**Date**: [YYYY-MM-DD]

### Summary
- Legacy files found: [N]
- Successfully migrated: [N]
- Skipped (conflicts): [N]

### Migrations Completed
| Legacy Path | New Path | New ID |
|-------------|----------|--------|
| ... | ... | ... |

### Skipped (Manual Review Required)
| Legacy Path | Reason |
|-------------|--------|
| ... | Ambiguous mapping with [other path] |
```

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| Migrated subroutines | `[target_skill_path]/subroutines/[partition]/[name].md` | Flattened subroutine files |
| Updated SKILL.md | `[target_skill_path]/SKILL.md` | Table with updated paths |
| Migration report | Returned to caller | Summary of changes made |

## Verification

After migration:

- [ ] No legacy patterns remain (no 3+ segment paths)
- [ ] All subroutine files are at `subroutines/[partition]/[name].md`
- [ ] SKILL.md table entries match file locations
- [ ] No orphaned files in deleted directories
- [ ] Migration report lists all changes

## HALT Conditions

- `HALT: MISSING_INPUT: [target_skill_path]` – Target path not provided
- `HALT: SKILL_NOT_FOUND: [path]` – Target skill doesn't exist
- `HALT: AMBIGUOUS_MAPPING: [conflicts]` – Multiple legacy files map to same target
- `HALT: TARGET_EXISTS: [path]` – Target file already exists
- `HALT: MISSING_SECTION: [reason]` – Subroutines section not in SKILL.md
- `HALT: WRITE_FAILED: [path]` – Unable to write migrated file
