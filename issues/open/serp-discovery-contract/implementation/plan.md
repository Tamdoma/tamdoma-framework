# Implementation Brief

Issue root: `issues/open/serp-discovery-contract/`
Seed: `issues/open/serp-discovery-contract.md`

## Inherited Intent Snapshot

- **Requested change**: Realign `analysis/competitor-discovery`'s external SERP contract (endpoint, parameters, response parsing) to the live Ahrefs v3 SERP API as one unit, and stop deriving the `country` parameter from a location token.
- **Execution outcome sought**: API-mode discovery returns competitors (or a clean empty set) without a SERP API error, sends a valid country code, and ships docs that match the corrected live surface, plus an offline guard.
- **Why this implementation matters now**: Inherited from planning — the defect is deterministic on every API-mode run and silently forces target-only audits.
- **Constraints and exclusions**: Inherited from planning — one coherent contract unit; preserve correct discovery logic; never use location tokens as country codes; exclude in-flight-run remediation.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Mirror the established `data/ahrefs-anchors-pull` contract pattern rather than inventing a parallel one.
- **Execution trigger**: Planning is synthesized and approved, both forks resolved, and the issue is marked execution-ready.

## Implementation Scope

Pending planning approval. Will translate the approved planning checklist into ordered execution steps against `competitor-discovery.md` and the skill's `tests/` tree.

## Non-Goals

Inherited from planning: no sibling-leaf changes, no discovery-heuristic changes, no in-flight-run remediation, no URL-only swap.

## Deliverables

Pending planning approval.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending.

## Regression Checklist

Pending planning approval.

## Rollout Notes

Pending planning approval.

## Done Means

Pending planning approval.

## Grounding Anchors

- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-discovery.md`
- `.claude/skills/test-audit-backlink-portfolio/subroutines/data/ahrefs-anchors-pull.md`

## Doc/Code Tensions

None observed during the planning grounding pass; implementation grounding pass pending.

## Addendum Log

- 2026-06-08 — Implementation scaffold created during seed import. Held pending planning synthesis and approval.
