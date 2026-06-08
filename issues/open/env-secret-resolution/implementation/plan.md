# Implementation Brief — env-secret-resolution

Seed: `issues/open/env-secret-resolution.md`
Planning brief: `issues/open/env-secret-resolution/planning/plan.md`

> This brief is a scaffold. It is filled in after planning synthesis is approved and the issue advances to implementation. Its scope (leaf count, resolver placement, verification mode) inherits the planning grill's resolution of Forks A–C.

## Inherited Intent Snapshot

- Requested change: Resolve external-API secrets from `.env` via bun/`process.env`, with no shell ceremony.
- Execution outcome sought: In-scope external-API leaves authenticate from a `.env`-loaded bun context, never from shell-inherited environment.
- Why this implementation matters now: Operator-supplied keys silently fail to reach non-interactive subshells today, halting credential leaves as "missing key."
- Constraints and exclusions: Reuse the established `process.env` resolution + redaction; no bespoke loader; no weakened redaction; no silent ambient fallback; exclude the surfacing run and one-off local fixes.
- Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- Execution trigger: Planning synthesis approved and the issue is execution-ready.

## Implementation Scope

Pending — inherits the planning grill's resolution of leaf count (Fork A) and resolver placement (Fork B).

## Non-Goals

Pending — carried from planning non-goals.

## Deliverables

Pending.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending.

## Ordered Execution Structure

Pending.

## Review Addendum

Pending.

## Regression Checklist

Pending.

## Rollout Notes

Pending — informed by the verification mode (Fork C) and any blast radius into `dev-cf-pages-deploy` (Fork B).

## Done Means

Pending.

## Addendum Log

- 2026-06-08: Scaffold created during seed import.
