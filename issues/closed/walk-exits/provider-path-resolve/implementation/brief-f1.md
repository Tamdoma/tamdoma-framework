# Implementer brief: provider-path-resolve review-F1 repair

One unit, one worker, serial-solo composition. Leaf: `/home/ivan/Work/infra/tamdoma/framework/issues/open/walk-exits/provider-path-resolve`. Worktree: `/home/ivan/.akrogon/worktrees/framework/provider-path-resolve`. All commands run from the worktree root, unattended, no polling loops, no interactive flags.

## Defect being repaired

Review B's F1: `resolveRepoPathField` carries an artifact-field convention — an absolute input whose first segment is not a repo-root marker (`.spec`, `.claude`, `.temp`) but names an existing directory under the repo root is re-rooted beneath it. Example observed on the lane: `--network-config /var/tmp/.../network-config.json` with `<projectRoot>/var` existing resolves to `<projectRoot>/var/tmp/.../network-config.json` and halts `PROVIDERS_SCHEMA_INVALID: input file not found`. Criterion 3 promises absolute paths outside the repo pass through unchanged. The marker forms (`/.spec/x`, `/.claude/x`, `/.temp/x` and their unslashed forms) are the shared resolver's documented treatment and keep their current resolution.

The reproduction test is already committed at `46b6e4388d` in `.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` (`an absolute path passes through unchanged even when its first segment exists under the project root`) and is red on the current head — proof `check ppr-fix-f1-red: 1`. Your repair turns it green. Never edit any test file; a wrong test is a returned mismatch, not a justification for editing.

## Edit surface

Exactly one file: `.claude/skills/arch-discover-providers/scripts/path-args.ts`.

In `resolveRepoPathArg`, keep the existing order — normalize, classify, leading-`..` refusal — unchanged. Change only the resolution step: when the input is absolute and its first segment is not a repo-root marker, do not pass it through `resolveRepoPathField`; resolve it as the plain absolute path it is (`resolve(value)` from `node:path` — the raw input string, matching how the shared resolver itself resolves its absolute branch, so no normalize/resolve mismatch exists inside the helper). Every other input — the three marker forms slashed or unslashed, every relative input — keeps flowing through `resolveRepoPathField` exactly as now. Import `REPO_ROOT_MARKERS` from the shared repo-paths library; never duplicate the marker list, never edit `resolveRepoPathField` or anything under `.claude/skills/_shared/libraries/repo-paths/`, and do not edit any of the four scripts — their parse-time wiring is already correct.

## Proof obligations

Run each exactly as written, unattended, from the worktree root; use `akrogon run-check --name <name> -- <command>` and record the receipts:

1. `akrogon run-check --name ppr-fix-f1-green -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths-cwd.test.ts` — expect 6 pass 0 fail (the collision case green).
2. `akrogon run-check --name ppr-fix-f1-flags -- bun test ./.claude/skills/arch-discover-providers/test/provider-paths.test.ts` — expect all pass, 0 fail.
3. `akrogon run-check --name ppr-fix-existing-missing -- bun test ./.claude/skills/arch-discover-providers/test/build-providers.test.ts -t 'exits 3 when provider-observations.json is absent'` — expect 1 pass 0 fail.

If a proof is red for a reason outside your edit, stop and return the mismatch — never work around it.

## Return shape

One commit on top of `46b6e4388d` touching only `scripts/path-args.ts`, message naming the F1 repair and citing the green receipts. If you accumulate WIP, fold it with `git reset --soft 46b6e4388d` before committing — never `git stash` (it is shared across worktrees). Return: the commit hash, the three check receipts, and any deviation. No report prose inside the commit body beyond the receipts.
