# Implementation report: launch-commit-removals

Base: `ab700d4cc16dba4c5dd5c3ef9bbd63aa0e6136af` (`AKROGON_BASE`)
Head: `85cb650e2` on `launch-commit-removals`

## Changed files and reasons

- `c2931caee` `.claude/skills/dev-build-emdash/scripts/launch-core.ts` — `LaunchDeps` gains optional `listHeadFiles` with a real-git default (`git ls-tree -r --name-only HEAD -- <files>`, `LAUNCH_GUARD_FAILED` on non-zero exit); `runLaunch` validates `removed_paths` as an array of non-empty strings (guard before commit) and passes `writtenPaths.concat(trackedRemovals)` to `commitExactFiles`. `repo-provision.ts` untouched per design D5.
- `85cb650e2` `.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` — `stubDepsFor` gains a `listHeadFiles` stub recording `calls.order`; three new tests (below).

Worker units: wave 1 `launch-core` (`0f2619e3`, cherry-picked `c2931caee`), wave 2 `launch-tests` (`f2be98d78`, cherry-picked `85cb650e2`). Both worker worktrees removed.

## Done-criteria evidence

1. `runLaunch commits tracked removed paths` — real `git init` repo at the fixture `projectRoot`: `src/pages/about.astro` committed then deleted unstaged, `dist/about.html` untracked on disk, `dist/missing.html` absent, `notes.txt` modified unstaged, `src/pages/new-page.astro` written. After `runLaunch` with real `commitExactFiles`/`listHeadFiles`: HEAD lacks `about.astro`, contains `new-page.astro`; porcelain shows ` M notes.txt` and `?? dist/about.html`. Fail-first recorded by the worker: against `launch-core.ts` at `$AKROGON_BASE` the assertion fails (`Received: [ "dist/.build-origin.json", "notes.txt", "src/pages/about.astro", "src/pages/new-page.astro" ]` — `about.astro` still in HEAD); restored head passes.
2. `runLaunch commits only written paths when removed_paths is empty` — `calls.commitFiles` equals `writtenPaths` and `listHeadFiles` is never called (absent receipt covered identically by the unchanged first test). `runLaunch rejects malformed removed_paths` — `removed_paths: "oops"` halts `LAUNCH_GUARD_FAILED` with `removed_paths` in the message.
3. All 27 pre-existing cases pass; recorded `calls.order` unchanged.
4. `checks.test` = `bun run hooks:parity` (17 pass, 0 fail, ~1s) + `bun run contracts:verify` (`contracts: ok`; two pre-existing warnings on `test-audit-backlink-portfolio` subroutines, untouched by the diff).

## Commands run

| Command | Result | Wall time |
|---------|--------|-----------|
| `bun test ./.claude/skills/dev-build-emdash/test/launch-sequence.test.ts` (lane, after each pick and final) | 30 pass, 0 fail, 103 expects | <1s |
| `bun run hooks:parity` | 17 pass, 0 fail | ~1s |
| `bun run contracts:verify` | `contracts: ok`, exit 0 | ~2s |
| `bun run hooks:typecheck` (worker 1) | clean, exit 0 | seconds |
| Fail-first: same test file, `launch-core.ts` at `$AKROGON_BASE` | 1 fail as designed (assertion `headFiles not.toContain about.astro`), green after restore | ~33ms test |

## Known limitations

- A removal already staged (`git rm`) makes `commitExactFiles`' `git add --` fail and launch halts `GITHUB_PUSH_FAILED` — preserved per design; fixing it requires changing shared `repo-provision.ts`, outside this leaf.
- No agent or human doc was affected: `SKILL.md` only names the receipt's `output_path_pattern`, and no doc describes the commit's file set.

## Unverified criteria

None.
