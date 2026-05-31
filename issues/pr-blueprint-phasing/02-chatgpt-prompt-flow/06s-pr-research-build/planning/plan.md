# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/P-draft-06s-pr-research-build/`

## User Intent Snapshot

Requested change: Plan the research-build phase that prompts ChatGPT in the UI to research the operator-approved PR angle thoroughly and produce the initial findings bundle.

Outcome sought: A complete `research-bundle.md` containing sources, methods, calculations or proxy analysis, findings, limitations, and source-access notes before any QA or final drafting begins.

Why this matters now: The live run showed that final copy can appear before the research and calculations are actually complete unless research is its own phase.

Constraints and exclusions: Do not write final press release, article, or journalist pitch copy. Do not require every campaign to be an index. Do not use a deterministic universal calculator.

Decision trigger: The plan is ready when implementation can run the research prompt, save the findings bundle, and hand it to the next ChatGPT UI QA phase.

## Scope

- Prompt ChatGPT with the approved selected angle and constraints.
- Require source discovery, source access ledger, method selection, calculations or proxy analysis, limitations, and findings.
- Support variable data-led PR methods such as rankings, comparisons, access gaps, forecasts, risk analyses, trend syntheses, and seasonal data hooks.
- Save `research-bundle.md`.
- Stop before QA and final deliverable drafting.

## Non-Goals

- Do not double-check the research in this phase; that belongs to `07s-pr-research-qa`.
- Do not render final copy.
- Do not create a universal scoring model.

## Deliverables

- `research-bundle.md`
- Source access ledger section.
- Method and calculation/proxy notes.
- Limitations and blocked-data notes.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `selected-angle.md` contract from the angle checkpoint leaf.
- Operator correction that calculations matter but vary by PR angle.
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

## Findings

- Research build and research QA must be separate phases.
- The research bundle should be broad enough for different PR formats while still requiring method transparency.
- ChatGPT should not be allowed to jump from research into final copy.

## Detailed Checklist

### Research Prompt

- [ ] Consume `selected-angle.md`.
- [ ] Restate the approved angle and operator constraints.
- [ ] Identify what evidence is needed to make the angle publishable.
- [ ] Find primary sources first where possible.
- [ ] Add secondary sources only when they support context or explain limitations.
- [ ] Build a source access ledger with source name, URL or citation, access status, fields used, and substitution notes.
- [ ] Choose the method that fits the angle.
- [ ] Run calculations, comparisons, synthesis, or proxy analysis required by that method.
- [ ] Explain formulas, weighting, assumptions, and exclusions when numbers are produced.
- [ ] Disclose missing ideal data and why any proxy is acceptable or tentative.
- [ ] Produce findings in a structured form that QA and final copy can inspect.
- [ ] Avoid press release, article, or pitch drafting.

### Research Bundle

- [ ] Include selected angle and constraints.
- [ ] Include source ledger.
- [ ] Include method.
- [ ] Include findings.
- [ ] Include calculations/proxy analysis.
- [ ] Include limitations.
- [ ] Include open questions for QA.
- [ ] Include publishability self-status from the research phase, clearly marked as preliminary.

## Acceptance Criteria

- `research-bundle.md` exists before research QA starts.
- The bundle supports non-index PR formats.
- Calculations/proxies are explained enough for a separate QA prompt to review.
- No final deliverable copy is produced in this phase.

## Done Means

- Planning defines the research-build prompt and artifact contract.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The operator wants calculations but not a deterministic universal calculator. Resolved contract: research must calculate or synthesize according to the approved angle's method, then the separate QA phase checks that work.

## Addendum Log

- 2026-05-27: Added after operator requested an explicit ChatGPT UI QA phase after research.

