# Implementation Brief

## Inherited Intent Snapshot

Requested change: Implement the explicit post-research ChatGPT UI QA phase.

Execution outcome sought: ChatGPT double-checks the completed research bundle and emits `research-qa.md` before final copy phases can run.

Why this implementation matters now: The workflow needs a separate quality gate that checks numbers and research after first-pass research is done.

Constraints and exclusions: Do not gather first-pass research here. Do not draft final copy. Do not bypass browser-core.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths.

Execution trigger: Start after planning synthesis approves the QA artifact and prompt contract.

## Implementation Scope

- Add or update the QA prompt/subroutine.
- Submit the QA prompt through ChatGPT UI via browser-core.
- Save `research-qa.md`.
- Block final copy phases unless QA status approves.

## Ordered Execution Structure

1. Verify `research-bundle.md` exists.
2. Build QA prompt from selected angle, research bundle, and QA checklist.
3. Submit QA prompt in ChatGPT UI through browser-core.
4. Wait for completion without stopping generation.
5. Ask ChatGPT to continue or resume if output is truncated.
6. Extract and save `research-qa.md`.
7. Parse or inspect status: `approved`, `revise`, or `blocked`.
8. If approved, hand off to final deliverables.
9. If revise, route back to research build and rerun QA after revision.
10. If blocked, route back to research build or angle checkpoint based on blocker.

## Regression Checklist

- [ ] QA runs after research bundle exists.
- [ ] QA checks numbers and sources.
- [ ] QA status is explicit.
- [ ] Final deliverable phases block without approval.
- [ ] Browser-core records the QA interaction.
- [ ] No final copy is generated in QA.

## Rollout Notes

This phase is sequential by design. It depends on research build and gates all final copy phases.

## Done Means

- `research-qa.md` exists.
- Status is actionable.
- Downstream final-copy phases require QA approval.

## Grounding Anchors

- Proposed `test-audit-pr-research`
- `browser-core` global skill
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/workflow/orchestrator.md`

## Doc/Code Tensions

None observed during the implementation grounding pass.

## Addendum Log

- 2026-05-27: Rewritten after explicit QA split.
- 2026-06-09: Claude wrote its initial independent implementation position (`implementation/claude.md`), grounded against the live `browser-core` connector contract, the merged blueprint manifest, and the `02p` runtime-pack umbrella. Resolved the planning open item toward Option (a): the reconciled QA-check text is composed at the ChatGPT-UI turn from the `digital-pr-angles` library, with only `research-qa.md` durable — no new prompt file, schema bump, code gate, or browser-run artifact. Flagged this seeded brief's "build the QA prompt" wording for reconciliation at implementation synthesis. No state change (`I-draft`); Codex independent implementation position still pending.
- 2026-06-09: Claude wrote its `## Rebuttal Addendum` (`implementation/claude.md`) against Codex's independent implementation position. Affirmed the shared reconciliation shape; contested one host-grounded divergence (Codex's "global browser-core skill" lane is the Tier-3 forbidden path — bind the QA submission to the Tier-1 connector `connectors/browser-automation` per `.claude/docs/browser-default.md`); conceded Codex's plan-first deliverable framing (this phase produces the reconciled `implementation/plan.md`, not a performed run); locked the carried-forward open item to Option (a). No state change (`I-draft`); Codex rebuttal addendum still pending.
