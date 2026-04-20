# Subroutine: checks/quality-criteria

## Purpose

Compare deliverable against skill's Quality Criteria section.

## When to Use

Invoke during Phase 3 of test-audit-deliverable.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `deliverable_content` | string | Yes | Content of deliverable |
| `quality_criteria` | object | Yes | Good/Bad patterns from SKILL.md |

## Process

### Extract Quality Criteria

From skill's Quality Criteria section, extract:

**Good Patterns:**
```markdown
**Good [skill type]:**
- Pattern 1
- Pattern 2
- Pattern 3
```

**Bad Patterns (Anti-patterns):**
```markdown
**Bad [skill type]:**
- Anti-pattern 1
- Anti-pattern 2
- Anti-pattern 3
```

### Good Pattern Matching

For each Good pattern:
1. Define evidence that pattern is present
2. Search deliverable for evidence
3. Score: matches found / patterns expected
4. Flag missing patterns as findings

### Bad Pattern Detection

For each Bad pattern:
1. Define signature of anti-pattern
2. Search deliverable for signature
3. Flag any matches as findings

### Pattern Evidence Types

| Pattern Type | Evidence |
|--------------|----------|
| "Specific line references" | Presence of file:line format |
| "Severity appropriate" | Distribution across severity levels |
| "Uses customer language" | VOC phrases in content |
| "Concrete Good/Bad examples" | Formatted examples present |

### Scoring

Calculate quality score:
- Good patterns matched: +1 each
- Bad patterns found: -2 each
- Score = (Good matches - (Bad matches * 2)) / Total Good patterns

### Finding Format

```markdown
### [QC-NNN] [Brief Title]
- **Pattern Type:** [good-missing|bad-found]
- **Pattern:** [description from criteria]
- **Evidence:** [quote or absence]
- **Severity:** [Medium for missing, High for anti-pattern]
```

## Output

Returns quality criteria findings and score.

## Validation

- [ ] Good patterns extracted from skill
- [ ] Bad patterns extracted from skill
- [ ] Each pattern checked against deliverable
- [ ] Missing good patterns flagged
- [ ] Found bad patterns flagged
- [ ] Quality score calculated
