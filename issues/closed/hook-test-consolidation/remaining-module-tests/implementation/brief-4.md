# Brief 4 — audit/rename inputs r–w + stale deletions + tripwire allowlist

## 1. Goal

Same audit/rename rule as brief-3 (plan D2) for the remaining inputs, plus delete 5 stale `test-*.ts` files and fix the scope-tripwire allowlist if it references renamed/deleted files. Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/remaining-module-tests`. Paths relative to `.claude/hooks/tests/`.

## 2. Acceptance criteria

1. Each file below ends as `<module>.test.ts` (renamed or folded) or keeps its name with justification:
   - `registry-path-normalization.test.ts`, `rule-pipeline-order.test.ts`, `scan-section-shape-alignment.test.ts`, `scan-skill-shape.test.ts`, `secret-env-redactor.test.ts`, `secret-field-registry.test.ts`, `shared-promotion-automation.test.ts`, `skill-invocation-guard.test.ts`, `spawn-authorization-controls.test.ts`, `spawn-gate-rule.test.ts`, `spec-sandbox-paths.test.ts`, `state-fixtures.test.ts` (keep — harness helper test), `subagentstart-libraries.test.ts`, `task-notification.test.ts`, `temp-project-root.test.ts` (keep — harness helper test), `user-phase-gate.test.ts`, `validate-mode-source.test.ts`, `validate-paragraph-rhythm.test.ts`, `verification-gates.test.ts`, `workflow-forbidden-phrases.test.ts` (keep — markdown scan), `write-lane-reachability.test.ts`
2. Delete stale dead duplicates (identical test names verified, invisible to `bun test`, excluded from tsconfig): `test-batch-scripts.ts`, `test-fork-probe.ts`, `test-log-route.ts`, `test-phase-sequence-done-log.ts`, `test-task-notification.ts`.
3. `agent-lane-scope-tripwires.test.ts` (or its renamed owner) passes — update its allowlist if it references renamed/deleted test files.
4. Every assertion preserved; same hygiene rules: bun:test, `cwd` on spawns, explicit timeouts on spawn-heavy files, `resetHookState()` where applicable, no deleted-harness imports, no `process.exit`, no checkout-cwd hook spawns.
5. When a file's owner already exists (from briefs 1–3 or earlier in this brief), fold into it.

## 3. Read-first list

- `issues/open/hook-test-consolidation/remaining-module-tests/plan.md` (D2, D4, D5, D6)
- The input files; `ls .claude/hooks/{pretool,posttool,subagentstart,userprompt,validation,infrastructure,scripts}` for module names
- `.claude/hooks/tests/harness/index.ts`, `harness/run-hook.ts`
- `ponytail.md` in the implement-issue skill folder

## 4. Change list and needed interfaces

Same as brief-1 section 4.

## 5. Do-not

Same as brief-1 section 5: no source changes, no dropped assertions, no sibling files, no banned patterns; mismatch → return evidence.

## 6. Ordered steps

Audit/rename each listed file → `bun test` green → delete the 5 stale files → run `bun test .claude/hooks/tests/agent-lane-scope-tripwires.test.ts` (or its owner) and fix the allowlist if red. Advisory: ~26 files, under 80 turns.

## 7. Commands

`AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775` then `bun run hooks:parity && bun run contracts:verify` at the end. Per-file: `bun test .claude/hooks/tests/<file>`.

## 8. Done-when, evidence and report

Every listed file resolved, stale files deleted, tripwire green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
