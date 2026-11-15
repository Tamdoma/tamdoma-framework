# Design: phase-contract-tables

## Binding decisions, verbatim

From issues/chart/framework-check-review/forks/named-removals.md `## Taken` (operator 2026-11-13T12:14:55Z, door t3k, verbatim `c2 - all recommended | ...`, accepting `checks 1a 2a 3a 4a 5a 6a 7a`):

- 5: 5a. Tables and authoring duty deleted in blueprints and extensions; the three route checks stay and must still refuse a bad route.
- Option text as presented: "**5a (recommended)** The 20 table findings stop refusing. The tables and the duty to write them are deleted, in blueprints and extensions. Reason: the tables repeat what the real checks already do, and nothing reads them. Cost: nothing checks any more that every promise in a blueprint names a check that exists. A person reviewing the blueprint finds a promise without a check, or nobody does."
- Foreclosed: 5b findings stop refusing and tables stay as text (unchecked tables go stale and a later agent may trust them); 5c keep tables and refusals (merges keep failing on table rows and wording).
- Pitfalls avoided, binding: deleting real checks with the tables (the route checks stay and the leaf shows them still refusing a bad route); the tables coming back as an instruction (the authoring skills lose the duty); a stopped client project (these checks run only at merge, so no project is stopped on them).

Carried (forks/named-removals.md Carries): writer-checker-rule-source forks/check-reduction.md Taken: a retired refusal goes at every owned call site with its finding code, its remedy and its mandatory writer and reviewer wording; before a predicate is deleted the leaf names what still catches the defect, or states that nothing does and why that is accepted (here: nothing checks promise-to-check rows; accepted by the operator in 5a). No keep-test checker, registry or comment format is added.

Exclusions: named-removals questions 1 to 4, 6 and 7 belong to other leaves. Failure codes first written in the tables, such as the `PCC-DLPR-*` ids that `validate-handoff-schema.ts` emits and `data-led-pr-campaign` scripts and tests hardcode, stay unchanged: no code reads them from the tables. (D) The section scan's role checks, `validate-handoff-schema.ts`, the `phase-sequence` rule, `advance-phase.ts` `decide`, `skill-completion.ts`, `deliverable-verification.ts` and the rest of `contracts-verify` (dependencies, log facts, frontmatter) stay unchanged.

Standing design: /home/ivan/.claude/skills/chart-issues/assets/standing-design.md. Interpretation: criteria 1 to 3 are proven at the real boundary of the existing checkers through their existing test files (`.claude/hooks/tests/contracts-verify.test.ts`, `.claude/hooks/tests/extension-verify-gates.test.ts`, `scan-section-shape-alignment.test.ts`): table cases that expect a table finding are false expectations after 5a and are deleted with that reason; route cases stay and keep passing; a blueprint and an extension without the section pass. Criterion 4 is text, shown by the diff and a search. Authoring instructions and blueprint text are model-facing, but no recording of those authoring procedures was found at charting (forks/named-removals.md merged notes, Q2), so no fresh call; if the plan finds a recording that consumes a changed instruction, it is history and is not re-recorded under this leaf (no grant).

## Leaf architecture

Owned surfaces:
- `.claude/hooks/infrastructure/phase-contracts-coverage.ts`: finding kinds 1 to 20 (table kinds) and their parsers go; kinds 21 to 23 (route kinds) stay with their types.
- `.claude/workflow/scripts/contracts-verify.ts`: the table branch of `runBlueprintCoverageChecks` and its row checks go; `checkPhaseRoutes`, `checkMockupPublicationRoute` and `toExitCode` stay.
- `scan-section-shape-alignment.ts`: `validateBlueprintRows` and `BLUEPRINT_ROW_MISSING` go.
- `hooks/tests/extension-verify-gates.test.ts` `phaseContractFindings`: deleted whole. It only parses tables (`parseCoverageOnlyPhaseContracts`, `runPhaseContractsCoverageChecks`). Extension route refusals live in `phaseSubroutineFindings` and in `contracts-verify`'s `readExtensionManifestPhases` feeding `checkPhaseRoutes`, which stay. `contracts:verify` never parses `extension.md`, so this test alone checked the extension Coverage table. (C,D)
- The 13 blueprints carrying `## Phase Contracts`, the 5 extension definitions carrying Coverage tables (`emdash-add-offer`, `emdash-cms`, `journey-strategy-buildout`, `redirect-continuity`, `fixture-extension-proof`) and the 11 test fixture `extension.md` files under `.claude/hooks/tests/fixtures/` carrying them (`fail-schema` and `fail-subroutines-key` carry none): the sections go. The inline table fixture in `scan-section-shape-alignment.test.ts` goes with `validateBlueprintRows`. (C,D)
- Duty text: `meta-create-blueprint/SKILL.md`, `meta-create-blueprint/libraries/blueprint-quickref.md`, `meta-update-skill-subroutines/SKILL.md` (including the halt `PHASE_CONTRACT_UPDATE_REQUIRED` and its checklist line), `meta-create-extension/SKILL.md`, `meta-create-extension/subroutines/finalize/write-definition.md`, `meta-create-extension/subroutines/finalize/routed-report.md` (the "Phase Contracts impact gate" reference goes; its ban on pre-applying a consumer skill edit stays), `.claude/extensions/README.md`, docs `concepts.md`, `extensions.md`, `llm-context.md`, `framework-overview.md`. (B,D)
- `.claude/workflow/orchestrator/compact-boundary-resume.md` "Phase Contracts Annotation": deleted. It names the `resume-state-park-and-dispatch` blocking row, which lives only in the `_template.md` table this leaf deletes. (B,C,D)
- `.claude/workspaces/strategy/blueprints/journey-strategy-audit.md`: the prose outside the section that says its handoffs "mirror the 21 adjacent transitions in `## Phase Contracts`" loses that pointer. (D)

Facts checked at charting (HEAD 7f6b9be9a4 for proofs, holder lines at 81ee7dd920, 2026-11-13):
- 23 finding kinds in `phase-contracts-coverage.ts`; 3 route kinds come from `checkPhaseRoutes` and `checkMockupPublicationRoute`, which read routes and skill frontmatter, not tables.
- The parser's only non-test importer is `contracts-verify.ts`; `contracts-verify` runs in `framework:verify:cheap` and exits 1 on any coverage finding.
- Ledger: 10 real `contracts-verify` rows, one a table kind. No project state stores these findings, so no stopped project needs continuation.
- Existing tests pass: `contracts-verify.test.ts` and `extension-verify-gates.test.ts` 97 of 97 (proof P-PC1).

