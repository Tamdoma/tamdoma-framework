# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/P-draft-01p-pr-blueprint-manifest/`

## User Intent Snapshot

Requested change: Create the permanent SEO-workspace blueprint manifest for data-led PR campaigns that are executed through `browser-core` against `chatgpt.com`.

Outcome sought: A reusable blueprint, not a one-off prompt run, with checkpointed phases for client intake, ChatGPT ideation, operator selection, research, research QA, press release PDF, research article markdown, journalist pitch markdown, browser recording, and verification.

Why this matters now: The current workflow depends on a single master prompt plus manual operator interventions. The framework needs a durable phase sequence that preserves quality even when each PR angle uses different research and calculations.

Constraints and exclusions: Use the current copied prompt at `issues/pr-blueprint-phasing/source-pr-prompt.md` as source material. Keep the blueprint in the `seo` workspace. Do not hard-code Good Gene Medical or the No-Relief Nights angle. Do not replace `browser-core` with Claude-in-Chrome MCP.

Decision trigger: The plan is ready when it names the blueprint file, phase sequence, checkpoint boundaries, skill coverage, and Phase Contracts that implementation must create.

## Scope

- Add a pure manifest at `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Use `workspace_package: seo`, `workspace_scope: named`, `artifact_root: seo/`, and `planning_root: .spec/workspaces/seo/`.
- Define the blueprint as a multi-phase workflow, with the first phase responsible for preparing runtime folders and resolving client business context.
- Preserve the current source prompt as a blueprint input reference, then split its behavior across phases instead of embedding the whole prompt inline.
- Declare user checkpoints after angle options, research QA, press release PDF, research article markdown, and journalist pitch markdown.
- Include Phase Contracts for source prompt availability, selected-angle approval, QA-approved findings, final deliverable existence, and browser-run evidence.

## Non-Goals

- Do not create or edit the actual blueprint in this planning issue.
- Do not implement the prompt templates, PDF renderer, or browser automation here.
- Do not define a deterministic universal scoring calculator.
- Do not introduce a new workspace package when `seo` already exists.

## Deliverables

- Planning decision for `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- Phase list and checkpoint model for the future blueprint manifest.
- Phase Contract requirements for downstream implementation.
- Skill gap list to be refined by the sibling skill-contract issue.

## Inputs Reviewed

