# Plan: verifier-function-repairs

## Context

- Brief: `issues/open/verifier-boundaries/verifier-function-repairs/brief.md`
- Design: `issues/open/verifier-boundaries/verifier-function-repairs/design.md` (debate off; synthesis direct from brief/design)
- Live root: worktree `issues/worktrees/verifier-function-repairs`
- Dependency `dist-root-binding` is merged; `--dist-root` already lands in `verify-sitemap.js`, `verify-consent-lifecycle.js`, `verify-astro-architecture.js`, and `image-slot-coverage` reads `inputs.dist_root` first. No `Missing:` inputs in `akrogon status`; no credentials involved.

## Read-first

- `docs/reference-index.md` (index contract)
- `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` and `scripts/sitemap-slice.js`
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs`, `kit/pattern-sitemap-finalizer.cjs`, `kit/pattern-page-url.ts` (+ `.test.ts`), `kit/pattern-astro-config-template.mjs`
- `.claude/skills/_shared/libraries/meta-slice/index.js`, `meta-slice.md`
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js`, `scripts/fixtures/consent-lifecycle/*`
- `.claude/skills/dev-build-astro/scripts/lib/architecture/scan-helpers.js`, `structure-checks.js`, `verify-astro-architecture.js` (Check 5 block ~:630-650, summary ~:1018-1021)
- `.claude/skills/_shared/libraries/image-slot-coverage/scripts/lib/{rendered-images,classifier,src-resolution,types,html-files}.ts`, `kit/fixtures/*`, `INDEX.md`, `resolve-src.md`, `severity-rules.md`
- `.claude/skills/test-verify/subroutines/verify/image-coverage.md`, `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md`, `dev-build-astro/subroutines/analytics/consent-lifecycle.md`, `verification-gates.json` (both dev-build-astro and dev-build-emdash)
- `learnings/LESSONS.md` (no reusable lesson applies; see Gaps)

## Decisions

- **D1 — One projection module.** New `.claude/skills/_shared/libraries/file-route/index.js` (CJS, require-able from the gate `.js` scripts and import-able from TS via `bundler` resolution) exports:
  - `fileRoute(distRelativePath)` — normalized route key: `index.html`→`/`, `x/index.html`→`/x`, `x.html`→`/x`, trailing `/` stripped except `/`.
  - `fileUrl(distRelativePath, urlPolicy)` — canonical absolute URL where `urlPolicy = {site, base, trailing_slash, format}`. File-shape rules: `x/index.html`→`/x/`, `x.html`→`/x`, `index.html`→`/`; then `trailing_slash:'never'` collapses `/x/`→`/x` (`/` invariant); `'always'|'ignore'` keep shape (`ignore` delegates to emitted shape — Astro `shouldAppendForwardSlash(ignore, directory)=true`, `file=false`). `format` is validated (`file|directory|preserve`) and is authoritative only for the un-projectable `x/index.html` under `file` (public verbatim page-shape), where it maps to `/x/index`; this state cannot be produced for a real `x.astro` route, so shape rules apply to all real builds.
  - `readUrlPolicy(distRoot)` — reads `.build-origin.json`, returning `{policy}` or `{error}` naming `SITEMAP_ORIGIN_*`-style codes, validating `site`, `base`, `format`, `trailing_slash` (each required, closed vocabulary; missing/invalid → `SITEMAP_ORIGIN_MALFORMED`-class error).
