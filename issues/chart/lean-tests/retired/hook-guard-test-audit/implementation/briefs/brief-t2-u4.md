# Unit brief T2-U4: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u4.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (11 files, 2,351 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/blueprint-resolution.test.ts`
2. `.claude/hooks/tests/apply-change-routes.test.ts`
3. `.claude/hooks/tests/direct-variant-route.test.ts`
4. `.claude/hooks/tests/analytics-preflight-election.test.ts`
5. `.claude/hooks/tests/activate-before-scaffold.test.ts`
6. `.claude/hooks/tests/admission-skill-catalog.test.ts`
7. `.claude/hooks/tests/thin-admission.test.ts`
8. `.claude/hooks/tests/strategy-output-relocation.test.ts`
9. `.claude/hooks/tests/custom-page-registration.test.ts`
10. `.claude/hooks/tests/satellite-config-gate.test.ts`
11. `.claude/hooks/tests/unit-execution-lanes.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 3. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u8`, created at commit b8c13cabc947ec5afdf75a2b8cf021e83aad4523.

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

Advisory size: 11 files, 2,351 lines, under 54 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u4-base-blueprint-resolution -- bun test --isolate ./.claude/hooks/tests/blueprint-resolution.test.ts`
- `akrogon run-check --name t2-u4-base-apply-change-routes -- bun test --isolate ./.claude/hooks/tests/apply-change-routes.test.ts`
- `akrogon run-check --name t2-u4-base-direct-variant-route -- bun test --isolate ./.claude/hooks/tests/direct-variant-route.test.ts`
- `akrogon run-check --name t2-u4-base-analytics-preflight-election -- bun test --isolate ./.claude/hooks/tests/analytics-preflight-election.test.ts`
- `akrogon run-check --name t2-u4-base-activate-before-scaffold -- bun test --isolate ./.claude/hooks/tests/activate-before-scaffold.test.ts`
- `akrogon run-check --name t2-u4-base-admission-skill-catalog -- bun test --isolate ./.claude/hooks/tests/admission-skill-catalog.test.ts`
- `akrogon run-check --name t2-u4-base-thin-admission -- bun test --isolate ./.claude/hooks/tests/thin-admission.test.ts`
- `akrogon run-check --name t2-u4-base-strategy-output-relocation -- bun test --isolate ./.claude/hooks/tests/strategy-output-relocation.test.ts`
- `akrogon run-check --name t2-u4-base-custom-page-registration -- bun test --isolate ./.claude/hooks/tests/custom-page-registration.test.ts`
- `akrogon run-check --name t2-u4-base-satellite-config-gate -- bun test --isolate ./.claude/hooks/tests/satellite-config-gate.test.ts`
- `akrogon run-check --name t2-u4-base-unit-execution-lanes -- bun test --isolate ./.claude/hooks/tests/unit-execution-lanes.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u4`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `blueprint-resolution.test.ts` is also an argument of `test:wiring-checks` and of the `hooks:selftest` ignore list. Note in its header `| scriptline: test:wiring-checks`.
- `apply-change-routes.test.ts` is named by `.claude/workflow/scripts/check-apply-change-proof.ts` and by `backlink-run-identity.test.ts`. Read both before deciding on whole-file deletion and record the reference in the reason.
- `strategy-output-relocation` moves files: data-loss risk.
- Several of these test admission and routing that may be walk-control subject matter: apply the walk-control rule in audit-common.
