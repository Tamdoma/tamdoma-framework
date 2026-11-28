# Worker brief 1 — runner and drop-list (U1)

Worktree: `/home/ivan/.akrogon/worktrees/framework/framework-history-fixtures-u1` (detached at commit `9ca47811ddb41b2d87b50bd854422d3f1ae7a8bf`).

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Implement plan decisions D2 and D3 of leaf `framework-history-fixtures`: the fixture runner `run-fixtures.ts` gains a `framework-history/` subfolder glob with an uncounted folder-absence SKIP line, and `release-build.ts` `RELEASE_DROPS` gains the folder so releases stop shipping it. The seven fixture files are being moved into that folder by a sibling unit (U2) — you do not move any file.

## 2. Numbered acceptance criteria

1. `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` passes all 7 cases. Two of them were committed red at planning and must now pass: `an absent framework-history folder prints one SKIP line not counted in the summary` and `a present framework-history folder's fixtures run after the top-level files, named folder-relative`. These tests are locked — never edit them. A red test means your code is wrong, not the test.
2. `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts` is exactly `["issues", ".github/workflows/release-branch.yml", ".claude/skills/admin-factory-update/test/framework-history"]` — no trailing slash. `NOOP_LINE` and everything else in the file unchanged.
3. `bun run skills:typecheck` exits 0 (it typechecks `release-build.ts`).
4. The deliberate-break demonstration of section 6 step 4 is done and its evidence pasted in the report.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/run-fixtures.ts` — the file you edit. Hard constraint (locked design): it must stay import-free of repo modules — it may import node builtins only, because `run-fixtures-proof.test.ts` copies it verbatim into scratch dirs and runs it there. Do not add any repo-relative import.
- `.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — the exact expected behavior, do not edit. Read the two new cases at lines ~159-186 first; they are the specification.
- `.claude/skills/admin-factory-update/scripts/release-build.ts` — one-line `RELEASE_DROPS` change.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

You own exactly these paths, no others:

- `.claude/skills/admin-factory-update/test/run-fixtures.ts`
- `.claude/skills/admin-factory-update/scripts/release-build.ts`

Prerequisites: none (independent wave unit). Shared test resource: none. Worker worktree creation commit: `9ca47811ddb41b2d87b50bd854422d3f1ae7a8bf` — your commit goes on top of it.

Required behavior of the edited runner (the design's locked wording, test-enforced):

- It runs `test/*.fixtures.ts` (sorted) exactly as today, then — when `test/framework-history/` exists — that folder's `*.fixtures.ts` (sorted) after them.
- Display names are the path relative to `test/`: `framework-history/<file>` for folder fixtures, bare `<file>` for top-level. Same names on PASS/FAIL/SKIP lines and in the trailing `N fixture file(s) failed:` line.
- When the folder is absent it prints exactly one line `SKIP framework-history: folder absent` at the position the folder's entries would occupy (after the last top-level fixture, before the summary). The line is a plain print: it never enters `skips`, never affects the exit code, never appears in the summary counts. An existing-but-empty folder prints nothing. Import each fixture by absolute path as today (`path.join(dir, file)` becomes join of the folder path for folder files — mind that `fileURLToPath`/import URL construction must use the real location, while the display name is the folder-relative label).

## 5. Do-not, reasons and exceptions

- Do not edit any test file (`*.test.ts`) — a red or wrong planned test is a mismatch you return to A with evidence, never a test fix. Exception: none.
- Do not add repo-module imports to `run-fixtures.ts` — the proof copies it alone into scratch; any repo import breaks the copy. Exception: none, this is a locked design line.
- Do not move, rename or create any fixture file — U2 owns the move in a parallel worktree; touching the same paths forks the rename. Exception: none.
- Do not change the summary format (`N passed, N skipped, N failed`), the log path, the sweep logic, or the `FixtureSkip` name handling — pre-existing exact-summary tests lock them. Exception: none.
- Do not run any `git stash` subcommand — every worktree of the repo shares one stash. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 9ca47811ddb41b2d87b50bd854422d3f1ae7a8bf` and make the unit's one returned commit, so the cherry-pick carries all the work.
- Do not stop any process by command-line pattern (`pkill -f` and the like) — the pattern matches other leaves' runs on this host. If a run of yours is stuck use `akrogon stop-run <run-id>` with the id the `run` line printed, or report it stuck.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.

Restated: tests are locked, the runner stays import-free, the move belongs elsewhere, pre-existing output formats are locked, no stash, no pattern kills; deviations need a mismatch return or a revised brief.

## 6. Ordered steps

1. Read the two new test cases in `run-fixtures-proof.test.ts` (lines ~159-186) and the current runner. Edit `run-fixtures.ts` to the section-4 behavior. Keep the diff small — the existing structure already loops files; generalize it to a list of `{ rel, abs }` entries built from the top-level glob plus the folder glob or absence line.
2. Run `akrogon run-check --name u1-run-fixtures-proof -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — expect 7 pass. Iterate until green.
3. Edit `release-build.ts` `RELEASE_DROPS`. Run `akrogon run-check --name u1-skills-typecheck -- bun run skills:typecheck` — expect exit 0. (Dependencies are pre-installed in your worktree; if `bun` complains about missing packages run `bun install --frozen-lockfile --backend=copyfile` once first.)
4. Deliberate break (plan D8): temporarily edit your implemented runner so the folder SKIP line is counted in the summary (push it into `skips` — i.e. the summary prints `1 passed, 1 skipped, 0 failed` for a scratch with one passing top-level fixture and no folder). Run `akrogon run-check --name u1-deliberate-break -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` — expect exit 1 with the absent-folder case failing its `"1 passed, 0 skipped, 0 failed"` expectation. Paste the exact failing expectation output into your report, then revert the break (the file returns to correct form) and confirm with one more run of step 2's command that everything is green again. The break never enters your commit.
5. Commit both file changes as one commit on top of the creation commit. Message suggestion: `feat(factory-update): glob framework-history fixtures and drop the folder from releases`. Neither owned file is a test file, so no `Test-Change` trailer is needed.

Advisory size: 2 files, under 20 turns.

## 7. Commands

- `bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/run-fixtures-proof.test.ts` (targeted, run through `akrogon run-check`)
- `bun run skills:typecheck` (through `akrogon run-check`)

Nothing else — no `akrogon verify`, no full suite; A runs criterion proofs and checks.

## 8. Done-when, evidence and report

Done when both files implement sections 2-4, both commands are green, the deliberate-break red output is captured, and your commit sits on top of `9ca47811ddb41b2d87b50bd854422d3f1ae7a8bf`. Report the commit hash, paste the `check <label>: <exit> <path>` lines of each run-check, the deliberate-break failing output excerpt, and confirm the break was reverted and the final state is green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
