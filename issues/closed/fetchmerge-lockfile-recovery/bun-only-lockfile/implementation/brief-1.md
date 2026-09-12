# Sub-brief 1: connector, fixtures, lockfile deletion, pinned docs

## 1. Goal

Remove `package-lock.json` from the protected-artifact connector, its fixtures, and the repo; add the failing-bun and clean-commit fixtures. Plan D1–D5, D7.

## 2. Acceptance criteria

1. `PROTECTED_ROOT_ARTIFACTS` in `run-root-artifact-merge.ts` contains exactly `package.json`, `bun.lock`, `tsconfig.hooks.json`, `tsconfig.skills.json`, `tsconfig.tests.json`; `LOCKFILE_COMMANDS` contains only `{ file: "bun.lock", command: "bun", args: ["install", "--lockfile-only", "--ignore-scripts"] }`.
2. `CommandRequest.file` narrows to `"bun.lock"` and `command` to `"bun"`.
3. Root `package-lock.json` deleted (`git rm`).
4. `bun run test:fetchmerge-root-artifacts` passes. It must include:
   a. A failing-bun fixture: connector spawned with a stub `bun` on `PATH` that exits non-zero on the lockfile command → non-zero exit, `LockfileCommandError` evidence on stderr, per-file result reports `bun.lock` `halted`, `git rev-parse HEAD` unchanged.
   b. A clean-commit fixture: after a clean connector run and `git commit --no-edit`, `git diff --name-only HEAD^ HEAD` is a non-empty subset of the five protected paths. Use an upstream commit that changes only protected files so the merge commit's diff is limited to them.
5. `.claude/docs/architecture.md` Protected Root Artifacts list drops `package-lock.json` (fixture asserts this list equals the constant); `.claude/docs/commands.md` :72 says five protected root artifacts.
6. `grep -rn "package-lock" .claude/skills/admin-fetchmerge package.json` returns nothing.

## 3. Read-first

- `.claude/skills/admin-fetchmerge/scripts/run-root-artifact-merge.ts` — `PROTECTED_ROOT_ARTIFACTS` (:12-19), `CommandRequest` (:66-70), `LOCKFILE_COMMANDS` (:663-680), `haltedFileResults` (:684-697), `runWithRetry` (:735-760), `applyResolutionPlan` (:783-792).
- `.claude/skills/admin-fetchmerge/test/run-fixtures.ts` — halted-evidence fixture (~:360-380), apply/retry/terminal/launch fixtures (~:420-540), e2e repo fixture (~:560-760). Copy the existing stub-PATH pattern at ~:640 (terminalApply) for the failing-bun fixture.
- `.claude/docs/architecture.md` (:38-45), `.claude/docs/commands.md` (:72).
- `~/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- `run-root-artifact-merge.ts`: delete the `package-lock.json` entry from `PROTECTED_ROOT_ARTIFACTS`; delete the npm entry from `LOCKFILE_COMMANDS`; narrow `CommandRequest` to `{ file: "bun.lock"; command: "bun"; args: readonly string[] }`. No other connector changes — `runWithRetry`, `applyResolutionPlan`, `appliedResult`, `haltedFileResults` keep their contracts and now produce five `FileResult` entries.
- `package-lock.json`: `git rm package-lock.json`.
- `run-fixtures.ts` updates:
  - Every `files.length === 6` → `=== 5` (halted-evidence ~:361, terminalError ~:490, terminalApply ~:660).
  - Halted-evidence lockfile assertion (~:366-370): only `bun.lock` halted.
  - Apply fixture (~:430-450): `requested` has exactly 1 command (the bun argv); remove the npm argv assertion; `regenerated` count 2 → 1.
  - Retry fixture (~:455-470): one command total → `retryCalls === 2`, one warning; drop the third result entry.
  - Terminal fixture (~:472-500): bun fails twice → `terminalCalls === 2`, `bun.lock` halted, `files.length === 5`.
  - Launch-failure fixture (~:502-540): unchanged except any `files.length` → 5.
  - E2E fixture: remove `npm install` exec (~:593) and the `package-lock.json` regeneration assertion (~:709).
  - New failing-bun fixture: create a stub dir with an executable `bun` script (`#!/bin/sh\nexit 1`) and a symlink to the real `git`; spawn the connector with `PATH` = stub dir + `dirname(realGit)` + real `PATH` (spawn needs to resolve `bun`/`git`); run it against existing committed refs (e.g. `stableLocal`/`sourceSecond` — the connector only reads refs, no merge needed); assert non-zero exit, `LockfileCommandError` in stderr evidence, `bun.lock` `halted` in `result.files`, HEAD unchanged.
  - New clean-commit fixture: after the second merge commit (~:730), or a new upstream commit changing only `package.json`/`tsconfig.*`, assert `git diff --name-only HEAD^ HEAD` is non-empty and every path is in the five-artifact set.
- `.claude/docs/architecture.md`: remove `- \`package-lock.json\`` (:42).
- `.claude/docs/commands.md` :72: "six protected root artifacts" → "five protected root artifacts".

## 5. Do-not, reasons and exceptions

- Do not add connector rollback or preserve-and-warn: locked design forecloses both. Exception: revised brief from B.
- Do not touch `runWithRetry`/`applyResolutionPlan` contracts: design keeps them verbatim. Exception: revised brief.
- Do not edit `dev-build-astro`, `admin-apply-framework-update`, or anything under `issues/` in the worktree: out of scope. Exception: revised brief.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from B authorizing that change.

## 6. Ordered steps

1. `run-root-artifact-merge.ts` edits (criteria 1-2). Run `bun run test:fetchmerge-root-artifacts` — expect red on stale assertions.
2. `git rm package-lock.json` (criterion 3).
3. `run-fixtures.ts` mechanical updates + two new fixtures (criterion 4). Run the fixture runner until green.
4. `architecture.md` + `commands.md` edits (criterion 5) — do before step 3 finishes since the runner asserts the architecture list.
5. Final `bun run test:fetchmerge-root-artifacts` green + grep criterion 6.

Advisory size: ~4 files, under 30 turns.

## 7. Commands

- `bun run test:fetchmerge-root-artifacts`
- `AKROGON_BASE=e83d6a7a3b5254ae4724f999edb124c6690ee545` then `bun run hooks:parity && bun run contracts:verify`

## 8. Done-when, evidence and report

All criteria verified with pasted command output; fixture runner output line is the artifact.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
