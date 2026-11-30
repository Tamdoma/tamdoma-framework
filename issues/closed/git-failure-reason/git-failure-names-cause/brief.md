# Brief: git-failure-names-cause

## What

In `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`, `gitTry` falls back to the caught `execFileSync` error's message and `gitStdoutToFile` to `res.error`'s message (from `spawnSync`) when git wrote nothing to stderr, one expression in each function (B,C), so every caller's `Failed to ...: ` line ends with a reason. `admin-factory-update/SKILL.md` `## Transition` gains one sentence for installs whose updater predates 01ddfdd047 (2026-09-26).

## Why

An old updater failed with `Failed to list incoming files: ` and nothing after the colon: the spawn failed (buffer limit) without git writing stderr, and `gitTry` keeps only stdout, stderr and status (Tamdoma/tamdoma-framework#940). The buffer cause is fixed on main and `runReleaseRunner` hands off to the incoming updater, but any failure without git stderr still prints an empty reason.

## Done-criteria

1. Running the updater from a consumer fixture with a PATH that holds `bun` but no `git` exits 1 with empty stdout and a stderr line that names the failing step followed by the spawn error (git not found); on the base the line ends at the colon. Shown red on the base, green after.
2. `admin-factory-update/SKILL.md` `## Transition` holds one sentence: an updater older than 01ddfdd047 (2026-09-26) cannot update itself; extract the release's `.claude/skills/admin-factory-update/scripts/` folder with `git show` into a scratch folder and run that copy once from the repo root.
