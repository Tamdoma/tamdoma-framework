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

- **Implementation brief scaffold vs. lifecycle state (implementation pass)**: This brief still says planning is pending and lists several sections as pending planning approval, but the authoritative lifecycle state is `I-draft` and the planning brief is synthesized. Implementation synthesis must rewrite this file into the execution contract before the issue can move to `I-ready`.
- **Planning BaseLayout head-slot assumption vs. kit template (implementation pass)**: The planning brief resolved Fork D by adding a one-line head slot because the reduced `whole-skill-default.md` snippet exposes only `title`/`description`. The same live surface also says to load `kit/pattern-layout-template.astro`, and that kit template already exposes `noIndex?: boolean`, emits the robots directive in `<head>`, and already contains `<slot name="head" />`. Implementation must confirm the dispatch path emits the kit template before adding any layout seam; if it does, no duplicate `BaseLayout` change is needed.
- **Single-writer primitive wording vs. existing finalize partition (implementation pass)**: Planning said no existing primitive owns once-per-build shared page output. Live `dev-build-astro` already has a `finalize/` partition with `finalize/content-extraction-finalize` for single-writer work after batches. The missing primitive is specifically a `finalize/page-assembly-finalize` leaf and page-assembly scope registration, not a new partition concept.
- **Gate registration vs. blueprint Phase Contracts (implementation pass)**: The planning brief forbids per-blueprint behavior edits and calls for one `verification-gates.json` registration. Live website blueprints also carry Phase Contract rows for some skill-gate scripts. Implementation synthesis must verify whether `framework:verify` accepts registry-only coverage for the new 404 gate or requires narrow Phase Contract rows; if rows are required, they should be treated as gate-registration plumbing, not blueprint-specific 404 behavior.
- **Exact robots directive vs. kit `noIndex` prop (implementation rebuttal pass)**: The kit layout's existing `noIndex?: boolean` prop emits `content="noindex, nofollow"`, while the planning acceptance text requires `noindex` in the document head. If exact robots semantics matter, implementation should use the existing named head slot from `404.astro` with `content="noindex"` rather than the broader `noIndex` prop.

## Addendum Log

- Scaffold created during issue import from seed `issues/open/P-draft-build-missing-404.md`.
