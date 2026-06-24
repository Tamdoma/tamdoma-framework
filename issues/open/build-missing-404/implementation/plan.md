# Implementation Brief — build-missing-404

Seed: `issues/open/P-draft-build-missing-404.md`
Planning brief: `planning/plan.md`

> This brief is a placeholder until planning is synthesized and approved. The execution detail below inherits the planning decisions and will be finalized once Forks A–D are resolved.

## Inherited Intent Snapshot

- **Requested change**: Generate a default `404.astro` in the dev build so every website blueprint ships `dist/404.html`.
- **Execution outcome sought**: The development sub-phase that runs for every blueprint emits a `BaseLayout`-based, non-indexable 404 page with valid navigation, without overwriting project overrides.
- **Why this implementation matters now**: Live launches shipped without a 404; unmatched URLs returned 200 with homepage content and caused SEO phantom-page indexing.
- **Constraints and exclusions**: Smallest net change covering all blueprints; no hosting config, no SSR, no 500 pages, no per-blueprint edits, no overwrite of existing `src/pages/404.astro`.
- **Complexity posture**: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.
- **Execution trigger**: Begins once planning is synthesized and the issue reaches `I-ready`.

## Implementation Scope

Pending planning approval. Expected surfaces (subject to Fork A): `dev-build-astro/subroutines/phases/page-assembly.md`, possibly `whole-skill-default.md`, possibly `libraries/seo-structured-data.md`, possibly `verification-gates.json`.

## Non-Goals

Inherits planning non-goals.

## Deliverables

Pending planning approval.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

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

Pending planning approval.

## Grounding Anchors

- `.claude/skills/dev-build-astro/subroutines/phases/page-assembly.md`
- `.claude/skills/dev-build-astro/subroutines/phases/whole-skill-default.md`
- `.claude/skills/dev-build-astro/verification-gates.json`

## Doc/Code Tensions

None observed during the planning grounding pass beyond those recorded in `planning/plan.md`.

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
