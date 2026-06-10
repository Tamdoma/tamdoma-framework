# Implementation Brief

Parent seed: `issues/open/pr-blueprint-phasing/pr-blueprint-phasing.md`
Series: `issues/open/pr-blueprint-phasing/`
Phase: `03-deliverable-production`
Issue root: `issues/open/pr-blueprint-phasing/03-deliverable-production/08p-pr-press-release/`

## Inherited Intent Snapshot

Requested change: Implement the `pr-press-release` phase — draft the press release as raw markdown through ChatGPT (via `browser-core`), then render a styled PDF — against the merged blueprint, artifact contract, and schemas.

Execution outcome sought: QA-approved research becomes a clean, copy-pasteable hard markdown deliverable plus a styled distribution PDF under `seo/deliverables/pr/`, with provenance recorded in the runtime pack.

Why this implementation matters now: The PR campaign needs a repeatable, distribution-ready hard deliverable and a deterministic PDF styling gate; the live workflow previously produced copy that needed manual extraction and renaming.

Constraints and exclusions: Do not proceed without `research-qa.md` `status: approved`. Do not invent facts when the research bundle has a gap — return a revision request. Do not invent styling when the styling gate is unresolved — halt for operator choice. Keep `browser-core` the only browser automation lane (blueprint constraint 3). Do not bump any merged schema/template `_schema_version`.

Complexity posture: Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. The only genuinely new code is one `render_pdf` op on the managed render engine plus this leaf's styling resolver/halt; everything else reuses merged surfaces.

Execution trigger: Start after this implementation synthesis is approved and after the `research-qa` implementation exists to produce an `approved` verdict.

## Implementation Scope

- Add a `render_pdf` operation to the `browser-core` managed render engine (CDP `Page.printToPDF`), shaped to the existing `COMMAND_MAP` op-table convention.
- Add a workspace-owned print-styled HTML template plus a deterministic structural conversion + render-orchestration script under the data-led-PR campaign package.
- Implement the styling-source resolver and halt (owned by this leaf).
- Implement the drafting turn (ChatGPT via `connectors/browser-automation` → `browser-core`) with a strict input boundary, frontmatter population, placeholder gate, and the two deliverable writes.
- Implement dual content + binary verification, the operator checkpoint, and the handoff.

## Non-Goals

- Do not write the research article or journalist pitch (later leaves).
- Do not reopen the approved angle or the research-QA verdict shape.
- Do not add unsupported claims for press-release drama.
- Do not bump `_schema_version` of any merged schema/template.
- Do not put PR-specific markdown/template semantics into `browser-core`.
- Do not re-implement the placeholder scanner (owned by leaf `03p`) or author new PR-domain skills.
- Do not define browser-run manifest/log artifacts (leaf 11) or pack promotion (leaf 12).

## Deliverables

- `render_pdf` operation in `.claude/browser-core/scripts/render.mjs` plus its `COMMAND_MAP` entry in `.claude/browser-core/scripts/browser-core.mjs`.
- `templates/print/press-release.html` and a package `scripts/` conversion+render orchestration script under `.claude/workspaces/seo/data-led-pr-campaign/`.
- Styling-source resolver + halt mechanics in the press-release workflow.
- Runtime `press-release.md` (with required frontmatter) plus render notes under `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
- Hard deliverables `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.md` and `.pdf`.

## Inherited Decisions (from planning synthesis)

Carried verbatim from `planning/plan.md` `## Decisions`; not reopened here:

1. PDF render lane = one additive `browser-core` `render_pdf` op on the managed CDP render path; no new skill, no non-browser converter, no new dependency.
2. Markdown→HTML conversion stays out of `browser-core`; the workspace package owns a deterministic print template + conversion script.
3. Styling gate resolves `styling_source` to exactly one of three enumerated checkable states or halts; `styling_source` is the resolver's recorded output, not free prose.
4. Hard `.md` is the runtime `press-release.md` body with frontmatter stripped; PHASE 16's 14 sections nest body-internal under `Headline / Body / Boilerplate`; no template `_schema_version` bump.

