# Planning Brief

Parent seed: `issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md`
Series: `issues/open/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/open/pr-blueprint-phasing/03-deliverable-production/08p-pr-press-release/`

## User Intent Snapshot

Requested change: Plan the press release phase that uses ChatGPT (through `browser-core` against `chatgpt.com`) to write detailed raw markdown, then renders a styled PDF for press release distribution.

Outcome sought: A press release deliverable that is source-backed, QA-approved, copy-pasteable as markdown, and also available as a polished PDF under `seo/deliverables/pr/`.

Why this matters now: The live workflow produced markdown-like copy that needed manual extraction and renaming; the framework needs a repeatable deliverable contract and a deterministic PDF styling gate. Waves 1 and 2 of this series have merged, so this leaf now plans against shipped contracts, not proposals.

Constraints and exclusions: Use only QA-approved findings. Output raw markdown in a pure text block for easy copy/paste. PDF styling must resolve through the styling gate; if no approved styling source exists, halt for operator choice. Do not invent styling when the gate is unresolved.

Decision trigger: The plan is ready when implementation can generate, validate, render, and checkpoint the press release without inventing style or facts, and when the PDF render lane and styling-gate mechanics are decided.

## Scope

- Define the `pr-press-release` live-campaign phase behavior for the merged blueprint manifest `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (phase `pr-press-release`, skill `browser-core`, checkpoint true, scope `press-release`).
- Prompt ChatGPT to draft the press release from the QA-approved research bundle, requiring one pure raw markdown output block.
- Populate the runtime-pack artifact `press-release.md` per the merged artifact contract, including required frontmatter `consumed_research_qa`, `placeholder_scan: clear`, and `styling_source`.
- Save the hard markdown deliverable and render the PDF as `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` / `.pdf`.
- Define the styling gate's halt mechanics (this leaf owns them per the artifact-contract ownership table).
- Define the PDF render lane (browser-core currently has no PDF operation).
- Stop for operator approval after PDF review (blueprint user checkpoint 4).

## Non-Goals

- Do not write the research article or journalist pitch in this leaf.
- Do not reopen the approved angle or the research QA verdict shape.
- Do not add unsupported claims for press release drama.
- Do not change `_schema_version` of any merged schema without an explicit migration note in this issue.
- Do not define browser-run manifest/log artifacts (leaf 11) or pack promotion (leaf 12).

## Deliverables

- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` — clean client-facing render source and archive copy.
- `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf` — styled distribution PDF.
- Runtime-pack artifact `press-release.md` plus render notes under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- Styling-gate halt mechanics specification (consumed by the implementation phase of this leaf).

## Inputs Reviewed

- `issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md` (parent seed, leaf-08 fields)
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md` (PHASE 16 press release rules and 14-section structure)
- `issues/open/pr-blueprint-phasing/SERIES.md`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md` (merged blueprint manifest)
- `.claude/workspaces/seo/data-led-pr-campaign/README.md` (merged artifact contract umbrella)
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/browser-core/scripts/browser-core.mjs` (operation surface)
- `.claude/docs/framework-overview.md`, `.claude/docs/llm-context.md`

## Findings

- The press release is both a writing deliverable and a render deliverable: the markdown source is the reproducibility and copy/paste artifact even though the PDF is the distribution artifact.
- The artifact contract is already merged and binding: runtime root is `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`; the runtime `press-release.md` requires `consumed_research_qa`, `placeholder_scan: clear`, and `styling_source` frontmatter; hard deliverable names are fixed.
- The research QA gate enum is `approved` / `revise` / `blocked` (`schemas/research-qa.schema.json`). There is no `proxy-approved` status; proxy-based findings are approved inside the QA verdict body, so this leaf gates on `status: approved` plus operator checkpoint 3, not on a new enum value.
- `browser-core` exposes `render_html` and `capture_creative`, both raster-only (`png|jpeg`). No PDF operation exists anywhere in the framework today, so the PDF render lane is a real decision, not reuse.
- Blueprint constraint 3 pins `browser-core` as the only browser automation lane; constraint 2 requires PDF styling to resolve before the final PDF is accepted and names this leaf as the owner of a deterministic checkable surface.
- `.claude/shared/design-systems/` does not exist on disk yet; it is created only by `admin-bootstrap-operator-ds` and holds the operator-tooling design system, which is framework-internal, not client-facing. Client design systems are produced per-project by `design-create-design-system` and live in project runtime state (`.spec/` deliverables). The styling gate must check the client/project styling surface, not the operator DS.
- The shared placeholder scanning surface is `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; the placeholder gate for runtime artifacts and hard deliverables is already mandated by the artifact contract.
- The source prompt's PHASE 16 fixes a 14-section press release structure and editorial rules (no client name in headline unless necessary, lead with strongest finding, straight quotes, no emojis, sources footer, methodology summary, media contact placeholder).

## Decision Framing

Open forks the consultant positions must argue and synthesis must close:

1. PDF render lane: extend the `browser-core` render engine with a PDF operation (managed CDP `Page.printToPDF` beside `render_html`), or adopt a non-browser converter dependency. Constraint 3 and host-codebase fit weigh on this choice.
2. Markdown-to-HTML path: how the markdown source becomes styled HTML before PDF rendering (deterministic template under the workspace package vs ad-hoc conversion at the turn).
3. Styling gate mechanics: exact resolution precedence (project design-system deliverable, client style guide, operator-approved agent-derived styling), the deterministic checkable surface for `styling_source`, and where the halt is recorded.
4. Deliverable markdown shape: whether the hard `.md` deliverable is the runtime `press-release.md` body with frontmatter stripped (clean copy/paste) while provenance stays in the runtime pack, and how the 14-section PHASE 16 structure nests inside the template's `Headline / Body / Boilerplate` headings without a template version bump.

