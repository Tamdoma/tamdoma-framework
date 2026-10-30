# Plan: package-output-signatures

One frozen renderer version (next after 1.13.2) carrying six output-signature
changes for package sites: no renderer banner comments in the emitted
stylesheet, chrome.json as a required package input, a chrome-copy 404 from
one shared source, slug-named photo assets, hero-based `og:image` share tags,
and per-`licence_path` font licence copies.

## Read-first

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` — `loadSiteInputs`
  (chrome optional today), `loadPhotos`, `copyPhotosToAssets` (basename naming).
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` —
  `packageHead` (`og:image` = favicon today), `packageNav` + two
  `menu_label ?? "Menu"` reads, hardcoded 404 in `renderSitePackage` and
  `checkPackagePagesRender`, `copyPackageFonts` (licence → `fonts/<basename>`).
- `.claude/skills/dev-render-satellite/templates/styles.ts` —
  `packageStylesheetLines` carries four renderer banner comments.
- `.claude/skills/_shared/libraries/site-design.ts` — `parseFont`,
  `parseSitePackage`, `validateSitePackage`, `FONT_FACE_NAME` decode.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `ChromeJson.not_found`
  `{heading, body, return_link}`; `parseChromeJson` under `{kind:'routes'}`.
- `.claude/skills/dev-render-satellite/scripts/render-sites.ts` —
  `RENDERER_VERSION = "1.13.2"`, `versionDirFor`.
- `.claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` — freezes
  `renderers/<version>/` and records `test/fixtures/renderer-expectations/<v>.json`.
- `.claude/skills/dev-render-satellite/renderers/1.11.3/render.js` — pooled
  `render404` mapping (title=heading, meta=body, body=body+`[return_link](/)`)
  the package path keeps.
- `.claude/skills/dev-render-satellite/test/` — `package-freeze.test.ts`
  (recordless leg), `site-dist-frontmatter.test.ts` (`makeSite`),
  `site-dist-client-link.test.ts` (`makeSiteRoot`), `site-dist-photos.test.ts`
  (basename assertions), `fixture-ctx.ts` (`seedChain`/`canChrome` helpers),
  `record-expectations.ts` (package mode = homepage-chain seed + packages).
- `.claude/skills/_shared/scripts/check-site-design.ts` — the save check CLI.
- `.claude/workspaces/seo/satellite-network/test/fixture-network/homepage-chain/`
  — `seed/sites/<id>/04-content/chrome.json` (already present, both sites),
  `site-packages/<id>/` committed packages.
- `learnings/history/2026-09-13-bun-test-path-needs-dot-slash.md` — `bun test`
  path args need a `./` prefix or they filter to zero tests green.
- `learnings/history/2026-09-29-new-kind-frozen-mirror-sync.md` — frozen
  bundles read mirrored asset files; `record-expectations` reproduces every
  shipped version on current fixtures.

## Decisions

- **D1. Version = 1.13.3.** `RENDERER_VERSION` bumps to `"1.13.3"` and
  `freeze-renderer.ts` freezes `renderers/1.13.3/` plus
  `test/fixtures/renderer-expectations/1.13.3.json`. `package-desktop-nav`
  and `local-qa-answer-attribution` also cut a version after 1.13.2 (the
  latter already holds 1.13.3 unmerged in its worktree): whichever merges
  later re-freezes at the next free number including the other's changes.
  If a rebase finds 1.13.3 taken, this leaf bumps to the next free number
  before freezing; the plan refers to the new version as `<V>`.

- **D2. Banner comments removed.** `packageStylesheetLines` drops all four
  renderer `/* ... */` lines (fonts intro, generated block, component rules,
  package stylesheet). The package stylesheet stays appended verbatim — its
  own comments included — last, so model rules still win by source order.

