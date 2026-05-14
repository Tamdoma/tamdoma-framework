---
name: admin-select-blueprint
description: Select a blueprint within the active workspace to start a guided workflow
disable-model-invocation: true
user-invocable: true
---

# admin-select-blueprint

Select a blueprint inside the active workspace. This command does not activate workspaces and does not run the blueprint. It only records blueprint-governed project state.

## Ownership

Owns:
- `mode: blueprint` in `/.spec/config.md`
- Blueprint execution state at `specPath('orchestrator', 'state.md')`, including workspace runtime `mode: blueprint`
- `/.spec/schema.md` derived from the selected blueprint

Does not write:
- `mode:` to `/.spec/orchestrator/state.md`
- `workspace:` to `/.spec/orchestrator/state.md`
- Workspace activation scaffolding

## Path Resolution

This command assumes you're running Claude Code from inside the `tamdoma-framework` folder.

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
   - If the same slug exists in multiple packages, show package-qualified names or STOP on ambiguity. Do not guess.
   - If none are visible: "No workspace-package blueprints available. Create one in `/.claude/workspaces/<package>/blueprints/`."
2. Prompt user to select a blueprint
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
5. Write blueprint execution state to `specPath('orchestrator', 'state.md')`, which resolves to the active workspace runtime state when a workspace is active:
   ```yaml
   ---
   mode: blueprint
   blueprint: <blueprint-name>
   phase: <first-phase-name>
   current_phase_index: 0
   active_skill: null
   ---
   ```
6. Report next steps

## Must Not

- Activate or switch workspaces
- Create workspace folders or workspace runtime state
- Run the blueprint
- Guess between duplicate blueprint slugs

## Acceptance Criteria

- [ ] Blocks when no workspace is active
- [ ] Lists only user-selectable blueprints
- [ ] Never guesses across duplicate blueprint slugs
- [ ] Writes `/.spec/schema.md` from the selected blueprint
- [ ] Flips `/.spec/config.md` to `mode: blueprint`
- [ ] Writes blueprint execution state through `specPath('orchestrator', 'state.md')`
