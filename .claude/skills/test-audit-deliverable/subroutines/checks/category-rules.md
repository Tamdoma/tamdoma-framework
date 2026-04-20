# Subroutine: checks/category-rules

## Purpose

Load and apply category-specific validation rules from rule pack.

## When to Use

Invoke during Phase 4 of test-audit-deliverable.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `category` | string | Yes | Category name |
| `target_skill` | string | Yes | Skill being validated |
| `deliverable_content` | string | Yes | Deliverable content |

## Process

### Load Rule Pack

Read rule pack from: `libraries/rules/[category].md`

If rule pack doesn't exist:
- Note in findings: "No category rule pack found"
- Continue without category-specific rules

### Rule Pack Structure

```markdown
# [Category] QA Rules

## Universal Rules (apply to all [category] skills)

### [Rule Name]
- **Rule:** [what must be true]
- **Check:** [how to verify]
- **Severity:** [Critical|High|Medium|Low]

## When `target_skill = [skill-name]`

### [Rule Name]
- **Rule:** [what must be true]
- **Check:** [how to verify]
- **Severity:** [Critical|High|Medium|Low]
```

### Apply Rules

1. Apply all Universal Rules for category
2. Find section matching `target_skill`
3. Apply skill-specific rules

### Rule Execution

For each rule:
1. Read the Check description
2. Execute check against deliverable
3. If check fails, create finding with rule's severity

### Common Rule Types

| Rule Type | Example Check |
|-----------|---------------|
| Existence | File exists at path |
| Format | Matches regex pattern |
| Content | Contains required elements |
| Consistency | Values match across sections |
| Completeness | All required items present |

### Finding Format

```markdown
### [CAT-NNN] [Rule Name]
- **Rule:** [rule description]
- **Check:** [what was checked]
- **Result:** [failed]
- **Evidence:** [what was found or missing]
- **Severity:** [from rule]
```

## Output

Returns category rule findings.

## Validation

- [ ] Rule pack loaded (or noted missing)
- [ ] Universal rules applied
- [ ] Skill-specific rules applied
- [ ] Each rule has pass/fail result
- [ ] Findings have evidence
- [ ] Severities from rule pack