## Detailed Checklist

### Press Release Drafting (ChatGPT turn via browser-core)

- [ ] Read runtime pack inputs: `research-bundle.md`, `research-qa.md`, `selected-angle.md`, `business-context.md` from `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Block unless `research-qa.md` frontmatter `status` is `approved` (enum per `schemas/research-qa.schema.json`); proxy-based findings count only when the approved QA verdict documents them.
- [ ] Compose the drafting prompt from the QA-approved findings and PHASE 16 editorial rules from `source-pr-prompt.md`; require one pure raw markdown output block.
- [ ] Enforce the PHASE 16 structure inside the body: headline, subheadline, dateline, opening paragraph with strongest finding, study explanation, top findings, summary table, expert quote, why-now, additional findings, methodology summary, about-the-client boilerplate, media contact placeholder only if client data provides it, sources footer.
- [ ] Use factual, distribution-safe language; include limitations and caveats without undermining the story.
- [ ] Write the runtime `press-release.md` from the merged template with all required frontmatter fields filled (`consumed_research_qa`, `placeholder_scan`, `styling_source`, shared header fields).
- [ ] Run the placeholder gate per `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`: no `<FILL: ...>`, bracketed instructions, or unresolved citations; only then set `placeholder_scan: clear`.
- [ ] Save the hard markdown deliverable `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` beside the final PDF.

### Styling Gate

- [ ] Resolve `styling_source` deterministically: project design-system deliverable if present; else halt for operator choice.
- [ ] On halt, offer the operator: run a design-system pass (mini-blueprint lane) or approve agent-derived styling from website logo/colors.
- [ ] If agent-derived styling is approved, record branding source evidence in the runtime pack and in `styling_source`.
- [ ] Never render the final PDF while the gate is unresolved (blueprint constraint 2).
- [ ] Specify the deterministic checkable surface so the manifest constraint can later be promoted from prose to a blocking contract.

### PDF Rendering

- [ ] Convert the markdown deliverable to styled HTML using the decided markdown-to-HTML path and the resolved styling source (typography, color, logo, spacing, footer).
- [ ] Render `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf` through the decided browser-core PDF lane.
- [ ] Verify the PDF opens and contains the expected headline and body text.
- [ ] Write render notes (inputs, styling source, render command, verification result) into the runtime pack.

### Operator Checkpoint

- [ ] Present the markdown deliverable path, PDF path, and styling provenance at blueprint user checkpoint 4.
- [ ] Wait for operator approval before the research article phase consumes the press release (handoff `PCC-DLPR-006`).
- [ ] Record requested edits in the runtime pack and regenerate before approval.

### Regression and Preservation

- [ ] Do not modify merged schemas or templates without a `_schema_version` bump and migration note.
- [ ] Keep hard deliverable naming exactly `{client}-press-release-mm-dd-yyyy.{md,pdf}` per the artifact contract.
- [ ] Keep runtime state out of `seo/deliverables/pr/` and hard deliverables out of `.spec/` (artifact-contract runtime-roots rule).
- [ ] Keep `browser-core` as the only browser automation lane (blueprint constraint 3).

## Acceptance Criteria

- Press release source markdown and PDF exist under `seo/deliverables/pr/` with the contract naming.
- The runtime `press-release.md` validates against the shared header contract and carries `consumed_research_qa`, `placeholder_scan: clear`, and a resolved `styling_source`.
- The PDF uses an approved styling source or the workflow halts for operator choice; agent-derived styling carries recorded branding evidence.
- The press release contains no placeholders or unsupported claims and cites the research QA artifact consumed.
- The operator approves at checkpoint 4 before the next deliverable phase.

## Done Means

- Planning defines drafting, frontmatter, styling-gate halt mechanics, PDF render lane, verification, and checkpoint rules grounded in the merged contracts.
- Both consultants have written independent positions plus rebuttal addendums, and synthesis has closed the four decision forks.

## Grounding Anchors

- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/browser-core/scripts/browser-core.mjs`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`
- `.claude/docs/reference-index.md`
- `.claude/docs/framework-overview.md`
- `.claude/docs/llm-context.md`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`
- `issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md`

## Doc/Code Tensions

- The original brief's runtime render-notes path `.spec/workspaces/seo/deliverables/pr/<client-slug>/<run-id>/` diverged from the merged runtime root; resolved to `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/` per the artifact contract README.
- The original brief gated on "approved or explicitly proxy-approved" research QA, but `schemas/research-qa.schema.json` allows only `approved`/`revise`/`blocked`; resolved to gate on `status: approved` with proxy findings documented inside the approved verdict.
- The original brief's anchors cited proposed skills `write-draft-pr-campaign` and `dev-build-pr-pdf`; neither exists in `.claude/skills/`, and the merged blueprint assigns the `pr-press-release` phase to `browser-core`. Resolved by dropping the proposed-skill anchors; whether a PR-domain skill is still warranted is consultant-position material.
- The seed's "global shared design system" reads as `.claude/shared/design-systems/`, which does not exist and whose only planned occupant (`_operator/`) is framework-internal operator tooling; resolved to gate on the client/project styling surface with operator halt fallback.
- The seed expects a richer section structure (PHASE 16's 14 sections) than the merged template's `Headline / Body / Boilerplate` headings; resolved as body-internal structure so no template version bump is required.

## Addendum Log

- 2026-05-27: Materialized press-release leaf.
- 2026-06-10: Strengthened brief against merged wave-1/2 contracts: fixed runtime root, QA enum gate, styling-gate vocabulary, dropped nonexistent proposed-skill anchors, added decision forks (PDF lane, md-to-HTML path, gate mechanics, deliverable shape) and execution-grade checklist.
