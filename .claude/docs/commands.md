# Commands Reference

Type these in Claude Code to trigger framework actions.

## Command Overview

| Command | What It Does | When to Use |
|---------|--------------|-------------|
| `/admin-project-init` | Creates the root `.spec/` control-plane state | First-time setup |
| `/admin-activate-workspace` | Creates or reuses workspace runtime state from the resolved package | Before blueprint execution or workspace switching |
| `/admin-activate-partner` | Records the install's unique partner identity (Lens partner id) in global `.spec` state | Once per install, before Lens workflows |
| `/admin-select-blueprint` | Selects a blueprint inside the active workspace and records blueprint-governed state | After workspace activation for guided workflows |
| `/admin-select-extensions` | Adds or removes an allowed extension before its attach point in the active blueprint walk | After selecting a blueprint, before the extension's attach point passes |
| `/admin-mini-blueprint` | Drafts the planner handoff from your typed request and dispatches the mini-blueprint planner | One-off multi-phase work that needs an approved phase plan |
| `/admin-project-status` | Shows current project state from `config.md` and workspace-aware `state.md`, including mode, phase, active agent, blockers, and next action | Check where you are |
| `/admin-factory-update` | Single framework update: snapshot owned paths, reinstall when needed, commit | Pulling framework updates |

## Update Commands

### /admin-factory-update

The single framework-update command. One run replaces every framework-owned path with the release snapshot, reinstalls only when the lockfile changed or `node_modules` is absent, and commits. Exits are 0 done or no-op, 2 stopped with a local-edit list, 1 error.

Flags: `--check` previews without writes beyond the fetch and never aborts a merge; `--overwrite` completes a stopped run and records the overwritten edits in the commit body. A stopped run prints `Run /seed-issue with the diff, then rerun with --overwrite`: send the diff first so the fix lands upstream.

Transition: run your previous updater one last time before this release. `admin-pre-update-check`, `admin-fetchmerge`, `admin-schema-sync` and `admin-apply-framework-update` are retired as skills; `admin-schema-sync`/`admin-apply-framework-update` are superseded notices and `admin-fetchmerge/scripts/run-root-artifact-merge.ts` runs the updater and stops.

## Deprecated Commands

- `/admin-clear-routing` is retired. Routing decisions are no longer a live framework runtime concept.
- `/admin-launch-workspace` is a deprecated alias for `/admin-activate-workspace`.
- `/admin-project-init --blueprint` is a deprecated shim. Use `/admin-activate-workspace <name>` followed by `/admin-select-blueprint <blueprint>`.

## Next Steps

- [Getting Started](getting-started.md)
- [Concepts](concepts.md)
- [Validation](validation.md)
