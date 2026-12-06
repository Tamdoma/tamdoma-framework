# Unit brief T2-U3: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u3.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (12 files, 2,654 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/pack-manifest-shared.test.ts`
2. `.claude/hooks/tests/pack-registry.test.ts`
3. `.claude/hooks/tests/paths.test.ts`
4. `.claude/hooks/tests/rule-path.test.ts`
5. `.claude/hooks/tests/registry-path-normalization.test.ts`
6. `.claude/hooks/tests/skill-registry.test.ts`
7. `.claude/hooks/tests/subroutine-registry.test.ts`
8. `.claude/hooks/tests/spec-sandbox-paths.test.ts`
9. `.claude/hooks/tests/temp-project-root.test.ts`
10. `.claude/hooks/tests/content-path-matching.test.ts`
11. `.claude/hooks/tests/secret-field-registry.test.ts`
12. `.claude/hooks/tests/skill-invocation-guard.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 2. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u6`, created at commit b8c13cabc947ec5afdf75a2b8cf021e83aad4523.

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

Advisory size: 12 files, 2,654 lines, under 58 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u3-base-pack-manifest-shared -- bun test --isolate ./.claude/hooks/tests/pack-manifest-shared.test.ts`
- `akrogon run-check --name t2-u3-base-pack-registry -- bun test --isolate ./.claude/hooks/tests/pack-registry.test.ts`
- `akrogon run-check --name t2-u3-base-paths -- bun test --isolate ./.claude/hooks/tests/paths.test.ts`
- `akrogon run-check --name t2-u3-base-rule-path -- bun test --isolate ./.claude/hooks/tests/rule-path.test.ts`
- `akrogon run-check --name t2-u3-base-registry-path-normalization -- bun test --isolate ./.claude/hooks/tests/registry-path-normalization.test.ts`
- `akrogon run-check --name t2-u3-base-skill-registry -- bun test --isolate ./.claude/hooks/tests/skill-registry.test.ts`
- `akrogon run-check --name t2-u3-base-subroutine-registry -- bun test --isolate ./.claude/hooks/tests/subroutine-registry.test.ts`
- `akrogon run-check --name t2-u3-base-spec-sandbox-paths -- bun test --isolate ./.claude/hooks/tests/spec-sandbox-paths.test.ts`
- `akrogon run-check --name t2-u3-base-temp-project-root -- bun test --isolate ./.claude/hooks/tests/temp-project-root.test.ts`
- `akrogon run-check --name t2-u3-base-content-path-matching -- bun test --isolate ./.claude/hooks/tests/content-path-matching.test.ts`
- `akrogon run-check --name t2-u3-base-secret-field-registry -- bun test --isolate ./.claude/hooks/tests/secret-field-registry.test.ts`
- `akrogon run-check --name t2-u3-base-skill-invocation-guard -- bun test --isolate ./.claude/hooks/tests/skill-invocation-guard.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u3`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `pack-registry` (56 cases) and `paths` (22) are large parameter tables. Several rows of one table through one function are often duplicates, but only when the inputs hit the same branch.
- `spec-sandbox-paths`, `secret-field-registry`, `skill-invocation-guard` guard access, `temp-project-root` guards data loss: risk plants for deletes.
- `temp-project-root.test.ts` tests the harness every hooks test uses. Keep what guards isolation.