- **D3. chrome.json required in `loadSiteInputs`.** The `existsSync` branch
  is gone: `loadSiteInputs` calls `readJsonFile(chromePath, siteId,
  "INPUT_MISSING")` unconditionally, producing
  `INPUT_MISSING: required input missing: <siteRoot>/04-content/chrome.json`
  before any dist write. `SiteInputs.chrome` becomes `chrome: ChromeJson`
  (non-optional). This module bundles into the new frozen version only;
  every already-frozen `renderers/<v>/render.js` keeps its own inlined copy,
  so sites pinned below `<V>` are unaffected.
  Callers audited: `renderSitePackage`, `checkPackagePagesRender`
  (`site-package-render.ts`), `site-dist-frontmatter.test.ts`,
  `design-satellite-homepage/test/design-prep.test.ts` (fixture writes
  chrome.json). Tests without chrome.json (the two `makeSite*` helpers)
  gain a canned file in the test commit — the design's named gap.
  `packageNav`'s derived-nav branch and the two `?? "Menu"` fallbacks go:
  nav is always `loaded.chrome.nav_routes` + `nav_labels`, label is always
  `loaded.chrome.menu_label` (parse guarantees both present under
  `{kind:'routes'}`). `sectionRoots` import drops with the dead branch.

- **D4. One shared 404 source.** `packageNotFoundSource(loaded)` in
  `site-package-render.ts` returns the `PageSource` for `/404`:
  `title = chrome.not_found.heading`,
  `metaDescription = chrome.not_found.body`,
  `pageKind "not_found"`, `noindex: true`, `schemaGraph: []`, and
  `bodyMarkdown = mdLiteral(body) + "\n\n[" + mdLiteral(return_link) + "](/)"`.
  Both `renderSitePackage` and `checkPackagePagesRender` call it — one
  builder, so the dist 404 and the save-check page cannot drift.
  `mdLiteral` escapes every ASCII punctuation char with `\` and collapses
  runs of 2+ spaces at line ends to one: markdown-it (`html:false`,
  `linkify:false`) then emits the copy as plain text and emits exactly one
  real link — the `](/)` anchor whose visible label is the literal
  `return_link` text. Existing `noindex`-on-kind and canonical-skip head
  logic stays.
  Title: `<title>` keeps the standard ` | <business>` suffix like every
  page (pooled 404 did the same); the 404's title *text* is `heading`.

- **D5. Slug-named photos.** `loadPhotos` returns an added `slug:
  entry.page` field; `copyPhotosToAssets` names the source copy
  `<slug>.<hash16>.<ext>` and derivatives `<slug>-<w>w.<hash16>.webp`.
  Two photos of one page differ only by hash (design's open question):
  nothing keys on emitted basename — every consumer reads `PlacedPhoto.href`
  and `srcset` (photoImg, section backgrounds, audit source-file reads use
  `photos.json` entries, not dist names), so shared basenames are safe; a
  true byte-identical duplicate writes the same name twice, a harmless
  self-overwrite. Home page photos get the home page's slug (e.g. `home`).

- **D6. Share tags in `packageHead`.** Every page emits `og:type website`
  and `og:site_name <businessName>` (escAttr'd). The fixed favicon `og:image`
  line is removed. `renderPackagePage` passes this page's placed photos to
  `packageHead`; `og:image` = `siteUrl + first hero-image/hero-background
  photo.href` (photos.json order, filtered to `photo.page ===
  source.urlPath`), plus `og:image:width`/`og:image:height` from the photo's
  intrinsic dims and `og:image:alt` = `photo.alt` only when
  `photo.decorative === false`. No hero → no `og:image` at all. Dist-only
  (preview and save-check renders carry no photos).

- **D7. Licences at `<out>/` + `licence_path`.** `copyPackageFonts` copies
  each declared licence to `outDir + licence_path` (`assets/fonts/...` in
  dist, `preview/fonts/...` in both preview copies), mkdir-ing parents and
  deduping identical `licence_path` values so a shared licence lands once.
  `parseFont` gains the licence rule (design's second correction): it
  refuses a `licence_path` that is outside `fonts/` (non-normalized or
  escaping via `..`, absolute, backslash-separated) or whose normalized
  output path equals any declared font file's `fonts/<basename>` —
  `parseFont` receives a context of every font file basename declared in
  the raw `fonts[]` array so the refusal fires at manifest parse, naming
  `fonts[i].licence_path`. Known layouts pass: `fonts/OFL.txt` (fixtures),
  `fonts/<family>/LICENSE` (fetch-font).

- **D8. Test-support edits (test commit, with `Test-Change` trailers).**
  `package-freeze.test.ts`: the recordless leg drops only its
  `rmSync(chrome.json)` — the seed already ships a valid one.
  `site-dist-frontmatter.test.ts` `makeSite` and
  `site-dist-client-link.test.ts` `makeSiteRoot` gain a canned
  `04-content/chrome.json` (`site_id` = siteId, `nav_routes: ["/",
  "/contact"]`, matching `nav_labels`, `menu_label`, `not_found`,
  `footer_line`) so each keeps its intent.
  `site-dist-photos.test.ts` basename assertions switch from source
  basenames to page slugs (`hero.<h>.webp` → `home.<h>.webp` where the
  photo's page slug is `home`, `drain.jpg` → `<other page's slug>.jpg`,
  `wall.webp` → `<other slug>.webp`, `probe` → `home`, `small/stub/inline/hero`
  → their pages' slugs), citing criterion 4.
  `homepage-chain/site-packages/site-1/site.css` gains one `/* ... */`
  comment of its own so criterion 1's "package comment verbatim" leg has a
  real comment to check (declared-file change lands in this leaf and
  legitimately re-hashes package expectations for `<V>` — the recorded
  `<V>` hash absorbs it; older versions' expectation files record
  `dist_tree_hash` for their own bundles which also render this package, so
  see caveat below).

  **Caveat on the site.css fixture edit:** editing the committed site-1
  package changes the package bytes every pinned/frozen render of it
  reproduces — `test:renderer-expectations` records `dist_tree_hash` per
  version over the same fixture package. An edit to `site.css` would
  invalidate recorded expectations for 1.12.x–1.13.x. So the package
  comment is added only in the *staged copy* inside the new test (the test
  appends `/* fixture comment */` after `cpSync`), never to the committed
  fixture package. Recorded expectations stay byte-pinned. (Corrects the
  naive D8 draft; D8 final: no committed fixture-package edit.)

