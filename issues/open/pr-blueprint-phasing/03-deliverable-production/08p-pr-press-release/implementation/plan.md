# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement press release markdown drafting and PDF rendering.

Execution outcome sought: Approved research becomes raw markdown and a styled PDF in `seo/deliverables/pr/`.

Why this implementation matters now: The PR campaign needs a distribution-ready hard deliverable.

Constraints and exclusions: Do not proceed without research QA approval. Do not invent styling when the design-system gate is unresolved.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis and after research-qa implementation exists.

## Implementation Scope

- Implement press release drafting prompt/subroutine.
- Implement markdown save and placeholder scan.
- Implement or wire PDF rendering.
- Implement operator approval checkpoint.

## Ordered Execution Structure

1. Read approved artifact contracts.
2. Verify QA-approved research bundle exists.
3. Draft raw markdown through ChatGPT.
4. Save markdown to runtime pack and hard deliverable folder.
5. Run placeholder/source/method scans.
6. Resolve design-system gate.
7. Render PDF.
8. Verify PDF text/openability.
9. Present to operator and record approval.

## Regression Checklist

- [ ] Press release does not change selected angle.
- [ ] Markdown and PDF filenames follow contract.
- [ ] No unresolved placeholders.
- [ ] Styling provenance is recorded.
- [ ] PDF render failure does not get reported as success.

## Rollout Notes

If no PDF renderer exists yet, this implementation should halt as blocked rather than silently dropping the PDF.

## Done Means

- Markdown and PDF are generated.
- Verification passes.
- Operator checkpoint is recorded.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`
- Proposed `dev-build-pr-pdf`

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