- `issues/P-draft-pr-blueprint-phasing.md`
- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`
- `.claude/schemas/blueprint.schema.yaml`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- `.claude/workspaces/seo/manifest.yaml`
- `.claude/workspaces/seo/blueprints/backlink-portfolio-audit.md`
- `.claude/workspaces/seo/blueprints/technical-seo-audit.md`

## Findings

- The `seo` workspace already has `artifact_root: seo/` and `planning_root: .spec/workspaces/seo/`, so the PR blueprint should be a normal named-workspace blueprint.
- Existing SEO blueprints keep manifests as single markdown files under `.claude/workspaces/seo/blueprints/`.
- The copied source prompt is too large to embed in the manifest body. The manifest should reference the source prompt or a future blueprint umbrella template, while prompt-specific implementation belongs in prompt/skill surfaces.
- The operator's phrase "global plugin" maps to the framework's global `browser-core` skill plus browser-pack layer; browser packs are not first-class blueprint phases and should be used only for stable flat operations.

## Decision Framing

The blueprint should not be "run one prompt and save two files." It should be a phased PR production pipeline:

1. `pr-campaign-preflight` - resolve client business truth, verify ChatGPT login/model readiness, create `seo/deliverables/pr/`, and load the source prompt.
2. `pr-angle-ideation` - submit the adapted master prompt and produce top campaign ideas with virality scores.
3. `pr-angle-review` - manual checkpoint where the operator approves the angle or asks for more ideas.
4. `pr-research-build` - prompt ChatGPT with the approved angle and require thorough source discovery, data gathering, method, calculations or justified proxies, and source ledger.
5. `pr-research-qa` - separate double-check prompt that challenges findings and returns approve, revise, or blocked status.
6. `pr-press-release` - draft raw markdown, render styled PDF, and checkpoint.
7. `pr-research-article` - draft footnoted markdown for the future website article blueprint and checkpoint.
8. `pr-journalist-pitch` - draft journalist pitch markdown using best-practice pitch subroutines and checkpoint.
9. `pr-browser-record` - persist browser run manifest/log/evidence and recipe promotion notes.
10. `pr-final-review` - verify hard deliverables, browser evidence, placeholder absence, and handoff completeness.

## Detailed Checklist

### Blueprint Manifest Shape

- [ ] Create `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`.
- [ ] Use frontmatter fields required by `.claude/schemas/blueprint.schema.yaml`.
- [ ] Keep the manifest frontmatter plus prose only; do not place schemas, prompt libraries, or templates under `blueprints/`.
- [ ] Reference any blueprint-specific contracts in a sibling umbrella folder such as `.claude/workspaces/seo/data-led-pr-campaign/`.
- [ ] Include at least one checkpoint and mark the five operator approval phases as `checkpoint: true`.
- [ ] Use `manual` with `actor: user` for pure operator decision phases.
- [ ] Use duplicate-skill `scope` values if multiple phases use the same future skill.

### Phase Responsibilities

- [ ] Preflight resolves `.spec/shared/business/` first and online research second.
- [ ] Preflight verifies ChatGPT is logged in and Pro Extended thinking is available; it halts for operator login when not.
- [ ] Ideation submits the adapted master prompt from `source-pr-prompt.md`.
- [ ] Ideation explicitly asks for varied data-led angles, not only "index" concepts.
- [ ] Angle review presents exactly the top three ideas unless the operator asks for more.
- [ ] Research uses the approved subject as the controlling variable and does not reopen angle selection.
- [ ] Research QA is a separate ChatGPT UI prompt phase after research build and must approve, revise, or block final copy.
- [ ] Press release phase writes raw markdown and PDF.
- [ ] Research article phase writes footnoted raw markdown.
- [ ] Journalist pitch phase writes raw markdown and uses pitching best practices.
- [ ] Browser record phase persists browser-core run evidence and pack-promotion notes.

### Phase Contracts

- [ ] Block research until selected-angle approval exists.
- [ ] Block final copy until the research QA artifact says findings are publishable or explicitly proxy-approved.
- [ ] Block PDF rendering until press release markdown exists and design-system styling gate resolves.
- [ ] Block final review until all three hard deliverables exist under `seo/deliverables/pr/`.
- [ ] Treat browser recording as a required evidence artifact, not a nice-to-have note.

### Verification

- [ ] Run `bun run contracts:verify` after implementation writes the blueprint.
- [ ] Run any available blueprint schema validation.
- [ ] Verify no new files are created under `.claude/workspaces/seo/blueprints/` except the manifest.
- [ ] Verify prompt/body does not include hard-coded Good Gene Medical facts.

## Acceptance Criteria

- The future blueprint manifest can be implemented as a valid SEO-workspace blueprint.
- The phase sequence covers the operator's seven proposed run phases plus preflight, browser recording, and integration verification.
- The manifest preserves the current master prompt as source material without keeping the workflow monolithic.
- The blueprint has explicit checkpoints before every irreversible or client-facing deliverable step.
- The blueprint makes it impossible, by phase contract, to write final copy before a separate research QA phase approves the findings.

## Done Means

- Planning records the target blueprint path, phase sequence, checkpoint gates, non-goals, and verification needs.
- Codex has written a substantive independent position for this planning phase.
- Claude remains pending until the peer consultant writes its independent position.

## Framework Anchors

### Skills

- `.claude/skills/meta-create-blueprint/SKILL.md`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- `.claude/schemas/blueprint.schema.yaml`
- `issue-series-structure.md` - referenced by the framework index but absent in this checkout.

## Doc/Code Tensions

- `issue-series-structure.md` is listed in `.claude/docs/reference-index.md` as the root artifact for complex issue series, but the file is absent. The materialized series follows the consult-skill embedded series contract and records this as documentation drift.
- The operator said "browser-core global plugin"; the framework docs describe `browser-core` as a global skill and browser packs as a framework layer above it. Resolved term: use `browser-core` as the browser automation lane and reserve browser packs for stable flat recipes.

## Addendum Log

- 2026-05-27: Materialized from the portable seed and the operator's updated blueprint proposal.
