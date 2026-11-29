# Worker brief U2: delete the eight per-fixture empty-stdout copies

## 1. Goal

Delete the eight duplicated empty-stdout checks on runner results (plan D5, D7). The harness (fixed in parallel by another unit) owns the contract once inside `spawnRunner`; the per-fixture copies are redundant and the scan test already committed in `fixture-harness-proof.test.ts` fails while any copy remains.

## 2. Numbered acceptance criteria

1. Exactly these eight edits, nothing else:
   - `consumer-path.fixtures.ts` lines 48-50: inside `expectExactStderr`, delete the `if (run.stdout !== "") { throw ... }` block. The stderr equality check above it STAYS — the helper keeps its name and its stderr assertion.
   - `install.fixtures.ts` lines 152-154: delete the `if (result.stdout !== "") { throw ... }` block.
   - `install-scripts.fixtures.ts` lines 241-243: delete the `if (failed.stdout !== "") { throw ... }` block.
   - `release-runner.fixtures.ts`: delete all five blocks — lines 27-29 (`result.stdout`), 79-81 (`stopped.stdout`), 94-96 (`refused.stdout`), 148-150 (`stopped.stdout`), 165-167 (`refused.stdout`).
   - `root-check.fixtures.ts` lines 191-193: delete the `if (check.stdout !== "") { throw ... }` block.
2. Line numbers are planning-time references: verify each block before deleting — it must be a `stdout !== ""` throw immediately after a non-zero exit check on a run made through `runRunner` or `runRunnerWithGenesis`. If any block does not match that shape, do not guess: return a mismatch.
3. Every neighboring assertion stays: stderr content checks, exit-code checks, count assertions, `assertCommitDelta`, everything.
4. The scan test `no fixture file asserts empty stdout on a runner result` in fixture-harness-proof.test.ts goes green for these five files (the file also scans others; the full file passes only when sibling units land — you verify your part by grep, see commands).

You write and edit NO test. A planned test that is wrong or red once your code is correct is a mismatch returned to A, never a test fix.

## 3. Read-first list

- The five fixture files at the locations above.
- `.claude/skills/admin-factory-update/test/fixture-harness-proof.test.ts` — the scan test (read-only, never edited).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owns: `consumer-path.fixtures.ts`, `install.fixtures.ts`, `install-scripts.fixtures.ts`, `release-runner.fixtures.ts`, `root-check.fixtures.ts` under `.claude/skills/admin-factory-update/test/`.
- Pure deletion, no new interfaces, no renames, no comment rewrites beyond what becomes false. If a comment immediately beside a deleted block describes the deleted check as the mechanism (e.g. "keeps its own stdout empty" phrasing in install-scripts lines 180-184 or release-runner lines 59-62/87-88), adjust only the words that became false, minimally — the contract still holds, now harness-owned. When unsure whether a comment became false, leave it and note it in the report.
- No chunks must land first; no shared test resource; no consumed output.
- Worktree creation commit: `eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` — your worktree HEAD is exactly this; do not rebase or reset beyond the reset step in section 5.

## 5. Do-not, reasons and exceptions

- Do not edit any other fixture file, the harness, the runner scripts or `replay-consumer.ts`/`root-lock.fixtures.ts` — sibling units own those. Exception: none.
- Do not delete or weaken any stderr/exit-code assertion: only the empty-stdout copies go, because the harness check reproduces exactly that coverage for every caller. Exception: none.
- Do not write or edit any test. Exception: none.
- Do not use `git stash` in any form: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree of the base. To set work aside before returning: commit it as a WIP commit, then `git reset --soft eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` and make the unit's single returned commit once, so A's cherry-pick carries all the work in one commit.
- You run commands unattended: no command waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time, waited on inside your turn. A harness denial is a formulation problem: re-express the same operation (simpler single command, configured runner, read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. No env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers your commands and only this brief reaches you; there is no exception.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`). A run you cannot stop with `akrogon stop-run <run-id>` is reported as stuck.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Read each of the eight blocks with context, verify the non-zero-exit shape, delete per criterion 1.
3. Verify with grep (section 7): no `.stdout !== ""` remains in any `.fixtures.ts` file.
4. Commit once per section 5's reset rule. Fill the report.

Advisory size: about 5 files and under 20 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

- `grep -rn -E '\.stdout\s*!==\s*""' .claude/skills/admin-factory-update/test/*.fixtures.ts .claude/skills/admin-factory-update/test/framework-history/*.fixtures.ts` — must print nothing when you are done.
- No test command is assigned: the harness check your deletions rely on lands in a parallel unit, so the fixture suite is expected red in your isolated worktree and means nothing. You verify by grep alone. You never run `akrogon verify`.

## 8. Done-when, evidence and report

The eight blocks are gone, the grep is empty, neighboring assertions untouched. Paste the grep command and its empty output. Command output you keep goes through `akrogon run-check` citing the `check <label>:` line; `akrogon log <path>` reads it back.

Your commit changes five files matched by the test-files path rule: its message ends with one `Test-Change:` trailer per changed file in the final trailer block, in the form `Test-Change: .claude/skills/admin-factory-update/test/<file> leaf harness-owns-empty-stdout brief criterion 3: the empty-stdout check is owned by spawnRunner in the harness, so the per-fixture copy is deleted; no existing expectation changed` — one line per file (consumer-path, install, install-scripts, release-runner, root-check, all `.fixtures.ts`).

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
