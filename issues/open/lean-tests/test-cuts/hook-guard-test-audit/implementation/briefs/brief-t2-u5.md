# Unit brief T2-U5: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u5.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (12 files, 2,139 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/ensure-spec-exists.test.ts`
2. `.claude/hooks/tests/audit-phase-inputs.test.ts`
3. `.claude/hooks/tests/backlink-run-identity.test.ts`
4. `.claude/hooks/tests/business-record-lane-delivery.test.ts`
5. `.claude/hooks/tests/engine.test.ts`
6. `.claude/hooks/tests/rule-pipeline-order.test.ts`
7. `.claude/hooks/tests/halt-signal.test.ts`
8. `.claude/hooks/tests/block-ledger.test.ts`
9. `.claude/hooks/tests/hash-canonical.test.ts`
10. `.claude/hooks/tests/posttool-read.test.ts`
11. `.claude/hooks/tests/formspark-offer-path.test.ts`
12. `.claude/hooks/tests/landing-writer-contract.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 3. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u9`, created at commit b8c13cabc947ec5afdf75a2b8cf021e83aad4523.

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

Advisory size: 12 files, 2,139 lines, under 58 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u5-base-ensure-spec-exists -- bun test --isolate ./.claude/hooks/tests/ensure-spec-exists.test.ts`
- `akrogon run-check --name t2-u5-base-audit-phase-inputs -- bun test --isolate ./.claude/hooks/tests/audit-phase-inputs.test.ts`
- `akrogon run-check --name t2-u5-base-backlink-run-identity -- bun test --isolate ./.claude/hooks/tests/backlink-run-identity.test.ts`
- `akrogon run-check --name t2-u5-base-business-record-lane-delivery -- bun test --isolate ./.claude/hooks/tests/business-record-lane-delivery.test.ts`
- `akrogon run-check --name t2-u5-base-engine -- bun test --isolate ./.claude/hooks/tests/engine.test.ts`
- `akrogon run-check --name t2-u5-base-rule-pipeline-order -- bun test --isolate ./.claude/hooks/tests/rule-pipeline-order.test.ts`
- `akrogon run-check --name t2-u5-base-halt-signal -- bun test --isolate ./.claude/hooks/tests/halt-signal.test.ts`
- `akrogon run-check --name t2-u5-base-block-ledger -- bun test --isolate ./.claude/hooks/tests/block-ledger.test.ts`
- `akrogon run-check --name t2-u5-base-hash-canonical -- bun test --isolate ./.claude/hooks/tests/hash-canonical.test.ts`
- `akrogon run-check --name t2-u5-base-posttool-read -- bun test --isolate ./.claude/hooks/tests/posttool-read.test.ts`
- `akrogon run-check --name t2-u5-base-formspark-offer-path -- bun test --isolate ./.claude/hooks/tests/formspark-offer-path.test.ts`
- `akrogon run-check --name t2-u5-base-landing-writer-contract -- bun test --isolate ./.claude/hooks/tests/landing-writer-contract.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u5`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `ensure-spec-exists` creates and guards spec folders: data-loss risk.
- `formspark-offer-path` (1 case) and the kept-set decision: the Formspark proof runner and its check-formspark tests go under the cut rule (kept-set 2a). Judge this case on its own content.
- `backlink-run-identity` reads `apply-change-routes.test.ts`-adjacent fixtures: name what it reads.
