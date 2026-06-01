# Implementation Brief — relocate-issues-open

Not yet active. Implementation planning begins only after planning is synthesized and the operator approves advance to `I-draft`.

## Inherited Intent Snapshot

- **Requested change:** Relocate active issue/series folders under `issues/open/`, leaving only machinery at the `issues/` root, and delete each whole issue/series folder plus its originating flat seed on merge.
- **Execution outcome sought:** Machinery-only `issues/` root; `issues/open/` holds exactly the in-flight working set and empties as issues resolve; merged records survive in git history only.
- **Why this implementation matters now:** The `issue-state-refactor` series has integrated; its path logic and merge automation are fresh, making the single-point relocation and the delete-on-merge hook cheapest now.
- **Constraints and exclusions:** Deletion not archiving; whole-issue/series removal only, never partial leaves; no semantic change to phases, transition order, dual-consult planning, or worktree isolation; carried over from `planning/plan.md` once synthesized.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Synthesized planning decision resolving Fork A (path model) and Fork B (seed-path recording), plus operator approval to advance.

## Implementation Scope

To be filled from the synthesized planning decision.

## Non-Goals

To be filled from the synthesized planning decision.

## Deliverables

To be filled from the synthesized planning decision (repo-tracked code/docs and global-skill-prose lanes kept separate).

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

To be filled from the synthesized planning decision.

## Ordered Execution Structure

To be filled from the synthesized planning decision.

## Review Addendum

Pending.

## Regression Checklist

To be filled from the synthesized planning decision.

## Rollout Notes

To be filled from the synthesized planning decision.

## Done Means

To be filled from the synthesized planning decision.

## Addendum Log

- 2026-06-01 — Placeholder implementation brief seeded during issue import. State `P-draft`.
