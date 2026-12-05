# Implementer brief: provider-path-resolve review-F1 marker-branch repair

One unit, one worker, serial-solo composition. Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/provider-path-resolve`. Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-path-resolve`. All commands run from the worktree root, unattended, no polling loops, no interactive flags.

## Defect being repaired

Review F1's remaining branch. The round-1 repair in `scripts/path-args.ts` kept a marker exception: absolute inputs beginning `/.spec/`, `/.claude/` or `/.temp/` still reach `resolveRepoPathField` and are redirected beneath the repo or spec root. Criterion 3 — absolute paths outside the repo pass through unchanged — has no marker exception. The redirect is demonstrably harmful: with a valid config and `--output-dir /.temp/<unique>` (no observations there), the redirected read of the repo's `.temp/<unique>` observations turns the missing-observations exit 3 into exit 4 `MISSING providers.json`, misrouting the operator to a build instead of research. Slashed marker inputs were never a documented or working form for these CLIs before this leaf (the leading slash rooted them at the filesystem root); the marker convention applies to handoff artifact fields, not CLI arguments. Relative `.spec/...` inputs (no leading slash) are unaffected by your repair and must keep resolving to the spec base exactly as now.

The reproduction test is already committed at `10ca068ac6` in `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` (`absolute marker-prefixed paths pass through unchanged`) and is red on the current head — proof `check ppr-fix-f1m-red: 1` (expected 3, received 4). Your repair turns it green. Never edit any test file; a wrong test is a returned mismatch, not a justification for editing.

## Edit surface

Exactly one file: `.claude/skills/arch-discover-providers/scripts/path-args.ts`.

In `resolveRepoPathArg`, keep normalize, classify and the leading-`..` refusal exactly as they are. Remove the `REPO_ROOT_MARKERS` exception entirely: every input classified as absolute resolves as the plain absolute path it names (the existing `resolve(value)` branch), regardless of first segment. Inputs not classified as absolute keep flowing through `resolveRepoPathField` unchanged. Drop the now-unused `REPO_ROOT_MARKERS` import. Do not edit `resolveRepoPathField` or anything under `.claude/skills/_shared/libraries/repo-paths/`; do not edit any of the four scripts.

## Proof obligations

Run each exactly as written, unattended, from the worktree root; use `akrogon run-check --name <name> -- <command>` and record the receipts:

1. `akrogon run-check --name ppr-fix-f1m-green -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` — expect 7 pass 0 fail (marker cases green, plus the round-1 collision case still green).
2. `akrogon run-check --name ppr-fix-f1m-flags -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts` — expect all pass, 0 fail.
3. `akrogon run-check --name ppr-fix-f1m-existing-missing -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t 'exits 3 when provider-observations.json is absent'` — expect 1 pass 0 fail.

If a proof is red for a reason outside your edit, stop and return the mismatch — never work around it.

## Return shape

One commit on top of `10ca068ac6` touching only `scripts/path-args.ts`, message naming the F1 marker-branch repair and citing the green receipts. If you accumulate WIP, fold it with `git reset --soft 10ca068ac6` before committing — never `git stash` (it is shared across worktrees). Commit inside this worktree on its checked-out branch `ppr-f1m-repair` — do not create or switch branches. Return: the commit hash, the three check receipts, and any deviation.
