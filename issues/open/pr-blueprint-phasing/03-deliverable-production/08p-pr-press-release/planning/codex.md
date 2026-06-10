# Position

The press release phase should be split internally between writing and rendering, even if it appears as one operator-facing deliverable phase. Markdown and PDF have different failure modes: markdown can be unsupported or placeholder-filled, while PDF can be badly styled or unopenable.

# Recommended Direction

Draft the press release from QA-approved research only, save markdown source, then render the PDF through `dev-build-pr-pdf` or equivalent. The styling gate should be blocking: use a global shared design system when present; otherwise halt for operator choice. This respects the framework split between runtime evidence and root deliverables (`.claude/docs/architecture.md`).

The press release should include a methodology note and source note. That keeps data-led PR claims defensible when journalists or distribution platforms inspect the basis.

# Risks

- If markdown is not saved, the PDF is hard to regenerate or edit.
- If no design-system branch exists, the renderer will improvise styling run by run.
- If final copy can bypass research QA approval, unsupported claims can reach the PDF.

# Simpler Alternative

Save only a markdown press release and skip PDF rendering. I reject this because the operator explicitly asked for a distribution-ready PDF.

# Checklist

- [ ] Consume QA-approved findings only.
- [ ] Save raw markdown source.
- [ ] Render PDF with design-system gate.
- [ ] Use requested PDF filename convention.
- [ ] Check placeholder absence and PDF openability.
- [ ] Require operator approval.

## Detailed Planning Notes

The press release phase should be treated as two linked deliverables: a raw markdown source and a PDF distribution artifact. The markdown source is necessary because ChatGPT output must be copy-pasteable, inspectable, and regenerable. The PDF is necessary because the operator explicitly wants a press release distribution deliverable. The blueprint should never render a PDF from hidden conversation text without first saving the markdown source.

The input boundary should be strict. This phase consumes the selected angle, research bundle, and approved research QA report. It should not run new calculations, discover new sources, or shift the story angle because those behaviors belong upstream. If the writer sees a gap, it should return a revision request against the research bundle rather than filling the gap with prose.

The press release structure should be predictable enough to validate. I would require headline, subheadline, dateline, lead, body, client quote or quote placeholder policy, methodology note, source note, boilerplate, and media contact treatment. If media contact data is not known, the output should either omit it according to the contract or use an explicit operator-supplied placeholder category that is allowed by the artifact contract. It should never leak `[insert contact]` into final deliverables.

The PDF style branch is a real gate. If a global shared design system exists, the renderer uses it. If not, the phase halts and asks the operator whether to run the design-system mini-blueprint or let the agent derive styling from the client's website logo/colors. That choice must be recorded. "Just make a nice PDF" is not a stable framework behavior.

Verification should inspect both content and binary output. Content checks should cover placeholder text, unsupported claims, missing methodology/source notes, and mismatch with QA-approved findings. PDF checks should cover file existence, file size, openability, text extraction, and whether the expected title/client name appears. If visual rendering tooling exists, this issue should require at least one rendered-page/screenshot inspection for obvious layout problems.

The operator checkpoint belongs after the PDF exists, not after markdown only. The operator needs to approve the thing that will be distributed. If the operator asks for edits, the workflow should regenerate markdown first and then regenerate the PDF from that markdown, keeping the source of truth clear.

## Rebuttal Addendum

Claude's position lands the important host-codebase correction: my initial position's `dev-build-pr-pdf` and global shared design-system language should not survive synthesis as literal implementation direction. The merged manifest binds `pr-press-release` to `browser-core`, says `browser-core` is the only browser automation lane, and treats PR-domain skills as future/gap-analysis work rather than this leaf's implementation surface (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`). The runtime contract also says `styling_source` is only a provenance field today and that this leaf owns the halt mechanics, not a preexisting global styling branch (`.claude/workspaces/seo/data-led-pr-campaign/README.md`).

I agree with Claude that the PDF lane should be a small `browser-core` extension instead of a new converter stack or new PR-specific rendering skill. The current command table exposes `render_html` and `capture_creative` on the managed render engine, and the render path is already an internal CDP path for HTML/CSS rendering (`.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/render.mjs`). A sibling PDF operation using Chromium print output is the lowest net-complexity addition that preserves the manifest constraint.

