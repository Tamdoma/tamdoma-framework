# Brief: schema-gate-default-base

## What

`schema-producer-gate.ts` `resolveBase` selects its base by input presence: `--base <ref>` when supplied, otherwise non-empty `AKROGON_BASE`, otherwise `origin/HEAD`. A selected base that does not resolve fails with its existing `GitCommandError`; no other base is tried. With no supplied base and no `origin/HEAD` the UsageError stays and names all three. The gate's evidence keeps `base_input` as the ref it compared against and adds `base_source` naming the source used. A bare `bun run framework:verify:cheap` in the root checkout no longer fails on this gate.

## Why

`test:schema-version-bumps` runs with no argument inside `framework:verify:cheap`, and akrogon exports `AKROGON_BASE` only in worktrees, so the gate throws a UsageError on every root-checkout run (#419, reproduced 2026-10-27). A standing red there hides real regressions.

## Done-criteria

1. In a git repo whose `origin/HEAD` resolves, the gate run with no argument and no `AKROGON_BASE` exits 0 when HEAD equals `origin/HEAD` and no staged, unstaged or untracked schema change exists, and its evidence records `base_source: origin/HEAD` with `base_input`, base SHA, HEAD and merge base. (A,B)
2. With no argument and no `AKROGON_BASE`, an unbumped schema change committed on a branch ahead of `origin/HEAD` fails with `SchemaVersionBumpRequired` naming the path.
3. `--base` wins over `AKROGON_BASE` and `AKROGON_BASE` wins over `origin/HEAD`; a supplied `--base` or `AKROGON_BASE` that does not resolve fails with `GitCommandError` naming that ref while `origin/HEAD` resolves, and no other base is used.
4. With no argument, no `AKROGON_BASE` and no `origin/HEAD`, the gate fails with a UsageError naming `--base`, `AKROGON_BASE` and `origin/HEAD`; malformed arguments stay a UsageError.
