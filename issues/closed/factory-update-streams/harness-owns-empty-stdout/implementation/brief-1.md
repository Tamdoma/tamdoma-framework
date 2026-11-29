# Worker brief U1: harness empty-stdout check

## 1. Goal

Add the stream-contract check inside `spawnRunner` of `.claude/skills/admin-factory-update/test/fixture-harness.ts` (plan D1). After this unit, any runner run through `spawnRunner` that exits non-zero with bytes on stdout throws instead of returning the result. Plan decisions D1, D2.

## 2. Numbered acceptance criteria

1. `spawnRunner` throws an `Error` when the run's exit code is non-zero AND `stdout !== ""`. The message names the run: it contains the script path and a slice of the captured stdout. Suggested shape, match the file's existing error style: `"runner <script> wrote stdout on non-zero exit (<code>): " + stdout.slice(0, 500)`.
2. A silent non-zero run (empty stdout) returns its result untouched — no throw.
3. An exit-0 run with stdout output returns its result untouched — stdout is exit-0 output by contract, never a violation.
4. The throw placement: after the existing `result.error` spawn-failure throw, before the return. Compute nothing extra; the check reads the values the function already assembles. One clean way: build the returned object as today, then check it and throw or return.
5. The already-committed tests in `fixture-harness-proof.test.ts` group "spawnRunner empty-stdout contract" go green; the rest of the proof file stays green.

The planned tests are in the leaf diff already; you write and edit NO test. A planned test that is wrong or red once your code is correct is a mismatch returned to A, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/fixture-harness.ts` — the spawnRunner function (around line 80), its RunResult type, existing throw style.
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — the committed tests (group "spawnRunner empty-stdout contract") that prove your change.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/admin-factory-update/test/fixture-harness.ts` only.
- `spawnRunner(script, cwd, args, opts?)` is already exported (done in the test commit). `runRunner` and `runRunnerWithGenesis` call it and inherit the check — you do not touch them.
- Signature unchanged. Do not change `RunResult`.
- No chunks must land first; no shared test resource; no consumed output.
- Worktree creation commit: `eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` — your worktree HEAD is exactly this; do not rebase or reset beyond the reset step in section 5.

## 5. Do-not, reasons and exceptions

- Do not edit `run-factory-update.ts`, `run-with-genesis.ts`, `spawnUpdater` in replay-consumer.ts, or any fixture file: the check lives in the harness only by locked design (the delegation boundary and older-generation runners write both streams deliberately). Exception: none — a need for it is a mismatch.
- Do not write or edit any test: planned tests are A's. Exception: none.
- Do not add the check for exit-0 runs: stdout is exit-0 output by contract. Exception: none.
- Do not use `git stash` in any form: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree of the base. To set work aside before returning: commit it as a WIP commit, then `git reset --soft eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` and make the unit's single returned commit once, so A's cherry-pick carries all the work in one commit.
- You run commands unattended: no command waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time, waited on inside your turn. A harness denial is a formulation problem: re-express the same operation (simpler single command, configured runner, read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. No env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers your commands and only this brief reaches you; there is no exception.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`): the pattern matches other leaves' runs and your own shell. A run you cannot stop with `akrogon stop-run <run-id>` is reported as stuck.
- Return a mismatch with evidence rather than changing scope or interfaces; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Install dependencies in your worktree: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'` (criterion: command exits 0).
2. Read `spawnRunner` in fixture-harness.ts and the committed contract tests in fixture-harness-proof.test.ts.
3. Add the throw inside `spawnRunner` per criterion 1-4.
4. Run the targeted test (section 7) — red/green evidence: the contract tests were red before your change, green after.
5. Optionally update the file's header comment if it describes the harness contract without mentioning the stream contract — one sentence at most, only if clearly stale.
6. Make one commit per section 5's reset rule if you accumulated WIP commits, otherwise commit directly. Fill the report in section 8.

Advisory size: about 1 file and under 6 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

- `akrogon run-check --name u1-harness-proof -- bun test --timeout=30000 --isolate ./.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — must exit 0 at the end. Cite the printed `check <label>: <exit> <path>` line in your report.
- Nothing else. You never run `akrogon verify` and never the full fixture suite.

## 8. Done-when, evidence and report

The proof test file passes whole, exit 0, with the three "spawnRunner empty-stdout contract" tests green. Paste the check citation line and the test summary lines (pass/fail counts). Command output you keep goes through `akrogon run-check` citing the `check <label>:` line; `akrogon log <path>` reads it back.

Your commit changes `.claude/skills/admin-factory-update/test/fixture-harness.ts`, which is matched by the test-files path rule: the commit message ends with a `Test-Change: .claude/skills/admin-factory-update/test/fixture-harness.ts leaf harness-owns-empty-stdout brief criterion 1: the harness owns the empty-stdout contract on non-zero runner runs, so the check moves into spawnRunner; no existing expectation changed` trailer in the final trailer block.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
