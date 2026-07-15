# Implementation Brief

## Inherited Intent Snapshot

Requested change: Enforce that schema content changes move the declared `version:` field and make `admin-schema-sync` gate on verifiable content-diff evidence instead of trusting the declared version alone.

Execution outcome sought: An unbumped schema content change is deterministically detected, refused auto-apply, and put in front of the operator; an upstream check fails framework changes that ship schema edits without a bump.

Why this implementation matters now: The open failure mode — a breaking schema change shipped without a bump silently auto-applies — defeats the migration gate the framework exists to provide.

Constraints and exclusions: Tier model semantics unchanged; no prompt-on-every-change; no consumer-app remediation; the exposing enum extension needs no fix.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Pending planning synthesis approval and implementation synthesis.

## Implementation Scope

Pending planning synthesis.

## Non-Goals

Pending planning synthesis.

## Deliverables

Pending planning synthesis.

## Risks

Pending planning synthesis.

## Ordered Execution Structure

Pending planning synthesis.

## Review Addendum

Pending.

## Regression Checklist

Pending planning synthesis.

## Rollout Notes

Pending planning synthesis.

## Done Means

Pending planning synthesis.

## Grounding Anchors

Pending the implementation grounding pass.

## Doc/Code Tensions

Pending the implementation grounding pass.

## Addendum Log

- Scaffolded at issue import from seed `issues/open/schema-version-gating.md`.
