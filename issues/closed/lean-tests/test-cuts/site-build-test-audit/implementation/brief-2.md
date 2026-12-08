# Worker brief U2 — audit: astro composition+scan family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u2` (created detached at lane HEAD `4445b4bcc47df2290d6b272ee114ac7881db6fc8`, no prerequisite chunks).

## 1. Goal

Audit every test case in the astro composition/scan family and write its verdict table, per plan.md decisions D4, D5, D6, D9, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U2.md` exists and covers every case of these 3 files (owned paths, 2,285 lines, ~66 cases):
  - `.claude/skills/dev-build-astro/test/composition-page-map.test.ts` (1253 lines, T1 often-changed 11x — audit FIRST)
  - `.claude/skills/dev-build-astro/test/lighthouse-floor.test.ts` (803 lines, T1 10x, **PROTECTED C** — mechanical KEEP rows only, no delete verdicts, no plants)
  - `.claude/skills/dev-build-astro/test/section-reader.test.ts` (229 lines, **PROTECTED C** — mechanical KEEP rows only)
- Every inventory case has exactly one verdict row with a valid code and a non-blank one-line reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant: <run-check log path>` from a real scratch plant.
- Runner verdict sections `## runner:` exist for these `dev-build-astro/scripts/` runners, each with code and reason: `verify-page-map.js` (test:page-map), `verify-canonical-data-source-fixtures.js` (test:canonical-data-sources), `verify-extract-template-family-fixtures.ts` (test:extract-template-family segment), `verify-section-required-fields-fixtures.js` (test:section-required-fields), `verify-section-content-purity-fixtures.js` (test:section-content-purity), `verify-check-extracted-entries-fixtures.ts` (test:check-extracted-entries), `verify-variant-parity.ts` (test:variant-parity), `verify-n1-content-source-fixtures.js` (test:n1-content-source), `verify-schema-conformance.js` (test:schema-conformance).
- File headers carry `| resources:` annotations (lighthouse-floor spawns builds) and `| scriptline:` names (`test:sb-composition-page-map`, `test:lighthouse-floor`, `test:section-reader`).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/design.md` — cut-rule/flaky/fixtures/wiring verbatim sections.
- `plan.md` same folder — D4-D9, D13, D14 binding.
- `.claude/skills/dev-build-astro/test/remote-image/run.js` and `verify-sitemap.js` — the kind of end-to-end proof runners in this area; read before CAUGHT verdicts.
- `learnings/LESSONS.md` — 2026-09-13 (`./` prefix), 2026-10-16 (no stash), 2026-11-01 (verifiable plants), 2026-12-01 (NODE_ENV).
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

You change nothing in the worktree. You write exactly one file: the verdict table (absolute path above). Format per plan D5:

```
## file: <repo path> inventory: <n> [| resources: ...] [| scriptline: test:...]
- case: <exact test title>
- verdict: <case title> | code: <CODE> | reason: <one line>[ | catcher: <path>][ | risk: yes][ | plant: <log path>]
- batch-objection: (blank)
- batch-answer: (blank)
```

Codes: DUP/CAUGHT/TEXT/GONE/NOFAIL/KEEP per plan D4. Protected files: rows are mechanical `KEEP` naming the protection as the outcome guarded — still enumerate every case. Catchers: same file, same unit, protected, or spine outside every audit leaf only (D14). Runner sections `## runner: <name>` with `- verdict: runner | code: <CODE> | reason: ...`.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U2/` via `rsync -a --exclude=node_modules --exclude=.git <worktree>/ <scratch>/` + `node_modules` symlink + `git init` + one base commit; candidate red under defect, catcher red under same defect, control green after `git checkout -- .`; everything through `akrogon run-check --name plant-<short>-<n> -- <cmd>`; `bun test --isolate ./<path>` with `./` prefix.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit anything in the worktree — audit only; executors land later. No exception.
- Never run `git stash` — shared stash corrupts sibling worktrees, no exception.
- Never `pkill`/`killall`/pattern-kill — other leaves' workers share the host; use `akrogon stop-run <run-id>`.
- Return a mismatch with evidence instead of changing scope or format; exception: a revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow commands once in the foreground with the timeout above their expected time; harness denials re-expressed inside the same grant or returned as a mismatch with the denial verbatim; no env file paths on command lines.
- Restated: table + plant evidence only; everything else is a mismatch return.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. composition-page-map first, then the two protected files: read whole, read the product source exercised, enumerate live cases exactly, `git log --since=2026-11-05 --follow` and full history for real-defect catches.
3. Decide verdicts; mark `| risk: yes` for risk-area rows.
4. Run required plants in scratch; record log paths.
5. Read the nine runner scripts and their fixture surfaces; write runner verdicts.
6. Fill the table; self-check completeness.

Advisory size: 3 files, 9 runners, up to ~40 turns; beyond returns a mismatch with evidence.

## 7. Commands

`bun test --isolate ./<path>` for inventory/plant runs inside scratch or worktree; runner invocations (`node .claude/skills/dev-build-astro/scripts/verify-<x>.js --self-test` style) only inside scratch or when read-only; `akrogon run-check` wrapping every evidence run. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Done when: table complete per section 2, plants recorded as red/red/control-green triplets. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
