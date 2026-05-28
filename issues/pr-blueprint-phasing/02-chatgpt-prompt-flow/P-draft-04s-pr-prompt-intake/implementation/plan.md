# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement prompt intake for the PR blueprint.

Execution outcome sought: The run copies the current prompt, fills variables from trusted sources, adds the approved anti-index variety instruction, and verifies ChatGPT readiness through browser-core.

Why this implementation matters now: Prompt input quality controls must happen before campaign ideation starts.

Constraints and exclusions: Do not automate ChatGPT login. Do not rewrite the whole master prompt. Do not proceed with invented business facts.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves prompt-source handling.

## Implementation Scope

- Add prompt template/adaptation logic to the approved skill or blueprint umbrella.
- Add runtime artifact writing for prompt snapshot and variable provenance.
- Add browser-core preflight checks for ChatGPT logged-in/model state.

## Ordered Execution Structure

1. Read approved plan and artifact contracts.
2. Read `.temp/pr-prompt.md`.
3. Implement prompt snapshot copy into the runtime pack.
4. Resolve business variables from `.spec/shared/business/`.
5. Add web fallback only when required by the contract.
6. Apply the approved anti-index clause.
7. Implement ChatGPT logged-in/model readiness check.
8. Write `business-context.md` and `source-prompt.md`.
9. Verify placeholder absence in filled prompt variables.

## Regression Checklist

- [ ] Source prompt principles are preserved.
- [ ] `.temp/pr-prompt.md` is not overwritten by a runtime run.
- [ ] Missing login halts for operator action.
- [ ] Browser preflight uses `browser-core`.

## Rollout Notes

This phase is safe to implement before final deliverable skills, because it only prepares prompt and client context artifacts.

## Done Means

- Runtime prompt and business context artifacts are specified or implemented.
- Browser preflight records state without credentials.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the implementation grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Implementation brief seeded.

