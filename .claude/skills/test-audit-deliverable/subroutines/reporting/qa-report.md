# Subroutine: reporting/qa-report

## Purpose

Generate structured QA report with findings, verdict, and handoff notes.

## When to Use

Invoke during Phase 6 of test-audit-deliverable.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `universal_findings` | array | Yes | Findings from universal checks |
| `quality_findings` | array | Yes | Findings from quality criteria |
| `category_findings` | array | Yes | Findings from category rules |
| `principle_findings` | array | No | Findings from principle adherence |

## Process

### Aggregate Findings

Combine all findings and group by severity:
- Critical
- High
- Medium
- Low

### Apply Verdict Rules

| Condition | Verdict |
|-----------|---------|
| Critical findings > 0 | `fail` |
| High findings > 0 | `needs-revision` |
| Medium findings > 5 | `needs-revision` |
| Otherwise | `pass` |

### Generate Summary Table

```markdown
## Summary

| Dimension | Status | Findings |
|-----------|--------|----------|
| Completeness | pass/fail | [n] issues |
| Quality Criteria | pass/fail | [n] issues |
| Category Rules | pass/fail | [n] issues |
| Principle Adherence | pass/fail/n-a | [n] issues |

**Verdict:** [pass|fail|needs-revision]
**Rationale:** [1-2 sentence explanation]
```

### Write Findings Sections

For each severity level:
```markdown
### [Severity]

#### [ID] [Brief Title]
- **Dimension:** [completeness|quality|category|principle]
- **File:** [path]
- **Issue:** [description]
- **Evidence:** [quote or description]
- **Recommendation:** [how to fix]
```

### Deliverables Reviewed Table

```markdown
## Deliverables Reviewed

| Deliverable | Path | Status |
|-------------|------|--------|
| [name] | [path] | pass/fail |
```

### Specification Sources

```markdown
## Specification Sources

- Skill Definition: [path]
- Category Principles: [path or "none"]
- Rule Pack: [path]
```

### Report Path

`/.spec/workspaces/[workspace]/deliverables/testing/qa-reports/[YYYY-MM-DD]-[target_skill].md`

## Output

Returns complete QA report as markdown.

## Validation

- [ ] All four dimensions assessed
- [ ] Findings grouped by severity
- [ ] Verdict matches rules
- [ ] Rationale explains verdict
- [ ] Deliverables table complete
- [ ] Sources documented
- [ ] Handoff Notes included
