# Implementation Brief — client-changelog-skill

Implementation planning has not started. This brief is seeded from planning and activates only after planning is approved (`P-synth → I-draft`).

## Inherited Intent Snapshot

- **Requested change:** Build the `cast-draft-changelog` skill through `meta-create-skill`, per the approved planning decision.
- **Execution outcome sought:** A registered, user-invocable `cast` skill that authors a self-verified, honest, conditionally link-proofed client changelog from session context + real modified files.
- **Why this implementation matters now:** Closes the `cast`-domain gap so client-changelog authoring stops being ad-hoc inline work.
- **Constraints and exclusions:** No `change_surface` field, no central type registry, no live link fetch, no publishing/deploy, client-facing only, in-skill verification only.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Reuse `humanizer-validator`, the `cast` deliverables home, and the `cast-pbn-status-report` self-verification pattern rather than inventing parallels.
- **Execution trigger:** Populated after planning synthesis is approved and implementation consultants have positioned and rebutted.

## Implementation Scope

Pending — carried from planning scope once implementation planning begins.

## Non-Goals

Pending — carried from planning non-goals.

## Deliverables

Pending — the generated `cast-draft-changelog` skill folder, its verification fixtures, and the `reference-index.md` registration.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending — see planning `claude.md`/`codex.md` risk sections for the seed set (session-context access, cross-workspace modified-files reconciliation, link derivation, humanizer false-positives).

## Ordered Execution Structure

Pending — ordered steps authored during implementation planning.

## Review Addendum

Pending.

## Regression Checklist

Pending — will include `skills:scan`, `hooks:typecheck`, `framework:verify`, the `meta-create-skill` two-trial self-test, and preservation of `cast-pbn-status-report`, the batch schema, and the humanizer contracts.

## Rollout Notes

Pending.

## Done Means

Pending.

## Grounding Anchors

- Inherited from `planning/plan.md`; re-resolved during implementation planning.

## Doc/Code Tensions

None observed during the implementation grounding pass (implementation planning has not started).

## Addendum Log

- 2026-07-01 — Implementation scaffold seeded during issue import. Inert until planning is approved.
