# Implementation Brief

## Inherited Intent Snapshot

- **Requested change:** Make the field-proven, brand-aware review-hub layout the deterministic default output of `generate-gallery.ts`, replacing the bare link list, with brand facts flowing as one optional closed `gallery_presentation` handoff input.
- **Execution outcome sought:** A `connectors/publish` run emits a client-presentation-quality, deterministic, inert gallery by default — brand-aware when `gallery_presentation` is provided — with the fixture verifier green and no reason left to hand-edit the index.
- **Why this implementation matters now:** A live engagement already broke "Never hand-edit the generated index" because the generated output was judged unfit for a client; every future publish round silently overwrites that hand-authored landmine.
- **Constraints and exclusions:** No consumer-specific content in the template; zero `<script>` and zero CSP meta in the generated artifact; no Worker/DNS/serving changes; no `/.spec/` reads from the connector; no runtime frame-block detection.
- **Complexity posture:** Prefer the lowest net complexity change that satisfies the issue. Reuse, reshape, or remove existing code when safe instead of layering parallel paths. Applied concretely: no new modules, no review-state contract widening, all new logic in `generate-gallery.ts`, all new checks in the existing fixture runner.
- **Execution trigger:** Operator approval of this synthesized execution brief (`I-synth` → `I-ready`).

## Implementation Scope

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — presentation types, boundary parser, `deriveVariantDisplay`, review-hub template, `--round`/`--presentation` CLI surface.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — updated gallery assertions plus new fixture cases (same change as the generator).
- `.claude/skills/dev-lens-connector/fixtures/` — presentation fixture JSON, single-variant fixture dir as needed.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — closed optional `gallery_presentation` sub-schema.
- `.claude/skills/dev-lens-connector/SKILL.md` — publish optional input, re-expressed inertness invariant.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 2 dispatch (round + presentation serialization), invariants prose.
- `.claude/docs/reference-index.md` — generate-gallery contract row.

## Non-Goals

- No new review-state round artifact and no `writeRoundArtifact`/`ReviewRoundState` widening — the live helper accepts only `'publish' | 'annotations' | 'resolve'` and this issue does not need a fourth durable artifact contract (`review-state.ts:139-144`).
- No sanctioned hand-edit path; no Worker, serving, DNS, or widget-injection changes; no consumer-app cleanup; no external fetches (fonts as family strings only); no `headline` presentation field.
- No repair of the pre-existing identity-gate escaping mismatch (raw-title grep vs escaped rendering) — inherited, recorded in Risks.

## Deliverables

1. **Generator (`generate-gallery.ts`), all in the existing module:**
   - `interface GalleryPresentation` — all fields optional: `logo_path`, `brand_name`, `brand_tokens: { accent?, background?, surface?, text?, font_family? }`, `intro`, `guidance`, `display_names: Record<string, string>`, `preview: 'iframe' | 'static'` (default `'iframe'`).
   - Exported `parsePresentation(raw: unknown, variantFiles: string[]): GalleryPresentation` — the single local typed validator mirroring the closed sub-schema field-for-field. Named-field errors for: unknown fields, unknown `display_names` keys (must exactly match a `listVariantFiles` name), and **value-shape violations** — colors must match hex (`#rgb/#rrggbb/#rrggbbaa`) or `rgb()/rgba()/hsl()/hsla()` functional forms; `font_family` charset-restricted to letters, digits, spaces, commas, hyphens, straight quotes; `logo_path` a relative path with no scheme, no leading `/`, no `..` segment. `escapeHtml` protects HTML contexts only, so CSS-context safety lives in the parser, not the escaper.
   - Exported pure `deriveVariantDisplay(file, sortIndex, overrides)` → `{ chip, name }` per settled decision 8 (`variant-NN-<slug>.html` → chip `NN` + title-cased slug; exact-filename override; fallback title-cased stem + sort-ordinal chip).
   - `generateGalleryHtml(variantFiles, title, round, presentation?)` — pure string transform emitting the review-hub template: `data-gallery-header` (logo `<img>` when `logo_path` present, else `brand_name` wordmark, else no brand row), eyebrow, `<h1>` carrying escaped `gallery_title` bytes, `data-round-pill` ("Design Review · Round N"), optional intro/guidance copy, responsive card grid of `<a href="./<file>" data-variant-card>` anchors each wrapping chip, display name, and `data-preview-pane` (scaled same-origin `<iframe src="./<file>" loading="lazy" aria-hidden="true" tabindex="-1">` with `pointer-events:none`, block-level for `aspect-ratio`; framed static pane under `preview: static`), quiet footer. Brand tokens emit as CSS custom properties over neutral defaults in one `<style>` block, **hard-coded emission order** (never object-iteration order). `prefers-reduced-motion` media query. Zero `<script>`, zero CSP meta, no external URLs. One-variant input renders the same grid gracefully sized.
   - CLI: `--round` **required** (positive integer; missing/invalid is the same exit-2 usage lane as `--variants-dir`/`--title`), `--presentation <path>` optional (read + `JSON.parse` + `parsePresentation`; failures exit 2 with the named field). Existing naive pair `parseArgs`, `--out` default, and zero-variant exit-1 untouched.
