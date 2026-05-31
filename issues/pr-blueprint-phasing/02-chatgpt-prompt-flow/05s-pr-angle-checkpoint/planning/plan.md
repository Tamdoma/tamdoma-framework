# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/P-draft-05s-pr-angle-checkpoint/`

## User Intent Snapshot

Requested change: Plan the ideation and operator checkpoint phase that presents the top three ChatGPT ideas based on virality potential score and waits for operator approval.

Outcome sought: The operator can approve a subject, request a different/non-crowded angle, or ask for more ideas before research begins.

Why this matters now: In the live run, the operator chose option C but had to add a manual constraint: use a different, non-crowded angle.

Constraints and exclusions: Do not move on without operator approval. Do not let ChatGPT start final drafting from the ideation response. Do not require every idea to be an index.

Decision trigger: The plan is ready when implementation can create the angle-options and selected-angle artifacts and enforce the checkpoint.

## Scope

- Submit the filled prompt to ChatGPT.
- Wait for response completion without pressing stop.
- Extract top ideas, scores, rationale, source/data requirements, and crowding risks.
- Present top three to the operator.
- Support operator choices: approve, ask for more, or approve with constraints.
- Write `selected-angle.md` only after approval.

## Non-Goals

- Do not perform full research in this phase.
- Do not calculate final findings.
- Do not produce press release or article copy.

## Deliverables

- `angle-options.md`
- `selected-angle.md`
- Operator approval record.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- Browser run notes from the Good Gene workflow summarized in the parent seed.
- `.claude/docs/browser-packs.md`
- `.claude/docs/framework-overview.md`

## Findings

- The first checkpoint is editorial, not technical: the operator must decide whether the story angle is worth pursuing.
- The virality score is useful, but the operator also cares about crowding and freshness.
- The selected angle should become a controlling input to research; downstream phases should not reopen the subject unless the research QA blocks it.

## Detailed Checklist

### Ideation Output

- [ ] Require at least three campaign ideas.
- [ ] Require virality potential score for each idea.
- [ ] Require a "crowding risk" or "why this is not generic" note.
- [ ] Require expected data sources and calculation/proxy needs.
- [ ] Require client fit and media hook rationale.
- [ ] Require angle type labels such as ranking, contrast, risk, trend, forecast, access gap, or seasonal hook.

### Operator Checkpoint

- [ ] Present exactly the top three ideas by default.
- [ ] Include enough evidence for the operator to compare them quickly.
- [ ] Allow "more ideas" without discarding browser evidence.
- [ ] Allow operator constraints such as "take C but make it less crowded."
- [ ] Write approved subject and constraints into `selected-angle.md`.

### Browser Safety

- [ ] Poll ChatGPT until generation is complete.
- [ ] Never press stop during active thinking.
- [ ] If ChatGPT stalls, ask it to resume rather than stopping.
- [ ] Record the conversation URL and response state in browser-run evidence.

## Acceptance Criteria

- Research cannot begin until `selected-angle.md` exists.
- The selected angle artifact includes operator approval and any constraints.
- The phase supports non-index data-led ideas.
- The phase preserves the no-stop invariant during ChatGPT generation.

## Done Means

- Planning defines angle option fields, checkpoint behavior, and browser safety requirements.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/browser-packs.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The prompt can score virality, but operator approval is still the actual framework checkpoint. Resolved term: virality score is advisory evidence; `selected-angle.md` is the blocking artifact.

## Addendum Log

- 2026-05-27: Materialized angle-checkpoint leaf.

