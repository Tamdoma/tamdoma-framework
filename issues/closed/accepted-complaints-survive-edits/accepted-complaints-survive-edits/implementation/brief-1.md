# Repair brief 1 — use-scoped obligation for video-intake leftovers

## 1. Goal

Repair review Fix B-F1: two declared `use_id` values of one source video currently collapse into a single triage complaint, so one acceptance releases both. Retain distinct per-use complaint identity while keeping artifact currency bound to the real source bytes. One unit; wave 1.

## 2. Numbered acceptance criteria

1. `.claude/hooks/validation/validate-video-intake.ts` `leftoversFor` writes `obligation` as `video-intake-convert:<use_id>` for each hold (the existing `VIDEO_INTAKE_OBLIGATION` constant plus `:` plus `hold.use_id`).
2. The reproduction test `two uses of one source keep separate complaints and separate acceptances` in `.claude/hooks/tests/validate-video-intake.test.ts` passes: two holds produce two complaints with distinct ids, answering one leaves the gate blocked and the other open, answering both resolves the gate.
3. The whole `.claude/hooks/tests/validate-video-intake.test.ts` file passes, including the corrected pins `video-intake-convert:hero` (AC2+AC3) and `/^video-intake-convert:(hero|big)$/` (AC4).
4. `problems[0].location` stays the source artifact path (do not revert the location change): artifact currency must keep evaluating the real source bytes.

## 3. Read-first list

- `.claude/hooks/validation/validate-video-intake.ts` — `leftoversFor` (~line 158-175) and its callers; `VIDEO_INTAKE_OBLIGATION` at line 28.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md` — read before editing.
- `.claude/hooks/tests/validate-video-intake.test.ts` — the reproduction test at the top of the B-F4 area; do not edit it.

## 4. Change list and needed interfaces

- Owns: `.claude/hooks/validation/validate-video-intake.ts` only. Owns no test file.
- Change: in `leftoversFor`, replace `obligation: VIDEO_INTAKE_OBLIGATION` with the use-scoped value per criterion 1. Update the nearby comment block (the one explaining the location choice) with one sentence noting the obligation carries the use identity because the shared source path cannot. Keep the comment short.
- `triageProblemId(kind, location, obligation, evidence_revision)` hashes the obligation, so use-scoped obligations yield distinct ids while `location` stays the artifact path and `artifactCurrent` keeps evaluating real bytes.
- Interface to keep: `evaluateVideoIntakeGate` computes ids from `leftover.location/obligation/evidence_revision` itself, so no other change is needed anywhere. Verify by reading the gate loop (~line 320-340).
- Chunks that must land first: none. Worktree creation commit: `d20076c8ff` (the reproduction commit; the reproduction is red at this commit by design).
- Shared test resource: `.claude/hooks/tests/validate-video-intake.test.ts` is read-only for you.

## 5. Do-not, reasons and exceptions

- Do not edit any test file. A planned test that is wrong or red after your correct fix is a mismatch returned to A, never a worker test fix. Reason: tests are locked; the exception is a revised brief from A.
- Do not change `location` back to the use-id. Reason: artifact currency must evaluate real source bytes (that was the leaf's earlier fix); the use-id location is what made every acceptance born void.
- Do not change `triageProblemId`, `buildTriageProblems`, `hook-state-core.ts` or any other lane. Reason: the defect is local to this lane's input shape; widening the identity contract is A's call, not yours. Return a mismatch with evidence instead if you believe the brief is wrong; the exception is a revised brief from A.
- Never run any `git stash` subcommand: every worktree of a repo shares one stash. To set work aside, commit it as WIP and `git reset --soft d20076c8ff` before your final commit, so your return is one commit.
- Run every command unattended: no interactive input, no poll or sleep loop, run slow commands once in the foreground with a generous timeout. A harness denial is re-expressed inside the same grant (a simpler command, your own read/edit tools); if nothing permitted answers, return a mismatch with the denial text verbatim. Name no env file path on a command line. Reason: no human answers your commands. There is no exception.

## 6. Ordered steps

1. Read `leftoversFor` and the gate loop; confirm the id derivation needs no other change.
2. Edit the obligation value and the comment. (criterion 1)
3. Run the targeted command below; confirm the reproduction and both pin tests pass. (criteria 2, 3)
4. Run the same command a second time to confirm no test-order dependence.
5. Commit exactly your change as one commit with message `fix(accepted-complaints-survive-edits): video intake obligations carry the use identity` (or close); your commit touches no test file so no Test-Change trailer is needed.

Advisory size: 1 file, under 8 turns.

## 7. Commands

Run from your worktree root:

```
akrogon run-check --name w1-video-intake -- bun test --isolate --timeout 60000 ./.claude/hooks/tests/validate-video-intake.test.ts
```

Cite the printed `check w1-video-intake: <exit> <path>` line in your report. You may read the log with `akrogon log <path>`. Run no other test suite. Note: `bun test` requires the `./` path prefix.

## 8. Done-when, evidence and report

Done when criteria 1-4 hold, the file's full run exits 0, and your single commit is on top of `d20076c8ff` in your worktree. Report: the commit id, the check line, plus these four lines filled in:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
