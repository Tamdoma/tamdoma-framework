# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the journalist pitch markdown phase.

Execution outcome sought: Approved campaign materials become a concise, data-led outreach pitch markdown file.

Why this implementation matters now: The PR campaign needs outreach copy to convert research into media opportunities.

Constraints and exclusions: Do not send emails. Do not build a media list. Do not use spammy backlink language.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after press release and research article phases are approved.

## Implementation Scope

- Implement journalist pitch prompt/subroutine.
- Include public best-practice summary in skill library or quickref if approved.
- Save markdown to hard deliverable folder.
- Add operator checkpoint.

## Ordered Execution Structure

1. Verify press release and article artifacts exist.
2. Verify QA-approved research exists.
3. Load pitching best-practice guidance.
4. Draft raw markdown pitch through ChatGPT.
5. Save `journalist-pitch-mm-dd-yyyy.md`.
6. Scan for unresolved placeholders and spammy SEO language.
7. Present pitch to operator.
8. Record approval or edits.

## Regression Checklist

- [ ] Pitch does not invent journalist names.
- [ ] Pitch does not promise coverage or links.
- [ ] Pitch references available assets.
- [ ] Pitch remains concise and customizable.

## Rollout Notes

This blueprint version stops at the pitch file. Media-list building remains out of scope.

## Done Means

- Pitch markdown exists and passes checks.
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