Plus the strict input boundary and dual content+binary verification adopted from Codex, and the `status: approved` QA gate (enum `approved`/`revise`/`blocked`, no proxy value).

## Resolved Implementation Fork

**How `render_pdf` reuses `renderHtml`'s session lifecycle — merged decision.**

Both implementation consultants converged on the deliverable shape; the one fork was the reuse mechanism. Claude argued for extracting a shared `withRenderSession(source, opts, capture)` helper; Codex agreed on avoiding duplicated lifecycle but warned synthesis against mandating a large named refactor before the implementer has the file open.

Merged decision: **extract the shared session lifecycle, named `withRenderSession`, as the recommended shape, but bind the contract to the outcome.** The host code supports the extraction being safe, not just tidy — in `render.mjs` the only screenshot-specific steps are `Emulation.setDeviceMetricsOverride` and `computeCaptureClip` + `Page.captureScreenshot`; launch, attach, `navigateRenderSource`, `waitForLoadComplete`, network-idle, `waitForFontsReady`, teardown, `wrapRenderFailure`, and the `render.start`/`render.ok` observable logging are already mode-agnostic. The binding contract is: no duplicated managed-CDP lifecycle, no regression to `render_html`/`capture_creative` behavior, and PDF-specific normalization isolated around `Page.printToPDF`. The implementer may take the smallest safe reshaping if the open file reveals a reason, but the extraction is the default because the split is clean. The guardrail is `render.mjs --self-check` plus a before/after `render_html`/`capture_creative` render regression.

No fork requires user escalation.

## Ordered Execution Structure

### Workstream A — browser-core `render_pdf` operation

1. Extract `withRenderSession(source, opts, capture)` from `renderHtml`; re-point `renderHtml` at it with `capture = Page.captureScreenshot`, keeping viewport emulation + clip in the screenshot tail.
2. Add `normalizePdfOptions` (paperWidth/paperHeight in inches, margins, `printBackground` default true, `preferCSSPageSize`, `scale`) — separate from the screenshot-oriented `normalizeRenderOptions`.
3. Add `renderPdf(source, options)` calling `withRenderSession` with `capture = Page.printToPDF`; decode the returned base64 `data` to a Buffer and `writeFileSync` to `--output`, matching the existing output-writing shape.
4. Add the `render_pdf` dispatch branch in `render.mjs` `main()`, **and add `render_pdf` to the static `USAGE` template string in `render.mjs`** (the render CLI help is a hand-maintained `USAGE` constant, not COMMAND_MAP-compiled — see Doc/Code Tensions).
5. Extend `render.mjs --self-check` so it reports the new op.
6. Register the `COMMAND_MAP` entry in `browser-core.mjs` — `render_pdf: { engine: 'render', internal: 'render_pdf', signature, summary }` — and add `render_pdf` to the module doc-comment "Render (managed CDP)" list. The browser-core outer help is COMMAND_MAP-compiled, so it picks the op up automatically.
7. Confirm `browser-core --self-check` (which probes both engines) reports `render_pdf` through the command map.
8. Run a before/after render regression on `render_html`/`capture_creative` to prove the extraction did not change screenshot behavior.

### Workstream B — workspace print template + deterministic conversion

