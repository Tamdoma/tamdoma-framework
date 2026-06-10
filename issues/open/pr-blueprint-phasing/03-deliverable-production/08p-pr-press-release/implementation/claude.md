# Position

This leaf is a thin execution layer over surfaces that already shipped, not new framework surface. The four planning forks are closed and inherited, not reopened: `render_pdf` on the browser-core render engine, a workspace-owned print template plus deterministic conversion, an enumerated styling-gate resolver with halt, and a frontmatter-stripped deliverable markdown. The only genuinely new code this leaf writes is (a) one `render_pdf` operation on the managed render engine and (b) this leaf's own styling-gate resolver and halt mechanics, which the artifact contract explicitly assigns here (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). Everything else — drafting, the placeholder gate, the runtime template, the deliverable names, the QA gate — is reuse.

The implementation brief on disk still carries retired anchors (`write-draft-pr-campaign`, `dev-build-pr-pdf`, `.claude/docs/architecture.md`); they must be dropped. The merged manifest binds the `pr-press-release` phase to `browser-core` and defers PR-domain skills to later owners, so spawning a render skill here is parallel-path machinery the codebase did not ask for (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

The drafting turn reuses the established browser-core ChatGPT pattern rather than inventing one: exactly as the merged QA turn composes its ChatGPT-UI prompt at the turn through the Tier-1 `connectors/browser-automation` entrypoint to the `browser-core` engine with no standalone prompt file, the press-release turn composes its drafting prompt the same way (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

# Recommended Direction

## Workstream A — browser-core `render_pdf` operation

The render engine already manages headless Chromium end to end for `render_html`/`capture_creative`: launch, CDP connect, `Target.createTarget`/attach, `Page.enable`/`Runtime.enable`/`Network.enable`, navigate (URL via `Page.navigate`, HTML via `Page.setDocumentContent`), wait for load/network-idle/fonts, then capture, then teardown (`.claude/browser-core/scripts/render.mjs`). The PDF op differs in exactly one step: `Page.printToPDF` instead of `Page.captureScreenshot`.

- Reshape, do not duplicate. Extract the shared launch/attach/navigate/wait/teardown body of `renderHtml` into one internal `withRenderSession(source, opts, capture)` helper, then make `renderHtml` (capture = `Page.captureScreenshot`) and a new `renderPdf` (capture = `Page.printToPDF`) both call it. Copy-pasting ~120 lines of session lifecycle for the PDF path would be the parallel-path duplication the host style avoids (`.claude/browser-core/scripts/render.mjs`).
- Add a dedicated `normalizePdfOptions` (paper width/height in inches, margins, `printBackground` default true, `preferCSSPageSize`, `scale`). The existing `normalizeRenderOptions` is screenshot-oriented — viewport plus `png|jpeg` — and is the wrong shape for print (`.claude/browser-core/scripts/render.mjs`).
- `Page.printToPDF` returns base64 `data`; decode to a Buffer and `writeFileSync` to `--output`, the same output-writing shape `captureCreative` already uses (`.claude/browser-core/scripts/render.mjs`).
- CLI: add a `render_pdf` branch beside `render_html`/`capture_creative` in `main()`; the USAGE/help text compiles from `COMMAND_MAP`, so no manual help edits are needed (`.claude/browser-core/scripts/render.mjs`).
- Register one `COMMAND_MAP` entry — `render_pdf: { engine: 'render', internal: 'render_pdf', signature, summary }` — and add `render_pdf` to the module doc-comment's "Render (managed CDP)" list. Adding an op is one map entry plus the engine implementation (`.claude/browser-core/scripts/browser-core.mjs`).

## Workstream B — workspace print template and deterministic conversion

- Add `templates/print/press-release.html` in the campaign package — a print-first styled template (paper size, margins, footer, and a system-font fallback stack) — placed beside `templates/runtime-pack/` rather than inside it, because it is a render asset, not a runtime-pack artifact (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Keep conversion structural, not a general markdown engine. The press release has a fixed shape — template headings `## Headline / ## Body / ## Boilerplate`, with PHASE 16's sections nesting under Body — so fill the print template's slots from those known sections instead of vendoring a CommonMark dependency. No markdown→HTML primitive exists in the framework today, and both browser-core and the campaign package are dependency-free; a structural fill keeps them that way (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`).
- House the conversion-plus-render orchestration script under a new package `scripts/` directory, following the framework's existing `scripts/` convention (as in `browser-core/scripts/`). The script reads the runtime `press-release.md`, strips frontmatter to the body, fills the print template with resolved styling tokens, then calls the browser-core `render_pdf` op (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

## Workstream C — styling resolver and halt (owned here)

Resolve `styling_source` to exactly one enumerated checkable state, then record it:

1. a project design-system reference produced by `design-create-design-system` into the active project's `.spec` deliverables;
2. a client style-guide reference from `business-context.md`;
3. a recorded operator approval for agent-derived styling, with branding evidence captured in the runtime pack;
4. otherwise halt before the PDF render.

`styling_source` is the resolver's recorded output, not the resolver and not free prose — the contract states the field records provenance only and that this leaf owns the halt behavior (`.claude/workspaces/seo/data-led-pr-campaign/README.md`). This enumerable accept-state set is the deterministic checkable surface constraint 2 names as the precondition for promoting its prose rule to a blocking contract (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).

## Workstream D — drafting, frontmatter, and gates

- Gate the drafting turn on `research-qa.md` `status: approved` (enum `approved`/`revise`/`blocked`, no proxy value); proxy-based findings count only when documented inside the approved verdict (`.claude/workspaces/seo/data-led-pr-campaign/schemas/research-qa.schema.json`).
- Compose the drafting prompt through `connectors/browser-automation` to `browser-core`; require one pure raw markdown output block; enforce the strict input boundary — on a content gap, return a revision request against the research bundle rather than inventing prose (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Write the runtime `press-release.md` from the template with every required frontmatter field filled (`consumed_research_qa`, `placeholder_scan`, `styling_source`, plus the shared header fields) (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`).
- Bind the final placeholder scan to the surface leaf `03p` owns rather than re-implementing it; set `placeholder_scan: clear` only after it passes (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Produce the hard `.md` as the runtime body with frontmatter stripped; provenance stays in the runtime pack (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`).

## Workstream E — verification, checkpoint, handoff

- Content checks: no placeholders, no unsupported claims, methodology/source notes present, copy matches QA-approved findings.
- Binary checks: file exists at the exact contract name `seo/deliverables/pr/{client}-press-release-mm-dd-yyyy.pdf`, non-zero size, opens, text extracts, and the expected headline and client name appear (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Visual inspection of the print HTML or first page only through existing `capture_creative`/render tooling — do not add a second PDF stack for it (`.claude/browser-core/scripts/render.mjs`).
- Align the deliverable verification with the named `deterministic-deliverable-verification` barrier `PCC-DLPR-010` at `pr-final-review`; read its exact contract before wiring checks (`.claude/workflow/orchestrator/verification.md`).
- Stop for operator approval at user checkpoint 4, then satisfy handoff `PCC-DLPR-006` to `pr-research-article` via the handoff-schema hook (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Date determinism: capture one run date at draft time, record it in the render notes, and derive both the `.md` and `.pdf` filenames from it so a re-render cannot fork the deliverable name.

# Risks

- `Page.printToPDF` applies print CSS, not the screen CSS of a `capture_creative` preview; if the template is not authored print-first the PDF will not match the inspected HTML (`.claude/browser-core/scripts/render.mjs`).
- The `withRenderSession` extraction touches the working `render_html`/`capture_creative` paths; it needs `render.mjs --self-check` plus a before/after render regression so the refactor does not silently change screenshot behavior (`.claude/browser-core/scripts/render.mjs`).
- Fonts: design-system web fonts need network access in headless Chromium at render time; without a system-font fallback stack a fenced environment degrades to default serif (`.claude/browser-core/scripts/render.mjs`).
- Gate theater: if the resolver accepts free-prose `styling_source`, the halt is decorative; it must require one of the enumerated resolvable references or a recorded approval (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).
- Scope creep: re-implementing the placeholder scanner (owned by `03p`) or authoring PR-domain render skills duplicates ownership and stalls wave 3A (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

# Simpler Alternative

Skip the browser-core extension: the phase produces the styled print HTML plus the markdown deliverable, the operator prints the HTML to PDF manually at checkpoint 4, and the framework verifies only that the PDF exists at the contract path. This ships with zero engine change but makes the one hard distribution artifact a manual step, weakens reproducibility (the stated outcome), and leaves constraint 2 without a deterministic render lane. I would take it only as a fallback if the `withRenderSession` refactor proves riskier than expected during execution.

# Checklist

## A. browser-core `render_pdf`
- [ ] Extract `withRenderSession(source, opts, capture)` from `renderHtml`; re-point `renderHtml` at it with `capture = Page.captureScreenshot` (`.claude/browser-core/scripts/render.mjs`).
- [ ] Add `normalizePdfOptions` (paperWidth/paperHeight inches, margins, `printBackground` default true, `preferCSSPageSize`, `scale`).
- [ ] Add `renderPdf(source, options)` calling `withRenderSession` with `capture = Page.printToPDF`; decode base64 → Buffer → `writeFileSync`.
- [ ] Add the `render_pdf` CLI branch in `main()`; confirm USAGE/help compiles from `COMMAND_MAP`.
- [ ] Add the `render_pdf` `COMMAND_MAP` entry and the module doc-comment Render list (`.claude/browser-core/scripts/browser-core.mjs`).
- [ ] Run `render.mjs --self-check` and a before/after render regression on `render_html`/`capture_creative`.

## B. Print template + conversion
- [ ] Add `templates/print/press-release.html` (print-first: paper size, margins, footer, system-font fallback) (`.claude/workspaces/seo/data-led-pr-campaign/`).
- [ ] Add the package `scripts/` conversion+render orchestration script: read runtime `press-release.md`, strip frontmatter, fill template slots from `## Headline`/`## Body`/`## Boilerplate`, call `render_pdf`.
- [ ] Map PHASE 16 sections into the Body slot deterministically; no markdown-engine dependency, no schema bump.

## C. Styling resolver + halt
- [ ] Implement the four-state resolver (project DS reference | client style-guide reference | recorded operator approval w/ evidence | halt) and write the resolved reference into `styling_source`.
- [ ] Record agent-derived branding evidence in the runtime pack when state 3 is used.
- [ ] Block the render whenever the gate is unresolved (constraint 2).

## D. Drafting + frontmatter + gates
- [ ] Block drafting unless `research-qa.md` `status: approved` (`schemas/research-qa.schema.json`).
- [ ] Compose the drafting prompt via `connectors/browser-automation` → `browser-core`; require one raw markdown block; enforce the gap → revision-request boundary.
- [ ] Fill all required runtime frontmatter; bind the placeholder scan to `03p`'s surface; set `placeholder_scan: clear` only on pass.
- [ ] Emit the hard `.md` as the frontmatter-stripped body.

## E. Verification + checkpoint
- [ ] Content checks (placeholders, unsupported claims, methodology/source notes, QA-match).
- [ ] Binary checks (exists at contract name, size, opens, text extracts, headline/client present).
- [ ] Visual inspection only via existing `capture_creative`/render tooling.
- [ ] Align checks with `PCC-DLPR-010` deterministic-deliverable-verification (`.claude/workflow/orchestrator/verification.md`).
- [ ] Operator checkpoint 4; satisfy `PCC-DLPR-006` handoff.
- [ ] Derive both filenames from one recorded run date.

## Preservation
- [ ] No merged schema/template `_schema_version` change.
- [ ] `browser-core` stays the only browser automation lane (constraint 3).
- [ ] Runtime state stays out of `seo/deliverables/pr/`; hard deliverables stay out of `.spec/`.
- [ ] Do not re-implement the `03p` placeholder-scanner binding or author new PR-domain skills.

## Rebuttal Addendum

Responding to Codex's independent implementation position, measured against the same host-codebase scan. We converge on the shape: `render_pdf` as an additive managed-render op, workspace-owned conversion with browser-core kept generic, an enumerated blocking styling resolver with `styling_source` as the recorded resolver output, the strict QA-approved input boundary, dual content+binary verification, and one recorded run date for both filenames. The differences are one real implementation fork plus several complementary additions worth merging in each direction.

The one real fork — how `render_pdf` reuses `renderHtml`'s session lifecycle:

- Codex says "reuse the existing launch, navigation, network-idle, font-wait, teardown" and "call `Page.printToPDF` after the same page-readiness sequence used by `renderHtml`" without explicitly refactoring `renderHtml` (`.claude/browser-core/scripts/render.mjs`). Read literally that risks either duplicating ~120 lines of session lifecycle or reaching into `renderHtml`'s internals. My position is the cleaner reshape: extract the shared body into one `withRenderSession(source, opts, capture)` helper that both ops call.
- The host code supports the extraction being safe, not just tidy. The only screenshot-specific steps are `Emulation.setDeviceMetricsOverride` and `computeCaptureClip` + `Page.captureScreenshot` (clip / `captureBeyondViewport` / `fromSurface`); everything else — launch, attach, `navigateRenderSource`, `waitForLoadComplete`, network-idle, `waitForFontsReady`, teardown, `wrapRenderFailure`, and the `render.start`/`render.ok` observable logging — is generic and already mode-agnostic (`.claude/browser-core/scripts/render.mjs`). So the shared lifecycle factors out without disturbing the screenshot path: viewport emulation and clip stay in the `renderHtml` tail (print uses paper size, not device metrics), and `render_pdf`'s tail is just `Page.printToPDF`. Codex's own emphasis on preserving `RenderFailedError` and observable logging is satisfied by the extraction, because those live in the shared body. Net: keep the extraction, guarded by the `render.mjs --self-check` plus before/after `render_html`/`capture_creative` regression I already listed, which directly answers the regression concern the literal "reuse in place" reading is trying to avoid.

Complementary additions from Codex I adopt into synthesis:

- Make "synthesize `implementation/plan.md` first" an explicit workstream-zero. Codex is right that the on-disk brief is too thin and still carries the stale `write-draft-pr-campaign` / `dev-build-pr-pdf` anchors; the plan must be rewritten to name real target surfaces before `implement-issue` runs, so stale anchors do not leak into code (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`).
- Add `browser-core --self-check` command-map coverage for `render_pdf`, not just `render.mjs --self-check`. The self-check probes both engines, so the new op should report through the command map (`.claude/browser-core/scripts/browser-core.mjs`).
- Carry Codex's explicit template-placeholder-vs-final-placeholder distinction: the runtime template intentionally ships `<FILL: ...>` tokens and is exempt, so the scan must fire only on runtime artifacts and hard deliverables, never the template (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`; `.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`).

Additions in my position Codex's omits that synthesis should keep: the structural (not general-markdown-engine) conversion mechanism — which concretely satisfies Codex's own "no general-purpose markdown publishing framework" constraint — and aligning the binary checks with the named `deterministic-deliverable-verification` barrier `PCC-DLPR-010` at `pr-final-review` (`.claude/workflow/orchestrator/verification.md`).

Net: no fork needs user escalation. Both positions resolve the same way; synthesis should adopt the four workstreams plus a workstream-zero plan rewrite, the `withRenderSession` extraction, the structural conversion, the enumerated resolver, and the union verification list.

## Addendum Log

- 2026-05-27: Placeholder file created during series materialization.
- 2026-06-10: Independent implementation position written against the approved planning synthesis and live host surfaces (render engine, COMMAND_MAP, artifact contract, runtime template, blueprint manifest); recommends a `withRenderSession` extraction plus `render_pdf`, a workspace print template with structural conversion, the four-state styling resolver, and the merged verification list. Retired the brief's stale `write-draft-pr-campaign` / `dev-build-pr-pdf` / `architecture.md` anchors.
- 2026-06-10: Rebuttal addendum written against Codex's independent implementation position (not its rebuttal); confirmed the `withRenderSession` extraction is safe via the clean screenshot-specific/generic split in `render.mjs`, adopted Codex's plan-rewrite-first workstream, `browser-core --self-check` coverage, and template-vs-final placeholder distinction, and kept the structural conversion and `PCC-DLPR-010` verification alignment. No fork needs escalation.
