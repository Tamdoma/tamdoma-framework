# Worker brief U3: stderr-alone detail derivations

## 1. Goal

Make the two remaining concatenated stream reads take their detail from stderr alone (plan D6, D8; brief criterion 2). Assertions on `stdout + stderr` cannot see which stream carries a line, and the updater's failure contract is stderr-only; the lesson `learnings/history/2026-11-26-concatenated-streams-mask-doubled-writes.md` is the evidence.

## 2. Numbered acceptance criteria

1. `root-lock.fixtures.ts` case N (lock-keep-staged-failure, around line 581): replace `const combined: string = result.stdout + result.stderr;` and its uses with `result.stderr` alone. The variable is no longer "combined" — rename it or drop it entirely since nothing is combined. The `sharp` detail assertion and the error message keep their meaning, now reading stderr only.
2. `replay-consumer.ts` line 483 (inside `expectRefusal`): the refusal detail becomes `run.stderr.trim().split(NL)[0] ?? ""` — stderr alone, same shape otherwise.
3. `replay-consumer.ts` line 480 (the unexpected-exit report inside `expectRefusal`): drop the `(run.stdout + run.stderr)` concatenation; compose the detail from `run.stderr` alone (e.g. `err=` instead of `out=`, keeping a `.slice(0, 300)` bound). Reason: refusal runs all use NEW_RUNNER, the current generation, whose stdout is empty on every non-zero exit, so the stdout half is always empty here.
4. NOTHING else changes in either file. In particular: the `haltNote` at line 391 (reads an old-generation runner that writes both streams — out of scope), the `detail = error.message` catch fallback at line 487, `specWrites`, timing, report writing, the old-generation overlay — all stay byte-identical.
5. The scan tests in fixture-harness-proof.test.ts `root-lock fixtures never concatenate result streams` and `replay-consumer refusal detail never concatenates run streams` go green (verify by grep; see commands).

You write and edit NO test. A planned test that is wrong or red once your code is correct is a mismatch returned to A, never a test fix.

## 3. Read-first list

- `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` lines 550-600 — case N.
- `.claude/skills/admin-factory-update/test/replay-consumer.ts` lines 460-500 — `expectRefusal`.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/admin-factory-update/test/root-lock.fixtures.ts` and `.claude/skills/admin-factory-update/test/replay-consumer.ts`.
- No interface changes. No chunks must land first; no shared test resource; no consumed output.
- Worktree creation commit: `eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` — your worktree HEAD is exactly this; do not rebase or reset beyond the reset step in section 5.

## 5. Do-not, reasons and exceptions

- Do not touch `haltNote` (line 391): it reads an old-generation runner which deliberately writes both streams; the refusal cases are the only scope. Exception: none.
- Do not edit any other fixture, the harness, runner scripts, `scale.fixtures.ts` (its E2BIG absence check stays per locked design), or `marker-atomicity.fixtures.ts`/`recovery.fixtures.ts`/`history-read-retired-path.fixtures.ts` (those concatenations are thrown-error diagnostics the design keeps). Exception: none.
- Do not write or edit any test. Exception: none.
- Do not use `git stash` in any form: every worktree of the repo shares one stash and a pop can lift a sibling worker's edit. To check base behavior use a second worktree of the base. To set work aside before returning: commit it as a WIP commit, then `git reset --soft eb8ae379d3a1ca84855d95cc2aeb00d146f20c32` and make the unit's single returned commit once, so A's cherry-pick carries all the work in one commit.
- You run commands unattended: no command waits on a human; no poll or sleep loops; a slow command runs once in the foreground with the tool timeout above its expected run time, waited on inside your turn. A harness denial is a formulation problem: re-express the same operation (simpler single command, configured runner, read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch with the denial text verbatim. No env file path on a command line; a value you need that is not declared is a mismatch. Reason: no human answers your commands and only this brief reaches you; there is no exception.
- Do not stop any process by command-line pattern (`pkill -f`, `killall`, `pgrep | xargs kill`). A run you cannot stop with `akrogon stop-run <run-id>` is reported as stuck.
- Return a mismatch with evidence rather than changing scope; the exception is a revised brief from A authorizing that change.

## 6. Ordered steps

1. Install dependencies: `flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'`.
2. Edit root-lock.fixtures.ts case N per criterion 1.
3. Edit replay-consumer.ts lines 480 and 483 per criteria 2-3.
4. Verify with grep (section 7).
5. Commit once per section 5's reset rule. Fill the report.

Advisory size: about 2 files and under 10 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

- `grep -n -E '\w+\.stdout\s*\+\s*\w+\.stderr' .claude/skills/admin-factory-update/test/root-lock.fixtures.ts` — must print nothing when done.
- `grep -n -E 'run\.stdout\s*\+\s*run\.stderr' .claude/skills/admin-factory-update/test/replay-consumer.ts` — must print nothing when done.
- No test command is assigned: the fixture suite depends on sibling units and means nothing in your isolated worktree. You verify by grep alone. You never run `akrogon verify`.

## 8. Done-when, evidence and report

Both greps empty, no other line touched in either file. Paste both grep commands and their empty output, plus `git diff eb8ae379d3a1ca84855d95cc2aeb00d146f20c32 --stat` output. Command output you keep goes through `akrogon run-check` citing the `check <label>:` line; `akrogon log <path>` reads it back.

Your commit changes two files matched by the test-files path rule: its message ends with one `Test-Change:` trailer per changed file in the final trailer block, in the form `Test-Change: .claude/skills/admin-factory-update/test/<file> leaf harness-owns-empty-stdout brief criterion 2: refusal and failure detail reads stderr alone since the updater writes failure text to stderr only; the concatenation could not tell which stream carried the line` — one for root-lock.fixtures.ts, one for replay-consumer.ts.

End your report with these four fill-in lines:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
