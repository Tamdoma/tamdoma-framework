# Intake: update-phase-gate

## Scope
Framework updates can run while the active workspace waits at a user-actor phase. One standalone issue, completion owner for #106.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#106
- Operator: 2026-09-30 chart-issues note "3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane)."

## Source: Tamdoma/tamdoma-framework#106
# Framework update is blocked when the active workspace is parked at a user-actor phase

Source: Tamdoma/tamdoma-framework#106
URL: https://github.com/Tamdoma/tamdoma-framework/issues/106

Unverified intake.

## Observation
The `user-phase-gate` rule (`.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`) blocks every Skill spawn while the active workspace's current blueprint phase has actor `user`. It has no exemption for framework-update operations.

In consumer Stopsol, workspace `website` (blueprint `local-business-website`) was at `info-gathering` (phase index 1, `workflow_state: phase_active`, waiting for the operator to populate `/.spec/shared/business/`). Invoking `/admin-factory-update` and its `admin-fetchmerge` sub-skill failed with:

```
[tamdoma][BLOCK][user-phase-gate] Phase "info-gathering" requires user action. Present the requirements to the user and wait for them to confirm completion. Do not spawn tasks or skills during this phase.
```

Reported as still present at release `2ea28369923436a4f91a6fd8a61451f1eb28f236`: the rule is unchanged, and `/admin-factory-update` is still a Skill spawn.

## Location
Consumer project Stopsol. Framework update workflow (`/admin-factory-update`, legacy `/admin-fetchmerge`) gated by `.claude/hooks/infrastructure/enforcement/rules/user-phase-gate.ts`.

## Reproduction
1. Activate a workspace whose blueprint is at a user-actor phase (e.g. `website` / `local-business-website` at `info-gathering`).
2. Invoke `/admin-factory-update`.
3. The Skill spawn is blocked by `user-phase-gate`.

Frequency: every time the active workspace sits at a user-actor phase.

## Expected behavior
Operator's preference: the framework update process temporarily parks the active workspace for the duration of the update, then restores it exactly to its prior state (same root sentinel value and phase). The operator should not have to hand-edit the sentinel.

## Urgency
A consumer can't pull framework updates whenever its active workspace waits on operator input. That is a common resting state, since `info-gathering` is phase 1 of website blueprints.

Known workaround: set `workspace: website` to `workspace: null` in the root sentinel `.spec/orchestrator/state.md`, run the update, then restore `workspace: website`. The workspace's own `state.md` was untouched, and its phase stayed valid after the update.

## Source: operator 2026-09-30
3 new issues pulled about the /admin-factory-update settings. Let's chart it out. Use slot B (codex, already exisiting as a pane).

## Agent findings
See ../legacy-update-adoption/slots/map-merged.md F1. user-phase-gate.ts:23-48 blocks every Skill call at a user-actor phase regardless of skill (A,B). B reproduced the block in an in-memory rule probe. Claude Code docs (hooks-guide, read 2026-09-30) say a typed slash command fires UserPromptExpansion, not PreToolUse Skill; the framework registers neither UserPromptExpansion nor an exemption (.claude/settings.json:47,80), so the reported block came from the old updater's nested Skill crossing and a typed /admin-factory-update may not reach the gate today. Unproven live. Stopsol workspace website is still at info-gathering (phase_active), a usable reproduction target on a throwaway copy.
