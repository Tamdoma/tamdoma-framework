# Unit brief T2-U1: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u1.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

## 2. Acceptance criteria

1. The file exists and passes the audit-common self-check, apart from the objection fields the objection pass adds.
2. Every row has a valid code and one line of reason. `DUP`/`CAUGHT` rows carry `catcher` and `plant`. Risk-area deletes carry `risk` and `plant`.
3. Each file was run once as a baseline through `akrogon run-check`. A file that fails at baseline has the failure recorded and diagnosed in its rows.
4. No test edited, nothing committed. Only your verdict file and your scratch are written.

## 3. Read-first list

- audit-common.md and plan.md above.
- `/home/ivan/.claude/skills/implement-issue/ponytail.md`.
- The product source each file imports (follow its imports), and `.claude/hooks/tests/harness/`.
- `.claude/hooks/AREA.md`.

## 4. Files, ownership, ordering

Owned files (15 files, 2,271 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/handoff.test.ts`
2. `.claude/hooks/tests/handoff-fit.test.ts`
3. `.claude/hooks/tests/handoff-input-contract.test.ts`
4. `.claude/hooks/tests/handoff-route.test.ts`
5. `.claude/hooks/tests/validate-handoff-fixtures.test.ts`
6. `.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts`
7. `.claude/hooks/tests/validate-handoff-schema-landing.test.ts`
8. `.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts`
9. `.claude/hooks/tests/override-validator.test.ts`
10. `.claude/hooks/tests/recipe-validator.test.ts`
11. `.claude/hooks/tests/run-manifest-validator.test.ts`
12. `.claude/hooks/tests/frontmatter-fence-closure.test.ts`
13. `.claude/hooks/tests/validate-yaml-frontmatter.test.ts`
14. `.claude/hooks/tests/validate-body-blocks.test.ts`
15. `.claude/hooks/tests/validate-partner-identity.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 1. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u3`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4.

## 5. Do-not, reasons and exceptions

Exactly the audit-common do-not list: audit only, no edits, no commits, no stash, unattended commands, no kills by pattern, no agents. Exception: a revised brief from A only. Reasons: evidence integrity before objection review, shared stash, no human answers, other leaves' processes.

## 6. Ordered steps

1. Read audit-common.md, plan.md, each file whole and the product source it exercises.
2. Check `node_modules` in your worktree.
3. Baseline run per file (section 7).
4. Inventory exact case titles, write the skeleton.
5. `git log --follow --oneline` per file, and the fix history of what a case guards.
6. Verdicts, then plants per the procedure.
7. Self-check, delete the scratch, report.

Advisory size: 15 files, 2,271 lines, under 70 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u1-base-handoff -- bun test --isolate ./.claude/hooks/tests/handoff.test.ts`
- `akrogon run-check --name t2-u1-base-handoff-fit -- bun test --isolate ./.claude/hooks/tests/handoff-fit.test.ts`
- `akrogon run-check --name t2-u1-base-handoff-input-contract -- bun test --isolate ./.claude/hooks/tests/handoff-input-contract.test.ts`
- `akrogon run-check --name t2-u1-base-handoff-route -- bun test --isolate ./.claude/hooks/tests/handoff-route.test.ts`
- `akrogon run-check --name t2-u1-base-validate-handoff-fixtures -- bun test --isolate ./.claude/hooks/tests/validate-handoff-fixtures.test.ts`
- `akrogon run-check --name t2-u1-base-validate-handoff-schema-at-most-one -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema-at-most-one.test.ts`
- `akrogon run-check --name t2-u1-base-validate-handoff-schema-landing -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema-landing.test.ts`
- `akrogon run-check --name t2-u1-base-validate-handoff-schema-variant-inputs -- bun test --isolate ./.claude/hooks/tests/validate-handoff-schema-variant-inputs.test.ts`
- `akrogon run-check --name t2-u1-base-override-validator -- bun test --isolate ./.claude/hooks/tests/override-validator.test.ts`
- `akrogon run-check --name t2-u1-base-recipe-validator -- bun test --isolate ./.claude/hooks/tests/recipe-validator.test.ts`
- `akrogon run-check --name t2-u1-base-run-manifest-validator -- bun test --isolate ./.claude/hooks/tests/run-manifest-validator.test.ts`
- `akrogon run-check --name t2-u1-base-frontmatter-fence-closure -- bun test --isolate ./.claude/hooks/tests/frontmatter-fence-closure.test.ts`
- `akrogon run-check --name t2-u1-base-validate-yaml-frontmatter -- bun test --isolate ./.claude/hooks/tests/validate-yaml-frontmatter.test.ts`
- `akrogon run-check --name t2-u1-base-validate-body-blocks -- bun test --isolate ./.claude/hooks/tests/validate-body-blocks.test.ts`
- `akrogon run-check --name t2-u1-base-validate-partner-identity -- bun test --isolate ./.claude/hooks/tests/validate-partner-identity.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u1`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `validate-yaml-frontmatter.test.ts` is protected (C flag): inventory it, `KEEP` every case naming what it guards. Its `git log` shows the real defect it caught.
- Schema and validator tests are objective checks (4a keeps deterministic checks of schemas). Delete only true duplicates, text pins or cases that cannot fail.
- Many cases here may feed the same validator with near-identical inputs: a `DUP` needs the same code path, shown by a plant.