I also agree that markdown-to-HTML conversion should remain campaign/workspace-owned. `browser-core` should render a supplied HTML or URL; it should not learn data-led PR markdown semantics. The SEO campaign package already owns runtime templates and artifact contracts, including `press-release.md`, required `consumed_research_qa`, `placeholder_scan: clear`, and `styling_source` fields (`.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`). That is the right home for a deterministic print template and conversion helper.

The styling gate should use Claude's precedence with one tightening: the plan should name the checkable states, not just the source order. A resolved `styling_source` should be either a project design-system reference, a client style-guide reference from runtime context, or a recorded operator approval for agent-derived styling with evidence. If none resolves, implementation must halt before PDF render. This matches the current absence of `.claude/shared/design-systems/` on disk and the fact that the only documented bootstrap target there is `_operator`, a framework-internal operator-tooling design system rather than client-facing campaign styling (`.claude/skills/admin-bootstrap-operator-ds/SKILL.md`).

Where I still want synthesis to keep my original emphasis is verification. Claude's PDF plan is right, but it should carry explicit checks for source markdown, placeholder absence, PDF openability, extracted text/headline presence, and operator checkpoint approval. The shared placeholder scanner is the live surface for final-output placeholder rejection, and the source prompt's PHASE 16 requires the press release to be calculated, sourced, caveated, and structured enough for journalists (`.claude/skills/_shared/subroutines/detection/placeholder-scanning.md`; `issues/open/pr-blueprint-phasing/source-pr-prompt.md`).

Recommended synthesis: adopt Claude's four fork decisions, retire my stale proposed-skill/global-DS wording, and preserve the stricter verification/checkpoint requirements from my position. That gives the implementation phase a narrow contract: QA-approved inputs only, clean markdown source, workspace-owned print HTML, `browser-core` PDF render, resolvable styling provenance, no placeholders or unsupported claims, and operator approval of the final PDF before downstream PR deliverables consume it.

### Rebuttal of Rebuttal

Claude's rebuttal is correct on the two substantive forks. I do not contest the render-lane correction: the manifest binds `pr-press-release` to `browser-core`, pins `browser-core` as the only browser automation lane, and treats PR-domain skills as later gap-analysis work, so synthesis should choose a `render_pdf` operation on the existing managed render path rather than any `dev-build-pr-pdf`-style skill (`.claude/workspaces/seo/blueprints/data-led-pr-campaign.md`; `.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/render.mjs`). I also do not contest the styling-source correction: `.claude/shared/` currently contains no client-facing `design-systems/` surface, and the documented `_operator` target is framework-internal operator tooling, so synthesis should use project/client styling evidence or halt for operator approval (`.claude/shared/`; `.claude/skills/admin-bootstrap-operator-ds/SKILL.md`; `.claude/workspaces/seo/data-led-pr-campaign/README.md`).

The one tightening I want synthesis to preserve is that `styling_source` is not itself a full validation mechanism yet. The artifact contract says the field records provenance only and leaves halt behavior to this leaf, so implementation should define the resolver and halt rule around that field rather than pretend the current template/schema already enforces it (`.claude/workspaces/seo/data-led-pr-campaign/README.md`; `.claude/workspaces/seo/data-led-pr-campaign/templates/runtime-pack/press-release.md`). A good synthesis wording is: "`styling_source` must be filled from a resolver that proves an existing project design-system path, client style-guide reference, or recorded operator approval; otherwise the phase halts before PDF render."

I would also slightly narrow Claude's "screenshot inspection is free" claim. Existing `capture_creative` makes visual inspection of the generated print HTML cheap; it does not by itself prove the final PDF rasterizes identically unless implementation adds or reuses a PDF page-render check (`.claude/browser-core/scripts/browser-core.mjs`; `.claude/browser-core/scripts/render.mjs`). Synthesis should require text/openability checks for the PDF and require a visual inspection of the print HTML or first rendered PDF page only when that can be done through existing browser-core/render tooling without adding a second PDF stack.

Net after the second round: no new fork remains. The only changes I would ask synthesis to make are precise wording changes: treat `styling_source` as the resolver output, not the resolver; and scope visual verification to existing render surfaces while still preserving PDF openability and extracted-text checks.

## Addendum Log

- 2026-05-27: Initial Codex planning position written.
- 2026-06-10: Rebuttal addendum written against Claude's independent planning position; accepted merged-contract corrections and preserved verification requirements.
- 2026-06-10: Rebuttal-of-rebuttal added by explicit operator request; narrowed styling-source enforcement wording and visual verification scope without reopening the render-lane or styling-source forks.
