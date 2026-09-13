# Dispatcher Contract Reference

## Overview

The orchestrator dispatches subroutines using a strict path pattern. This document explains the contract that all subroutines must follow to be correctly loaded and executed.

## Source

The dispatcher rules are defined in:
```
/.claude/workflow/orchestrator/input-resolution.md
```

## Path Pattern

### Required Format

```
[skill_path]/subroutines/[partition]/[name].md
```

Where:
- `[skill_path]` = Full path to the skill folder (e.g., `/.claude/skills/dev-build-astro`)
- `[partition]` = First segment of subroutine ID (e.g., `analytics`, `units`, `prep`)
- `[name]` = Second segment of subroutine ID (e.g., `ga4`, `service-page`, `extract-specs`)

### Examples

| Subroutine ID | Dispatched Path |
|---------------|-----------------|
| `analytics/ga4` | `/.claude/skills/.../subroutines/analytics/ga4.md` |
| `units/service-page` | `/.claude/skills/.../subroutines/units/service-page.md` |
| `prep/extract-specs` | `/.claude/skills/.../subroutines/prep/extract-specs.md` |
| `validation/placeholder-scan` | `/.claude/skills/.../subroutines/validation/placeholder-scan.md` |

## ID Format Rules

### Exactly 2 Segments

The subroutine ID must have exactly 2 segments separated by `/`.

**Valid**:
- `analytics/ga4` → 2 segments ✓
- `units/service-page` → 2 segments ✓

**Invalid**:
- `analytics` → 1 segment ✗
- `forms/contact/api` → 3 segments ✗
- `a/b/c/d` → 4 segments ✗

### Kebab-Case Only

Both segments must be kebab-case:
- Lowercase letters: `a-z`
- Numbers: `0-9`
- Hyphens: `-`
- Must start with letter

**Valid**:
- `analytics/ga4` ✓
- `units/service-page` ✓
- `prep/extract-v2-specs` ✓

**Invalid**:
- `Analytics/GA4` → uppercase ✗
- `analytics_ga4` → underscore (not in ID) ✗
- `analytics/ga-4` → valid ✓
- `1analytics/ga4` → starts with number ✗

## Why Violations Break Dispatch

### 3+ Segments

If you use `forms/contact/formspark`:
1. Dispatcher splits by `/`: `["forms", "contact", "formspark"]`
2. Dispatcher expects 2 segments, gets 3
3. Path construction fails or produces unexpected path
4. File not found → subroutine fails to load

### Wrong Case

If you use `Analytics/GA4`:
1. Dispatcher constructs path: `subroutines/Analytics/GA4.md`
2. On case-sensitive filesystems (Linux), file not found
3. On Windows, might work but creates inconsistency
4. Cross-platform deployments break

### Nested Folder Structure

Legacy pattern `subroutines/forms/formspark/SUBROUTINE.md`:
1. Dispatcher looks for `subroutines/forms/formspark.md`
2. File doesn't exist (it's in a subfolder)
3. Subroutine fails to load

## Dispatcher Invocation

### From Skill Definition

In SKILL.md, the subroutines section defines the dispatcher pattern:

```markdown
## Subroutines

When the resolved route carries `[partition]/[name]` entries, load and execute:
`subroutines/[partition]/[name].md`

| ID | Description | Path |
|----|-------------|------|
| `spec/validate-schema` | Validates spec | `subroutines/spec/validate-schema.md` |
```

### From Orchestrator

The orchestrator invokes subroutines by:

1. Resolving the route (`handoff.route` or the blueprint phase `route:` key) to `[partition/name]` entries
2. Loading the parent skill
3. Constructing path: `[skill_path]/subroutines/[partition]/[name].md`
4. Reading and executing the subroutine file

### Spawn Example

```yaml
skill: meta-update-skill-subroutines
route: spec/validate-schema
inputs:
  spec_content: [yaml content]
```

## Table Synchronization

The SKILL.md subroutines table must stay synchronized with actual files:

### Table Entry Format

```markdown
| ID | Description | Path |
|----|-------------|------|
| `spec/validate-schema` | Validates spec YAML | `subroutines/spec/validate-schema.md` |
```

### Synchronization Rules

1. **Every table entry must have a file**: If `spec/validate-schema` is in table, `subroutines/spec/validate-schema.md` must exist
2. **Every file should have a table entry**: Orphan files won't be discoverable
3. **Paths must match**: Table path must exactly match file location

## Troubleshooting

### Subroutine Not Found

**Symptoms**: Dispatch fails, "file not found" error

**Checks**:
1. Verify ID has exactly 2 segments
2. Verify both segments are kebab-case
3. Verify file exists at `subroutines/[partition]/[name].md`
4. Verify table entry path matches file location

### Wrong Subroutine Executed

**Symptoms**: Different behavior than expected

**Checks**:
1. Verify no duplicate IDs (two files with same name in different locations)
2. Verify table entry points to correct file
3. Verify file header matches ID: `# Subroutine: [partition]/[name]`

### Table Out of Sync

**Symptoms**: Table shows subroutines that don't exist, or missing entries

**Resolution**:
1. List all files in `subroutines/*/`
2. Compare to table entries
3. Add missing entries, remove orphan entries
4. Sort table lexicographically

## Migration Path

For skills with legacy nested structures:

### Before (Legacy)
```
subroutines/
  forms/
    formspark/
      SUBROUTINE.md    ← Legacy pattern
```

### After (Flat)
```
subroutines/
  forms/
    formspark.md       ← Dispatcher-compatible
```

Use `migration/legacy-structure` subroutine to automate this conversion.

## Quick Reference

| Aspect | Rule |
|--------|------|
| ID segments | Exactly 2 |
| Segment format | kebab-case (`^[a-z][a-z0-9-]*$`) |
| File location | `subroutines/[partition]/[name].md` |
| Table sync | Required for discoverability |
| Header format | `# Subroutine: [partition]/[name]` |
