# Brief U2: sitemap verifier — shared projection + non-blocking form verdicts

Worktree: `/home/ivan/Work/infra/tamdoma/framework/issues/worktrees/verifier-function-repairs-u2`
Plan: `issues/open/verifier-boundaries/verifier-function-repairs/plan.md` decisions D1 (consume), D2 (validate record), D4. Plan wave 2, unit U2. Issue #166.2. Depends on U1's `file-route` module already landed on the lane — if it is absent, return a mismatch immediately.

## 1. Goal

`verify-sitemap.js` projects every built HTML file to its deployed URL through the shared `file-route` module (both directory and file build formats), while `SITEMAP_UNNECESSARILY_SPLIT` and `SITEMAP_MULTIPLE_ARTIFACTS` (flat-file exclusivity) stop blocking and stay printed findings. Route coverage, URL consistency, origin-record integrity and head-tag checks keep blocking.

## 2. Acceptance criteria

1. `verify-sitemap.js` replaces `expectedPageUrl`/`routeFilePath`/`expectedPageUrls` route math with `fileUrl`/`fileRoute`/`readUrlPolicy` imported from `.claude/skills/_shared/libraries/file-route/index.js` via relative `require` (`../../_shared/libraries/file-route` — same depth as the existing `../../_shared/libraries/meta-slice` requires in sibling verifiers). `sitemap-slice.js` helpers (`normalizePathname`, `expectedRoutes`, `readUrlset`, `sitemapArtifacts`) stay where they are unless a helper's body is genuinely superseded — prefer requiring file-route inside the verifier over moving code.
2. `readBuildOrigin` is replaced by or delegates to `readUrlPolicy`: a missing file → `SITEMAP_ORIGIN_MISSING`; unparseable → `SITEMAP_ORIGIN_MALFORMED:<detail>`; missing/invalid `site`/`base`/`format`/`trailing_slash` → `SITEMAP_ORIGIN_MALFORMED:<detail>` naming the field. All remain blocking (exit 1). The `ORIGIN_REPAIR_HINT` text stays attached to origin findings.
3. Blocking verdicts keep codes and behavior: `SITEMAP_MISSING`, `SITEMAP_MALFORMED`, `SITEMAP_EMPTY*`, `SITEMAP_RELATIVE_LOC`, `SITEMAP_DIRTY_LOC`, `SITEMAP_DUPLICATE_LOC`, `SITEMAP_MIXED_HOST_LOC`, `SITEMAP_MISSING_ROUTE`, `SITEMAP_EXTRA_ROUTE`, `SITEMAP_NOINDEX_LISTED`, `HEAD_TAG_*`, `SITEMAP_ORIGIN_*`, plus the `verifyEmdashDist` codes (`SITEMAP_PAGE_ENTRY_MAP_*`, `SITEMAP_STATIC_ROUTES_*`, `SITEMAP_CRAWL_MANIFEST_*`, `SITEMAP_COLLECTION_ROUTE_SERVED`).
4. `SITEMAP_UNNECESSARILY_SPLIT` and `SITEMAP_MULTIPLE_ARTIFACTS` move to a review-findings list: printed to stderr with their codes, counted in a review count, exit 0 when they are the only verdicts. Both `verifyDist` and `verifyEmdashDist` collect `<loc>`s from every artifact present (flat `sitemap.xml`, index `sitemap-index.xml` chunks) and run all loc/head/coverage checks on that aggregate — a split or duplicated-artifact build still gets its routes and URLs verified; exclusivity is the form verdict that moved.
5. New self-test fixtures:
   - `directory-format-pass`: `dist/` contains `x/index.html`-style nested pages (e.g. `about/index.html`, `contact/index.html`, `index.html`, `404.html`), `.build-origin.json` with `"format": "directory", "trailing_slash": "always"` (or `file`/`never` — pick one and make every artifact consistent: sitemap `loc`s, canonical/og:url/twitter:url all equal the projected URL), exit 0. This is the #166 reproduction turned positive.
   - `directory-format-dirty-loc` (or extend the above): same shape with one `<loc>`/canonical disagreeing → `SITEMAP_DIRTY_LOC` or `HEAD_TAG_MISMATCH` exit 1, proving URL consistency still blocks in directory format.
   - `origin-missing-format`: record present, `format` key absent → `SITEMAP_ORIGIN_MALFORMED` exit 1.
   - `unnecessarily-split` existing fixture gains `dist/index.html` and flips to expected exit 0 while `SITEMAP_UNNECESSARILY_SPLIT` still prints.
   - Optionally `multiple-artifacts-review`: flat `sitemap.xml` plus a leftover `sitemap-0.xml` (or index) → exit 0 with `SITEMAP_MULTIPLE_ARTIFACTS` printed. Add only if cheap.
6. Self-test case list updated: `unnecessarily-split` expects exit 0; every other case's expected exit/finding unchanged.

