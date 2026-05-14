---
name: admin-project-status
description: Display current project status from config.md and workspace-aware state, including mode, phase, active agent, progress, blockers, and next action
disable-model-invocation: true
user-invocable: true
---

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
