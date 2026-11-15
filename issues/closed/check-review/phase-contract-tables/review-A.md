# Review A: phase-contract-tables

- Base: `cafcde718c1a720e4d0799a8ab7acd3e7d9ed8f7`
- Reviewed head: `98ad29994`
- Diff: 48 files, +58/−2040.

## Verdict: nits

All four done-criteria hold on the reviewed head; `akrogon verify` receipt `verify leaf 8f7858ccd350ca5a35983d4e73f77a65d1c8dc9c: green` covers the full diff (the later `98ad29994` is trailer-only). No Fix.

## Findings against criteria

C1 — `CoverageFindingKind` reduced to the three route literals; `phase-contracts-coverage.ts` keeps only `CoverageFinding`, `makeCoverageFinding`, `normalizePathForReport`. T69 green on the no-section blueprint. Extension side: `'phase-contracts'` removed from `ExtensionVerifyCheck` and `phaseContractFindings`/`collectExtensionVerifyFindings` entry deleted, so the gate scan cannot emit it; `fail-missing-doc` schema path unaffected. `BLUEPRINT_ROW_MISSING` absent everywhere (0 grep hits). Holds.

C2 — T54-T66 all green post-diff; `checkPhaseRoutes`, `checkMockupPublicationRoute`, `readExtensionManifestPhases`, `discoverExtensionManifests` untouched; `runBlueprintCoverageChecks` reads `fm.phases` only. `phaseSubroutineFindings` route refusal still in the test scan. Holds.

C3 — T06 corrected under the plan-issue expectation-correction exception: real observed refusal is `FIXTURE_EXPECTATION_MISMATCH` with `SECTION_SHAPE_MISMATCH` recorded in `fixture_results`; green run `check t06-corrected: 0`. `validateCompositionFixtures`, `scanFixtures`, `validateComponentMaps` untouched. Holds.

C4 — Full-repo grep leaves two hits: `phase-contracts-coverage` filename import (locked path) and T69's name asserting absence. All 13 blueprints, 16 extension.md files, 12 doc files clean; `fail-contracts` dir deleted; `PHASE_CONTRACT_UPDATE_REQUIRED` and the Step 4.1 gate gone; `CONTRACTS_VERIFY_FAILED` kept, reworded. Holds.

## Nits (non-blocking)

- N1: `.claude/skills/meta-update-skill-subroutines/SKILL.md` line ~357 keeps checklist item "Hard-pinned blueprint usage checked before writing" and ~line 421 keeps the `CONTRACTS_VERIFY_FAILED` halt line — both reference the deleted Step 4.1 gate. The halt name is generic (other contracts checks still exist) so the line can stay, but the checklist item dangles. Deferred: cosmetic doc residue; no behavior. Promotion evidence: an author reading the checklist who cannot find the gate.
- N2: `.claude/hooks/tests/contracts-verify.test.ts` `baseTree` still writes fixture files only the deleted row checkers read (`verification.md`, `validate-handoff-schema.ts`, `custom-hook.ts`, `test-verify` subroutine files, `dev-build-astro/scripts/verify.ts`, `integrations/lens/closure-proof.ts`). Dead fixture writes; tests pass. Deferred: cleanup beyond leaf scope. Promotion: a future test edit needing to know which files are load-bearing.
- N3: `.claude/skills/meta-create-extension/SKILL.md:122,153` and `write-definition.md:58` instruct `bun .claude/hooks/tests/test-extension-verify-gates.ts`, a file deleted at `67477c8001` (pre-existing, not this diff). Deferred: pre-existing breakage outside the leaf's changed lines. Promotion: an extension author running the named command gets ENOENT today.
- N4: `contracts-verify.ts` console output still reads "phase-boundary contract coverage findings" for what is now route findings only, and `extension-verify-gates.test.ts` test name says "without phase-contract read" while asserting nothing about it. Cosmetic naming; no behavior. Deferred with N1.

## Docs/index check

- `AREA.md` files: none touched; `.claude/workflow/AREA.md` lines 5/15 still accurate (`contracts:verify` still exists and checks route + contract freshness). No documented behavior changed that the docs do not now state.
- `docs/reference-index.md`: no pointers to deleted content.

## Test-Change trailers

19 trailer lines across `00af3a1a4`, `3d0561264`, `98ad29994`, covering both changed test files and the 12 fixture extension files. The `98ad29994` trailer-only commit is the allowed exception.

## Evidence

- `check c1c2-tests: 0` (67 pass)
- `check t06-corrected: 0` (8 pass)
- `check c4-final-sweep: 0` (2 expected hits only)
- `verify leaf 8f7858ccd3…: green`

## Operator actions

None.
