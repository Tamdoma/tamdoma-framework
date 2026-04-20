# Subroutine: reporting/classify-findings

## Purpose

Classify all findings by severity and apply feedback prefixes.

## When to Use

Invoke after all review passes complete in test-review-code.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `findings` | array | Yes | Raw findings from review passes |

## Process

### Severity Classification

| Severity | Definition | Action |
|----------|------------|--------|
| Critical | Security vulnerability or crash bug | Block merge |
| High | Logic error or major functional gap | Fix before merge |
| Medium | Standards violation or code smell | Should fix |
| Low | Style inconsistency or minor improvement | Optional |

### Feedback Prefixes

Apply correct prefix based on severity:

| Prefix | Severity | Usage |
|--------|----------|-------|
| `Issue:` | Critical, High | Must address before approval |
| `Suggestion:` | Medium | Recommended but not blocking |
| `Nit:` | Low | Optional polish |
| `Question:` | N/A | Need clarification |
| `Praise:` | N/A | Acknowledge good practices |

### Classification Guidelines

**Critical:**
- SQL injection, XSS, auth bypass
- Null pointer dereference in critical path
- Data corruption potential
- Secrets exposed in code

**High:**
- Business logic error
- Missing error handling for common cases
- API contract violation
- Broken backward compatibility

**Medium:**
- Code smell (long method, deep nesting)
- Missing or incomplete tests
- Suboptimal algorithm
- Inconsistent naming

**Low:**
- Formatting issues
- Minor style inconsistency
- Optional refactoring

### Finding Format

```markdown
#### [SEVERITY-NNN] [Brief Title]
- **File:** [path]:[line]
- **Category:** [category]
- **[Prefix]:** [description]
- **Evidence:**
  ```[lang]
  [code snippet]
  ```
- **Recommendation:** [specific fix]
```

## Output

Returns classified findings grouped by severity.

## Validation

- [ ] Every finding has severity
- [ ] Every finding has correct prefix
- [ ] Every finding has category
- [ ] Findings grouped by severity
- [ ] At least one Praise item included
