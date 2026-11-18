# Plan: built-link-orphans

Pass: plan.synthesis, slot A. Sources: brief.md, design.md, live tree at
`/home/ivan/.akrogon/worktrees/framework/built-link-orphans`.

Grounding read: `docs/reference-index.md` -> `.claude/skills/AREA.md` surface
(skills hold own scripts/tests), `learnings/LESSONS.md` (no lesson binds this
leaf's mechanism; the env-pin lesson informed fixture choice of committed files
over env juggling). `akrogon status` shows no `Missing:` env lines; `env: []`
and `env_names: []` confirm no credentials are needed. No grants, no paid or
live stages, no recordings produced.

## Decisions

- **D1 — Reachability replaces spec residency.** `verify-nav-closure.js` builds
  a graph over built HTML pages: nodes are `walkHtmlFiles` pages keyed by the
  `fileUrl` pathname (same keying `verify-href-gate.js` uses); edges are
  `<a href>` targets that resolve to another built page. Entry points are the
  root page's `fileUrl('index.html', policy)` pathname plus each
  `.navigation-closure-intent.json` route resolved the same way. An indexable
  route (`expectedRoutes`/`extractMetaSlice`, 404 excluded) outside the
  reachable set is `NAV_CLOSURE_ORPHAN_PAGE:<route>`; self-links and links
  landing on non-page targets make no edge. An intent route is stale
  `NAV_CLOSURE_INTENT_STALE:<route>:<not-built|noindex|reachable>`; `reachable`
  replaces the `nav-resident` reason, and stale means reachable from `/`
  without intent seeds.
- **D2 — Spec presence is no longer a gate to reachability.** With
  `_navigation-spec.json` the spec is still shape-validated first
  (`NAV_CLOSURE_SPEC_INVALID` unchanged); without it the check still runs.
  The `spec-absent` early pass, its fixture and its case are deleted.
- **D3 — One import-safe lib for link resolution.** New
  `scripts/lib/link-resolution.js` holds `pageAnchors`, `hrefTarget`,
  `resolveHref` and its whole dependency chain (`basePathname`,
  `builtPageSet`, `builtFileSet`, `foldCandidates`, `foldedMatch`,
  `readRedirectRules`, `fileServed`, `terminalAccepted`, `walkChain`,
  `redirectOutcome`, `routePattern`, `prefixPattern`, `matchPattern`)
  moved verbatim out of `verify-href-gate.js`. `verify-href-gate.js`
  re-requires them, keeps `readServerPatterns`, its verdicts and self-tests
  byte-identical. Importing it runs the CLI, so `verify-nav-closure.js`
  imports the lib instead.
- **D4 — Orphan rule reads Hyperlink rows, not Inlinks===0.** In
  `map-sitemap-membership.ts`, `Source` joins `LINK_REQUIRED_COLUMNS` (a
  missing `Source` column takes the existing `data_not_available` gap path).
  Per member: `hyperlinkRows` = rows with `Type === 'Hyperlink'` and
  `Destination === address`. `hyperlinkRows < Inlinks` lists the member in a
  new `link_export_incomplete` section array (never a `findings[]` item).
  Otherwise the member is an orphan when no row has an internal Source that
  differs from Destination after stripping `#fragment` (same rule as
  criterion 8; host equality via `new URL` decides "internal"). Orphans keep
  `sitemap_only_orphan` and their finding; incomplete entries carry the row
  count and `Inlinks` as evidence.
- **D5 — emdash fixtures link nav routes by anchors; detail pages ride the
  intent file.** All nine `Header`/`MobileNav`/`Footer.astro` copies render
  dropdown group/category items as `<a href={item.href}>` (nested inside
  `<details><summary>` in MobileNav so the disclosure stays). A committed
  `.navigation-closure-intent.json` is added to `test/fixture/` listing
  `/categories/widgets` and `/products/widget-a` as deliberately unlinked
  collection detail pages; `route-fidelity.test.ts` keeps its intent rows
  (still unreachable, so never stale) and the spine build inherits the file
  by copy. `_navigation-spec.json` stays shape-only input to the gate.
