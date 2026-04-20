# Subroutine: validation/skill-existence

## Purpose

Verify referenced skills exist in the framework.

## When to Use

Invoke during Step 3a of meta-create-blueprint.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `phases` | array | Yes | Blueprint phases with skill references |

## Process

### Extract Skill References

For each phase, extract skill name:
- From `skill` field in phase definition
- Pattern: `[prefix]-[name]`

### Search for Each Skill

Search pattern:
```
/.claude/skills/*/[prefix]-[skill-name]/SKILL.md
```

Use Glob to find skill file.

### Record Status

| Status | Meaning |
|--------|---------|
| Exists | SKILL.md found at expected path |
| Missing | No SKILL.md found |

### Build Existence Table

```markdown
| Phase | Skill | Status | Path |
|-------|-------|--------|------|
| 1 | arch-create-ia | Exists | /.claude/skills/arch-create-ia/SKILL.md |
| 2 | write-content | Missing | - |
```

### Categorize Results

- **All Exist:** Blueprint can be used immediately
- **Some Missing:** Blueprint needs skill creation first
- **None Exist:** Blueprint is aspirational

## Output

Returns skill existence map.

## Validation

- [ ] All phase skills extracted
- [ ] Each skill searched
- [ ] Status recorded for each
- [ ] Paths documented for existing skills
- [ ] Summary categorization provided
