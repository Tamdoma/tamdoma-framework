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

## Decisions

Both consultants wrote independent positions, one rebuttal round each, and — at operator request — a second rebuttal round. The debate converged: Codex retired its stale `dev-build-pr-pdf` / global-shared-design-system wording and adopted the same render lane and styling source Claude grounded, while Claude adopted Codex's strict input boundary and fuller content+binary verification. No decision fork remains open; the four forks resolve as follows.

1. PDF render lane — **extend the `browser-core` render engine with one `render_pdf` operation** (managed CDP `Page.printToPDF`, a sibling of `render_html`/`capture_creative` on the same managed-Chromium path), shaped to the existing `COMMAND_MAP` op-table convention (engine `render`, internal, signature, summary). No PDF primitive exists anywhere in the framework today, so this is an absence-of-primitive addition; it adds zero new dependencies and keeps blueprint constraint 3 (`browser-core` is the only browser automation lane) intact. Reject any `dev-build-pr-pdf`-style skill or non-browser converter: the merged manifest binds the `pr-press-release` phase to `browser-core` and defers PR-domain skills to later owners (`.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/render.mjs`; `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
2. Markdown-to-HTML path — **keep it out of `browser-core`.** Ship one deterministic print-styled HTML template plus a small conversion script under the workspace package (beside `templates/runtime-pack/`), parameterized by the resolved styling tokens. `browser-core` stays domain-agnostic and renders supplied HTML/URL only; it never learns data-led-PR markdown semantics. The workspace package already owns this campaign's artifact contracts, so the print template and conversion helper belong there (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
3. Styling gate mechanics — **deterministic precedence with enumerated checkable states.** A resolved `styling_source` is exactly one of: (a) a project design-system reference produced by `design-create-design-system` into the active project's `.spec` deliverables; (b) a client style-guide reference from runtime context (`business-context.md`); or (c) a recorded operator approval for agent-derived styling with branding evidence. If none resolves, implementation halts before the PDF render. `styling_source` is the resolver's recorded *output*, not a free-prose field and not itself the resolver — implementation defines the resolver and halt rule around it. This enumerable accept-state set is the deterministic checkable surface blueprint constraint 2 needs before its prose rule can be promoted to a blocking contract. `.claude/shared/design-systems/` does not exist on disk and its only planned occupant is the framework-internal operator-tooling DS — the wrong source for client deliverables (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/skills/admin-bootstrap-operator-ds/SKILL.md`).
4. Deliverable markdown shape — **the hard `.md` is the runtime `press-release.md` body with frontmatter stripped**: clean, client-facing, copy-pasteable, while provenance (`consumed_research_qa`, `placeholder_scan`, `styling_source`) stays in the runtime pack where the schema requires it. PHASE 16's 14 sections nest inside the template's `Headline / Body / Boilerplate` headings as body-internal structure, so no template `_schema_version` bump is needed (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`).

Adopted from Codex's position and carried into the checklist below:

- **Strict input boundary.** The drafting turn consumes the selected angle, research bundle, and approved research QA only. If the writer sees a gap, it returns a revision request against the research bundle rather than filling it with prose — keeping the no-new-facts non-goal enforceable at the turn, not just stated.
- **Dual content + binary verification.** Content checks (placeholder text, unsupported claims, missing methodology/source notes, mismatch with QA-approved findings) plus binary checks (file existence at the contract name, size, openability, text extraction, expected headline/client-name presence). Visual inspection of the print HTML or first rendered PDF page is required only where it can be done through existing `browser-core`/render tooling (`capture_creative`) without adding a second PDF stack.

The QA drafting gate is `status: approved` exactly as the enum allows (`approved`/`revise`/`blocked`, no `proxy-approved` value); proxy-based findings count only when documented inside the approved verdict.

## Detailed Checklist

### Press Release Drafting (ChatGPT turn via browser-core)

- [ ] Read runtime pack inputs: `research-bundle.md`, `research-qa.md`, `selected-angle.md`, `business-context.md` from `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- [ ] Block unless `research-qa.md` frontmatter `status` is `approved` (enum per `schemas/research-qa.schema.json`); proxy-based findings count only when the approved QA verdict documents them.
- [ ] Enforce the strict input boundary: consume the selected angle, research bundle, and approved QA only; on a content gap, return a revision request against the research bundle rather than inventing prose.
- [ ] Compose the drafting prompt from the QA-approved findings and PHASE 16 editorial rules from `source-pr-prompt.md`; require one pure raw markdown output block.
- [ ] Enforce the PHASE 16 structure inside the body: headline, subheadline, dateline, opening paragraph with strongest finding, study explanation, top findings, summary table, expert quote, why-now, additional findings, methodology summary, about-the-client boilerplate, media contact placeholder only if client data provides it, sources footer.
- [ ] Use factual, distribution-safe language; include limitations and caveats without undermining the story.
- [ ] Write the runtime `press-release.md` from the merged template with all required frontmatter fields filled (`consumed_research_qa`, `placeholder_scan`, `styling_source`, shared header fields).
- [ ] Run the placeholder gate per `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`: no `<FILL: ...>`, bracketed instructions, or unresolved citations; only then set `placeholder_scan: clear`.
- [ ] Save the hard markdown deliverable `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` beside the final PDF.

### Styling Gate

- [ ] Resolve `styling_source` to exactly one enumerated checkable state: (a) a project design-system reference from `design-create-design-system` in the active project's `.spec` deliverables; (b) a client style-guide reference from `business-context.md`; or (c) a recorded operator approval for agent-derived styling with branding evidence.
- [ ] Treat `styling_source` as the resolver's recorded output, not the resolver and not free prose; define the resolver and halt rule around it.
- [ ] If none of the three states resolves, halt before the PDF render and offer the operator: run a design-system pass (mini-blueprint lane) or approve agent-derived styling from website logo/colors.
- [ ] If agent-derived styling is approved, record branding source evidence in the runtime pack and in `styling_source`.
- [ ] Never render the final PDF while the gate is unresolved (blueprint constraint 2).
- [ ] Keep the enumerated accept-states as the deterministic checkable surface so the manifest constraint can later be promoted from prose to a blocking contract.

### PDF Rendering

- [ ] Convert the markdown deliverable to styled HTML using the workspace-owned print-styled template + conversion script and the resolved styling source (typography, color, logo, spacing, footer); author it print-first (page size, margins, footer) so `Page.printToPDF` print CSS matches the preview.
- [ ] Render `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf` through the new `browser-core` `render_pdf` operation; derive `mm-dd-yyyy` from one recorded run date in the runtime pack, not the re-render clock.
- [ ] Run content checks: no placeholders, no unsupported claims, methodology/source notes present, copy matches QA-approved findings.
- [ ] Run binary checks: file exists at the contract name, non-zero size, opens, text extracts, and the expected headline and client name appear.
- [ ] Perform a visual inspection of the print HTML or first rendered page only via existing `capture_creative`/render tooling — do not add a second PDF stack for it.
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
- Both consultants have written independent positions plus rebuttal addendums, and synthesis has closed the four decision forks: `render_pdf` browser-core op, workspace-owned print template + conversion script, enumerated styling-gate states with halt, and the frontmatter-stripped deliverable markdown with PHASE 16 body-internal nesting.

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
- 2026-06-10: Planning synthesis. Both consultants converged across two rebuttal rounds; closed the four forks (browser-core `render_pdf` op, workspace-owned print template + conversion script, enumerated styling-gate accept-states with halt, frontmatter-stripped deliverable markdown), adopted the strict input boundary and dual content+binary verification, and folded the enumerated `styling_source` states into the checklist. No user-choice escalation required.
