# Implementation brief: bun-only-lockfile

## 1. Goal

`admin-fetchmerge` protects and regenerates only `bun.lock`; `package-lock.json` leaves the protected set, the repo, and the fixtures. Plan decisions D1–D8.

## 2. Acceptance criteria

1. `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` returns nothing; `package-lock.json` absent from repo root.
2. `PROTECTED_ROOT_ARTIFACTS` = exactly `package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`; `LOCKFILE_COMMANDS` = only the bun entry.
3. `bun run test:fetchmerge-root-artifacts` passes and includes a failing-bun fixture: connector throws `LockfileCommandError`, per-file result reports `bun.lock` `halted`, HEAD unchanged (nothing committed).
4. Same runner includes a clean-commit fixture: commit touches only changed protected paths, all within the five-artifact set.
5. `SKILL.md` step 8 names `git reset --hard <pre_merge_sha>` (sha captured in section 2 step 1) as the recovery after a connector halt; no `git merge --abort` restore claim; protected list names five artifacts.

## 3. Read-first

- `issues/open/fetchmerge-lockfile-recovery/bun-only-lockfile/plan.md`
- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts`
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts`
- `.claude/skills/admin-fetchmerge/SKILL.md`
- `.claude/docs/architecture.md` (:38-45), `.claude/docs/commands.md` (:72)
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Units

- brief-1: connector, fixtures, root `package-lock.json` deletion, `architecture.md`, `commands.md`.
- brief-2: `SKILL.md` doc updates.

## 5. Do-not

- No connector rollback, no preserve-and-warn, no npm-usage check (locked design).
- No changes to `admin-apply-framework-update`, `dev-build-astro`, bun.lock regeneration behavior, or git remote handling.
- No edits under `issues/` in the worktree branch.

## 6. Verification (B runs after workers)

- `bun run test:fetchmerge-root-artifacts`
- `AKROGON_BASE=e83d6a7a3b5254ae4724f999edb124c6690ee545` + `bun run hooks:parity && bun run contracts:verify` (test_changed)
- `bun run hooks:selftest`
- grep/ls criteria above