2. **Verifier + fixtures (same change):** see Regression Checklist.
3. **Schema:** optional `gallery_presentation` under `inputs` with its own `additionalProperties: false` sub-schema mirroring `GalleryPresentation` (colors via `pattern`, `preview` enum, `display_names` as string map — key validity stays generator-boundary work since the schema cannot know variant filenames).
4. **Publish (`publish.md` Step 2):** serialize the handoff's `gallery_presentation` (when present) to `<deliverable_dir>/_lens-review/gallery-presentation.json` — a loose working file beside `session.json`, following the existing loose-file precedent of `review-link.latest.json`, overwritten each publish, **never inside `<publish_dir>`** and never a `round-NNN/` artifact — and dispatch `--round <Step-1 resolved round>` plus `--presentation <that path>`. "Never hand-edit the generated index" retained verbatim; static-preview switch named beside the recorded iframe-serving dependency.
5. **Docs:** `SKILL.md` publish optional input + signature-form inertness invariant; `reference-index.md` generate-gallery row (new input surface, re-expressed inertness wording).

## Risks

- **CSS-context injection via token values (highest):** a color like `red}</style><script>` defeats the zero-`<script>` invariant without tripping HTML escaping (`escapeHtml` rewrites only `& < > "`, `generate-gallery.ts:20-26`). Mitigated by parser value-shape validation; **pinned** by a rejected-input fixture probe containing a `</style><script>`-shaped color.
- **Identity-marker regression:** publish Step 5 and `publishIdentityGate` grep served bytes for the title and `href="./<file>"` (`verify-connector-fixtures.ts:171-187, 326-335`); the template must keep both verbatim. The existing `publish-identity-round-trip-valid` case pins this because it feeds real generator output through the gate.
- **Pre-existing escaping mismatch (inherited, not fixed):** the gate greps the raw title while the template escapes it, so a `gallery_title` containing `&`, `<`, or `"` already fails today. Out of scope; do not silently repair.
- **Determinism leak via input iteration order:** avoided by hard-coded token emission order and key-only `display_names` lookup; held by double-run byte-equality with presentation inputs.
- **Presentation file entering the upload mirror:** Step 3 mirrors `<publish_dir>` completely with remote pruning (`publish.md` Step 3); mitigated by the outside-`<publish_dir>` serialization path and **held executable** by the materialized-publish-dir fixture (no `*.json` in the listing).
- **Structural assertions drifting into a style lock:** verifier asserts committed `data-` hooks and behavior only — never class names, CSS declarations, or tag ordering.
- **Aesthetic gate is subjective:** structural assertions can pass on an ugly page; the one-time operator browser render (settled decision 6) runs during implementation review, not after merge.

