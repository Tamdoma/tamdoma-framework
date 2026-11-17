# Blueprint Quick Reference

## Blueprint Structure

```
---
name: [lowercase-hyphenated]
version: 1.0.0
type: blueprint
phases:
  - name: phase-name
    skill: [prefix]-[skill]
    checkpoint: true|false
    # actor: user|system|skill
    # scope: sub-phase-name
    # parallelizable: true
    # parallel-with: other-phase
    # route: route-name    # Optional; only for hard-pinned exact targets
    # repairs_with: [prefix]-batch-skill
---

# [Project Type]
## Metadata
## Workflow Diagram
## Communication Flow
## Phases
## Agent + Skill Assignments
## Handoffs
## User Checkpoints
## Constraints
```

## Required Frontmatter Fields

| Field | Pattern | Example |
|-------|---------|---------|
| name | `[a-z][a-z0-9-]*` | `website-content` |
| version | semver | `1.0.0` |
| type | literal | `blueprint` |
| phases | array (min 1) | see above |

## Phase Definition Checklist

For each phase:
- [ ] Sequential number (1, 2, 3... or 1a, 1b)
- [ ] Descriptive name
- [ ] Purpose explaining WHY
- [ ] Skill assignment ([prefix]-[name]) or explicit `manual` / `internal`
- [ ] Output type: `artifact` or `log`
- [ ] Deliverable path under `/.spec/`
- [ ] Checkpoint: true or false
- [ ] Actor override (optional): `user`, `system`, or `skill`
- [ ] Scope (optional): disambiguates duplicate-skill phases
- [ ] Parallelizable (optional): `true` for phases that can fan out work items
- [ ] Parallel-with (optional): phase name for a same-slot cohort
- [ ] Subroutines (optional): non-empty ordered exact targets for hard-pinned phases

## Subroutines

A phase `route:` names a key in the skill's `routes:` map; the route's entries are the phase's exact subroutine targets.

**Rules:**
- A resolved route's entries are ordered and mandatory; the skill executes exact targets in array order
- Omit `route:` to delegate target choice to SKILL.md local planning (the `default` route applies)
- Never write a `subroutines:` key on a phase; selection is expressed only through `route:`
- Blueprint Mode and Direct Mode use the same dispatch rule
- Phase does not advance just because one subroutine ran
- Route entries use `[partition]/[name]` format (e.g., `planning/meta-tag-generation`, `detection/business-model`)
- Entries are stored at: `/.claude/skills/{category}/{skill}/subroutines/{partition}/{name}.md`

**Example:**
```yaml
phases:
  - name: integrations
    skill: dev-web-integrations
    checkpoint: false
    route: forms-and-analytics
```

## Route Population

See: `subroutines/detection/subroutine-scanning.md` for full rules.

**Quick Reference:**
- **Set `route` when:** the phase hard-pins exact targets and the skill's `routes:` map defines a matching key
- **Omit `route` when:** the phase delegates to SKILL.md local planning or is `manual`
- **Route keys** are authored in the skill's `routes:` frontmatter map; each key lists ordered `[partition]/[name]` entries

## Handoff Requirements

Each phase transition needs:
- [ ] Context to pass (what the next phase needs)
- [ ] Validation criteria (2-4 items)
- [ ] Failure action: `retry`, `block`, or `escalate`

## Validation Criteria Scaling

| Complexity | Phases | Criteria per Handoff |
|------------|--------|---------------------|
| Simple | 2-3 | 2+ |
| Moderate | 4-6 | 3+ |
| Complex | 7+ | 4+ |

## Common Pitfalls

1. **Circular dependencies** - Handoffs must go forward only
2. **Missing checkpoints** - At least 1 required for user control
3. **Vague purposes** - "Do the work" vs "Validate user input before processing"
4. **Undocumented prerequisites** - Missing skills/prerequisites must be listed
5. **Placeholder text** - `[name]` patterns in final output
6. **Oversized blueprints** - Split if >250 lines
7. **Missing verification planning** - Insert `test-verify` phases after lossy or fidelity-sensitive outputs and document them in the Workflow Diagram

## Blueprint Location

- Template: `/.claude/workspaces/global/blueprints/_template.md` (always global-package)
- Output: `/.claude/workspaces/<package>/blueprints/[name].md`
- Schema: `/.claude/schemas/blueprint.schema.yaml`

## Versioning Rules

| Change Type | Version Bump |
|-------------|--------------|
| Add phase | Minor (1.1.0) |
| Remove/reorder phase | Major (2.0.0) |
| Documentation only | Patch (1.0.1) |