- **D6 — mpa-navigation fixture needs no change.** `/`, `/about`, `/contact`
  are the only indexable routes (`thank-you`, `form-error`, `404` render
  `noIndex`) and `NavMenu.astro` already anchors them; its empty
  `composition-maps/` exercises the no-spec path. `blueprint-fixture.ts`'s
  spec writer is shape-only now, so its planted sites are unaffected (the
  planted `NavMenu` still anchors `/`, `/contact`); its comment describing
  nav-residency is refreshed in passing by whoever touches it last — owned
  here for one comment line.
- **D7 — nav-closure fixture origins move to `format: 'directory'`.** Every
  existing fixture keeps `index.html`-per-directory layout, which only maps
  to `/x/` under `format: 'directory'` (`fileUrl` maps `x/index.html` to
  `/x/index` under `file`). The origin records' `format` field changes from
  `file` to `directory`; `trailing_slash: 'never'` stays so the pathname
  keys stay `/x`.
- **D8 — Proof runner is the existing self-test and `bun test`.** Each
  done-criterion proves at the script boundary: nav-closure cases run inside
  `verify-nav-closure.js --self-test` via `bun run test:nav-closure` except
  criterion 2, which a case runs through the real CLI argv; audit criteria
  run through `bun test test/sitemap-membership.test.ts`; criterion 6 runs
  the three emdash build tests that execute `run-gates` (route-fidelity,
  spine, simple-banner) plus `test:mpa-navigation` for the astro consumer.
  A case needing the CLI (criterion 2) is driven by `Bun.spawnSync`/`node`
  inside a new `bun:test` file `test/nav-closure-cli.test.ts` so its exit
  code and stderr are observed directly.

## Read-first list

- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js` — script under change
- `.claude/skills/dev-build-astro/scripts/verify-href-gate.js` — owner of the moved code
- `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` — `loadNavigationSpec` kept; `collectNavigationClosureHrefs`, `classifyNavigationHref` dead after the leaf
- `.claude/skills/dev-build-astro/scripts/sitemap-slice.js` — `expectedRoutes`, `normalizePathname`
- `.claude/skills/_shared/libraries/meta-slice/index.js` — `extractMetaSlice`, `walkHtmlFiles`, `MetaSliceDistError`
- `.claude/skills/_shared/libraries/file-route/index.js` — `fileUrl`, `fileRoute`, `readUrlPolicy`, `basePathname` policy handling
- `.claude/skills/dev-build-astro/scripts/lib/dist-dir.js` — `parseDistRoot`, `assertDistRoot`
- `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/` — all fixtures rewritten for anchors
- `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, `test/sitemap-membership.test.ts`, `kit/fixtures/triage-rule-edges/raw/{all_inlinks,internal_all}.csv`
- `.claude/skills/dev-build-emdash/test/{route-fidelity,spine,simple-banner}.test.ts`, `test/fixture*/src/components/{Header,MobileNav,Footer}.astro`, `test/fixture/src/data/shared/navigation.json`
- `.claude/skills/dev-build-astro/test/mpa-navigation/{run.js,src/components/NavMenu.astro,src/pages/}`
- `.claude/workflow/scripts/lib/blueprint-fixture.ts` — nav-spec writer stays; comment refresh
- `issues/config.yaml` checks + `package.json` `test:nav-closure`, `test:href-gate`, `test:mpa-navigation`

## Interfaces

- `lib/link-resolution.js` exports:
  `basePathname`, `builtPageSet`, `builtFileSet`, `foldCandidates`,
  `foldedMatch`, `readRedirectRules`, `fileServed`, `terminalAccepted`,
  `walkChain`, `redirectOutcome`, `resolveHref`, `routePattern`,
  `prefixPattern`, `matchPattern`, `pageAnchors`, `hrefTarget`,
  `REDIRECT_HOP_LIMIT`, `EXAMPLE_LIMIT`, `HREF_SCHEME`, `HTTP_SCHEME`.
  The context shape stays `{ base, builtPages, builtFiles, redirects, patterns }`.
