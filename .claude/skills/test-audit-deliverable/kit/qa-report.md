---
created: [YYYY-MM-DD]
skill: test-audit-deliverable
version: 1.0.0
target_skill: [skill name]
category: [category]
scope: [full|structure-only|principles-only]
status: complete
verdict: [pass|fail|needs-revision]
---

# QA Report: [Target Skill] Deliverables

## Summary

| Dimension | Status | Findings |
|-----------|--------|----------|
| Completeness | pass/fail | [n] issues |
| Quality Criteria | pass/fail | [n] issues |
| Category Rules | pass/fail | [n] issues |
| Principle Adherence | pass/fail/n-a | [n] issues |

**Verdict:** [pass|fail|needs-revision]
**Rationale:** [1-2 sentence explanation of verdict]

## Findings

### Critical

[Blocking issues that must be fixed before deliverable can be used]

#### [CRIT-001] [Brief Title]
- **File:** [path]:[line]
- **Rule:** [which rule was violated]
- **Issue:** [description of what's wrong]
- **Evidence:**
  ```
  [quoted content from deliverable]
  ```
- **Remediation:** [specific fix action]

### High

[Significant issues that should be fixed before handoff]

#### [HIGH-001] [Brief Title]
- **File:** [path]:[line]
- **Rule:** [which rule was violated]
- **Issue:** [description]
- **Evidence:**
  ```
  [quoted content]
  ```
- **Remediation:** [specific fix]

### Medium

[Recommendations for improvement - should address]

#### [MED-001] [Brief Title]
- **File:** [path]
- **Suggestion:** [description]
- **Remediation:** [improvement suggestion]

### Low

[Minor polish suggestions - optional]

#### [LOW-001] [Brief Title]
- **File:** [path]
- **Nit:** [description]

## Deliverables Reviewed

| Deliverable | Path | Status | Notes |
|-------------|------|--------|-------|
| [name] | [path] | pass/fail | [any notes] |

## Specification Sources

| Source | Path | Status |
|--------|------|--------|
| Skill Definition | [path] | Loaded |
| Category Principles | [path or "none"] | Loaded/N-A |
| Rule Pack | [path] | Loaded |

## Validation Dimensions

### Completeness
[Summary of completeness checks performed and results]

### Quality Criteria
[Summary of quality criteria comparison - good patterns found, bad patterns detected]

### Category Rules
[Summary of category-specific rules applied and results]

### Principle Adherence
[Summary of principle checks - evidence found or violations detected]

## Handoff Notes

- **Completed:** [what was validated]
- **Decisions:** [classification rationale, any edge cases]
- **Open:** [items needing follow-up, questions for skill owner]