- **D9. Wave layout = 3 units, wave order 1→2.** Two product units with
  disjoint owned paths share wave 1; the freeze unit depends on both and
  sits alone in wave 2. Run is delegated with one wave of 2 + one of 1
  (not serial-solo: wave 1 has 2 units).
  - U1 (banner + chrome-required + photo slugs): `templates/styles.ts`,
    `scripts/site-dist.ts`.
  - U2 (shared 404 + share tags + licences + nav fallback removal):
    `scripts/site-package-render.ts`, `_shared/libraries/site-design.ts`.
  - U3 (version + freeze + doc): `scripts/render-sites.ts`
    (`RENDERER_VERSION`), `renderers/<V>/`, `test/fixtures/
    renderer-expectations/<V>.json`, `SKILL.md`. Runs after U1+U2 land.
  No shared test resource: all three use temp-dir fixtures; U1 and U2 are
  proven by the one new test file, which is committed before product code
  and read-only for workers.

- **D10. New criterion test file** `test/package-output-signatures.test.ts`
  staging homepage-chain `site-1`/`site-2` (seedChain + `copyTree` package)
  in temp roots — same pattern as `site-package-render.test.ts` — rendering
  via `renderSiteDist`/`renderSites` dev_source and spawning
  `check-site-design.ts`. Names are `sig-*` prefixed for `-t` filters.

## Interfaces