## Ordered Execution Structure

One atomic patch, sequenced internally as follows. Steps 2 and 3 must land together — the fixture runner imports `generateGalleryHtml` and asserts the current bare-list shape (`verify-connector-fixtures.ts:27, 378-386`), so a generator-only change leaves `test:lens-connector` red. Prose surfaces follow the code they describe so `publish.md` never documents flags the live CLI rejects (`generate-gallery.ts:72-88`).

1. **Schema first (inert):** add the closed `gallery_presentation` sub-schema to `lens-connector-handoff.schema.json`. Optional input on a closed object — no behavior change until the generator consumes it.
2. **Generator:** types, `parsePresentation`, `deriveVariantDisplay`, review-hub template, CLI (`--round` required, `--presentation` optional).
3. **Verifier + fixtures (same change as 2):** update the two existing `generateGalleryHtml` call sites to the new signature; replace the `/lens|widget/i` proxy (line 384) with signature checks; add all new cases per the Regression Checklist; add `fixtures/gallery/presentation.json` and a single-variant fixture dir.
4. **Contract prose:** `publish.md` Step 2 dispatch + serialization + invariants wording; `SKILL.md` optional input + invariant.
5. **Docs:** `reference-index.md` row; iframe-serving dependency noted in publish prose.
6. **Verification:** `bun run test:lens-connector` green; `bun run hooks:typecheck` green; one-time operator browser render of default and branded outputs (aesthetic gate).

## Review Addendum

### Review - Codex

- Last review date: 2026-07-09
- Checked by agent: Codex
- Checker LLM: GPT-5 Codex session
- Addendum authored by: Codex
- Issue state: I-ready
- Merge readiness: ready for independent check-issue review
- Summary: Contract landed and the focused suite is green; the raw-filename inertness finding was fixed by escaping generated attribute values and pinned with a hostile filename regression.

#### Fix Checklist
- [x] Escape or otherwise safely encode variant filenames in generated `href` and iframe `src` attributes while preserving the existing identity marker for normal fixture filenames.
  - [x] Add a fixture probe for a hostile `.html` filename containing a quote plus `<script>` shape and assert the generated artifact has no literal `<script` signature.
  - [x] Re-run `bun run test:lens-connector` and `bun run hooks:typecheck`.

## Regression Checklist

### Generator behavior

- [x] Determinism: double-run byte equality with zero inputs AND with presentation inputs (JSON key order shuffled between runs must not change bytes).
- [x] Links every variant: `href="./<file>"` present per variant; card anchor is the only interactive element per card.
- [x] `gallery_title` bytes present in output regardless of presentation input (Step 5 identity marker).
- [x] Zero `<script`, zero `http-equiv="Content-Security-Policy"`, no `lens.tamdoma.ai/widget.js` in the artifact (signature checks replacing `/lens|widget/i`); visible copy may say "widget"/"Lens" freely.
- [x] Structural `data-` hooks: `data-gallery-header`, `data-round-pill`, `data-variant-card`, `data-preview-pane` — hooks are contract, styling is not.
- [x] `deriveVariantDisplay` unit cases: matching `variant-NN-<slug>` name, exact-filename override, non-matching fallback.
- [x] `preview: static` case: no `<iframe` substring, same card chrome.
- [x] One-variant case: same grid, valid output.
- [x] Rejected-input probes via `parsePresentation` (named-field errors): unknown field, unknown `display_names` key, malformed color **including one `</style><script>`-shaped value**, bad `font_family` charset, absolute/`..`/scheme `logo_path`; plus one CLI-level exit-2 spawn for missing `--round` if cheap.
- [x] Accepted-presentation case: full valid `fixtures/gallery/presentation.json` renders logo/wordmark, overrides, round pill.

### Publish composition