- `verify-nav-closure.js` (new flow): read policy -> optional spec shape
  validation -> intent manifest read -> `extractMetaSlice` ->
  `builtPageSet`/`builtFileSet`/`readRedirectRules` context ->
  per-page anchors -> BFS from root + intent landings -> orphan and
  stale findings via existing `reportFindings`. `verifyProject` signature
  unchanged for `module.exports`.
- `map-sitemap-membership.ts`: `SitemapMembership` gains
  `link_export_incomplete: MemberFinding[]` with evidence fields
  `hyperlink_rows` and `internal_all_inlinks`; `LINK_REQUIRED_COLUMNS` adds
  `Source`.
- `.navigation-closure-intent.json` format unchanged (`schemaVersion: 1`,
  `routes[{route, reason}]`).
- Gate ids and argv unchanged in both `verification-gates.json` files.

## Condition checks (per D-rules, before criterion tests)

| # | Condition its done-criterion states | Decision that could break it | Case or traced reason |
|---|---|---|---|
| CC1 | "an intent route already reachable from `/` is stale" — stale judged without intent seeds, never with | D1 | Self-test case `stale-exclusion` keeps exit 1; the stale set is computed on the `/`-only reachable set before seeding intent landings (single-walk order in code). |
| CC2 | "self-links ignored" — a self-link must not make its own page reachable | D1 | Edge list skips `landing === pagePathname`; BFS cannot leave via self-loops anyway, but the skip is explicit. Case `self-link` fails red on it at planning. |
| CC3 | "no spec still runs reachability" — spec absence must not early-return or empty the check | D2 | `spec-absent` fixture rewritten with a second unlinked indexable page; old code returns 0 early, new must exit 1. |
| CC4 | "malformed spec still exits SPEC_INVALID" — spec validation runs before the walk and short-circuits | D2 | `malformed-spec`/`footer-action-*`/`desktop-action`/`consent-open` cases keep asserting `NAV_CLOSURE_SPEC_INVALID` exits; validation call order unchanged. |
| CC5 | "intent route unreachable is accepted" — an unreachable landing adds a seed, it is not a finding | D1 | `declared-exclusion` keeps exit 0 with the exclusion log. |
| CC6 | "incomplete rows are never orphans and never findings" — an incomplete member lands only in section data | D4 | Temp-bundle case asserts `orphans` empty, `findings` has no member item, `link_export_incomplete` holds it. Red at planning: old code reports it `sitemap_only_orphan` when Inlinks>0? No — old code reports it only at Inlinks===0, so red demonstration is the missing `link_export_incomplete` list instead. |
| CC7 | "members are classified before incompleteness" — bad members never enter orphan/incomplete lists | D4 | Traced: `badMembers` branch `continue`s before the row-count check; criterion-10 bundle keeps `bad-member/` and `out-of-crawl/` out of every list. |
| CC8 | "no model or paid stage under test" | D1–D5 | No case needed: every proof is a deterministic script/test. Recorded model inputs named Excluded stay byte-identical (spider-findings-*.md, triage bundle and its recording). |

## Wave checklist

Shared test resource: none across units (self-test fixtures, temp crawl
bundles and the emdash builds are per-unit and already exist or are created
inside the unit). Every owned path is disjoint.

### Wave 1

