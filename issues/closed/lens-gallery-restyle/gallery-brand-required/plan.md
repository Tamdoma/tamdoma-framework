# Plan: gallery-brand-required

Slot A plan.synthesis, 2026-10-26. Source: `brief.md` + `design.md` (locked); Tamdoma/tamdoma-framework#401.

## Decisions

**D1 — presentation is mandatory and closed.** `generate-gallery.ts` requires `--presentation`; `parsePresentation` requires `brand_tokens` with all six values (accent, on_accent, background, surface, text, font_family) and rejects with a message naming every missing field at once. `BrandTokens` fields become non-optional; `GalleryPresentation.brand_tokens` becomes required. The CLI exits 2 when `--presentation` is absent, printing the flag and every brand value; it writes no `index.html` on any refusal.

**D2 — `on_accent` joins the tokens.** `BrandTokens`, `parseBrandTokens`'s allowed keys, the handoff schema, and `cssTokenLines` gain `on_accent`. `cssTokenLines` emits six bare lines with zero `??` defaults; the `.variant-chip` rule paints text `var(--gallery-on-accent)`; `color:white` is deleted. The other literals (`#eef2f7`, iframe `background:white`) stay — they are not brand tokens.

**D3 — the gallery font note travels as `_font-delivery.json`.** `gallery_presentation` gains `font_delivery`: the design system's recorded font note (`{assets_root, fonts[]}`), written verbatim by the generator to `<variants_dir>/_font-delivery.json` (the repo's established "note beside content" convention, same shape as component libraries). The generator imports `parseFontDeliveryNote` (the existing `parseNote`, renamed and exported, with the CLI tail guarded by `import.meta.main`) from `_shared/scripts/check-font-delivery.ts` — one note grammar, no second parser. `font_delivery` is optional: a non-system `font_family` with no note reaches the gate, which fails it — that refusal is the criterion, not generator work.

