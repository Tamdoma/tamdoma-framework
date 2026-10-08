# verifier-function-repairs — implementation report

- Base: `23a062d5a6b55530bdf94e0f9d3c24a6540eb7b0`
- Head: `7547baf4b` on `verifier-function-repairs` worktree
- Mode: delegated, 3 waves, 6 units (briefs `implementation/brief-{1..6}.md`)

## Commits

```
b51102e20 shared file-route projection + build-origin format/trailing_slash (U1)
68f47a943 fix(page-map): delegate routeFromFile to shared file-route projection
ee0de6ef3 fix(consent-lifecycle): detect loaders and consent ops from parsed script elements; marker absence becomes review finding
b0765bdf0 fix(dev-build-astro): strip script/style/comments in Check 5 scan, never block (U4, #170.2)
60431f912 fix(sitemap-shape): project URLs via shared file-route; split/artifact verdicts become review findings (U2, #166.2)
74cc74d9c fix(image-slot-coverage): cover video media kind, stand-in filenames non-blocking (U5, #174.2)
18e582e26 test(consent-lifecycle): pin the review-only exit-0 path (marker finding, no blocking)
7547baf4b docs(verifier-repairs): gate and doc text match landed review-finding behavior (U6)
```

## Changed files and reasons

- `.claude/skills/_shared/libraries/file-route/{index.js,index.d.ts,index.test.js}` — new shared projection. `fileRoute` = shape-preserving route key (`x/index.html`→`/x/`, `x.html`→`/x.html`); `fileUrl` = canonical/policy form (trailing_slash + format disambiguation, `file`+`never` `x/index.html`→`/x/index`); `readUrlPolicy` = origin-record reader with `SITEMAP_ORIGIN_MISSING`/`SITEMAP_ORIGIN_MALFORMED`.
- `.claude/skills/dev-build-astro/kit/pattern-build-origin.cjs` + byte-copies (`test/emdash-kit/site/build-origin.cjs`, `test/mpa-navigation/build-origin.cjs`) — record `config.build.format` + `config.trailingSlash` at `astro:config:done`.
- `meta-slice/index.js`, `image-slot-coverage/scripts/lib/html-files.ts`, `verify-page-map.js` — `routeFromFile` delegates to `fileRoute` (behavior-identical; page-map copy found mid-implementation, delegated in `68f47a943`).
- `image-slot-coverage`/`render-paragraph-coverage` `verify-fixtures.ts` + 234 fixture `.build-origin.json`/`.build-published.json` — `format:"file"`,`trailing_slash:"never"` added; intentionally-malformed records untouched.
- `verify-consent-lifecycle.js` — `node-html-parser` detection: loader `src` markers, inline `?id=` loader pattern, `gtag('consent','default'|'update')` in script bodies; consent/bridge/marker checks scoped to script bodies and DOM attribute; `CONSENT_ACCEPT_MARKER_MISSING` → review finding (stderr, exit 0).
- `scan-helpers.js` `findLiteralTextContent` — strips self-closing `<script|style/>`, script/style bodies, HTML comments; `structure-checks.js` `checkLiteralTextInPages` ignores `strict` (always ok, warning on violations); `verify-astro-architecture.js` header/call-site/summary updated; new `test/scan-helpers-check5.test.js`.
- `verify-sitemap.js` — consumes file-route; `collectSitemapLocs` aggregates locs across all artifacts; `SITEMAP_UNNECESSARILY_SPLIT`/`SITEMAP_MULTIPLE_ARTIFACTS` → review findings, all content checks unchanged; new fixtures `directory-format-pass`, `directory-format-dirty-loc`, `origin-missing-format`, `multiple-artifacts-review`; `unnecessarily-split` gained `dist/index.html` + clean locs, exit 0.
- `image-slot-coverage` lib — `media_kind`/`VideoBinding` types, `<video>`/noscript-video collection (poster/src/source bindings), poster-missing `EMPTY` finding, video excluded from image-slot matching, `STAND_IN_SRC` out of `FAIL_CLASSIFICATIONS`, citations include PASS lines; 3 stand-in fixtures flipped to PASS, 3 new video fixtures.
- `package.json` — `test:file-route` (in `framework:verify:core`), `test:sb-scan-helpers` (in `test:sb-arch-selftests`).
- Docs — `verification-gates.json` ×2, `post-build-gate.md`, `consent-lifecycle.md`, image-slot `INDEX/resolve-src/severity-rules.md`, `test-verify/image-coverage.md`, `meta-slice.md`.

## Commands run and results

All on head `7547baf4b`, `AKROGON_BASE=23a062d5a...`:

