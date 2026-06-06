# Implementation Brief

Issue root: `issues/open/pr-angle-library/`

## Inherited Intent Snapshot

- **Requested change:** Reconcile the merged `data-led-pr-campaign` angle phases (04/05) with the `digital-pr-angles` reference library, library precedence on conflict, by editing the merged runtime-pack surfaces (Option Y). The reference library foundation is already built.
- **Execution outcome sought:** Phases 5/6/7/8 reconciled into `filled-prompt.md` (`Dormant Overlay`, `Anti-Index Steering`), `angle-options.md`, and `selected-angle.md`, with the contradictory 15-criterion scorer removed.
- **Why this implementation matters now:** Without reconciliation the prompt carries two contradictory angle methodologies.
- **Constraints and exclusions:** Zero-writers contract; no `force_load`; no installed master prompt; no client-specific data; keep `schemas/filled-prompt.schema.json` valid; do not edit open leaves' design.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing prompt content when safe instead of layering parallel paths.
- **Execution trigger:** Operator starts this in a separate session.

## Implementation Scope

- Edit merged surfaces under `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/`: `filled-prompt.md`, `angle-options.md`, `selected-angle.md`.

## Ordered Execution Structure

1. Read the three library docs in full plus master-prompt Phases 4–8 and 20.
2. Reconcile Phase 5 (format menu ⟵ F01–F25 + high-probability formulas) into `angle-options.md` + `filled-prompt.md` overlay.
3. Reconcile Phase 6 (generation ⟵ extraction Steps A–E + human-unit conversion) into `filled-prompt.md` `Dormant Overlay`.
4. Reconcile Phase 7 (scoring ⟵ ≥80 matrix + kill rules + scorecard) into `angle-options.md`; remove the 15-criterion weighted scale.
5. Reconcile Phase 8 (selection ⟵ present-to-operator) into `selected-angle.md`.
6. Record each library-precedence override in `INDEX.md`.

## Regression / Verification Checklist

- [ ] `bun issues/.scripts/lifecycle.ts --audit-bridge` green.
- [ ] `schemas/filled-prompt.schema.json` still validates `filled-prompt.md`.
- [ ] No second scoring system / formula menu remains.
- [ ] No client-specific data in any framework surface.
- [ ] `bun run hooks:typecheck` if any `.ts` is touched (none expected).

## Rollout Notes

- Commit with explicit pathspecs (concurrent main-branch writer active).

## Done Means

- Merged Phases 5/6/7/8 reconciled into the 05s surfaces, library precedence, with verification passing.

## Review Addendum

Pending.

## Addendum Log

- 2026-06-06: Implementation scaffold seeded; execution deferred to a separate operator session.
