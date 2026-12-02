# Worker brief R2 — revert the fill-local entry-ids placeholder (check.fix F3)

## 1. Task

Restore `.claude/skills/dev-build-emdash/scripts/fill-local.ts` to exactly its content at leaf base `65252910b1401ad454748848f19d08976e62110c`, reverting the entry-ids compile placeholder added in `261cebc851`. The exact operation: `git show 65252910b1401ad454748848f19d08976e62110c:.claude/skills/dev-build-emdash/scripts/fill-local.ts > .claude/skills/dev-build-emdash/scripts/fill-local.ts` — then confirm `git diff` shows only that file changed.

Background: review-B F3 ruled the placeholder out of the leaf's owned surfaces (design: a collision needing a product change stops the leaf and is reported; the defect theory is being filed through the door separately by A — not your job). The lane's green proof is A's problem after landing, not yours.

## 2. Owned paths

- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` — the only file you edit.

## 3. Read first

- The diff being reverted: `git show 261cebc851 -- .claude/skills/dev-build-emdash/scripts/fill-local.ts` in the leaf worktree history (your worktree HEAD descends from it).
- review-B.md F3 in `/home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/review-B.md`.

## 4. Constraints

- Byte-exact revert to the base version; no other edit in any file.
- No git stash. One returned commit. No test edits.

## 5. Verify (targeted, via akrogon run-check)

After `bun install --frozen-lockfile --backend=copyfile`:

`akrogon run-check --name r2-fill-local -- bun test --isolate --timeout=600000 ./.claude/skills/dev-build-emdash/test/fill-local.test.ts`

Green (this file was green on base and the placeholder never changed its behavior — this is the unchanged proof accepting the revert). Cite the printed `check r2-fill-local: <exit> <path>` line. If red, return the output as a mismatch — do not edit the test and do not re-add the placeholder.

## 6. Report

Fill section 8: confirmation of byte-exact revert (`git diff` empty vs base for the file), check line, commit id.

## 7. Commit

One commit, message citing review-B F3. No Test-Change trailer (no test file touched).

## 8. Worker report (fill before returning)

- Byte-exact revert confirmed: `git diff 65252910b1401ad454748848f19d08976e62110c HEAD -- .claude/skills/dev-build-emdash/scripts/fill-local.ts` is empty, and that file is the only change in the returned commit (11 deletions, the entry-ids placeholder added in `261cebc851`). No other file touched, no stash, no test edits.
- Check line: `check r2-fill-local: 0 /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane/implementation/check-r2-fill-local-1796178160235-3852218.log` — 5 pass, 0 fail, 98 expect() calls, 82s. Note: `akrogon run-check` needed `--leaf /home/ivan/Work/infra/tamdoma/framework/issues/open/emdash-suite-truth/emdash-directory-lane` because this worktree (`emdash-directory-lane-r2`) is not the leaf's registered worktree path.
- Commit: `5c5029be82` — "fix(emdash-directory-lane): revert the fill-local entry-ids compile placeholder", citing review-B F3, no Test-Change trailer.
