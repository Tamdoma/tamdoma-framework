# Implementation Brief

Imported seed: `issues/open/subroutine-catalog-gap.md`
Planning brief: `issues/open/subroutine-catalog-gap/planning/plan.md`

## Inherited Intent Snapshot

- **Requested change**: Add the missing `analytics/consent-lifecycle` row to the `dev-build-astro` `## Subroutines` catalog table in `SKILL.md`.
- **Execution outcome sought**: `bun run hooks:verify` green; the surjection finding `Subroutine missing from catalog: analytics/consent-lifecycle` cleared.
- **Why this implementation matters now**: A non-green verification suite gates framework work on both worktree and control root; the skill shape is invalid until the catalog is surjective again.
- **Constraints and exclusions**: One-row edit to a single `SKILL.md` table only. No subroutine content, dispatch, provider, verification-script, gate-definition, or `scan-skill-shape.ts` changes.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Here that means a single catalog row mirroring the established sibling-row shape — no new convention.
- **Execution trigger**: Planning approved and execution-ready.

## Implementation Scope

- `.claude/skills/dev-build-astro/SKILL.md` — insert one `analytics/consent-lifecycle` row into the `## Subroutines` table.

## Non-Goals

- No edits to `consent-lifecycle.md`, `apply-config.md`, provider subroutines, `verify-consent-lifecycle.js`, `verification-gates.json`, or `scan-skill-shape.ts`.
- No reformatting of unrelated catalog rows.

## Deliverables

- One added catalog row.
- Passing `hooks:typecheck`, `hooks:verify`, and `lifecycle.ts --audit-bridge`.

## Ordered Execution Structure

1. Open `.claude/skills/dev-build-astro/SKILL.md`, locate the `## Subroutines` table and the `analytics/*` rows (199-201).
2. Insert the `analytics/consent-lifecycle` row in analytics-partition order, matching the sibling rows' column shape (`multi-fit: ordered-only`, `key inputs: -`, `key outputs: see subroutine outputs`).
3. Set `purpose` faithful to the subroutine's own `## Purpose`.
4. Run `bun run hooks:typecheck`.
5. Run `bun run hooks:verify`; confirm the surjection finding is gone and no new findings appear.
6. Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Regression Checklist

- [ ] Table column count and pipe alignment match the surrounding rows; markdown table still parses.
- [ ] No other catalog row changed.
- [ ] No file other than `SKILL.md` changed.
- [ ] `scan-skill-shape.ts` emits no `Catalog id missing on disk` finding for the new row (id matches the on-disk subroutine id exactly).
- [ ] No new `hooks:verify` findings introduced anywhere.

## Verification Steps

- `bun run hooks:typecheck`
- `bun run hooks:verify`
- `bun issues/.scripts/lifecycle.ts --audit-bridge`

## Rollout Notes

Documentation-table-only change; no runtime surface affected. Reversible by removing the single row.

## Done Means

`hooks:verify` is green, the surjection finding is cleared, and the diff is exactly one added catalog row in `dev-build-astro/SKILL.md`.

## Framework Anchors

### Skills

- `.claude/skills/dev-build-astro/SKILL.md` — target catalog table.
- `.claude/skills/dev-build-astro/subroutines/analytics/consent-lifecycle.md` — purpose source.

### Documentation

- `.claude/docs/reference-index.md` — configured grounding index.

### Workflow

- None consulted during the planning grounding pass.

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/hooks/scripts/scan-skill-shape.ts` — surjection check guarding this contract.

## Doc/Code Tensions

None observed during the planning grounding pass.

## Review Addendum

Pending implementation phase.

## Addendum Log

- 2026-06-07 — Seeded from import alongside the planning brief.
