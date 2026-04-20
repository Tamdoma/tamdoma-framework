# Workspace Activation

## Field Location

The active workspace name is stored in the root `/.spec/orchestrator/state.md` YAML frontmatter as `workspace:`.

That root state file is the activation sentinel. Workspace runtime state lives in `/.spec/workspaces/<name>/`.

## Ownership Model

- `/.claude/` is framework software.
- `/.claude/workspaces/<name>/` is the framework-owned package for one workspace.
- `/.spec/` is root-owned project truth.
- `/.spec/workspaces/<name>/` is the canonical home for workspace runtime state.
- `/.spec/shared/business/` is the canonical home for shared business truth.
- `/.spec/shared/deliverables/` is the canonical home for shared deliverable truth.
- `<workspace>/` is for real workspace artifacts only.

A workspace-local `.claude/` or `.spec/` is not canonical.

## Setting The Active Workspace

Set the field to a workspace name:

```yaml
workspace: website
```

## Clearing The Active Workspace

Clear the field to YAML null:

```yaml
workspace:
```

## Switching Expectations

Before switching workspaces, the current workspace must have no in-flight runtime state:

- no pending handoffs in `/.spec/workspaces/<name>/orchestrator/handoffs/`
- no active skill that still owns the current workspace state

## Expected Workspace State Structure

An active workspace owns runtime state under `/.spec/workspaces/<name>/`, including:

- `/.spec/workspaces/<name>/orchestrator/state.md`
- `/.spec/workspaces/<name>/orchestrator/.hook-state.json`
- `/.spec/workspaces/<name>/orchestrator/handoffs/`
- `/.spec/workspaces/<name>/deliverables/`
- `/.spec/workspaces/<name>/logs/`
- `/.spec/workspaces/<name>/browser-automation/`

Shared business truth does not live in `business/`. The canonical location is `/.spec/shared/business/`.

## Launcher Contract

A dedicated activator creates or reuses workspace runtime state from resolved blueprint metadata. `project-init` is not the activator for curated workspaces.

## Blueprint-Agnostic State

Runtime state belongs to the workspace, not to a blueprint partition. Blueprint selection changes workflow behavior, but the workspace still owns one canonical state root at `/.spec/workspaces/<name>/`.

## Lazy Materialization

The physical `<workspace>/` directory appears only when that workspace needs real artifacts. Activation alone does not require a workspace-local `.claude/` or `.spec/`.

For the `global` package, activation creates runtime state under `/.spec/workspaces/global/` only. It must never create a physical `/global/` artifact folder.

## Activation Procedure

1. Set the root activation sentinel in `/.spec/orchestrator/state.md`:

```yaml
workspace: website
```

2. Ensure the framework-owned package exists at `/.claude/workspaces/<name>/`.
3. Ensure runtime state exists at `/.spec/workspaces/<name>/orchestrator/`.
4. If the resolved blueprint is `scope: named` and its artifact root needs a physical folder, create `<name>/`.
5. If the resolved blueprint is `scope: global`, skip physical workspace creation entirely.
6. Read pending handoffs from `/.spec/workspaces/<name>/orchestrator/handoffs/`.
7. Write runtime state, logs, and deliverables back into `/.spec/workspaces/<name>/`.
