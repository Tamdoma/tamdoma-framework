---
name: admin-project-status
model: claude-opus-5-5
description: |
  Displays current project status from /.spec/config.md, the root activation sentinel, and workspace-aware runtime state. Reads the authoritative mode, the active workspace, and Blueprint runtime fields such as blueprint, phase, and active_skill, falling back to root runtime state only when no workspace is active. Reports mode, current phase, active agent, progress, recent actions, blockers, and the next action.
lane: script
user-invocable: true
argument-kind: positional
---

# admin-project-status

Display current project status from `/.spec/config.md`, the root activation sentinel, and workspace-aware runtime state.

## Process

This command takes no arguments; `$ARGUMENTS` is empty.

1. Read `/.spec/config.md` for authoritative `mode`.
2. Read `/.spec/orchestrator/state.md` for the active `workspace`.
3. Read `specPath('orchestrator', 'state.md')` for Blueprint runtime fields such as `blueprint`, `phase`, and `active_skill`.
4. Fall back to root runtime state only when no workspace is active.
5. Run `bun .claude/hooks/scripts/held-files.ts` after a restart for the open held-file list; empty output means none are open.

## Output

- Mode (blueprint/direct)
- Current phase (Blueprint mode)
- Active agent
- Progress summary
- Recent actions (Direct mode)
- Blockers
- Next action
