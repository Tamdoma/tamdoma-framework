# Brief: release-strays

## What

The framework tree, and so every release snapshot built from it, no longer contains `773ba851-3d2f-4491-861b-1432f9e5c45a/scratchpad/probe-dr/proj/probe-fork-done.txt` or `.claude/skills/admin-emdash-fleet/scripts/__pycache__/export-tool.cpython-314.pyc`, and `.gitignore`'s framework block ignores `/*/scratchpad/` and `__pycache__/` so they cannot be staged again by a broad add.

## Why

Tamdoma/tamdoma-framework#461: both strays entered main in ec649c713 "add issues" and ship in every release; a consumer that deletes the scratchpad file stops every `framework:update` with a local edit until `--overwrite` re-adds it.

## Done-criteria

1. Neither stray path is tracked, and a release tree built from this head by `release-build.ts` contains neither.
2. A new file at either path class (a root `<id>/scratchpad/...` file, any `__pycache__/` file) is ignored by git, and the rules sit inside the framework block that ships to consumers.
3. `export-tool.py` still runs from source after the cache file is removed.
