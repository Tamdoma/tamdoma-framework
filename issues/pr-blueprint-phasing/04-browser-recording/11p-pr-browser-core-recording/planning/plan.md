# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `04-browser-recording`
Issue root: `issues/pr-blueprint-phasing/04-browser-recording/P-draft-11p-pr-browser-core-recording/`

## User Intent Snapshot

Requested change: Plan browser-core recording for the ChatGPT PR workflow, including no-stop safety and framework browser action evidence.

Outcome sought: Every PR run records browser actions, conversation evidence, output extraction notes, and run manifests according to the framework browser automation mechanism.

Why this matters now: The operator explicitly corrected that the workflow must keep watching long-running ChatGPT responses and must not stop them under any circumstance.

Constraints and exclusions: Use `browser-core`, not Claude-in-Chrome MCP. Do not automate login. Do not press stop during active thinking.

Decision trigger: The plan is ready when implementation can record an exploratory run under the SEO workspace and tie it to final deliverables.

## Scope

- Define dry-run recording under `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- Record ops, target URL, model/state checks, prompt submissions, checkpoint waits, output extraction, and final deliverable paths.
- Preserve the no-stop invariant.
- Define when to ask ChatGPT to resume.
- Keep credentials out of recorded files.

## Non-Goals

- Do not create a global browser pack in this leaf.
- Do not automate ChatGPT login.
- Do not store full private ChatGPT transcripts unless the artifact contract explicitly allows it.

## Deliverables

- Browser run manifest path contract.
- Browser run log contract.
- No-stop invariant text.
- Output extraction evidence contract.

## Inputs Reviewed

- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/architecture.md`
- Parent seed browser evidence summary.

## Findings

- Browser packs are a promotion layer, not the primitive runtime. The primitive lane remains `browser-core`.
- Dynamic ChatGPT workflows have branching and human checkpoints, so the first durable layer is exploratory dry-run evidence.
- The no-stop invariant should be recorded as a workspace operator invariant or phase handoff obligation.

## Detailed Checklist

### Recording Path

- [ ] Use `.spec/workspaces/seo/browser-automation/runs/<run-id>/`.
- [ ] Write `manifest.json` with workspace, blueprint, phase, target URL, ops summary, timestamps, and output paths.
- [ ] Write `log.md` with human-readable actions and checkpoints.
- [ ] Link final hard deliverables under `seo/deliverables/pr/`.
- [ ] Record ChatGPT conversation URL when available.

### Browser-Core Operation Safety

- [ ] Use `browser-core` operations for navigation, typing, clicking, snapshotting, screenshots, and evaluation.
- [ ] Confirm logged-in state; halt for operator login when missing.
- [ ] Select Pro/Extended thinking where available.
- [ ] Poll active generation state.
- [ ] Never invoke `stop` while ChatGPT is thinking.
- [ ] If the response pauses unexpectedly, instruct ChatGPT to resume and continue watching.

### Evidence Hygiene

- [ ] Do not record credentials.
- [ ] Do not store unnecessary private account data.
- [ ] Record enough output extraction evidence to reproduce file creation.
- [ ] Capture blocked reasons when ChatGPT or operator checkpoint prevents progress.

## Acceptance Criteria

- A completed run leaves a manifest and log under the SEO workspace browser-automation run folder.
- The run evidence references the final deliverables.
- The no-stop invariant is explicit.
- Browser-core is the only browser automation lane.

## Done Means

- Planning defines recording paths, required fields, and safety rules.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- `browser-core` global skill.

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/browser-packs.md`
- `.claude/docs/browser-pack-authoring.md`
- `.claude/docs/browser-project-overlays.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

- The browser pack docs support flat reusable recipes, but this workflow contains checkpoints and ChatGPT branching. Resolved contract: record exploratory dry runs first; do not promote dynamic branching into a pack.

## Addendum Log

- 2026-05-27: Materialized browser-core-recording leaf.

