# Complex Seed Expected Tree

The parent seed remains unchanged at its original root path.

```text
issues/
  P-draft-fixture-complex.md
  fixture-series-import/
    SERIES.md
    01-authoring/
      P-draft-seed-authoring-lane.md
      P-draft-consult-materializer-branch.md
    02-fixtures/
      P-draft-fixture-pack.md
    03-integration/
      P-draft-reference-index-alignment.md
```

Expected `SERIES.md` shape:

```markdown
# Fixture Series Import - Series Index

Parent seed: `issues/P-draft-fixture-complex.md`

## Phases

### 01-authoring

- Parallelization claim:
  - files_disjoint: seed authoring text and consult materialization text live in separate skill sections
  - runtime_independent: seed authoring guidance can be validated without executing consult materialization
  - acceptance_independent: seed authoring acceptance checks only the authored breakdown schema
- Dependency barrier before next phase: consult materialization should wait until authoring guidance names every required leaf field

| State   | Leaf                         | File                                                   |
|---------|------------------------------|--------------------------------------------------------|
| P-draft | seed-authoring-lane          | `01-authoring/P-draft-seed-authoring-lane.md`          |
| P-draft | consult-materializer-branch  | `01-authoring/P-draft-consult-materializer-branch.md`  |

### 02-fixtures

- Parallelization claim:
  - files_disjoint: fixture files live under a dedicated fixture folder
  - runtime_independent: fixture manifests are static and do not depend on skill file edits at runtime
  - acceptance_independent: fixture acceptance checks expected tree shape and halt shape
- Dependency barrier before next phase: none

| State   | Leaf          | File                                      |
|---------|---------------|-------------------------------------------|
| P-draft | fixture-pack  | `02-fixtures/P-draft-fixture-pack.md`     |

### 03-integration

- Parallelization claim:
  - files_disjoint: sequential single-leaf integration phase
  - runtime_independent: sequential single-leaf integration phase
  - acceptance_independent: sequential single-leaf integration phase
- Dependency barrier before next phase: none

| State   | Leaf                       | File                                                   |
|---------|----------------------------|--------------------------------------------------------|
| P-draft | reference-index-alignment  | `03-integration/P-draft-reference-index-alignment.md`  |
```

Example expected leaf seed:

```markdown
# Series Leaf Seed

Parent seed: `issues/P-draft-fixture-complex.md`
Series: `issues/fixture-series-import/`
Phase: `01-authoring`

## User Intent Snapshot

Add complex-series authoring guidance to seed skills.

## Observed Symptom

Seed skills describe one root seed but do not explain how to author a series breakdown.

## Expected Behavior

Seed skills document the opt-in `### Issue Series Breakdown` schema.

## Scope Of The Leaf

Standard and Tamdoma seed skill authoring lane text.

## Recommended Direction

Add the locked schema under a `## Complex Series Authoring Lane`.

## Acceptance Criteria

The schema marker and nine per-leaf fields appear in both seed variants.

## Constraints And Exclusions

Do not make seed skills write leaf seed files.
```
