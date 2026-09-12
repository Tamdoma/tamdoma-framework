# Plan: bun-only-lockfile

## Decisions

- D1: `PROTECTED_ROOT_ARTIFACTS` drops the `package-lock.json` entry and keeps exactly `package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`. `LOCKFILE_COMMANDS` keeps only the `bun install --lockfile-only --ignore-scripts` entry. `CommandRequest.file` narrows to `"bun.lock"` and `CommandRequest.command` narrows to `"bun"`. Root `package-lock.json` is deleted from the repository.
- D2: Connector contract is unchanged: `resolveProtectedArtifacts` calculates all structured resolutions before any write; `applyResolutionPlan` writes manifests first, runs the single bun lockfile command with exactly one retry, and a second failure throws `LockfileCommandError` carrying the per-file result with `bun.lock` reported `halted`. No rollback is added to the connector.
- D3: `run-fixtures.ts` is updated to the five-artifact set: every `files.length === 6` assertion becomes `=== 5`, the halted-evidence lockfile assertion covers only `bun.lock`, the npm argv assertion and npm regeneration exec are removed, and the absent-`package-lock.json` regeneration assertion is removed.
- D4: New failing-bun fixture: a stub `bun` executable on `PATH` (real `git` still resolvable) exits non-zero on the lockfile command; the connector run exits non-zero with `LockfileCommandError` evidence, the per-file result reports `bun.lock` as `halted`, and `git rev-parse HEAD` is unchanged (nothing committed).
- D5: New clean-commit fixture: after a clean connector run and `git commit --no-edit`, `git diff-tree --no-commit-id --name-only -r HEAD` is asserted to be a non-empty subset of the five protected paths.
- D6: `admin-fetchmerge/SKILL.md` updated: frontmatter description and the ownership-rule note say five protected root artifacts and the bun lockfile (drop "both lockfiles"); step 5 protected list drops `package-lock.json`; step 6 says the connector regenerates the bun lockfile; step 7 stages all five protected paths; step 8 names `git reset --hard <pre_merge_sha>` (sha captured in step 2.1) as the recovery after a connector halt that wrote manifests, and no longer claims `git merge --abort` restores the tree.
- D7: `.claude/docs/architecture.md` Protected Root Artifacts list drops `package-lock.json` (the fixture asserts this list equals `PROTECTED_ROOT_ARTIFACTS`), and `.claude/docs/commands.md` line 72 says five protected root artifacts.
- D8: Out of scope: `dev-build-astro` `package-lock.json` mention, `admin-apply-framework-update`, bun.lock regeneration behavior, git remote handling, preserve-and-warn or npm-usage checks.

## Read-first

- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` — `PROTECTED_ROOT_ARTIFACTS` (:12-19), `CommandRequest` (:66-70), `LOCKFILE_COMMANDS` (:663-680), `haltedFileResults` (:684-697), `runWithRetry` (:735-760), `applyResolutionPlan` (:783-792).
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` — halted-evidence fixture (:360-380), apply/retry/terminal/launch fixtures (:420-540), e2e repository fixture (:560-760).
- `.claude/skills/admin-fetchmerge/SKILL.md` — description (:6), step 5 (:52), step 6 (:59), step 7 (:60), step 8 (:61), ownership note (:63).
- `.claude/docs/architecture.md` — Protected Root Artifacts (:38-45).
- `.claude/docs/commands.md` — fetchmerge summary (:72).

## Interfaces

- `CommandRequest` becomes `{ file: "bun.lock"; command: "bun"; args: readonly string[] }`; `appliedResult` and `haltedFileResults` keep their signatures and now produce five `FileResult` entries.
- `LockfileCommandError.result.files` reports `bun.lock` as `halted` when the bun command fails twice; no other file claims `regenerated` falsely.
- Fixture stub: a temp dir containing an executable `bun` script that exits non-zero, plus a symlink to the real `git`; connector spawned with `PATH` = stub dir + real `PATH` (or stub dir + `dirname(realGit)` + dirs needed for spawn).

## Checklist (ordered)

1. `run-root-artifact-merge.ts`: remove `package-lock.json` from `PROTECTED_ROOT_ARTIFACTS` and the npm entry from `LOCKFILE_COMMANDS`; narrow `CommandRequest` file/command literals. → `PROTECTED_ROOT_ARTIFACTS` has exactly five entries; `LOCKFILE_COMMANDS` has one.
2. `package-lock.json`: `git rm` the root file. → file absent from repo root.
3. `run-fixtures.ts`: update all six-file assertions to five; remove npm argv assertion (:440), npm exec (:593), package-lock halted assertion (:493), package-lock regeneration assertion (:709); update retry/terminal fixtures for a single lockfile command (retry fixture: 2 calls, 1 warning; terminal fixture: bun fails twice, `bun.lock` halted, 5 files). → runner passes with five-artifact expectations.
4. `run-fixtures.ts`: add failing-bun stub-PATH fixture. → non-zero exit, `LockfileCommandError` evidence, `bun.lock` halted, HEAD unchanged.
5. `run-fixtures.ts`: add clean-commit subset assertion after an existing `git commit --no-edit`. → committed paths ⊆ five protected paths.
6. `SKILL.md`: five-artifact edits at :6, :52, :59, :60, :61, :63; step 8 recovery text. → `grep -n "package-lock\|six protected\|both lockfiles\|merge --abort" SKILL.md` returns nothing; step 8 names `git reset --hard <pre_merge_sha>`.
7. `.claude/docs/architecture.md` :42 and `.claude/docs/commands.md` :72. → architecture list matches the constant; commands.md says five.
8. Verify: `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` empty; `test -f package-lock.json` fails; `bun run test:fetchmerge-root-artifacts` passes.

## Verification

- `bun run test:fetchmerge-root-artifacts` — end-to-end fixture runner; its console output is the artifact.
- `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` — must return nothing.
- `ls package-lock.json` — must fail.
- `bun run hooks:parity && bun run contracts:verify` — configured `test` check.

## Open limitation

- A halted connector still leaves manifests written in the working tree; recovery is the documented operator `git reset --hard <pre_merge_sha>`, not connector rollback (locked design Q2).
