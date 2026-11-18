# review-A — built-link-orphans (initial review, blind)

Base `def6a2465a33cdb69451fb8209fbc2a269073b07` (`origin/main`).
Reviewed head `6015e5c2cf`. Branch is 7 commits on top of base:
test commits `a4fc574f15`/`1f9002f596`, product `80940a3bc6` (U1),
`dcb2873c8f` (U2), `ff65cdf762` (U3+U4), fixture parity `d90743cdee`,
trailer commit `6015e5c2cf`.

## Verification evidence

Report + kept logs: `check final-verify: 0` (nav-closure self-test,
href-gate, nav-closure-cli, sitemap-membership 10/10,
canonical-data-sources, fixture-structure), `check proof-route-fidelity-3: 0`,
`check proof-spine: 0`, `check proof-simple-banner: 0`,
`check proof-mpa-navigation: 0` (`nav-closure=pass`),
`akrogon verify` green on `a5e8efbb62` (same tree as `d90743cdee`,
amended trailers only). One abandoned capture pair from a 120 s tool
timeout is cleared with `cleared-fdd423bf-...md` and a green rerun.
Count lines: none; no paid ops, matches the log set.

## Diff judged

- `verify-nav-closure.js`: spec presence now gates only
  `NAV_CLOSURE_SPEC_INVALID`; graph = one node per built HTML page keyed by
  `normalizePathname(...).toLowerCase()`; edges from `pageAnchors` +
  `hrefTarget` + `walkChain` terminals landing on another built node; BFS
  from `index.html`; intent entries judged `not-built/noindex/reachable`
  on the root-only set and seed the orphan walk otherwise. CC1 honored:
  stale is judged without intent seeds.
- `lib/link-resolution.js`: verbatim move — I diffed all 16 functions
  against base; identical byte-for-byte; import-safe. `verify-href-gate.js`
  re-requires them; `routeFromPageFile`/`frontmatterPrerendered`/
  `walkPageFiles`/`readServerPatterns`/`readMediaPathPrefixes`/
  `workerOwnsEmdash`/`recordUnproven` stay local. Dead exports dropped
  from `lib/navigation/index.js`; `verify-canonical-data-source-fixtures.js`
  only needs the remaining three.
- `map-sitemap-membership.ts`: `Source` required; rows grouped by
  fragment-stripped Destination; `rows < Inlinks` ->
  `link_export_incomplete` (never `findings[]`); else orphan iff no
  different internal Source (http(s), same host, fragment-stripped).
  Orphans keep findings + `internal_all_inlinks`.
- Emdash fixtures: components emit anchors for dropdown/mega-menu items
  byte-identically across the three trees; intent manifest added; the 18
  committed `dist` files carry matching anchors — required, since the
  dist is the "approved original" crawl-compare compares against; the
  mismatch was shown red (links, then navigation) before the fix.
- Docs (`verification-gates.json` x2, `post-build-gate.md`, `validation.md`,
  `canonical-data-sources.md`, `blueprint-fixture.ts`) updated
  consistently; no AREA.md touched; no docs claim contradicted by the
  diff that I could find. No `learnings/` touched.

## Fix findings

None.

## Nits

- N1 `noindex` check for intent routes compares `noindex.has(entry.route)`
  where `entry.route` is the non-base-prefixed normalized route while
  `landingKey` is base-prefixed; under a non-`/` base a noindex intent
  route would misreport `:not-built` vs `:noindex` differently than
  intended? Re-read: `noindex` keys are `normalizePathname(fileRoute)-`like
  (no base), and `entry.route` is also non-base — so the check is
  consistent; the `:noindex` judgment itself is unaffected by base. No
  finding. (Resolved during review.)
- N1 (real) `pageUrl` uses the directory-shaped `fileRoute` as the
  resolution base while `fileUrl` is the canonical URL; under
  `trailing_slash: 'never'` a relative href resolves against `/x/` rather
  than `/x`. The `base-relative` fixture encodes this interpretation and
  it matches how a served `index.html` directory resolves links, so it is
  the defensible reading; kept as a Nit naming the divergence from
  `fileUrl` semantics rather than a defect — no fixture or real dist
  shows it wrong today.
- N2 `isInternalSource` is case-sensitive on Source vs member address; a
  Screaming Frog export with case-variant URLs could classify a member as
  orphan that a case-folded read would link. No recorded bundle shows
  this; promote if a real export does.
- N3 The intent `landingKey` joins `base + entry.route`, so under a
  non-`/` base, intent authors write site-relative routes (e.g. `/grid`
  for `/docs/grid`), not `fileUrl` pathnames — plausible (normalizeRouteHref
  strips base by contract) but undocumented in the intent schema. Deferred
  until a based site writes an intent file.

## Verdict: nits

Recorded above; none reaches the Fix bar (each lacks either a realistic
source with today's consequence or a named criterion hit).