- `SiteInputs.chrome: ChromeJson` (was `ChromeJson | undefined`).
- `loadPhotos` row gains `slug: string`; `PlacedPhoto` keeps `slug` through
  `copyPhotosToAssets` (extra field, no consumer reads it).
- `packageNotFoundSource(loaded: SiteInputs): PageSource` — exported for
  the shared build/save-check 404.
- `mdLiteral(text: string): string` — internal; backslash-escapes ASCII
  punctuation and collapses hard-break whitespace.
- `packageHead(ctx, source, assets, pagePhotos: PlacedPhoto[])` — gains the
  per-page photo parameter.
- `parseFont(value, field, fontFiles: {basename:string}[])` —
  sibling-aware licence-path rule; `parseSitePackage` collects basenames
  from the raw `fonts[]` first.
- `copyPackageFonts` — licences to `outDir/licence_path` (deduped); font
  files stay `outDir/fonts/<basename>`.

## Done-criteria → tests and proof commands

Runner for every leg: `bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts [-t <name>]` via `akrogon run-check`, plus the named non-bun checks for C6/C7. `akrogon run-check --name <label> -- <cmd>`.

### C1 — no banner comments, no "satellite", package comment verbatim

Test `sig-c1-stylesheet`: render site-1 through source at `RENDERER_VERSION`;
read `dist/assets/site.*.css`; assert none of the four banner strings and no
case-insensitive `satellite` appear; assert the appended fixture comment
(string staged by the test) appears verbatim.
- Proof: `run-check sig-c1 -- bun test ... -t "sig-c1"` — boundary: emitted
  dist css; before: banners present; catches: renderer comments reaching
  deployed css. Size: seconds→minutes (fixture seed). Rerun: on any
  styles.ts / package render change.
- Conditions → cases: "none of four banners" (D2, red: banners present today
  — natural red); "package stylesheet verbatim" (D2, same run — natural red:
  banner lines still interleave); "no renderer 'satellite' text" (D2,
  natural red: banner `'satellite design tokens'` line contains it).

### C2 — chrome.json required; pinned old versions unaffected

Test `sig-c2-required-chrome`: (a) site-1 with `chrome.json` removed →
  `renderSiteDist` halts `SiteRenderHalt` code `INPUT_MISSING`, message
  contains `04-content/chrome.json`; pre-seed `07-build/dist/` with a
  marker file → after the halt the marker still exists (no dist written or
  removed). (b) chain site-1 pinned `1.13.2` via `writeBuildRecord` with
  `chrome.json` removed → `renderSites` dev_source renders green through
  the frozen bundle; `dist/index.html` exists.
- Proof: `run-check sig-c2 -- bun test ... -t "sig-c2"`. Size: minutes.
- Conditions → cases: "halt names the file" (D3, natural red: today it
  renders green without chrome); "no dist written or removed" (D3,
  deliberate-break B1 shown red below); "pinned 1.13.1/1.13.2 renders
  without chrome" (natural red today: 1.13.2 render.js exists and would
  pass — pinned leg green pre-implementation is expected and kept as the
  regression leg; the red evidence below records leg (a) red, leg (b) green).

### C3 — 404 from chrome `not_found`, literal text, shared with save check

