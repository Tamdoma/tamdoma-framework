---
name: admin-project-status
model: claude-opus-4-8
effort: medium
description: |
  Displays current project status from /.spec/config.md, the root activation sentinel, and workspace-aware runtime state. Reads the authoritative mode, the active workspace, and Blueprint runtime fields such as blueprint, phase, and active_skill, falling back to root runtime state only when no workspace is active. Reports mode, current phase, active agent, progress, recent actions, blockers, and the next action.
lane: script
user-invocable: true
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`

<!-- BEGIN INJECTED LIBRARIES -->

!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-project-status "$ARGUMENTS"`

<!-- END INJECTED LIBRARIES -->

# admin-project-status

Display current project status from `/.spec/config.md`, the root activation sentinel, and workspace-aware runtime state.

## Process

1. Read `/.spec/config.md` for authoritative `mode`.
2. Read `/.spec/orchestrator/state.md` for the active `workspace`.
3. Read `specPath('orchestrator', 'state.md')` for Blueprint runtime fields such as `blueprint`, `phase`, and `active_skill`.
4. Fall back to root runtime state only when no workspace is active.

## Output

- Mode (blueprint/direct)
- Current phase (Blueprint mode)
- Active agent
- Progress summary
- Recent actions (Direct mode)
- Blockers
- Next action
