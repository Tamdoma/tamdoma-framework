# Brief: phase-contract-tables

## What

The 20 Phase Contracts table findings stop refusing, and the tables and the duty to write them are deleted, in blueprints and extensions. `contracts-verify` and the extension gate scan stop parsing Phase Contracts and Coverage tables; `validateBlueprintRows` and `BLUEPRINT_ROW_MISSING` go with the literal strings it required inside those sections. The three route checks (`checkPhaseRoutes`, `checkMockupPublicationRoute` and their three finding kinds) stay and keep refusing a bad route. The 13 blueprint sections, the 5 extension Coverage tables, the 11 test fixture extension tables and every authoring instruction to write, repair or point at them are deleted. (B,C,D)

## Why

The tables are a second description of what the gates do. No running project reads them; only the merge check does, with 20 finding kinds such as a missing row or a duplicate label, and authoring skills must keep them in step. The operator chose deletion (forks/named-removals.md Taken 5a).

## Done-criteria

1. `contracts-verify` passes on a blueprint and on an extension that carry no Phase Contracts or Coverage section, and neither it nor the extension gate scan can emit any of the 20 table finding kinds or `BLUEPRINT_ROW_MISSING`.
2. A missing phase route, an unknown phase route and a Lens review route without `connectors/publish` are still refused, for a blueprint and for an extension.
3. `scan-section-shape-alignment` still refuses a real section-shape mismatch.
4. No blueprint, extension definition, extension test fixture or authoring instruction (the `meta-create-blueprint`, `meta-update-skill-subroutines` and `meta-create-extension` skills, `.claude/extensions/README.md`, the orchestrator's `compact-boundary-resume.md`, the framework docs) carries a Phase Contracts or Coverage table, tells an author to write, update or repair one, or halts for one (`PHASE_CONTRACT_UPDATE_REQUIRED`). (B,C,D)
