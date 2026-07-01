# Implementation Brief

Issue root: `issues/open/csp-hints-stylesrc/`
Inherited planning brief: `issues/open/csp-hints-stylesrc/planning/plan.md`

> This implementation brief is a scaffold. It is populated after planning synthesis is approved and implementation planning begins. Do not execute from it until the issue reaches `I-ready`.

## Inherited Intent Snapshot

- Requested change: Add a `style_src` directive class to the analytics CSP-hint generator so a GTM-enabled build's emitted CSP permits GTM's own stylesheet origin — a minimal delta only.
- Execution outcome sought: To be finalized from approved planning synthesis.
- Why this implementation matters now: The generator cannot express a stylesheet origin, so every GTM build blocks GTM's debug badge stylesheet in GTM Preview by construction.
- Constraints and exclusions: Minimal-change scope (only `style_src` + GTM origin); do not modify sibling-owned directives (`script`/`connect`/`img`/`frame`); do not fold into or reopen `analytics-csp-allowlist`; ship the GTM origin in production `style_src`; GA4/Clarity external-stylesheet investigation required (add only if proven); audit-gate coverage conditional on the sibling's gate.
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
