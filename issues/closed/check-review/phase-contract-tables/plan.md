# Plan: phase-contract-tables

Scope per design 5a (locked): the 20 table finding kinds and their parsers die; the three route finding kinds stay and keep refusing; `validateBlueprintRows`/`BLUEPRINT_ROW_MISSING` die; the 13 blueprint `## Phase Contracts` sections, 5 extension-doc Coverage tables and 11 fixture Coverage sections die; every authoring instruction to write/repair/halt on them dies. Nothing replaces the tables. The accepted cost (operator-approved): nothing checks promise-to-check rows any more.

## Decisions

- D1: `.claude/hooks/infrastructure/phase-contracts-coverage.ts` keeps only `CoverageFinding`, `CoverageFindingKind` trimmed to the three route kinds, `makeCoverageFinding`, `normalizePathForReport`. Every table type, parser, check function, interface and constant goes. File stays at this path (locked by design).
- D2: `.claude/workflow/scripts/contracts-verify.ts` keeps `checkPhaseRoutes`, `checkMockupPublicationRoute`, `readExtensionManifestPhases`, `discoverExtensionManifests`, `readRoutePhases`, `checkVerificationGatesFile`, `toExitCode` and the coverageFindings report shape. All row checkers and parsers go. `reachableScriptNames`, `collectFrameworkVerifyEvidence`, `collectScriptPathsFromCommand`, `isStringRecord` stay (external importer `.claude/hooks/tests/verify-aliases.test.ts` uses the first two).
- D3: `.claude/hooks/scripts/scan-section-shape-alignment.ts` loses `BLUEPRINTS`, `validateBlueprintRows`, the `BLUEPRINT_ROW_MISSING` kind and its call site. `validateCompositionFixtures` (real mismatch refusal) stays.
- D4: Tests: `contracts-verify.test.ts` loses the `contracts()` helper and tests that only exercise table kinds; route tests T54-T66 stay verbatim. `extension-verify-gates.test.ts` loses `phaseContractFindings`, its import, the `'phase-contracts'` union member and the fail-contracts test. `scan-section-shape-alignment.test.ts` loses `blueprintRows()` and gains a composition-fixture mismatch test (T06).
- D5: Section deletion = remove the whole `## Phase Contracts` block (line matching `^## Phase Contracts` through the line before the next `^## ` or EOF). For `extension.md` files the `### Coverage` table lives inside that block, so the same rule applies. Verified: all 5 real extension.md files and 11 fixture extension.md files carry no `### ` heading above `## Phase Contracts` that must be preserved.
- D6: `fail-contracts` fixture directory is deleted entirely (its only check was the Coverage table).
- D7: `meta-update-skill-subroutines/SKILL.md` "Step 4.1 Blueprint Phase Contract Impact Gate" is removed whole (its only remaining action was editing rows that no longer exist); the `PHASE_CONTRACT_UPDATE_REQUIRED` halt, its checklist line and its exit-code line go with it; `CONTRACTS_VERIFY_FAILED` survives (it is a generic verifier halt) but its description drops "Phase Contracts edits" wording.
- D8: `meta-create-extension/subroutines/finalize/routed-report.md` keeps the sentence about not pre-applying a consumer skill edit; only "or bypass the target skill's Phase Contracts impact gate" goes (design says the ban stays).
- D9: `compact-boundary-resume.md` "Phase Contracts Annotation" section is deleted whole (it exists only to name a row that no longer exists).

## Interfaces needed

None new. The leaf deletes exports and edits markdown. `contracts-verify.ts` import block trims to `makeCoverageFinding, normalizePathForReport, type CoverageFinding, type CoverageFindingKind`.

## Checklist (waves; ≤3 units each, disjoint owned paths)

### Wave 1 (parallel, 4 units, no inter-dependencies)

**U1a — contracts-verify machinery + tests**
- Owns: `.claude/hooks/infrastructure/phase-contracts-coverage.ts`, `.claude/workflow/scripts/contracts-verify.ts`, `.claude/hooks/tests/contracts-verify.test.ts`, `.claude/hooks/tests/extension-verify-gates.test.ts`
- Edits per D1, D2, D4. Adds new test: blueprint without `## Phase Contracts` exits 0 (T69).
- Deletes `fail-contracts` usage only from the test file; the fixture dir is U3's.
- Shared resource: none. Depends on: none.

