# Implementation Brief

Issue root: `issues/open/framework-patch-durability/`
Status: Awaiting planning synthesis and approval before implementation planning begins.

## Inherited Intent Snapshot

- Requested change: Authorize the documented `/.spec/learnings/patches/` lane in the `.spec/` allowlist and make the pre-update check detect committed local `.claude/` divergence against the upstream merge-base.
- Execution outcome sought: Patches writable through sanctioned tools; `SAFE` unreachable while committed divergence exists; gated update requires acknowledgement before merging over committed at-risk divergence.
- Why this implementation matters now: A consumer holds committed local framework fixes exposed to silent reversion on the next overlapping upstream update.
- Constraints and exclusions: No weakening of `.claude/` upstream-preferred resolution; no blanket `.spec/` allowance; orchestrator-write caller-identity issue stays separate.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and issue advanced to `I-ready`.

## Implementation Scope

To be derived from the approved planning synthesis.

## Non-Goals

Inherited from `planning/plan.md` `## Non-Goals`.

## Deliverables

To be derived from the approved planning synthesis.

## Risks

To be derived during implementation planning.

## Ordered Execution Structure

To be written during implementation planning.

## Review Addendum

Pending.

## Regression Checklist

To be written during implementation planning; must carry forward `planning/plan.md` preservation constraints.

## Rollout Notes

Bootstrap case (lane-authorizing change on a consumer that cannot yet park it in the lane) must receive explicit rollout treatment.

## Done Means

To be finalized during implementation planning.

## Addendum Log

- 2026-07-17: Scaffold created at issue import; awaiting planning approval.
