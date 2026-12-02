# Sub-brief 4: fixture-install exit-handler comment (unit U4)

## 1. Goal

Implement plan decision D4 (criterion 5): correct the comment above `process.on('exit', dispose)` in `.claude/skills/_shared/libraries/fixture-install/index.mjs` so it states the handler's real scope: it runs under node and plain `bun` callers, and never runs under `bun test` (the runner exits natively without firing exit handlers — that is the root cause of #987, which this leaf's sibling units fix at the call sites).

## 2. Numbered acceptance criteria

1. The comment states plainly: the handler runs for node and plain-`bun` callers (scripts, Playwright), and never under `bun test`. The current comment only says "Module-scope throws in callers can exit before any afterAll hook is registered, so the fresh root also cleans itself up at process exit" — true as far as it goes but silent on the scope that matters.
2. The code changes not one byte — comment only.
3. Keep it short: two to four lines replacing the existing two-line comment.

There is no test for this criterion: it is read by the reviewing seat (locked design). You write and edit no test.

## 3. Read-first list

- `.claude/skills/_shared/libraries/fixture-install/index.mjs` — the only file.
- `.claude/skills/dev-build-astro/test/emdash-kit/fixture-dispose.test.ts` — lines 1-12 document the same fact from the consumer side; your wording should agree with it.
- `<skill folder>/ponytail.md`.

## 4. Change list and needed interfaces

Owns exactly one file: `.claude/skills/_shared/libraries/fixture-install/index.mjs`, comment lines above `process.on('exit', dispose)`. Nothing else.

Creation commit: 376170fbed7554de5e1f46197579158ffe4d17e6 No chunks must land first.

## 5. Do-not, reasons and exceptions

- Do NOT edit any code — comment only. Exception: none.
- Do NOT edit any other file. Exception: none.
- Do NOT run `git stash` in any form — shared stash across worktrees. To set work aside: WIP commit, then before returning `git reset --soft 376170fbed7554de5e1f46197579158ffe4d17e6` and make the single returned commit.
- You run commands unattended: nothing interactive, no poll/sleep loops, harness denials re-expressed inside the same grant; if impossible, mismatch with the denial verbatim. No exception.
- Never stop a process by command-line pattern; use `akrogon stop-run <run-id>`.

Restated: any deviation returns as a mismatch with evidence; the only exception is a revised brief from A.

## 6. Ordered steps

1. Read the library file.
2. Replace the comment.
3. Sanity check: `git diff` shows only comment lines changed.
4. Commit once.

Advisory size: 1 file, under 4 turns.

## 7. Commands

None — comment-only change. Do not run test suites.

## 8. Done-when, evidence and report

Done when: the comment states the scope exactly, the diff is comment-only, one commit exists. Paste the final comment text and the commit id.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
