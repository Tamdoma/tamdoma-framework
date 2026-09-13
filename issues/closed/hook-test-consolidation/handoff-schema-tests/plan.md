# Plan: handoff-schema-tests

Synthesis direct from brief/design (`debate: no`). Fold the 14 files that exercise `validate-handoff-schema.ts` / `handoff-resolver.ts` into one `<module>.test.ts` per source module, on the bun:test runner the prune leaf already landed. No hook source changes.

## Decisions

- **D1 — Input set (14).** The files that exercise the two handoff modules and are not already correctly named owners. Confirmed by import/call audit on this base: `handoff-resolver.test.ts` is already the resolver owner (name matches `infrastructure/handoff-resolver.ts`, 49 cases) and is the fold target, not an input. `declared-output-window.test.ts` never calls `validateHandoffSchema` (one `activeManifestEntries` setup call) and is already named for `pretool/declared-output-window.ts` — not an input. `contracts-verify.test.ts` only carries the path in string literals — not an input. The 14 inputs:
  - `handoff-schema-conformance.test.ts` (13)
  - `handoff-schema-delta.test.ts` (47)
  - `handoff-schema-ownership.test.ts` (4)
  - `handoff-schema-subroutine-contracts.test.ts` (80)
  - `handoff-schema-verified-inputs.test.ts` (24)
  - `handoff-schema-when-mode.test.ts` (18)
  - `validate-handoff-schema-invariants.test.ts` (17)
  - `input-manifest-vocabulary.test.ts` (11)
  - `fixture-consumer-state-isolation.test.ts` (3)
  - `blueprint-output-declarations.test.ts` (5)
  - `effective-phases.test.ts` (10)
  - `workspace-pathing-migration.test.ts` (10)
  - `workspace-state-scoping.test.ts` (16)
  - plus `handoff-resolver.test.ts` is the pre-existing resolver owner that receives resolver cases.

- **D2 — Two handoff owners.** `validate-handoff-schema.test.ts` (new) is the owner for `validation/validate-handoff-schema.ts`; `handoff-resolver.test.ts` (existing) is the owner for `infrastructure/handoff-resolver.ts`. Pure schema files fold wholesale into `validate-handoff-schema.test.ts`: conformance, delta, ownership, subroutine-contracts, verified-inputs, when-mode, invariants, input-manifest-vocabulary, fixture-consumer-state-isolation. These nine are single-target — every case asserts a `validate-handoff-schema.ts` export (`validateHandoffSchema`, `validateOneOfGroups`, `validateManifestStructure`, `validateVerifiedInputs`, `resolveEffectiveInputManifest`, `createHandoffValidationContext`, `activeManifestEntries`).

- **D3 — Multi-module inputs split per-case.** Four inputs exercise more than the two handoff modules. Per the locked module-granularity decision (one file per source file, findable by name), each case folds into the owner of the module whose contract it asserts — not wholesale into the schema owner, which would recreate the drift this issue removes. Attribution by the function under assertion:
  - `effective-phases.test.ts` (10): `draft()` cases → `handoff-resolver.test.ts`; `validateHandoffSchema` cases → `validate-handoff-schema.test.ts`; `parseBlueprintPhases`/`substituteTemplateSegments`/effective-phase selection cases → `phase-actor.test.ts` (exists); `validatePhaseSequence` cases → `validate-phase-sequence.test.ts` (create).
  - `blueprint-output-declarations.test.ts` (5): `resolveBlueprint`/`listAvailableBlueprints` cases → `blueprint-resolution.test.ts` (create); `parseBlueprintPhases`/`resolveRouteEntries`/`substituteTemplateSegments` cases → `phase-actor.test.ts`; `validateHandoffSchema` cases → `validate-handoff-schema.test.ts`.
  - `workspace-pathing-migration.test.ts` (10): `resolveBlueprint`/`listAvailableBlueprints` (5) → `blueprint-resolution.test.ts`; `ensureSpecExists` → `ensure-spec-exists.test.ts` (create); `advancePhase`/hook-state → `hook-state.test.ts` (create); `validateHandoffSchema` → `validate-handoff-schema.test.ts`; `manifestRule` → `manifest-enforcement.test.ts` (create); phase-actor helpers → `phase-actor.test.ts`.
  - `workspace-state-scoping.test.ts` (16): `validateHandoffSchema` cases (5) → `validate-handoff-schema.test.ts`; `ensureSpecExists`-primary cases → `ensure-spec-exists.test.ts`; `hookStateModule`/`advancePhase` → `hook-state.test.ts`; `validateSpecPath`/`validateOrchestratorWork` → `validate-spec-path.test.ts` / `validate-orchestrator-work.test.ts` (create); `manifestRule` → `manifest-enforcement.test.ts`; `phaseActorModule` → `phase-actor.test.ts`.

- **D4 — New owner files this leaf creates.** Only where an input case's asserted module has no owner: `blueprint-resolution.test.ts`, `ensure-spec-exists.test.ts`, `hook-state.test.ts`, `validate-phase-sequence.test.ts`, `validate-spec-path.test.ts`, `validate-orchestrator-work.test.ts`, `manifest-enforcement.test.ts`. `phase-actor.test.ts` and `handoff-resolver.test.ts` already exist and are extended. `remaining-module-tests` is the catch-all that ships last; it folds its own inputs into these owners second (the design's second-shipper rule). Creating them here is not poaching — they are the fold targets this leaf's inputs require.

