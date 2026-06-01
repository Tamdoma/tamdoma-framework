# Implementation Brief

Issue root: `issues/stale-state-read/`
Imported seed: `issues/stale-state-read.md`
Inherited from: `planning/plan.md`

## Inherited Intent Snapshot

- **Requested change:** Add a fresh-read mandate to each phase-gated issue-lifecycle skill's state-resolution step so the lifecycle phase is resolved from a live `state.yaml` read at invocation start, before any phase-gated branch, and any in-context phase value is treated as untrusted until re-read.
- **Execution outcome sought:** A stale, replayed `state.yaml` snapshot can no longer drive a phase-gated halt or transition; the gate follows the live file.
- **Why this implementation matters now:** A compacted `check-issue` run halted with "finish implementation first" off a replayed pre-implementation snapshot; the contract permits this because the wording requires only that the phase come from `state.yaml`, not that the read be fresh-at-decision-time.
- **Constraints and exclusions:** No new lifecycle state; no change to the eight phases or transitions; no `state.yaml` schema or `lifecycle.ts` reader/writer change unless the CLI-helper mechanism is chosen; does not fix the harness replay; no consumer-app remediation. Land in lockstep with `check-verdict-ownership`.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger:** Planning must be synthesized and approved (`I-ready`) before this brief is executed; the enforcement-mechanism fork (skill-text vs. `lifecycle.ts` CLI) and the distribution-path correction must be resolved first.

## Implementation Scope

Pending planning synthesis. Will be populated from the approved `planning/plan.md` decision (the chosen enforcement mechanism, the per-skill edit sites, and the exempt-skill notes).

## Non-Goals

Pending planning synthesis.

## Deliverables

Pending planning synthesis.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning synthesis.

## Ordered Execution Structure

Pending planning synthesis.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending planning synthesis.

## Rollout Notes

Pending planning synthesis.

## Done Means

Pending planning synthesis.

## Addendum Log

- 2026-06-01 — Implementation brief scaffolded during issue import from `issues/stale-state-read.md`. To be populated after planning synthesis and approval.
