# Repair brief 5 — F2: predeploy-dilutor-swap network_id one-segment refusal

## 1. Goal

Repair review Fix F2 / review-A Fix 2: the leaf declares `bun .claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts <args>` as a worker command, but the script passes its `network_id` argument unvalidated into `join`-composed spec paths (`networkControlRoot` in `.claude/workspaces/seo/satellite-network/lib/network-paths.ts`), so a `network_id` with `..` or `/` segments reaches outside the consumer repo before any validation — reading and writing another client network's ledger. The reproduction test is already committed red on the lane (commit `1e4d7f190c`); your repair turns it green without weakening it. The repair mirrors the `site_id` rule in `.claude/skills/arch-discover-providers/scripts/build-pools.ts` (`validateConfig`): refuse a `network_id` that is not exactly one path segment — contains `/` or `\`, or equals `.` or `..` — before any read, printing `HALT: INPUT_PATH_REFUSED: network_id is not one path segment: <value>` (the exact wording the reproduction test asserts is the substring `network_id is not one path segment` plus the offending value) to stderr, exit non-zero.

## 2. Numbered acceptance criteria

1. In `predeploy-dilutor-swap.ts` `main`, the `network_id` argument is validated as one path segment immediately after the usage check, before `loadSwapContext` or any other file access.
2. The reproduction test added at commit `1e4d7f190c` in `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` ('check.fix F2: a network_id that is not one path segment is refused before any read, naming the value') passes — including its control: a one-segment `network_id` produces no such refusal.
3. Every pre-existing test in `predeploy-dilutor-swap.test.ts` passes unchanged (51 tests total in the file after the repair: 50 old + 1 new).

## 3. Read-first list

- `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts` — `main` and the usage check at the top.
- `.claude/skills/arch-discover-providers/scripts/build-pools.ts` — the `site_id` one-segment refusal in `validateConfig` (the pattern to mirror).
- `.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — the reproduction test, already committed; read the exact assertions.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns exactly one file: `.claude/skills/write-satellite-content/scripts/predeploy-dilutor-swap.ts`.
- Expected repair size: a few lines in `main`. Do not touch `network-paths.ts` or any shared library — the boundary repair belongs in the declared script the worker invokes, and other library callers are outside this leaf's scope.
- The worker worktree is created at the lane's committed HEAD (which already carries the red reproduction test); A fills in the exact commit at launch.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. The reproduction test is the contract; a test you believe is wrong returns as a mismatch to A, never a test fix. Reason: tests are locked outside this leaf's red-first reproductions. Exception: none.
- Do not validate the `failed_url` argument (it is matched against recorded URLs, never fetched or composed into a path) and do not change any other behavior of the script. Reason: scope is the network_id traversal defect only. Exception: a revised brief from A.
- Return a mismatch with evidence instead of changing scope or an interface; the exception is a revised brief from A authorizing that change.
- Standing exclusion: never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit; to check behaviour on the base use a second worktree of the base instead. The replacement for setting work aside: commit it as a WIP commit and, before returning, `git reset --soft <creation commit>` and make the unit's returned commit once, so A's cherry-pick carries all the work.
- Standing exclusion: run commands unattended — no command that waits on a human; no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn; re-express a harness denial inside the same grant and identity, never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim; name no env file path on a command line, and a value you need that is not declared is a mismatch, not a formulation to work around. Reason: no human answers a seat's command. There is no exception.
- Never stop a process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`); stop a run with `akrogon stop-run <run-id>`.

## 6. Ordered steps

1. Read the script's `main`, the build-pools `site_id` pattern and the reproduction test.
2. Run the reproduction test once to see it red in your worktree.
3. Repair `main` minimally.
4. Run the full file's tests; expect 51 pass / 0 fail.
5. Report per section 8.

Advisory size: 1 file, under 6 turns.

## 7. Commands

Targeted: `akrogon run-check --name u5-predeploy-swap -- bun test --isolate ./.claude/skills/write-satellite-content/test/predeploy-dilutor-swap.test.ts` — run it red-first (before your edit) and green after.

## 8. Done-when, evidence and report

`main` refuses a non-one-segment `network_id` before any read, the full predeploy-dilutor-swap file passes 51/51 under the named run-check command, citing the `check <label>: <exit> <path>` line. Your commit message carries no `Test-Change:` trailer (you change no test file) and explains the repair in one line. One commit on top of the creation commit.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
