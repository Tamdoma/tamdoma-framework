# Brief 2: fold the 3 temp-root schema files into validate-handoff-schema.test.ts

## 1. Goal

Fold `handoff-schema-conformance.test.ts` (13), `handoff-schema-subroutine-contracts.test.ts` (80), `validate-handoff-schema-invariants.test.ts` (17) — 110 cases — into `validate-handoff-schema.test.ts` (created in brief-1). These three use `createTempProjectRoot` and/or `backupFile`/`writeActiveWorkspaceState`, so each needs its own `describe` with setup hoisted into `beforeAll`/`afterAll`. Plan D2.

## 2. Acceptance criteria

1. All 110 cases from the 3 inputs are present in `validate-handoff-schema.test.ts`, each inside a `describe('<input-name>')` block.
2. Each input's `createTempProjectRoot(prefix)` call moves into its describe's `beforeAll`; its `project.cleanup()` moves into `afterAll`. `createTempProjectRoot` is save/restore on `CLAUDE_PROJECT_DIR` + `TAMDOMA_TEST_SPEC_ROOT`, so per-describe roots are isolated.
3. `backupFile`/`restoreFile`/`writeActiveWorkspaceState` setup moves into the describe's `beforeAll`/`afterAll`/`beforeEach` as the original file used them.
4. `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` exits 0 with all cases (brief-1's 107 + these 110 = 217) passing.
5. No `process.exit`, `process.chdir`, or hook spawn with checkout cwd.

## 3. Read-first list

- `issues/open/hook-test-consolidation/handoff-schema-tests/plan.md` D2/D6
- `.claude/hooks/tests/harness/temp-project-root.ts` (save/restore semantics), `harness/state-fixtures.ts`, `harness/index.ts`
- The 3 input files; the current `validate-handoff-schema.test.ts` from brief-1
- `ponytail.md`

## 4. Change list and needed interfaces

- Edit `.claude/hooks/tests/validate-handoff-schema.test.ts` — append 3 describe blocks.
- `createTempProjectRoot(prefix): { root, cleanup() }` — call in `beforeAll`, assign `root` to a describe-scoped `let`, `cleanup()` in `afterAll`.
- `backupFile(path): BackupHandle`, `restoreFile(handle)`, `writeActiveWorkspaceState(state)` from `harness/state-fixtures`.
- `resetHookState()` from `harness/index.ts` for intra-file clean slates where the original relied on file isolation.

## 5. Do-not

- Do not change hook source. Do not delete the input files (brief-4).
- Do not share one temp root across the 3 describes — each keeps its own `createTempProjectRoot` so its fixture `.claude` subtree stays intact.
- `handoff-schema-subroutine-contracts.test.ts` is 1812 lines / 80 cases — move all of it; do not sample.
- Return a mismatch with evidence if a case cannot pass in the owner; do not weaken it.

## 6. Ordered steps

1. Open `validate-handoff-schema.test.ts`; append a `describe('handoff-schema-conformance')` block, hoisting its `beforeAll`/`afterAll` (it already uses them) and moving its 13 cases.
2. Append `describe('handoff-schema-subroutine-contracts')`: hoist `createTempProjectRoot` + `.claude` subtree copy into `beforeAll`, `cleanup()` into `afterAll`, move 80 cases.
3. Append `describe('validate-handoff-schema-invariants')`: hoist `createTempProjectRoot` into `beforeAll`, `cleanup()` into `afterAll`, move 17 cases.
4. Run the owner file standalone; fix setup leaks with `resetHookState()` in `beforeEach` where needed.
5. Run the changed-test command.

Advisory size: 3 files read, 1 file edited (~2000 lines added), under 45 turns.

## 7. Commands

```
AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify
bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts
```

## 8. Done-when, evidence and report

Owner file green standalone with 217 cases; changed-test command green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
