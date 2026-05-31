# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/P-draft-07s-pr-research-qa/`

## User Intent Snapshot

Requested change: Plan the explicit ChatGPT UI QA phase that runs after research is complete and prompts ChatGPT to double-check all numbers, sources, calculations, and research logic.

Outcome sought: A separate `research-qa.md` artifact that approves, revises, or blocks the research bundle before final PR, article, or pitch drafting.

Why this matters now: The operator wanted a phase after research where ChatGPT is prompted in the UI to verify the research and calculations, because every PR angle can require a different method.

Constraints and exclusions: QA must happen after `research-bundle.md` exists. QA must run in the ChatGPT UI through browser-core. QA must not write final copy.

Decision trigger: The plan is ready when implementation can prompt ChatGPT to inspect the research bundle and block final deliverables unless QA approves.

## Scope

- Prompt ChatGPT in the UI with the completed research bundle.
- Ask it to double-check all numbers, calculations, source usage, source substitutions, limitations, and conclusions.
- Require a clear status: `approved`, `revise`, or `blocked`.
- Save `research-qa.md`.
- Present the main QA result to the operator before final deliverable production.

## Non-Goals

- Do not gather the first-pass research here.
- Do not write press release, article, or pitch copy.
- Do not rubber-stamp fluent research prose.

## Deliverables

- `research-qa.md`
- Operator research QA approval checkpoint.
- Revision or blocked reason list when QA does not approve.

## Inputs Reviewed

- `research-bundle.md` contract from `06s-pr-research-build`.
- Operator correction requesting a QA phase in the ChatGPT UI.
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

## Findings

- QA is separate from research build and separate from final drafting.
- QA should be adversarial and number-focused, not a style edit.
- The QA artifact is the blocking gate for final deliverable phases.

## Detailed Checklist

### ChatGPT UI QA Prompt

- [ ] Consume `research-bundle.md`.
- [ ] Restate the selected angle and method.
- [ ] Check each numerical claim against the method.
- [ ] Recalculate or sanity-check every derived number where possible.
- [ ] Verify formulas, weights, denominators, rankings, comparisons, and proxy logic.
- [ ] Check source ledger entries against the claims that cite them.
- [ ] Flag unavailable source data or unsupported substitutions.
- [ ] Flag unsupported causal claims, superlatives, or overconfident conclusions.
- [ ] Check whether limitations are visible enough for publication.
- [ ] Check whether the story angle remains defensible and not overcrowded.
- [ ] Return exactly one status: `approved`, `revise`, or `blocked`.

### QA Artifact

- [ ] Save `research-qa.md`.
- [ ] Include status.
- [ ] Include checked numbers and any recalculation notes.
- [ ] Include source-check notes.
- [ ] Include revision list if status is `revise`.
- [ ] Include blocking reason if status is `blocked`.
- [ ] Include explicit permission or refusal for final copy phases to proceed.

### Operator Checkpoint

- [ ] Present QA status and main issues to the operator.
- [ ] If approved, allow final deliverable phases.
- [ ] If revise, return to research build or ask ChatGPT to revise the research bundle and rerun QA.
- [ ] If blocked, return to angle selection or research build depending on the blocker.

## Acceptance Criteria

- Final copy phases are blocked unless `research-qa.md` status is `approved` or explicitly proxy-approved.
- QA is performed after first-pass research exists.
- QA runs in the ChatGPT UI and is recorded through browser-core.
- QA checks numbers and research, not just prose quality.

## Done Means

- Planning defines the ChatGPT UI QA prompt and blocking artifact contract.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- Proposed `test-audit-pr-research`
- `browser-core` global skill

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

- The workflow originally bundled research and audit. The operator clarified that QA must happen after research is done in the ChatGPT UI. Resolved contract: `06s-pr-research-build` produces the bundle; `07s-pr-research-qa` double-checks it.

## Addendum Log

- 2026-05-27: Rewritten after operator requested explicit post-research ChatGPT UI QA phase.

