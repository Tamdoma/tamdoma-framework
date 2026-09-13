---
name: logging/execution-log
type: shared
version: "1.0.0"
description: |
  Standard execution log generation used by all skills. Creates consistent
  log format with frontmatter and required sections.
---

# Execution Log Generation

## Purpose

Creates a standardized execution log documenting skill execution.
All skills produce execution logs for traceability and handoff.

## Output Location

`/.spec/[workspace]/logs/[skill-name]/[YYYY-MM-DD]-[task-name].md`

Where:
- `[workspace]` = category from skill frontmatter (architecture, development, etc.)
- `[skill-name]` = skill name with [prefix]- prefix
- `[task-name]` = descriptive name for this execution

## Log Format

```yaml
---
skill: [prefix]-[skill-name]
phase: [blueprint phase name, if provided in spawn]
scope: [scope discriminator, if provided for duplicate-skill phases]
status: success | partial | failed
started: [ISO8601 timestamp]
completed: [ISO8601 timestamp]
---
```

## Required Route Line

Exactly one `Route:` line in the body before `## Summary`:

- `Route: <route-name>` — a key in the skill's `routes:` frontmatter map
- `Route: local-plan: <partition>/<name>[, <partition>/<name>...]` — every id must resolve to a subroutine file
- `Route: whole-skill` — only when the skill has no `subroutines/` directory or the route resolves empty

See: `/.claude/workflow/skill-shape-contract.md#execution-log-route-line`

## Required Coverage Line

Exactly one `Coverage:` line as the last non-empty line of `## Summary`:

- `Coverage: complete` — the route executed every objective obligation
- `Coverage: residue: <obligation>[; <obligation>]` — names each objective obligation the route did not execute; the log carries `status: partial` and `result: PARTIAL`, is not DONE evidence, and does not advance the phase

The returned summary ends with the same `Coverage:` line. Enforced at write time by `/.claude/hooks/validation/validate-log-route.ts`.

See: `/.claude/workflow/skill-shape-contract.md#execution-log-coverage-line`

## Required Sections

### Summary
1-3 sentences describing what was accomplished. The section ends with the Coverage line (see Required Coverage Line above).

### Deliverables
List of output file paths:
- `/.spec/[workspace]/deliverables/[skill]/[file1].md`
- `/.spec/[workspace]/deliverables/[skill]/[file2].md`

### Decisions
Key choices made during execution and rationale:
- Decision 1: [what was decided] - [why]
- Decision 2: [what was decided] - [why]

### Handoff Notes
What the next phase/skill needs to know:
- Completed: [what was done]
- Pending: [what remains]
- Dependencies: [what this depends on]

## Agent Output

MUST include in Agent return message:
```
Log: /.spec/[workspace]/logs/[skill-name]/[date]-[task-name].md
```

## Usage from Skills

Skills reference this subroutine via:
```markdown
### Final Step: Write Execution Log

See: `/.claude/skills/_shared/common-boilerplate.md#log-requirements`

Write to: `/.spec/[workspace]/logs/[skill-name]/[YYYY-MM-DD]-[task-name].md`
Return: `Log: [path]` in Agent output.
```

## Notes

- Log is the LAST step of every skill execution
- Phase and Scope fields enable checkpoint matching for parallel execution
- Status should reflect actual outcome, not intended outcome
