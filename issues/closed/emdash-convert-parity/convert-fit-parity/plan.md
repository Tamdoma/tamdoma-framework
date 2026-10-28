# Plan: convert-fit-parity

## Goal

Replace the single first-found `SITE_GRAPH` paste in the EmDash conversion with a per-route JSON-LD map, and correct the convert-fit check's replaced-file advice (ii: version-migration router fix text, no "delete the import") and `src/data` exemption (iii: `.json` only), per `design.md` "Convert Q1 1a".

## Read first

1. `.claude/skills/dev-build-emdash/scripts/write-profile.ts` — `extractLayoutMarkup`, `findJsonLdGraph`, layout placeholder substitution.
2. `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — `SITE_GRAPH` emission site.
3. `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts` — `replacedFileFindings`, `resolveModuleFile`, `isUnderDir`.
4. `.claude/skills/dev-build-emdash/scripts/lib/convert-shared.ts` — `staticDistDir`, `listFilesRecursive`, `importSpecifiers`, `isUnderDir`.
5. `.claude/skills/dev-build-emdash/scripts/lib/compare.ts` — `jsonLdBlocks`, `comparePages` (aspect `json-ld`); `normalize.ts` — `normalizeJsonLd`.
6. `.claude/skills/dev-build-emdash/test/crawl-compare.test.ts`, `test/helpers/content-fixture.ts`, `test/helpers/index.ts` — live conversion machinery.
7. `.claude/skills/dev-build-astro/subroutines/phases/version-migration.md` + `dev-build-astro/scripts/migrate-to-baseline.js` (router removal, lines ~320, ~658) — the fix text target.
8. `design.md` standing-design interpretation — proof boundaries are binding.

## Pinned contract (D1, binding for all units)

- `write-profile.ts` builds `routeJsonLdMap(staticDir: string | null): Map<string, string[]>`: for each `.html` under `staticDistDir(projectDir)` (sorted by `listFilesRecursive`), key = `"/" + rel` minus `.html` suffix, minus trailing `/index`; value = each `script[type="application/ld+json"]` `innerHTML.trim()` in document order; key only when value is non-empty. On file-shape collisions (e.g. `about.html` vs `about/index.html`) the first file in sorted order wins.
- `pattern-emdash-layout.astro` holds:

```ts
/** Route -> application/ld+json blocks captured from the static build,
 *  inlined by write-profile; Astro.url.pathname is the lookup key and a
 *  route with no entry emits no JSON-LD. */
