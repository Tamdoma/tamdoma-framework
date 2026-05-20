# Meta Verification Coverage — Implementation Brief

## Inherited Intent Snapshot

**Requested change.** Pending planning synthesis. The planning phase resolves four forks (subroutine shape, reader-contract scope, cadence allocation, plan-correspondence dependency) before this brief is rewritten with a concrete execution structure.

**Execution outcome sought.** Pending planning synthesis. Provisional outcome: ship `verify/meta-content-coverage`, extend `verify/content-writing-coverage`, add the render-layer slice vocabulary to `concepts.md`, document the Verifier Allocation Rule in `.claude/workflow/orchestrator/verification.md`, and default-wire the new subroutine in every blueprint that ships a `seo-validation` phase.

**Why this implementation matters now.** Pending planning synthesis. Provisional rationale: the witness blueprint shipped 61 of 164 routes with one shared meta description because the upstream verifier catalog has no meta-slice reader; the next blueprint with both a render-verify and a seo-validation phase will hit the same trap.

**Constraints and exclusions.** Pending planning synthesis. Provisional set: additive only; no breaking changes to existing subroutines; do not subsume `test-audit-technical-seo`; do not collapse the new subroutine into `verify/render-coverage`; do not require consumer-project blueprint changes to gain the catch-early behavior.

**Complexity posture.** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

**Execution trigger.** Pending planning synthesis approval and a substantive Codex rebuttal addendum.

## Implementation Scope

To be finalized after planning synthesis. Provisional surface:

- `.claude/skills/test-verify/subroutines/verify/meta-content-coverage.md` (new).
- `.claude/skills/test-verify/SKILL.md` (Subroutines table row).
- `.claude/skills/test-verify/subroutines/verify/content-writing-coverage.md` (title-vs-primary-keyword extension).
- `.claude/skills/test-verify/subroutines/verify/render-coverage.md` (slice header only).
- `.claude/docs/concepts.md` (slice vocabulary row).
- `.claude/docs/llm-context.md` (test-verify blurb update).
- `.claude/workflow/orchestrator/verification.md` (Verifier Allocation Rule section).
- `.claude/workspaces/website/blueprints/local-business-website.md` (subroutine wiring).
- Any other blueprint with a `seo-validation` phase (same wiring update).
- `.claude/docs/reference-index.md` (Related Docs updates).
- Fixture and smoke under the new subroutine's test seam.

## Non-Goals

Pending planning synthesis. Provisional list:

- Consumer-project template defects (title double-suffix, description fallback).
- SEO-quality validations that need broader context.
- Retroactive catalog-wide migration to slice declarations on every existing subroutine.
- Implementing the operator-invariant primitive in the sibling seed.

## Deliverables

Pending planning synthesis. Provisional list mirrors the planning deliverables section.

## Complexity Posture

Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

## Risks

Pending planning synthesis. Provisional risks:

- Scope creep into SEO quality.
- Full-route inventory cost vs current per-template sampling.
- Discoverability of the `seo-planning` artifact via handoff chain.
- Sibling-seed coupling.
- Error-page indexability default vs blueprint override.

## Ordered Execution Structure

To be written after planning synthesis. Provisional ordering:

1. Author the new subroutine file.
2. Extend the writer-side subroutine.
3. Register the new id in `SKILL.md`.
4. Add the slice vocabulary to `concepts.md` and the slice header to `render-coverage.md`.
5. Add the Verifier Allocation Rule to `verification.md`.
6. Wire the new subroutine into every shipped blueprint with a `seo-validation` phase.
7. Update `reference-index.md` in the same pass.
8. Ship the minimal fixture and smoke.
9. Run `bun run hooks:typecheck`, `bun run hooks:verify`, and the skill-shape scanner.

## Review Addendum

Empty.

## Regression Checklist

Pending planning synthesis. Provisional set:

- Existing six `verify/*-coverage` subroutines unchanged in observable behavior (except `verify/content-writing-coverage` which gains an additive assertion gated on artifact presence).
- `test-audit-technical-seo` planning and validation modes unchanged.
- Every shipped blueprint that previously parsed still parses.
- `framework:verify` (which gates the skill-shape scanner) passes.

## Rollout Notes

Pending planning synthesis. Additive subroutine; existing consumer-project blueprints that do not invoke `verify/meta-content-coverage` continue to behave identically. Blueprints that ship a `seo-validation` phase pick up the new wiring automatically through the framework-side blueprint edit.

## Done Means

Pending planning synthesis. Provisional: a blueprint run that ships duplicate meta descriptions, a missing single non-empty H1, an over-cap title, or a meta mapping that did not propagate from `seo-planning` fails the upstream verification phase with a per-assertion citation, and `seo-validation` no longer reports those defect classes.

## Framework Anchors

Pending planning synthesis. Provisional list mirrors the planning `Framework Anchors` section.

## Doc/Code Tensions

Pending planning synthesis. Provisional list mirrors the planning `Doc/Code Tensions` section.

## Addendum Log

- 2026-05-20 — Implementation brief seeded during issue import. Content remains placeholder until planning synthesis lands.
