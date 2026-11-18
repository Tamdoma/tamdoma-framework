# implement report — built-link-orphans

Base `def6a2465a` (origin/main at start; refresh rebase found the branch
already up to date on the same tip). Committed head `6015e5c2cf`.

Count lines: none — no paid operation ran. Grants: none requested.

## Changed files and reasons

Worker-landed, cherry-picked in wave order:

- `80940a3bc6` (U1) `test-audit-technical-seo/scripts/map-sitemap-membership.ts`
  — D4: `Source` joins `LINK_REQUIRED_COLUMNS`; orphan judged by internal
  `Hyperlink` rows (fragment-stripped, same host via `new URL`); short rows go
  to new `link_export_incomplete` section array, never `findings[]`.
- `dcb2873c8f` (U2) `dev-build-astro/scripts/lib/link-resolution.js` (new,
  verbatim move of the 4 constants + 16 functions from verify-href-gate),
  `verify-href-gate.js` (now requires the lib), `verify-nav-closure.js`
  (rewrite: BFS reachability from `/` over built `<a href>` edges resolved
  through `walkChain`; no-spec runs the walk; spec presence only validates
  shape; intent judged on the root-only set, seeds the orphan walk;
  `:reachable` replaces `:nav-resident`), `lib/navigation/index.js` (dead
  `collectNavigationClosureHrefs`/`classifyNavigationHref` removed).
- `ff65cdf762` (U3+U4) nine fixture `Header/MobileNav/Footer.astro` render
  dropdown/mega-menu items as `<a href>`; new
  `test/fixture/.navigation-closure-intent.json` (`/categories/widgets`,
  `/products/widget-a`); doc strings: both `verification-gates.json`
  nav-closure descriptions, `post-build-gate.md`, `validation.md`,
  `canonical-data-sources.md`, `blueprint-fixture.ts` comment.
- `d90743cde` (A's in-branch fix) 18 `dist/**/*.html` in `test/fixture` and
  `test/fixture-root-routes` gain the same dropdown anchors with
  compressHTML-emitted spacing — the committed "original site" the convert
  route compares against. Without it crawl-compare fails `COMPARE_MISMATCH`
  on `links` then `navigation`. Every file carries a `Test-Change:` trailer.

## Commands run

- `check wave1-verify: 0` — nav-closure self-test + href-gate + CLI test +
  membership suite + canonical-data-sources after wave 1 cherry-picks.
- `check wave2-verify: 0` — fixture-structure + nav-closure + href-gate after
  U3+U4 cherry-pick.
- `check proof-route-fidelity: 1` — real red exposed by the leaf:
  `COMPARE_MISMATCH` links, then navigation — root cause was the committed
  `dist` lacking the anchors the new components emit. Fixed by
  `d90743cde`, not a test edit.
- `check proof-route-fidelity-3: 0` (71.9 s wall)
- `check proof-spine: 0` (188.4 s wall; first run hit the 120 s tool timeout
  mid-suite, rerun foreground with a longer timeout)
- `check proof-simple-banner: 0` (51.2 s wall)
- `check proof-mpa-navigation: 0` — `nav-closure=pass`; the known base red
  SITEMAP_FINALIZER_STALE did not appear.
- `check final-verify: 0` — full fast suite on committed head.
- `akrogon verify` on `d90743cde`: `verify leaf ...: green`.

Worker check logs (brief-1, brief-2, brief-3): `check-sitemap-membership-tests-3`,
`check-skills-typecheck`, `check-href-gate`, `check-nav-closure`,
`check-nav-closure-cli`, `check-canonical-data-sources`,
`check-fixture-structure` — all exit 0, logs in this folder.

## Done-criterion evidence

- C1/C3/C4/C5/C7 — `test:nav-closure` self-test exit 0 (all new and rewritten
  cases green on the committed head, `check final-verify`).
- C2 — `nav-closure-cli.test.ts` exit 0 (real CLI on the `base-relative`
  fixture).
- C6 — route-fidelity, spine, simple-banner, mpa-navigation all green;
  `mpa-navigation` line `nav-closure=pass`.
- C8/C9/C10 — `sitemap-membership.test.ts` 10 pass 0 fail.

## Deviations recorded by workers

- U2: edge membership keyed on `normalizePathname(...).toLowerCase()` node
  keys rather than exact `builtPages.has` (required by `trailing-slash` and
  `base-relative` fixtures); `pageUrl` uses the directory-shaped `fileRoute`
  so relative hrefs resolve against `/docs/grid/`-style bases;
  `HREF_REDIRECT_INVALID` findings are not surfaced in nav-closure output
  (code is href-gate-namespaced).
- U1: `hyperlinkRowsByDestination` strips `#fragment` on the grouping key —
  the committed test's `#details` destination row must count toward `/self/`;
  consistent with the criterion's fragment-strip rule.

## Known limitations

- `spider-findings-ingest.md` still documents the `Inlinks is 0` orphan rule —
  recorded input, deliberately unedited (recorded-input freeze; named in the
  plan).
- Committed `fixture*/dist` HTML is hand-authored; the two dropdown trees now
  carry anchors matching the components' compressHTML output byte-for-byte
  inside each `nav.outerHTML` (verified against a live `astro dev` render).
- Merge-order note stands: `astro-fence-reader` also edits
  `verify-href-gate.js`; whichever lands second rebases the moved code.

## Unverified criteria

None. All ten criteria have green proof on the committed head.

## 2026-11-18 check.fix — F1 handed-off fixture correction

Refresh: prior base `def6a2465a`, prior head `4a2378607`; rebased onto new
base `aa3f822732` (4 schema-conformance commits, disjoint paths), new head
`dc0e98f164`. Branch moved; no conflicts.

- B repaired F1 in `534a019a0f`/`57ff09b4dc`/`34940b83c1`/`dde2e92f8a`
  (served-URL resolution + exact-pathname nodes + reproduction test).
- Handed to A: correct the `base-relative` and `trailing-slash` fixture
  links to exact served pathnames. Done in `dc0e98f164` (home
  `href="/docs/grid"`, grid `href="grid/products/widget-a"`, product
  `href="/docs"`, plumbing `href="/Services/Plumbing"`), four
  `Test-Change:` trailers citing review-B F1.
- `check checkfix-fixture-verify: 0` — nav-closure self-test, both bun CLI
  tests and href-gate green after the correction.
- `check checkfix-rebased: 0` — same set + membership + fixture-structure
  on the rebased head.
- `akrogon verify` on `dc0e98f164`: green.
- C6 build proofs (route-fidelity, spine, simple-banner, mpa-navigation)
  were rerun green by B after the resolver repair (`check repair-b-*`
  logs); fixture-file changes in this pass touch only the two nav-closure
  fixtures, which no C6 proof reads, so those greens stand.
