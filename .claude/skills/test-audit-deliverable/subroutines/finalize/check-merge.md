---
name: finalize/check-merge
parent_skill: test-audit-deliverable
version: "1.0.0"
description: |
  Aggregates per-category check findings into a unified QA report.
  Replaces the inline aggregation in reporting/qa-report.
inputs:
  required:
    - key: manifest_path
      type: path
      description: "Status tracking manifest"
    - key: output_path
      type: path
      description: "QA report output directory"
    - key: target_skill
      type: string
      description: "Skill that was audited"
    - key: deliverable_paths
      type: array
      description: "Original deliverable paths"
outputs:
  - key: qa_report
    type: path
    description: "Unified QA report with findings grouped by severity"
  - key: log
    type: path
    description: "Execution log at handoff.outputs.log_path"
---

# Check Merge (Finalize)

## Purpose

Aggregates findings from all three check category batch agents into a unified QA report. Handles cross-category severity escalation and produces the final structured output.

This replaces the inline aggregation that was previously done in `reporting/qa-report.md`.

## Input

| Input | Type | Required | Description |
|-------|------|----------|-------------|
| `manifest_path` | path | Yes | Status tracking manifest |
| `output_path` | path | Yes | QA report output directory |
| `target_skill` | string | Yes | Skill that was audited |
| `deliverable_paths` | array | Yes | Original deliverable paths |

## Process

### Step 1: Verify Batch Completion

1. Read manifest — verify all 3 check categories are `complete` or `failed`
2. If any still pending: `HALT: BATCH_INCOMPLETE`
3. Log: `Categories complete: [N]/3`

### Step 2: Aggregate Findings

1. Read per-category findings from each batch agent's output
2. Combine all findings into a single list
3. Group by severity: CRITICAL, MAJOR, MINOR, INFO

### Step 3: Cross-Category Severity Escalation

Apply escalation rules:
- If CRITICAL findings exist in 2+ categories → overall verdict: FAIL
- If MAJOR findings exist in all 3 categories → escalate to CRITICAL
- Single-category failures don't automatically escalate

### Step 4: Generate QA Report

Write structured QA report to `output_path`:

```markdown
---
created: [YYYY-MM-DD]
skill: test-audit-deliverable
target_skill: [target_skill]
status: [PASS|FAIL|PARTIAL]
---

# QA Report: [target_skill]

## Summary
- **Verdict:** [PASS|FAIL|PARTIAL]
- **Categories checked:** 3
- **Total findings:** [N]

## Findings by Severity

### Critical
[findings...]

### Major
[findings...]

### Minor
[findings...]

### Info
[findings...]

## Category Breakdown

| Category | Findings | Verdict |
|----------|----------|---------|
| Universal | [N] | [PASS/FAIL] |
| Quality Criteria | [N] | [PASS/FAIL] |
| Category Rules | [N] | [PASS/FAIL] |
```

### Step 5: Return

```
DONE
Log: [handoff.outputs.log_path]
```

## Validation Checklist

- [ ] All 3 check categories verified complete
- [ ] Findings grouped by severity
- [ ] Cross-category escalation applied
- [ ] QA report written with structured format
- [ ] Verdict reflects overall quality assessment
