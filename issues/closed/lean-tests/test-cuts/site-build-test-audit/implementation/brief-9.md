# Worker brief U9 — audit: design families

Worktree: `/home/ivan/.akrogon/worktrees/framework/site-build-test-audit-u9` (created detached at lane HEAD 4445b4bcc47df2290d6b272ee114ac7881db6fc8, no prerequisite chunks).

## 1. Goal

Audit every test case in the design skill families and write its verdict table, per plan.md D4, D5, D6, D13, D14, D17 of the leaf `site-build-test-audit`. You judge; you delete nothing, edit nothing, commit nothing.

## 2. Acceptance criteria

- The table `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/site-build-test-audit/implementation/verdicts/U9.md` exists and covers every case of these 19 files (owned paths, 1,682 lines, ~63 cases):
  - `.claude/skills/design-bootstrap-image-slots/test/`: `compositions.test.js` (46), `golden-fixtures.test.js` (27), `manifest-validator.test.js` (62), `missing-version-json.test.js` (21), `pipeline-contract.test.js` (457), `primitives.test.js` (28), `schema-and-data.test.js` (51), `slot-plan-parity.test.js` (254)
  - `.claude/skills/design-create-components/test/`: `coverage-runner-aggregation.test.ts` (110), `section-root-band.test.ts` (75)
  - `.claude/skills/design-create-compositions/test/`: `action-function-regressions.test.ts` (45), `aggregation.test.ts` (87), `office-phone-set.test.ts` (76), `path-like-copy.test.ts` (56), `props-forms.test.ts` (56), `variant-component-lookup.test.ts` (66)
  - `.claude/skills/design-create-design-system/test/token-contrast-runner.test.ts` (50)
  - `.claude/skills/design-create-mockup/test/`: `refine-freshness.test.ts` (70), `variant-plan-runner.test.ts` (45)
- Every inventory case has exactly one verdict row with valid code and non-blank reason.
- Every DUP/CAUGHT delete row and every `| risk: yes` delete row carries `| plant:` evidence.
- Runner verdict sections for: `design-create-compositions/test/verify-action-check-fixtures.js` (test:action-check segment), `test/verify-hero-check-fixtures.js` (test:hero-check), `scripts/verify-composition-rules-fixtures.js` (test:composition-rules), `scripts/verify-canonical-section-coherence-fixtures.js` (test:canonical-section-coherence segment), `design-create-components/scripts/verify-ecommerce-coverage.ts` (test:ecommerce-coverage), `verify-local-business-coverage.ts` (test:local-business-coverage segment), `verify-markdown-field-coverage.ts` (test:markdown-field-coverage), `verify-stem-sampling.ts` (test:stem-sampling), `design-create-design-system/scripts/verify-token-contrast.ts` (test:token-contrast segment), `design-create-mockup/scripts/verify-refine-fixtures.ts` (test:mockup-refine), `verify-variant-plan.ts` (test:variant-plan segment), `check-refine-freshness.ts` (test:variant-review segment).
- File headers carry `| resources:` and `| scriptline:` annotations.

## 3. Read-first list

- Design.md fork sections + plan.md D4-D8, D13, D14 binding.
- The files and the design-family product sources they exercise.
- `learnings/LESSONS.md` — 2026-09-13, 2026-10-16, 2026-11-01, 2026-12-01.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.

## 4. Change list and needed interfaces

No worktree changes. One output file: the verdict table (absolute path above). Format per plan D5. These families are heavy in fixture-verifier and aggregation tests — TEXT and NOFAIL candidates are expected here; judge whole cases honestly (cut-rule 3a). Catchers per D14 only.

Plants (D6): scratch `/home/ivan/.akrogon/scratch-sbta-U9/`, same procedure; `bun test --isolate ./<path>` `./` prefix.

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
4. Runner verdicts after reading the twelve runners.
5. Table completeness self-check.

Advisory size: 19 files, 12 runners, up to ~50 turns.

## 7. Commands

`bun test --isolate ./<path>` per file; runner invocations read-only or in scratch; `akrogon run-check` on evidence runs. Never `akrogon verify`, never whole lanes.

## 8. Done-when, evidence and report

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.
