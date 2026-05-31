# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement browser-core recording for PR ChatGPT runs.

Execution outcome sought: Every run writes browser automation evidence under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.

Why this implementation matters now: The workflow must be auditable and resumable without relying on memory.

Constraints and exclusions: Do not automate login. Do not press stop during active ChatGPT thinking. Do not create a global pack here.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves run evidence fields.

## Implementation Scope

- Add run manifest/log writing to the browser phase or owning skill.
- Add no-stop invariant handling.
- Add output extraction evidence.

## Ordered Execution Structure

1. Read approved artifact and browser plans.
2. Inspect existing browser automation run artifacts if available.
3. Implement run folder creation.
4. Write manifest schema fields.
5. Write log entries for browser actions.
6. Add no-stop state polling behavior.
7. Link final deliverable paths.
8. Verify manifest/log existence after a fixture or dry-run smoke.

## Regression Checklist

- [ ] Browser-core remains the automation lane.
- [ ] No credentials are logged.
- [ ] Stop action is absent during active generation.
- [ ] Conversation URL is captured when available.

## Rollout Notes

Recipe/pack promotion is intentionally separate and should not block run recording.

## Done Means

- Dry-run evidence is written for PR workflow runs.
- Verification confirms required fields exist.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-project-overlays.md`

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

