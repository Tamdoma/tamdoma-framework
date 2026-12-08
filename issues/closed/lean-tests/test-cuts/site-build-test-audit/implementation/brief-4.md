# Worker brief U4 — audit: test-verify capture family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u4` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the test-verify capture family and write its verdict table, per plan.md decisions D4, D5, D6, D9, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U4.md` exists and covers every case of these 6 files (owned paths, 2,563 lines, ~52 cases):
  - `.claude/skills/test-verify/test/site-capture-by-unit.test.ts` (812 lines, T1 5x — audit FIRST)
  - `.claude/skills/test-verify/test/site-capture-reuse.test.ts` (583 lines, T1 9x, **PROTECTED C** — mechanical KEEP rows only)
  - `.claude/skills/test-verify/test/site-capture.test.ts` (337 lines)
  - `.claude/skills/test-verify/test/storefront-capture-repairs.test.ts` (122 lines)
  - `.claude/skills/test-verify/test/storefront-evidence.test.ts` (387 lines)
  - `.claude/skills/test-verify/test/text-contrast-reuse.test.ts` (322 lines)
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant: <run-check log path>` from a real scratch plant.
- Runner verdict sections `## runner:` exist for: `test-verify/scripts/test-meta-content-coverage-cases.ts` (test:meta-content-coverage:fixtures), `verify-invariant-adherence-fixtures.ts` (test:invariant-adherence), `verify-proper-noun-consistency-fixtures.ts` (test:proper-noun-consistency), `verify-report-coverage-fixtures.ts` (test:report-coverage).
- File headers carry `| resources:` annotations (capture tests may spawn servers/browser — verify per file) and `| scriptline:` names (`test:meta-content-coverage:unit` dirscan).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/design.md` fork sections; `plan.md` D4-D9, D13, D14 binding.
- The files themselves and the capture/verify product sources under `.claude/skills/test-verify/`.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-12-01.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

You change nothing in the worktree. You write exactly one file: the verdict table (absolute path above). Format per plan D5: `## file:` headers, `- case:` inventory lines, `- verdict:` rows with codes DUP/CAUGHT/TEXT/GONE/NOFAIL/KEEP, `| catcher:`/`| risk: yes`/`| plant:` extensions, blank batch-objection/batch-answer lines on zero-delete files, `## runner:` sections. Catchers: same file, same unit, protected, or spine outside every audit leaf (D14). `site-capture-reuse.test.ts` is protected: every row mechanical KEEP naming protection.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U4/`, rsync + node_modules symlink + git init + one base commit; candidate red / catcher red / control green after `git checkout -- .`; `akrogon run-check --name plant-<short>-<n> -- <cmd>`; `bun test --isolate ./<path>` with `./` prefix.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run <run-id>`.
- Mismatch with evidence instead of scope or format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; denials re-expressed in-grant or returned as mismatch verbatim; no env file paths on command lines.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. T1 files first (site-capture-by-unit, then protected site-capture-reuse), then the rest: read whole, read exercised source, enumerate cases, git history.
3. Verdicts; risk marks; scratch plants with log paths.
4. Runner verdicts after reading the four runner scripts.
5. Table completeness self-check.

Advisory size: 6 files, 4 runners, up to ~40 turns.

## 7. Commands

`bun test --isolate ./<path>` per file in scratch or worktree; runner invocations only read-only or in scratch; `akrogon run-check` on every evidence run. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
