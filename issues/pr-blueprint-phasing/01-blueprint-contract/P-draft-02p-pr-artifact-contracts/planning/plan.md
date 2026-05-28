# Planning Brief

Parent seed: `issues/P-draft-pr-blueprint-phasing.md`
Series: `issues/pr-blueprint-phasing/`
Phase: `01-blueprint-contract`
Issue root: `issues/pr-blueprint-phasing/01-blueprint-contract/P-draft-02p-pr-artifact-contracts/`

## User Intent Snapshot

Requested change: Define the artifact contracts for the PR blueprint so every phase hands off concrete files instead of relying on ChatGPT conversation memory.

Outcome sought: A stable artifact map covering the source prompt, business context, angle options, selected angle, research bundle, research QA report, press release markdown/PDF, research article markdown, journalist pitch markdown, and browser-run evidence.

Why this matters now: The live run needed manual correction because the prompt produced plausible copy before calculations and source checks were complete.

Constraints and exclusions: Final hard deliverables must land under `seo/deliverables/pr/`. Intermediate runtime state belongs under `.spec/workspaces/seo/`. Do not require one universal calculation schema.

Decision trigger: The plan is ready when implementation can create artifact contracts without inventing new paths or mixing runtime evidence with hard client outputs.

## Scope

- Define a blueprint umbrella location such as `.claude/workspaces/seo/data-led-pr-campaign/`.
- Define artifact contracts for runtime handoffs under `.spec/workspaces/seo/deliverables/pr/<run-id>/`.
- Define hard deliverables under `seo/deliverables/pr/`.
- Preserve raw markdown copy blocks before PDF rendering.
- Require placeholder scans, source ledgers, method disclosure, and approval status fields.

## Non-Goals

- Do not implement the renderer or extraction code in this leaf.
- Do not force every PR campaign into an index/ranking output.
- Do not write client deliverables.

## Deliverables

- Planning contract for artifact paths and minimum fields.
- Implementation brief for blueprint umbrella contract files or templates.
- Codex position on runtime vs hard deliverable separation.

## Inputs Reviewed

- `issues/pr-blueprint-phasing/source-pr-prompt.md`
- `.claude/docs/architecture.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `.claude/skills/meta-create-blueprint/SKILL.md`
- Existing SEO blueprints under `.claude/workspaces/seo/blueprints/`

## Findings

- `.spec/workspaces/<workspace>/` is the framework memory surface; root workspace folders are final output surfaces.
- The operator explicitly wants hard deliverables in root `seo/deliverables/pr/`, so final client-facing artifacts must not be hidden only in `.spec/`.
- The source prompt now contains one-run safeguards, but blueprint artifacts should make those safeguards durable across phases.

## Artifact Contract Decision

Use two layers:

1. Runtime handoff pack: `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/`
2. Hard deliverable folder: `seo/deliverables/pr/`

Minimum runtime artifacts:

- `source-prompt.md` - prompt snapshot used for the run.
- `business-context.md` - shared/business findings plus web research fallback notes.
- `angle-options.md` - top ideas, virality scores, data requirements, risk notes.
- `selected-angle.md` - operator-approved subject and constraints.
- `research-bundle.md` - source ledger, method, data notes, calculations/proxies, limitations.
- `research-qa.md` - approve/revise/blocked status with issues found.
- `press-release.md` - raw markdown source for the PDF.
- `research-article.md` - raw markdown with footnotes.
- `journalist-pitch.md` - raw markdown pitch.
- `browser-run-manifest.json` and `browser-run-log.md` references.

Hard deliverables:

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md`
- `seo/deliverables/pr/research-article-mm-dd-yyyy.md`
- `seo/deliverables/pr/journalist-pitch-mm-dd-yyyy.md`

The markdown press release is a source sibling needed for repeatable PDF rendering; the client-facing deliverable is the PDF.

## Detailed Checklist

### Runtime Handoffs

- [ ] Define exact path variables: `client_slug`, `run_id`, `date_mm_dd_yyyy`.
- [ ] Require every runtime artifact to include `status`, `source_inputs`, and `handoff_notes`.
- [ ] Require angle options to include top three ideas and virality potential score.
- [ ] Require selected angle to include operator approval text or approval timestamp.
- [ ] Require research bundle to include source access ledger and reproducibility notes.
- [ ] Require research QA report to include `approved`, `revise`, or `blocked`.
- [ ] Require final markdown artifacts to state the research QA artifact they consumed.

### Hard Deliverables

- [ ] Create `seo/deliverables/pr/` during blueprint preflight if absent.
- [ ] Use `{client}-press-release-mm-dd-yyyy.pdf` for the PDF.
- [ ] Preserve the press release markdown source next to the PDF.
- [ ] Use `research-article-mm-dd-yyyy.md` exactly for the research article.
- [ ] Use `journalist-pitch-mm-dd-yyyy.md` for the journalist pitch.
- [ ] Reject unresolved placeholders in all three deliverable families.

### Design-System Gate

- [ ] PDF styling reads the global shared design system when present.
- [ ] If no design system exists, halt at the press release phase and ask the operator to run the mini-blueprint or allow the agent to derive styling from website logo/colors.
- [ ] If the agent-derived branch is chosen, record source logo, colors, and typography choices in runtime evidence.

### Verification

- [ ] Verify runtime pack and hard deliverables are separate.
- [ ] Verify all final files exist before final review.
- [ ] Verify the hard folder does not contain browser logs or intermediate research scratch files.
- [ ] Verify every final markdown file is copy-pasteable raw markdown.

## Acceptance Criteria

- Implementation can create artifact contracts without ambiguity about paths or required fields.
- The contracts support variable PR angles and calculations without a universal calculator.
- Press release PDF styling has a defined halt/choice gate when no global design system exists.
- The three requested hard deliverables are represented under `seo/deliverables/pr/`.

## Done Means

- Planning names the contract files, path conventions, hard deliverable names, and verification checks.
- Codex has written an independent planning position.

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

- `issue-series-structure.md` - referenced by the framework index but absent in this checkout.

## Doc/Code Tensions

- The framework overview normally frames workspace deliverables under `.spec/workspaces/<name>/deliverables/`, while the operator requires hard client deliverables under root `seo/deliverables/pr/`. Resolved contract: runtime evidence stays in `.spec`; client-facing hard deliverables land in root `seo/`.

## Addendum Log

- 2026-05-27: Materialized artifact contract leaf from the updated operator request.

