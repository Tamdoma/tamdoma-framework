---
name: admin-project-init
description: Initialize a new Tamdoma project by creating root control-plane state for Direct mode
disable-model-invocation: true
user-invocable: true
---

# admin-project-init

Initialize a new Tamdoma project. Defaults to Direct mode.

## Step 0: Verify CLAUDE.md (Always First)

1. Check if project `CLAUDE.md` contains `<!-- TAMDOMA-FRAMEWORK`
2. If marker found, skip and report "Framework already configured"
3. If no marker, something is wrong because `CLAUDE.md` should already exist in repo

## Steps (Direct mode - Default)

1. Create `/.spec/config.md` with `mode: direct`
2. Create minimal structure:
   ```
   /.spec/
   ├── config.md
   ├── orchestrator/state.md
   └── learnings/corrections.md
   ```
3. Ready for tasks

## Deprecated: `--blueprint` Flag

If this command receives `--blueprint`:

1. Warn: "The `--blueprint` flag is deprecated. Use `/admin-select-blueprint` instead."
2. Ensure root bootstrap exists first. This command still owns only the root `/.spec/` control plane.
3. If a workspace is already active, delegate to `/admin-select-blueprint`.
4. If no workspace is active, stop with: "Run `/admin-activate-workspace <name>` first, then `/admin-select-blueprint`."
5. Do NOT add workspace activation behavior here.

## Integration Mode

If running on an existing project without framework:

1. Detect missing `/.spec/`
2. Create minimal Direct mode structure
3. Proceed with requested task
