# Implementation Brief — page-indexability-contract

> This brief is a scaffold. It is populated after planning is synthesized and
> approved (`P-synth` → `I-draft`). Do not execute from it until it is
> `I-ready`.

## Inherited Intent Snapshot

- **Requested change:** Inherited from `planning/plan.md` — one per-page
  indexability declaration driving robots meta and sitemap membership coherently
  across every framework-built site.
- **Execution outcome sought:** To be finalized from the approved planning
  decision.
- **Why this implementation matters now:** The build ships the exact defect the
  technical-SEO audit is designed to catch; the fix belongs in shared
  kit/subroutine contracts, not per-site.
- **Constraints and exclusions:** No change to 404 noindex behavior or sitemap
  file layout; no per-site hand-editing as the mechanism; reconcile with the
  already-existing `sitemap-shape` gate rather than duplicating it.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies
  the issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths — in particular reuse `_shared/libraries/meta-slice`, the
  existing post-build hook pattern, and the existing `sitemap-shape` gate.
- **Execution trigger:** Populated once planning forks A–D are resolved and the
  issue is marked execution-ready.

## Implementation Scope

To be finalized from the approved planning decision. Expected surfaces:
`kit/pattern-layout-template.astro`, `kit/pattern-astro-config-template.mjs`,
`subroutines/finalize/page-assembly-finalize.md`,
`subroutines/phases/whole-skill-default.md`, `libraries/seo-structured-data.md`,
`verification-gates.json` / `scripts/verify-sitemap.js` and fixtures.

## Non-Goals

Inherited from planning: flat-vs-chunked sitemap layout, 404 behavior change,
per-site remediation.

## Deliverables

To be finalized from the approved planning decision.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape,
or remove existing code when safe instead of layering parallel paths.

## Risks

To be finalized from the approved planning decision.

## Ordered Execution Structure

To be finalized from the approved planning decision.

## Review Addendum

Pending.

## Regression Checklist

To be finalized from the approved planning decision.

## Rollout Notes

To be finalized from the approved planning decision.

## Done Means

To be finalized from the approved planning decision.

## Addendum Log

- Scaffold created during seed import materialization; awaiting planning
  synthesis and approval before population.
