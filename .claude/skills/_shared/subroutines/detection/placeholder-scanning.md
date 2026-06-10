---
name: detection/placeholder-scanning
type: shared
version: "1.0.0"
description: |
  Detects placeholder patterns like [TBD], [...], [placeholder] in content.
  Used for validation before deliverable completion.
---

# Placeholder Scanning

## Purpose

Scans content for placeholder patterns that indicate incomplete sections.
Prevents deliverables from being marked complete with unfinished content.

## Patterns to Detect

| Pattern | Example | Meaning |
|---------|---------|---------|
| `[TBD]` | `[TBD]` | To be determined |
| `[...]` | `[...]` | Content to add |
| `[PLACEHOLDER]` | `[PLACEHOLDER]` | Generic placeholder |
| `[TODO]` | `[TODO]` | Task to complete |
| `[FIXME]` | `[FIXME]` | Issue to fix |
| `[INSERT X]` | `[INSERT IMAGE]` | Missing content |
| `[NAME]` | `[Business Name]` | Unfilled variable |

## Regex Pattern

```regex
<FILL:[^>]+>|\[[A-Z][A-Z0-9\s_-]*\]|\[\.\.\.\]|\[TBD\]|\[TODO\]|\[FIXME\]
```

Callable scanner: `placeholder-scanning.mjs` exports `scanPlaceholders(text)` and `assertNoPlaceholders(text, label)` for script-owned gates that need the shared detection surface instead of a local regex copy.

## Process

### Step 1: Scan Content

Apply regex pattern to all content:
- Deliverable files
- Log files
- Output sections

### Step 2: Report Findings

List all placeholders found:
```
PLACEHOLDER SCAN
================
Line 45: [TBD] - needs completion
Line 72: [Business Name] - unfilled variable
Line 103: [...] - missing content

Found: 3 placeholders
```

### Step 3: Determine Action

| Count | Action |
|-------|--------|
| 0 | Proceed - content complete |
| 1+ | HALT or flag for review |

## Usage from Skills

Skills use this before finalizing deliverables:
```markdown
### Validation: Placeholder Check

Scan deliverable for placeholder patterns.
If ANY found: `HALT: INCOMPLETE - [count] placeholders remain`
```

## Exceptions

Some placeholders are intentional in templates:
- Template instructions: `# Replace [BRACKETED] values`
- Code examples: `[your-value-here]`

These should be in designated template sections, not in final output.

## Notes

- Run BEFORE marking deliverable as complete
- Template files are exempt from this check
- Skill-specific patterns can be added to the scan
