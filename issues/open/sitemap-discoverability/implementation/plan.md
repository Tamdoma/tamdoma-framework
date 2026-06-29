# Implementation Brief — sitemap-discoverability

Seed: `issues/open/sitemap-discoverability.md`
Planning brief: `../planning/plan.md`

> Scaffold only. This execution brief is populated after the planning phase is
> synthesized and approved (`P-synth → I-draft`). The forks in
> `../planning/plan.md` (merge mechanism, fallback detection, gate parity source,
> single-vs-split gate) must be resolved before this brief becomes execution-grade.

## Inherited Intent Snapshot

- **Requested change:** Scaffold a single flat `/sitemap.xml` by default, point
  robots.txt at it, and add a blocking sitemap-shape build gate.
- **Execution outcome sought:** To be drawn from the approved planning decision.
- **Why this implementation matters now:** The non-discoverable sitemap shape is
  template-default and ungated; every scaffolded site inherits it.
- **Constraints and exclusions:** Reuse the sitemap integration's page collection
  (no hand-rolled route walker); keep the multi-file fallback above the entry limit;
  the affected site's local remediation is out of scope.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the
  issue. Reuse, reshape, or remove existing code when safe instead of layering
  parallel paths.
- **Execution trigger:** Implementation begins once planning is approved and this
  brief is synthesized to `I-ready`.

## Implementation Scope

Pending planning approval. Expected surfaces:
`.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs`,
`.claude/skills/dev-build-astro/libraries/seo-structured-data.md`,
`.claude/skills/dev-build-astro/scripts/verify-sitemap.js` (new) +
`scripts/fixtures/sitemap/`, `.claude/skills/dev-build-astro/verification-gates.json`,
`.claude/skills/dev-build-astro/subroutines/phases/verification-gates.md`,
root `package.json`, `.claude/docs/reference-index.md`.

## Non-Goals

Pending; inherits the planning non-goals.

## Deliverables

Pending; inherits the planning deliverables.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or
remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning approval.

## Ordered Execution Structure

Pending planning approval.

## Review Addendum

Pending implementation review.

## Regression Checklist

Pending planning approval.

## Rollout Notes

Pending planning approval.

## Done Means

Pending; inherits the planning "Done Means".

## Addendum Log

- Scaffold created during seed import; awaits planning synthesis before population.
