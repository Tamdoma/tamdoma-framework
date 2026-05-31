# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the research article markdown phase.

Execution outcome sought: QA-approved findings become a detailed footnoted article markdown file under `seo/deliverables/pr/`.

Why this implementation matters now: The PR workflow needs owned-site content to support the public data story.

Constraints and exclusions: Do not build the website page. Do not omit footnotes/resources.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis and approved research.

## Implementation Scope

- Implement article drafting prompt/subroutine.
- Save markdown to runtime and hard deliverable paths.
- Run source and placeholder verification.
- Add operator checkpoint.

## Ordered Execution Structure

1. Verify QA-approved research exists.
2. Draft article in raw markdown through ChatGPT.
3. Save `research-article-mm-dd-yyyy.md`.
4. Verify footnotes/resources at bottom.
5. Verify no placeholders.
6. Present main points and path to operator.
7. Record approval or revisions.

## Regression Checklist

- [ ] Article does not reopen angle.
- [ ] Article does not invent sources.
- [ ] Article remains markdown only.
- [ ] Footnotes/resources are preserved.

## Rollout Notes

The future website article blueprint should consume this markdown, not this issue.

## Done Means

- Article markdown exists and passes checks.
- Operator approval is recorded.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
