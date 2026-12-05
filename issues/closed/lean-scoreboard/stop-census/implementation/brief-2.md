# Brief 2: stop-census unit 2 — the release drop entry

## 1. Goal

Add `.claude/scoreboard` to `RELEASE_DROPS` in `.claude/skills/admin-factory-update/scripts/release-build.ts` so the census folder never ships to consumers. Plan decision: the criterion-6 line of `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-scoreboard/stop-census/plan.md` — read it first.

## 2. Numbered acceptance criteria

1. `.claude/scoreboard/release-drop.test.ts` (already committed) passes: a release built by the real `buildReleaseCommit` on a temporary clone holding a probe file under `.claude/scoreboard/` drops the probe and keeps `.claude/skills/admin-factory-update/scripts/release-build.ts`.
2. The existing release-build fixture suite still passes through the configured package scripts `bun run test:factory-update` and `bun run test:factory-update-proofs` (never `bun test` over the test directory — the harness proofs need the 30 s timeout the script supplies; a new drop entry must not break existing fixture expectations; if it does, that is evidence for a mismatch return, not a fixture edit).

You write and edit no test.

## 3. Read-first list

- `.claude/skills/admin-factory-update/scripts/release-build.ts` — the file you edit
- `.claude/scoreboard/release-drop.test.ts` — your contract
- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — how RELEASE_DROPS is consumed (`publishFixtureRelease` appends RESERVED_PATHS)
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

One array entry: add `".claude/scoreboard"` to the `RELEASE_DROPS` readonly array in `release-build.ts`, consistent with the existing entries' style (double quotes, one line or the array's existing formatting). `git rm --cached --ignore-unmatch` already handles absent paths, so consumers without the folder are unaffected.

Nothing else. No other file.

## 5. Do-not, reasons and exceptions

- Do not write, edit or delete any test or fixture: a red existing fixture after your change is a mismatch returned to A with the failing output. Reason: tests are locked after planning; exception: a revised brief from A.
- Do not touch `.claude/scoreboard/` — that is unit 1. Reason: disjoint ownership; exception: none.
- Return a mismatch with evidence to the plan author instead of changing scope; the exception is a revised brief from A authorizing that change.
- Never run any `git stash` subcommand, because every worktree of a repo shares one stash; to set work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- You run commands unattended: no command that waits on a human, no poll or sleep loop — run a slow command once in the foreground with the timeout above its expected run time; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; a value you need that is not declared is a mismatch. No human answers a seat's command; there is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`): stop a run with `akrogon stop-run <run-id>` or report it stuck.

## 6. Ordered steps

1. Read the test and `release-build.ts`.
2. Make the one-line edit.
3. Run the commands in §7.
4. One commit on top of the creation commit. Return the report.

Advisory size: 1 file, under 8 turns.

## 7. Commands

- `bun test --isolate ./.claude/scoreboard/release-drop.test.ts` — must pass (note: sibling file `stop-census.test.ts` is unit 1's and will still be red; do not run or fix it).
- `bun run test:factory-update` and `bun run test:factory-update-proofs` — both must pass; they are slow (fixture harness, live-tree clones), run each once in the foreground with a timeout of 1800 s. Never substitute `bun test` over the test directory.

Keep output of both final runs through `akrogon run-check --name stop-census-u2-release -- <cmd>` and cite the printed `check <label>: <exit> <path>` lines.

## 8. Done-when, evidence and report

Both commands green; one commit containing exactly the one-line change. Fill in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
