# Worker brief U5 — audit: test-verify spec+lint family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u5` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the test-verify spec/lint family and write its verdict table, per plan.md D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U5.md` exists and covers every case of these 8 files (owned paths, 853 lines, ~46 cases):
  - `.claude/skills/test-verify/test/file-format-capture.test.ts` (31)
  - `.claude/skills/test-verify/test/file-url-lint.test.ts` (135)
  - `.claude/skills/test-verify/test/link-style-findings.test.ts` (99)
  - `.claude/skills/test-verify/test/meta-content-coverage.test.ts` (250)
  - `.claude/skills/test-verify/test/meta-discovery-runner.test.ts` (23)
  - `.claude/skills/test-verify/test/operator-dispositions.test.ts` (73)
  - `.claude/skills/test-verify/test/spaced-checkout.test.ts` (78)
  - `.claude/skills/test-verify/test/spec-contracts.test.ts` (164)
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant:` evidence from a real scratch plant.
- Runner verdict sections for: `test-verify/scripts/verify-redirect-continuity-fixtures.ts` (test:redirect-continuity:fixtures), `verify-schema-required-fixtures.ts` (test:schema-required), `verify-spec-contracts.ts` (test:verify-spec-contracts).
- File headers carry `| resources:` and `| scriptline:` (`test:meta-content-coverage:unit` dirscan).

## 3. Read-first list

- Design.md fork sections + plan.md D4-D8, D13, D14 binding.
- The files and the test-verify product sources they exercise.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-12-01.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

No worktree changes. One output file: the verdict table (absolute path above). Format per plan D5 (same as brief-4). TEXT verdicts apply to cases whose asserts are all text checks on framework files — expect several candidates in this family; judge whole cases (cut-rule 3a: a text assert inside a behavior test stays). Catchers per D14 only.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U5/`, same procedure as all units; `bun test --isolate ./<path>` with `./` prefix; `akrogon run-check --name plant-<short>-<n> -- <cmd>`.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run`.
- Mismatch with evidence instead of scope/format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; denials re-expressed in-grant or mismatch verbatim; no env file paths on command lines.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. Per file: read whole, read exercised source, enumerate cases, git history rows.
3. Verdicts; risk marks; plants in scratch with logs.
4. Runner verdicts after reading the three runners.
5. Table completeness self-check.

Advisory size: 8 files, 3 runners, up to ~35 turns.

## 7. Commands

`bun test --isolate ./<path>` per file; runner invocations read-only or in scratch; `akrogon run-check` on evidence runs. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
