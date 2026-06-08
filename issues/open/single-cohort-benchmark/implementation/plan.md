# Implementation Brief

Issue root: `issues/open/single-cohort-benchmark/`
Seed: `issues/open/single-cohort-benchmark.md`

## Inherited Intent Snapshot

- **Requested change**: Segment the competitive half of `backlink-portfolio-audit` by service line — per-line discovery, per-line benchmark under a per-line lens, per-line reporting — replacing the single global cohort and blended benchmark, while preserving today's single-line behavior.
- **Execution outcome sought**: A multi-line audit yields one cohort and one benchmark per operator-targeted line, reported independently with no cross-line leakage; a single-line client gets byte-equivalent output with no added required input.
- **Why this implementation matters now**: Inherited from planning — the collapse is baked into the shared `competitor-discovery` and `competitor-benchmark` contracts, so every multi-line audit reproduces it.
- **Constraints and exclusions**: Inherited from planning — competitive half only; no single-line regression; operator-supplied competitors as a designed contract, not mid-run manifest editing; preserve the nine-artifact promotion allowlist and disavow non-promotion; honest per-line exclusion records distinct from analyst overrides.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths — extend the existing `cluster_id` taxonomy, locked types, and filter/exclusion records rather than introducing parallel schemes.
- **Execution trigger**: Planning is synthesized and approved, all four forks resolved, and the issue is marked execution-ready.

## Implementation Scope

Pending planning approval. Will translate the approved planning checklist into ordered execution steps across `analysis/competitor-discovery.md`, `analysis/competitor-benchmark.md`, the report renderers, the promotion/diff path, and the skill's `tests/`/`kit/fixtures/` trees.

## Non-Goals

Inherited from planning: no forced series; no target-side analysis; no parallel taxonomy/classifier; no added required input on the single-line path; no promotion-allowlist expansion.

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
- `.claude/skills/test-audit-backlink-portfolio/subroutines/analysis/competitor-benchmark.md`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`

## Doc/Code Tensions

None observed during the planning grounding pass; implementation grounding pass pending.

## Addendum Log

- 2026-06-08 — Implementation scaffold created during seed import. Held pending planning synthesis and approval.
