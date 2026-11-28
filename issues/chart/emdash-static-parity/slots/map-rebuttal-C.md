# Rebuttal, slot C: emdash-static-parity merged map

## Facts
- **E10**: `launch-doc-rules` does **not** edit `convert-fit.ts` or `write-profile.ts`; it owns only `launch-core.ts`, `launch-preflight.test.ts`, and `launch-sequence.test.ts` (`issues/open/emdash-launch-fleet/launch-doc-rules/launch-doc-rules/design.md:19-20`, `doc`). Zero file overlap with `emdash-static-parity` if F3.3 keeps `max-age=3600`.

## Forks
- **F1.1–F1.3**: no disagreement.
- **F1.4**: Disagree with B's fixed `noindex` + `canonical: null` + loosened compare. It breaks `dev-build-astro/test/emdash-kit/e2e.spec.ts:532-533` (`test`, asserts `noindex, nofollow` + canonical) and silently turns static `noindex, follow` (`#883`) into `noindex` while hiding `follow`/`nofollow` drift in `compare.ts`. Carrying static `noindexRobots` + canonical rule in the converted-time profile preserves both kit defaults and static parity.
- **F1.5**: no disagreement.
- **F1.6**: Disagree with B's "delete the bucket count block and its inputs": `page-entry-map.json` cannot be deleted (still required by `verify-first-boot.ts:92,520,871` and `verify-go-live.ts:492,555`, `code`), and deleting bucket counts breaks `dev-build-emdash/test/gates/sitemap-emdash.test.ts:36-59` (`test`, asserts `SITEMAP_COLLECTION_COUNT_MISMATCH`). Deleting the block is viable only if those assertions are explicitly retired while keeping collection-sitemap-404 (`:584-591`) and social-image (`:598-623`) checks.
- **F1.7**: Disagree with B's pre-`emdashFetch` 307. EmDash D1 redirects run inside `emdashFetch` (`node_modules/emdash/src/astro/middleware/redirect.ts:96,113`, `pkg-src`); redirecting before `emdashFetch` turns slashless D1 redirects into 2-hop `307 -> 301` chains (breaking `crawl-compare.ts:336-341` `redirect: "manual"`) and unknown slashless URLs into `307 -> 404`.
- **F1.8**: no disagreement.
- **F2.1**: Disagree with B O1 ("no shortening; refuse in convert-fit"). Valid deep-URL consumer sites legitimately exceed 63 chars (`INTAKE.md:133,148`); refusing leaves `#885` unconvertible. Deterministic shorten + short hash (`<= 63`) eliminates clashes in ~6 lines, keeping `COLLECTION_SLUG_TOO_LONG` only when the base slug cannot fit.
- **F2.2**: Accept B's full-parent label (unique by construction), but `#890` (`INTAKE.md:326`) asks that build-seed refuse duplicate labels — keep the 5-line `COLLECTION_LABEL_DUPLICATE` check in `verify-emdash-seed.ts`.
- **F2.3–F2.4**: no disagreement.
- **F2.5**: Disagree with B's label-catalog pick unless `dev-build-astro/test/emdash-kit/block-map.test.ts:431,440` (`test`) is updated: it enforces an exact allowlist on `labels/{en,hr}.json`, and catalogs hold capitalized UI labels while `kind` options are lowercase stored values (`INTAKE.md:431`).
- **F2.6**: Disagree with B making `#898` a separate leaf after a probe. `client-acceptance.test.ts:189` and `content-update.test.ts:182-196` (`test`) already prove `applySeed` + `fill-local` + draft/publish with `["seo","revisions","drafts"]` on `emdash@1.0.1`; splitting a 1-line edit (`block-mapping.ts:253`) adds overhead with no risk reduction.
- **F3.1**: Disagree with B's unconditional `@tailwindcss/vite` in `pattern-emdash-astro-config.mjs` unless the leaf also adds `@tailwindcss/vite` to `dev-build-astro/test/emdash-kit/site/package.json` (`test`) and `EMDASH_BASELINE` / `pattern-package.emdash.json` (guarded by `baseline.test.ts:15-35`, `test`). Otherwise non-Tailwind fixtures fail to import it.
- **F3.2**: no disagreement.
- **F3.3**: no disagreement (accept `80` per E2 `pattern-optimized-image-template.astro:217-228` + keep `max-age=3600`).
- **F3.4**: no disagreement.
- **F4.1**: Disagree with C tag on "delete dev-only normalize rules": `dev-build-emdash/test/unit/normalize.test.ts:56-105` (`test`) pins `stripDevNodes` and `--base-url` can still crawl an `astro dev` URL. Delete only if those tests are intentionally retired.
- **F4.2–F4.4**: no disagreement.
- **F4.5**: Disagree with B ("only redirected routes are new"). `verify-page-map.js:66-70` (`code`) scans `dist-emdash/404.html` (`crawl-compare.ts:346,351`) and fails `PAGE_MAP_MISSING_ROUTE:/404` whenever `.page-map.json` omits `/404`; `default-404` does not exempt it.

## Off route candidate
- **`child-listing` hrefs**: Disagree with dropping it here. `issues/chart/local-landing-services/CHART.md:7` and `slots/map-B.md:132` (`doc`) do not own `kit/emdash/block-map.json` and deferred this to `emdash-static-parity`; dropping it here loses the finding between charts.

## Split
- Disagree with B's 9-leaf split (over-serialized: `#894` and `#898` are tiny edits sharing boundaries with adjacent leaves) and A's standalone `404` leaf (4 identical lines in routes `static-facts` also edits). Prefer 4 leaves (5 with `child-listing`) in 3 waves: Wave 1 `kit-build` (incl. `#894`) + `seed-names` (+ `child-listing`), Wave 2 `static-facts`, Wave 3 `production-compare`.
