# Brief: bun-only-lockfile

## What
`admin-fetchmerge` stops protecting and regenerating `package-lock.json`. `PROTECTED_ROOT_ARTIFACTS` and `LOCKFILE_COMMANDS` in `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` hold only `bun.lock` as a regenerated lockfile, `package-lock.json` is deleted from the repository, and the npm fixture paths in `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` are removed. `admin-fetchmerge/SKILL.md` lists five protected artifacts and step 8 names `git reset --hard <pre_merge_sha>` as the recovery when the connector halts after writing manifests.

## Why
A third-party npm regression made `npm install --package-lock-only` fail during the protected-artifact merge, halting every framework update. The framework is bun-only (`package.json` engines) and nothing outside the connector reads the npm lockfile. The current doc says `git merge --abort` restores the tree, which is false once manifests were written.

## Done-criteria
1. `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` returns nothing and `package-lock.json` is absent from the repository root.
2. `PROTECTED_ROOT_ARTIFACTS` contains exactly `package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`, and `LOCKFILE_COMMANDS` contains only the bun entry.
3. `bun run test:fetchmerge-root-artifacts` passes and includes a fixture where the bun regeneration command fails: the run throws `LockfileCommandError`, the per-file result reports `bun.lock` as `halted`, and nothing is committed.
4. The same runner includes a fixture where a clean run commits and the commit touches only the protected paths that changed, all within the five-artifact set.
5. `admin-fetchmerge/SKILL.md` step 8 states that after a connector halt the operator runs `git reset --hard <pre_merge_sha>` with the sha captured in step 4, and no longer claims `git merge --abort` restores the tree. The protected list in the doc names five artifacts.
