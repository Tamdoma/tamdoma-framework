# Subroutine: reporting/validate-verdict

## Purpose

Determine review verdict based on finding counts and severity rules.

## When to Use

Invoke after findings are classified in test-review-code.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `findings` | object | Yes | Classified findings by severity |

## Process

### Verdict Rules

| Condition | Verdict | Rationale |
|-----------|---------|-----------|
| Critical > 0 | `block` | Security/crash issues must be fixed |
| High > 0 | `fix-required` | Logic errors need addressing |
| Medium > 10 | `fix-required` | Too many code smells = systemic issues |
| Otherwise | `approve` | Code is ready for merge |

### Verdict Justification

Write 1-2 sentence rationale explaining:
- What the key findings were
- Why this verdict is appropriate
- What needs to happen next (if not approve)

### Examples

**Block verdict:**
```markdown
**Verdict:** block
**Rationale:** Found SQL injection vulnerability in user input handler (CRIT-001). Must be fixed before merge as it exposes user data.
```

**Fix-required verdict:**
```markdown
**Verdict:** fix-required
**Rationale:** 3 high-severity logic errors in payment calculation (HIGH-001, HIGH-002, HIGH-003). Core business logic must be correct before release.
```

**Approve verdict:**
```markdown
**Verdict:** approve
**Rationale:** No critical or high issues. 4 medium suggestions for code quality, 2 minor nits. Code achieves intended purpose with good test coverage.
```

### Verdict Consistency Check

Before finalizing:
1. Count findings by severity
2. Apply rules in order (Critical → High → Medium count)
3. Verify verdict matches rules
4. If verdict seems wrong, re-check finding classifications

## Output

Returns:
- Verdict (block, fix-required, approve)
- Rationale (1-2 sentences)
- Finding summary table

## Validation

- [ ] Finding counts tallied
- [ ] Rules applied in correct order
- [ ] Verdict matches rules
- [ ] Rationale explains key findings
- [ ] Verdict justified by evidence
