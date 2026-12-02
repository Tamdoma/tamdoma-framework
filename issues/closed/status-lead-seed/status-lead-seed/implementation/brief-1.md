# Brief 1: remove the violating scan test file (check.fix repair of F1)

## 1. Goal

Delete the file `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` from the leaf branch and nothing else. Plan context: plan decisions D5/D6 are retracted (plan.md `## Implementation notes` 2026-12-02). Reviews A and B both found that this scan file violates done-criterion 2's named observable — the brief's grep for `kit/thank-you.astro` under `.claude/` (excluding recordings) must find nothing, and while this file exists it finds exactly this file. The file also violates the design's locked line "No new test or fixture". This is decision F1-repair.

## 2. Numbered acceptance criteria

1. `git ls-files .claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` prints nothing (file deleted and committed).
2. `grep -rn "kit/thank-you.astro" .claude/ 2>/dev/null | grep -v recordings` in the worker worktree prints nothing (exit 1).
3. The deletion commit message ends with the trailer: `Test-Change: .claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts brief done-criterion 2 and design "No new test or fixture": deleting the scan test that violates the grep observable it enforced`
4. No other file is modified, added or deleted in the commit.

No test is written or edited: this task deletes one test file as the review finding requires; that is not a test edit, it is the finding's repair.

## 3. Read-first list

- `~/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` (the file to delete — no need to study it deeply)
- `.claude/skills/arch-create-analytics-config/test/open-event-items.test.ts` (stays untouched — it is the criterion-1 proof)

## 4. Change list and needed interfaces

- Delete `.claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` (use `git rm`).
- Owned paths: exactly that one file.
- Shared test resource: none. Consumed output: none. Chunks that must land first: none.
- Worker worktree created at leaf committed HEAD `83ae2e8843` (fill-in: A creates the worktree at this commit).

## 5. Do-not, reasons and exceptions

- Do not modify any other file — the repair is exactly this deletion; anything more is scope creep. Exception: none.
- Do not create any replacement scan, test or fixture — review B explicitly forbids it ("Do not add a self-exclusion or replacement scan test"). Exception: none.
- Do not edit `open-event-items.test.ts` or any surviving test — a worker writes and edits no test; the deletion itself is the mandated repair. If you believe the deletion is wrong, return a mismatch with evidence instead of improvising. Exception: a revised brief from A authorizing a change.
- Never run any `git stash` subcommand — every worktree of a repo shares one stash and a pop can lift a sibling worker's edit. To set work aside: commit it as a WIP commit and, before returning, `git reset --soft 83ae2e8843` and make the unit's returned commit once.
- Run commands unattended: no command that waits on a human; no poll or sleep loop; run a slow command once in the foreground with the tool timeout above its expected run time and wait on its exit inside your turn. A harness denial of a command is a formulation problem: re-express the same operation inside the same grant (a simpler single command, the configured runner, or your own read/edit tools), never around a secret, `.env` or grant rule; when no permitted formulation answers, return a mismatch to A with the denial text verbatim. Never name an env file path on a command line; a needed undeclared value is a mismatch. Reason: no human answers a worker's command. There is no exception.

Restated: the exclusions above exist because (a) scope discipline keeps the repair reviewable, (b) the review explicitly bans replacement scans, (c) tests are locked after planning and a worker never edits them, (d) a shared stash can destroy sibling work, (e) unattended commands are the only kind that can complete. The only exceptions are a revised brief from A.

## 6. Ordered steps

Advisory size: 1 file, under 6 turns.

1. `git rm .claude/skills/arch-create-analytics-config/test/thank-you-seed-removal.test.ts` (criterion 1).
2. Verify acceptance criteria 2 and 4: run the grep and `git status`.
3. Commit with message `test(status-lead-seed): delete the seed-removal scan test violating criterion 2's grep observable` and the exact `Test-Change:` trailer from criterion 3 in the final trailer block (use `git commit` with two `-m` flags or a heredoc).
4. Re-run the grep verbatim and record the empty output for your report.

## 7. Commands

Targeted verification command (the unit's only check):

```
grep -rn "kit/thank-you.astro" .claude/ 2>/dev/null | grep -v recordings; echo "exit=$?"
```

Expected after the deletion: no output lines, `exit=1`.

Run no test suite — the deleted file was the only consumer of itself, and criterion proofs belong to A.

## 8. Done-when, evidence and report

Done when criteria 1–4 hold. Report with pasted command results:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Plus the returned commit ID.
