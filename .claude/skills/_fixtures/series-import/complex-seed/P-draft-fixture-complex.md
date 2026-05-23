# Seeded Framework Issue

## User Intent Snapshot

The framework documents a series materialization pattern, but seed and consult skills need a fixture that proves a complex parent seed can become phase-grouped leaf seeds.

## Observed Symptom

Complex framework work currently has no fixture that demonstrates a parent seed with multiple phases, parallel leaves, and a final integration leaf.

## Expected Behavior

The fixture should let `consult-issue` materialize one series folder with a `SERIES.md`, numbered phase folders, and flat leaf seed files.

## Violated Framework Intent

Framework lifecycle work should be sliceable into independently consultable issues when the authored breakdown proves disjoint files, runtime independence, and independent acceptance.

## Why This Is Framework-Owned

The behavior lives in global framework lifecycle skills and framework-owned fixture contracts.

## Broken Systemic Contract

The documented `issue-series-structure.md` pattern needs deterministic authoring and materialization evidence.

## Scope Of The Framework Problem

Only the seed-to-consult series materialization path is in scope.

## Recommended Direction

Use this fixture as the positive complex-series case.

### Issue Series Breakdown

```yaml
series_slug: fixture-series-import
phases:
  - phase_folder: 01-authoring
    parallelization_claim:
      files_disjoint: seed authoring text and consult materialization text live in separate skill sections
      runtime_independent: seed authoring guidance can be validated without executing consult materialization
      acceptance_independent: seed authoring acceptance checks only the authored breakdown schema
    dependency_barrier: consult materialization should wait until authoring guidance names every required leaf field
    is_integration_phase: false
    leaves:
      - leaf_slug: seed-authoring-lane
        leaf_file: P-draft-seed-authoring-lane.md
        summary: Add complex-series authoring guidance to seed skills.
        scope: Standard and Tamdoma seed skill authoring lane text.
        observed_symptom: Seed skills describe one root seed but do not explain how to author a series breakdown.
        expected_behavior: Seed skills document the opt-in `### Issue Series Breakdown` schema.
        recommended_direction: Add the locked schema under a `## Complex Series Authoring Lane`.
        acceptance_criteria: The schema marker and nine per-leaf fields appear in both seed variants.
        constraints_and_exclusions: Do not make seed skills write leaf seed files.
      - leaf_slug: consult-materializer-branch
        leaf_file: P-draft-consult-materializer-branch.md
        summary: Add complex-series detection and materialization guidance to consult skills.
        scope: Standard and Tamdoma consult skill portable seed import flow.
        observed_symptom: Consult skills import only one issue folder when a parent seed carries a series breakdown.
        expected_behavior: Consult skills detect a valid breakdown and write a series folder instead of a parent issue folder.
        recommended_direction: Add a nested materialization sub-flow under the portable seed import flow.
        acceptance_criteria: The consult flow writes `SERIES.md`, phase folders, and leaf seed files.
        constraints_and_exclusions: Do not add a runtime parser or new issue runner.
  - phase_folder: 02-fixtures
    parallelization_claim:
      files_disjoint: fixture files live under a dedicated fixture folder
      runtime_independent: fixture manifests are static and do not depend on skill file edits at runtime
      acceptance_independent: fixture acceptance checks expected tree shape and halt shape
    leaves:
      - leaf_slug: fixture-pack
        leaf_file: P-draft-fixture-pack.md
        summary: Add series-import fixtures for complex, ordinary, and malformed seeds.
        scope: `.claude/skills/_fixtures/series-import/`.
        observed_symptom: The framework lacks durable fixture evidence for series materialization.
        expected_behavior: The fixture pack documents expected output for all three import paths.
        recommended_direction: Add three seed fixtures with expected-tree manifests and walkthrough notes.
        acceptance_criteria: README records twelve walkthrough confirmations across variants and roots.
        constraints_and_exclusions: Do not place fixtures under `issues/`.
  - phase_folder: 03-integration
    is_integration_phase: true
    parallelization_claim:
      files_disjoint: sequential single-leaf integration phase
      runtime_independent: sequential single-leaf integration phase
      acceptance_independent: sequential single-leaf integration phase
    leaves:
      - leaf_slug: reference-index-alignment
        leaf_file: P-draft-reference-index-alignment.md
        summary: Register the root issue-series structure contract in the framework reference index.
        scope: `.claude/docs/reference-index.md` Root Artifacts table.
        observed_symptom: `issue-series-structure.md` is a root artifact but is not discoverable through the reference index.
        expected_behavior: Tamdoma lifecycle skills can find the root artifact through the index.
        recommended_direction: Add a Root Artifacts row for `issue-series-structure.md`.
        acceptance_criteria: The row uses the live `Path | Purpose | Related Docs` table shape.
        constraints_and_exclusions: Do not edit `issue-series-structure.md` itself.
```

## Acceptance Criteria

The materializer produces the expected tree recorded in `expected-tree.md`.

## Constraints And Exclusions

This fixture is static evidence only; it is not a runnable parser test.

## Sanitized Evidence Summary

The fixture mirrors the framework-owned seed report shape without consumer-project details.
