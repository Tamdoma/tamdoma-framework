# Plan: canonical-gates

Direct synthesis. `debate: no`, so no positions or rebuttals exist. kit-canonical-helper is merged at base `17c2d82d`; the mpa-navigation fixture layout already emits canonical, og:url and twitter:url from `pageUrl` with shared noindex suppression. This leaf only gates that output. Brief and design agree; no conflict to record.

## Read-first

1. `.claude/skills/dev-build-astro/scripts/verify-sitemap.js` — gate being extended.
2. `.claude/skills/dev-build-astro/scripts/verify-404.js` — gate being extended.
3. `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` — discovery and parity reused, not trusted for expected values.
4. `.claude/skills/dev-build-astro/kit/pattern-sitemap-finalizer.cjs` — robots reader reused; contract untouched.
5. `.claude/skills/dev-build-astro/kit/pattern-astro-config-template.mjs` — integration wiring target.
6. `.claude/skills/dev-build-astro/kit/pattern-page-url.test.ts` — frozen mapping cases the verifier mirrors independently.
7. `.claude/skills/dev-build-astro/test/mpa-navigation/run.js` — e2e runner gaining the negative phase.
8. `.claude/skills/dev-build-astro/scripts/verify-schema-conformance.js` — `node-html-parser` head-query precedent.

## Decisions

D1. Build origin record is a new kit file, not a finalizer change. New `kit/pattern-build-origin.cjs` exports one integration object named `build-origin` with two hooks: `astro:config:done` captures resolved `config.site` and `config.base` into module state, `astro:build:done` writes `dist/.build-origin.json` as `{"site": string, "base": string}` with `String()` normalization. Rationale: the finalizer contract (`FINALIZER_CONTRACT_VERSION`, Check 26 exact-call analysis, 7 fixtures) stays untouched; a dist-scoped dotfile cannot go stale across clean builds and never collides with a page route or `public/`. Implementer confirms the `astro:config:done` signature against the fixture's installed astro@7.3.3 types after `bun install`; fallback is reading the `config` param of `astro:config:setup` without calling `updateConfig`. No new architecture check: the missing-record finding is the enforcement, fewer moving parts.

D2. `verify-sitemap.js` reads the record first and fails closed. Missing file emits `SITEMAP_ORIGIN_MISSING:<dist>/.build-origin.json -- see kit/README.md "Existing-site canonical repair"`. Unparseable or empty site/base emits `SITEMAP_ORIGIN_MALFORMED:<detail>` with the same pointer. No ambient env read, no sitemap-host trust.

D3. Expected head URL comes from a standalone function in `verify-sitemap.js` that imports neither `pageUrl` nor `sitemap-slice.normalizePathname`. Build `pseudo = base === '/' ? '/' + rel : base + '/' + rel` from the posix rel path under `dist/`, then apply the frozen mapping: `/index.html` to `/`, `base + '/index.html'` to `base + '/'`, else strip exactly one terminal `.html`, then `new URL(pseudo, site).href`. Case and percent-encoding pass through untouched. `dist/404.html` is skipped here; `verify-404.js` owns it. Indexability per page stays with `readBuiltRouteIndexability` (one authority for sitemap parity and head gating).

D4. Head findings use four code families with the tag as a parameter, so nine brief fail modes need no nine prefixes: `HEAD_TAG_MISSING:<route>:<tag>`, `HEAD_TAG_DUPLICATE:<route>:<tag>:<n>`, `HEAD_TAG_MISMATCH:<route>:<tag>:expected=<e>:actual=<a>`, `HEAD_NOINDEX_TAGGED:<route>:<tag>` where tag is `canonical`, `og:url` or `twitter:url`. Relative, wrong-host, wrong-base, query/hash, `.html` suffix, tag disagreement and cross-page canonical all surface as `MISMATCH` with expected and actual; distinct fixtures pin each mode. Indexable pages need exactly one of each tag equal to D3; noindex pages need zero.

D5. Every sitemap `<loc>` must exactly equal one D3 expected URL string, else `SITEMAP_DIRTY_LOC:<loc>`. Existing pathname-parity, duplicate, relative and mixed-host checks stay. This closes the hole where a dirty loc passed parity and all three tags repeated it.

