# Worker brief 1 — gallery generator, font gate, staging, schema (plan U1, D1–D6, D8)

Worktree: `/home/ivan/.akrogon/worktrees/framework/gallery-brand-required-u1` (detached at the leaf's test commit `35c0af4b3`). Read the brief before editing, follow sections 5 and 6, reread section 8 and fill its report before returning.

## 1. Goal

Make `generate-gallery.ts` require a complete six-value brand presentation (deleting every default), emit font-delivery markup plus `_font-delivery.json`, stage that note, exempt it from review evidence, and extend the font-delivery gate to `index.html`. Implements plan D1, D2, D3, D4, D5, D6, D8.

## 2. Acceptance criteria

1. `generateGalleryHtml` output contains `--gallery-accent:<accent>;`, `--gallery-on-accent:<on_accent>;`, `--gallery-background:`, `--gallery-surface:`, `--gallery-text:`, `--gallery-font:` exactly as passed; `cssTokenLines` in source holds no `??` and no literal `'#2563eb'`, `'#f8fafc'`, `'#172033'`, `'Inter, ui-sans-serif'`; the `.variant-chip` rule uses `background:var(--gallery-accent);color:var(--gallery-on-accent)` and `color:white`/`color: white` is gone.
2. CLI without `--presentation` exits non-zero naming `--presentation` and all six fields, and writes no `index.html`. A presentation missing any subset of the six exits non-zero naming every missing one (`parsePresentation` error lists them all at once). A presentation containing `font_delivery` parses.
3. When `presentation.font_delivery` is present, the generator writes `<variants_dir>/_font-delivery.json` with `JSON.stringify(font_delivery)` verbatim, emits `@import url("<embed_url>")` in a first `<style>` block for `provider-embed` entries with a non-empty `embed_url`, and emits `@font-face` per `files[]` member for `local` entries (`font-family` CSS-escaped: `"` → `\"`, `\` → `\\`; `font-weight` = `weight_min` or `min max` when they differ; `font-style` = `style` or `normal`; `src:url("./<assets_root>/<file.path>")`). No `<script>` tag ever appears.
4. `stage-publish-set.ts` stages `_font-delivery.json` when present in `variantsDir`; `check-review-evidence.ts` skips it in `files[]` like `index.html`.
5. `check-font-delivery.ts` self-test `gallery-index-uncovered` prints `FONT_INPUT_MISSING family=Fixture Sans input=note owner=operator` and exits non-zero; `gallery-index-local-covered`, `gallery-index-system-stack` pass; `gallery-index-embed` fails on `input=kit-access`. All pre-existing cases keep passing.
6. `lens-connector-handoff.schema.json` `brand_tokens.properties` gains `on_accent` (same color pattern as `accent`) and `gallery_presentation.properties` gains `font_delivery` (`type: object`); no `required` added anywhere.

## 3. Read-first list

- `.claude/skills/dev-lens-connector/scripts/generate-gallery.ts` — the file under change (parser, `cssTokenLines`, CLI)
- `.claude/skills/_shared/scripts/check-font-delivery.ts` — `parseNote`/`checkDir`/`htmlFiles`/`SELF_TEST_CASES`
- `.claude/skills/dev-lens-connector/scripts/stage-publish-set.ts` — `staged` set construction
- `.claude/skills/dev-lens-connector/scripts/check-review-evidence.ts` — the `file.path === 'index.html'` exemption
- `.claude/skills/dev-lens-connector/data/lens-connector-handoff.schema.json` — `brand_tokens` shape to extend
- `.claude/skills/dev-lens-connector/fixtures/gallery/presentation.json` — committed fixture showing `on_accent` + `font_delivery`
- `.claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts` — committed red tests that pin the target behavior (`gallery-brand-token-values`, `gallery-cli-requires-presentation`, `gallery-cli-refuses-partial-presentation`, `gallery-font-delivery-*`, `gallery-presentation-rejections` additions)
- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`

## 4. Change list and needed interfaces

Owned paths (all under `.claude/skills/`):

- `dev-lens-connector/scripts/generate-gallery.ts`
- `dev-lens-connector/scripts/stage-publish-set.ts`
- `dev-lens-connector/scripts/check-review-evidence.ts`
- `dev-lens-connector/data/lens-connector-handoff.schema.json`
- `_shared/scripts/check-font-delivery.ts`

Interfaces (from plan.md):

```ts
interface BrandTokens {                       // all six required
  accent: string; on_accent: string; background: string;
  surface: string; text: string; font_family: string;
}
interface GalleryPresentation {
  brand_tokens: BrandTokens;                  // required, no default
  logo_path?: string; brand_name?: string; intro?: string;
  guidance?: string; display_names?: Record<string, string>;
  preview?: PreviewMode;
  font_delivery?: { note: FontNote; raw: string };
}
export function generateGalleryHtml(variantFiles: string[], title: string, round: number, presentation: GalleryPresentation): string
export function parseFontDeliveryNote(raw: string, origin: string): FontNote  // check-font-delivery.ts
interface FontFile { path: string; weight_min?: number; weight_max?: number; style?: string }
```

`generate-gallery.ts` imports `parseFontDeliveryNote` and the `FontNote` type from `../../_shared/scripts/check-font-delivery`; its existing `parseNote` is renamed/exported and the CLI tail (`const args: string[] = process.argv.slice(2);` to end) is wrapped in `if (import.meta.main)` so importing the parser runs nothing. Export `FontNote`/`FontEntry`/`FontFile` types as needed.

`checkDir` change: `_font-delivery.json` is parsed first; `dirFamilies` = its family set (lowercased). For each HTML file, coverage set = its own note families ∪ `dirFamilies`. `htmlFiles` filter gains `index.html`. For `index.html` only, each scanned non-generic family absent from the coverage set emits `FONT_INPUT_MISSING family=<f> input=note owner=operator` (dedupe by family); variant/final files keep the `FONT_NOTE_STALE` line exactly as today. `_font-delivery.json` `gateEntry` calls stay.

Error message for missing tokens in `parseBrandTokens`: one throw listing every missing field, e.g. `gallery_presentation.brand_tokens missing required value(s): on_accent, surface`. `brand_tokens` absent → the same message with all six. Non-string present values keep the existing `must be a string` errors.

CLI: `--presentation` absent → `console.error` a message naming `--presentation` and all six fields, `process.exit(2)`, before any file write. Usage strings updated to required form.

## 5. Do-not, reasons and exceptions

- Write or edit no test, fixture, or `SELF_TEST_CASES` — they are committed; a red or wrong planned test is a mismatch returned to A, never a worker edit. No exception.
- Do not add `required` to the handoff schema — it is shared by every route; requirement lives in publish.md (sibling unit). No exception.
- Do not require `font_delivery` in `parsePresentation` — a missing note must reach the gate (criterion 5). No exception.
- Do not emit a `<script>` tag or an external `<link>` in the gallery — `@import` inside `<style>` only. No exception.
- Do not change variant/final.html per-file note semantics or `gateEntry` behavior. No exception.
- Do not touch `publish.md`, `SKILL.md`, blueprints — other units own them. No exception.
- Scope or interface conflicts → return a mismatch with evidence to A; the exception is a revised brief from A.

## 6. Ordered steps

1. `check-font-delivery.ts`: rename `parseNote` → `parseFontDeliveryNote` + export, export `FontNote`/`FontEntry`/`FontFile`, extend `FontFile`/`parseFontDeliveryNote` files-mapping for optional `weight_min`/`weight_max`/`style`, wrap CLI tail in `import.meta.main`, extend `htmlFiles` to include `index.html`, parse `_font-delivery.json` before the per-file loop and build `dirFamilies`, add the `input=note` line for uncovered `index.html` families, update the header comment (index.html coverage). Run the self-test (AC5).
2. `generate-gallery.ts`: types → required six-token `BrandTokens`, `brand_tokens` required on `GalleryPresentation`, `font_delivery` field; `parseBrandTokens` collects all missing names; `parsePresentation` allows `font_delivery` and parses it via `parseFontDeliveryNote` keeping `raw` = original JSON text for verbatim write (read `font_delivery` from the raw record — `raw` is `JSON.stringify(record.font_delivery)`; assert `note` round-trips); `cssTokenLines` → six bare lines; chip rule → `var(--gallery-on-accent)`; emit font head lines per AC3; CLI requires `--presentation`, writes `_font-delivery.json` beside `index.html` when `font_delivery` present; update header + usage.
3. `stage-publish-set.ts`: add `_font-delivery.json` to `staged` when `existsSync(join(variantsDir, '_font-delivery.json'))`; update header comment.
4. `check-review-evidence.ts`: skip `file.path === '_font-delivery.json'` beside the `index.html` skip; update header comment.
5. `lens-connector-handoff.schema.json`: `on_accent` property (copy the `accent` block, rename) + `font_delivery: { "type": "object" }`.
6. Run the commands in section 7; expected: all formerly-red generator/gate cases green; `handoff-publish-missing-presentation` may stay red (sibling unit's manifest change) — report it, do not chase it.
7. Commit only the owned paths, one commit.

Advisory size: 5 files, ~35 turns.

## 7. Commands

Run from the worktree root; install deps first:

```bash
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
akrogon run-check --name font-inputs -- bun .claude/skills/_shared/scripts/check-font-delivery.ts --self-test
akrogon run-check --name lens-connector -- bun .claude/skills/dev-lens-connector/scripts/verify-connector-fixtures.ts
akrogon run-check --name selection-publish -- bun test ./.claude/skills/dev-lens-connector/test/
```

## 8. Done-when, evidence and report

Done when: AC1–AC6 hold; `font-inputs` self-test fully green; `lens-connector` runner shows all generator/gallery/staging cases green (only `handoff-publish-missing-presentation` may stay red); `selection-publish` green; one commit on the detached HEAD containing only the five owned paths.

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
