# Unit brief T2-U6: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u6.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (8 files, 2,889 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/contracts-verify.test.ts`
2. `.claude/hooks/tests/scan-skill-shape.test.ts`
3. `.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`
4. `.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts`
5. `.claude/hooks/tests/page-data-annotations-dispatch.test.ts`
6. `.claude/hooks/tests/page-line-contract.test.ts`
7. `.claude/hooks/tests/parallel-execution-rule.test.ts`
8. `.claude/hooks/tests/validate-parallel-execution.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 4. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u10`, created at commit CREATED_AT.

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

Advisory size: 8 files, 2,889 lines, under 42 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u6-base-contracts-verify -- bun test --isolate ./.claude/hooks/tests/contracts-verify.test.ts`
- `akrogon run-check --name t2-u6-base-scan-skill-shape -- bun test --isolate ./.claude/hooks/tests/scan-skill-shape.test.ts`
- `akrogon run-check --name t2-u6-base-hooks-selftest-hermeticity -- bun test --isolate ./.claude/hooks/tests/hooks-selftest-hermeticity.test.ts`
- `akrogon run-check --name t2-u6-base-page-assembly-fidelity-carrier -- bun test --isolate ./.claude/hooks/tests/page-assembly-fidelity-carrier.test.ts`
- `akrogon run-check --name t2-u6-base-page-data-annotations-dispatch -- bun test --isolate ./.claude/hooks/tests/page-data-annotations-dispatch.test.ts`
- `akrogon run-check --name t2-u6-base-page-line-contract -- bun test --isolate ./.claude/hooks/tests/page-line-contract.test.ts`
- `akrogon run-check --name t2-u6-base-parallel-execution-rule -- bun test --isolate ./.claude/hooks/tests/parallel-execution-rule.test.ts`
- `akrogon run-check --name t2-u6-base-validate-parallel-execution -- bun test --isolate ./.claude/hooks/tests/validate-parallel-execution.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u6`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `scan-skill-shape.test.ts`: the `T-LIVE` case and `T-LIVE-CLI emits JSON and human output` are the skills:scan double run, `KEEP` both (brief lock). Audit the rest normally.
- `contracts-verify.test.ts` (45 cases) tests `.claude/workflow/scripts/contracts-verify.ts`, which also runs as `contracts:verify` in `cheap`. That script stays.
- Runners (D15). Add three runner sections to your file, `## runner: <path> inventory: 1`, each with `- case: whole runner` and one verdict row:
  - `.claude/hooks/tests/scan-context-loading.ts` (`hooks:verify-libraries`): `KEEP`, brief lock.
  - `.claude/hooks/tests/scan-mojibake.ts` (`hooks:verify-mojibake`): `KEEP`, brief lock.
  - `.claude/hooks/tests/test-satellite-network-paths.ts` (`test:satellite-network-paths`, in `framework:verify:rest-a`): audit it under the same codes. Run it once: `akrogon run-check --name t2-u6-base-sat-paths -- bun run test:satellite-network-paths`. Add `| scriptline: test:satellite-network-paths`.
- `hooks-selftest-hermeticity` guards that hooks tests never touch the live checkout (lesson 2026-09-12): data-loss risk.
