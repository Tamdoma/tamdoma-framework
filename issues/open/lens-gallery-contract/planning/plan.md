# Planning Brief

Imported seed: `issues/open/lens-gallery-contract.md`
Issue root: `issues/open/lens-gallery-contract/`

## User Intent Snapshot

- **Requested change:** Make the field-proven, brand-aware review-hub layout the deterministic default output of `generate-gallery.ts`, replacing the bare unstyled link list, with brand facts flowing as one optional structured `gallery_presentation` input.
- **Outcome sought:** A `connectors/publish` run produces a client-presentation-quality gallery `start_url` with zero hand edits, so "Never hand-edit the generated index" stays honorable in real engagements.
- **Why this matters now:** A live consumer engagement already broke the never-hand-edit invariant by operator directive because the generated output was judged unfit for a client; the hand-authored override is a standing landmine that any future publish round silently overwrites.
- **Constraints and exclusions:** No consumer-specific content baked into the template; widget-injection boundary untouched (generated artifact ships zero `<script>`); no DNS/serving/Worker changes; consumer-side cleanup of the hand-authored override is out of scope.
- **Decision trigger:** All planning forks are operator-settled (grill pass 2026-07-09) and all consultant-latitude items are resolved by synthesis (2026-07-09, after two rebuttal rounds). Planning completes when the operator approves this synthesized brief.

## Observed Symptom

During a round-1 `connectors/publish`, the deterministic generator produced the client-facing review start page as a bare HTML list: system font, default blue links, raw variant filenames (`variant-09-isomeet-faithful`), no logo, no brand color, no preview imagery. The operator rejected it as not client-presentable and directed a hand-authored replacement, in direct conflict with publish Step 2's "Never hand-edit the generated index."

## Expected Behavior

