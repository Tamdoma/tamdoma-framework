# Seeded Framework Issue

## User Intent Snapshot

A normal seeded framework issue should still import through the existing single-issue consult path.

## Observed Symptom

This fixture intentionally has no series breakdown marker.

## Expected Behavior

`consult-issue` creates one canonical `issues/P-draft-fixture-ordinary/` issue root.

## Violated Framework Intent

The series materialization branch must remain opt-in.

## Why This Is Framework-Owned

The fixture covers the framework lifecycle import behavior.

## Broken Systemic Contract

Single-issue seed import must not regress when complex-series support is added.

## Scope Of The Framework Problem

Only ordinary portable seed import is in scope.

## Recommended Direction

Import this fixture through the unchanged single-issue scaffold path.

## Acceptance Criteria

The scaffold contains planning and implementation folders with `plan.md`, `claude.md`, and `codex.md`.

## Constraints And Exclusions

Do not create `SERIES.md` or phase folders for this fixture.

## Sanitized Evidence Summary

No consumer-specific evidence is needed for this regression fixture.
