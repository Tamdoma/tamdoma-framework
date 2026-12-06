# Unit brief T1-U1: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t1-u1.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (4 files, 629 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/handoff-inputs-checked.test.ts`
2. `.claude/hooks/tests/path-security.test.ts`
3. `.claude/hooks/tests/scan-section-shape-alignment.test.ts`
4. `.claude/hooks/tests/typed-entry.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 1. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u2`, created at commit 3b481fb0de9403dcd8fdd6c78c827f194e9cc7f4.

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

Advisory size: 4 files, 629 lines, under 26 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t1-u1-base-handoff-inputs-checked -- bun test --isolate ./.claude/hooks/tests/handoff-inputs-checked.test.ts`
- `akrogon run-check --name t1-u1-base-path-security -- bun test --isolate ./.claude/hooks/tests/path-security.test.ts`
- `akrogon run-check --name t1-u1-base-scan-section-shape-alignment -- bun test --isolate ./.claude/hooks/tests/scan-section-shape-alignment.test.ts`
- `akrogon run-check --name t1-u1-base-typed-entry -- bun test --isolate ./.claude/hooks/tests/typed-entry.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t1-u1`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- These are the T1 tier: changed 5 times in 30 days, never red. Check `git log` per file: is the churn fixes (regression guards, keep) or test upkeep (weak tests)?
- `path-security` guards access: delete verdicts there need risk plants.
- `scan-section-shape-alignment` `T05 CLI emits JSON` spawns `sections:scan` a second time. Audit it like any case. The scan script itself stays.
- R1 runs beside you and may change product source in its own worktree only. Your scratch is from committed HEAD, so it does not see R1's work.