The deterministic generator's default output (zero optional inputs) is already presentation-quality — polished neutral, never the bare list. With the optional `gallery_presentation` input (logo, brand tokens, display names, guidance copy) it is brand-aware. Every variant is linked via a real anchor and visually previewed. Identical inputs still yield byte-identical output. The generated artifact is inert: zero `<script>` elements, zero CSP meta tags — the only script on the served page is the Mockups Worker's serve-time widget injection (verified live: the hand-authored override's served page carries exactly one script, the injected `lens.tamdoma.ai/widget.js`).

## Scope

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — the template and its input surface (currently variants dir + title only).
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 2 generator dispatch (now also passing the round number resolved in Step 1 and the presentation input), gallery invariants prose.
- `.claude/skills/dev-lens-connector/SKILL.md` — frontmatter optional inputs for the publish target; invariants list.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — one new optional `gallery_presentation` object (`additionalProperties: false` means it must be added explicitly, with its own closed sub-schema).
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — gallery checks: determinism, links-every-variant, re-expressed inertness guard, structural assertions, degraded-preview shape.
- `.claude/skills/dev-lens-connector/fixtures/` — gallery fixture corpus updates as needed.
- `.claude/docs/reference-index.md` — the generate-gallery.ts contract row.

## Non-Goals

- No sanctioned hand-edit path; the fix is a richer deterministic template with inputs.
- No changes to the Mockups Worker, serving headers, DNS, or the widget-injection boundary.
- No consumer-app cleanup (retiring the originating engagement's hand-authored override).
- No client-facing notification behavior.
- No auto-discovery of brand facts from `/.spec/shared/business/` inside the connector — the orchestrating caller resolves brand facts into explicit handoff inputs (operator-locked).
- No runtime frame-block detection scripting; degradation is a deterministic input, never JS.

## Deliverables

- Reworked `generate-gallery.ts` template: branded header slot (logo lockup when provided, wordmark fallback from `brand_name`), eyebrow + the `gallery_title` headline, "Design Review · Round N" pill, responsive card grid where each card is one `<a href="./<file>" data-variant-card>` containing the chip, display name, and a live same-origin scaled `<iframe>` preview (`pointer-events:none`, `loading="lazy"`, `aria-hidden`, block-level pane), "open full mockup" affordance, quiet footer, reduced-motion handling (CSS media query only). Brand tokens land as CSS custom properties over neutral defaults so the zero-input and branded outputs share one template path. Exported pure helper `deriveVariantDisplay(file, sortIndex, overrides)` implements the humanized-name rule.
- One optional `gallery_presentation` handoff input — closed sub-schema: `logo_path` (relative within the uploaded set), `brand_name`, `brand_tokens` (color strings plus optional single `font_family`), `intro`/`guidance` copy, `display_names` map keyed by exact `listVariantFiles` filenames, `preview: iframe|static`. No `headline` field: `gallery_title` remains the single headline and identity-marker source. Publish serializes the object to a JSON file **outside `<publish_dir>`** and passes `--presentation <path>`.
- `--round <N>` generator input supplied by publish from Step 1's resolved round number.
- Boundary validation in the generator CLI: one local typed parser whose accepted fields exactly mirror the closed JSON Schema (no JSON-Schema engine imported), rejecting unknown presentation fields and `display_names` keys that match no enumerated variant with named-field exit-2 errors.
- Specified degraded preview card (framed static pane, chip + name, no iframe) selected by the deterministic `preview: static` input; serving dependency recorded, not solved.
- Re-expressed inertness guard in `verify-connector-fixtures.ts`: zero `<script>` elements, zero CSP meta, no `lens.tamdoma.ai/widget.js` reference in the artifact — visible copy may say "widget" or "Tamdoma Lens" freely.
- Structural fixture assertions for the designed layout (header slot, card grid, per-card anchor + preview pane, round pill, footer) plus the existing determinism and links-every-variant checks and Step 5 identity markers.
- Updated fixtures and passing `test:lens-connector`.
- Updated `reference-index.md` row for the generator contract.

## Inputs Reviewed

- Seed report `issues/open/lens-gallery-contract.md` (also lifecycle `seed_path`).
- Live surfaces: `generate-gallery.ts`, `connectors/publish.md`, `SKILL.md`, `verify-connector-fixtures.ts`, `lens-connector-handoff.schema.json`.
- Grounding index rows for `dev-lens-connector` in `.claude/docs/reference-index.md`.
- Live served override at the originating engagement's mockup host (script-count and header check, grill pass).
- Operator grill answers, 2026-07-09 (eight questions, two batches — all adopted below).

## Findings

- `generate-gallery.ts:28-57` emits the bare list; the only parameter beyond the variants dir is `title`. Confirms seed tension 1.
- `publish.md` Step 2 dispatches the generator with `--variants-dir` and `--title` only, and carries "Never hand-edit the generated index." The round number is already resolved in Step 1 (round scan) but is not passed to the generator. Confirms seed tension 2 and the round-pill feasibility claim.
- `verify-connector-fixtures.ts:384` enforces inertness via `/lens|widget/i` over the output with the title string excepted — a keyword proxy, not a widget-signature test. Confirms seed tension 3.
- `lens-connector-handoff.schema.json` sets `additionalProperties: false` on `inputs`, so the new presentation input requires an explicit schema addition with a closed sub-schema.
- Publish Step 5's identity round-trip asserts the served bytes contain the gallery title and a variant-link marker; the new template must keep both markers greppable.
- Loop rounds publish the refined canon (`final.html`) only, so the template renders a one-card gallery via the same grid, gracefully sized (operator-locked).
- Live check of the served hand-authored override: exactly one `<script>` on the page — `https://lens.tamdoma.ai/widget.js` (defer), injected serve-side. The uploaded artifact itself is zero-JS. This pins the inertness bar the operator selected ("whatever was allowed there").

## Settled Decisions (Operator-Locked, Grill Pass 2026-07-09)

1. **Input transport:** one optional structured `gallery_presentation` object in the handoff schema; publish serializes it to a single JSON argument (`--presentation <file>`) for the generator. No flat flag explosion.
2. **Brand-fact sourcing:** explicit handoff inputs only; the orchestrating caller resolves shared business truth into the handoff. The connector reads nothing from `/.spec/`.
3. **Preview degradation:** deterministic `preview: iframe | static` presentation field, default `iframe`; no runtime detection.
4. **Inertness bar:** generated artifact ships strictly zero `<script>` elements (matching the verified live override); the Worker-injected widget script is the only script on the served page.
5. **Inertness guard:** re-express to real intent — zero `<script>`, zero CSP meta, no widget.js reference in the artifact; drop the `/lens|widget/i` word ban so guidance copy and a Lens credit are legal.
6. **Quality gate:** structural fixture assertions (header slot, card grid, anchor + preview pane per card, round pill, footer) plus determinism; aesthetic approved once by operator browser render during implementation review.
7. **One-variant case:** same grid, gracefully sized by CSS; no layout fork.
8. **Humanized names:** chip = `NN` and display name = title-cased remainder from `variant-NN-<slug>.html`; `display_names` map overrides; non-matching filenames fall back to title-cased stem with sort-position ordinal chip.

## Judge Synthesis

Both consultants converged on the architecture in their independent positions: keep the repair inside `dev-lens-connector`, one closed optional `gallery_presentation` object, `--round` plus `--presentation <path>` at the CLI (the naive `--key value` `parseArgs` plus the documented shell dispatch makes inline JSON a quoting hazard), a pure exported `generateGalleryHtml` with parsing at the boundary, `data-` attribute hooks as the structural contract with styling free, signature-based inertness checks, and fixture expansion inside the existing `verify-connector-fixtures.ts` runner. Two rebuttal rounds closed every remaining latitude item:

1. **Title channel (Claude's closure, Codex adopted round 2):** Codex's proposed `headline` field would create a second title channel; publish Step 5 and the fixture identity gate grep for the `gallery_title` bytes, so an optional input could silently break the identity round-trip. Resolved: no `headline` field; `gallery_title` is the only headline source; `brand_name` renders as wordmark-fallback header text only; eyebrow/intro/guidance are additional copy, never a replacement title.
2. **`display_names` keying (Claude's closure, Codex adopted round 2):** keys are the exact filenames returned by `listVariantFiles` — never stems. Unknown keys are rejected with a named-field exit-2 error rather than silently ignored.
3. **Card shape (Claude's closure, Codex adopted round 2):** one committed shape — `<a href="./<file>" data-variant-card>` is the card and the inert preview pane lives inside it; one interactive element per card, one markup shape for the verifier.
4. **Fonts (Codex's floor, Claude adopted round 1):** at most one optional `font_family` string applied to a CSS variable; no heading/body split; omitting fonts entirely remains acceptable in implementation.
5. **Schema parity (merged: Claude's risk, Codex's mechanism):** the drift risk between the JSON Schema and the generator's parser is mitigated by a single local typed validator whose accepted fields exactly mirror the closed sub-schema — no JSON-Schema engine inside the generator — plus fixture probes for accepted presentation input and a rejected unknown field.
6. **Presentation-file placement (Codex's caution, Claude sharpened round 2):** Step 3 uploads `<publish_dir>` as a complete mirror with remote pruning, so the serialized presentation JSON must live outside `<publish_dir>`; the fixture suite asserts the composed upload set contains only `index.html` plus variant/asset files — no `*.json`.
7. **Simpler alternative (Codex's pushback, accepted):** the neutral-template-only fallback would violate settled decision 1, so it is recorded as a de-scope path that requires the operator to reopen that decision — not consultant discretion.

## Decision

Adopt the merged direction above in full. No open forks remain; the four consultant-latitude items from the pre-synthesis brief (sub-schema field names, fonts, structural-assertion selectors, file-vs-inline transport) are all resolved as recorded in the judge synthesis. The phase awaits operator approval.

## Detailed Checklist

### Workstream A — Template (`generate-gallery.ts`)

- [ ] Replace `generateGalleryHtml` output with the review-hub layout; signature `(variantFiles, title, round, presentation?)`, exported and pure (inputs → string); brand tokens as CSS custom properties over neutral defaults (single template path).
- [ ] CLI boundary: `--round <N>` and optional `--presentation <path>`; one local typed validator mirroring the closed sub-schema field-for-field; unknown fields and unknown `display_names` keys fail with named-field exit-2 errors; `--title` semantics unchanged.
- [ ] Default (zero presentation inputs): polished neutral design — designed typography scale, neutral palette, wordmark-fallback header, never the bare list.
- [ ] Card grid: each card is `<a href="./<file>" data-variant-card>` wrapping chip, display name, and the preview pane — scaled same-origin `<iframe>` with `pointer-events:none`, `loading="lazy"`, `aria-hidden="true"`, and block-level display so `aspect-ratio` applies (field-proven fix). One interactive element per card.
- [ ] `preview: static` mode: framed static pane with chip + name, no iframe, same card chrome.
- [ ] "Design Review · Round N" pill from `--round`.
- [ ] Exported pure helper `deriveVariantDisplay(file, sortIndex, overrides)` — humanized-name derivation + `display_names` override (exact-filename keys) + fallback rule per settled decision 8.
- [ ] `gallery_title` renders as the page headline verbatim; no presentation field can remove or replace its bytes (Step 5 identity marker).
- [ ] Fonts: at most one optional `font_family` string applied to a CSS variable; no `@font-face`, no external fetch; omitting font support entirely is acceptable.
- [ ] Reduced-motion handling via `prefers-reduced-motion` CSS only; zero `<script>` elements; zero CSP meta; no external fetches (fonts as font-family strings only, if kept).
- [ ] One-variant rendering verified (same grid, gracefully sized).
- [ ] Determinism preserved: no timestamps, no randomness; identical inputs → byte-identical output.

### Workstream B — Contract surfaces

- [ ] `lens-connector-handoff.schema.json`: add optional `gallery_presentation` with a closed sub-schema (`additionalProperties: false` inside too): `logo_path`, `brand_name`, `brand_tokens` (colors + optional `font_family`), `intro`, `guidance`, `display_names`, `preview` enum. No `headline` field.
- [ ] `SKILL.md` frontmatter: document `gallery_presentation` as optional publish input; update the invariants list to the re-expressed inertness wording.
- [ ] `publish.md` Step 2: updated dispatch (round + presentation serialization to a file **outside `<publish_dir>`**), updated invariants prose; "Never hand-edit the generated index" retained verbatim; static-preview switch named beside the recorded serving dependency.
- [ ] Step 5 identity markers (title + variant-link marker) confirmed still greppable in the new template.

### Workstream C — Verification

- [ ] `verify-connector-fixtures.ts`: keep determinism double-run equality and links-every-variant checks.
- [ ] Replace `/lens|widget/i` proxy with signature checks: zero `<script>`, zero `http-equiv="Content-Security-Policy"`, no `lens.tamdoma.ai/widget.js` in artifact.
- [ ] Add structural assertions on committed `data-` hooks only (e.g. `data-gallery-header`, `data-variant-card`, `data-round-pill`, `data-preview-pane`, grid, footer); hooks are contract, class names and styling are not.
- [ ] Add degraded-preview fixture case (`preview: static`) and a presentation-inputs fixture case (byte-identical across double runs).
- [ ] Add a rejected-input probe: unknown presentation field and unknown `display_names` key both fail with exit 2.
- [ ] Add one-variant fixture case.
- [ ] Assert the composed upload set contains only `index.html` plus variant/asset files — no `*.json` (presentation file stays out of the upload mirror).
- [ ] `bun run test:lens-connector` (fixture verifier) green; `bun run hooks:typecheck` unaffected.

### Workstream D — Docs

- [ ] `.claude/docs/reference-index.md`: update the `generate-gallery.ts` row (new input surface, re-expressed inertness wording).
- [ ] Record the iframe-preview serving dependency (no frame-blocking headers) in the publish/gallery prose as a recorded dependency on the mockup-serving contract lineage.

### Preservation constraints

- [ ] One review link per project, `start_url` under `/<client_slug>/` — untouched.
- [ ] Upload mirror semantics, identity round-trip, round-state writes — untouched.
- [ ] `gallery_title` input and its default (project name from review state) — unchanged.

## Acceptance Criteria

- [ ] `generate-gallery.ts` default output (no optional inputs) is a presentation-quality review hub, not an unstyled link list — held by structural fixture assertions plus one-time operator visual approval at implementation review.
- [ ] Brand inputs flow as one optional deterministic `gallery_presentation` parameter through the publish target's contract; identical inputs still yield byte-identical output.
- [ ] Each variant is linked via a real anchor AND visually previewed (live same-origin scaled iframe; `preview: static` degraded card specified and fixture-covered).
- [ ] Zero `<script>` elements and zero CSP meta tags in the generated artifact; the fixture guard tests those signatures without false-positives on visible copy.
- [ ] `connectors/publish` Step 2 and the skill frontmatter document the new inputs; "Never hand-edit the generated index" remains true because it no longer needs to be broken.
- [ ] Fixture verifier passes with updated gallery checks (determinism, linking, inertness signatures, structural assertions, degraded-preview shape, one-variant case, rejected-input probes, no-JSON-in-upload-set).
- [ ] `gallery_title` bytes remain present in every generated output regardless of presentation input; `display_names` keys that match no variant fail loudly at generation time.

## Constraints And Exclusions

- No consumer-specific content (client names, brand values) baked into the framework template.
- Widget-injection boundary untouched: the Mockups Worker keeps injecting at serve time; the generated artifact ships zero `<script>`.
- No DNS, serving, or Worker-side changes; the iframe-preview serving dependency is recorded, not solved (separate serving-contract lineage).
- No external fetches from the gallery (no font CDNs, no remote assets); logo path is relative within the uploaded set.
- Preview panes need block-level display for `aspect-ratio` to apply.

## Done Means

A `connectors/publish` run emits a client-presentation-quality, deterministic, inert gallery by default — brand-aware when `gallery_presentation` is provided — with the fixture verifier green and no reason left to hand-edit the index.

## Grounding Anchors

- `.claude/docs/reference-index.md` — grounding index; dev-lens-connector rows and the generate-gallery.ts contract row.
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — live template, input surface, determinism note.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 2 dispatch, never-hand-edit rule, Step 1 round resolution, Step 5 identity markers.
- `.claude/skills/dev-lens-connector/SKILL.md` — client-ready purpose statement, publish target inputs, invariants list.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — gallery checks including the `/lens|widget/i` inertness proxy.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — per-target conditional inputs, `additionalProperties: false`.

## Doc/Code Tensions

Seed-inherited tensions re-resolved against live surfaces during this import pass:

1. **"Client-ready" vs shipped default — confirmed.** `SKILL.md` purpose promises a client-ready review link; `generateGalleryHtml` emits a system-font link list whose only presentation input is `title`.
2. **"Never hand-edit" has no escape valve — confirmed.** `publish.md` Step 2 forbids hand edits and the only optional presentation input in the schema and frontmatter is `gallery_title`. Resolved term: richer deterministic template with inputs, not a sanctioned hand-edit path.
3. **Inertness guard is a keyword proxy — confirmed.** `verify-connector-fixtures.ts:384` rejects `/lens|widget/i` (title excepted) rather than testing injected-widget signatures; the doc contract row says "inert." Resolution operator-locked: re-express to signature checks.

No seed-asserted contract resolved to nothing.

## Addendum Log

- 2026-07-09: Imported from portable seed `issues/open/lens-gallery-contract.md`; planning brief translated.
- 2026-07-09: Planning grill pass — eight operator answers locked input transport, brand sourcing, preview degradation, zero-JS bar (pinned against the live override page), inertness-guard re-expression, quality gate, one-variant handling, and the humanized-name rule; brief sharpened in place.
- 2026-07-09: Planning synthesis after two rebuttal rounds (round 2 by explicit operator request) — all consultant-latitude items resolved; decision framing replaced by judge synthesis and final decision; deliverables and checklist updated to the merged specifics.
