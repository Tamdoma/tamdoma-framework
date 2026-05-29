# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `02-chatgpt-prompt-flow`
Issue root: `issues/pr-blueprint-phasing/02-chatgpt-prompt-flow/P-draft-04s-pr-prompt-intake/`

## User Intent Snapshot

Requested change: Plan the phase that loads the current master prompt into ChatGPT Pro Extended, fills variables from client business data, and adapts the prompt so the workflow does not overproduce "index" articles.

Outcome sought: The framework keeps the exact prompt as the base, but routes client context gathering, variable filling, and angle-variety instruction into a durable preflight/intake phase.

Why this matters now: The Good Gene Medical run proved the prompt can work, but the operator had to manually steer it away from crowded generic angles.

Constraints and exclusions: Use `issues/pr-blueprint-phasing/source-pr-prompt.md` as the current prompt snapshot and `.temp/pr-prompt.md` as the live local prompt source. Use `.spec/shared/business/` first, then online research fallback. Do not automate login.

Decision trigger: The plan is ready when the phase can fill prompt variables, preserve the prompt's principles, and add anti-index variety without weakening research rigor.

## Scope

- Define how the blueprint reads `.temp/pr-prompt.md` or the copied source prompt.
- Define how client info is resolved from `.spec/shared/business/`.
- Define online lookup fallback when shared business context is incomplete.
- Define the prompt modification: data-led angles should include indexes when appropriate, but also surveys, comparisons, gap analyses, forecasts, calculators, risk maps, local/national contrasts, and original syntheses.
- Define ChatGPT Pro Extended model readiness as part of preflight.

## Non-Goals

- Do not execute ChatGPT in this issue.
- Do not modify `.temp/pr-prompt.md` during planning.
- Do not decide the final campaign angle.

## Deliverables

- Planning contract for prompt intake.
- Variable-fill checklist.
- Anti-index prompt adjustment requirements.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `.temp/pr-prompt.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`

## Findings

- The source prompt is already large and principle-heavy; the blueprint should avoid rewriting it wholesale.
- The weakest process point is not missing prompt content, but missing phase separation and missing prompt constraints that push varied story formats.
- Business data should prefer the framework's shared business truth before web research, because `.spec/shared/business/` is the canonical shared business root.

## Detailed Checklist

### Prompt Source Handling

- [ ] Copy the live prompt into the runtime pack for each run as `source-prompt.md`.
- [ ] Record the prompt source path and hash or size.
- [ ] Do not mutate the source prompt during a client run unless a framework implementation phase explicitly updates the master prompt.
- [ ] Preserve the source prompt's research/data/citation principles.

### Variable Fill

- [ ] Read `.spec/shared/business/` for business name, domain, services, brand positioning, audience, geography, and constraints.
- [ ] If shared business context is missing, research the client website and public web.
- [ ] Record whether each variable came from shared business truth, website research, or web search.
- [ ] Do not invent business facts.
- [ ] Halt if core business identity cannot be established.

### Anti-Index Variety

- [ ] Add instruction that "index" is one valid format, not the default.
- [ ] Require ChatGPT to consider multiple story mechanics: ranking, contrast, trend, risk, affordability, access, gap, forecast, calculator, seasonal hook, and contrarian angle.
- [ ] Require the option list to name data requirements for each idea.
- [ ] Penalize crowded generic story formats in the virality score.
- [ ] Preserve calculation/data rigor even when the output is not an index.

### ChatGPT Browser Preconditions

- [ ] Open `https://chatgpt.com/` through `browser-core`.
- [ ] Confirm logged-in state.
- [ ] Halt and ask the operator when not logged in.
- [ ] Select Pro/Extended thinking where available.
- [ ] Record tab/session metadata for browser-run evidence.

## Acceptance Criteria

- The intake phase can fill the prompt from canonical business truth and web fallback.
- The prompt adaptation creates variety without weakening research standards.
- The phase halts rather than inventing missing business facts or credentials.
- The phase writes enough evidence for downstream ideation to be reproducible.

## Done Means

- Planning gives implementation a concrete intake contract.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `browser-core` global skill, referenced through framework browser docs.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/architecture.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `issues/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- The user says the prompt "has to be `.temp/pr-prompt.md`" while also asking to move it into the issue root. Resolved contract: `.temp/pr-prompt.md` remains the live local prompt source; the issue series preserves the current snapshot at `source-pr-prompt.md`; the future blueprint runtime copies a run snapshot into `.spec/workspaces/seo/...`.

## Addendum Log

- 2026-05-27: Materialized prompt-intake leaf.

