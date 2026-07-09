# Planning Brief

Imported seed: `issues/open/lens-gallery-contract.md`
Issue root: `issues/open/lens-gallery-contract/`

## User Intent Snapshot

- **Requested change:** Make the field-proven, brand-aware review-hub layout the deterministic default output of `generate-gallery.ts`, replacing the bare unstyled link list, with brand facts flowing as one optional structured `gallery_presentation` input.
- **Outcome sought:** A `connectors/publish` run produces a client-presentation-quality gallery `start_url` with zero hand edits, so "Never hand-edit the generated index" stays honorable in real engagements.
- **Why this matters now:** A live consumer engagement already broke the never-hand-edit invariant by operator directive because the generated output was judged unfit for a client; the hand-authored override is a standing landmine that any future publish round silently overwrites.
- **Constraints and exclusions:** No consumer-specific content baked into the template; widget-injection boundary untouched (generated artifact ships zero `<script>`); no DNS/serving/Worker changes; consumer-side cleanup of the hand-authored override is out of scope.
- **Decision trigger:** All planning forks are operator-settled (grill pass 2026-07-09); planning completes when both consultant positions plus rebuttals are synthesized into this brief and the operator approves.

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

- Reworked `generate-gallery.ts` template: branded header slot (logo lockup when provided, wordmark fallback), eyebrow + display headline, "Design Review · Round N" pill, responsive card grid with real `<a>` per variant containing a live same-origin scaled `<iframe>` preview (`pointer-events:none`, `loading="lazy"`, `aria-hidden`, block-level pane), variant-number chip + humanized display name, "open full mockup" affordance, quiet footer, reduced-motion handling (CSS media query only).
- One optional `gallery_presentation` handoff input (logo path relative within the uploaded set, brand token set, per-variant display-name map, intro/guidance copy, `preview: iframe|static`), serialized by publish into a single JSON argument for the generator CLI. `gallery_title` remains as-is.
- `--round <N>` generator input supplied by publish from Step 1's resolved round number.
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

## Decision Framing

No open planning forks remain for the operator. Residual design latitude left to the consultant passes:

- Exact `gallery_presentation` sub-schema field names and validation bounds.
- Whether brand font names are accepted at all in v1, given fonts must be font-family strings only — no `@font-face`, no external fetches (follows from the no-external-dependency constraint; flag in positions if contested).
- Precise structural-assertion selectors the fixture verifier greps for, and how they stay resilient to template styling changes.
- Whether the presentation JSON travels as a file path or inline JSON string on the CLI.

## Detailed Checklist

### Workstream A — Template (`generate-gallery.ts`)

- [ ] Replace `generateGalleryHtml` output with the review-hub layout; keep the function exported and pure (inputs → string).
- [ ] Extend the input surface: `title`, `round`, optional presentation object (logo, brand tokens, display_names, intro copy, preview mode).
- [ ] Default (zero presentation inputs): polished neutral design — designed typography scale, neutral palette, wordmark-fallback header, never the bare list.
- [ ] Card grid: real `<a href="./<file>">` per variant; scaled same-origin `<iframe>` preview with `pointer-events:none`, `loading="lazy"`, `aria-hidden="true"`, and block-level display so `aspect-ratio` applies (field-proven fix).
- [ ] `preview: static` mode: framed static pane with chip + name, no iframe, same card chrome.
- [ ] "Design Review · Round N" pill from `--round`.
- [ ] Humanized-name derivation + `display_names` override + fallback rule per settled decision 8.
- [ ] Reduced-motion handling via `prefers-reduced-motion` CSS only; zero `<script>` elements; zero CSP meta; no external fetches (fonts as font-family strings only, if kept).
- [ ] One-variant rendering verified (same grid, gracefully sized).
- [ ] Determinism preserved: no timestamps, no randomness; identical inputs → byte-identical output.

### Workstream B — Contract surfaces

- [ ] `lens-connector-handoff.schema.json`: add optional `gallery_presentation` with a closed sub-schema (`additionalProperties: false` inside too).
- [ ] `SKILL.md` frontmatter: document `gallery_presentation` as optional publish input; update the invariants list to the re-expressed inertness wording.
- [ ] `publish.md` Step 2: updated dispatch (round + presentation serialization), updated invariants prose; "Never hand-edit the generated index" retained verbatim.
- [ ] Step 5 identity markers (title + variant-link marker) confirmed still greppable in the new template.

### Workstream C — Verification

- [ ] `verify-connector-fixtures.ts`: keep determinism double-run equality and links-every-variant checks.
- [ ] Replace `/lens|widget/i` proxy with signature checks: zero `<script>`, zero `http-equiv="Content-Security-Policy"`, no `lens.tamdoma.ai/widget.js` in artifact.
- [ ] Add structural assertions: header slot, card grid, per-card anchor + preview pane, round pill, footer.
- [ ] Add degraded-preview fixture case (`preview: static`) and a presentation-inputs fixture case (byte-identical across double runs).
- [ ] Add one-variant fixture case.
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
- [ ] Fixture verifier passes with updated gallery checks (determinism, linking, inertness signatures, structural assertions, degraded-preview shape, one-variant case).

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
