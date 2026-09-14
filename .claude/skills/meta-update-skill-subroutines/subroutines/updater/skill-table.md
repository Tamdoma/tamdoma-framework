---
name: skill-table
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

# Subroutine: updater/skill-table

## Purpose

Update the target skill's SKILL.md file to add or update an entry in the Subroutines table. Enforces stable ordering (lexicographic by ID) and respects the overwrite policy.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `target_skill_path` | path | Path to target skill folder |
| `subroutine_id` | string | ID in format `partition/name` |
| `purpose` | string | One-line purpose for the table |
| `use_when` | string | Concrete trigger for choosing this subroutine |
| `multi_fit` | string | One of `yes`, `no`, or `ordered-only` |
| `key_inputs` | string/null | Optional routing inputs column |
| `key_outputs` | string/null | Optional routing outputs column |
| `overwrite_policy` | string | One of: `halt`, `version`, `overwrite` |

## Procedure

### Step 1: Validate Inputs

Check required inputs are present:

- [ ] `target_skill_path`: [value or MISSING]
- [ ] `subroutine_id`: [value or MISSING]
- [ ] `purpose`: [value or MISSING]
- [ ] `use_when`: [value or MISSING]
- [ ] `multi_fit`: [value or MISSING]
- [ ] `overwrite_policy`: [value or MISSING]

If ANY input is MISSING:
```
HALT: MISSING_INPUT: [list of missing inputs]
```

### Step 2: Read Target SKILL.md

Read the file at:
```
[target_skill_path]/SKILL.md
```

If file does not exist:
```
HALT: FILE_NOT_FOUND: [target_skill_path]/SKILL.md
```

### Step 3: Locate Subroutines Section

Find the `## Subroutines` section in SKILL.md.

Pattern to match:
```markdown
## Subroutines

[optional description text]

| id | purpose | use when | multi-fit | key inputs | key outputs |
|----|---------|----------|-----------|------------|-------------|
| `existing/sub` | Purpose | Concrete trigger | yes | Optional inputs | Optional outputs |
```

If section not found:
```
HALT: MISSING_SECTION: ## Subroutines section not found in [target_skill_path]/SKILL.md
```

**Do not create sections heuristically.** The skill maintainer must add the `## Subroutines` section manually before using this tool.

### Step 4: Check for Existing Entry

Search the table for an entry matching `subroutine_id`.

Parse table rows to find:
```markdown
| `[subroutine_id]` | ... | ... | ... |
```

If entry EXISTS:
- If `overwrite_policy: halt` → `HALT: SUBROUTINE_EXISTS: [subroutine_id]`
- If `overwrite_policy: version` → Modify ID to `[partition]/[name]-v2` (or increment)
- If `overwrite_policy: overwrite` → Continue to update existing entry

### Step 5: Build Table Entry

Create the new table row:

```markdown
| `[subroutine_id]` | [purpose] | [use_when] | [multi_fit] | [key_inputs] | [key_outputs] |
```

The four required columns are `id`, `purpose`, `use when`, and `multi-fit`. Include `key inputs` and `key outputs` when those columns already exist in the target table or the spec provides either value. Reject specs missing `use_when` or `multi_fit`.

### Step 6: Update Table with Stable Ordering

Insert or update the entry, then sort all entries:

**Sorting Rule**: Lexicographic by subroutine ID

Example ordering:
```
| `migration/legacy-structure` | ... | ... |
| `spec/validate-schema` | ... | ... |
| `updater/skill-table` | ... | ... |
| `writer/subroutine-file` | ... | ... |
```

Steps:
1. Parse all existing table rows into array
2. Verify the table header has the four required columns: `id`, `purpose`, `use when`, `multi-fit`
3. Add/update the new entry
4. Sort array by ID (case-sensitive, ascending)
5. Rebuild table with sorted entries

### Step 7: Write Updated SKILL.md

Replace the Subroutines section with updated content.

Preserve:
- All content before `## Subroutines`
- All content after the table, including the dispatcher pattern note
- Table header format

Write the updated file.

### Step 8: Verify Update

Read back SKILL.md and confirm:

1. Entry for `subroutine_id` exists in table
2. Purpose matches provided value
3. `use when` and `multi-fit` match provided values
4. Table has the four required columns
5. Table is sorted lexicographically

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| Updated SKILL.md | `[target_skill_path]/SKILL.md` | Skill definition with new table entry |

## Verification

After update:

- [ ] SKILL.md contains entry for `subroutine_id`
- [ ] Entry purpose matches provided purpose
- [ ] Entry has `use when` and `multi-fit` values
- [ ] Table header has `id`, `purpose`, `use when`, and `multi-fit`
- [ ] Table entries are sorted lexicographically by ID
- [ ] No duplicate entries exist

## HALT Conditions

- `HALT: MISSING_INPUT: [inputs]` – Required inputs not provided
- `HALT: FILE_NOT_FOUND: [path]` – Target SKILL.md does not exist
- `HALT: SUBROUTINE_EXISTS: [id]` – Entry exists and overwrite_policy is `halt`
- `HALT: WRITE_FAILED: [path]` – Unable to write updated SKILL.md