Test `sig-c3-chrome-404`: render sites 1+2 after mutating site-2's
`chrome.json` `not_found` to distinct copy → `404.html` per site carries
`<title>` containing `esc(heading)`, `meta name="description"` = escAttr'd
`body`, body contains `body` text and exactly one `<a href="/">` whose
label is the literal `return_link`, `noindex`, no `rel="canonical"`,
no `application/ld+json`; site-1 and site-2 404s differ.
Test `sig-c3-literal-copy`: site with `return_link` = `[Home](https://x.example)` →
exactly one `href="/"` anchor labelled that literal text; `body` containing
`**bold**` renders literally (no `<strong>`).
Test `sig-c3-save-check`: stage site-1 with `not_found.heading` =
`{{page.title}}` → `checkPackagePagesRender` (spawn `check-site-design.ts`)
returns a `SITE_PACKAGE_RENDER` violation naming `/404` — observable only
because the check renders the shared chrome-copy 404 source (hardcoded
"Page not found" can't carry `{{page.title}}` into the title); and a clean
staged site-1 exits 0.
- Proof: `run-check sig-c3 -- bun test ... -t "sig-c3"` — boundary: emitted
  `404.html` + save-check exit/violations. Size: minutes.
- Conditions → cases: "title/meta/body/link/noindex/no-canonical/empty-graph"
  (D4, natural red: today hardcoded English); "two sites differ" (natural
  red: same bytes today); "literal text — no Markdown markup" (D4,
  deliberate-break B2: naive unescaped interpolation shown red below);
  "one 404 source serves both" (D4, `sig-c3-save-check` discriminator —
  natural red today: check's 404 has no `{{page.title}}` heading to feed).

### C4 — slug-named photo source + derivative files; every URL resolves

`site-dist-photos.test.ts` (updated assertions, D8) — all emitted asset
names are `<slug>.<hash16>.<ext>` / `<slug>-<w>w.<hash16>.webp` for the
photo's page slug incl. `home`, and the asserted `src`/`srcset`/section
background URLs appear as emitted files.
New `sig-c4-slug-assets` (cheap, no photo fixtures needed beyond header
bytes): a page with a hero photo emits `home.<h>.webp` (page slug `home`),
and every `src`/`srcset` URL on the page resolves to a real file in
`dist/assets/`.
- Proof: `run-check sig-c4 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/site-dist-photos.test.ts` and `run-check sig-c4b -- bun test ... -t "sig-c4"`. Size: minutes (fixture build).
- Conditions → cases: "every photo file named from page slug" (D5, natural
  red: basenames today); "home page included" (D5, home-slug leg, natural
  red); "every emitted URL resolves to an emitted file" (D5, same runs —
  derivative names are part of the naming surface, covered by the
  srcset assertions; a violation would mean a referenced name never
  written — traced: `copyPhotosToAssets` writes each file immediately
  before producing its href, so the only reachable break is wrong *name*,
  which the assertions cover).

### C5 — hero `og:image` + type/site_name, no favicon fallback

Test `sig-c5-share-tags`: site-1 staged with photos — `home` hero-image
(non-decorative, known dims) + inline on another page → home `index.html`
carries `og:image` = `siteUrl + hero href` (asserts the emitted slug-named
asset), `og:image:width`/`height` = photo dims, `og:image:alt` = alt text;
the inline-only page carries no `og:image` and no `favicon.png` in any
`og:`/`twitter:` tag; a third leg's hero on another page leaves a
hero-less page clean; every rendered page incl. 404 carries
`og:type website` + `og:site_name` = persona business name.
- Proof: `run-check sig-c5 -- bun test ... -t "sig-c5"`. Size: minutes.
- Conditions → cases: "first hero of THIS page only" (D6, deliberate-break
  B3: pick-first-photo-anywhere shown red below); "non-decorative only for
  alt" (D6, B4: decorative alt leaked shown red below); "no og:image
  without a hero" (natural red today: favicon og:image always emitted);
  "og:type + og:site_name every page" (natural red: absent today).

### C6 — licences at licence_path, deduped, validator refusals

Test `sig-c6-licences`: staged site-1 package edited to two font families
(`fonts/<fam>/LICENSE` + `fonts/OFL.txt` paths) → `renderSiteDist` +
`prepareSiteDist` emit both licence files at
`dist/assets/<licence_path>`, `06-images/preview/<licence_path>`,
`07-build/preview/<licence_path>`; a second staged manifest sharing one
`licence_path` ships it once.
Test `sig-c6-licence-refusals`: `bun check-site-design.ts <siteRoot>` on
manifests with `licence_path` = `assets/evil.txt` (outside fonts/) and
`licence_path` = `fonts/inter-latin-400-normal.woff2` (font output path) →
exit 1, output names `licence_path` field for each; staged valid package
exits 0.
- Proof: `run-check sig-c6 -- bun test ... -t "sig-c6"` (boundary: dist +
  preview file trees; catches: the overwrite bug and missing-file halts).
  Size: minutes.
- Conditions → cases: "each declared licence at its package-relative path"
  (D7, natural red: basename collision — both licences today land on
  `fonts/LICENSE`/`fonts/OFL.txt` basename → one lost); "shared path ships
  once" (D7, deliberate-break B5: naive per-family copy overwriting —
  shown red below); "validator refuses outside fonts/ or font-file path,
  naming the field" (D7, natural red: no rule today); "every save and
  render" — traced: `parseSitePackage` runs inside `validateSitePackage`
  (check) and `renderSitePackage` (build), one rule covers both surfaces.

### C7 — frozen `<V>` + expectations; earlier frozen dirs byte-identical

- `run-check sig-c7-freeze -- bun .claude/skills/dev-render-satellite/scripts/freeze-renderer.ts` →
  prints `froze renderer <V>`; `renderers/<V>/{render.js,closure.json,
  runtimes.json}` + `test/fixtures/renderer-expectations/<V>.json` exist.
- `run-check sig-c7-older -- sh -c 'git status --porcelain -- .claude/skills/dev-render-satellite/renderers/ | grep -v "renderers/<V>" ; test -z "$(git diff --name-only -- .claude/skills/dev-render-satellite/renderers/ | grep -v \"<V>\")"'` —
  no earlier frozen dir modified vs committed bytes.
- `run-check sig-c7-expect -- bun .claude/skills/dev-render-satellite/test/record-expectations.ts` —
  every shipped version reproduces its recorded expectations (includes the
  `<V>` dir matching closure).
- Boundary: frozen dir contents vs git. Catches: hand-edited bundle or
  stale older versions. Size: minutes–unknown (expectations re-render
  every version; restart boundary: rerun whole command — it's read-only
  verification). Rerun: after any renderer change or on merge re-freeze.

### Condition-trace summary (checked before writing tests)

- C2 "no dist written or removed" — D3 can break it if the chrome read
  moved after `rmSync(distDir)`. Case: marker-file assertion in
  `sig-c2-required-chrome`. Shown red (B1).
- C3 "literal text" — D4's builder is the only place that can break it;
  case `sig-c3-literal-copy` fails on unescaped interpolation (B2).
- C5 "alt only when non-decorative" — D6's alt emit; case: decorative
  hero → no `og:image:alt` (B4 edit leaks it → red).
- C6 "shared path ships once" — traced untestable: byte-identical
  overwrite is indistinguishable; a real violation changes the emitted
  path, which the asserted destinations fail (see B5 note below).

## Deliberate-break evidence (temporary edits, reverted; full outputs in logs)

Recorded beside the criteria above; run during planning on the current
source, each shown red:

- **B1** (C2 no-dist-touched): `loadSiteInputs` temporarily halts after
  `rmSync(dist)` — `sig-c2` fails on the preserved-dist leg.
- **B2** (C3 literal text): current hardcoded 404 body temporarily
  interpolates the unescaped copy `not_found.body + "\n\n[" +
  not_found.return_link + "](/)"` — `sig-c3-literal` fails on the
  `href="https://evil.example"` assertion (poison link rendered).
- **B3** (C5 this-page-hero selection): `packageHead` temporarily takes
  `photos[0]` unfiltered — `sig-c5` fails on the slug-named og:image
  assertion.
- **B4** (C5 alt gating): `packageHead` temporarily emits `og:image:alt`
  unconditionally — `sig-c5-alt` fails on the decorative leg.
- **B5** (C6 shared licence once): **dropped as untestable.** Naive
  per-family copy without dedupe writes identical bytes to the same
  path, so no observable difference exists; a real violation requires a
  different emitted path, which the asserted `licence_path` destinations
  already fail. The shared-404 single-producer condition is likewise
  enforced by construction (D4: one exported `packageNotFoundSource()`)
  and verified by diff review, not runtime.

All B-edits are reverted before the test commit; the test commit itself
must be red on criteria 1–6 (C1: banners; C2 leg-a: chrome optional;
C3: hardcoded 404; C4: basenames; C5: favicon og:image; C6: basename
licence collision + no licence_path rule). C7's freeze/expectation runs
execute at implementation, not planning.

## Doc surface

- `.claude/skills/dev-render-satellite/SKILL.md` — update the
  `chrome.json`-fallback sentence (→ required input on `<V>`; fallback only
  on frozen pooled versions) and the licence-location sentence (→ licence
  files at their package-relative `licence_path` under each output root).
- No other agent or human doc affected: the changed contracts live only in
  this skill's doc (grepped: chrome-fallback wording exists nowhere else).

## Blockers / open notes

- None blocking. No `env_names`; `akrogon status` shows no `Missing:` lines.
- Version sequencing note (D1): re-freeze at next free number if a sibling
  renderer leaf merges first.
- `design.md` vs `brief.md`: consistent; Q3/freshness lines belong to
  `package-chrome-freshness` and are excluded here by the design.

## Red-run records (filled during this pass)

All runs executed; logs under `implementation/check-*` in this leaf
folder. `bun test` paths take a `./` prefix.

```
NEW TEST FILE — run-check sig-tests-red5 — exit 1
  13 tests: 12 fail / 1 pass (sig-c2-pinned green = frozen 1.13.x
  renders without chrome.json, correct regression leg). Natural reds:
  sig-c1 banners verbatim present; sig-c2-required no halt; sig-c3*
  hardcoded 404 (title "Page not found", markdown rendered, save-check
  exits 0); sig-c4 basename assets; sig-c5/c5-alt og:image still
  favicon, no og:type/og:site_name; sig-c6* licences absent, no
  licence_path validation.
UPDATED TEST — run-check sig-photos-red — exit 1
  site-dist-photos.test.ts: all 4 new slug-name assertions fail
  (emitted files still basename); prepare-mode test green (pinned).
DELIBERATE BREAKS (temporary source edits, each reverted after run)
  run-check sig-b1-break2 — exit 1: rmSync(dist) placed before the
    chrome halt → sig-c2-required fails on the preserved-dist
    assertion (keep-marker.txt deleted).
  run-check sig-b2-break3 — exit 1: unescaped
    `nf.body + "\n\n[" + nf.return_link + "](/)"` interpolation →
    sig-c3-literal fails on `href="https://evil.example"` (poison link
    rendered into the emitted 404).
  run-check sig-b34-break — exit 1: naive `photos[0]` og:image +
    unconditional og:image:alt → sig-c5 fails (slug-named og:image
    absent), sig-c5-alt fails on og:image:alt for a decorative hero.
TEST-COMMIT STATE: test files committed at 03aff74df9 (rebased to 38960c9dd5) red as listed
  above; product code untouched.
```

## Implementation notes

- 2026-10-29 — D1 applied at merge: origin/main at `8c89b42d01` already ships package-desktop-nav as 1.13.4. This leaf freezes the combined source as **1.13.5**, leaving shipped 1.13.4 byte-identical to origin/main.

- 2026-11-05 — D1 applied at implement: the rebase onto origin/main found
  `local-qa-answer-attribution` merged at renderer 1.13.3
  (`RENDERER_VERSION = "1.13.3"`, `renderers/1.13.3/` shipped). `<V>`
  resolves to **1.13.4**. The sig-c2 pinned leg stays on 1.13.1/1.13.2
  (frozen 1.13.3 also lacks required-chrome; the two pinned versions
  cover the regression).
