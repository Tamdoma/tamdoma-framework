# Brief 3: split the 4 multi-module inputs per-case into module owners

## 1. Goal

Split `effective-phases.test.ts` (10), `blueprint-output-declarations.test.ts` (5), `workspace-pathing-migration.test.ts` (10), `workspace-state-scoping.test.ts` (16) — 41 cases — so each case lands in the owner file of the module whose contract it asserts. Plan D3/D4. Create owner files only where none exists; extend existing ones.

## 2. Acceptance criteria

1. Every case from the 4 inputs lands in the `<module>.test.ts` of the module it asserts; no case lost.
2. Owner files created only for modules with none: `blueprint-resolution.test.ts`, `ensure-spec-exists.test.ts`, `hook-state.test.ts`, `validate-phase-sequence.test.ts`, `validate-spec-path.test.ts`, `validate-orchestrator-work.test.ts`, `manifest-enforcement.test.ts`. Extend existing `phase-actor.test.ts`, `handoff-resolver.test.ts`, `validate-handoff-schema.test.ts`.
3. Each touched owner file passes `bun test --isolate <owner>.test.ts`.
4. The 4 input files still exist (deletion is brief-4).

## 3. Read-first list

- `issues/open/hook-test-consolidation/handoff-schema-tests/plan.md` D3/D4 (the per-case attribution table)
- The 4 input files; `.claude/hooks/tests/{phase-actor,handoff-resolver,validate-handoff-schema}.test.ts`
- `.claude/hooks/tests/harness/{temp-project-root,state-fixtures,index}.ts`
- `ponytail.md`

## 4. Change list and needed interfaces

Attribution rule: a case goes to the owner of the module whose contract its assertion checks. When a case asserts two modules, it goes to the module under primary assertion (the one in the `expect`), recorded in the mapping. Per-file attribution:

- `effective-phases.test.ts` (10): `draft()` cases → `handoff-resolver.test.ts`; `validateHandoffSchema` cases → `validate-handoff-schema.test.ts`; `parseBlueprintPhases`/`substituteTemplateSegments`/effective-phase-selection cases → `phase-actor.test.ts`; `validatePhaseSequence` cases → `validate-phase-sequence.test.ts`.
- `blueprint-output-declarations.test.ts` (5): `resolveBlueprint`/`listAvailableBlueprints` → `blueprint-resolution.test.ts`; `parseBlueprintPhases`/`resolveRouteEntries`/`substituteTemplateSegments` → `phase-actor.test.ts`; `validateHandoffSchema` → `validate-handoff-schema.test.ts`.
- `workspace-pathing-migration.test.ts` (10): `resolveBlueprint`/`listAvailableBlueprints` (5) → `blueprint-resolution.test.ts`; `ensureSpecExists` → `ensure-spec-exists.test.ts`; `advancePhase`/hook-state → `hook-state.test.ts`; `validateHandoffSchema` → `validate-handoff-schema.test.ts`; `manifestRule` → `manifest-enforcement.test.ts`; phase-actor helpers → `phase-actor.test.ts`.
- `workspace-state-scoping.test.ts` (16): `validateHandoffSchema` (5) → `validate-handoff-schema.test.ts`; `ensureSpecExists`-primary → `ensure-spec-exists.test.ts`; `hookStateModule`/`advancePhase` → `hook-state.test.ts`; `validateSpecPath`/`validateOrchestratorWork` → `validate-spec-path.test.ts`/`validate-orchestrator-work.test.ts`; `manifestRule` → `manifest-enforcement.test.ts`; `phaseActorModule` → `phase-actor.test.ts`.

Setup: `effective-phases` uses `createTempProjectRoot`; the 2 workspace files use `setTestSpecRoot` at module scope. Hoist each moved case's needed setup into the target owner file's `beforeAll`/`beforeEach` (scoped via `describe` if the owner file gains multiple setup regimes). `createTempProjectRoot` is save/restore; `setTestSpecRoot` sets `TAMDOMA_TEST_SPEC_ROOT` — restore the prior value in `afterAll` so sibling describes keep the preload root.

## 5. Do-not

- Do not change hook source. Do not delete the input files (brief-4).
- Do not create an owner file for a module that already has one — extend it.
- Do not fold a non-schema case into `validate-handoff-schema.test.ts` — that recreates the drift this leaf removes.
- Keep each case's assertions verbatim; only re-scope setup. Return a mismatch with evidence for a case that cannot pass in its owner.

## 6. Ordered steps

1. Create the 7 new owner files with their module's imports.
2. For each input, move each case to its attributed owner, hoisting required setup into the owner's hooks.
3. Run each touched owner file standalone; fix setup leaks with `resetHookState()`/`beforeEach`.
4. Run the changed-test command.

Advisory size: 4 inputs read, ~10 owner files written/edited, under 50 turns.

## 7. Commands

```
AKROGON_BASE=28912c0b5667bacf608c9508f457f84ac468c775 bun run hooks:parity && bun run contracts:verify
bun test --isolate .claude/hooks/tests/<owner>.test.ts   # each owner touched
```

## 8. Done-when, evidence and report

All 41 cases landed in module owners; each touched owner green standalone; changed-test command green.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
