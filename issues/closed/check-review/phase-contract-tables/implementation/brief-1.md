# Sub-brief U1a: delete Phase Contracts table machinery from contracts-verify and its tests

## 1. Goal

Implement plan decisions D1, D2 and the U1a half of D4: the 20 table finding kinds and their parsers/checkers die in `phase-contracts-coverage.ts` and `contracts-verify.ts`; the three route finding kinds and their checks stay and keep refusing. Table-only tests in `contracts-verify.test.ts` and `extension-verify-gates.test.ts` are deleted; the newly added tests T69 (no-section pass) and the route tests T54-T66 keep passing.

## 2. Numbered acceptance criteria

1. `.claude/hooks/infrastructure/phase-contracts-coverage.ts` contains only `CoverageFinding`, `CoverageFindingKind` trimmed to `'phase-route-missing' | 'phase-route-unknown' | 'phase-mockup-route-missing-publish'`, `makeCoverageFinding`, `normalizePathForReport`. No `PhaseInfo`, `BlockingRow`, `AdvisoryRow`, `NoBlockingRow`, `PhaseContractsCoverageReport`, `NumberedLine`, `MarkdownTable`, `ParsedPhaseContractsCoverage`, parser functions, `checkUnknownPhases`, `checkUnclassifiedPhases`, `runPhaseContractsCoverageChecks`, header constants, or `normalizeNewlines` import.
2. `.claude/workflow/scripts/contracts-verify.ts` no longer imports table types/functions, no longer defines `EnforcedBy`, `BlocksAtKind`, `CANONICAL_EVIDENCE`, `CROSS_CHECK_MATRIX`, `ENFORCED_BY_VALUES`, `BLOCKS_AT_KIND_VALUES`, `LOGICAL_*`, `readPhaseInfo`, `readPhaseNames`, `parseBlueprintCoverageWithFindings`, `parseBlueprintCoverage`, `isEnforcedBy`, `isBlocksAtKind`, `resolveRepoRelative`, `pathExists`, `isFrameworkOwnedEvidence`, `checkBlockingRows`, `checkArtifactPair`, `checkAdvisoryRows`, `checkNoBlockingRows`, `checkParallelBarrierRows`, `checkDuplicateFailureCodes`. `runBlueprintCoverageChecks` keeps only the route-check path. `reachableScriptNames`, `collectFrameworkVerifyEvidence`, `collectScriptPathsFromCommand`, `isStringRecord` stay (imported by `verify-aliases.test.ts`). `checkPhaseRoutes`, `checkMockupPublicationRoute`, `readExtensionManifestPhases`, `discoverExtensionManifests`, `readRoutePhases`, `checkVerificationGatesFile`, `checkVerificationGateFindings`, `verifyContracts`, `verifyContractsDetailed`, `toExitCode`, `renderCoverageFinding`, `findingRefs`, `appendFindingLines` all stay.
3. `contracts-verify.test.ts` has no `contracts()`, `parallelTree()`, `validBlocking`, `assertFinding`, or tests T01-T29 (the table tests) or the second T61-T66 duplicates. Tests T54-T60 (route checks) and the mockup-publish tests stay verbatim. `routedTree` builds blueprints without `## Phase Contracts`. `T59` and `effortFixture` still work. `CoverageFindingKind` import is pruned (no longer needed — `hasKind` stays but type it with the union's remaining members or drop the import if unused).
4. `extension-verify-gates.test.ts` has no `phaseContractFindings` function, no `parseCoverageOnlyPhaseContracts`/`runPhaseContractsCoverageChecks`/`CoverageFinding` import, no `'phase-contracts'` in `ExtensionVerifyCheck`, and no `phase contracts fixture proves…` test.
5. `bun test .claude/hooks/tests/contracts-verify.test.ts .claude/hooks/tests/extension-verify-gates.test.ts` exits 0.
6. `bun run hooks:typecheck` exits 0 (no unused imports/exports left).

## 3. Read-first list

- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u1/.claude/hooks/infrastructure/phase-contracts-coverage.ts` — delete nearly everything; keep the four items in criterion 1.
- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u1/.claude/workflow/scripts/contracts-verify.ts` — the table machinery is lines ~30-140 (imports/types), ~590-1170 (row checkers), and the `runBlueprintCoverageChecks` body (~1187-1220).
- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u1/.claude/hooks/tests/contracts-verify.test.ts` — helpers + tests to prune.
- `/home/ivan/.akrogon/worktrees/framework/phase-contract-tables-u1/.claude/hooks/tests/extension-verify-gates.test.ts` — `phaseContractFindings` + union member + one test.
- `ponytail.md` in this skill folder.

## 4. Change list and needed interfaces

Owned paths (edit only these):
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workflow/scripts/contracts-verify.ts`
- `.claude/hooks/tests/contracts-verify.test.ts`
- `.claude/hooks/tests/extension-verify-gates.test.ts`

Shared test resource: none. Depends on: nothing. Must land before: nothing.

Concrete changes:

A. `phase-contracts-coverage.ts`: delete every type, constant and function except `CoverageFinding`, `CoverageFindingKind` (trimmed to the three route kinds), `makeCoverageFinding`, `normalizePathForReport`. Delete the `import * as path` and `normalizeNewlines` imports that become unused.

B. `contracts-verify.ts`:
   - Import block: keep only `makeCoverageFinding`, `normalizePathForReport`, `type CoverageFinding`, `type CoverageFindingKind` from `phase-contracts-coverage`.
   - Docstring: drop "and scans blueprint-authored phase-boundary contract coverage. See .claude/docs/concepts.md for the `## Phase Contracts` authoring discipline." and the "canonical evidence map" paragraph.
   - Delete every item listed in criterion 2.
   - `runBlueprintCoverageChecks(repoRoot)`: keep `discoverBlueprints` loop but collect only `routePhases` (no parse); drop `parsed` map's `parsed` field; collect `routePhases` from `readRoutePhases` per blueprint plus `readExtensionManifestPhases` per manifest; findings = `checkPhaseRoutes` + `checkMockupPublicationRoute`; keep the sort.
   - Keep `ContractReport.coverageFindings` and `toExitCode` untouched.
   - Keep `checkPhaseRoutes`, `checkMockupPublicationRoute`, `MOCKUP_PUBLISH_ENTRY`, `loadRouteSkillInfo`, `RoutePhaseRef`, `RouteSkillInfo`, `routePhaseRefs`, `readRoutePhases`, `readExtensionManifestPhases`, `discoverExtensionManifests` verbatim.
   - Do NOT touch `collectSkillContracts`, `generateYaml`, `checkLogFactsContractFreshness`, `verifyContracts`, `verifyContractsDetailed`, `toExitCode`, `renderCoverageFinding`, `findingRefs`, `appendFindingLines`, `runCli`, effort oracle, skill frontmatter checks, handoff input declarations, singular reference checks, subroutine conformance warnings.

C. `contracts-verify.test.ts`:
   - Delete the `contracts()` helper, `parallelTree()`, `validBlocking` const, `assertFinding()`.
   - Delete tests T01 through T29 inclusive (the table tests), and the duplicated T61-T66 mockup-publish tests at the bottom (the file has two blocks numbered T61-T66; keep the LAST one — it is the mockup-publish set).
   - Keep tests T54-T60 (route refusals), T30-T53 (effort oracle), the gates tests (T61-T65 `gatesReport` set), and T69.
   - `routedTree(phases, tree)`: build the blueprint body WITHOUT `contracts()` — just `blueprintFromPhaseYaml(routedPhasesYaml(phases), '')` (or whatever empty body keeps the file valid).
   - `T59` fixture: replace `contracts([], [], [...])` with `''`.
   - `effortFixture`: replace `baseTree(contracts([validBlocking]))` with `baseTree('')` or `baseTree('# Fixture Blueprint')`.
   - Prune `CoverageFindingKind` import if unused.

D. `extension-verify-gates.test.ts`:
   - Delete the `parseCoverageOnlyPhaseContracts`/`runPhaseContractsCoverageChecks`/`CoverageFinding` import line.
   - Delete the `phaseContractFindings` function (~line 180).
   - Remove `'phase-contracts'` from `ExtensionVerifyCheck`.
   - Delete the `phase contracts fixture proves missing extension-internal coverage is blocking` test (~line 340).
   - Leave the `fail-contracts` fixture directory on disk — another unit deletes it.
   - Remove the `flatMap((extension) => phaseContractFindings(root, extension))` entry inside `collectExtensionVerifyFindings`.
   - Keep the `'missing doc fixture reports structured schema finding without phase-contract read'` test's `!hasCheck(findings, 'phase-contracts')` only if you can express it without the deleted literal — simplest is to delete that `expect(!hasCheck(...))` line entirely since 'phase-contracts' can no longer be a check; keep the other three assertions.

## 5. Do-not, reasons and exceptions

- Do NOT delete `checkPhaseRoutes`, `checkMockupPublicationRoute`, `MOCKUP_PUBLISH_ENTRY`, `readExtensionManifestPhases`, `discoverExtensionManifests`, `RoutePhaseRef`, `RouteSkillInfo` — the three route findings must keep refusing (brief criterion 2).
- Do NOT delete `reachableScriptNames`, `collectFrameworkVerifyEvidence`, `collectScriptPathsFromCommand`, `isStringRecord` — `verify-aliases.test.ts` imports the first two.
- Do NOT delete `checkVerificationGatesFile`/`collectVerificationGateFindings` — gate findings are a different check (T62-T65).
- Do NOT touch `skill-dependencies.yaml`, `log-facts`, effort oracle, handoff-input, singular-reference, or subroutine-conformance code — locked outside the leaf.
- Do NOT write or edit any test. The planned tests T69 and the route tests are already correct. A test that stays red once your code is correct is a mismatch — return it, never fix it.
- Do NOT rename `coverageFindings` or change `toExitCode` — report shape stays.
- Exception: if `extension-verify-gates.test.ts` still fails because the fixture's `pass` extension.md still carries a Coverage table, that is expected (U3 deletes the section); run the contracts-verify test file only if needed, or run both and tolerate the one fixture-driven failure while noting it.

## 6. Ordered steps

1. Read both source files fully; map every symbol named in criterion 2 to a line range.
2. Rewrite `phase-contracts-coverage.ts` to the four kept items.
3. Rewrite `contracts-verify.ts` per the deletions and the new `runBlueprintCoverageChecks`.
4. Prune `contracts-verify.test.ts` per criterion 3.
5. Prune `extension-verify-gates.test.ts` per criterion 4.
6. `bun install --frozen-lockfile --backend=copyfile` (flocked if parallel), then run the two test commands from section 7.

Advisory size: 4 files, ~10-14 turns.

## 7. Commands

- `bun test .claude/hooks/tests/contracts-verify.test.ts`
- `bun test .claude/hooks/tests/extension-verify-gates.test.ts`
- `bun run hooks:typecheck`

Keep output through `akrogon run-check --name <label> -- <cmd>` and cite the printed `check <label>: <exit> <path>` line.

## 8. Done-when, evidence and report

- Both test files exit 0 (or only the known U3-dependent fixture failure remains and is recorded as such).
- `bun run hooks:typecheck` exits 0.
- Commit on this detached worktree with message `feat(phase-contract-tables): remove phase contracts table machinery from contracts-verify` and a `Test-Change: .claude/hooks/tests/contracts-verify.test.ts <reason>` plus `Test-Change: .claude/hooks/tests/extension-verify-gates.test.ts <reason>` trailer block (they are existing test files changed by this commit).

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