- [x] Materialized-publish-dir case: temp dir composed the way `publish.md` describes (fixture variants copied in, generator run with `--presentation` pointing outside it, `--out` defaulting inside), directory listing holds only `index.html` plus `*.html` variants — zero `*.json`. Reuse the mkdtemp/cleanup pattern from the review-state case (`verify-connector-fixtures.ts:389-422`).
- [x] `publish-identity-round-trip-valid` still passes with the new template output.

### Preservation constraints

- [x] `listVariantFiles` sorted/filtered behavior and both generator exports unchanged in name.
- [x] One review link per project, `start_url` under `/<client_slug>/`, upload mirror semantics, round-state writes — untouched.
- [x] `gallery_title` input and its review-state default — unchanged.
- [x] `review-state.ts` — untouched (no artifact-union widening).
- [x] `bun run test:lens-connector` green; `bun run hooks:typecheck` green.

## Rollout Notes

No serving, Worker, or schema-breaking changes; `gallery_presentation` is optional so existing handoffs validate unchanged. First real publish after merge should be operator-observed (aesthetic gate double-duty). The originating engagement's hand-authored override is replaced only when that engagement next publishes — out of scope here.

## Done Means

`connectors/publish` emits a presentation-quality, deterministic, inert review hub by default and a brand-aware one under `gallery_presentation`, the fixture verifier holds every new invariant executable, and the never-hand-edit rule no longer needs breaking.

## Grounding Anchors

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — live template, `escapeHtml` HTML-only scope, CLI exit-2 lane, determinism header note.
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — generator import coupling, `publishIdentityGate`, gallery-generator case, review-state mkdtemp pattern.
- `.claude/skills/dev-lens-connector/scripts/libraries/review-state.ts` — `writeRoundArtifact` closed artifact union; loose-file precedent (`session.json`, `review-link.latest.json`); `scanRounds` round-dir regex.
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — Step 1 round resolution, Step 2 dispatch + never-hand-edit, Step 3 mirror upload, Step 5 identity markers, frontmatter `gallery_title`.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `additionalProperties: false` on `inputs`, per-target `allOf` conditionals.
- `.claude/docs/reference-index.md` — grounding index; generate-gallery contract row (Workstream D target).

## Doc/Code Tensions

1. **Consultant-claim divergence, resolved during synthesis:** `implementation/claude.md` asserted `writeRoundArtifact` is name-agnostic ("takes an arbitrary artifact name"); the live surface types the parameter as the closed union `'publish' | 'annotations' | 'resolve'` (`review-state.ts:139-144`), and the fixture's `'publish'`/`'annotations'` writes are union members, not arbitrary names. Resolved in Codex's favor: no durable `gallery-presentation.json` round artifact; the presentation file is generator working input outside `<publish_dir>`.
2. **Inherited (planning):** `verify-connector-fixtures.ts:384` inertness is a `/lens|widget/i` keyword proxy while docs say "inert" — re-expression to signature checks is in scope (settled decision 5).
3. **Inherited (recorded, not fixed):** `publishIdentityGate` greps the raw `expected_title` while the template HTML-escapes it — a `&`/`<`/`"` title already fails today; out of scope.

## Addendum Log

- 2026-07-09: Scaffold created during seed import.
- 2026-07-09: Implementation synthesis — merged both consultant positions and rebuttals into this execution brief; presentation-file fork resolved against the durable round artifact after live verification of `review-state.ts`; all other mechanics converged (atomic generator+verifier change, schema-first/prose-last ordering, required `--round`, parser value-shape validation, fixed token emission order, materialized-publish-dir fixture, data-hooks-only assertions).
- 2026-07-09: Review - Codex / GPT-5 Codex session — verified the changed generator, verifier, schema, publish prose, docs row, and review-state boundary; left the inertness signature item open because hostile variant filenames currently inject literal `<script>` through raw `href` and iframe `src` attributes.
- 2026-07-09: Implementer follow-up - escaped generated filename attributes, added the hostile filename inertness regression, and reran `bun run test:lens-connector` plus `bun run hooks:typecheck` green.
