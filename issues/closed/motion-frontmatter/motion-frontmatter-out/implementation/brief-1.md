# Brief 1: compiler-accurate astro frontmatter boundary scan

Worktree: `/home/ivan/.akrogon/worktrees/framework/motion-frontmatter-out-u1` (created detached at leaf commit `25f7df7ce0`). Work only inside that worktree.

## 1. Goal

Make the motion-vocabulary frontmatter boundary scan match what the real Astro compiler treats as frontmatter, repairing review-A Fix 1 and review-B F1 of leaf `motion-frontmatter-out`. Plan decision IDs: D1, D2 unchanged in intent (astro-only skip, exact offsets); this brief refines the matcher D1 specified because that matcher is wrong for compiler-accepted inputs.

## 2. Numbered acceptance criteria

1. `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` exits 0 in your worktree — all 82 corpus cases pass, including the five red-first reproductions now failing: `astro-empty-frontmatter-template-dashes`, `astro-fence-blank-prefix`, `astro-fence-bom-prefix`, `astro-fence-inline-open`, `astro-fence-inline-close`. The rest must stay green: no existing expectation may change.
2. `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` exits 0 (`motion-coverage: ok`), same for `frontmatter-empty`.
3. Boundary semantics, all verified by the corpus cases above plus your own probing:
   - Leading trivia (whitespace, blank lines, BOM `\uFEFF`, line and block comments) before the opening fence is part of the frontmatter region; the opening fence is the first `---` after that trivia.
   - Code may appear on the same line as either fence (`--- const x = 1;\n---` and `---\nconst x = 1; ---` both form complete frontmatter).
   - The closing fence is the first `---` that appears outside any string literal, template literal (including everything inside `${...}` interpolations, nesting included), or comment while scanning the frontmatter content. `const s = '---'` and `// ---` inside frontmatter do not close it; `a---b` in plain code does (that is what the real compiler does — verified in review evidence).
   - If the scan reaches end of file without a close — including inside an unterminated string, template literal or comment — the file has no frontmatter and the whole content is scanned (pre-existing behavior for unterminated frontmatter).
   - Empty frontmatter closes at the true first close: `---\n---\n<template>` scans the template even when the template itself contains a bare `---` line.
   - CRLF line endings keep working (they already do).
   - Offsets of template findings still count from the file start (the `scanStart` rebase in `embeddedRecord` stays).
   - The skip applies to kind `astro` only; `html` inputs never skip.
4. No new dependency. Do not use `@astrojs/compiler-rs` — it is a transitive-only package here, ESM-only with a 7 MB native binding, and this library is CommonJS.

## 3. Read-first list

- `.claude/skills/_shared/libraries/motion-vocabulary/index.js` — the product file, `extractMarkupSourceRecords` at line 86.
- `.claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` — the runner that proves criteria 1.
- `.claude/skills/_shared/libraries/motion-vocabulary/fixtures/corpus.json` — the cases; read the five reproduction entries, do not edit the file.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Own exactly one product file: `.claude/skills/_shared/libraries/motion-vocabulary/index.js`. You write and edit no test file (corpus.json, verify-fixtures.ts, fixtures) — those are red-first reproductions committed by A and must turn green through your product change alone.
- The natural shape: replace the regex `/^---\s*\r?\n(?:[\s\S]*?\r?\n)?---/` and its single match with a small scanning function that walks characters from position 0: skip trivia (whitespace including `\uFEFF`, `//` comments to end of line, `/* */` comments); require `---`; then scan the content tracking string/template/comment state until the first free-standing `---`. `scanStart` becomes the offset just past that closing `---`. When no opening fence or no closing fence is found, `scanStart` is 0 (scan everything).
- Suggested skip logic in the content scan: single- and double-quoted strings end at their unescaped quote; backtick template literals end at their unescaped backtick except `${` opens a nested code region that ends at its matching `}` (code regions nest: braces inside interpolations count, and template literals inside interpolations nest again); `//` comments end at newline; `/* */` comments end at `*/`. A `/` is a regex literal when the last significant non-whitespace character before it is not `)`, `]`, `}`, not alphanumeric/`_`/`$`, or when the alphanumeric run immediately before it is one of `return typeof instanceof in of new delete void throw case do else yield await`; otherwise it is division. Regex character classes `[...]` inside a regex literal must not end it early. Any of these constructs left unterminated at EOF means no closing fence exists. Keep the function compact; correctness on the reproduction cases and existing corpus matters more than completeness for exotic JavaScript.
- `extractMarkupSourceRecords`'s other logic (parseHtml validation, element scan, inline-style scan, rebase) is unchanged.
- Chunks that must land first: none. Shared test resources: none. Worktree creation commit: `25f7df7ce0`.

## 5. Do-not, reasons and exceptions

- Do not edit corpus.json, verify-fixtures.ts, any fixture, or any file outside `index.js` — the reproduction tests belong to A; a test that stays red once your code is correct is a mismatch returned to A, never a test fix in your worktree.
- Do not change any interface: `extractMarkupSourceRecords` keeps its signature and the module exports stay identical.
- Do not weaken the skip: the whole point is that frontmatter content never produces records and the template is scanned exactly once.
- Do not add dependencies or use compiler-rs (section 2, criterion 4).
- Never run any `git stash` subcommand: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To set work aside, commit it as a WIP commit and before returning run `git reset --soft 25f7df7ce0` and make the unit's returned commit once, so A's cherry-pick of that one commit carries all the work. To check base behavior use a second worktree of the base.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. Re-express a harness denial of a command inside the same grant and identity (a simpler single command or your own read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Name no env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers a seat's command, no exception.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. `cd /home/ivan/.akrogon/worktrees/framework/motion-frontmatter-out-u1 && flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` — the worktree has no node_modules (copyfile backend, needed once).
2. Run `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` and confirm exactly the five reproduction failures (plus nothing else) are red.
3. Read `extractMarkupSourceRecords` and write the scanning implementation in `index.js`.
4. Iterate until criteria 1 and 2 pass, probing tricky inputs yourself with `node -e` against your edited index.js (e.g. `const s = '---'` inside frontmatter must not close it, `a---b` must close it, unterminated string means no frontmatter).
5. Also sanity-check the existing CLI fixtures: `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/pass` stays exit 0 and `fail` stays exit 1.
6. Commit the unit once on the detached HEAD: `fix(motion-vocabulary): scan astro frontmatter boundaries the way the compiler lexes them` (message content your choice), no Test-Change trailer needed because you change no test-matched path. Return the commit ID.

Advisory size: 1 file, under 25 turns.

## 7. Commands

- `bun .claude/skills/_shared/libraries/motion-vocabulary/scripts/verify-fixtures.ts` (from your worktree root) — must exit 0.
- `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-driver` — exit 0.
- `node .claude/skills/dev-build-astro/scripts/verify-motion-coverage.js .claude/skills/dev-build-astro/scripts/fixtures/motion-coverage/frontmatter-empty` — exit 0.

Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line; `akrogon log <path>` reads a cited log back.

## 8. Done-when, evidence and report

All three section-7 commands exit 0 in your worktree with no other case broken, the commit exists on the detached HEAD, and your return fills these four lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
