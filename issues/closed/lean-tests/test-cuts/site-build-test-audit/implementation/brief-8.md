# Worker brief U8 — audit: impeccable family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u8` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the test-audit-design-impeccable family and write its verdict table, per plan.md D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U8.md` exists and covers every case of these 8 files (owned paths, 1,200 lines, ~29 cases):
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/motion-probe-visibility.test.ts` (102)
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-launch-failure.test.ts` (179)
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/playback-probe.test.ts` (285)
  - `.claude/skills/test-audit-design-impeccable/kit/scripts/lib/port-parallel.test.ts` (73)
  - `.claude/skills/test-audit-design-impeccable/test/disallowed-assets.test.ts` (56)
  - `.claude/skills/test-audit-design-impeccable/test/motion-probe/motion-probe.spec.ts` (344)
  - `.claude/skills/test-audit-design-impeccable/test/run-fixtures-aggregation.test.ts` (44)
  - `.claude/skills/test-audit-design-impeccable/test/variant-review-timeout-teardown.test.ts` (117)
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant:` evidence.
- Runner verdict sections for: `test/run-fixtures.ts` (test:audit-design-impeccable runner segment), `test/motion-probe/run.js` (test:motion-probe runner segment), `kit/scripts/review-variants.mjs` (test:variant-review segment), `kit/scripts/check-review-summary.ts` (test:variant-review segment).
- File headers carry `| resources:` annotations (motion-probe.spec.ts is a Playwright spec — browser+server; port-parallel spawns servers) and `| scriptline:` names.

## 3. Read-first list

- Design.md fork sections + plan.md D4-D8, D13, D14 binding.
- The files and the impeccable product sources under `.claude/skills/test-audit-design-impeccable/`.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-11-21, 2026-12-01.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

No worktree changes. One output file: the verdict table (absolute path above). Format per plan D5. motion-probe.spec.ts is a Playwright spec: inventory its `test(` cases exactly; plants against it run the spec's own invocation, not a lane. Catchers per D14 only.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U8/`, same procedure; `bun test --isolate ./<path>` `./` prefix for bun tests, the spec's own command for the playwright spec.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run`.
- Mismatch with evidence instead of scope/format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; denials re-expressed in-grant or mismatch verbatim; no env file paths on command lines.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. Per file: read whole, read exercised source, enumerate cases, git history.
3. Verdicts; risk marks; plants with logs.
4. Runner verdicts after reading the four runners.
5. Table completeness self-check.

Advisory size: 8 files, 4 runners, up to ~35 turns.

## 7. Commands

`bun test --isolate ./<path>` per bun-test file; playwright spec via its runner/config in scratch; runner invocations read-only or in scratch; `akrogon run-check` on evidence runs. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
