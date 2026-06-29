# Implementation Brief — indexer-response-contract

> Awaiting approved planning synthesis. Seed and decisions inherited from
> `../planning/plan.md`; this brief is finalized after planning is approved to
> advance (`P-synth → I-draft`).

## Inherited Intent Snapshot

- **Requested change:** Align the Monkey Indexer submit-response model to the
  captured live schema and make multi-batch submission cumulative and resumable.
- **Execution outcome sought:** Successful submits parse as success, every batch of
  a >50-URL run submits, accepted URLs and tracking IDs are reported faithfully, and
  a mid-run halt is resumable without re-paying.
- **Why this implementation matters now:** The live parser converts every paid
  success into a false `SERVER_ERROR` and silently drops everything past batch 1.
- **Constraints and exclusions:** Model the real schema exactly from the captured
  body; no permissive/fallback parsing; preserve the credential boundary, redaction,
  and one-line stdout JSON contract; the operational 42-URL remediation is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the
  issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths.
- **Execution trigger:** Begins when the issue is `I-ready`.

## Implementation Scope

Inherited from `../planning/plan.md` (`## Scope`). Finalized at `I-draft`.

## Non-Goals

Inherited from `../planning/plan.md` (`## Non-Goals`).

## Deliverables

Inherited from `../planning/plan.md` (`## Deliverables`).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or
remove existing code when safe instead of layering parallel paths.

## Risks

Inherited from `../planning/claude.md` (`# Risks`); finalized at synthesis.

## Ordered Execution Structure

To be written at `I-draft` from the approved planning synthesis.

## Review Addendum

Pending.

## Regression Checklist

Pending — sourced from `../planning/plan.md` (`### Verification`).

## Rollout Notes

Pending.

## Done Means

Inherited from `../planning/plan.md` (`## Done Means`).

## Addendum Log

- 2026-06-29: Placeholder scaffold created during issue import.