- **U1 — audit orphan rule.** Paths: `.claude/skills/test-audit-technical-seo/scripts/map-sitemap-membership.ts`, `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`. Covers criteria 8, 9, 10.
- **U2 — shared link-resolution lib + nav-closure rewrite.** Paths: `.claude/skills/dev-build-astro/scripts/lib/link-resolution.js` (new), `.claude/skills/dev-build-astro/scripts/verify-href-gate.js`, `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js`, `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/**`, `.claude/skills/dev-build-astro/scripts/lib/navigation/index.js` (drop dead exports), `.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts` (new, criterion-2 CLI case, beside the skill's own `bun test` files). Covers criteria 1–5, 7. Merge-order note: `astro-fence-reader` also edits `verify-href-gate.js` (`frontmatterPrerendered`); whichever leaf lands second rebases the moved code.
- **U3 — emdash fixtures.** Paths: `.claude/skills/dev-build-emdash/test/fixture/src/components/{Header,MobileNav,Footer}.astro`, `fixture-root-routes/src/components/{Header,MobileNav,Footer}.astro`, `fixture-simple-banner/src/components/{Header,MobileNav,Footer}.astro`, `fixture/.navigation-closure-intent.json` (new), `route-fidelity.test.ts` (keep rows; drop only if a row turns stale in the real build), `spine.test.ts` (no edit expected; fixture intent file lands by copy). Covers criterion 6 with U2.
- **U4 — doc strings.** Paths: `.claude/skills/dev-build-astro/verification-gates.json`, `.claude/skills/dev-build-emdash/verification-gates.json` (descriptions only; ids/args untouched), `.claude/skills/dev-build-astro/subroutines/phases/post-build-gate.md` (lines 117, 290), `.claude/docs/validation.md` (table row + finding list, `nav-resident` -> `reachable`), `.claude/docs/canonical-data-sources.md` (Navigation Closure paragraph), `.claude/workflow/scripts/lib/blueprint-fixture.ts` (one comment). No agent doc other than these describes the rule; `spider-findings-ingest.md` and `consumer-design-notes.md` stay stale on purpose (recorded-input freeze, see Limitations).

Wave rule: U4 names the new `reachable` reason and new rule text produced by
U2, so it lands after U2; U3 needs U2's gate to exist before its build proves
criterion 6 — wave 2: U3, U4; U1 independent in wave 1 with U2. Units per
wave ≤ 3.

## Criterion proofs

For each criterion: boundary, before/after state, the product failure it
catches, the command, size, rerun trigger. All runs go through
`akrogon run-check --name <label> -- <cmd>`; new tests are shown red at
planning and the failing output is recorded beside the criterion.

### C1 — no-spec orphan fails by name; linked page passes (#646)

- Boundary: `verify-nav-closure.js --self-test` (script's own runner).
- Before: no `_navigation-spec.json` returns 0 without looking at dist;
  `orphan-page`'s spec-only check passes today.
- After: `spec-absent` rewritten as `dist/{index.html, orphan/index.html}`
  with no anchors -> exit 1 `NAV_CLOSURE_ORPHAN_PAGE:/orphan`; new
  `linked-orphan` fixture adds one `<a href>` on `index.html` -> exit 0.
  `orphan-page` gains anchors on `index.html` only for `/` (none to
  `/services`) so `NAV_CLOSURE_ORPHAN_PAGE:/services` stays its finding.
- Catches: the vacuous-pass bug (#646) and a regression where a linked
  indexable page is flagged.
- Command: `bun run test:nav-closure`.
- Size: seconds. Rerun: any change to verify-nav-closure, lib/link-resolution
  or the fixtures.
- Red at planning: new self-test cases fail today (`spec-absent` variant
  exits 0 with `closure not asserted`; `self-link`, `mutual-island`,
  `linked-orphan` fixtures do not exist yet).

### C2 — base + relative link passes the real CLI (#662)

- Boundary: real `node .claude/skills/dev-build-astro/scripts/verify-nav-closure.js`
  argv from `bun:test` in `.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts`.
- Before: spec-href `/docs/products/widget-a` never matches built pathname
  `/docs/products/widget-a`? Under the old rule the resident set held
  `/products/widget-a` (normalizeRouteHref) vs built `/products/widget-a`,
  so the bug was relative-link-vs-base resolution; today a spec href
  `/products/widget-a` is resident while the served path is `/docs/...`.
- After: fixture `base-relative` (`base: /docs`, `index.html` links
  `href="grid/products/widget-a"` relative to `/docs/`, plus a `grid/`
  index) -> exit 0, no intent file. Product page is reachable only through
  the relative anchor.
- Catches: `fileUrl` base-prefix keying and `hrefTarget` relative-URL
  resolution being dropped or mis-keyed.
- Command: `bun test .claude/skills/dev-build-astro/test/nav-closure-cli.test.ts`.
- Size: seconds. Rerun: same trigger as C1.
- Red at planning: fixture and test do not exist; the same run under the old
  script exits 0 vacuously, so the red evidence is the new fixture's failure
  under `test:nav-closure` plus the missing test file.

### C3 — self-linked page is an orphan

- Boundary: self-test case `self-link` (`dist/{index.html, island/index.html}`;
  `island` carries only `<a href="/island">`, `index.html` no anchor).
- Before: spec membership made the page resident; nothing judged links.
- After: exit 1 `NAV_CLOSURE_ORPHAN_PAGE:/island`.
- Catches: self-links counted as inbound coverage.
- Command: `bun run test:nav-closure`. Seconds. Red at planning (case new).

### C4 — mutual island both fail

- Boundary: self-test case `mutual-island` (`a/index.html` and
  `b/index.html` anchor each other; `index.html` anchors neither).
- Before: spec declared them resident.
- After: exit 1 with both `NAV_CLOSURE_ORPHAN_PAGE:/a` and
  `NAV_CLOSURE_ORPHAN_PAGE:/b` in stderr.
- Catches: a reachable-set that treats any inbound link as enough, and a
  walk that starts mid-graph.
- Command: `bun run test:nav-closure`. Seconds. Red at planning (case new).

### C5 — intent accepted when unreachable, stale when reachable

- Boundary: `declared-exclusion` (exit 0, exclusion log) and
  `stale-exclusion` (`/old` now anchored on `index.html`; exit 1
  `NAV_CLOSURE_INTENT_STALE:/old:reachable`).
- Before: stale meant spec-resident (`:nav-resident`).
- After: stale means reachable from `/` over anchors; unreachable intent
  routes remain valid entry points.
- Catches: intent entries silently dead (not seeded) or never flagged.
- Command: `bun run test:nav-closure`. Seconds.
- Red at planning: `stale-exclusion` fails today only in the reason string
  (`:nav-resident` vs `:reachable`); recorded as the deliberate reason
  rename, and its new anchor layout fails the old rule anyway (no longer
  nav-resident under spec? still nav-resident — the red evidence is the
  changed expected token plus the new `spec-absent`-independent walk).

### C6 — emdash fixture builds pass the real gate

- Boundary: the three test files that run `run-gates.ts` end-to-end on
  fixture builds: `route-fidelity.test.ts` (spec present),
  `spine.test.ts` (no spec), `simple-banner.test.ts` (no spec);
  `test:mpa-navigation` covers the astro consumer (empty maps dir).
- Before: gate reads spec residency, never anchors; fixture pages are
  linked only through `_navigation-spec.json` hrefs and rendered `<span>`s.
- After: every indexable built route is reachable by anchors (nav items now
  real `<a>`) or listed in `.navigation-closure-intent.json` (collection
  detail pages).
- Catches: the check passing when no human-visible link exists (#646's real
  shape on converted sites).
- Commands: `bun test .claude/skills/dev-build-emdash/test/route-fidelity.test.ts`,
  `bun test .claude/skills/dev-build-emdash/test/spine.test.ts`,
  `bun test .claude/skills/dev-build-emdash/test/simple-banner.test.ts`,
  `bun run test:mpa-navigation`.
- Size: minutes to ~10 min each (real `astro build` + browser-backed gates;
  spine also replays recordings). Rerun: any fixture or gate change; each is
  a known-slow suite, one run each.
- Red at planning: `route-fidelity`/`spine`/`simple-banner` are green at
  head under the old rule (baseline recorded in readiness); their red is
  demonstrated by the new gate failing on the unchanged fixture — a
  deliberate break is shown by running the new verify-nav-closure on the
  fixture dist before the fixture edits land? The fixture edits land in the
  same commit; the red evidence is the criterion-1/2/3/4 reds plus a
  `nav-closure` finding against the copied fixture dist (documented run).

### C7 — malformed spec exits SPEC_INVALID; no spec still checks

- Boundary: kept self-test cases `malformed-spec`, `footer-action-*`,
  `desktop-action`, `consent-open` assert `NAV_CLOSURE_SPEC_INVALID`;
  `spec-absent` rewrite (C1) proves the no-spec walk.
- Before/after: validation order unchanged (spec -> intent -> walk);
  no-spec no longer skips the walk.
- Catches: spec validation being dropped or reordered after reachability.
- Command: `bun run test:nav-closure`. Seconds. Existing cases already prove
  the invalid half; the no-spec half shares C1's red.

### C8 — self-link member is an orphan; one other-source row is not (#683)

- Boundary: `bun test` temp crawl bundle in `sitemap-membership.test.ts`:
  member `/self/` with only `<member -> member>` Hyperlink rows (one plain,
  one `#frag` variant) and `Inlinks` = row count -> `orphans` holds it;
  member `/linked/` with one row from `/` -> neither orphan nor incomplete.
- Before: `Inlinks === 0` rule — `/self/` with Inlinks 2 was never an
  orphan.
- After: row-based rule names it once in `orphans` and `findings[]`.
- Catches: Screaming Frog counting self-links in Inlinks (#683).
- Command: `bun test .claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`.
- Seconds. Rerun: mapper or test change.
- Red at planning: new cases fail — old rule emits no orphan for `/self/`
  (Inlinks 2).

### C9 — short rows are "link export incomplete"; missing Source is one gap

- Boundary: same temp bundle — `/self/` above but with `Inlinks` 5 >
  `hyperlink_rows` 2 -> `link_export_incomplete`, not `orphans`, not
  `findings[]`; a link export without `Source` -> exactly one
  `data_not_available`.
- Before: `Source` not required, no incomplete list exists.
- After: section carries `link_export_incomplete: [{address, facts,
  hyperlink_rows, internal_all_inlinks}]`; `LINK_REQUIRED_COLUMNS` includes
  `Source` so the existing gap path fires with `missing: ["Source"]`.
- Catches: partial exports producing false orphan claims.
- Command: same `bun test`. Seconds.
- Red at planning: no `link_export_incomplete` key exists today.

### C10 — triage-rule-edges stays `/orphan/`; all others go incomplete

- Boundary: existing test on the committed bundle, expectations rewritten:
  `orphans` exactly `[/orphan/]`; `link_export_incomplete` contains `/`,
  `/about/` and every `desc*` member (10 addresses: `/`, `/about/`,
  `desc155|156|160|161|170|69|70/` = 9 — the bundle's single Hyperlink row
  is ` / -> /about/ ` so `/about/` rows=1 < Inlinks=3; all desc members
  rows=0 < Inlinks=2; `/` rows=0 < Inlinks=5; `/orphan/` rows=0 = Inlinks=0
  -> orphan).
- Before: old rule put nothing in incomplete (no such list) and the orphan
  set was the same `/orphan/` — the discriminating expectation is the new
  list.
- Catches: the old `Inlinks === 0` rule hiding partial exports.
- Command: same `bun test`. Seconds.
- Red at planning: `link_export_incomplete` undefined today; also orphans
  still `[orphan]` under old rule — red evidence is the missing list.

## Plan-run record (this pass)

Grants: none; no covered operations ran. Count lines: none required.

Test commit: `a4fc574f15` on the leaf branch (fixtures + self-test cases +
CLI test + membership cases, before any product code).

- `akrogon run-check --name nav-closure-red -- bun run test:nav-closure`
  -> exit 1, `check-nav-closure-red-1794988985089-1166538.log`.
  Reds: `spec-absent expected exit 1, got 0`; `spec-absent-linked expected
  output nav-closure: ok`; `self-link expected exit 1, got 0`;
  `mutual-island expected exit 1 with orphans /a and /b, got 0 []`;
  `base-relative expected exit 0, got 1` (NAV_CLOSURE_ORPHAN_PAGE:/grid,
  /grid/products/widget-a — the #662 residency-vs-base defect);
  `stale-exclusion expected finding ...:reachable` (got `:nav-resident`).
  All other cases green under old code.
- `akrogon run-check --name nav-closure-cli-red2 -- bun test ./.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts`
  -> exit 1, `check-nav-closure-cli-red2-1794989008367-1181092.log`:
  CLI exits 1 with NAV_CLOSURE_ORPHAN_PAGE:/grid and
  /grid/products/widget-a under the old spec-residency rule. (First run
  `check-nav-closure-cli-red-1794989002864-1178402.log` failed on a missing
  `--dist-root` flag; the flag was added to the test.)
- `akrogon run-check --name sitemap-membership-red -- bun test ./.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`
  -> exit 1, `check-sitemap-membership-red-1794988996448-1177078.log`:
  4 fails — triage bundle missing `link_export_incomplete` list; the two
  link-row orphan-rule cases (`/self/` not flagged, no incomplete list);
  `Source`-less link export emits no gap. Old-rule passes hold: g2b bundle
  57 members, idempotent rerun, all other gap cases.

Condition-violation demonstrations (temporary edits, discarded before the
test commit):

- CC1 (`akrogon run-check --name cc1-violation`,
  `check-cc1-violation-1794989060370-1208524.log`): dropping the
  "already reachable" stale check -> `stale-exclusion expected exit 1,
  got 0`.
- CC4 (`akrogon run-check --name cc4-violation2`,
  `check-cc4-violation-1794989068468-1209019.log`): skipping spec shape
  validation -> `malformed-spec`, `footer-action-*`, `desktop-action`
  `expected exit 1, got 0`; also `closed-graph`, `trailing-slash`,
  `consent-open` flip to 1 because spec residency disappears with the
  validator (recorded; that coupling is itself replaced by anchors).
- CC2/CC3/CC5: demonstrated by the missing-behavior reds above (the kept
  state does not exist yet, so the planned run is the violation
  demonstration).
- CC6: `check-sitemap-membership-red-1794988996448-1177078.log` — no
  `link_export_incomplete` list exists today.
- CC7: traced only (code path `continue`s before row checks); the
  criterion-10 bundle assertions keep bad members out of every list.
- CC8: no case needed; no model or paid stage under test.

## Kept-green checks (not done-criteria; run because the leaf touches them)

- `bun run test:href-gate` — byte-identical behavior after the move; the
  self-test's own fixtures unchanged.
- `bun run test:mpa-navigation` — nav-closure consumer with empty maps.
- `bun test .claude/skills/dev-build-emdash/test/gates/run-gates.test.ts`
  — gate runner untouched but shares the registry file.
- `bun test .claude/skills/test-audit-technical-seo/test/ingest-recording.test.ts`
  — recorded outputs replay only; must stay green proving no mapper rerun.
- `bun run test:nav-closure` — covers all self-test cases.

## Limitations carried

- `subroutines/validation/spider-findings-ingest.md` still describes the old
  `Inlinks` is 0 rule and omits `link_export_incomplete` — it is a recorded
  model input, so it stays unedited until a re-record under operator grant.
  Report must name this.
- `docs/consumer-design-notes.md` documents the section shape without the
  new field — same freeze reason (named in report).
- Edges accept only what resolves to a built page (literal redirect-source
  to a built terminal, or direct). A link through a `variant-of` pathname
  stays an orphan under nav-closure and a `variant-of` missing under
  href-gate — one defect, two findings, consistent.

## Test files the plan adds/changes (committed on the leaf branch before product code)

- `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/` — new
  `linked-orphan`, `self-link`, `mutual-island`, `base-relative`; rewritten
  `spec-absent`, `stale-exclusion` (anchor + `:reachable` token),
  `closed-graph`, `root-route`, `noindex-auto-exempt`, `trailing-slash`,
  `declared-exclusion`, `orphan-page`, `consent-open`, `malformed-*`,
  `dangling-target` + `format: 'directory'` origin records.
- `verify-nav-closure.js` self-test case list updated alongside.
- `.claude/skills/dev-build-astro/test/nav-closure-cli.test.ts` (new).
- `.claude/skills/test-audit-technical-seo/test/sitemap-membership.test.ts`
  — new cases + rewritten criterion-2 expectations (carries `Test-Change`
  trailer on the commit touching the existing file).

## Red-check note

Any red with no cause in the leaf's diff: one `akrogon run-check` retry;
still red -> `akrogon verify --known-red` judgment; agreed base reds are
filed via seed-issue. `test:mpa-navigation` already exits 1 at base on
pre-existing Check 26 SITEMAP_FINALIZER_STALE (recorded in readiness);
a repeat there is judged against the same named check, and its
`nav-closure=pass` line is what this leaf must keep green.
