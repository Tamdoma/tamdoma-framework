# Sub-brief 2: shared chrome-copy 404, hero share tags, licence paths (U2)

## 1. Goal

Implement plan decisions D4 (one shared `packageNotFoundSource` builder
feeding `renderSitePackage` and `checkPackagePagesRender`), D3's render
half (nav from `loaded.chrome` only — derived-nav and `"Menu"` fallbacks
removed), D6 (`og:type`/`og:site_name` on every page, `og:image` from the
page's first hero photo) and D7 (licence copies at `licence_path`, dedupe,
validator refusals). Product code only; the criterion tests are already
committed red.

## 2. Numbered acceptance criteria

1. `sig-c3` passes: the emitted `404.html` carries
   `chrome.json` `not_found` — `<title>` = `heading` + ` | <business>`,
   `meta description` = `body`, body text = `body`, exactly one link to
   `/` labelled the literal `return_link`, `noindex`, no canonical; two
   sites with different copy produce different 404s.
2. `sig-c3-literal` passes: `return_link` = `[Go home](https://evil.example)`
   renders as the literal anchor label with no `href="https://evil.example"`;
   body `**bold**`/`` `code` ``/`[link]` characters render as literal text.
3. `sig-c3-save-check` passes: a staged `not_found.heading` of
   `{{page.title}}` makes `check-site-design.ts` exit 1 naming a
   `SITE_PACKAGE_RENDER` violation on `/404` (proving the check renders
   the shared chrome-copy 404 source); a clean staged site exits 0.
4. `sig-c5` non-slug assertions pass: `og:type website` and
   `og:site_name <business>` on every rendered page incl. the 404; the
   favicon `og:image` line is gone; a page with a non-decorative hero
   emits `og:image` = `siteUrl + <that photo's emitted href>` plus
   `og:image:width`/`height`/`alt`; a decorative hero omits `og:image:alt`;
   pages without a hero emit no `og:image` at all. NOTE: in your worktree
   the photo filenames are still basename-hashed (slug naming is U1's
   surface), so the two `og:image` regex assertions that name the slug
   stay red in your tree — paste that result and continue; A re-runs it
   after the lane merge.
5. `sig-c5-alt` passes: decorative hero emits `og:image` with no
   `og:image:alt`.
6. `sig-c6` passes: each declared `licence_path` file is copied to
   `dist/assets/<licence_path>`, `06-images/preview/<licence_path>` and
   `07-build/preview/<licence_path>`; two families sharing one
   `licence_path` ship it once at that path.
7. `sig-c6-missing` / `sig-c6-refuse-outside` / `sig-c6-refuse-collision`
   pass: a missing licence file halts the render naming the path; a
   `licence_path` outside `fonts/` or equal to a copied font file's
   output path makes `check-site-design.ts` exit 1 naming `licence_path`.
8. `site-package-render.test.ts` keeps passing (its existing cases
   unchanged).

## 3. Read-first list

