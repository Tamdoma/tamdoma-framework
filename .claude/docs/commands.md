# Commands Reference

Type these in Claude Code to trigger framework actions.

## Command Overview

| Command | What It Does | When to Use |
|---------|--------------|-------------|
| `/admin-project-init` | Creates the root `.spec/` control-plane state | First-time setup |
| `/admin-activate-workspace` | Creates or reuses workspace runtime state from the resolved package | Before blueprint execution or workspace switching |
| `/admin-select-blueprint` | Selects a blueprint inside the active workspace and records blueprint-governed state | After workspace activation for guided workflows |
| `/admin-select-extensions` | Adds or removes an allowed extension before its attach point in the active blueprint walk | After selecting a blueprint, before the extension's attach point passes |
| `/admin-project-status` | Shows current project state from `config.md` and workspace-aware `state.md`, including mode, phase, active agent, blockers, and next action | Check where you are |
| `/admin-pre-update-check` | Checks for at-risk framework edits before updating | Before pull or fetchmerge |
| `/admin-review-handoff` | Validates that a handoff is ready for the next phase | Between phases |
| `/admin-schema-sync` | Synchronizes schema definitions | After schema updates |
| `/admin-fetchmerge` | Fetches from `tamdomasource` and merges upstream framework changes | Sync with canonical upstream |

## Update Commands

### /admin-fetchmerge

Fetches and merges upstream framework changes from the `tamdomasource` remote.

The command:
1. Ensures the `tamdomasource` remote exists.
2. Fetches from `tamdomasource`.
3. Merges `tamdomasource/main`.
4. Prefers the canonical upstream framework version on conflicts.

## Deprecated Commands

- `/admin-clear-routing` is retired. Routing decisions are no longer a live framework runtime concept.
- `/admin-launch-workspace` is a deprecated alias for `/admin-activate-workspace`.
- `/admin-project-init --blueprint` is a deprecated shim. Use `/admin-activate-workspace <name>` followed by `/admin-select-blueprint <blueprint>`.

## Next Steps

- [Getting Started](getting-started.md)
- [Concepts](concepts.md)
- [Validation](validation.md)