const JSON_LD_BY_ROUTE: Record<string, string[]> = "[JSON_LD_BY_ROUTE]";
const jsonLdBlocks = JSON_LD_BY_ROUTE[Astro.url.pathname] ?? [];
```

and emits in `<head>`: `{jsonLdBlocks.map((block) => <script type="application/ld+json" set:html={block} />)}`. `SITE_GRAPH` and `[JSON_LD_GRAPH]` are deleted; header comment rewritten to describe the route map.
- `write-profile.ts` replaces `'[JSON_LD_BY_ROUTE]'` with the map serialized as `{ "/": ["...", ...] }` where each block string goes through `jsStringLiteral`; `findJsonLdGraph` is deleted.
- Verbatim `innerHTML` (not re-parsed/reserialized) is emitted: `jsonLdBlocks` compares `innerHTML` and `normalizeJsonLd` sorts keys on both sides, so identity holds through crawl-compare.
- `extractLayoutMarkup` `collect` skips `script` elements whose `type` is `application/ld+json` so blocks never enter `ANALYTICS_HEAD`/`ANALYTICS_BODY`.

## Decisions

- **D1** Pinned contract above: route keys equal `Astro.url.pathname` under `trailingSlash: 'never'` + `build.format: 'file'` (`index.html`→`/`, `about.html`→`/about`, `locations/north-town.html`→`/locations/north-town`; `about/index.html` also normalizes to `/about`). `404.html`→`/404`. Resolves design "Open for the plan" 1 (emission: verbatim) and 2 (key format).
- **D2** `REPLACED_FILE_EXTRA` fix text: for `spec === "astro:transitions"` → `"clear the router through dev-build-astro phases/version-migration (its router removal strips the astro:transitions import and emissions); conversion keeps the migrated surface"`. Generic → `"move the behaviour into the kit replacement's surface (Sections, layout props, or the emdash adapters)"`. Neither contains "delete".
- **D3** `src/data` exemption in `replacedFileFindings` only when `resolveModuleFile` resolves the specifier to a file ending `.json`: `!(resolved !== null && resolved.endsWith(".json"))` → finding. Extensionless or missing resolutions are findings, not exemptions.
- **D4** `extractLayoutMarkup` skips `ld+json` scripts (pinned contract). Keeps criterion 2's "exactly once" non-violable.
- **D5** Tests stamp `ld+json` onto scratch copies only — `test/helpers/index.ts` gains `stampJsonLd(projectDir, blocks: Readonly<Record<string, string[]>>)`; `content-fixture.ts` `setupContentFixture` and `crawl-compare.test.ts` `setupFilledProject` gain a `beforeConvert(projectDir)` hook. Committed fixture stays byte-identical: `spine.test.ts` asserts the committed fixture hash, and a stamped committed dist would red three unrelated crawl suites pre-change.
- **D6** `dev-build-astro/test/emdash-kit/site/src/layouts/BaseLayout.astro` is left unchanged — no test or doc compares it with the pattern (resolved: grep finds no consumer). `kit/README.md` §pattern-emdash-layout line updated (agent doc). `quickref.md` line updated (criterion 8). `libraries/emdash-runtime-guide.md` needs no change (no SITE_GRAPH mention).
- **D7** Criterion 4 proof: `seedPatch` clones the `about` `pages` entry to slug `map-miss`; `preConvert` (D5 hook) stamps dist so other routes carry captured blocks. Served `/map-miss` must emit no `ld+json` while `/about` emits its own — proves map-miss, not a globally-empty map. Implementation guard: making `JSON_LD_BY_ROUTE[key]` fall back to another route's blocks fails this test.
- **D8** No env/blockers: `akrogon status` shows no `Missing:` env names; tests reuse `TEST_EMDASH_FOOTER_LABEL`/`TEST_EMDASH_SENDER_DOMAIN` set in-test.

## Criterion → observation

| # | Criterion | Observation & proof | Size | Rerun trigger |
|---|-----------|---------------------|------|---------------|
| 1 | Per-route blocks served; crawl-compare clean | `.compare-report.json` `issues` has no `aspect==="json-ld"` on `/`, `/about`, `/404`; `dist-emdash/index.html` contains home block and not about block; `dist-emdash/about.html` vice versa. Command: `bun test --isolate .claude/skills/dev-build-emdash/test/crawl-compare.test.ts -t "serves each route"`. Fails today: `findJsonLdGraph` pastes the 404-page block onto every route → `json-ld` mismatches. | minutes | Any change to write-profile, layout, compare/normalize. |
| 2 | Identical block on every page → emitted exactly once | Converted `BaseLayout.astro` map literal carries each route with exactly one copy of the stamped block (marker count = 7 routes); `ANALYTICS_*` strings contain no `ld+json`. Command: `bun test --isolate .claude/skills/dev-build-emdash/test/write-profile.test.ts -t "identical block"`. Fails today: extraction would carry the common block into `ANALYTICS_HEAD` **and** `SITE_GRAPH` pastes a single one — marker count wrong vs emitted-once-per-route contract. | minutes | write-profile/layout/extraction changes. |
| 3 | No JSON-LD route → none | Same crawl test asserts `dist-emdash/locations/south-ville.html` has zero `application/ld+json`; layout test asserts no map key for an unstamped route. | minutes | Same surfaces. |
| 4 | Route absent from map → none (A,B) | `test/json-ld-route-map.test.ts`: `GET /map-miss` → 200, no `application/ld+json`; `GET /about` still serves its captured block. Command: `bun test --isolate .claude/skills/dev-build-emdash/test/json-ld-route-map.test.ts`. Fails today: `SITE_GRAPH` emits on every page. Condition guard: a map-miss fallback to another route's blocks fails this test (recorded for implement: temporary edit `?? []` → `?? JSON_LD_BY_ROUTE["/about"]` turns the assertion red). | minutes | Layout emission logic. |
| 5 | No SITE_GRAPH / no first-found / extraction clean | `write-profile.test.ts` case: layout has neither `SITE_GRAPH` nor `[JSON_LD_GRAPH]`; src-only block (under `src/`, never in dist) appears nowhere in the generated layout (first-found selection removed); `ANALYTICS_HEAD`/`ANALYTICS_BODY`/`ANALYTICS_BANNER` literals contain no `ld+json`. Fails today on all three counts. | minutes | write-profile/extraction. |
| 6 | astro:transitions fix names version-migration; no "delete" advice | `convert-fit.test.ts` case: scratch layout adds `import { ClientRouter } from 'astro:transitions'` → one `REPLACED_FILE_EXTRA` whose `fix` contains "version-migration" and not "delete"; plus `../components/CartDrawer.astro` → second `REPLACED_FILE_EXTRA` whose `fix` also lacks "delete". Fails today: generic fix ends "or delete the import". | seconds | convert-fit fix text. |
| 7 | `.ts` under src/data → finding; `.json` → none | Same file: layout gets `../data/schema-builders` (new `src/data/schema-builders.ts`) and `../data/pages/home.json`; findings = exactly one `REPLACED_FILE_EXTRA` naming `schema-builders`, none naming `home.json`. Fails today: `isUnderDir` exempts both. | seconds | Exemption rule. |
| 8 | quickref + pattern header describe route map | Same file: `pattern-emdash-layout.astro` and `kit/quickref.md` contain no `SITE_GRAPH` (README line also updated). Fails today: both say SITE_GRAPH. | seconds | Doc text. |

Checked-condition cases: criteria 2/4/6 list their violation cases above (skip-in-extraction temporary edit, map-miss fallback temporary edit, delete-advice wording). No condition needs machinery beyond these tests.

## Intended-red evidence (plan.synthesis)

- `check crit67-replaced-file: 1 implementation/check-crit67-replaced-file-1793159870272-3144425.log` — criterion 6: fix text is `...or delete the import` (no `version-migration`); criterion 7: `../data/schema-builders` produced no finding (src/data exemption swallowed it).
- `check crit235-layout-map: 1 implementation/check-crit235-layout-map-1793159885286-3144766.log` — criteria 2/5/8: generated layout still carries `SITE_GRAPH` and the shared block was hoisted into `ANALYTICS_HEAD`; src-only marker was picked by `findJsonLdGraph`; pattern/quickref still name `SITE_GRAPH`.
- `check crit13-served-routes: 1 implementation/check-crit13-served-routes-1793159917830-3147305.log` — criterion 1/3: crawl-compare exit 1. Verified via `/tmp/jsonld-red-check.ts` probe: report issues are `json-ld` COMPARE_MISMATCH on `/`, `/about`, `/categories/widgets`, `/locations/north-town`, `/locations/south-ville`, `/products/widget-a` (the 404 BreadcrumbList was pasted onto every route).
- `check crit4-map-miss: 1 implementation/check-crit4-map-miss-1793160068565-3192415.log` — criterion 4: `GET /map-miss` is 200 and contains the AboutPage graph from the first-found paste.

Wording runs: first crit67 run used a wrong filter (file not matched) and a missing `node_modules`; both corrected (`bun install`, `./` prefix).

## Waves

Every unit is independent (disjoint paths, no shared fixture). One wave, three units — but tests commit first and U2/U3 land without ordering risk, so:

- **Wave 1**: U1 (layout pattern + kit fixture/docs), U2 (convert-fit), U3 (write-profile + helpers/tests commit).
  - Wait — serial-solo check: all three share no paths and no landed prerequisite. However U1's placeholder and U3's replacement string must match the D1 contract token-for-token; pinning it in the plan is the standing-design answer. They can share wave 1.
  - **U1** owns `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro`, `.claude/skills/dev-build-astro/kit/quickref.md`, `.claude/skills/dev-build-astro/kit/README.md`.
  - **U2** owns `.claude/skills/dev-build-emdash/scripts/lib/convert-fit.ts`.
  - **U3** owns `.claude/skills/dev-build-emdash/scripts/write-profile.ts`, `test/helpers/index.ts`, `test/helpers/content-fixture.ts`, `test/crawl-compare.test.ts`, `test/write-profile.test.ts`, `test/convert-fit.test.ts`, `test/json-ld-route-map.test.ts`. Shared test resource: the `fixture` scratch copy (cloned per test; helpers serialize nothing).

  Because U1/U2/U3 are disjoint, they run in one wave (≤3). Tests are committed on the leaf branch before product code (per-skill rule); U3's implementation lands after the red run.

## Doc checklist

- `.claude/skills/dev-build-astro/kit/quickref.md` — criterion 8 (route-map wording).
- `.claude/skills/dev-build-astro/kit/README.md` — §pattern-emdash-layout "SITE_GRAPH" paste wording.
- `.claude/skills/dev-build-astro/kit/emdash/pattern-emdash-layout.astro` — header comment (criterion 8).
- Human docs: none affected.
- `libraries/emdash-runtime-guide.md` — checked, no change needed (no SITE_GRAPH reference).

## Open limitation (preserved)

A route's JSON-LD is frozen at conversion time; CMS edits and CMS-created routes carry none (standing dissent noted in design). Route-map captures only `staticDistDir` `.html` at convert time.
