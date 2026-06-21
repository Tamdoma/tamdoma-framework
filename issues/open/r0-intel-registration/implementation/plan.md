# Implementation Brief

Imported seed: `issues/open/r0-intel-method-index-registration.md`
Sibling planning brief: `issues/open/r0-intel-registration/planning/plan.md`

## Inherited Intent Snapshot

**Requested change:** Register the seven `r0-intel-method/` component-library docs in `.claude/docs/reference-index.md` with one per-file row each.

**Execution outcome sought:** `bun issues/.scripts/audit-reference-index-drift.ts <base> <head>` returns zero drift rows for the `r0-intel-method/` path and `bun run framework:verify` stays green.

**Why this implementation matters now:** It is the operator-approved patch owner that lifts the `11s-integration-qa` hold without reopening the terminal `D-merge` leaf `04p-intel-method`.

**Constraints and exclusions:** Edit only `.claude/docs/reference-index.md`. Do not touch the component docs, the `INDEX.md` row, the integration-QA leaf, any merged `strategy-7r-audit` leaf, the audit script, or `issues/config.yaml`.

**Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means seven additive rows in the established format — no new structure.

**Execution trigger:** Planning synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

- One file: `.claude/docs/reference-index.md`.
- Seven additive pipe-table rows for the component docs, placed after the `r0-intel-method/INDEX.md` row.

## Non-Goals

- No directory-row alternative (it does not clear the audit).
- No edit to the `INDEX.md` row or any unrelated row.
- No change to the audit script or config.

## Deliverables

- Seven new reference-index rows.
- Clean drift audit for the `r0-intel-method/` path.
- Green `framework:verify`.

## Complexity Posture

Lowest-net-complexity additive edit. No new abstraction, no parser change, no config change.

## Risks

- Directory-row no-op trap (see planning `## Doc/Code Tensions`).
- Row-format drift making a row invisible to the audit parser.
- Accidental edit to a neighboring row.

## Ordered Execution Structure

1. Read the seven component docs to source honest Purpose cells.
2. Insert seven backtick-pathed rows after reference-index.md line 180, matching neighbor format.
3. Run the drift audit over `indexed_scopes`; confirm zero `r0-intel-method/` rows.
4. Run `bun run framework:verify`; confirm green.
5. Diff-review `reference-index.md`; confirm only seven additive rows changed.

## Review Addendum

Pending implementation review.

## Regression Checklist

- [ ] `INDEX.md` row unchanged.
- [ ] No row outside the seven additions changed.
- [ ] Drift audit clean for `r0-intel-method/`.
- [ ] `framework:verify` green.

## Rollout Notes

After this lands, re-run check-issue / the A2 audit on `11s-integration-qa` to lift its hold.

## Done Means

Seven per-file rows registered, drift audit clean for the path, framework verification green.

## Grounding Anchors

- `.claude/docs/reference-index.md`
- `issues/.scripts/audit-reference-index-drift.ts`
- `.claude/skills/_shared/libraries/r0-intel-method/`

## Doc/Code Tensions

Inherited from planning: the single covering directory row does not clear the audit because a same-parent `INDEX.md` file row suppresses `findCoveringDirectoryRow`. No new tension observed (implementation planning not yet run).

## Addendum Log

- 2026-06-21 — Implementation scaffold seeded during import; awaits planning approval before implementation consult passes.
