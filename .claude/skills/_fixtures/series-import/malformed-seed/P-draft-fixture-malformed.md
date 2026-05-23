# Seeded Framework Issue

## User Intent Snapshot

A malformed complex-series seed should halt deterministically before creating any scaffold.

## Observed Symptom

The breakdown marker is present, but phase 02 omits `acceptance_independent`.

## Expected Behavior

`consult-issue` reports the malformed field and creates no issue root or series folder.

## Violated Framework Intent

Malformed structured input should not silently fall through to the ordinary single-issue path.

## Why This Is Framework-Owned

The halt behavior belongs to the framework lifecycle skills.

## Broken Systemic Contract

The series breakdown schema requires all three parallelization claims.

## Scope Of The Framework Problem

Only malformed-breakdown halt behavior is in scope.

## Recommended Direction

Use this fixture as the negative malformed case.

### Issue Series Breakdown

```yaml
series_slug: fixture-malformed-series
phases:
  - phase_folder: 01-valid
    parallelization_claim:
      files_disjoint: this phase is structurally complete
      runtime_independent: this phase is structurally complete
      acceptance_independent: this phase is structurally complete
    leaves:
      - leaf_slug: valid-leaf
        leaf_file: P-draft-valid-leaf.md
        summary: Complete leaf.
        scope: Complete scope.
        observed_symptom: Complete observed symptom.
        expected_behavior: Complete expected behavior.
        recommended_direction: Complete direction.
        acceptance_criteria: Complete acceptance.
        constraints_and_exclusions: Complete constraints.
  - phase_folder: 02-malformed
    parallelization_claim:
      files_disjoint: this phase is missing one required sibling field
      runtime_independent: this phase is missing one required sibling field
    leaves:
      - leaf_slug: malformed-leaf
        leaf_file: P-draft-malformed-leaf.md
        summary: Malformed leaf.
        scope: Malformed scope.
        observed_symptom: Malformed observed symptom.
        expected_behavior: Malformed expected behavior.
        recommended_direction: Malformed direction.
        acceptance_criteria: Malformed acceptance.
        constraints_and_exclusions: Malformed constraints.
```

## Acceptance Criteria

The halt names `acceptance_independent` on phase 02.

## Constraints And Exclusions

Do not create any scaffold for this fixture.

## Sanitized Evidence Summary

The malformed field is synthetic and framework-owned.
