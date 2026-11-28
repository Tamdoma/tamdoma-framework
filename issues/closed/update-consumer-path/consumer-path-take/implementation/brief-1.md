# Sub-brief 1: stdout-free failure paths in the release handoff and bun install

## 1. Goal

Repair F1 and F2 from `review-B.md` (proven product bugs against stream decision 3a: every failure line goes once to stderr; stdout carries exit-0 output only). Both reproduction tests are already committed red at `5b1dfe049b`; this unit makes them green with the smallest correct product change.

- F1: `runReleaseRunner` in `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` writes the banner `Running the release updater from <sha>.` to stdout before the child runs, so a delegated exit 1 or 2 has non-empty stdout.
- F2: `runInstall` spawns `bun install --frozen-lockfile` with `stdio: "inherit"`, so bun's banner and progress text land on stdout on failure (and stay there on success).

## 2. Numbered acceptance criteria

1. `bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` exits 0, printing all four `-ok` lines including the new `release-runner-streams-ok`. The new case runs the REAL delegated CLI: a release shipping a modified copy of the runner plus `root-files.ts`, child exit 2 (stop) and exit 1 (dirty refusal) through the parent, stdout empty in both, stderr carrying banner + stop text / refusal line exactly once.
2. `bun .claude/skills/admin-factory-update/test/install.fixtures.ts` exits 0, printing all three `-ok` lines. The `install-failure-ok` case now asserts `result.stdout === ""` on the failed-install exit 1.
3. Exit-0 output is unchanged: `--check` previews, stop-free `Updated to ...` and `Already at ...` lines stay on stdout; a successful install may still pass bun's stdout through (do not drop it — out of scope).

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` — `runReleaseRunner` (around line 786–828), `runInstall` (around line 733–750), `failBoth`, `outLine`.
- `.claude/skills/admin-factory-update/test/release-runner.fixtures.ts` and `install.fixtures.ts` — the red reproductions (do not edit).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

One file, `.claude/skills/admin-factory-update/scripts/run-factory-update.ts`:

1. In `runReleaseRunner`: write the banner with `process.stderr.write(banner + NL)` instead of `outLine(...)`. Pipe the child's stdout and stderr instead of `stdio: "inherit"`, pass `encoding: "utf8"` and `maxBuffer` of at least 64 MB; after the child exits, write its captured stderr to `process.stderr` always, and write its captured stdout to `process.stdout` only when `child.status === 0`. Keep the guard env var, argument forwarding (`process.argv.slice(2)`), exit-status propagation, temp-dir cleanup and the `child.error` `failBoth` path exactly as they are. Rationale for dropping child stdout on non-zero exits: an older-generation child writes its failure text to BOTH streams; forwarding that stdout would duplicate failure text and break the empty-stdout contract — the drop is the rollout boundary the review named.
2. In `runInstall`: replace `stdio: "inherit"` with piped stdout and stderr (`encoding: "utf8"`, `maxBuffer` at least 64 MB). On success (`status === 0`): re-emit the captured stdout to `process.stdout` and the captured stderr to `process.stderr` — the success surface must not change. On failure: write BOTH captured streams to `process.stderr` before the existing `failBoth` lines, so no bun text is lost and nothing lands on stdout. Keep the `result.error` spawn-failure branch, the `rmSync` cleanup of `node_modules` and both `failBoth` messages exactly as they are.

The worker commits exactly one commit containing both repairs. Owned paths: `.claude/skills/admin-factory-update/scripts/run-factory-update.ts` only. Creation commit: `5b1dfe049b` (the worktree HEAD). No other unit exists.

## 5. Do-not, reasons and exceptions

- Do NOT edit any test file: the reproduction tests are locked; a test that stays red once the product is correct is a mismatch returned to A with evidence. Exception: none.
- Do NOT change exit-0 stdout behavior beyond what is listed: dropping bun's success-path stdout or moving other `outLine` calls is out of scope. Exception: none.
- Do NOT change `failBoth`, `outLine`, `printStop`, the top-level catch or `planUpdate` — they are correct as reviewed. Exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash and a pop can lift a sibling's edit. To check behaviour on the base, use a second worktree of the base. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 5b1dfe049b` and make the unit's one commit, so the cherry-pick carries all the work.
- Run commands unattended: write no command that waits on a human, no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time. Re-express a harness denial inside the same grant and identity (a simpler single command, the configured runner, your own read or edit tool), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. Name no env file path on a command line; a needed undeclared value is a mismatch. No human answers a seat's command, and this rule reaches you only here; there is no exception.

## 6. Ordered steps

1. Read the runner sections listed; confirm the line numbers shifted or not.
2. Apply the `runReleaseRunner` repair; run `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts` — expect exit 0 (before this repair the streams case fails with `delegated stop: non-empty stdout`).
3. Apply the `runInstall` repair; run `timeout 400 bun .claude/skills/admin-factory-update/test/install.fixtures.ts` — expect exit 0 (before this repair the failure case fails with `failed install: non-empty stdout`).
4. Run `timeout 110 bun run skills:typecheck` at the worktree root — expect exit 0.
5. Commit both repairs in ONE commit on the worktree's detached HEAD: message `fix(factory-update): keep failure paths off stdout in handoff and install` with a body naming F1/F2 from review-B.md; no `Test-Change` trailer needed (no test file touched).

Advisory size: about 1 file, under 15 turns.

## 7. Commands

- `timeout 200 bun .claude/skills/admin-factory-update/test/release-runner.fixtures.ts`
- `timeout 400 bun .claude/skills/admin-factory-update/test/install.fixtures.ts`
- `timeout 110 bun run skills:typecheck` (at worktree root)

Run no other test command; the full suite and checks belong to A.

## 8. Done-when, evidence and report

Both fixtures exit 0 with all `-ok` lines, typecheck exit 0, one commit on the worktree HEAD. Keep command output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines; `akrogon log <path>` reads them back. Paste at most a short excerpt.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
