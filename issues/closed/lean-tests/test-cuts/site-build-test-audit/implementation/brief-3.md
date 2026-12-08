# Worker brief U3 — audit: astro forms+templates family

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u3` (created detached at lane HEAD `4445b4bcc47df2290d6b272ee114ac7881db6fc8`, no prerequisite chunks).

## 1. Goal

Audit every test case in the astro forms/templates family and write its verdict table, per plan.md decisions D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U3.md` exists and covers every case of these 10 files (owned paths, 1,861 lines, ~43 cases):
  - `.claude/skills/dev-build-astro/test/forms-declaration/forms-declaration.test.ts` (480 lines, T1 9x — audit FIRST)
  - `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` (743 lines, T1 7x)
  - `.claude/skills/dev-build-astro/test/buffalo-snapshot.test.ts` (438 lines, T1 7x)
  - `.claude/skills/dev-build-astro/test/offer-forms/reporting.test.ts` (46)
  - `.claude/skills/dev-build-astro/test/offer-privacy/reporting.test.ts` (48)
  - `.claude/skills/dev-build-astro/test/offer-reservation/reporting.test.ts` (47)
  - `.claude/skills/dev-build-astro/test/offer-scoping/reporting.test.ts` (52)
  - `.claude/skills/dev-build-astro/test/page-data/item-stability.test.ts` (94)
  - `.claude/skills/dev-build-astro/test/emit-site-chrome.test.ts` (128)
  - `.claude/skills/dev-build-astro/test/footer-offices-check.test.ts` (85)
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant: <run-check log path>` from a real scratch plant.
- Runner verdict sections `## runner:` exist for: `dev-build-astro/test/offer-forms/run-fixtures.ts` (test:sb-offer-forms), `offer-privacy/run-fixtures.ts`, `offer-reservation/run-fixtures.ts`, `offer-scoping/run-fixtures.ts`, `scripts/verify-astro-architecture.js` (one verdict covering all its self-test lines: test:font-delivery, test:sb-arch-*, test:site-url, test:sb-sitemap-finalizer), `scripts/verify-analytics-id.js` (test:analytics-id-gate), `scripts/verify-nonindexable-archetypes.js` (test:nonindexable-archetypes), `scripts/verify-archetype-intent.js` (test:sb-archetype-intent).
- File headers carry `| resources:` and `| scriptline:` annotations (`test:sb-forms-declaration`, `test:extract-template-family` for the buffalo files, `test:sb-offer-reporting` for offer reporting, etc. — check package.json).

## 3. Read-first list

- `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/design.md` fork sections; `plan.md` D4-D8, D13, D14 binding.
- `.claude/skills/dev-build-astro/test/buffalo-pages.test.ts` plus the fixtures it reads — the heaviest file in your unit.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-12-01 entries.
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

You change nothing in the worktree. You write exactly one file: the verdict table (absolute path above). Format per plan D5 — identical to brief-1/brief-2: `## file:` headers with inventory, `- case:` lines, `- verdict:` rows, blank `batch-objection:`/`batch-answer:` lines on zero-delete files, `## runner:` sections. Codes DUP/CAUGHT/TEXT/GONE/NOFAIL/KEEP per D4; DUP/CAUGHT rows name the catcher (same file/unit, protected, or out-of-leaf spine only). Risk rows: forms and checkout-adjacent surfaces may touch data loss or outside services — judge from what the case exercises.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U3/`, rsync + node_modules symlink + git init + one base commit; candidate red / catcher red / control green; `akrogon run-check --name plant-<short>-<n> -- <cmd>`; `bun test --isolate ./<path>` with `./` prefix. Several of your files are fixture-verifier suites (`verify-*-fixtures` style): if the file is itself a runner-shaped script with zero bun `test()` calls, inventory it as one pseudo-case `file: <basename> (whole-file behavior)` and state the shape in the reason.

## 5. Do-not, reasons and exceptions

- Never edit, delete or commit in the worktree — audit only. No exception.
- Never `git stash` — shared stash corrupts siblings, no exception.
- Never `pkill`/`killall`/pattern-kill — use `akrogon stop-run <run-id>`.
- Mismatch with evidence instead of scope or format changes; exception: revised brief from A.
- Commands unattended: no prompts, no poll/sleep loops, slow runs once in foreground with adequate timeout; denials re-expressed in-grant or returned as mismatch verbatim; no env file paths on command lines.
- Restated: table + plant evidence only.

## 6. Ordered steps

1. Read design fork sections + plan D1-D20.
2. T1 files first (forms-declaration, buffalo-pages, buffalo-snapshot), then the rest: read whole, read exercised source, enumerate live cases, git history rows.
3. Decide verdicts; risk marks; plants in scratch with log paths.
4. Read the eight runners; write runner verdicts.
5. Fill the table; self-check completeness.

Advisory size: 10 files, 8 runners, up to ~45 turns; beyond returns a mismatch with evidence.

## 7. Commands

`bun test --isolate ./<path>` for inventory/plant runs; runner invocations only inside scratch or when read-only; `akrogon run-check` wrapping every evidence run. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Done when: table complete per section 2, plants recorded as triplets. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
