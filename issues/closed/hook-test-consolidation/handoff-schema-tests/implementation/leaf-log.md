# Leaf log: handoff-schema-tests

## Input→owner mapping (done-criterion 2)

Counts are runtime tests (`bun test --isolate` pass count). Loop-generated cases make
runtime counts higher than authored `test()` sites for three inputs (noted).

- `handoff-schema-conformance.test.ts` (22 runtime / 13 sites) → `validate-handoff-schema.test.ts` (22)
- `handoff-schema-delta.test.ts` (47) → `validate-handoff-schema.test.ts` (47)
- `handoff-schema-ownership.test.ts` (4) → `validate-handoff-schema.test.ts` (4)
- `handoff-schema-subroutine-contracts.test.ts` (83 runtime / 80 sites) → `validate-handoff-schema.test.ts` (83)
- `handoff-schema-verified-inputs.test.ts` (24) → `validate-handoff-schema.test.ts` (24)
- `handoff-schema-when-mode.test.ts` (18) → `validate-handoff-schema.test.ts` (18)
- `validate-handoff-schema-invariants.test.ts` (17) → `validate-handoff-schema.test.ts` (17)
- `input-manifest-vocabulary.test.ts` (21 runtime / 11 sites) → `validate-handoff-schema.test.ts` (21)
- `fixture-consumer-state-isolation.test.ts` (3) → `validate-handoff-schema.test.ts` (3)
- `blueprint-output-declarations.test.ts` (5) → `blueprint-resolution.test.ts` (2) + `validate-handoff-schema.test.ts` (3)
- `effective-phases.test.ts` (10) → `phase-actor.test.ts` (7) + `handoff-resolver.test.ts` (1) + `validate-phase-sequence.test.ts` (1) + `hook-state.test.ts` (1)
- `workspace-pathing-migration.test.ts` (10) → `blueprint-resolution.test.ts` (5) + `ensure-spec-exists.test.ts` (1) + `phase-actor.test.ts` (1) + `hook-state.test.ts` (1) + `validate-handoff-schema.test.ts` (1) + `manifest-enforcement.test.ts` (1)
- `workspace-state-scoping.test.ts` (16) → `validate-handoff-schema.test.ts` (5) + `hook-state.test.ts` (4) + `validate-spec-path.test.ts` (2) + `ensure-spec-exists.test.ts` (1) + `phase-actor.test.ts` (1) + `validate-phase-sequence.test.ts` (1) + `manifest-enforcement.test.ts` (1) + `validate-orchestrator-work.test.ts` (1)

Total: 280 runtime cases before, 280 after — no case lost, no duplicates dropped.

## Owner totals after fold (verified standalone, all green)

- `validate-handoff-schema.test.ts`: 248 (new owner)
- `handoff-resolver.test.ts`: 50 (49 pre-existing + 1)
- `phase-actor.test.ts`: 28 (19 pre-existing + 9)
- `blueprint-resolution.test.ts`: 7 (new)
- `hook-state.test.ts`: 6 (new)
- `ensure-spec-exists.test.ts`: 2 (new)
- `validate-phase-sequence.test.ts`: 2 (new)
- `validate-spec-path.test.ts`: 2 (new)
- `validate-orchestrator-work.test.ts`: 1 (new)
- `manifest-enforcement.test.ts`: 2 (new)

## Notes

- Plan D1 case counts were authored-`test()`-site counts; runtime counts differ for
  conformance (13→22), subroutine-contracts (80→83), and vocabulary (11→21) because
  fixture/parameter loops generate multiple tests per site.
- `hooks-selftest-hermeticity.test.ts` gained one `SANCTIONED_CONSTRUCTION_PROOFS` entry for
  `validate-handoff-schema.test.ts`: `path.join(repoRoot(), '.spec'`. The folded
  parked-handoff cleanup must prune the real-root `.spec` tree because
  `resolveRepoRelativePath` (freshness-predicates) joins `repoRoot()` directly with no
  `TAMDOMA_TEST_SPEC_ROOT` seam. Same construction already sanctioned in
  `spec-root-probe.ts` and `spec-sandbox-paths.test.ts`.
- `ponytail.md` (read-first list) does not exist; skipped.
