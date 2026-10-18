# Plan: image-delivery

Debate: off (`debate: "no"`); direct synthesis from brief and locked design.

## Decisions

- **D1** `withAlt` emits `src` as `/_image?href=<encodeURIComponent(file route)>&w=1920&f=webp` where the file route is `/_emdash/api/media/file/${encodeURIComponent(storageKey)}`. Fires for a record with `meta.storageKey` and no string `src`, and for a root-relative string starting `/_emdash/api/media/file/`. Unchanged: records with a string `src`, records without `storageKey`, strings already under `/_image`, absolute URLs, other strings. The record keeps `id`, `meta.storageKey` and `meta` untouched.
- **D2** The wrapper replaces an `image.src` whose URL parses to pathname `/_image` with that URL's `href` param before handing the value to core `Image`, records and string-derived objects alike. Core then transforms the raw file route once (`EmDashImage.astro:139-143`), so no rendered URL nests `/_image` inside `href`. `href` absent/unparseable passes `src` through unchanged.
- **D3** `capturePage` image rule: a served `src` parsing to `/_image` on the page's own origin unwraps to `href` resolved against the page URL; when `href`'s pathname starts `/_emdash/api/media/file/` the original is fetched and its sha1 is `CapturedImage.sha1`, with `CapturedImage.original` recording the unwrapped href for the report. `size` stays the served rendition bytes for the budget check. A `/_image` src with a missing or URL-unparseable `href` sets `fetchFailed`; an `href` resolving outside the media file route is treated as an ordinary src (served-byte sha1).
- **D4** `CapturedImage` gains `original: string | null`, `fetchFailed: boolean`, `deliveryFailed: boolean`. `compareImages`: `image-digest` when `ea.fetchFailed || ab.fetchFailed || ea.sha1 !== ab.sha1` (two failed fetches are never equal-null). New aspect `image-delivery` on the EmDash side when the served src fetch throws, returns non-2xx, or returns bytes `sharp` cannot decode as an image. Alt, dimensions, crop and the 20 MiB `image-size-budget` checks keep their shapes.
- **D5** Design's open question answered: record the unwrapped original href (`D3`'s `original`) for the crawl-compare/add-offer captures.
- **D6** The kit fixture copies `site/src/emdash/adapters.ts` and `site/src/components/EmDashImage.astro` land byte-identical with the kit files (README/quickref contract).
- **D7** No env vars named by the design; `akrogon status` shows `env_names: []`, no `Missing:` lines.

## Read-first

