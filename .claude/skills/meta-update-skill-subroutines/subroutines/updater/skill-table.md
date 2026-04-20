# Subroutine: updater/skill-table

## Purpose

Update the target skill's SKILL.md file to add or update an entry in the Subroutines table. Enforces stable ordering (lexicographic by ID) and respects the overwrite policy.

## Required Inputs

| Input | Type | Description |
|-------|------|-------------|
| `target_skill_path` | path | Path to target skill folder |
| `subroutine_id` | string | ID in format `partition/name` |
| `description` | string | One-sentence description for table |
| `overwrite_policy` | string | One of: `halt`, `version`, `overwrite` |

## Procedure

### Step 1: Validate Inputs

Check required inputs are present:

- [ ] `target_skill_path`: [value or MISSING]
- [ ] `subroutine_id`: [value or MISSING]
- [ ] `description`: [value or MISSING]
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

| ID | Description | Path |
|----|-------------|------|
| `existing/sub` | Description | `subroutines/existing/sub.md` |
```

If section not found:
```
HALT: MISSING_SECTION: ## Subroutines section not found in [target_skill_path]/SKILL.md
```

**Do NOT create sections heuristically.** The skill maintainer must add the `## Subroutines` section manually before using this tool.

### Step 4: Check for Existing Entry

Search the table for an entry matching `subroutine_id`.

Parse table rows to find:
```markdown
| `[subroutine_id]` | ... | ... |
```

If entry EXISTS:
- If `overwrite_policy: halt` → `HALT: SUBROUTINE_EXISTS: [subroutine_id]`
- If `overwrite_policy: version` → Modify ID to `[partition]/[name]-v2` (or increment)
- If `overwrite_policy: overwrite` → Continue to update existing entry

### Step 5: Build Table Entry

Create the new table row:

```markdown
| `[subroutine_id]` | [description] | `subroutines/[partition]/[name].md` |
```

Where:
- `[partition]` = first segment of `subroutine_id`
- `[name]` = second segment of `subroutine_id`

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
2. Add/update the new entry
3. Sort array by ID (case-sensitive, ascending)
4. Rebuild table with sorted entries

### Step 7: Write Updated SKILL.md

Replace the Subroutines section with updated content.

Preserve:
- All content before `## Subroutines`
- All content after the table (dispatcher pattern note, etc.)
- Table header format

Write the updated file.

### Step 8: Verify Update

Read back SKILL.md and confirm:

1. Entry for `subroutine_id` exists in table
2. Description matches provided value
3. Path is correct: `subroutines/[partition]/[name].md`
4. Table is sorted lexicographically

## Outputs

| Output | Location | Description |
|--------|----------|-------------|
| Updated SKILL.md | `[target_skill_path]/SKILL.md` | Skill definition with new table entry |

## Verification

After update:

- [ ] SKILL.md contains entry for `subroutine_id`
- [ ] Entry description matches provided description
- [ ] Entry path follows pattern `subroutines/[partition]/[name].md`
- [ ] Table entries are sorted lexicographically by ID
- [ ] No duplicate entries exist

## HALT Conditions

- `HALT: MISSING_INPUT: [inputs]` – Required inputs not provided
- `HALT: FILE_NOT_FOUND: [path]` – Target SKILL.md does not exist
- `HALT: SUBROUTINE_EXISTS: [id]` – Entry exists and overwrite_policy is `halt`
- `HALT: WRITE_FAILED: [path]` – Unable to write updated SKILL.md
