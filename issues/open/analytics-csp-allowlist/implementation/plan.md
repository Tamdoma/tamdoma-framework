# Implementation Brief

Issue root: `issues/open/analytics-csp-allowlist/`
Inherited planning brief: `issues/open/analytics-csp-allowlist/planning/plan.md`

> This implementation brief is a scaffold. It is populated after planning synthesis is approved and implementation planning begins. Do not execute from it until the issue reaches `I-ready`.

## Inherited Intent Snapshot

- Requested change: Complete and single-source the analytics provider→origin CSP map, and add a step that verifies the emitted CSP permits the enabled providers.
- Execution outcome sought: To be finalized from approved planning synthesis.
- Why this implementation matters now: A framework-built site shipped with GA4 beacons silently blocked; the defect recurs across every allowlist-CSP site by construction.
- Constraints and exclusions: Transport-agnostic; excludes nonce/hash and `unsafe-inline` decisions; excludes the already-patched affected site.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Pending planning approval.

## Implementation Scope

Pending planning synthesis and approval.

## Non-Goals

Pending planning synthesis and approval.

## Deliverables

Pending planning synthesis and approval.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning synthesis and approval.

## Ordered Execution Structure

Pending planning synthesis and approval.

## Review Addendum

Pending.

## Regression Checklist

Pending planning synthesis and approval.

## Rollout Notes

Pending planning synthesis and approval.

## Done Means

Pending planning synthesis and approval.

## Grounding Anchors

- Inherited from `planning/plan.md`; re-resolve against live surfaces at implementation-planning time.

## Doc/Code Tensions

None observed during the planning grounding pass — to be re-verified during the implementation grounding pass.

## Addendum Log

- 2026-07-01 — Implementation scaffold created during seed import. Awaiting planning approval before implementation planning.
