# Implementation Brief

Imported seed: `issues/phase-transition-checkpoint.md`
Inherited from: `planning/plan.md` (pending planning synthesis)

## Inherited Intent Snapshot

Requested change: Bind a deterministic commit-and-best-effort-push checkpoint to every pre-merge lifecycle phase transition in the global skill trees.

Execution outcome sought: A `transition` capability in the payload `lifecycle.ts` performs the guarded state write and then stages, commits, and (on a managed worktree branch) best-effort pushes the change; the three lifecycle skills route their durable advances through it.

Why this implementation matters now: Until this lands, every issue accumulates uncommitted work in its worktree for its entire life, with no per-phase checkpoint and no off-machine backup before `D-merge`.

Constraints and exclusions: Do not touch `merge-issue`. Never auto-push `main`. No broad try/catch or success-shaped error handling. No real-remote push in self-test. Byte-identical payload and parallel prose across both trees.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Implementation begins only after planning synthesis resolves the four planning forks and the issue is explicitly advanced to `I-ready`.

## Implementation Scope

To be finalized from the approved `planning/plan.md`. Expected surfaces: the payload `lifecycle.ts` (`transition` verb + commit/push helpers), the `consult-issue` / `implement-issue` / `check-issue` SKILL.md transition prose, and the `runSelfTest` fixture lane — each applied identically in `~/.claude/skills/` and `~/.codex/skills/`.

## Non-Goals

- `merge-issue` commit/push behavior.
- Consumer-application changes.

## Deliverables

Pending planning synthesis. Tracks the planning deliverables: checkpoint primitive, three skill prose edits, fixture coverage, cross-tree parity.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning synthesis. Candidate risks carried from planning: main-side state-mirror handling, push-status vocabulary drift from `merge-issue`, and fixture-lane remote isolation.

## Ordered Execution Structure

Pending planning synthesis.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending planning synthesis. Will carry forward the planning preservation constraints: illegal-transition guard, `created` preservation, series-vs-physical assertions, no `main` auto-push, no real-remote self-test push.

## Rollout Notes

Propagation to already-initialized consumer repos rides the normal framework-update path (re-stamping `issues/.scripts/`); it is not per-app work.

## Done Means

Pending planning synthesis.

## Addendum Log

- Scaffolded during seed import. Implementation content is filled after planning synthesis advances the issue toward `I-ready`.