- **D2 — `.build-origin.json` gains `format` + `trailing_slash`.** `pattern-build-origin.cjs` `astro:config:done` records `config.build.format` and `config.trailingSlash` (stringified). Same additions in the two byte-copies (`test/emdash-kit/site/build-origin.cjs`, `test/mpa-navigation/build-origin.cjs`). `verify-sitemap.js::readBuildOrigin` requires both fields (MALFORMED on absence); fixture `.build-origin.json` records get the two fields (`format:'file'`, `trailing_slash:'never'`, except the new directory-format fixture). Consumer projects rebuild for the new record — a stale record fails named, per dist-root-binding's missing/wrong-folder rule.
- **D3 — `meta-slice.routeFromFile` delegates to `fileRoute`** (index.js:43-47). `image-slot-coverage/scripts/lib/html-files.ts:25` delegates too (its `routeFromFile` is the same duplicated projection); `render-paragraph-coverage`'s copy is explicitly out of scope. No `.build-origin.json` requirement is added to meta-slice — route keys come from file shape; consumers that only need the key (h1, nav, meta-coverage, image coverage) do not read the record.
- **D4 — Sitemap verifier.** `expectedPageUrl`/`routeFilePath`/`expectedPageUrls`/`checkHeadTags`/`findLocProblems` switch to the shared module. `SITEMAP_UNNECESSARILY_SPLIT` and `SITEMAP_MULTIPLE_ARTIFACTS` (flat-file exclusivity) become review findings: printed to stderr, counted in a review bucket, exit 0. `verifyDist` and `verifyEmdashDist` both collect `<loc>`s from every present artifact (flat, index chunks, or both) and run full coverage/dirty/duplicate/noindex checks on the aggregate. The `unnecessarily-split` fixture gains `dist/index.html` so exit-0 is clean; new fixtures cover `x/index.html` (directory-format pass with head tags) and `missing format in record` (MALFORMED). `SITEMAP_ORIGIN_MISSING/MALFORMED` stay blocking.
- **D5 — Consent verifier (#170.1).** `hasAnalyticsOutput` is rebuilt on parsed markup (`node-html-parser`, already dep of `verify-sitemap.js`): loader detected only when a `<script src>` matches `googletagmanager.com/(gtm.js|gtag/js)` or a script body contains `googletagmanager.com/(gtm|gtag/js)[^'"]*\bid=` (the dynamic kit loader); consent operation detected only when `gtag('consent', 'default'|'update'` appears in a script body. Selector strings (`thank-you.astro:31`) and non-script mentions no longer detect. `CONSENT_ACCEPT_MARKER_MISSING` (bare `includes('data-consent-accept')` at :149) moves to a review finding; `hasSimpleBannerAcceptWiring`/`hasCmpBridge` (operation-shaped) stay blocking. `verify-offer-tracking.ts` is **not edited**: the `[data-consent-accept]` locator stays the real click binding, and missing-marker pages still fail there through real events (function, not form). The `simple_banner-missing-marker-fail` fixture is deleted (its negative was the moved verdict); a `loader-mention-pass` fixture is added (no config, thank-you-style mention, exit 0).
- **D6 — Check 5 copy scan (#170.2).** `findLiteralTextContent` strips `<script …>…</script>` and `<style …>…</style>` bodies and `<!--…-->` comments before tag stripping, in that order (comments inside script/style die with their element). `checkLiteralTextInPages(projectPath, strict)` ignores `strict`: `ok: true`, `isWarning` on violations — Check 5 becomes a warning at both strict levels and is dropped from the `--strict` failure summary line (verify-astro-architecture.js:1020 and the doc header). Check 6 untouched (stays warning-only). New `bun:test` file `test/scan-helpers-check5.test.ts` (or a `--self-test-check5` block — pick the existing `test/scan-helpers` shape; scan-helpers currently has no direct tests, so a bun:test file under `test/` follows `test:sb-runner-reporting` precedent).
- **D7 — Video media kind (#174.2).** `rendered-images.ts` additionally collects `<video>` nodes (plus `video` inside `noscript`, mirroring `img` handling): each video yields entries `binding:'poster'` (poster attr), `binding:'src'` (src attr), one `binding:'source'` per `<source src>` child; `media_kind:'video'` on the entry and carried onto `ImageCoverageFinding`. `classifier.ts`: a video with no poster produces a binding-scoped `EMPTY` finding ("missing poster binding is reported"); each present binding resolves through `resolveSrc`; `matchingImage` never binds a video entry to an `ImageSlot` (`media_kind` excluded from `images[]` matching and from `data-slot="image"` markup slots). `resolveSrc` gains an optional media-kind hint so hints say "video"/"poster" not "img".
- **D8 — Media filename heuristics.** `STAND_IN_SRC` leaves `FAIL_CLASSIFICATIONS` (`types.ts:7`); it stays a classification/citation (`PASS:` line) in the report so the rendered review sees it. `placeholder-stand-in-fail`, `stock-token-fail`, `markup-fallback-placeholder-fail` fixture `expected.json` flip to `verdict:"PASS"` with `citation_includes` updated to `PASS: STAND_IN_SRC…` (classification_counts unchanged prove the detector still fires). `EMPTY`, `BROKEN_SRC`, `UNAPPROVED_SRC`, `IMAGE_COVERAGE_NO_DIST` keep blocking.
- **D9 — Credential/env check.** `akrogon status verifier-function-repairs` shows no `Missing:` lines; the design names no secret. `test:offer-tracking` needs a local Playwright (`@playwright/test` dynamic import inside the self-test) — a consumer-repo dev dependency, not a secret; if it is absent the criterion naming it is reported blocked, not faked.

## Interfaces

- `fileRoute(rel: string): string` — `.claude/skills/_shared/libraries/file-route/index.js`
- `fileUrl(rel: string, policy: {site, base, trailing_slash, format}): string`
- `readUrlPolicy(distRoot: string): {policy} | {error: {code, detail}}`
- `RenderedImage`/`RenderedMarkupSlot` gain `media_kind: 'image' | 'video'`; `ImageCoverageFinding` gains `media_kind` + `binding?: 'src'|'poster'|'source'`; `extractRenderedPageImages` returns video entries.
- Non-blocking convention: review findings print to stderr with the same code, `sitemap-shape`/`consent-lifecycle` exit 0 and print `<gate>: ok (N review findings)`; image coverage records them as `PASS:` citations in the report.

## Units

| # | Unit | Owns | Depends on |
|---|------|------|-----------|
| U1 | Shared projection + build-origin record | `file-route/index.js` (new), `pattern-build-origin.cjs`, `test/emdash-kit/site/build-origin.cjs`, `test/mpa-navigation/build-origin.cjs`, `meta-slice/index.js`, `meta-slice.md`, `image-slot-coverage/scripts/lib/html-files.ts`, `.build-origin.json` writers in `image-slot-coverage/scripts/verify-fixtures.ts` + `render-paragraph-coverage/scripts/verify-fixtures.ts`, all `scripts/fixtures/**/.build-origin.json` | none |
| U2 | Sitemap verifier | `verify-sitemap.js`, `sitemap-slice.js` (if its helpers move), `fixtures/sitemap/**` | U1 |
| U3 | Consent verifier | `verify-consent-lifecycle.js`, `fixtures/consent-lifecycle/**` | none |
| U4 | Check 5 + Check 6 | `scan-helpers.js`, `structure-checks.js`, `verify-astro-architecture.js` (Check 5 block + summary + header), new `test/scan-helpers-check5.test.ts` | none |
| U5 | Image coverage video + heuristics | `image-slot-coverage/scripts/lib/{rendered-images,classifier,src-resolution,types}.ts`, `kit/fixtures/**` (flips + new video fixtures: `video-covered-pass`, `video-missing-poster-fail`) | U1 (shares `html-files.ts`) |
| U6 | Docs + gate text | `verification-gates.json` (dev-build-astro + dev-build-emdash), `post-build-gate.md`, `consent-lifecycle.md`, `image-slot-coverage/{INDEX,resolve-src,severity-rules}.md`, `test-verify/subroutines/verify/image-coverage.md` | U2–U5 (text must match landed behavior) |

Waves: **W1** = U1, U3, U4 (disjoint paths, no shared resource). **W2** = U2, U5 (U2 needs U1's module; U5 shares `html-files.ts` with U1). **W3** = U6. U5 and U1 both touch `image-slot-coverage/scripts/lib/` but disjoint files only if U1 takes `html-files.ts` alone and U5 takes the other four — keep it that way, or merge into U1 if conflicts appear.

## Acceptance → proof map

| Criterion | Proof command | Catches | Size | Rerun trigger |
|---|---|---|---|---|
| 1. projection for both formats, both callers agree | `bun run test:sitemap-shape` (new directory-format fixture) + `bun run test:sb-h1-meta` (meta-slice records same routes) | `/x/index` regression, format-blind mapping | seconds | any `file-route`, `verify-sitemap`, `meta-slice` change |
| 2. `gtm.js` selector mention not a loader; kit loader detected | `bun run test:sb-consent-lifecycle` (new `loader-mention-pass` + existing `simple_banner-denied-pass`) | string-presence regression, loader-blind regression | seconds | consent verifier change |
| 3. script/style/comment bodies not copy | `bun test ./.claude/skills/dev-build-astro/test/scan-helpers-check5.test.ts` + `bun run test:sb-arch-selftests` | copy scan on script bodies, Check 5 still warning-only | seconds | scan-helpers change |
| 4. video poster/src/source covered as video, missing poster reported | `bun run validators:verify-image-slot-coverage-fixtures` (new video fixtures) | video ignored, video matched as image, missing poster silent | seconds | image-slot-coverage change |
| 5. moved verdicts pass as findings; content survival still blocks | `bun run test:sitemap-shape` (split fixture exit 0 + `missing-route` still exit 1), `bun run test:sb-consent-lifecycle` (marker fixture deleted; wiring fails stay), `bun run validators:verify-image-slot-coverage-fixtures` (stand-in flips to PASS, `broken-src-fail`/`missing-required-slot-fail` stay FAIL), `bun run test:offer-tracking` (consent-banner case still clicks the binding) | verdict still blocking, function silently dropped | minutes (offer-tracking launches headless chromium) | the relevant verifier change |
| Repo checks | `bun run hooks:parity && bun run contracts:verify` (`checks.test`) | contract/parity drift | minutes | any change |

Slow/long-running boundary: `test:offer-tracking` runs a real chromium + local HTTP fixture server; it is the only minutes-scale proof and is rerun only when consent-surface code changes. No leaf restart boundary applies.

## Notes for review

- Design cites `verify-offer-tracking.ts:147-151` for "consent regex presence"; that file holds the `[data-consent-accept]` click binding, which D5 keeps untouched. The verdict that stops blocking is `verify-consent-lifecycle.js`'s marker-presence (`CONSENT_ACCEPT_MARKER_MISSING`), consistent with the design's own "Owned surfaces" bullet. Flagged as a design-vs-surface mismatch for the checker.
- `pattern-page-url.ts` (`/x/index.html`→`/x/index`) shares the #166.2 bug shape but is excluded by design (owned surfaces list verify-sitemap + meta-slice only). Its canonical input is `Astro.url.pathname`, so real kit layouts never hit the bug; recorded as a known limitation, not repaired here.
- LESSONS.md contains no verifier/boundary lesson (design cites "LESSONS 101,104" for a different Taken's end-to-end criterion that this leaf explicitly does not own). Gap reported, not invented.

## Implementation notes (added at implement phase)

- D1 correction landed: `fileRoute` is the shape-preserving route key (`x/index.html`→`/x/`, `x.html`→`/x.html`), matching meta-slice/finalizer/page-map/routeFromDataFile conventions — consumers normalize at join. `fileUrl` is the canonical/policy form (`/x/`→`/x` under `trailing_slash:'never'`; `format:'file'`+`never` `x/index.html`→`/x/index`). Draft '/x' normalization broke image-slot route joins, schema descriptors and meta-coverage keys; reverted to the established convention with zero consumer edits.
- `verify-page-map.js` had a third `routeFromFile` copy not listed in D3; delegated to `fileRoute` (pure substitution — all callers normalize).
- U3 addition: `simple_banner-marker-review-pass` fixture pins the review-only exit-0 path (marker finding printed, exit 0).
- U5 extended owns to `report-emitter.ts` (citations emit every classification incl. PASS lines so `citation_includes` can assert `PASS: STAND_IN_SRC`).
- package.json wiring per-worker: `test:file-route` in `framework:verify:core`; `test:sb-scan-helpers` appended to `test:sb-arch-selftests`.
- framework:verify:core verified post-install: earlier render-satellite/emdash-kit/cf-workers-deploy failures were a missing `node_modules` in the worktree, not a code regression; suites re-verified green after `bun install` (render-satellite 4/4 operator-photos, emdash-kit 116/116, deploy-core 265/265).
