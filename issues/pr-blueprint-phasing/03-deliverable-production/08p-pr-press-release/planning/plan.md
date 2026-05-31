# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/pr-blueprint-phasing/03-deliverable-production/P-draft-08p-pr-press-release/`

## User Intent Snapshot

Requested change: Plan the press release phase that uses ChatGPT to write detailed raw markdown, then renders a styled PDF for press release distribution.

Outcome sought: A press release deliverable that is source-backed, QA-approved, copy-pasteable as markdown, and also available as a polished PDF under `seo/deliverables/pr/`.

Why this matters now: The live workflow produced markdown-like copy, but the framework needs a repeatable deliverable contract and PDF styling gate.

Constraints and exclusions: Use only QA-approved findings. Output raw markdown in a pure text block for easy copy/paste. PDF styling uses the global shared design system if it exists; if absent, halt for operator choice.

Decision trigger: The plan is ready when implementation can generate, validate, render, and checkpoint the press release without inventing style or facts.

## Scope

- Prompt ChatGPT to draft the press release from the approved research bundle.
- Require a pure raw markdown output block.
- Save press release markdown source.
- Render the PDF named `{client}-press-release-mm-dd-yyyy.pdf`.
- Use design-system styling gate.
- Stop for operator approval after PDF review.

## Non-Goals

- Do not write the research article or journalist pitch in this leaf.
- Do not reopen the approved angle.
- Do not add unsupported claims for press release drama.

## Deliverables

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md`
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`
- Runtime render notes in `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/`.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `pr-artifact-contracts` planning brief
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`

## Findings

- The press release is both a writing deliverable and a render deliverable.
- The markdown source is necessary for reproducibility and easy copy/paste even if the PDF is the main distribution artifact.
- PDF styling needs a deterministic gate because not every project has a global design system.

## Detailed Checklist

### Press Release Markdown

- [ ] Consume `research-bundle.md` and `research-qa.md`.
- [ ] Block if research QA status is not approved or explicitly proxy-approved.
- [ ] Include headline, subheadline, dateline, lead, body, quote, methodology note, source note, boilerplate, and media contact placeholder only if client data provides it.
- [ ] Use factual, distribution-safe language.
- [ ] Include limitations without undermining the story.
- [ ] Output one raw markdown block.
- [ ] Save markdown source beside final PDF.
- [ ] Scan for placeholders, bracketed instructions, and unresolved citations.

### PDF Rendering

- [ ] Check for global shared design system.
- [ ] If present, map typography, color, logo, spacing, and footer styling from it.
- [ ] If absent, halt and ask operator to run design-system mini-blueprint or approve agent-derived styling from website logo/colors.
- [ ] If agent-derived, record branding source evidence.
- [ ] Render `{client}-press-release-mm-dd-yyyy.pdf`.
- [ ] Verify PDF opens and contains the expected text.

### Operator Checkpoint

- [ ] Present markdown and PDF path.
- [ ] Wait for operator approval before research article phase.
- [ ] Record requested edits in an addendum and regenerate before approval.

## Acceptance Criteria

- Press release source markdown and PDF exist under `seo/deliverables/pr/`.
- The PDF uses an approved styling source or the workflow halts for operator choice.
- The press release contains no placeholders or unsupported claims.
- The operator approves before the next deliverable phase.

## Done Means

- Planning defines markdown, PDF, styling, verification, and checkpoint rules.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`
- Proposed `dev-build-pr-pdf`

### Documentation

- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

### Workflow

- `.claude/workflow/orchestrator.md`

### Principles

- None consulted during the planning grounding pass.

### Root Artifacts

- None.

## Doc/Code Tensions

- The operator describes three deliverables but also requires raw markdown before PDF. Resolved contract: press release markdown is the render source and copy/paste source; the PDF is the hard press release distribution deliverable.

## Addendum Log

- 2026-05-27: Materialized press-release leaf.