- `bun run hooks:parity` — 23 pass, 0 fail.
- `bun run contracts:verify` — `contracts: ok` (pre-existing warnings in test-audit-backlink-portfolio, unrelated).
- `bun run test:sitemap-shape` — 29 cases PASS (incl. directory-format-pass, origin-missing-format→MALFORMED, unnecessarily-split→exit 0 with finding).
- `bun run test:sb-consent-lifecycle` — all fixtures PASS incl. `loader-mention-pass` and `simple_banner-marker-review-pass` (prints `CONSENT_ACCEPT_MARKER_MISSING`, exits 0).
- `bun run test:file-route` — 22 pass.
- `bun run test:sb-scan-helpers`, `test:sb-arch-selftests` — PASS.
- `bun run validators:verify-image-slot-coverage-fixtures` — 32/32 PASS (stand-ins PASS-classified, video fixtures green).
- `bun run test:offer-tracking` — PASS (8 events; consent-banner click binding intact).
- `bun run test:sb-h1-meta`, `test:sb-archetype-intent`, `test:nav-closure`, `test:meta-content-coverage`, `test:schema-conformance`, `validators:verify-render-coverage-fixtures`, `test:page-map`, `test:sitemap-finalizer`, `test:sb-404-gate`, `test:sb-route-source`, `test:script-execution-gate`, `test:site-url`, `test:analytics-id-gate`, `test:font-delivery`, `test:sb-markdown-leak`, `test:nonindexable-archetypes`, `test:canonical-data-sources`, `test:section-required-fields`, `test:section-content-purity`, `test:n1-content-source`, `test:sb-runner-reporting`, `test:emdash-kit` (116/116) — all PASS.
- `bun run framework:verify:core` — first run exit 1; cause was `node_modules` missing in the lane worktree (scratch fixtures symlink `<repo>/node_modules`); after `bun install`, previously red suites re-verified: render-satellite operator-photos 4/4, emdash-kit 116/116, cf-workers-deploy 265/265. Not a code regression — same failure would occur on any uninstalled worktree.

## Known limitations

- `pattern-page-url.ts` `/x/index.html`→`/x/index` copy excluded by design (real callers use `Astro.url.pathname`); documented in plan notes.
- Consent `gtag('consent')` guard excludes quote-adjacent mentions; a `gtag('consent'...)` string deeper inside a literal could still count as output (worker-reported edge).
- `findLiteralTextContent` still leaks text from an unclosed `<script>` (malformed-HTML edge, out of scope).
- U5 kept `-fail` suffix on fixture dirs whose verdict flipped to PASS.

## Unverified criteria

None. All plan proof-map commands ran green on the merged head; `merge_checks` (`framework:verify`) reserved for the merge slot.

## check.fix A — merge-requested renderer runtime repair (2026-10-08)

- Before: `c4c7ae2d2`, after: `6febdabbf`. One commit, own lane, no worker.
- Finding: merge `framework:verify` red, `test:render-satellite` 23 fails, `RENDERER_RUNTIME_UNTESTED` renderer 1.6.3 no expectations on Bun 1.4.3 (tested 1.4.2). Inner bun is repo-local `bun@1.4.2-canary.20261007.1` (Bun.version 1.4.3); outer is /usr/bin/bun 1.4.2. Leaf diff vs base has 0 render-satellite files, no plausible cause.
- Base run: detached `4ecbcc8d9` ("pin repo-local Bun with spawnSync stall fix"), `bun install` exit 0, same `bun run test:render-satellite` exit 1, same 23 names, same root. Both runs completed with exit kept. Base failure explains leaf: base pin bumped inner bun without updating runtimes. Logs: `implementation/check-fix-A-renderer-runtime/leaf-before.log` (exit 1), `base.log` (exit 1), `base-install.log` (exit 0).
- Expectation wrong, real source: `bun run test:renderer-expectations` exit 0, all 12 versions reproduce on Bun 1.4.3 plus source-drift/old-pin/removed-module PASS, which appended 1.4.3 to each runtimes.json. Fix commits exactly those 12 deltas (each +"1.4.3" only). Log: `expectations-real-source.log` (exit 0). No Test-Change trailer: runtimes.json matches no test-file rule segment or basename.
- After: `bun run test:render-satellite` exit 0, 145 pass, 0 fail, 1931 assertions, 509.74s wall. `test:renderer-expectations` rerun exit 0, worktree clean (idempotent). Log: `leaf-after.log` (exit 0).
- Proofs rerun green: sitemap-shape, sb-h1-meta, file-route (22 pass), sb-consent-lifecycle, image-slot-coverage (32 + handoff), mockup-prefix, scan-helpers-check5 (6 pass), sb-arch-selftests, offer-tracking (8 events, PASS). Checks green: parity 23/23, contracts ok (existing backlink warnings), test, test_changed (AKROGON_BASE=4ecbcc8), selftest 2438 pass 2 todo 0 fail 148.18s wall. Logs under `implementation/check-fix-A-renderer-runtime/checkfix-*.log` with matching `.exit` files.
- Docs/index: no update, reference-index has no runtimes/render-satellite lines; change is a verified runtime registration, not behavior text.
