---
name: universal
parent_skill: test-audit-deliverable
inputs:
  required:
  - key: target_skill
    type: string
    description: Name of the skill whose deliverables are being audited
  - key: deliverable_paths
    type: array
    items_type: path
    description: One or more deliverable file/directory paths
  optional:
  - key: category
    type: string
    description: Category name (optional; inferred if missing)
  - key: scope
    type: enum
    values:
    - structure-only
    - full
    - principles-only
    description: 'Validation depth (default: full)'
  - key: execution_log_path
    type: path
    description: Path to the target skill's execution log (optional)
---

# Subroutine: checks/universal

## Purpose

Run universal checks that apply to all deliverables regardless of category.

## When to Use

Invoke during Phase 2 of test-audit-deliverable.

## Input

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `deliverable_paths` | array | Yes | Paths to deliverables |
| `skill_output_spec` | object | Yes | Output section from SKILL.md |

## Process

### 1. Existence Check

Verify all declared deliverables:
- All paths exist
- Files are non-empty
- Directory structure matches specification

### 2. Structure Check

For each deliverable:
- YAML frontmatter present (if expected by skill)
- YAML frontmatter valid (parseable)
- Required sections present per skill's Output section
- Section order matches specification

### 3. Completeness Check

Judge whether authored content is finished:

- Unfinished authored content is a finding (e.g., a published body section left as "[Client Name] provides [service]").
- Quoted client copy (e.g., "Coming Soon" or "[Name]" inside a quotation) is not a finding.
- Framework runtime records (state, logs, receipts, captured evidence) are outside this content review.
- Empty values in frontmatter count as unfinished authored content.

**Empty Sections:**
- Heading with no content below
- Section with only whitespace

### 4. Handoff Notes Check

If skill requires Handoff Notes:
- Section exists
- Contains: Completed, Decisions, Open subsections
- Non-empty content in each

### 5. Execution Log Consistency

If log path provided:
- Log file exists
- Deliverable paths in log match actual files
- Summary in log matches deliverable content
- Status in log is accurate

### Finding Format

```markdown
### [UNIV-NNN] [Brief Title]
- **Check:** [existence|structure|completeness|handoff|log]
- **File:** [path]
- **Issue:** [description]
- **Severity:** [Critical|High|Medium|Low]
```

## Output

Returns universal check findings with severity.

## Validation

- [ ] All paths verified to exist
- [ ] Structure matches specification
- [ ] No unfinished authored content found (quoted client copy and framework runtime records excluded)
- [ ] No empty sections
- [ ] Handoff Notes complete (if required)
- [ ] Log consistency verified (if provided)