1. Add `.claude/workspaces/seo/data-led-pr-campaign/templates/print/press-release.html` — print-first (paper size, margins, footer, system-font fallback stack), beside `templates/runtime-pack/` rather than inside it (it is a render asset, not a runtime-pack artifact).
2. Add a package `scripts/` conversion+render orchestration script (following the framework's `scripts/` convention as in `browser-core/scripts/`): read runtime `press-release.md`, strip frontmatter to the body, fill the print template's slots from the known `## Headline` / `## Body` / `## Boilerplate` sections, apply resolved styling tokens, then call the browser-core `render_pdf` op.
3. Keep conversion structural, not a general markdown engine: fill template slots from the fixed section shape (PHASE 16 sections nest under Body) rather than vendoring a CommonMark dependency. No markdown→HTML primitive exists in the framework today and both packages are dependency-free; keep them that way. Map PHASE 16 body structures (summary table, methodology notes, sources, nested sections) deterministically so the PDF does not silently drop tables, links, or lists relative to the `.md`.
4. Keep `browser-core` unaware of press-release sections, runtime-pack fields, and SEO workspace naming.

### Workstream C — styling resolver and halt (owned here)

1. Implement the resolver: resolve `styling_source` to exactly one enumerated checkable state — (a) a project design-system reference produced by `design-create-design-system` into the active project's `.spec` deliverables; (b) a client style-guide reference from `business-context.md`; (c) a recorded operator approval for agent-derived styling with branding evidence captured in the runtime pack.
2. If none resolves, halt before the PDF render and offer the operator a design-system pass or approved agent-derived styling from website logo/colors.
3. Write the resolved reference into `styling_source` (recorded output, not the resolver, not free prose). When state (c) is used, record branding-source evidence in the runtime pack.
4. Never render the final PDF while the gate is unresolved (blueprint constraint 2). Keep the enumerated accept-states as the deterministic checkable surface so the manifest constraint can later be promoted from prose to a blocking contract.

### Workstream D — drafting, frontmatter, and gates

1. Read runtime-pack inputs: `research-bundle.md`, `research-qa.md`, `selected-angle.md`, `business-context.md` from `.spec/workspaces/seo/data-led-pr-campaign/<client_slug>/<run_id>/`.
2. Block unless `research-qa.md` `status` is `approved`; proxy-based findings count only when documented inside the approved verdict.
3. Compose the drafting prompt through `connectors/browser-automation` → `browser-core` at the turn (no standalone prompt file); require one pure raw markdown output block; enforce the strict input boundary — on a content gap, return a revision request against the research bundle rather than inventing prose.
4. Enforce the PHASE 16 structure inside the body (headline, subheadline, dateline, opening with strongest finding, study explanation, top findings, summary table, expert quote, why-now, additional findings, methodology summary, about-the-client boilerplate, media-contact placeholder only if client data provides it, sources footer); factual distribution-safe language with caveats.
5. Write the runtime `press-release.md` from the merged template with all required frontmatter filled (`consumed_research_qa`, `placeholder_scan`, `styling_source`, plus shared header fields).
6. Bind the final placeholder scan to leaf `03p`'s surface rather than re-implementing it; the scan fires on runtime artifacts and hard deliverables only — never the template, whose `<FILL: ...>` tokens are intentional and exempt. Set `placeholder_scan: clear` only on pass.
7. Produce the hard `.md` as the runtime body with frontmatter stripped; provenance stays in the runtime pack.

### Workstream E — verification, checkpoint, handoff

1. Content checks: no placeholders, no unsupported claims, methodology/source notes present, copy matches QA-approved findings.
2. Binary checks: file exists at the exact contract name `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`, non-zero size, opens, text extracts, and the expected headline and client name appear.
3. Visual inspection of the print HTML or first rendered page only through existing `capture_creative`/render tooling — do not add a second PDF stack.
4. Align the binary/deliverable checks with the named `deterministic-deliverable-verification` barrier `PCC-DLPR-010` at `pr-final-review`; read its exact contract (`.claude/workflow/orchestrator/verification.md`) before wiring checks.
5. Capture one run date at draft time, record it in the render notes, and derive both `.md` and `.pdf` filenames from it so a re-render cannot fork the deliverable name.
6. Stop for operator approval at user checkpoint 4; present the markdown path, PDF path, styling provenance, and verification result. Record requested edits in the runtime pack and regenerate before approval.
7. After approval, satisfy handoff `PCC-DLPR-006` to `pr-research-article` via the handoff-schema hook.

## Risks

- `Page.printToPDF` applies print CSS, not the screen CSS of a `capture_creative` preview; if the template is not authored print-first, the PDF will not match the inspected HTML.
- The `withRenderSession` extraction touches the working `render_html`/`capture_creative` paths; it needs `render.mjs --self-check` plus a before/after render regression so the refactor does not silently change screenshot behavior.
- Putting PR-specific parsing or template logic into `browser-core` would make the shared render core depend on one SEO workspace's artifact semantics — keep conversion workspace-owned.
- Treating `styling_source` as proof by itself makes the halt decorative; the resolver and halt mechanics must live in this leaf, accepting only the three enumerated states.
- PDF verification that only checks file existence is fake confidence; a zero-byte or blank PDF must fail the text-extraction/headline checks.
- Fonts: design-system web fonts need network access in headless Chromium at render time; without a system-font fallback stack a fenced environment degrades to default serif.
- Drafting drift: if the prompt is allowed to fill evidence gaps, the release drifts from approved research; gaps must become revision requests.
- Markdown loss: structural conversion must map PHASE 16 tables/links/lists or the PDF silently drops content the `.md` keeps.

## Regression Checklist

- [x] `render_html` and `capture_creative` behavior unchanged after the `withRenderSession` extraction (before/after regression + `render.mjs --self-check`).
- [x] `browser-core --self-check` reports `render_pdf` through the command map.
- [x] Press release does not change the selected angle.
- [x] Markdown and PDF filenames follow the contract exactly and derive from one recorded run date.
- [x] No unresolved placeholders in runtime or hard deliverables; the template's `<FILL: ...>` tokens are not scanned.
- [x] Styling provenance recorded; PDF never rendered while the gate is unresolved.
- [x] PDF render failure is never reported as success (text-extraction/headline checks gate it).
- [x] No merged schema/template `_schema_version` change.
- [x] `browser-core` remains the only browser automation lane.
- [x] Runtime state stays out of `seo/deliverables/pr/`; hard deliverables stay out of `.spec/`.
- [x] The `03p` placeholder-scanner binding is reused, not re-implemented; no new PR-domain skill authored.

## Rollout Notes

If the `withRenderSession` extraction proves riskier than expected during execution, the documented fallback (planning `## Simpler Alternative`) is to ship the styled print HTML + markdown deliverable and have the operator print to PDF manually at checkpoint 4, with the framework verifying only PDF existence at the contract path. Take it only as a fallback: it weakens reproducibility and leaves constraint 2 without a deterministic render lane.

## Done Means

- `render_pdf` ships on the managed render engine and is reported by both self-checks, with screenshot paths unregressed.
- The workspace print template + conversion script produce a styled PDF from the resolved styling source without `browser-core` learning PR semantics.
- The styling resolver halts on an unresolved gate and records the resolved state in `styling_source`.
- The runtime `press-release.md` carries all required frontmatter; the hard `.md` is its frontmatter-stripped body; both deliverables exist under `seo/deliverables/pr/` with contract naming.
- Dual content + binary verification passes and aligns with `PCC-DLPR-010`; the operator approves at checkpoint 4; handoff `PCC-DLPR-006` is satisfied.

## Grounding Anchors

- `.claude/browser-core/scripts/render.mjs`
- `.claude/browser-core/scripts/browser-core.mjs`
- `.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`
- `.claude/workspaces/seo/data-led-pr-campaign/README.md`
- `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`
- `.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`
- `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`
- `.claude/skills/admin-bootstrap-operator-ds/SKILL.md`
- `.claude/workflow/orchestrator/verification.md`
- `issues/open/pr-blueprint-phasing/source-pr-prompt.md`

## Doc/Code Tensions

- Claude's independent implementation position asserted that `render.mjs` USAGE/help compiles from `COMMAND_MAP` so no manual help edit is needed; Codex asserted the render CLI help is a static `USAGE` string needing a manual branch. Resolved against the live surface in Codex's favor: `render.mjs` defines a static `USAGE` template (`render.mjs:748`) that `main()` writes verbatim (`render.mjs:858`); only `browser-core.mjs` compiles help from `COMMAND_MAP` (`browser-core.mjs:226`). The execution plan therefore names an explicit edit to the static `USAGE` string in `render.mjs` plus the COMMAND_MAP entry in `browser-core.mjs`.
- Both `--self-check` surfaces are confirmed present: `render.mjs --self-check` (`render.mjs:862`) and `browser-core --self-check` (`browser-core.mjs:346`), the latter probing both engines. The plan exercises both.
- Codex QA confirmed the design-system provenance path against the framework workspace deliverable convention: `.spec/workspaces/[workspace]/deliverables/design/systems/[project]/tokens.yaml`. The implementation initially climbed from `.spec/workspaces/seo/data-led-pr-campaign/<client>/<run_id>/` to `.spec/workspaces/deliverables/...`; the QA patch corrected it to `.spec/workspaces/seo/deliverables/...` and added recorded-provenance validation before render.

## Review Addendum

### Review - Codex

- Last review date: 2026-06-10
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: ready for lifecycle transition to C-ready
- Summary: Second QA pass verified the repaired Workstream D drafting/content-boundary gate and shared placeholder-scanner binding. No blocking implementation issues found.

#### Fix Checklist
- [x] Fix styling resolver provenance validation before render.
  - [x] Correct design-system lookup to `.spec/workspaces/seo/deliverables/design/systems/<client>/tokens.yaml` for the PR runtime root shape.
  - [x] Reject stale recorded design-system paths, client-style-guide values absent from `business-context.md`, and operator-approved styling without existing path or URL evidence.
  - [x] Verify the script resolves design-system provenance and completes PDF/text verification in a focused runtime fixture.
- [x] Implement and verify the Workstream D drafting/content-boundary contract.
  - [x] Compose the ChatGPT drafting turn through `connectors/browser-automation` to `browser-core`, with one raw markdown output block and revision-request behavior for research gaps.
  - [x] Verify the generated press release does not change the selected angle.
  - [x] Verify unsupported claims, methodology/source notes, and QA-approved finding alignment beyond placeholder and PDF text checks.
- [x] Bind placeholder scanning to the leaf `03p` shared surface instead of maintaining a separate local regex copy, or record a defensible existing-surface reason if no callable binding exists.

## Addendum Log

- 2026-05-27: Implementation brief seeded.
- 2026-06-10: Implementation synthesis. Both consultants converged; rewrote the thin seed into an execution brief with five workstreams (A render_pdf op, B workspace print template + structural conversion, C styling resolver/halt, D drafting/frontmatter/gates, E verification/checkpoint/handoff). Resolved the one fork (`withRenderSession` extraction) as a merged decision — extract as the recommended shape, bind the contract to the no-duplication/no-regression outcome with self-check + regression guardrails. Dropped the stale `write-draft-pr-campaign` / `dev-build-pr-pdf` / `architecture.md` anchors. Recorded the `render.mjs` static-`USAGE`-vs-COMMAND_MAP tension (resolved in Codex's favor against the live surface). No user-choice escalation required.
- 2026-06-10: Review - Codex, GPT-5 Codex session. QA pass fixed the styling resolver's workspace design-system path and recorded-provenance validation, verified render and deliverable checks, and left Workstream D drafting/content-boundary plus exact 03p placeholder binding open.
- 2026-06-10: QA repair pass. Added the shared callable placeholder scanner, bound press-release scripts to that shared surface, added the `press-release-draft.mjs` drafting/content-boundary gate, verified draft-plus-render fixture, and closed the Review - Codex checklist items.
- 2026-06-10: Review - Codex, GPT-5 Codex session. Second QA pass inspected the repaired diff, re-ran focused syntax/browser-core verification, confirmed the prior Workstream D and placeholder-scanner findings are closed, and found no blocking issues. Lifecycle state was not advanced because the primary checkout has unrelated dirty issue work.
