# Unit 2: verify.md section 5 dispatch sentence

## 1. Goal

Implement plan decision D4 of `/home/ivan/Work/infra/tamdoma/framework/issues/open/copy-bound-accept/copy-decision-replay/plan.md`: `verify.md` section 5 states that the decision rerun runs as a fresh `content-verify` dispatch, whose clean completion supersedes the halted attempt.

## 2. Acceptance criteria

1. `.claude/skills/write-satellite-content/subroutines/phases/verify.md` section 5 (### 5. Decisions) gains one sentence stating that a decision rerun is a fresh content-verify dispatch and its clean completion supersedes the halted attempt. One sentence, matching the file's existing prose style — no restructure, no new subsection.
2. `grep -n "dispatch" .claude/skills/write-satellite-content/subroutines/phases/verify.md` shows the added line (currently absent).

## 3. Read-first list

- `.claude/skills/write-satellite-content/subroutines/phases/verify.md` — read section 5 in full for placement and voice.
- `plan.md` D4 at the path above.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

- Owns: `.claude/skills/write-satellite-content/subroutines/phases/verify.md` only.
- Wave 1, no prerequisite units, no shared test resource.

## 5. Do-not, reasons and exceptions

- Do not change any other section or restate rules already written (§4 already covers the halt semantics; §5 covers the decisions mechanics).
- Do not document the replay equality mechanism — that is the code's contract, not prose for the operator beyond what D4 names.
- Do not edit code or tests.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from A.

## 6. Ordered steps

1. Append or place one sentence in section 5 covering D4 (acceptance 1). Natural fit: after the paragraph ending "...so the same file can ride collect and rerun; a different choice or reason for a consumed reference halts `VERIFY_COPY_DECISION_INVALID`.", or adjacent where it reads as lifecycle guidance.
2. Commit on the worktree's detached HEAD with message `docs(copy-decision-replay): name the decision rerun a fresh content-verify dispatch`.

Advisory size: 1 file, under ~4 turns.

## 7. Commands

- `grep -n "dispatch" .claude/skills/write-satellite-content/subroutines/phases/verify.md` (evidence the line landed).
- No test command named for this unit.

## 8. Done-when, evidence and report

Sentence added, committed. Report with:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
