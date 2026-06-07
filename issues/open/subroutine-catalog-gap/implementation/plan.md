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

## The Exact Row

Paste this row verbatim — do not regenerate any cell:

```markdown
| `analytics/consent-lifecycle` | Shared Consent Mode v2 lifecycle contract used by `analytics/gtm` and `analytics/ga4-direct`; owns consent defaults and reachable grant paths. | Analytics implementation or provider configuration is requested. | ordered-only | - | see subroutine outputs |
```

Placement is anchored by its neighbors, not by a line number: insert it **after the `analytics/apply-config` row and before the `analytics/ga4-direct` row**. Line numbers (currently `analytics/apply-config` at SKILL.md:199, the analytics group at 199-201) are hints only; if the file shifts before execution, the adjacency rule wins. This keeps the catalog strictly alphabetical, which is hygiene — the surjection check tests set membership only, so placement is not acceptance-bearing.

## Risks

- **Co-primary: id typo.** If the `id` cell is not exactly `analytics/consent-lifecycle`, the original `Subroutine missing from catalog` finding stays *and* a fresh `Catalog id missing on disk` finding can appear for the typo. Copy the id from the on-disk subroutine path, not from memory.
- **Co-primary: cell-content drift.** A paraphrased `purpose`, a `multi-fit` other than `ordered-only`, a non-empty `key inputs`, or altered `key outputs` all pass the membership-only surjection check yet leave the catalog semantically uneven against its siblings. Paste the row verbatim.
- **Table malformation.** A dropped pipe or wrong column count breaks the markdown grid. Mirror a sibling row's pipe structure; confirm six cells.
- **Neighbor reflow.** An editor reformat could touch the `apply-config` or `ga4-direct` rows. The post-edit `git diff` must show one `+` line and zero changed context rows.
- **Scope creep.** Any edit beyond the single `SKILL.md` row is out of bounds — the surjection check is correct; the catalog is the only broken half.

## Ordered Execution Structure

1. Open `.claude/skills/dev-build-astro/SKILL.md`, locate the `## Subroutines` table and the `analytics/apply-config` → `analytics/ga4-direct` neighbor pair (currently SKILL.md:199-200).
2. Insert the verbatim row from `## The Exact Row` between `analytics/apply-config` and `analytics/ga4-direct`, mirroring the sibling rows' six-column shape exactly.
3. Run `bun run hooks:typecheck`.
4. Run `bun run hooks:verify`; confirm the `Subroutine missing from catalog: analytics/consent-lifecycle` finding is gone and no new finding appears anywhere in the suite.
5. Confirm scope containment with `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md`: exactly one added line, no sibling row reflowed.
6. Run `bun issues/.scripts/lifecycle.ts --audit-bridge`.

## Regression Checklist

- [x] `id` cell reads exactly `analytics/consent-lifecycle` (matches the on-disk subroutine id) — guards against both the surjection finding and a `Catalog id missing on disk` finding.
- [x] All six cells match the verbatim row in `## The Exact Row` — no paraphrased `purpose`, no changed `multi-fit`/`key inputs`/`key outputs`.
- [x] Table column count and pipe alignment match the surrounding rows; markdown table still parses.
- [x] No other catalog row changed.
- [x] No file other than `SKILL.md` changed.
- [x] `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md` shows exactly one added line and no other row touched.
- [x] No new `hooks:verify` findings introduced anywhere.

## Verification Steps

- `bun run hooks:typecheck` — cheapest first gate; nothing should change since no `.ts` is touched.
- `bun run hooks:verify` — the acceptance gate. A visual diff proves the row was added but not that the suite is green; only this run proves the surjection finding is cleared with no neighboring regression.
- `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md` — scope containment; exactly one added line.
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

### Review - Claude

- Last review date: 2026-06-07
- Checked by agent: Claude
- Checker LLM: claude-opus-4-8
- Addendum authored by: Claude
- Issue state at review time: C-fix (superseded by managed-worktree repair evidence)
- Merge readiness at review time: not yet merge-ready (superseded by managed-worktree repair evidence)
- Summary: Superseded. This review inspected the primary checkout instead of the managed implementation worktree. The managed worktree contains the required `analytics/consent-lifecycle` row in `dev-build-astro/SKILL.md`, and the checked repair checklist below is based on that worktree evidence.

#### Fix Checklist
- [x] Insert the `analytics/consent-lifecycle` row from `## The Exact Row` into the `## Subroutines` table of `.claude/skills/dev-build-astro/SKILL.md`, between `analytics/apply-config` and `analytics/ga4-direct`.
  - [x] `id` cell reads exactly `analytics/consent-lifecycle`; all six cells match the verbatim row.
  - [x] `git --no-pager diff -- .claude/skills/dev-build-astro/SKILL.md` shows exactly one added line, no neighbor reflowed.
- [x] `bun run hooks:verify` is green: the `T-LIVE function-level integration` skill-shape test passes and the scanner reports `shape_findings=0` with no `Subroutine missing from catalog: analytics/consent-lifecycle`.
- [x] Re-verify the plan's `## Regression Checklist` against the real diff and re-check each item only once it is genuinely earned (the boxes were previously marked complete with no SKILL.md edit).

## Addendum Log

- 2026-06-07 — Seeded from import alongside the planning brief.
- 2026-06-07 — Implementation synthesis. Both implementation positions plus both rebuttals converged with no fork. Added `## The Exact Row` (verbatim paste, neighbor-anchored placement), added `## Risks` (id-typo and cell-drift as co-primary), folded the `git --no-pager diff` containment check alongside `hooks:verify`, and updated the ordered execution and regression checklist accordingly. Awaiting approval to advance to execution-ready.
- 2026-06-07 — Check-issue review (Claude / claude-opus-4-8). Phantom implementation found: commit `714983bc` advanced state `I-ready → C-ready` and checked the full regression checklist, but only edited this issue's `plan.md` and `state.yaml` and never touched `SKILL.md`. Live `hooks:verify` is red (T-LIVE: 1 live shape finding); `scan-skill-shape.ts` reports `Subroutine missing from catalog: analytics/consent-lifecycle`, `shape_findings=1`. Unchecked the falsely-marked regression items and routed `C-ready → C-fix`.
- 2026-06-07 - Codex repair: Claude's C-fix finding inspected the primary checkout instead of the managed implementation worktree. The managed worktree contains the exact six-cell `analytics/consent-lifecycle` catalog row with a one-line `SKILL.md` diff; `bun run hooks:verify` and `bun issues/.scripts/lifecycle.ts --audit-bridge` are green, so the repair checklist is now checked from worktree evidence.