- **D5 — No case lost, mapping recorded.** Every distinct assertion lands in exactly one owner file. The leaf log records the input-file → owner-file mapping with the per-file case count before and after (done-criterion 2). Cases are moved verbatim in `bun:test` style; duplicates across inputs are dropped only when the assertion is identical, and the drop is recorded.

- **D6 — Harness boundary.** Folded files may import only `resetHookState` from `harness/index.ts` plus the preload (done-criterion 5). Existing `harness/state-fixtures` and `harness/temp-project-root` imports inside moved cases are replaced: shared setup becomes a local helper inside the owner file or `resetHookState()` in `beforeEach`. No new harness helpers (design exclusion).

- **D7 — Spawn/cwd compliance.** `handoff-resolver.test.ts` spawns `bun .claude/hooks/infrastructure/handoff-resolver.ts` with `cwd: sourceRoot` but `env: { ...process.env, CLAUDE_PROJECT_DIR: tempRoot }`; the preload sets `TAMDOMA_TEST_SPEC_ROOT` so `.spec` resolves to the sandbox, and the resolver is a CLI, not a hook — compliant with done-criterion 5 (no hook spawned against checkout cwd). `handoff-schema-subroutine-contracts.test.ts` and `workspace-state-scoping.test.ts` spawn with `cwd: tempRoot` — compliant. No input calls `process.exit` or `process.chdir` (prune leaf already removed them). Re-verify per file during the fold.

- **D8 — Checksums last.** `.claude/hooks/checksums.json` is regenerated after any rebase, as the final step before commit (checksums-after-rebase lesson). `bun .claude/hooks/scripts/generate-checksums.ts`.

## Read-first paths

- `issues/open/hook-test-consolidation/handoff-schema-tests/{brief,design}.md`
- `issues/open/hook-test-consolidation/test-runner-and-prune/plan.md` (D2 rename convention, D3 codemod, D5 harness, D6 orphan-fold precedent)
- `.claude/hooks/AREA.md` (the one-file-per-module rule)
- `.claude/hooks/validation/validate-handoff-schema.ts`, `.claude/hooks/infrastructure/handoff-resolver.ts` (the two owner modules)
- `.claude/hooks/tests/harness/{index,state-fixtures,temp-project-root,spec-sandbox-preload}.ts`
- The 14 input files under `.claude/hooks/tests/`
- `.claude/hooks/tests/{phase-actor,handoff-resolver}.test.ts` (existing owners to extend)
- `learnings/LESSONS.md`, `learnings/history/2026-09-12-checksums-after-rebase.md`, `learnings/history/2026-09-12-checkpoint-gate-worktree-destruction.md`

## Needed interfaces

- `bun:test` `test`/`expect`/`beforeEach`/`afterEach` — already the runner.
- `harness/index.ts` → `resetHookState(): void` (exists; calls `invalidateCache()` + `resetState()` from `hook-state-core`).
- `TAMDOMA_TEST_SPEC_ROOT` env (set by `setTestSpecRoot` / the preload) — the `.spec` sandbox seam for any spawned subprocess.
- No new source interfaces; no hook-source, script, or bunfig change (design exclusions).

## Ordered checklist

1. Confirm base: worktree is on the `test-runner-and-prune` tip (`bun test --isolate` runner live, `resetHookState` exported). Rebase onto main if it moved.
2. Create `validate-handoff-schema.test.ts`; fold the nine single-target schema files (D2) into it, preserving every case.
3. Extend `handoff-resolver.test.ts` with the `draft()`/resolver cases from `effective-phases.test.ts` (D3).
4. Create the new owner files (D4) and fold the attributed cases from the four multi-module inputs (D3); extend `phase-actor.test.ts`.
5. Replace `harness/state-fixtures`/`temp-project-root` imports in moved cases per D6; add `resetHookState()` in `beforeEach` where cases share state.
6. Delete the 13 input files (`handoff-resolver.test.ts` stays as owner).
7. Regenerate `checksums.json` (D8).
8. Write the input→owner mapping + case counts into the leaf log (D5).
9. Full verification pass below.

## Verification

- `bun run hooks:selftest` → `bun test --isolate .claude/hooks/tests`, exit 0.
- `bun run hooks:parity` → exit 0.
- `bun run contracts:verify` → exit 0.
- `bun run hooks:verify` → exit 0, checksum check green on regenerated `checksums.json`.
- Greps under `.claude/hooks/tests/`: none of the 13 input file names remain; `validate-handoff-schema.test.ts` and `handoff-resolver.test.ts` exist; no folded file imports `harness/` other than `resetHookState`/preload; zero `process.exit`; zero `process.chdir`; no spawn with `cwd` = checkout that is a hook.
- Leaf log: one mapping line per input file with before/after case counts; total cases conserved (sum of owner cases = sum of input cases minus recorded duplicates).

## Open limitation

The four multi-module inputs split across owner files that `remaining-module-tests` will also extend. If `remaining-module-tests` runs before this leaf merges, its owner files may not exist yet — the second-shipper rule resolves it: whichever leaf merges second rebases and folds into the existing owner. Case attribution for cross-cutting cases (a `test()` asserting two modules) goes to the module whose contract the assertion checks; the mapping line records the split.

## Dependencies

`test-runner-and-prune` merged (satisfied — runner, `resetHookState`, and the AREA.md rule are on this base). `handoff-contract-slim` merged (satisfied). No ordering constraint beyond checksums-last (D8).
