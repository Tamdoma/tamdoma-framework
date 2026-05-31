# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `04-browser-recording`
Issue root: `issues/pr-blueprint-phasing/04-browser-recording/P-draft-12s-pr-pack-promotion/`

## User Intent Snapshot

Requested change: Plan how PR browser actions may become recipes or browser packs according to framework mechanism without forcing unstable ChatGPT branching into a pack.

Outcome sought: A promotion path from exploratory browser-core runs to project recipes and candidate packs only when the operations are stable, flat, and reusable.

Why this matters now: The operator asked to record browser actions and packs, but ChatGPT workflows include dynamic responses and operator checkpoints.

Constraints and exclusions: Do not create a pack for branching/conditional ChatGPT logic. Do not include credentials. Do not bypass browser-core.

Decision trigger: The plan is ready when implementation can decide which parts are record-only, project recipe candidates, or global pack candidates.

## Scope

- Define promotion criteria for PR workflow browser operations.
- Separate stable browser setup actions from dynamic ChatGPT prompt logic.
- Record recipe-candidate notes in browser run evidence.
- Define what a future pack could safely contain.

## Non-Goals

- Do not create a browser pack in this leaf.
- Do not add conditionals or loops to pack manifests.
- Do not promote a single successful run directly to verified pack.

## Deliverables

- Pack promotion decision checklist.
- Recipe candidate boundaries.
- Future candidate pack recommendation if stable.

## Inputs Reviewed

- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/schemas/browser-pack.schema.yaml`
- `.claude/docs/browser-project-overlays.md`

## Findings

- Browser packs are flat ordered lists of browser-core operations.
- Pack manifests cannot contain `if`, `when`, `loop`, `retry`, `wait`, or assertion-style DSL keys.
- The likely reusable piece is ChatGPT preflight/open/select-model/navigation, not the entire PR conversation.

## Detailed Checklist

### Promotion Eligibility

- [ ] Candidate operations reduce to canonical browser-core ops.
- [ ] Inputs are typed and do not include secrets.
- [ ] No conditional branching is required.
- [ ] No operator checkpoint is embedded in the pack.
- [ ] DOM selectors are stable across repeated runs.
- [ ] The recipe has repeated successful run evidence.

### Likely Recipe Candidates

- [ ] Open ChatGPT in a new tab.
- [ ] Check logged-in state through snapshot/eval.
- [ ] Select Pro/Extended thinking when the UI is stable enough.
- [ ] Capture conversation URL and page state.

### Non-Pack Work

- [ ] Prompt content assembly.
- [ ] Long-running response judgment.
- [ ] Operator idea approval.
- [ ] Research approval.
- [ ] Output extraction that depends on varied ChatGPT formatting.

## Acceptance Criteria

- The workflow records promotion notes after each run.
- No dynamic ChatGPT branching is forced into a flat browser pack.
- Future pack work has clear candidate criteria.
- Browser-core remains the runtime primitive.

## Done Means

- Planning defines recipe and pack promotion boundaries.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/docs/browser-project-overlays.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/schemas/browser-pack.schema.yaml`

## Doc/Code Tensions

- The operator asked for "actions and packs"; framework docs make packs a later confidence stage after exploratory dry runs and recipes. Resolved contract: record actions now; promote only stable flat subsets later.

## Addendum Log

- 2026-05-27: Materialized pack-promotion leaf.

