# Implementation report: gallery-brand-required

Base: `9a1a71726` at pass start; refreshed to `92702840e` (origin/main advanced during the wave; 6 commits replayed clean). Head: `74c3330ef`.

## Changed files and reasons

Product (U1 commit `4d1f60fb9` + A repair `74c3330ef`):
- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — six required `BrandTokens` (adds `on_accent`); `cssTokenLines` emits bare values, zero defaults; chip uses `var(--gallery-on-accent)`; `font_delivery` parsed via shared `parseFontDeliveryNote`, written verbatim as `_font-delivery.json`, emitted as `@import`/`@font-face` in `<style>` (no `<script>`); CLI requires `--presentation` (exit 2, names all six fields, writes nothing before refusal); `generateGalleryHtml` `presentation` param required (A's repair — U1 shipped it optional).
- `.claude/skills/_shared/scripts/check-font-delivery.ts` — `parseNote` exported as `parseFontDeliveryNote`; `FontFile` gains `weight_min`/`weight_max`/`style`; CLI tail under `import.meta.main`; `htmlFiles` admits `index.html`; `_font-delivery.json` parsed into `dirFamilies`; uncovered `index.html` families emit `FONT_INPUT_MISSING … input=note owner=operator`.
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — stages `_font-delivery.json` when present.
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — exempts `_font-delivery.json` beside `index.html`.
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `brand_tokens.on_accent` + `gallery_presentation.font_delivery`; no `required` added.

Contract docs (U2 `30591595a`): `subroutines/connectors/publish.md` (`gallery_presentation` → `inputs.required`, Step 2 unconditional `--presentation`, Step 2.5/2.9 prose) and `SKILL.md` (variant manifest parity).

Blueprints (U3 `fe54cc800`): `gallery_presentation` Input bullet in the `lens-client-review` phase of `ecommerce-website.md`, `local-business-website.md`, `national-brand-website.md`, `advertising-landing-page.md` — tokens.yaml resolution + per-value source token path to the execution log + `font_delivery` note.

Tests/fixtures (planning `1c3830f82`, correction `55d1ed7ca`, caller fix in `74c3330ef`): committed before product code; red output recorded in plan.md.

## Plan correction (recorded for review)

`handoff-publish-missing-presentation` deleted in `55d1ed7ca`: it asserted admission-layer enforcement that `resolveReceivingManifest` (first-entry manifest only, d2e62388f) does not provide — U2's worker mismatch evidence accepted. Criterion 3's halt remains SKILL.md Startup step 5's required-input rule, the same mechanism as `variants_dir`/`deliverable_dir`; restoring union manifests is out of leaf scope. plan.md D7/C3 updated.

## Commands run and results

| command | head | result | log |
|---|---|---|---|
| `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` | `74c3330ef` | 65/65 PASS | check-lens-connector-1793045651860-4074639.log |
| `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` | `74c3330ef` | 24/24 PASS | check-font-inputs-1793045651979-4075324.log |
| `bun test ./.claude/skills/dev-lens-connector/test/` | `74c3330ef` | 8/8 pass | check-selection-tests-1793045654090-4075398.log |
| `bun .claude/workflow/scripts/contracts-verify.ts` | `74c3330ef` | exit 0 (pre-existing backlink warnings) | check-contracts-verify-1793045657073-4077366.log |
| `bun .claude/hooks/scripts/scan-skill-shape.ts` | `74c3330ef` | 0 failures | check-skills-scan-1793045657294-4077659.log |
| `akrogon verify` | `74c3330ef` | green | check-cheap-1793045676192-4078283.log |

## Criteria

- C1: `gallery-brand-token-values` PASS — all six values exact, chip `var(--gallery-on-accent)`, no `??`/literal fallbacks in source.
- C2: `gallery-cli-requires-presentation`, `gallery-cli-refuses-partial-presentation`, `gallery-presentation-rejections` PASS — non-zero, names every field, no `index.html`.
- C3: publish.md + SKILL.md manifest text landed (contract-text criterion; correction above); `contracts:verify`/`skills:scan` green.
- C4: four blueprint Input bullets landed; contract checks green.
- C5: `gallery-index-*` self-test cases + `gallery-font-delivery-{covered,uncovered,system-stack}` PASS — uncovered → `FONT_INPUT_MISSING`, delivered/system → pass, no `<script>`.

## Worker returns folded in

- U1 `7b7e4a502` → cherry-picked `4d1f60fb9`: complete on owned paths; flagged `presentation?:` kept optional — repaired by A in `74c3330ef`.
- U2 `8e8ca56db` → cherry-picked `30591595a`: docs landed; returned the thin-admission mismatch that drove the plan correction.
- U3 `c61c7191` → cherry-picked `fe54cc800`: four Input bullets, checks green.

## Known limitations / unverified criteria

- Admission-layer `INVALID_HANDOFF` for `gallery_presentation` is not provable under `resolveReceivingManifest`; the enforceable halt is the SKILL.md Startup step-5 rule (agent-driven) plus the generator's own refusal (proven). Recorded above and in plan.md.
- `generate-gallery.ts` header/docstring updated; `test:sb-lens-meta` meta-runner symlinks the live `_shared` tree, so it exercises the new gate — not rerun separately (covered by `akrogon verify` cheap lane? — cheap lane excludes it; it runs under `test:lens-connector`/`rest-c` at merge).
- No env/credentials involved; no slow runs.