**U1b — scan-section-shape-alignment**
- Owns: `.claude/hooks/scripts/scan-section-shape-alignment.ts`, `.claude/hooks/tests/scan-section-shape-alignment.test.ts`
- Edits per D3, D4. Adds T06: composition fixture with mismatched writer markdown still refuses via `SECTION_SHAPE_MISMATCH`.
- Shared resource: none. Depends on: none.

**U2 — blueprint sections**
- Owns: `.claude/workspaces/global/blueprints/_template.md`, `.claude/workspaces/global/blueprints/fixture-extension-proof.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md`, `.claude/workspaces/pitch/blueprints/client-pitch-presentation.md`, `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`, `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`, `.claude/workspaces/seo/blueprints/satellite-network-v2.md`, `.claude/workspaces/seo/blueprints/technical-seo-audit.md`, `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`, `.claude/workspaces/website/blueprints/ecommerce-website.md`, `.claude/workspaces/website/blueprints/local-business-website.md`, `.claude/workspaces/website/blueprints/national-brand-website.md`, `.claude/workspaces/website/blueprints/technical-seo-fix.md`
- Delete `## Phase Contracts` block per D5. Also in `journey-strategy-audit.md`: line ~257 drops "in `## Phase Contracts` (Blocking) one-for-one" (keep "mirrors the 21 adjacent transitions" or rephrase minimally) and line ~325 drops "and Phase Contracts".
- Shared resource: none. Depends on: none.

**U3 — extension definitions + fixture extension.md**
- Owns: `.claude/extensions/emdash-add-offer/extension.md`, `.claude/extensions/emdash-cms/extension.md`, `.claude/extensions/fixture-extension-proof/extension.md`, `.claude/extensions/journey-strategy-buildout/extension.md`, `.claude/extensions/redirect-continuity/extension.md`, all 12 `extension.md` under `.claude/hooks/tests/fixtures/extension-verify-gates/*/.claude/extensions/*/`, and deletion of fixture dir `.claude/hooks/tests/fixtures/extension-verify-gates/fail-contracts/`
- Delete `## Phase Contracts` block per D5 in all 16 files (11 of the 12 fixture files carry it; `fail-schema`/`fail-subroutines-key` do not — still run the check so the sweep passes).
- Shared resource: none. Depends on: none.

### Wave 2

**U4 — authoring docs and human docs**
- Owns: `.claude/skills/meta-create-blueprint/SKILL.md`, `.claude/skills/meta-create-blueprint/libraries/blueprint-quickref.md`, `.claude/skills/meta-update-skill-subroutines/SKILL.md`, `.claude/skills/meta-create-extension/SKILL.md`, `.claude/skills/meta-create-extension/subroutines/finalize/write-definition.md`, `.claude/skills/meta-create-extension/subroutines/finalize/routed-report.md`, `.claude/extensions/README.md`, `.claude/workflow/orchestrator/compact-boundary-resume.md`, `.claude/docs/concepts.md`, `.claude/docs/extensions.md`, `.claude/docs/llm-context.md`, `.claude/docs/framework-overview.md`
- Edits per D7-D9 plus the individual bullets/lines listed below; then a full-tree `! grep` sweep over the whole repo (minus `.git`, `node_modules`, `issues/`, `learnings/`, `.pi-command-logs`, `.claude/hooks/tests/fixtures/client-voice-spine`, `composition-spine`, `declared-surfaces`, `finished-site-review`, `.spec`) for `Phase Contracts|PHASE_CONTRACT_UPDATE_REQUIRED|phase-contracts` in .md/.ts/.yaml to confirm criterion 4 and catch any missed line.
- Shared resource: none. Depends on: U2, U3 (sweep only proves clean after their files are edited). Must run after them.
- Specific edits:
  - `meta-create-blueprint/SKILL.md`: drop `- Phase Contracts` bullet (~288); delete `### 4.1 Generate Phase Contracts (BLOCKING)` section (~311-332); drop checklist lines `## Phase Contracts present…` and `Every frontmatter phase classified…` (~429-430); drop "Complete Phase Contracts coverage that passes `bun run contracts:verify`" (~474); drop "Missing Phase Contracts section, prose-only cross-phase promises, or stale Phase Contracts that fail `contracts:verify`" (~481).
  - `meta-create-blueprint/libraries/blueprint-quickref.md`: drop `- ## Phase Contracts` from required-sections list (~29); delete `## Phase Contracts` section (~97-~120); drop pitfall 8 (~133).
  - `meta-update-skill-subroutines/SKILL.md`: drop paragraph "It also preserves blueprint Phase Contracts…" (~88); delete Step 4.1 gate (~245-276); drop checklist lines 391-392; drop `PHASE_CONTRACT_UPDATE_REQUIRED` exit line (~456); fix `CONTRACTS_VERIFY_FAILED` description (~457).
  - `meta-create-extension/SKILL.md`: remove the `extension.md` Phase Contracts sentence (~117).
  - `meta-create-extension/subroutines/finalize/write-definition.md`: remove items 3-5 from the "Write:" list (keep items 1, 2, 6), drop the empty-table sentence (~56), drop the checklist line (~80).
  - `meta-create-extension/subroutines/finalize/routed-report.md`: keep "advisory input only. It must not pre-apply a consumer skill edit"; drop "or bypass the target skill's Phase Contracts impact gate" (~41).
  - `.claude/extensions/README.md`: fix layout comment `# Phase Contracts + rationale doc (required)` → `# rationale doc (required)` (~15); drop the Phase Contracts bullet (~25).
  - `.claude/workflow/orchestrator/compact-boundary-resume.md`: delete the `## Phase Contracts Annotation` section (~35 onward, to next `## ` or EOF).
  - `.claude/docs/concepts.md`: drop glossary row (~12); delete `## Phase-Boundary Contract Coverage` section (~20-~24).
  - `.claude/docs/extensions.md`: rewrite `extension.md` description (~13) to remove "required `## Phase Contracts` coverage…grammar"; drop the `framework:verify` sentence about checking `extension.md` Phase Contracts (~79).
  - `.claude/docs/llm-context.md`: drop bullet ~165.
  - `.claude/docs/framework-overview.md`: delete `## Verification` subsection about `## Phase Contracts` (~538-540), keep the rest of the section.

