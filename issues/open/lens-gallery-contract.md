# Seeded Framework Issue

## User Intent Snapshot

The operator asked for the polished, brand-aware review-hub layout — hand-authored as a one-off override during a live client engagement — to become the framework's **standard** generated gallery, replacing the generic unstyled index that `dev-lens-connector` produces today.

## Observed Symptom

During a round-1 `connectors/publish` in a consumer engagement, the deterministic gallery generator produced the client-facing review start page as a bare HTML list: system font, default blue links, raw variant filenames (`variant-09-isomeet-faithful`), no logo, no brand color, no preview imagery. The operator judged it unfit to put in front of a client ("very generic... those blue links, that default title") and directed a hand-authored replacement. That replacement works, but it directly violates the publish subroutine's own instruction — "Never hand-edit the generated index" — and any future loop round that re-runs the generator will silently overwrite it.

## Expected Behavior

The `dev-lens-connector` skill's stated purpose is to take audited mockup variants to a **client-ready** Lens review link. The gallery index is the review link's `start_url` — the first thing the client sees in the entire review experience. A client-ready surface should come out of the deterministic generator already presentation-quality and brand-aware, with zero hand edits: branded header, readable variant names, visual previews of each variant, and clear "leave comments here" guidance.

## Violated Framework Intent

- **Client-ready by construction.** The skill promises a client-ready review link, but the only presentation input the contract exposes is `gallery_title`. Everything else about the client's first impression is hardcoded to a minimal placeholder aesthetic.
- **Deterministic scripts own transforms; operators never hand-patch generated artifacts.** The framework's own invariant ("Scripts own deterministic transforms only... Never hand-edit the generated index") is only honorable if the script's output is acceptable. When it is not, the contract gives the operator no sanctioned path — so the invariant gets broken in practice.

## Why This Is Framework-Owned

The gallery template lives entirely inside the framework's `generate-gallery.ts` script, exercised by the framework's `connectors/publish` subroutine and locked by the framework's fixture verifier. Fixing it requires no consumer-app internals: brand facts (logo assets, brand tokens) already flow through the framework's own shared-business-truth conventions and are already part of the uploaded mockup tree, and the round number is already known to publish when it stages the gallery. A consumer cannot fix this properly on its side at all — hand-editing is forbidden by contract and overwritten by design.

## Broken Systemic Contract

Three framework facts cannot all hold under a real client engagement:

1. The generated gallery is the client-facing `start_url` of the one review link per project (first impression of the review experience).
2. The gallery must never be hand-edited, and each publish round deterministically regenerates it.
3. The generator emits a deliberately minimal, unbranded index whose only parameter is a title string.

Under (3), any operator with a real client will reject the output; under (2), they have no sanctioned way to improve it. Either the client sees a placeholder page, or the operator breaks contract (2) and their work is destroyed by the next round. The observed engagement broke (2) — with an explicit override note warning future rounds not to regenerate — which is a standing landmine, not a resolution.

## Scope Of The Framework Problem

- `generate-gallery.ts` — the template itself and its input surface (currently variants dir + title only).
- `connectors/publish` subroutine — Step 2's generator dispatch, the gallery invariants list, and the skill frontmatter's per-target optional inputs for the publish target.
- The fixture verifier's gallery checks — determinism, links-every-variant, and the inertness guard. Note: the inertness guard currently tests "zero widget markup" via a keyword regex (`/lens|widget/i` over the output), which is a proxy that would also ban innocent visible copy such as review-widget guidance text or a "Prepared with Tamdoma Lens" credit; a richer template forces this proxy to be reconciled with its actual intent (no executable widget injection, no CSP meta).
- Handoff schema for the publish target (new optional presentation inputs).

## Recommended Direction

Adopt the field-proven review-hub layout as the deterministic default template, parameterized rather than copied verbatim:

- **Template (default output, no inputs required):** branded header slot (logo lockup when provided, wordmark fallback), eyebrow + display headline, a "Design Review · Round N" pill (publish already knows the round), a responsive card grid where each card is a real `<a>` to a variant containing a live same-origin scaled `<iframe>` preview (`pointer-events:none`, `loading="lazy"`, `aria-hidden`, block-level pane), a variant-number chip plus a humanized display name (derived deterministically from the filename; overridable), an "open full mockup" affordance, a quiet footer, and reduced-motion handling. With zero brand inputs the output must still look designed (polished neutral), never the bare list.
- **New optional publish inputs (all deterministic):** logo path (relative, within the uploaded set), a small brand token set (accent/ink/surface colors, optionally font names), per-variant display-name overrides, and intro/guidance copy. `gallery_title` remains.
- **Invariants preserved:** links every variant via real anchors; zero executable widget markup and zero CSP meta tags; byte-identical output for identical inputs; no dependency the Mockups Worker would have to satisfy beyond same-origin serving.
- **Preview resilience:** same-origin iframe previews depend on the serving surface not sending frame-blocking headers; specify the degraded card (framed static pane, no iframe) and record the dependency on the mockup-serving contract lineage rather than assuming serving behavior.
- **Fixture work:** keep determinism and links-every-variant checks; re-express the inertness guard to test its real intent (no injected script/widget element signatures, no CSP meta) instead of banning the words "lens"/"widget" anywhere in visible copy — or, if the keyword proxy is kept deliberately, constrain the template's copy accordingly and document why.