**D4 — emitted font markup, zero scripts.** For each `font_delivery.fonts[]` entry: `source: local` emits one `@font-face` per `files[]` member (`font-family` = entry family, `font-weight` = `weight_min` or `min max` range when they differ, `font-style` = file `style` or `normal`, `src: url("./<assets_root>/<file.path>")`); `source: provider-embed` emits `@import url("<embed_url>")` in its own `<style>` block placed first; `source: google`/`system` emit nothing. `font-family` values are CSS-escaped (`"` → `\"`, `\` → `\\`). `localAssetRefs` already scans `url()` in `index.html`, so staged font files land under `<assets_root>/` in the publish set for free and pass the Step 2.6 gallery-furniture exemption. `@import` inside `<style>` is invisible to `expectPrefixSafeGalleryReferences` (scans `href`/`src` attributes only) and to `mockupDependencyFiles` (skips non-local refs), keeping the `./`-prefix contract and upload contract intact.

**D5 — the gate covers `index.html` through the directory note.** `check-font-delivery.ts` `checkDir` admits `index.html` to `htmlFiles`. `_font-delivery.json` is parsed first; its families plus each file's own note families form the coverage set for that file. A non-generic family scanned in `index.html` with no covering entry emits `FONT_INPUT_MISSING family=<f> input=note owner=operator`. `gateEntry` on `_font-delivery.json` entries is unchanged (files/license/kit-access checks already apply). Variant/final.html per-file note semantics are untouched. `FontFile` gains `weight_min`/`weight_max`/`style` parsed optional fields (fixture notes already carry them).

**D6 — `_font-delivery.json` is staged and exempt.** `stage-publish-set.ts` adds `_font-delivery.json` to `staged` when present in `variantsDir`. `check-review-evidence.ts` skips it in `files[]` the same way it skips `index.html` — generated gallery furniture, not reviewed bytes.

**D7 — publish declares the input required; `INVALID_HANDOFF` halts it.** `publish.md` frontmatter moves `gallery_presentation` to `inputs.required` ("complete presentation for the generated gallery: `brand_tokens` with all six values … optional `font_delivery` …"). The halt is SKILL.md Startup step 5 — "Halt with `INVALID_HANDOFF` before any runner dispatch if any required field is missing" against the per-target frontmatter — the same mechanism `variants_dir`/`deliverable_dir` use today (corrected at implement: `resolveEffectiveInputManifest` was removed by d2e62388f; `resolveReceivingManifest` in `subroutine-registry.ts` validates a routed handoff only against the route's first entry manifest, so admission never sees publish's manifest — union manifests restored repo-wide is out of leaf scope). Step 2's command line drops the brackets: `--presentation` is always passed; the serialization paragraph becomes unconditional; Step 2.5 notes `_font-delivery.json` as a staged member; Step 2.9 notes the gate also covers `index.html`. SKILL.md's `connectors/publish` variant repeats the required input (manifest parity).

**D8 — schema admits the new fields without requiring them.** `lens-connector-handoff.schema.json` `brand_tokens.properties` gains `on_accent` (same color pattern) and `gallery_presentation.properties` gains `font_delivery` (`type: object`). No `required` added — the schema is shared by every route; the publish requirement lives in the subroutine manifest + generator refusal.

**D9 — four blueprint Input lines.** Each `lens-client-review` phase (`ecommerce-website`, `local-business-website`, `national-brand-website`, `advertising-landing-page`) gains one Input bullet: `gallery_presentation` — the handoff writer resolves it from the project's design-system `tokens.yaml`, records the six values, and writes each value's source token path to the execution log; `font_delivery` carries the design system's recorded font note whenever `font_family` names a non-system family.

**D10 — operator lock reading.** Per design: no model or outside stage; criteria proven by the leaf's own tests and existing `checks`. Contract prose (criterion 3 declaration, criterion 4 Input lines) is proven by `contracts:verify`/`skills:scan` staying green plus content review at check.review, not by prose-copying tests.

### Design open questions, answered

1. **Font reference + gate learning**: generator emits `@import`/`@font-face` (D4); gate learns gallery families by scanning `index.html` and covering them through `_font-delivery.json` (D3, D5). Chosen over a `<link>` (would trip `expectPrefixSafeGalleryReferences`) and over a script note (gallery carries no `<script>`).
2. **Halt literal**: `INVALID_HANDOFF` from `connector-halt-codes.ts`, surfaced by the existing manifest-driven handoff validation.

## Read-first

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — generator, parser, cssTokenLines, CLI
- `.claude/skills/_shared/scripts/check-font-delivery.ts` + `.claude/skills/_shared/scripts/fixtures/font-delivery/` — gate and self-test cases
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `localAssetRefs`, staged set
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — gallery-furniture exemption
- `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md` — frontmatter inputs, Steps 2/2.5/2.9
- `.claude/skills/dev-lens-connector/SKILL.md` — `connectors/publish` variant inputs, Startup step 5
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `gallery_presentation` shape
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` + `test/selection-publish.test.ts` — proof callers
- `.claude/hooks/validation/validate-handoff-schema.ts` (`resolveEffectiveInputManifest`, routed-manifest replacement) + `.claude/hooks/tests/validate-handoff-schema.test.ts` (`KNOWN_OBJECT_INPUT_DEFECTS` — both `gallery_presentation` entries stay listed)
- `.claude/workspaces/website/blueprints/{ecommerce,local-business,national-brand}-website.md`, `.claude/workspaces/landing-pages/blueprints/advertising-landing-page.md` — `lens-client-review` Input blocks
- `.claude/skills/design-create-components/subroutines/build/component-construction.md` — the `_font-delivery.json` convention D3 reuses
- `learnings/LESSONS.md` — routed-subroutine-manifest replacement; leaf artifacts live in the authoritative checkout (satisfied: this file)

## Interfaces

```ts
interface BrandTokens {                       // all six required
  accent: string; on_accent: string; background: string;
  surface: string; text: string; font_family: string;
}
interface GalleryPresentation {
  brand_tokens: BrandTokens;                  // required
  logo_path?: string; brand_name?: string; intro?: string;
  guidance?: string; display_names?: Record<string, string>;
  preview?: PreviewMode;
  font_delivery?: { note: FontNote; raw: string };  // parsed for emit; raw written verbatim
}
export function generateGalleryHtml(variantFiles: string[], title: string, round: number, presentation: GalleryPresentation): string
export function parseFontDeliveryNote(raw: string, origin: string): FontNote  // check-font-delivery.ts
interface FontFile { path: string; weight_min?: number; weight_max?: number; style?: string }
```

CLI: `--presentation <path>` required (exit 2 + names every field when absent or partial; no `index.html` written). Side output: `<variants_dir>/_font-delivery.json` iff `font_delivery` present.

## Waves

Every unit lands on the leaf branch after the committed test changeset.

### Wave 1 (3 units, disjoint paths, no shared test resource, no ordering)

- **U1 — generator + gate + plumbing.** Paths: `scripts/generate-gallery.ts`, `scripts/stage-publish-set.ts`, `scripts/check-review-evidence.ts`, `_shared/scripts/check-font-delivery.ts`, `data/lens-connector-handoff.schema.json` (all under `.claude/skills/`). Implements D1–D6, D8.
- **U2 — publish contract docs.** Paths: `.claude/skills/dev-lens-connector/subroutines/connectors/publish.md`, `.claude/skills/dev-lens-connector/SKILL.md`. Implements D7.
- **U3 — blueprint inputs.** Paths: the four blueprint files under `.claude/workspaces/`. Implements D9.

## File/criterion checklist

| file | unit | criterion |
|---|---|---|
| `generate-gallery.ts` | U1 | 1, 2, 5 |
| `check-font-delivery.ts` | U1 | 5 |
| `stage-publish-set.ts`, `check-review-evidence.ts` | U1 | 5 |
| `lens-connector-handoff.schema.json` | U1 | 3 |
| `publish.md`, `SKILL.md` | U2 | 3, 5 |
| four blueprints | U3 | 4 |
| `fixtures/gallery/presentation.json`, `fixtures/handoffs/*.json`, `test/*`, `verify-connector-fixtures.ts`, font-delivery fixtures + `SELF_TEST_CASES` | A (committed) | 1, 2, 3, 5 |

Docs affected (one line each): `publish.md` required input + Steps 2/2.5/2.9; `SKILL.md` variant required input; four blueprint Input lists; `generate-gallery.ts` header comment (required presentation, font note); `check-font-delivery.ts` header comment (`index.html` coverage); `stage-publish-set.ts` header (`_font-delivery.json` member); `check-review-evidence.ts` header (exemption). `design-create-mockup` docs reviewed — unchanged: their `--dir` runs predate the gallery or run beside a delivered note.

## Criterion → observation

**C1 (exact six values, no fallback).** Boundary: `generateGalleryHtml` + `cssTokenLines` source. Proof: `bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` → `gallery-brand-token-values` asserts all six `--gallery-*` lines equal the fixture values and the chip rule uses `var(--gallery-on-accent)`; source slice asserts zero `??` and zero old literals. Conditions traced: "no fallback value for any of the six" — the literals/`??` source assertions fail on any reachable default; "exactly those values" — the emitted `:root` assertions pin each line. Failure caught: silently re-shipped default palette (#401). Seconds. Rerun: `akrogon run-check --name lens-connector -- bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts`. Red observed: `gallery-cases — unexpected error: gallery_presentation.font_delivery is not supported` (and `on_accent is not supported` in selection cases).

**C2 (missing/partial → non-zero, names every field, no index.html).** Boundary: CLI arg parse + `parsePresentation`. Proof: same suite → `gallery-cli-requires-presentation` (exit non-zero, stderr names `--presentation` and all six fields, `index.html` absent), `gallery-cli-refuses-partial-presentation` (names `on_accent`+`surface`, `index.html` absent), `gallery-presentation-rejections` additions (per-token missing sets). Condition "names every missing field" — assertions enumerate all six; a decision emitting only the first miss fails. Failure caught: a publish silently rendering defaults or a refusal that under-reports (#401's mask). Seconds; same rerun command. Red observed: `gallery-cli-requires-presentation` currently exits 0 (the bug itself).

**C3 (required input + `INVALID_HANDOFF` before generation).** Contract-text criterion per standing design (checked by `contracts:verify`/`skills:scan` staying green plus review). The halt is the SKILL.md Startup step-5 required-input rule over publish.md's `required` frontmatter — identical mechanism to `variants_dir`/`deliverable_dir`, fired before Step 2's spawn. Correction at implement (proof wrong, not the criterion): the planned `handoff-publish-missing-presentation` case asserted admission-layer enforcement; `resolveReceivingManifest` validates only the first route entry, so the case and fixture `invalid-missing-presentation.json` were deleted in `4e1e6c8c6` with `Test-Change` trailers citing the committed admission code. Commands: `bun .claude/workflow/scripts/contracts-verify.ts`, `bun .claude/hooks/scripts/scan-skill-shape.ts`. Seconds.

**C4 (four blueprints name the input).** Contract-text criterion per D10: `contracts:verify` + `skills:scan` must stay green after the Input edits; content (tokens.yaml source, log requirement) lands verbatim and is judged at check.review. Seconds. No red needed — text addition.

**C5 (gate fails uncovered, passes delivered/system, no `<script>`).** Boundary: staged publish dir + `check-font-delivery.ts`. Proofs: `bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` (new `gallery-index-*` cases: uncovered→`FONT_INPUT_MISSING`, local-covered→pass, system-stack→pass, embed-missing→`kit-access`) and `gallery-font-delivery-{covered,uncovered,system-stack}` in the connector runner (generate → stage → gate; covered asserts `_font-delivery.json` + woff2 staged + gate exit 0; uncovered deletes the note → `FONT_INPUT_MISSING` naming `Fixture Sans`; system emits no note → gate exit 0; `expectNoArtifactSignature` on every emitted gallery). Conditions traced: "fails with no delivered resources" — the uncovered case strips the only coverage path; "named family delivered passes" — end-to-end stage+gate; "system stack passes" — zero named families reach the coverage check; "no script tag" — signature assertion over the real emitted bytes. Failure caught: a brand family declared but never delivered to the mockup host. Seconds. Reruns: `akrogon run-check --name font-inputs -- bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test` and the lens-connector command above. Red observed: `[FAIL] gallery-index-uncovered got: <no output>` (gate ignored `index.html`); `gallery-font-delivery-*` red under `gallery-cases` (`font_delivery is not supported`).

No slow-run leaf; no restart boundaries needed. No model or outside stage — rerun triggers are the same deterministic commands.

## Implementation notes

- 2026-10-26 check.repair F1: emit the recorded Google stylesheet and reject a Google note without its URL, as design binding decision 2 requires a non-system family to load from its recorded resources.
- 2026-10-26 check.repair F2: remove the generated gallery delivery note when the current presentation omits it, as design binding decision 2 applies the selected presentation on every publish and brief C5 requires system stacks to pass.
- 2026-10-26 check.repair F3: recognize named system families at the gallery gate without relaxing variant/final note checks, as brief C5 and design binding decision 2 permit an explicit system stack.
