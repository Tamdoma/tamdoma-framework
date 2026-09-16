# Worker brief 1 — selftest-skill-return: verify-and-record

## 1. Goal

Execute the verification-and-recording unit of `plan.md` (D1-D4). The verdict is **environment**: all three named tests pass at HEAD `1f6f24744`. No code change is made. Your job is to produce the evidence runs and write the two artifacts (leaf report + lesson).

## 2. Acceptance criteria

1. The three named cases pass in `bun run hooks:selftest` on the leaf worktree (observed output pasted).
2. `bun run hooks:parity && bun run contracts:verify` exit 0 (observed output pasted).
3. `implementation/report.md` exists at the leaf directory in the registered checkout, containing: verdict `environment`, the three traced call paths (copied from plan.md), the environment delta, changed files and reasons (none for code), commands run with pasted results, base `1f6f24744343354a872e1c0b570858b5bb3a384c` and head, known limitations (R1/R2 from plan.md).
4. One line appended to `learnings/LESSONS.md` in the worktree naming mechanism, date, history path, plus `learnings/history/2026-09-16-cross-env-baseline-verdict.md` with case, evidence, abstract learning (D4).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/selftest-green-baseline/selftest-skill-return/plan.md` — the contract; copy its verdict and traced paths verbatim into the report.
- `/home/ivan/Work/infra/tamdoma/framework/issues/open/selftest-green-baseline/selftest-skill-return/brief.md` — done-criteria.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selftest-skill-return/learnings/LESSONS.md` — line format to match.
- `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selftest-skill-return/learnings/history/2026-09-13-leaf-artifacts-authoritative-checkout.md` — history file format to copy.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

- **Write** `/home/ivan/Work/infra/tamdoma/framework/issues/open/selftest-green-baseline/selftest-skill-return/implementation/report.md` (registered checkout, NOT the worktree — issue artifacts never go on the branch).
- **Write** `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selftest-skill-return/learnings/history/2026-09-16-cross-env-baseline-verdict.md` and append one line to `learnings/LESSONS.md` in the worktree. These are the only worktree edits.
- No source or test file is edited.

## 5. Do-not, reasons and exceptions

- Do not edit `posttool-skill.ts` or any test file — verdict is environment; a code edit would contradict D1/D2. Exception: none; a failing test is a mismatch return, not a fix.
- Do not write anything under `issues/` in the worktree — `akrogon phase` refuses issue artifacts on the branch. Exception: none.
- Do not add a negative test — done-criterion 3 applies only on a product-defect verdict. Exception: none.
- Do not reintroduce async deferral wording anywhere — locked decision B. Exception: none.
- Return a mismatch with evidence instead of changing scope; the exception is a revised brief from B.

Restated: no code edits, no worktree `issues/` writes, no new tests, no deferral wording; conflicts come back as a mismatch.

## 6. Ordered steps

1. In the worktree `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/selftest-skill-return`, run `bun test ./.claude/hooks/tests/posttool-skill.test.ts` and `bun test ./.claude/hooks/tests/declared-output-window.test.ts` (the `./` prefix is required — a bare path is a name filter that runs zero tests green). Paste results. (Criteria 1)
2. Run `bun run hooks:selftest`; paste the tail showing pass/fail counts. (Criterion 1)
3. Run `bun run hooks:parity && bun run contracts:verify`; paste the tail. (Criterion 2)
4. Write `implementation/report.md` in the registered checkout leaf dir per criterion 3.
5. Write the lesson history file and append the LESSONS.md line per criterion 4.

Advisory size: 2 files written, under 12 turns.

## 7. Commands

Changed-test command (run in the worktree with `AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c`):

```
AKROGON_BASE=1f6f24744343354a872e1c0b570858b5bb3a384c bun run hooks:parity && bun run contracts:verify
```

Plus the two targeted test files and `bun run hooks:selftest` from section 6 — they are the evidence this leaf exists to produce.

## 8. Done-when, evidence and report

Done when: all commands in section 6 are green with pasted output, `implementation/report.md` exists in the registered checkout leaf dir with the required contents, and the lesson line + history file exist in the worktree.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