## Done-criteria → observations

| Criterion | Observation | Boundary | Before → After | Failure it catches | Command | Size | Rerun trigger |
|---|---|---|---|---|---|---|---|
| 1 (no-section blueprint passes; no table kinds emitted) | `verifyContracts` exit 0 with a blueprint carrying no `## Phase Contracts`; kind literals absent from checker source | `verifyContracts` real call | missing-section finding → exit 0 | dead table kinds still refusing | `bun test .claude/hooks/tests/contracts-verify.test.ts` (T69 + surviving route tests) | seconds | any edit to `contracts-verify.ts`, `phase-contracts-coverage.ts` |
| 2 (three route refusals hold) | `phase-route-missing`, `phase-route-unknown`, `phase-mockup-route-missing-publish` still fire on bad routes in blueprint + extension.yaml | `verifyContracts` real call | findings emitted → same findings emitted | accidental deletion of route checks | same `bun test` file, tests T54-T66 + fail-subroutine fixture test | seconds | any edit to route checks or phase reading |
| 3 (shape mismatch still refused) | `SECTION_SHAPE_MISMATCH` violation emitted for mismatched composition fixture | `scanRepo` real call | violation → violation | `validateCompositionFixtures` deleted by mistake | `bun test .claude/hooks/tests/scan-section-shape-alignment.test.ts` (T06 + T01) | seconds | any edit to the scanner or its fixtures |
| 4 (no authoring text instructs or references the tables) | `! grep -rln 'Phase Contracts\|PHASE_CONTRACT_UPDATE_REQUIRED\|phase-contracts' <file set>` exits 0 | file contents | strings present → absent | a missed authoring instruction or table left behind | `sh -c '! grep -rln ...'` over the repo file set (list above) | seconds | any edit to blueprints, extension docs, skills, docs, fixtures |

Criterion 1 second half (extension side): the extension gate scan lives only in `extension-verify-gates.test.ts` (`collectExtensionVerifyFindings`); deleting `phaseContractFindings` and the `'phase-contracts'` union member means that check cannot be emitted; the surviving `pass`/`fail-schema`/`fail-subroutine` tests prove the rest of the scan still runs.

## Condition tracing (planned decisions vs. their conditions)

