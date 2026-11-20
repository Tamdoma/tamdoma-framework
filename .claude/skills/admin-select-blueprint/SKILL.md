---
name: admin-select-blueprint
model: claude-opus-5-5
description: |
  Selects a blueprint inside the active workspace to start a guided workflow. Lists workspace-package blueprints without guessing across duplicate slugs, copies the selection to /.spec/schema.md with a derived header, flips /.spec/config.md to blueprint mode, writes blueprint execution state to the workspace runtime state, and records initial extension-offer answers. Does not activate workspaces and does not run the blueprint.
lane: script
user-invocable: true
produces:
  - key: derived_schema_path
    output_path_pattern: "/.spec/schema.md"
    format: markdown
    description: "Derived project reference copied from the selected blueprint"
  - key: config_path
    output_path_pattern: "/.spec/config.md"
    format: markdown
    description: "Root configuration switched to blueprint mode"
  - key: blueprint_workspace_state_path
    output_path_pattern: "/.spec/workspaces/[workspace]/orchestrator/state.md"
    format: markdown
    description: "Active workspace runtime initialized for the selected blueprint"
argument-kind: positional
---

# admin-select-blueprint

Select a blueprint inside the active workspace. This command does not activate workspaces and does not run the blueprint. It only records blueprint-governed project state.

## Ownership

Owns:
- `mode: blueprint` in `/.spec/config.md`
- Blueprint execution state at `specPath('orchestrator', 'state.md')`, including workspace runtime `mode: blueprint`
- `/.spec/schema.md` derived from the selected blueprint
- Initial `selected_extension_ids` answers for extension offers declared by the selected blueprint

Does not write:
- `mode:` to `/.spec/orchestrator/state.md`
- `workspace:` to `/.spec/orchestrator/state.md`
- Workspace activation scaffolding

## Path Resolution

This command requires Claude Code to run from inside the `tamdoma-framework` folder.

- Blueprints live in workspace packages: `/.claude/workspaces/<package>/blueprints/`
- Bare names resolve through the active workspace package first, then `/.claude/workspaces/global/blueprints/`
- Listing scans all workspace packages and uses package-qualified names such as `website/local-business-website` when duplicate slugs exist
- Templates such as `/_template.md` live in `/.claude/workspaces/global/blueprints/` and are not user-selectable project blueprints
- Outputs go to root `/.spec/` and the active workspace runtime state

## Step 0: Require An Active Workspace

1. Check `isWorkspaceScoped()`
2. If no workspace is active, stop with: "No workspace is active. Run `/admin-activate-workspace <name>` first."
3. Do not create workspace folders or workspace runtime state here. `admin-activate-workspace` owns activation.

## Steps

1. List available blueprints:
   - Scan `/.claude/workspaces/*/blueprints/*.md`
   - Exclude files starting with `_` (templates)
   - If the same slug exists in multiple packages, show package-qualified names or stop on ambiguity. Do not guess.
   - If none are visible: "No workspace-package blueprints available. Create one in `/.claude/workspaces/<package>/blueprints/`."
2. Use `$ARGUMENTS` as the blueprint selection when supplied; otherwise prompt user to select a blueprint
3. Copy selected blueprint to `/.spec/schema.md` with derived header:
   ```yaml
   ---
   # DERIVED FILE - DO NOT EDIT DIRECTLY
   # Canonical source: <resolved-blueprint-path>
   # Example package path: /.claude/workspaces/website/blueprints/<blueprint-name>.md
   # Example global path: /.claude/workspaces/global/blueprints/<blueprint-name>.md
   # This file is for project reference only. Hooks enforce from canonical source.
   canonical_source: <resolved-blueprint-path>
   # ... rest of blueprint frontmatter
   ---
   ```
4. Update `/.spec/config.md` to `mode: blueprint`
5. Enter the blueprint through the checked entry script; never write these fields to `specPath('orchestrator', 'state.md')` by hand:
   - Read the selected blueprint's declared `bindings:` keys. Ask the operator for a value for each declared binding and collect the answers as `--bind <key>=<value>` pairs. A missing or undeclared key refuses with `BLUEPRINT_BINDING_INVALID`.
   - When the blueprint declares `entry_phases:` and the operator picked one, pass `--at <phase>`; an undeclared value refuses with `ENTRY_PHASE_NOT_DECLARED`. Omit the flag for index 0.
   - Run: `bun .claude/workflow/scripts/enter-blueprint.ts <blueprint> [--bind <key>=<value> ...] [--at <phase>]`
   - An unfinished blueprint-mode dispatch blocks entry unless its handoff names the leaving blueprint and the saved phase is `completed`. The script includes those unfinished dispatches in the leaving walk's receipt, then removes them and their deferrals from hook state.
   - On success, the script writes these fields to the workspace runtime state:
     ```yaml
     mode: blueprint
     blueprint: <blueprint-name>
     workflow_state: ready
     resume_state_path: null
     phase: <entry-phase-name>
     current_phase_index: <entry-phase-index>
     phase_entered_at: <epoch-ms-at-entry>
     blueprint_bindings: {<bind answers>}
     active_agent: null
     active_skill:
     blocked: false
     last_updated: <current-utc-iso8601>
     selected_extension_ids: []
     extension_selection_log: []
     ```
6. Read `/.claude/skills/_shared/subroutines/mapping/extension-selection.md` and run its common resolution procedure.
7. If the selected blueprint declares `extension_points[]`, ask the operator about each offered extension:
   - Group offers by `after_phase` in blueprint declaration order.
   - Show each offer as extension id plus manifest `description`.
   - Ask yes/no per offer.
   - Default every unanswered offer to no.
   - Never offer an id absent from the selected blueprint's `extension_points[]`.
8. Write accepted ids to `selected_extension_ids` in the workspace runtime `state.md` through the shared state write recipe. Do not append `extension_selection_log` rows during initial blueprint selection.
9. Report next steps

## Must Not

- Activate or switch workspaces
- Create workspace folders or workspace runtime state
- Write `blueprint`, `phase`, `current_phase_index`, `phase_entered_at`, or `blueprint_bindings` to state.md directly; the progression-tuple guard refuses those edits
- Run the blueprint
- Guess between duplicate blueprint slugs
- Offer extension ids absent from the selected blueprint's `extension_points[]`
- Append `extension_selection_log` rows during initial blueprint selection

## Acceptance Criteria

- [ ] Blocks when no workspace is active
- [ ] Lists only user-selectable blueprints
- [ ] Never guesses across duplicate blueprint slugs
- [ ] Writes `/.spec/schema.md` from the selected blueprint
- [ ] Flips `/.spec/config.md` to `mode: blueprint`
- [ ] Asks for a value per declared `bindings:` key and passes each as `--bind <key>=<value>`
- [ ] Writes blueprint execution state by running `enter-blueprint.ts`, never a direct state.md edit
- [ ] Presents offered extensions grouped by `after_phase` with manifest descriptions
- [ ] Writes initial accepted extension ids to `selected_extension_ids`
- [ ] Writes no `extension_selection_log` rows during initial selection
