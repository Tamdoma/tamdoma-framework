# review-A — static-head-and-urls, initial review

Base: `ce5386cbb1bf6a007a0e7366b0c20a74df1d7409`. Reviewed head: `33d6160336c654a42efaf987bcabc528215baf29` (11 commits, 48 files, +1318/−182). Blind review; no contact with B.

## Verification evidence read

- `implementation/report.md` — full; every criterion proof command matches the plan's proof table.
- Kept run logs in `implementation/`: `check-c1-static-parity-proof-*.log` (3/3 pass, 58.2 s), `check-c5-e2e-proof-*.log` (16/16), `check-final-crawl-compare-*.log` (9/9), the wave lanes (`w1-write-profile-merged` 64/64, `w1-compare-merged` 34/34, `w1-sitemap-gate-merged` 12/12, `w1-build-seed-merged` 19/19, `w2-emdash-kit-merged` 82/82). The integration proof ran at `5882375e80`; the only later commit is the package.json verify wiring, which neither the test nor any helper or fixture it uses reads, so the proof stands per the freshness rule.
- `akrogon verify` green on the reviewed head (`verify cheap: 0`, leaf green receipt).
- No paid sessions beyond the implement workers the report records; no unexplained paid activity.

## What I traced in the diff

- D10 mechanism verified against Astro 7.3.3 internals: `core/rewrites/handler.js` `applyRewriteToState` sets `state.status = 200`, but `core/routing/helpers.js` `getDefaultStatusCode` returns 404 whenever the matched route is `/404`, so `Astro.rewrite("/404")` answers a real 404 in every runtime the kit uses. The dev e2e's `expect(res.status()).toBe(404)` confirms the same at the boundary.
- D4 worker redirect (`worker-redirects.ts` + `pattern-emdash-worker.ts`): method/status/content-type gates match the design; `/_emdash`, `/_image`, `/_astro` exact-or-prefix exclusions correct (`/_emdashx` correctly not excluded); extension check correct; relative Location with verbatim query correct; fresh Response so no page cache headers — matches the decision text.
- D7 token-set compare: set equality after dropping `index`/`follow`; empty/absent equal. Correct.
- D8 verify-sitemap emdash branch: `expectedPages` over dist-emdash records, pathname compare, MISSING/EXTRA/NOINDEX_LISTED. `SITEMAP_COLLECTION_COUNT_MISMATCH` and the count machinery are gone everywhere. The remaining static-routes/page-map input validation is now pure input validation with no downstream consumer — dead but harmless, not a defect.
- D9 build-seed noindex: HTML is the only source; both astro formats map to the same slashless route; custom pages, template routes, collection data files (via `routeByDataFile`) and the offer all carry it. Correct.
- D6 crawl-compare: policy read once, hard error when missing/malformed; directory layout under `always`; record carries format/trailing_slash; plain-text 404 fallback deleted.
- D2/D1 convert-fit/write-profile: rendered-title comparison against both computed forms, never the data file's suffix; entity-decoded `.text` compare is consistent; zero-participating-pages falls back to suffixed as recorded; the mixed refusal names every participating page grouped by form.
- D3 kitSeoMeta: noindex → robots `noindex`, canonical null even when written; bare drops siteTitle. Correct.
- D5 menu policy: `getMenuWithCacheHint` accepts `"ignore"` (emdash `MenuQueryOptions` type), so the verbatim cast is type-safe even for pre-field carries.
- Design exclusions respected: no emdash package edits, no `_redirects` writes, no opt-in flags, no soft-200 (see D10 trace).

## AREA.md check

No `AREA.md` file is in the diff; nothing to list. No `docs/` file changed either.

## Documentation check

No documented behavior changed in a way the diff contradicts: the changed behavior (slash carry, noindex rendering, redirect, sitemap shape) is conversion/runtime behavior with no doc page in the diff, and `docs/reference-index.md` pointers were not touched. The plan's doc-impact section already records that the design's documentation questions refine rather than contradict existing docs.

## Fixes

### Fix 1 — the editor-added menu item assertion cannot fail, so criterion 1's editor-item scenario has no covering test

- Location: `.claude/skills/dev-build-emdash/test/static-parity.test.ts`, test "an always-slash static build converts keeping slashes, noindex and the real 404", the menu block: `expect(homeHtml).toContain("Editor Pick")` and `expect(homeHtml).toContain('href="/locations/north-town/"')`.
- Realistic source: a conversion or dependency change where reference resolution drops the carried policy for `type: "collection"` menu items — exactly the failure the plan's R1 names (`resolveMenuItem` ordering) and the scenario the brief's criterion 1 names: "a menu item the editor adds through the API as a page reference resolves keeping the slash". Under that defect the editor-added item renders `href="/locations/north-town"` unslashed.
- Why the test stays green under that defect: the seeded static navigation already contains `/locations/north-town` (fixture `navigation.json` desktop dropdown), `slashHrefs` mutates it to `/locations/north-town/`, and the home page renders that seeded item. `toContain('href="/locations/north-town/"')` is satisfied by the seeded item regardless of how the editor-added item resolves, and `toContain("Editor Pick")` only proves the item exists, not its href. No assertion distinguishes the editor item's resolution.
- Consequence today: a regression stripping the policy from reference resolution ships unnoticed through the leaf's own proof, and the done-criterion scenario has no test that would catch its failure. A catching assertion exists and is cheap: under correct behavior `href="/locations/north-town"` (unslashed, closing quote) appears nowhere on the home page, so `expect(homeHtml).not.toContain('href="/locations/north-town"')` turns red exactly under the defect (the unslashed string is not a substring of the slashed form because the closing quote differs).
- Hits: brief done-criterion 1's named editor-item scenario; the review rule that a missing or bad test blocks when a done-criterion has no test that would catch its failure.

## Nits

- Nit 1 — the production-side unknown-path status is never asserted: the integration test's crawl-compare writes the probe's bytes regardless of `unknown.status`, and only content markers are asserted afterward. The dev e2e asserts status 404 and the status logic (`getDefaultStatusCode` for `/404`) is shared across runtimes with no production-only branch, so there is no realistic divergence source today. Promoted to a Fix if a wrangler/asset-route change ever lets the production probe answer non-404.
- Nit 2 — `trailing_slash: "ignore"` carry inconsistency: write-profile can record `ignore` for a `.build-origin.json` predating the field; the astro config then uses `never` while menus resolve verbatim and crawl-compare hard-errors. No realistic source today: every conversion input is a static build produced by current tooling that writes the field. Promoted if a pre-field static build is ever converted.
- Nit 3 — build-seed's noindex detection is a case-insensitive substring match, so content like `noindexx` would false-positive. Pathological input only; no realistic source.

## Verdict

`fix` — one Fix, both nits deferred.