- D1/D2 could reachably break criterion 2 by deleting `checkPhaseRoutes`/`checkMockupPublicationRoute` or narrowing `CoverageFindingKind` past the route kinds. Case proving the condition holds: T54-T66 must still emit each route kind; T65 must emit *only* `phase-route-missing` (proves the mockup check still discriminates). These run where the kept state lives (same `verifyContracts` invocation). Temporary-edit red evidence below.
- D3 could break criterion 3 by deleting `validateCompositionFixtures` along with `validateBlueprintRows`. Case: new T06 (mismatch fixture) must still return `SECTION_SHAPE_MISMATCH` and exit 1. Red at planning because the fixture tree also trips `BLUEPRINT_ROW_MISSING` today (absent blueprint files), and the expected kind must remain the emitted one after D3.
- D5 could break criterion 4 by leaving a `### Coverage` table outside a `## Phase Contracts` block or truncating a file. Case: the C4 `! grep` sweep over the real file set must exit 0; red at planning because the strings exist now.
- U4 could break criterion 4 by missing a mention in a file outside the named list. Mitigation: the sweep covers the whole repo (with the carve-outs above), not just the named files.
- Condition "a stopped client project" (design pitfall): not reachable — these checks run only at merge and no project state stores their findings (charting fact). No case needed.

## Red-at-planning evidence for new tests

- T69 (blueprint without `## Phase Contracts` exits 0): temporary edit makes `contracts()` helper return `''` before the test is added; expected failure `missing-section`. Recorded below.
- T06 (composition mismatch still refused): added without `blueprintRows()` in its fixture; expected failure `BLUEPRINT_ROW_MISSING` (the very thing this leaf deletes). Recorded below.
- C4 sweep: `! grep` on the current tree returns the live offending files (exit 1). Recorded below.

## Test commit

Test additions committed at `96c615f46` on the leaf branch before product code. The deletions of the 20 table tests land in the implementation commit together with the machinery that emitted them (they are removal of false expectations, not new criterion tests).

## Open questions in the design (answered)

- Design names `phaseContractFindings` in `extension-verify-gates.test.ts` as the only extension-side table parse. Confirmed: `contracts:verify` never reads `extension.md` (verified — `discoverExtensionManifests` reads `extension.yaml` only). Delete the test-side function and union member; no production parser exists there.
- "No fresh recording" (Q2): confirmed no model-facing recording consumes the changed instructions; no paid or live call is needed. Grants: none required.
- `collectFrameworkVerifyEvidence`/`reachableScriptNames` stay because `verify-aliases.test.ts` imports them (outside the leaf's scope to move).

## Read-first paths

- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`
- `.claude/workflow/scripts/contracts-verify.ts` (the `runBlueprintCoverageChecks` body and everything feeding it)
- `.claude/hooks/scripts/scan-section-shape-alignment.ts` (`validateBlueprintRows`, `BLUEPRINTS`, call site)
- `.claude/hooks/tests/contracts-verify.test.ts`, `.claude/hooks/tests/extension-verify-gates.test.ts`, `.claude/hooks/tests/scan-section-shape-alignment.test.ts`
- The 13 blueprint files (delete the `## Phase Contracts` block)
- The 5 `extension.md` files + 11 fixture `extension.md` files
- The 12 doc/skill files listed under U4
- `akrogon.yaml` `checks.cheap` for the verify wrapper

## Red-output log (planning)

- T69 (`contracts-verify.test.ts`, blueprint without `## Phase Contracts`): `check t69-no-section-red: 1 .../check-t69-no-section-red-1794602405493-3383193.log` — fails on `missing-section`, `unclassified-phase` ×2. Green when D1/D2 land.
- T06 (`scan-section-shape-alignment.test.ts`, mismatch refused): `check t06-mismatch-red: 1 .../check-t06-mismatch-red-1794602405480-3383195.log` — `ENOENT` inside `validateBlueprintRows` (no `BLUEPRINTS` files in the fixture tree). Green when D3 lands.
- C4a sweep (docs/skills/blueprints/extensions/checker sources): `check c4a-authoring-sweep: 1 .../check-c4a-authoring-sweep-1794602409710-3383462.log` — lists all 34 live offenders.
- C4b sweep (fixture extension.md): `check c4b-fixture-sweep: 1 .../check-c4b-fixture-sweep-1794602409703-3383464.log` — lists the 11 fixture offenders.

## No `.env` reads; no `grants[]` use; all runs are local `bun test` and `grep`. No paid launches, no live operations, no `.env` reads, no credentials by name — `akrogon status` `Missing:` lines are empty.
