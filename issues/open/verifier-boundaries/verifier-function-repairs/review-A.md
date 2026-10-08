# review-A — verifier-function-repairs

- Base: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`
- Reviewed head: `58aa61400`
- Diff: 9 commits, 309 files (+1475/−254)

## Verified

- `fileRoute` keeps the shape-preserving convention (`x/index.html`→`/x/`, `x.html`→`/x.html`), `fileUrl` carries policy (trailing_slash + format `file`+`never` corner → `/x/index`, matching Astro `getUrlForPath` semantics). Delegation in meta-slice, image-slot html-files, verify-page-map is byte-identical behavior. `readUrlPolicy` fails closed on missing/invalid `format`/`trailing_slash` with `SITEMAP_ORIGIN_MALFORMED` naming the field.
- `verify-sitemap.js` routes every content check through aggregate locs (flat + chunks); `UNNECESSARILY_SPLIT`/`MULTIPLE_ARTIFACTS` print and exit 0; `SITEMAP_MISSING`, coverage, head-tag and origin codes still block. Both `verifyDist` and `verifyEmdashDist` share `collectSitemapLocs`; emdash-specific readers untouched.
- `verify-consent-lifecycle.js`: loader detection is attribute/operation-shaped (`src` match, inline `?id=` pattern, `gtag('consent', default|update)` in script bodies); marker check is a DOM query; `CONSENT_ACCEPT_MARKER_MISSING` → review list, exit 0. Wiring/CMP/default-block checks unchanged and still blocking. Selector-string false positive (`thank-you.astro` querySelector mention) proven non-loader by `loader-mention-pass`; kit `?id=` dynamic loader proven blocking by `analytics-missing-config-fail`.
- Check 5: script/style bodies, self-closing elements and comments stripped before copy scan; `checkLiteralTextInPages` always `ok`, `isWarning` on violations, `--strict` inert for Check 5; Check 6/7 untouched. New `scan-helpers-check5.test.js` covers each strip rule and strict parity.
- image-slot-coverage: `<video>` (incl. noscript'd) emits poster/src/source entries `media_kind:'video'`; missing poster on a playing video → `EMPTY` (blocking); `matchingImage` filters `media_kind==='image'` so video never satisfies image slots; `STAND_IN_SRC` removed from `FAIL_CLASSIFICATIONS`; `report-emitter` verdict derives from findings while citations include PASS lines. Video and stand-in fixtures prove both directions.
- `pattern-build-origin.cjs` + both byte-copies record `format`/`trailing_slash`; `pattern-sitemap-finalizer.cjs` untouched (Check 26 pin intact, `test:sitemap-finalizer` green).
- Fixture records: 234 `.build-origin.json`/`.build-published.json` gained the two fields; intentionally-malformed records (`origin-malformed`, `origin-bad-site`) untouched.
- Gate/docs text (`verification-gates.json` ×2, `post-build-gate.md`, `consent-lifecycle.md`, image-coverage docs, `meta-slice.md`) match landed behavior; claims spot-checked against code.
- `Test-Change:` trailers: per-file citations added in `58aa61400` after the phase command rejected directory-level trailers.

## Checks run (on head)

`hooks:parity` 23/23; `contracts:verify` ok; `test:sitemap-shape`, `test:sb-consent-lifecycle`, `test:file-route`, `test:sb-arch-selftests`, `validators:verify-image-slot-coverage-fixtures`, `test:offer-tracking`, `test:sb-h1-meta`, `test:meta-content-coverage`, `test:schema-conformance`, `test:page-map`, `test:sitemap-finalizer` — all PASS. `framework:verify:core` initially exit 1 due to missing `node_modules` in the worktree (scratch fixtures symlink `<repo>/node_modules`); after `bun install` the three red suites rerun green (render-satellite 4/4, emdash-kit 116/116, deploy-core 265/265). Environmental, no code cause.

## Findings

No Fix findings.

N1 (nit): `fileUrl` `format:'file'`+`trailing_slash:'never'` maps `x/index.html`→`/x/index`, which can disagree with a hand-authored canonical `/x` on a page whose route was recorded `/x`. Real builds under that policy emit `x.html` for `/x`, so the `x/index.html` file genuinely serves `/x/index`; the disagreement needs a malformed head tag, which is exactly what the head check exists to catch. Promotion evidence: a real build where route `/x` emits `x/index.html` under `file`+`never`.

N2 (nit): `hasLoaderScriptSrc` substring-matches the `src` attribute (`cdn.example.com/googletagmanager.com/gtm.js` counts). Same substring convention as the replaced code; a proxied GTM loader arguably is a loader. Promotion evidence: a consumer site that references the string in a non-loader `src` and wrongly gets `CONSENT_MISSING_CONFIG`.

N3 (nit): `gtag('consent',...)` inside a JS string literal not preceded by a quote char still counts as analytics output (guard uses `(?<!['"`])`). Narrower than the old bare-`includes`; promotion evidence: a real page that embeds such a string and gets gated.

N4 (nit): `renderedVideo` emits a `poster` entry even for `<video>` with no playback source and reports `EMPTY` on `binding:'src'` — design's "missing poster reported" is scoped to videos with playback sources; a source-less video's poster emptiness is reported too (consistent, slightly broader). Promotion evidence: a fixture/site where a decorative `<video>` without sources should not be gated.

N5 (nit): file+never `x/index.html` ambiguity is documented in module comments; `pattern-page-url.ts` retains the known `/x/index` copy excluded by design. No promotion path needed — recorded limitation.

## Verdict: ready

All six repairs landed behind proofs; moved verdicts verified non-blocking with findings still printed; every blocking path re-proven blocking. D1's mid-flight correction (shape-preserving `fileRoute`) is the right call — `/x` normalization would have silently re-keyed three consumer ecosystems; the plan notes record it.

---

# review-A r2 — 2026-10-08 — check.review (rebase + repairs)

- Base: `4ecbcc8d9370367857f4bab40e9a2a1fcbaa430d`
- Reviewed head: `6febdabbffcb125fa6317231e03d8d962d02dcdc`
- Diff: 18 commits, 347 files (+1690/−266)
- Prior: r1 above on base 23a062d head 58aa614. This round reviews the rebased implementation plus subsequent repairs (consent Babel, sitemap deployed paths, file-route root, hooks scan, CSP fixture, runtime registration). Worked blind; did not read peer's current review. No questions posed.

## Verified

- U1–U6 implementation intact after rebase. Spot-checked file-route delegation (meta-slice, html-files, page-map still delegate `fileRoute`), sitemap aggregate locs (`collectSitemapLocs` untouched), Check 5 strip/warning-only, video kind/binding and STAND_IN_SRC PASS citations, build-origin record fields, fixture record counts. Suites green (see below).
- Consent Babel repair: `hasAnalyticsOperations` parses executable inline scripts (filtered by `isExecutableInlineScript`, JSON/data scripts excluded) and counts only real `gtag('consent', default|update)` CallExpressions and `src`-assignment loader URLs. Replaces the quote-adjacent regex; r1 N3 is resolved. Fixture `operation-mentions-pass` covers the prefixed quoted mention plus commented call and quoted loader URL. `test:sb-consent-lifecycle` exit 0 on this head (independently rerun). Fail-before/pass-after evidence present in `implementation/repair-B-evidence/F1-before.log` (exit 1, marker mention gated) and `F1-after.log`.
- Sitemap deployed-path repair: `expectedPages` derives coverage/noindex pathname from `fileUrl` projected URL (base included) instead of local file route, matching sitemap loc pathnames. Rel-null (missing file) passes `record.route` through `shapePathname`, which returns routes unchanged, so missing routes compare as deployed paths; `urls` add still gated on rel non-null. Fixtures `base-file-pass`, `base-directory-pass`, `base-noindex-listed` cover both formats plus the noindex negative. `test:sitemap-shape` exit 0 (rerun). F2 before/after logs present.
- File-route root repair: one-line root join honors `trailing_slash:never` at non-root base for directory/preserve (`/docs`, no slash), keeps `/` invariant and file-format root (`/docs/`). Matches Astro `getUrlForPath` cited in module header. Unit line 72 asserts `/docs`, line 61 keeps `/docs/` for file; CLI covered by `base-directory-pass` (directory/never//docs). `test:file-route` 22 pass (rerun). F3 before/after logs present.
- Hooks scan repair: one-line `node_modules` exclusion from the legacy-strategy repo scan. Preserves the framework-source absence assertion; dependency trees are installed output, not source. `hooks:selftest` exit 0, 2438 pass, 2 todo, 0 fail, 148.18s (checkfix evidence on this head; F4 before/after logs present).
- CSP fixture repair: replay config gains `build.format: directory` and `trailingSlash: ignore`, matching D2 record contract and real Astro resolved config. No CSP expectation changed. Covered by the green selftest above.
- Runtime registration: 12 `renderers/*/runtimes.json` each gain `"1.4.3"` only, appended by `test:renderer-expectations` exit 0 (all 12 reproduce on Bun 1.4.3 plus drift/old-pin/removed-module). `test:render-satellite` exit 0, 145 pass, 509.74s; expectations rerun exit 0, worktree clean. Base-run comparison (leaf exit 1, base exit 1, same 23 names and root) plus real-source fix documented in report check.fix entry with logs under `implementation/check-fix-A-renderer-runtime/`. No test-file trailer needed (runtimes.json matches no rule segment/basename).
- Rebase resolutions: package.json adds `test:file-route` and `test:sb-scan-helpers` with verify wiring, retains upstream `test:csp-spine`. post-build-gate.md retains upstream CSP freshness text and adds leaf review-finding outcomes for split/multi-artifact sitemaps and consent marker. No conflict damage.
- Docs match landed behavior: consent-lifecycle.md "operations, not strings" claim now true under AST (prose/comment mentions excluded); sitemap-shape gate text names URL-policy record and review-only split/marker outcomes; file-route header cites Astro pathname rules. No AREA.md in diff; reference-index has no runtimes/render-satellite lines, so no index update needed for the runtime fix.

## Checks run (on head, this round)

Independently rerun: `test:sb-consent-lifecycle` exit 0, `test:sitemap-shape` exit 0, `test:file-route` 22 pass. Logs under `implementation/review-A-evidence-r2/` with `.exit` files. Cited from checkfix evidence on this exact head (all exit 0): `test:render-satellite` 145 pass 509.74s, `test:renderer-expectations`, `test:sb-h1-meta`, `validators:verify-image-slot-coverage-fixtures`, `test:mockup-prefix`, scan-helpers-check5 6 pass, `test:sb-arch-selftests`, `test:offer-tracking`, `hooks:parity` 23/23, `contracts:verify` ok, `hooks:selftest` 2438 pass. No rerun of slow suites: no specific concern beyond the Nit below, which was probed directly.

## Findings

No Fix findings.

N1 (carried, still nit): file+never `x/index.html`→`/x/index` needs a malformed head tag to disagree; real builds emit `x.html` for `/x`. Unchanged by repairs. Promotion: real build emitting `x/index.html` for `/x` under file+never.

N2 (carried, still nit): `hasLoaderScriptSrc` substring-matches `src`. Unchanged. Promotion: consumer non-loader `src` wrongly gated.

N3 (resolved): quote-adjacent `gtag('consent')` guard replaced by AST CallExpression detection; prefixed mentions and comments proven non-detecting by `operation-mentions-pass`. Closed.

N4 (carried, still nit): source-less `<video>` poster emptiness reported as EMPTY, slightly broader than design's playback-scoped wording. Unchanged. Promotion: decorative source-less video that should not gate.

N5 (carried, recorded limitation): `pattern-page-url.ts` copy excluded by design. No promotion path.

N6 (new nit): `hasAnalyticsOperations` calls `babelParser.parse` with no try/catch, so any executable inline script Babel rejects crashes the verifier with an unhandled SyntaxError (exit 1, stack trace, no named code). Confirmed with handcrafted probe: `<script>var x = { broken }</script>` in dist HTML → SyntaxError crash. Log: `implementation/review-A-evidence-r2/consent-babel-crash-probe.log` (exit 1). Deferred: no real built page shown with such a script; successful Astro builds emit valid JS, and JSON/data scripts are excluded by type. Contrast: `collectScriptReferences` in the same codebase catches SyntaxError and returns a parseError. Promotion evidence: a real successful-build page whose executable inline script crashes this verifier. Fix shape (if promoted): try/catch around parse, treat unparseable body as no analytics operations or a named finding.

## Verdict: ready

Rebased implementation plus all six post-review changes verified behind tests and evidence. Moved verdicts still non-blocking with findings printed; blocking paths (coverage, head tags, wiring, EMPTY, noindex) re-proven. N6 is a real crash path but handcrafted-only, correctly a Nit.
