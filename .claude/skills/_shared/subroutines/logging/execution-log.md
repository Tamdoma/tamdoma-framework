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

## Log Facts

Machine-readable facts live in the log frontmatter: `skill`, `result` (`DONE|PARTIAL|FAILED`), `coverage` (`complete` or `{ residue: [...] }`), plus `units`, `inventory`, and `local_plans` for dispatched units. The log body is free prose; `Route:` and `Coverage:` lines carry no contract meaning. A residue log is not DONE evidence and does not advance the phase.

See: `/.claude/skills/_shared/log-facts-contract.md`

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