## 3. Read-first

- Plan `plan.md` D1–D4 and its Notes.
- `verify-sitemap.js` whole file; `sitemap-slice.js`; `lib/dist-dir.js`.
- `file-route/index.js` on the lane (U1's module) — read its actual exports before coding; the brief assumes `fileRoute`, `fileUrl`, `readUrlPolicy`, `formatPolicy`.
- Existing fixtures `fixtures/sitemap/{pass,unnecessarily-split,over-limit-multifile-pass,head-html-suffix}` for shape.
- `ponytail.md` in the skill folder.

## 4. Change list and interfaces

Owns:
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js`
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` (only if needed)
- `.claude/skills/dev-build-astro/scripts/fixtures/sitemap/**`

Consumed interface (from U1, do not modify):
```js
const { fileRoute, fileUrl, readUrlPolicy } = require('../../_shared/libraries/file-route/index.js');
// fileRoute('x/index.html') → '/x'   fileUrl('x/index.html', policy) → 'https://example.com/x/' (trailing_slash/policy)
// readUrlPolicy(distPath) → { policy: {site, base, trailing_slash, format} } | { error: {code, detail} }
```

## 5. Do-not, reasons, exceptions

- Do NOT weaken `SITEMAP_MISSING`/coverage/head-tag codes — content survival and URL consistency keep blocking (brief criterion 5).
- Do NOT keep a `fileFormat` fallback or read `astro.config.mjs` — the record is the URL-policy authority; missing fields are MALFORMED.
- Do NOT edit `file-route` or `pattern-build-origin.cjs` — U1 owns them; a defect there returns as a mismatch.
- Do NOT touch `verifyEmdashDist`'s emdash-specific readers (`page-entry-map`, `static-routes`, `.crawl-manifest.json`) semantics — only artifact shape handling and loc aggregation change.
- Do NOT add findings codes — keep the existing set, only the two named codes change severity.
- Conflicting requirement or U1 interface drift → mismatch with evidence; exception is a revised brief from A.

Reasons restated: form verdicts move, function stays; dist record is the only URL-policy input; sibling surfaces stay under other units.

## 6. Ordered steps (≈2 files + ~25 fixture dirs; ~25 turns)

1. Read `verify-sitemap.js`, `sitemap-slice.js`, `file-route` exports, and the four named fixtures.
2. Write/extend fixtures first: `directory-format-pass` (hand-craft `index.html`, `about/index.html`, `contact/index.html`, `404.html` + `.build-origin.json` + `sitemap.xml` + head tags all consistent under the chosen format/slash policy), `origin-missing-format`, add `index.html` to `unnecessarily-split`, optionally `multiple-artifacts-review`.
3. Rework `verifyDist`/`verifyEmdashDist`: collect locs from all artifacts, split findings into blocking vs review (`SITEMAP_UNNECESSARILY_SPLIT`, `SITEMAP_MULTIPLE_ARTIFACTS` → review), keep exit semantics: any blocking finding → print all + exit 1; else print review findings + `sitemap-shape: ok (N review findings)` + exit 0.
4. Replace `readBuildOrigin`/`expectedPageUrl`/`routeFilePath`/`expectedPageUrls`/`checkHeadTags` internals with `readUrlPolicy`/`fileUrl`/`fileRoute`. `routeFilePath(route)` stays route→file lookup (it is the inverse direction — keep it or derive candidates via shape; do not extend it beyond today's two candidates).
5. Update `selfTest` case expectations (`unnecessarily-split` → 0 with `SITEMAP_UNNECESSARILY_SPLIT` still asserted in stderr).
6. Run `bun run test:sitemap-shape` until green. Also manually: `node .claude/skills/dev-build-astro/scripts/verify-sitemap.js <fixtureDir> --dist-root <fixtureDir>/dist` on `directory-format-pass` and `origin-missing-format`.
7. Commit. Existing fixture files under `fixtures/` changed need `Test-Change:` trailers — one trailer per fixture directory edited/deleted naming the change and the brief outcome (e.g. `Test-Change: .claude/skills/dev-build-astro/scripts/fixtures/sitemap/unnecessarily-split/ plan D4 moved SITEMAP_UNNECESSARILY_SPLIT to a review finding; exit expectation 1→0`). New fixtures need none. Report commit id.

## 7. Commands

```
AKROGON_BASE=23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0 bun run hooks:parity && bun run contracts:verify
bun run test:sitemap-shape
```

## 8. Done-when, evidence and report

`test:sitemap-shape` green including `directory-format-pass`, `origin-missing-format` MALFORMED, `unnecessarily-split` exit 0 with the finding printed; all other fixtures keep their verdicts; commit id reported. Report:

Changed files and reasons: <paths and why>
Tests run: <commands and results>
Known limitations: <limitations or none known>
Unverified criteria: <criterion and why, or none>