- `/home/ivan/.pi/agent/skills/implement-issue/ponytail.md`
- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts` —
  `packageHead` (~line 269, favicon `og:image` today), `packageNav` +
  `sectionRoots` derived-nav branch (~409–431), the two
  `?? "Menu"` fallbacks (~577, ~809), the hardcoded 404 `PageSource` in
  `renderSitePackage` (~673–683) and its twin in
  `checkPackagePagesRender` (~826–829), `copyPackageFonts` (licence →
  `fonts/<basename>` today), `PageSource`, `PlacedPhoto`, `photoImg` /
  `heroFigures` (how photos carry `page`, `href`, `alt`, `decorative`,
  dims).
- `.claude/skills/_shared/libraries/site-design.ts` — `parseFont` (~268),
  `parseSitePackage` (~320), `SitePackageFont` (`licence`, `licence_path`,
  `files`), `FONT_FACE_NAME` decode.
- `.claude/skills/_shared/libraries/chrome-copy.ts` — `ChromeJson`
  (`nav_routes`, `nav_labels`, `menu_label`, `not_found`).
- `.claude/skills/dev-render-satellite/renderers/1.11.3/render.js` —
  pooled `render404` mapping the package path mirrors
  (title=heading|business, meta=body, body=`body` + `[return_link](/)`).
- `.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts`
  — exact assertions (read-only).
- `.claude/skills/dev-render-satellite/test/site-package-render.test.ts`
  — existing cases to keep green (read-only).

## 4. Change list and needed interfaces

Owned paths (edit nothing else):

- `.claude/skills/dev-render-satellite/scripts/site-package-render.ts`
- `.claude/skills/_shared/libraries/site-design.ts`

Interfaces (from plan.md, binding):

- `packageNotFoundSource(loaded: SiteInputs): PageSource` — **exported**;
  `title = loaded.chrome.not_found.heading`, `metaDescription =
  not_found.body`, `pageKind "not_found"`, `depth 0`, `parentUrlPath
  null`, `noindex: true`, `schemaGraph: []`, `bodyMarkdown =
  mdLiteral(body) + "\n\n[" + mdLiteral(return_link) + "](/)"`.
- `mdLiteral(text: string): string` — internal; backslash-escape every
  ASCII punctuation char and collapse runs of 2+ spaces at line ends to
  one (kills hard breaks). markdown-it is `html:false, linkify:false`, so
  escaped copy emits as plain text and exactly one real link survives —
  the `](/)` anchor.
- `packageHead(ctx, source, assets, pagePhotos: PlacedPhoto[])` — gains
  the per-page photo param (caller filters `photo.page ===
  source.urlPath`, preserving photos.json order).
- `parseFont(value, field, fontFiles: {basename: string}[])` —
  `parseSitePackage` collects basenames from the raw `fonts[]` array
  first, then passes them in.

Changes:

- 404: build `packageNotFoundSource` + `mdLiteral`; call it from both
  `renderSitePackage` and `checkPackagePagesRender`, deleting both
  hardcoded `PageSource` literals.
- Nav: `packageNav` drops the `sectionRoots` derived branch — nav is
  always `loaded.chrome.nav_routes` + `nav_labels`; both `??
  "Menu"` sites read `loaded.chrome.menu_label`; drop the
  `sectionRoots` import. In your checkout `SiteInputs.chrome` is still
  typed optional (the non-optional change lands in U1's commit first):
  write the non-optional access `loaded.chrome.<field>` — the runtime
  invariant holds (fixtures and real sites carry chrome.json, and U1's
  loader makes it mandatory before this code runs) — do not add a
  fallback.
- Share tags: in `packageHead` remove the favicon `og:image` line; emit
  `og:type website` + `og:site_name` (escAttr) on every page; when
  `pagePhotos[0]` is the page's first hero-image/hero-background photo
  emit `og:image` = `siteUrl + photo.href`, `og:image:width`/`height`
  from its intrinsic dims, `og:image:alt` only when `decorative ===
  false`. Filter is hero placements only, first by photos.json order.
- Licences: `copyPackageFonts` copies each `licence` file to
  `outDir + licence_path` (mkdir parents; dedupe identical paths so a
  shared licence writes once) for dist and both preview copies.
- Validator: `parseFont` refuses `licence_path` values that are not a
  normalized `fonts/`-relative path (absolute, `..` escapes, backslash
  separators → refuse naming `fonts[i].licence_path`) or whose normalized
  path equals `fonts/<basename>` of any declared font file.
- `checkPackagePagesRender` 404: replace its hardcoded source with
  `packageNotFoundSource(loaded)`.

Chunks that must land first: none. Shared test resource: none. Units
sharing this wave: U1 owns `templates/styles.ts` and
`scripts/site-dist.ts` — disjoint.

## 5. Do-not, reasons and exceptions

- Do not edit any test file, fixture or `renderers/<v>/` bundle: tests
  are A's surface; frozen bundles are regenerated by U3's freeze, never
  hand-edited.
- Do not touch `site-dist.ts`, `styles.ts`, `render-sites.ts`, `SKILL.md`
  — owned by other units.
- Do not keep or re-add a `Menu`/derived-nav/`chrome === undefined`
  fallback: D3 makes the loader halt before your code sees a missing
  chrome; a fallback would be dead code masking the contract.
- Do not interpolate `not_found` copy into `bodyMarkdown` unescaped —
  `mdLiteral` exists because escaped markdown is the criterion.
- Do not rename photo files (U1's surface); your `og:image` reads
  `photo.href` as given.
- Do not emit `og:image` from a non-hero placement or from another page's
  photo; no favicon or default-image fallback.
- A red criterion test after your code is correct is a mismatch with the
  failing output pasted, not a test edit. The two slug-named `og:image`
  regex assertions in `sig-c5`/`sig-c5-alt` stay red in your tree pending
  U1 — that is expected, not a mismatch. `sig-c1`, `sig-c2`, `sig-c4`
  stay red (U1's criteria).
- Reasons restated: test/bundle edits forbidden (A's surface, U3
  regenerates), other units' paths forbidden (disjoint ownership),
  fallbacks forbidden (D3/D6 contracts), unescaped interpolation
  forbidden (the literal-text criterion exists for exactly that bug).

## 6. Ordered steps

Advisory size: ~2 files, under 16 turns.

1. `site-package-render.ts` — `mdLiteral` + `packageNotFoundSource`;
   swap both hardcoded 404s (criteria 1–3).
2. `site-package-render.ts` — `packageNav` chrome-only + `menu_label`;
   drop `sectionRoots` (criterion: `{{page.title}}` save-check leg and
   existing tests).
3. `site-package-render.ts` — `packageHead` signature + share tags;
   thread `pagePhotos` from `renderPackagePage` (criteria 4–5).
4. `site-package-render.ts` — `copyPackageFonts` licence_path copies +
   dedupe (criterion 6).
5. `site-design.ts` — `parseFont` sibling-aware rule; `parseSitePackage`
   basename collection (criterion 7).
6. Run the commands in section 7; iterate until the named legs pass.

## 7. Commands

Install deps first, once:

```sh
flock "$(git rev-parse --git-path akrogon-install.lock)" sh -c 'bun install --frozen-lockfile --backend=copyfile'
```

Targeted tests (run from the worktree root; `bun test` paths need `./`):

```sh
akrogon run-check --name u2-sig3 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts -t "sig-c3"
akrogon run-check --name u2-sig5 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts -t "sig-c5"
akrogon run-check --name u2-sig6 -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/package-output-signatures.test.ts -t "sig-c6"
akrogon run-check --name u2-pkg -- bun test --timeout=120000 ./.claude/skills/dev-render-satellite/test/site-package-render.test.ts
```

Expected: sig-c3 legs green; sig-c5 green except the two slug-named
`og:image` regex assertions (U1 pending) — paste that failure as
expected-red; sig-c6 all legs green; `site-package-render.test.ts` green.

## 8. Done-when, evidence and report

All criteria in section 2 pass (with the noted sig-c5 slug-regex
exception documented). Paste `check <label>: <exit> <path>` lines.
Commit only your two owned files with a conventional message; no
`Test-Change:` trailer needed (no test file touched). Return the commit
ID and:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
