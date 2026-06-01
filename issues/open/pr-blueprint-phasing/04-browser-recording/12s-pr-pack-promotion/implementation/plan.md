# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement recipe/pack promotion recording for the PR browser workflow.

Execution outcome sought: Each browser run records whether any operations are eligible for project recipe or future candidate pack promotion.

Why this implementation matters now: Browser evidence should mature into reusable automation only when stable.

Constraints and exclusions: Do not create a global pack unless a later issue explicitly approves it. Do not add control-flow DSL to packs.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves promotion criteria.

## Implementation Scope

- Add promotion notes section to browser-run log/manifest.
- Add optional project recipe candidate artifact if repeated evidence exists.
- Do not create global pack files in this leaf unless the approved plan changes.

## Ordered Execution Structure

1. Read approved browser recording contract.
2. Add promotion-status fields to run evidence.
3. Record stable op candidates and non-pack exclusions.
4. Validate notes against browser pack flat-op constraints.
5. Add verification that no pack file is created accidentally.

## Regression Checklist

- [ ] Pack promotion remains evidence-based.
- [ ] Dynamic logic stays out of pack manifests.
- [ ] No secrets appear in recipe candidates.
- [ ] Browser-core remains primitive.

## Rollout Notes

Future pack creation should happen after multiple runs and review signoff.

## Done Means

- Run evidence contains promotion decision notes.
- No premature pack is created.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `.claude/schemas/browser-pack.schema.yaml`

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

