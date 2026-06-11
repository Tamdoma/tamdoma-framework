# Implementation Plan

## Inherited Intent Snapshot

- Requested change: Commit the implementation worktree branch durably — at the latest when the operator approves the transition to `D-merge` — instead of leaving all work uncommitted until `merge-issue` NORMALIZE.
- Execution outcome sought: Approved issues always present a real, committed branch delta to `merge-issue`; the recurring "ancestor of main / fast-forward 0 commits / deliverables absent from HEAD" misread stops.
- Why this implementation matters now: Recurring on every merge; `automate-pages-deploy` is live-stuck in `D-merge` with deliverables existing only as uncommitted worktree files.
- Constraints and exclusions: Control-root state authority unchanged; `.claude`/`.codex` skill mirrors stay role-swap-identical; payload origin and stamped scripts stay byte-identical via `sync-payload.ts`.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Pending planning synthesis approval and implementation consult round.

## Implementation Scope

To be synthesized from the planning decision (Forks A, B, C in `planning/plan.md`).

## Non-Goals

Inherited from `planning/plan.md` Non-Goals.

## Deliverables

To be synthesized after planning approval.

## Risks

To be synthesized after planning approval.

## Ordered Execution Structure

To be synthesized after planning approval.

## Review Addendum

(none yet)

## Regression Checklist

Inherited baseline from planning Workstream 3; to be expanded at implementation synthesis.

## Rollout Notes

To be synthesized after planning approval.

## Done Means

Inherited from `planning/plan.md` Done Means.

## Addendum Log

- 2026-06-11: Scaffold created at issue creation; awaiting planning synthesis.
