# Brief 1: create validate-handoff-schema.test.ts, fold 6 shared-spec-root schema files

## 1. Goal

Create `.claude/hooks/tests/validate-handoff-schema.test.ts` as the owner for `validation/validate-handoff-schema.ts` and fold in the 6 input files whose cases all assert schema-module exports and that use the shared preload spec root (no `createTempProjectRoot`, no `setTestSpecRoot`). Plan D2.

## 2. Acceptance criteria

1. `validate-handoff-schema.test.ts` exists and contains every `test()` case from: `handoff-schema-delta.test.ts` (47), `handoff-schema-ownership.test.ts` (4), `handoff-schema-verified-inputs.test.ts` (24), `handoff-schema-when-mode.test.ts` (18), `input-manifest-vocabulary.test.ts` (11), `fixture-consumer-state-isolation.test.ts` (3) — 107 cases.
2. `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts` exits 0 with all cases passing.
3. The 6 input files still exist (deletion is brief-4); the owner file compiles and runs standalone.
4. No `process.exit`, no `process.chdir`, no `harness/` import other than `resetHookState`/preload in the new file.

## 3. Read-first list

- `issues/open/hook-test-consolidation/handoff-schema-tests/plan.md` (registered checkout), D1/D2/D5/D6
- `.claude/hooks/tests/harness/index.ts` (`resetHookState`), `harness/state-fixtures.ts`, `harness/spec-sandbox-preload.ts`
- The 6 input files listed above
- `ponytail.md`

## 4. Change list and needed interfaces

- New file `.claude/hooks/tests/validate-handoff-schema.test.ts`.
- Wrap each input's cases in a `describe('<input-name>', () => { ... })` block so module-scope setup stays scoped. `bun:test` `describe` supports `beforeAll`/`afterAll`/`beforeEach`/`afterEach` scoped to the block (verified on Bun 1.4.0).
- Schema exports used: `validateHandoffSchema`, `validateOneOfGroups`, `validateManifestStructure`, `validateVerifiedInputs`, `resolveEffectiveInputManifest`, `createHandoffValidationContext`, `activeManifestEntries` from `../validation/validate-handoff-schema`.
- `input-manifest-vocabulary` and `handoff-schema-conformance`-style files use `backupFile`/`restoreFile`/`writeActiveWorkspaceState` from `harness/state-fixtures` — that import is allowed (it is a harness fixture helper, not a hook spawn); keep it, or replace with `resetHookState()` where the case only needs a clean slate. Prefer keeping the existing helper calls verbatim to avoid behavior drift.
- Merge each file's imports; dedupe `fs`/`path`/`bun:test`. Keep `require(...)` lines that the cases depend on, hoisted to the top of the describe or file top.

## 5. Do-not

- Do not change hook source. Do not delete the input files (brief-4).
- Do not collapse distinct cases into one; move each `test()` verbatim, only re-scoping setup.
- If two inputs define a helper with the same name but different bodies, rename one (prefix with the input name) rather than merging — record it.
- Return a mismatch with evidence if a case cannot pass inside the owner file; do not weaken it.

## 6. Ordered steps

1. Create `validate-handoff-schema.test.ts` with the shared imports and a `describe` per input.
2. For each of the 6 inputs, in order: move its `test()` cases into its describe; hoist its module-scope setup into the describe's `beforeAll`/`afterAll`; keep `beforeEach`/`afterEach` inside the describe.
3. Run `bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts`; fix ordering/setup leaks (use `resetHookState()` in `beforeEach` where cases share hook state).
4. Run the changed-test command.

Advisory size: ~6 files read, 1 file written (~1900 lines), under 40 turns.

## 7. Commands

```
AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify
bun test --isolate .claude/hooks/tests/validate-handoff-schema.test.ts
```

## 8. Done-when, evidence and report

Owner file green standalone; 107 cases present; changed-test command green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
