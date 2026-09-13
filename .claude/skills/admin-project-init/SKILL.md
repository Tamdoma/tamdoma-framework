---
name: admin-project-init
model: claude-opus-4-8
effort: medium
description: |
  Initializes a new Tamdoma project by creating the root control-plane state for Direct mode. Adds the framework marker to root CLAUDE.md and copies /.spec/config.md, /.spec/orchestrator/state.md, and /.spec/patches/.gitkeep from the spec template, converging additively without overwriting existing files. Reports "Framework already configured" only when all four terminal signals are already true. Never writes workspace runtime state.
lane: script
user-invocable: true
---

!`cat "$(git rev-parse --show-toplevel)/${ARGUMENTS#/}"`


!`bun "$(git rev-parse --show-toplevel)/.claude/skills/_shared/scripts/inject-context.ts" admin-project-init "$ARGUMENTS"`


# admin-project-init

Initialize a new Tamdoma project. Defaults to Direct mode.

## Ownership

Owns:
- `/.spec/config.md` from `.claude/workflow/.spec-template/config.md`
- `/.spec/orchestrator/state.md` from `.claude/workflow/.spec-template/orchestrator/state.md`
- `/.spec/patches/.gitkeep` from `.claude/workflow/.spec-template/patches/.gitkeep`

Does not write:
- `mode:` to `/.spec/orchestrator/state.md`
- Workspace runtime state under `/.spec/workspaces/<name>/`

## Terminal State

After a successful non-error run, all four signals are true:

- Root `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
- `/.spec/config.md` exists
- `/.spec/orchestrator/state.md` exists
- `/.spec/patches/.gitkeep` exists

Report exactly "Framework already configured" only when all four signals are true on entry.

## Step 0: Check Precondition

Confirm root `CLAUDE.md` exists. If absent, stop with a specific error that names `CLAUDE.md` and does not contain "already configured".

## Step 1: Inspect Terminal Signals

Read all four terminal-state signals above. Do not short-circuit on any single signal.

## Step 2: Converge Additively

If all four signals are already true, make no filesystem changes, report exactly "Framework already configured", and stop.

Otherwise, apply each rule independently. Never overwrite an existing file:

- If the marker is absent, add it using the framework's existing marker format from this repo's root `CLAUDE.md`: `<!-- TAMDOMA-FRAMEWORK v2.0.0 -->` at the top and `<!-- /TAMDOMA-FRAMEWORK -->` at the bottom. Preserve existing `CLAUDE.md` content between the markers; do not delete or reorder it.
- If `/.spec/config.md` is missing, Read `.claude/workflow/.spec-template/config.md` and Write the identical content to `/.spec/config.md`. If present, preserve it.
- If `/.spec/orchestrator/state.md` is missing, Read `.claude/workflow/.spec-template/orchestrator/state.md` and Write the identical content to `/.spec/orchestrator/state.md`. If present, preserve it.
- If `/.spec/patches/.gitkeep` is missing, Read `.claude/workflow/.spec-template/patches/.gitkeep` (an empty file) and Write the identical content to `/.spec/patches/.gitkeep`. If present, preserve it.

Never use a shell command to create these files; Read and Write only.

## Step 3: Verify Written Files

For each of the three files, run `cmp <destination> <template>`:

- `cmp /.spec/config.md .claude/workflow/.spec-template/config.md`
- `cmp /.spec/orchestrator/state.md .claude/workflow/.spec-template/orchestrator/state.md`
- `cmp /.spec/patches/.gitkeep .claude/workflow/.spec-template/patches/.gitkeep`

If any `cmp` reports a difference, halt and report the differing path instead of the success summary.

Report enough to distinguish created required artifacts from already-present ones, whether the marker was added, and a summary distinct from the terminal string.

## Deprecated: `--blueprint` Flag

If this command receives `--blueprint`:

1. Warn: "The `--blueprint` flag is deprecated. Use `/admin-select-blueprint` instead."
2. Ensure root bootstrap exists first. This command still owns only the root `/.spec/` control plane.
3. If a workspace is already active, delegate to `/admin-select-blueprint`.
4. If no workspace is active, stop with: "Run `/admin-activate-workspace <name>` first, then `/admin-select-blueprint`."
5. Do not add workspace activation behavior here.

## Integration Use

Running on an existing project follows Steps 0-3 above. There is no separate Integration Mode behavior.
