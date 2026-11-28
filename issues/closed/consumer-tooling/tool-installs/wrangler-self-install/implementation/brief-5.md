# Sub-brief U5: F4 repair in the pages wrangler runner

Worktree: `/home/ivan/.akrogon/worktrees/framework/wrangler-self-install-u5` (created at leaf HEAD `12f9d6d8d`, detached). One Fix: F4 from `review-B.md`.

## 1. Goal

When `bun install` fails and the post-install `rmSync` cleanup also fails, the installer's result must preserve Bun's captured stdout/stderr and append the removal error — today the second catch returns only the rm error.

## 2. Acceptance criteria

- In `installWranglerTool` (`wrangler-runner.ts`), the second `rmSync` catch returns `{ exitCode: 1, output: (result.stdout ?? "") + (result.stderr ?? "") + <cleanup error message> }` — Bun's captured output first, then the rmSync error text. `exitCode` stays `result.status ?? 1` (the Bun exit) — adjust only so the result reflects failure; simplest is keeping `1` or the captured status.
- The first `rmSync` catch (pre-Bun) is unchanged: it returns its own error text only, since no Bun output exists yet.
- No other arm, halt, or file changes. All 84 committed tests pass.

## 3. Read-first list

- `.claude/skills/dev-cf-pages-deploy/scripts/libraries/wrangler-runner.ts` (~lines 110–125) — the file you edit.
- `.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts` — the committed F4 case ("a failed install whose cleanup also fails…") asserts the halt message contains `postinstall script` (Bun's output) and `node_modules` (the rm error).
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

One file: `wrangler-runner.ts`. Base: `12f9d6d8d` (reproduction test committed red). Owned paths: `wrangler-runner.ts` only. Worktree creation commit: `12f9d6d8d`.

## 5. Do-not, reasons and exceptions

- Do not touch any test file — the reproduction is committed and correct; an unfixable red is a mismatch return.
- Do not change halt arms, the first rmSync catch, or any other file.
- Never `git stash`; commit WIP then `git reset --soft 12f9d6d8d` into one unit commit.
- Mismatch with evidence rather than scope change; the exception is a revised brief from A.

## 6. Ordered steps

1. `bun install --frozen-lockfile --backend=copyfile` in the worktree.
2. Edit the second rmSync catch per section 2.
3. Run the targeted command; 84 tests pass.
4. Commit the single-file change; no `Test-Change` trailer.

Advisory: 1 file, under 6 turns.

## 7. Commands

- `akrogon run-check --name u5-deploy-core -- bun test ./.claude/skills/dev-cf-pages-deploy/test/deploy-core.test.ts`

## 8. Done-when, evidence and report

Section-2 criteria met; `u5-deploy-core` exits 0; one commit on detached HEAD touching only `wrangler-runner.ts`. Cite the `check u5-deploy-core: <exit> <path>` line.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
