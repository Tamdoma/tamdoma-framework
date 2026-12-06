# Unit brief T2-U2: audit

Read first: `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/audit-common.md`. It is part of this brief: verdict rules, record format, plant procedure, lessons, do-not list, working environment, report shape. Then `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/plan.md`.

## 1. Goal

Write `/home/ivan/Work/infra/tamdoma/framework/issues/open/lean-tests/test-cuts/hook-guard-test-audit/implementation/verdicts/t2-u2.md`: one verdict per test case of each file below, in the audit-common format, with evidence. Plan decisions D4, D5, D6, D9, D11.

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

Owned files (13 files, 2,409 lines, all under `.claude/hooks/tests/`):

1. `.claude/hooks/tests/browser-default-chain.test.ts`
2. `.claude/hooks/tests/browser-path-policy.test.ts`
3. `.claude/hooks/tests/browser-policy.test.ts`
4. `.claude/hooks/tests/default-browser-policy.test.ts`
5. `.claude/hooks/tests/motion-probe-judgment.test.ts`
6. `.claude/hooks/tests/context-delivery.test.ts`
7. `.claude/hooks/tests/context-embed.test.ts`
8. `.claude/hooks/tests/context-pages.test.ts`
9. `.claude/hooks/tests/writer-proof.test.ts`
10. `.claude/hooks/tests/video-intake-recordings.test.ts`
11. `.claude/hooks/tests/effort-guard.test.ts`
12. `.claude/hooks/tests/effort-preflight.test.ts`
13. `.claude/hooks/tests/log-facts-contract.test.ts`

You own no other path. Do not cite other units' files as catchers. Wave 2. Your worktree: `/home/ivan/.akrogon/worktrees/framework/hook-guard-test-audit-u5`, created at commit b8c13cabc947ec5afdf75a2b8cf021e83aad4523.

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

Advisory size: 13 files, 2,409 lines, under 62 turns. Work clearly beyond it returns a mismatch with evidence.

## 7. Commands

From your worktree:
- `akrogon run-check --name t2-u2-base-browser-default-chain -- bun test --isolate ./.claude/hooks/tests/browser-default-chain.test.ts`
- `akrogon run-check --name t2-u2-base-browser-path-policy -- bun test --isolate ./.claude/hooks/tests/browser-path-policy.test.ts`
- `akrogon run-check --name t2-u2-base-browser-policy -- bun test --isolate ./.claude/hooks/tests/browser-policy.test.ts`
- `akrogon run-check --name t2-u2-base-default-browser-policy -- bun test --isolate ./.claude/hooks/tests/default-browser-policy.test.ts`
- `akrogon run-check --name t2-u2-base-motion-probe-judgment -- bun test --isolate ./.claude/hooks/tests/motion-probe-judgment.test.ts`
- `akrogon run-check --name t2-u2-base-context-delivery -- bun test --isolate ./.claude/hooks/tests/context-delivery.test.ts`
- `akrogon run-check --name t2-u2-base-context-embed -- bun test --isolate ./.claude/hooks/tests/context-embed.test.ts`
- `akrogon run-check --name t2-u2-base-context-pages -- bun test --isolate ./.claude/hooks/tests/context-pages.test.ts`
- `akrogon run-check --name t2-u2-base-writer-proof -- bun test --isolate ./.claude/hooks/tests/writer-proof.test.ts`
- `akrogon run-check --name t2-u2-base-video-intake-recordings -- bun test --isolate ./.claude/hooks/tests/video-intake-recordings.test.ts`
- `akrogon run-check --name t2-u2-base-effort-guard -- bun test --isolate ./.claude/hooks/tests/effort-guard.test.ts`
- `akrogon run-check --name t2-u2-base-effort-preflight -- bun test --isolate ./.claude/hooks/tests/effort-preflight.test.ts`
- `akrogon run-check --name t2-u2-base-log-facts-contract -- bun test --isolate ./.claude/hooks/tests/log-facts-contract.test.ts`

Plants: per audit-common, scratch `/home/ivan/.akrogon/scratch-hgta-t2-u2`.

## 8. Done-when, evidence and report

Per audit-common's report section, with verdict counts per code per file and whole-file / partial / all-keep per file.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>

## 9. Unit notes

- `context-delivery.test.ts` reads `.claude/hooks/tests/fixtures/context-delivery/` and `video-intake-recordings.test.ts` reads `fixtures/video-intake/`. For each case, list in its reason which fixture files it reads, so F1 can find orphans. Do not judge or edit fixtures.
- `writer-proof`, `motion-probe-judgment`, `video-intake-recordings` import `session-trace.ts` (step-bench, never edited). That does not protect the test files.
- `effort-*` guard spend and `browser-*` guard outside services: risk plants for deletes.