## Acceptance Criteria

- [ ] `generate-gallery.ts` default output (no optional inputs) is a presentation-quality review hub, not an unstyled link list.
- [ ] Brand inputs (logo, tokens, display names, guidance copy) flow as optional deterministic parameters through the publish target's contract; identical inputs still yield byte-identical output.
- [ ] Each variant is linked via a real anchor AND visually previewed (live same-origin scaled iframe with a specified degraded fallback).
- [ ] Zero executable widget markup and zero CSP meta tags in the generated output; the fixture guard tests that intent without false-positives on visible copy.
- [ ] `connectors/publish` Step 2 and the skill frontmatter document the new inputs; "Never hand-edit the generated index" remains true because it no longer needs to be broken.
- [ ] Fixture verifier passes with updated gallery checks (determinism, linking, inertness, degraded-preview shape).

## Constraints And Exclusions

- No consumer-specific content (client names, client brand values) baked into the framework template — everything client-visible beyond structure arrives via inputs or deterministic filename derivation.
- The widget-injection boundary is untouched: the Mockups Worker keeps injecting the Lens widget at serve time; the gallery stays inert.
- No DNS, serving, or Worker-side changes in this issue; the iframe-preview serving dependency is recorded, not solved here (separate serving-contract lineage).
- App-local cleanup in the originating consumer (retiring its hand-authored override once the framework template ships) is explicitly out of scope.

## Sanitized Evidence Summary

During a consumer engagement's round-1 publish, the generated gallery was rejected by the operator as not client-presentable, and a hand-authored branded replacement was uploaded in its place — in direct conflict with the publish subroutine's never-hand-edit rule — with a log note warning future rounds not to regenerate over it. The replacement demonstrated that a deterministic, inert, brand-aware review hub (logo header, round pill, live scaled same-origin iframe preview cards, humanized variant names) is achievable within the existing invariants: it passed the mirror upload equality check, served correctly, and required one CSS-level fix (preview panes need block-level display for `aspect-ratio` to apply — a detail worth carrying into the template). The engagement also confirmed the variant responses carried no frame-blocking headers, making same-origin iframe previews viable on the current serving surface.

## Framework Context Anchors

### Skills

- `.claude/skills/dev-lens-connector/SKILL.md` — purpose ("client-ready Lens review link"), publish target inputs, gallery invariants.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 2 generator dispatch, "Never hand-edit the generated index", round-state ownership.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — current template, `listVariantFiles` filter (`index.html` excluded), determinism note.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — gallery fixture checks incl. the `/lens|widget/i` inertness proxy.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — per-target conditional required inputs surface.
- `.claude/skills/dev-lens-connector/fixtures/handoffs/client-review.json` — client-review trio handoff shape.

### Documentation

- `.claude/docs/reference-index.md` — dev-lens-connector rows; generate-gallery.ts contract row ("byte-stable `index.html` ... zero widget markup and zero CSP meta so the published gallery stays inert").
- `.claude/docs/framework-overview.md` — three-zone ownership (framework machine vs project truth), shared assets as brand-info home.
- `.claude/docs/architecture.md` — ownership model; `/.spec/shared/business/` as canonical shared business truth (portable source for brand inputs).

### Workflow

- `.claude/workflow/orchestrator.md` — activation marker; skill/handoff invocation model.

### Principles

- None consulted.

### Root Artifacts

- `integrations/lens/config.yaml` — upload/review-link command availability the publish flow depends on.

## Doc/Code Tensions

1. **"Client-ready" vs the shipped default.** The skill's purpose statement promises a client-ready review link, but the deterministic generator's output is a deliberately minimal placeholder whose only sanctioned customization is a title string. The docs' promise and the script's output diverge exactly where a client looks first.
2. **"Never hand-edit the generated index" has no escape valve.** The publish contract forbids hand edits and regenerates each round, while providing no presentation inputs that would make the rule survivable in a real engagement — so the observed engagement broke the rule by operator directive. Resolved term: the fix is a richer *deterministic template with inputs*, not a sanctioned hand-edit path.
3. **Inertness guard is a keyword proxy.** The fixture verifier enforces "zero widget markup" by rejecting any output matching `/lens|widget/i` (title excepted), which bans innocent visible copy (e.g., telling the client to use the review widget, or crediting Tamdoma Lens) rather than testing actual injected-widget signatures. The doc contract says "inert"; the code tests "never says these words."

---

My last operation: wrote the portable seed report `issues/P-draft-lens-gallery-contract.md` (framework-owned; ships the branded review-hub layout as the deterministic gallery standard).
Next step: import it in the framework repo via `consult-issue` to open the canonical issue folder and start dual-consult planning.
Grounding: .claude/docs/reference-index.md, .claude/docs/framework-overview.md, .claude/docs/architecture.md, .claude/workflow/orchestrator.md
