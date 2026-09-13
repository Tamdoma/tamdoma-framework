---
name: admin-activate-workspace
aliases:
  - admin-launch-workspace
version: "1.0.0"
_schema_version: "3.0.1"
description: |
  Activates or reuses workspace runtime state from the resolved workspace package before blueprint execution.
  Handles package-qualified and unambiguous bare blueprint inputs, preserves the root-owned package model,
  and updates the root sentinel without running the blueprint itself or materializing a physical `/global/` folder.
model: claude-opus-4-8
effort: medium
tools: Read, Write, Glob, Grep
output-type: log
workspace: admin

context: fork
allowed-tools: [Read, Write, Glob, Grep]
user-invocable: true
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-activate-workspace "$ARGUMENTS"`


# admin-activate-workspace

## Purpose

Create or reuse workspace runtime state for a resolved workspace package without running the blueprint. This skill is the activation gate between blueprint selection and phase execution.

## Ownership

Owns:
- Workspace runtime directories under `/.spec/workspaces/<name>/`
- `workspace:` in `/.spec/orchestrator/state.md`

When rewriting `/.spec/orchestrator/state.md`, preserve unrelated root-sentinel fields, including `blueprint_call:`.

Does not write:
- `mode:` to `/.spec/orchestrator/state.md`
- `mode:` to `/.spec/config.md`
- Blueprint execution state beyond workspace activation scaffolding

## Compatibility

`/admin-activate-workspace` is the canonical command name.

`/admin-launch-workspace` remains available as a deprecated alias during migration.

## When To Use

- Before blueprint execution when the target workspace is not already active
- When switching between named workspace packages
- When a global blueprint flow needs `/.spec/workspaces/global/` runtime state without creating `/global/`

## Input

- Package-qualified blueprint reference such as `website/local-business-website`
- Bare blueprint name only when the resolver can prove it is unambiguous
- Workspace/package name directly

### Input Validation (BLOCKING)

Required:
- [ ] A blueprint or workspace target is provided
- [ ] If the input is a bare blueprint name, duplicate slugs are resolved or blocked before launch
- [ ] The target package exists under `/.claude/workspaces/<name>/`

Must produce:
- The resolved workspace name
- The package path
- Placement metadata (`artifact_root`, `planning_root`, `workspace_scope`)

## Process

1. Validate the input and resolve the target through `/.claude/hooks/infrastructure/blueprint-resolution.ts`, or locate the package manifest directly when the input is already a workspace/package name.
2. Read placement metadata from the resolved blueprint or package manifest and determine whether the target is `named` or `global`.
3. Set `workspace: <name>` in `/.spec/orchestrator/state.md`. The sentinel must precede any `/.spec/workspaces/<name>/` write because the spec-path hook admits workspace runtime paths only for the active workspace.
4. Ensure runtime state exists at `/.spec/workspaces/<name>/`:
   - `orchestrator/state.md`
   - `orchestrator/handoffs/`
   - `deliverables/`
   - `logs/`
5. If `workspace_scope: named` and the artifact root needs a physical folder, create `<name>/`.
6. If `workspace_scope: global`, never create `/global/`. Global flows only materialize runtime state under `/.spec/workspaces/global/`.
7. Return the workspace name, package path, artifact root, planning root, and whether runtime state was created or reused.

## Must Not

- Run the blueprint
- Guess between duplicate blueprint slugs
- Create `.claude/` or `.spec/` inside a physical workspace folder
- Materialize `/global/`
- Replace blueprint selection behavior in `admin-project-init`

## Output

### Execution Log

Report:
- Resolved workspace name
- Package path
- `artifact_root`
- `planning_root`
- Whether runtime state was created or reused
- Whether a physical named workspace folder was created

## Acceptance Criteria

- [ ] Unambiguous package-qualified blueprint references resolve directly
- [ ] Bare blueprint names never guess across duplicate slugs
- [ ] Named workspaces create runtime state under `/.spec/workspaces/<name>/`
- [ ] Global flows never create `/global/`
- [ ] Root sentinel `workspace:` is updated to the activated workspace