D6. Head parsing uses `node-html-parser`: parse the full file, take `querySelector('head')`, and query only inside it. Canonical is `link` with lowercased `rel === 'canonical'` reading `href`; og:url is `meta` with lowercased `property === 'og:url'`; twitter:url is `meta` with lowercased `name === 'twitter:url'`; values trimmed. Comments and scripts never match element queries, so comment/script tag text is ignored by construction. A page with no `head` element yields zero tags (missing on indexable, clean on noindex).

D7. `verify-404.js` keeps its missing/empty/refresh-stub behavior and adds head-scoped checks via `node-html-parser`. Robots passes only when a `head meta[name=robots]` content splits on comma to a token that trims and lowercases to exactly `noindex`; `not-noindex` fails, `noindex, follow` in any case passes, comment or body noindex is invisible. Each of the three D6 tags present in head emits `FOUR_OH_FOUR_TAGGED:<tag>`; absent noindex emits `FOUR_OH_FOUR_NOINDEX_MISSING`. Token equality here is deliberately stricter than the finalizer's substring match.

D8. Self-test fixtures are hand-written HTML plus a hand-written record per case; no fixture generator may import `pageUrl`. New `scripts/fixtures/sitemap/` cases: `head-missing-tag`, `head-duplicate-tag`, `head-relative-url`, `head-wrong-host`, `head-wrong-base`, `head-query-hash`, `head-html-suffix`, `head-tag-disagree`, `head-cross-page-canonical`, `head-noindex-tagged`, `sitemap-dirty-loc-tags-repeat`, `origin-missing`; `pass` and `over-limit-multifile-pass` gain a record, correct tags on indexable pages, and exact-string locs. New `scripts/fixtures/verify-404/` cases: `no-robots`, `substring-robots`, `comment-only-noindex`, `body-only-noindex`, `tagged-canonical`, `tagged-og-url`, `tagged-twitter-url`, `mixed-case-pass`.

D9. Docs: `verification-gates.json` descriptions for `sitemap-shape` and `default-404` state the new checks. `verification-gates.md` :240 bullet and :292 Expect are rewritten to match; the 404 gate (currently undocumented there) gains a Content Safety bullet, a command block, a report row and a Failure Recovery row. `kit/README.md` gains an `Existing-site canonical repair` section (copy `page-url.ts`, move the three tags onto it, install the `build-origin` integration, rebuild). `whole-skill-default.md` Phase 2 copy step adds the `pattern-build-origin.cjs` copy beside `astro.config.mjs`.

D10. The mpa-navigation negative harness lives in `test/mpa-navigation/run.js` as a phase after the main gates pass. It copies the fixture to `os.tmpdir` excluding `node_modules/dist/.astro/test-results`, symlinks `node_modules`, reverts the temp `BaseLayout.astro` canonical default from `pageUrl(...)` to `Astro.url.href`, runs `bunx astro build` with `SITE=http://localhost` in the temp dir, asserts `verify-sitemap.js` on the temp dir exits nonzero with a `HEAD_TAG_MISMATCH` finding, and removes the temp dir in a `finally`. The temp copy is never under the repo. The fixture's own `astro.config.mjs` gains the `build-origin` integration with a byte-equal `build-origin.cjs` copy.

## Interfaces

- Consumed from kit-canonical-helper (already merged): fixture and kit layouts emit the three tags from `pageUrl` and suppress all three when `noIndex`; `Astro.url.href` is the known-bad emitter the negative harness reverts to. This leaf never imports `pageUrl`.
- Produced: `dist/.build-origin.json` shape `{"site": string, "base": string}`; finding codes from D2, D4, D5, D7.

## Acceptance criteria

AC1. `bun run test:sitemap-shape` fails on each D8 sitemap case with its named finding and passes correct flat and split sites.
AC2. Expected values derive only from file route plus record; the `sitemap-dirty-loc-tags-repeat` case fails on the loc.
AC3. `node scripts/verify-404.js --self-test` fails on each D8 404 case; mixed-case `noindex, follow` passes.
AC4. Parser is `node-html-parser` on `head`; comment/script tag text ignored (pinned by `comment-only-noindex` and one head-negative sitemap case with tag text inside a script).
AC5. Gate descriptions and `verification-gates.md` match the new behavior.
AC6. `bun run test:mpa-navigation` passes including the D10 negative phase; the Playwright trace path is recorded in the implementation report.
AC7. `bun run test:sitemap-shape`, `bun run test:sitemap-finalizer` and `bun run lint` exit 0.

