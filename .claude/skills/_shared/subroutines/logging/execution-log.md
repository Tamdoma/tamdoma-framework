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

Write to the resolved `handoff.outputs.log_path`. The resolver builds it as:

- with an active workspace: `/.spec/workspaces/[workspace]/logs/[category]/[skill-name]/`
- without one: `/.spec/[category]/logs/[skill-name]/`

Where:
- `[workspace]` = the active workspace name
- `[category]` = the skill-name prefix's registered category (architecture, development, etc.)
- `[skill-name]` = full skill name with `[prefix]-` prefix
- filename = `[YYYY-MM-DD]-[handoff-id].md`, the id lowercased with each non-`[a-z0-9]` run collapsed to one hyphen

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
Log: [handoff.outputs.log_path]
```

## Usage from Skills

Skills reference this subroutine via:
```markdown
### Final Step: Write Execution Log

See: `/.claude/skills/_shared/common-boilerplate.md#log-requirements`

Write to: `handoff.outputs.log_path`
Return: `Log: [handoff.outputs.log_path]` in Agent output.
```

## Notes

- Log is the LAST step of every skill execution
- Phase and Scope fields enable checkpoint matching for parallel execution
- Status should reflect actual outcome, not intended outcome
