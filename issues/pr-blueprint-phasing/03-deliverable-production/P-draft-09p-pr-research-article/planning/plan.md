# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/pr-blueprint-phasing/03-deliverable-production/P-draft-09p-pr-research-article/`

## User Intent Snapshot

Requested change: Plan the research article phase that writes an in-depth website article in raw markdown with footnoted resources at the bottom.

Outcome sought: A detailed article markdown file that a future website blueprint can turn into an article page with animations and charts.

Why this matters now: The PR campaign should produce both earned-media distribution copy and owned-site content from the same QA-approved research.

Constraints and exclusions: Save as `seo/deliverables/pr/research-article-mm-dd-yyyy.md`. Do not build the website article page here.

Decision trigger: The plan is ready when implementation can write article markdown that is detailed, footnoted, source-backed, and future-page-ready.

## Scope

- Prompt ChatGPT to write a detailed in-depth research article from the approved research bundle.
- Require raw markdown block output.
- Include footnotes/resources at the bottom.
- Preserve chart/table data in markdown tables where useful.
- Save to the hard deliverable folder.
- Stop for operator approval.

## Non-Goals

- Do not create animations, charts, or website pages.
- Do not re-run research unless research QA/operator feedback requires it.
- Do not turn the article into HTML.

## Deliverables

- `seo/deliverables/pr/research-article-mm-dd-yyyy.md`
- Runtime article notes and source mapping under `.spec/workspaces/seo/`.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `pr-research-qa` planning brief
- `.claude/docs/framework-overview.md`
- `.claude/docs/architecture.md`

## Findings

- The article is an owned-media artifact, not a press release.
- It should be detailed enough to support a future rich article page but should not pre-decide page components.
- Footnotes at the bottom preserve source traceability for later website work.

## Detailed Checklist

### Article Content

- [ ] Consume QA-approved research only.
- [ ] Use the approved angle and method.
- [ ] Include a clear title, introduction, key findings, methodology, analysis sections, implications, limitations, and conclusion.
- [ ] Include markdown tables for ranked/comparative data when appropriate.
- [ ] Include all sources/resources as footnotes or resource list at the bottom.
- [ ] Avoid unsupported health, legal, financial, or causal claims.
- [ ] Preserve nuance and limitations.

### Markdown Output

- [ ] Require one pure raw markdown block.
- [ ] Save exactly as `research-article-mm-dd-yyyy.md`.
- [ ] Scan for placeholders and unresolved source notes.
- [ ] Keep markdown portable for future website blueprint consumption.

### Operator Checkpoint

- [ ] Present article file path and main findings.
- [ ] Wait for operator approval.
- [ ] Record requested edits and regenerate if needed.

## Acceptance Criteria

- Research article markdown exists under `seo/deliverables/pr/`.
- Footnotes/resources are included at the bottom.
- The article uses only QA-approved research.
- The operator approves before journalist pitch phase.

## Done Means

- Planning defines article content, markdown, source, and checkpoint rules.
- Codex has written an independent planning position.

## Framework Anchors

### Skills

- Proposed `write-draft-pr-campaign`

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

None observed during the planning grounding pass.

## Addendum Log

- 2026-05-27: Materialized research-article leaf.