## Ordered file checklist

1. `kit/pattern-build-origin.cjs` (new) — D1 integration; criterion: mpa fixture build emits a record with the resolved site and base.
2. `kit/pattern-astro-config-template.mjs` — add the `build-origin` integration block; criterion: template wiring matches the fixture wiring.
3. `scripts/verify-sitemap.js` — D2 record reader, D3 expected builder, D4 head check, D5 loc cleanliness; criterion: AC1, AC2, AC4.
4. `scripts/verify-404.js` — D7 checks; criterion: AC3, AC4.
5. `scripts/fixtures/sitemap/*` and `scripts/fixtures/verify-404/*` — D8 cases; criterion: each case asserts its named finding, pass cases green.
6. `verification-gates.json` — D9 descriptions; criterion: AC5.
7. `subroutines/phases/verification-gates.md` — D9 bullets, commands, report, recovery; criterion: AC5.
8. `kit/README.md` — D9 repair section; criterion: missing-record finding names it and following it fixes a stale build.
9. `subroutines/phases/whole-skill-default.md` — D9 copy step; criterion: setup installs the new file beside the config.
10. `test/mpa-navigation/astro.config.mjs` plus `test/mpa-navigation/build-origin.cjs` (new copy) — D10 wiring; criterion: existing gates still pass with the record present.
11. `test/mpa-navigation/run.js` — D10 negative phase; criterion: AC6.
12. Excluded: layouts, `page-url.ts`, `seo-structured-data.md`, finalizer and site-url helpers stay untouched (helper leaf owns emitters).

## Verification

- `bun run test:sitemap-shape`
- `node .claude/skills/dev-build-astro/scripts/verify-404.js --self-test`
- `bun run test:sitemap-finalizer`
- `bun run lint`
- `bun run test:mpa-navigation` (first run installs fixture deps and Playwright Chromium)
- `grep -rn "Astro.url.href" .claude/skills/dev-build-astro/test/mpa-navigation/src/` returns empty after the run (no revert left in tree).

## Open limitation

L1. The gate proves the three tags equal the record-derived clean URL, not that the record's site equals production DNS. A build whose site config is consistently wrong passes; catching that needs a deployment-side host check, which is out of scope.

## Docs affected

- `verification-gates.json`: rewrite `sitemap-shape` and `default-404` descriptions for the new checks.
- `subroutines/phases/verification-gates.md`: update :240 and :292 plus add 404 coverage (bullet, command, report row, recovery row).
- `kit/README.md`: add the existing-site canonical repair section.
- `subroutines/phases/whole-skill-default.md`: extend the Phase 2 copy step with the new kit file.
- No other agent or human doc is affected; emitter docs stay with kit-canonical-helper.

## Credentials

None. The brief names no credentials and the design names no variables, so no env presence check runs.

## Implementation notes (2026-09-29)

- D2 refined, decision intent unchanged: the record is read immediately after the existing dist validation (`MISSING_DIST`/`EMPTY_DIST` passthrough preserved), before any sitemap or head check. Reason: keeps the existing `missing` and `empty` self-test cases green; the record still precedes anything that could trust built output.
- Every pre-existing `scripts/fixtures/sitemap/` case except `missing` (which has no `dist/`) gains a valid hand-written record so its original finding still surfaces. Extra `HEAD_*` findings in old negative fixtures are acceptable because the self-test asserts exit code plus finding prefix only.

## Repair notes (check.fix round 1, 2026-09-29)

- Review B F1: U4's doc sweep missed the `sitemap-shape` report-checklist row at `whole-skill-default.md:1484`, which still described the pre-change gate. Repaired directly by B (one line, mirroring the `verification-gates.md:359` row) with no worker wave: doc-only, no test impact. Review A returned nits only (N1 nested-index latent ceiling, N2 unvalidated base naming, N3 baseline lint), none requiring repair.