- `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`withAlt`)
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro` (wrapper)
- `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (`capturePage`, `compareImages`, `IMAGE_SIZE_BUDGET`)
- `node_modules/emdash/src/components/EmDashImage.astro` + `node_modules/emdash/src/media/responsive.ts`, `image-endpoint.ts` (core transform behavior)
- `.claude/skills/dev-build-astro/test/emdash-kit/e2e.spec.ts` + `site/` fixture (seed, `Sections.astro`, `block-registry.ts`)
- `.claude/skills/dev-build-emdash/scripts/fill-local.ts` (URL→`{id}` patch mechanics), `build-seed.ts`, `crawl-compare.ts`, `add-offer.ts` (consumers)
- `node_modules/sharp` API (root devDependency `sharp@^0.35.4`)

## Interfaces

- Adapter output: `src = "/_image?href=" + encodeURIComponent("/_emdash/api/media/file/" + encodeURIComponent(storageKey)) + "&w=1920&f=webp"`
- `CapturedImage`: `src`, `alt`, `width`, `height`, `style`, `sha1`, `size`, `original`, `fetchFailed`, `deliveryFailed`
- `CompareIssue` aspects: `image-digest`, `image-alt`, `image-dimensions`, `image-crop`, `image-size-budget`, `image-delivery` (new)

## Wave 1

- **U1 adapter** (shared test resource: kit fixture seed/media downloads at e2e time; prerequisite for U3): `.claude/skills/dev-build-astro/kit/emdash/adapters.ts` (`withAlt` per D1) + byte-copy `.claude/skills/dev-build-astro/test/emdash-kit/site/src/emdash/adapters.ts`.
- **U2 compare** (shares `compare.ts` with nothing else; prerequisite for U4): `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` (D3, D4) + header doc lines.

## Wave 2

- **U3 wrapper + kit docs** (needs D1's URL shape landed): `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-image.astro` + byte-copy fixture `site/src/components/EmDashImage.astro` + `.claude/skills/dev-build-astro/kit/README.md` (pattern-emdash-image + adapters entries), `kit/quickref.md` (wrapper and adapter lines).
- **U4 conversion docs + deliberate breaks** (needs U1+U2 landed): `.claude/skills/dev-build-emdash/subroutines/convert.md` if the image comparison rule is described there, `.claude/skills/dev-build-emdash/kit/quickref.md` if it describes the check, `crawl-compare.ts` header lines for the new capture semantics; run criterion 5's deliberate breaks and record results.

Docs affected, one line each: `kit/README.md` (wrapper unwrap + adapter `/_image` src), `kit/quickref.md` (same two lines), `dev-build-emdash/kit/quickref.md` and `subroutines/convert.md` if they describe the old byte check, `compare.ts`/`crawl-compare.ts` header comments. Agent docs: none beyond the kit files.

## Verification

| Criterion | Observation | Command | Size | Rerun trigger |
|---|---|---|---|---|
| C1 adapter cases | `blockToSectionProps` returns the `/_image` src and unchanged-value outputs | `bun test ./.claude/skills/dev-build-astro/test/emdash-kit/adapters.test.ts` | seconds | adapter edit |
| C2 delivery + wrapper | served `/_image` returns WebP ≤1920px; four probes render, no nested `/_image` | `bun run test:e2e:emdash-kit` (or `playwright test ... --grep "adapter-fed"`) | minutes | adapter/wrapper/fixture edit |
| C3 resized pass + swap fail | `.compare-report.json` issues `[]` with `/_image` srcs; swapped run exits 1 `image-digest` | `bun test ./.claude/skills/dev-build-emdash/test/crawl-compare.test.ts` | minutes | compare/adapter edit |
| C4 unit cases | aspect assertions over a local HTTP server | `bun test ./.claude/skills/dev-build-emdash/test/unit/compare.test.ts` | seconds | compare edit |
| C5 deliberate breaks | revert adapter src → C1+C2 red; restore served-byte sha1 → C3 red; restore null-equal digests → C4 red | the C1–C4 commands | minutes | final check before implement ends |

Restart boundaries: `crawl-compare.test.ts` is a single-test file; restart at test level. `e2e.spec.ts` shares one `beforeAll` server; a failed run restarts the whole suite.

## Recorded reds (plan.synthesis)

- `check adapter-cases: 1` — `implementation/check-adapter-cases-1792287627298-825765.log`: 2 fail (record and string `/_image` src).
- `check compare-cases: 1` — `implementation/check-compare-cases-1792287628988-826417.log`: 4 fail (digest unwrap, delivery, href, fetch).
- `check e2e-delivery: 1` — `implementation/check-e2e-delivery-1792287752754-864218.log`: fails, plain `<img>` rendered no `src`.
- `check crawl-delivery: 1` — `implementation/check-crawl-delivery-1792287869480-904273.log`: fails at `expect(emdashHtml).toContain("/_image?")` after the full pipeline passed.

## Gaps / notes for review

- `crawl-compare.test.ts` was broken on main before this leaf: the `write-profile` call lacked `--composition-maps` (required since Oct 16) and the fixture's `locations/[slug].astro` imported a component its composition map doesn't draw (`REPLACED_FILE_EXTRA`). Both repaired in the test commit so the criterion's pipeline runs.
- `client-acceptance.test.ts` has the same stale `write-profile` invocation (no `--composition-maps`) and fails for the same reason — pre-existing, outside this leaf; candidate for a follow-up seed.
- The kit seed's >1920px media (`Nazaré 3840px` thumb URL) and the seeded dice images download from Wikimedia during `dev-bypass` — same network dependency as existing fixture media.
- `mediaMap` in `comparePages` normalizes src paths elsewhere; the transform identity rule supersedes served-byte equality for recognized `/_image` srcs.
