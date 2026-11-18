# Map A: built-output-gates

Written by A before reading any other seat's map. Head is main at `def6a2465a` (2026-11-18).

## Seeds at head

- #646 reproduces: `verify-nav-closure.js` `verifyProject` returns 0 with "closure not asserted" when `_navigation-spec.json` is absent; self-test case `spec-absent` (status 0) pins it; the gate description in `verification-gates.json` (`nav-closure`) accepts it.
- #662 reproduces: `verifyProject` flags every expected route that is neither nav-resident nor in `.navigation-closure-intent.json`; it never reads a built link.
- #683 reproduces: `map-sitemap-membership.ts` orphan branch tests `Number(ic(internal, "Inlinks")) === 0`; it already reads the link export but not for this decision.
- #647 partial. `aef9445676` deleted Checks 10, 12, 13 and fixed Check 8. At head `pre-page-gate.md` (`## ... Automated check`) runs the verifier without `--composition-maps-path` (since `2eece96b47`, 2026-10-29), so Checks 16 and 18 skip there ("Composition maps not provided — skipped"). Check 19 (`lib/architecture/css-checks.js` `checkCascadeLayerDiscipline`) still reads each file under `src/styles/` alone and ignores `@import "./x.css" layer(name)`: reproduces. The probe `astro build` and `PAGE_MAP_BINDINGS_INVALID` are not a step in `pre-page-gate.md`; open question whether any framework step runs a build there.
- #651 reproduces: `data-extractor.ts` `extractDataFiles` walks `_approved/` when present and skips by a list (`shared/`, `_` names, `.ts`, `ANALYTICS_SINK_PATH = 'src/data/analytics.public.json'`); the sink skip compares the repo path, which is `src/data/_approved/analytics.public.json` under the mirror; `ui/` has no skip; `route-pairing.ts` `pairDataFilesToRoutes` throws `PAIRING_UNMATCHED_FILE`.
- #654 reproduces: `verify-href-gate.js` `frontmatterPrerendered` uses `source.indexOf('---', 3)`. Same class: `lib/architecture/composition-checks.js` `extractRenderOrder` uses `pageContent.split('---')` (Check 16 render order). A correct line-anchored reader already exists: `lib/architecture/scan-helpers.js` `splitFrontmatter`. `dev-build-emdash/scripts/lib/route-families.ts` has its own `indexOf("\n---")` readers.
- #655 reproduces: `verify-schema-conformance.js` `inspectRoutes` looks up `plan.routes[record.route]` with `record.route` from `fileRoute` (`/x.html` under format `file`), while plan keys are `/x/`. `verify-href-gate.js` already maps built files with `fileUrl(rel, policy)` from `_shared/libraries/file-route`.
- #660 reproduces: `resolveTokens(pattern, routeTokens)` reads only per-route tokens; `schema-plan/index.js` route parsing copies only `binding.tokens`; the producer rule (`ecommerce-schema-recommendation.md`, `routes` bullet) says set known values per route; nothing checks it.
- #657 reproduces and is wider than reported: `document.addEventListener('pageshow'|'pagehide')` in `kit/pattern-layout-template.astro`, `kit/typed-header-template.astro` (header menu), `kit/emdash/pattern-emdash-layout.astro`, `libraries/motion-mount-guide.md`, `libraries/astro-syntax-quickref.md`, `scripts/migrate-to-baseline.js` (writes it into sites), `scripts/verify-mockup-prefix.js` (asserts it), `verify-astro-architecture.js` self-test literal, and Check 23 `lib/architecture/motion-check.js` `checkMotionMount` regexes, which fail a site that uses `window`. The MPA test fixture (`test/mpa-navigation/src/layouts/BaseLayout.astro`, `NavMenu.astro`, `ContactForm.astro`) copies it too, while its e2e (`e2e/mpa.spec.ts`) already listens on `window` and drives a real bfcache back/forward in Chromium.

## Root mechanisms

1. Reachability judged from declarations or a count, not from real links (#646, #662, #683). The build gate models closure as nav residency plus a hand-kept exclusion file, so it passes real orphans when the spec is absent and fails linked products when it is present. The audit counts `Inlinks`, which includes a self-link. Both sides want one rule: an indexable page that no other page links to with a hyperlink is an orphan.
2. A gate compares two forms of the same identity without the shared resolver (#655 route form, #660 id token values). The build's URL policy (`readUrlPolicy` + `fileUrl`) already gives the route and site URL; the verifier uses neither.
3. Hand-written parsers of the same syntax, each slightly wrong (#654 fence, `extractRenderOrder` fence, Check 19 CSS that ignores `@import ... layer()`). One correct reader exists for the fence.
4. A kit literal copied into many files and pinned by a source regex check (#657). The check locks the defect in and blocks the fix.
5. Page data identity inferred from a directory walk plus a growing skip list, not from the page map that names page data (#651). The #458 skip was one more list entry and missed the mirror path.

## Systems pass

- Stocks: built-output gates that each re-parse dist or source on their own (nav-closure, href-gate, schema-conformance, architecture checks); at least six route normalizers (`normalizePathname`, `normalizeRouteHref`, page-map `normalizeRoute`, `fileRoute`, `fileUrl`, `routeFromPageFile`); hand-kept exclusion stocks (`.navigation-closure-intent.json` rows, render-coverage skip list); self-test cases pinning current behavior (`spec-absent` pass, Check 23 literals, `verify-mockup-prefix.js` assertion).
- Flows in: each escape adds an exclusion or skip (#458 skip; Korvat regenerates one intent row per product every build). Flows out: none; no gate or exclusion is ever retired.
- Reinforcing loop R1, exclusion accretion: a gate with the wrong model fails a correct build, the agent adds exclusions or residue acceptance, the gate stays wrong, the next site adds more exclusions. R2, self-pinning: the self-test pins the wrong behavior (`spec-absent`, Check 23), so the fix must first defeat the test, which raises the cost of fixing and keeps the defect.
- Balancing loops that under-correct: the post-launch technical SEO audit catches orphans the build gate passed (#646), but its own rule misses self-linking orphans (#683), so the late catch is also leaky. Residue acceptance corrects the run, never the gate.
- Essence: built-output gates should judge the built site through the one shared identity the build already has (URL policy and `fileUrl`, the page map, the built link graph), and delete checks that restate a kit literal or a hand-kept list. No new library: the walk, `fileUrl` and `splitFrontmatter` already exist.

## Forks, next first

### F1 · Where does the build-side orphan rule live, and does nav-closure survive?

- Pick (A): add the orphan finding to `verify-href-gate.js`, which already walks every built page's anchors and resolves each href to a built page under the URL policy; an indexable built page (from the sitemap slice's expected set, `/` excluded) with no resolving href from a different built page fails. Delete `verify-nav-closure.js`, its gate entries in `dev-build-astro/verification-gates.json` and `dev-build-emdash/verification-gates.json`, the `.navigation-closure-intent.json` contract (gate args, `post-build-gate.md` lines, `docs/validation.md`, `docs/canonical-data-sources.md`, emdash route-fidelity test use) and its fixtures. Reason: one walk, one route identity, no hand-kept list (2a, 3a). Cost: href-gate gains a finding; nav-spec validity (`NAV_CLOSURE_SPEC_INVALID`) loses this gate as a reader, so the plan must name its remaining owner or accept deletion.
- Rejected: rewrite nav-closure to read dist links (a second anchor walk and second route resolver, which is the copy problem again). Keep the intent file as an override (a hand list that goes stale with the catalog, #662). Fail closed when the spec is absent (blocks older sites and still ignores links, against 5a).
- Evidence: better-than-training · `verify-nav-closure.js` `verifyProject`, `verify-href-gate.js` `verifyProject` and `builtPageSet` · 2026-11-18. Operator: signposts 2a, 3a, 5a.
- Pitfalls: a deliberately unlinked indexable page (ad landing page) now fails; removed by the rule itself (make it `noindex` or link it, the same answer the audit gives) and named in the gate description. Links that only appear through a 200 rewrite or a server route; the plan decides whether a rewrite target counts, proved by a fixture case. Pages linked only from noindex pages still count as linked: the rule says "from a different built page", stated in the description.
- Missing question: does anything else read `_navigation-spec.json` validity that would lose coverage? (Plan question, inspected at charting.)

### F2 · What is the audit-side orphan rule?

- Pick (A): in `map-sitemap-membership.ts`, a member is `sitemap_only_orphan` when the link export has no `Hyperlink` row whose Destination is the member and whose Source differs from it; `Inlinks` stops deciding. Same rule words as F1. Cost: depends on the link export's `Source` column being present; the script already requires the link export.
- Rejected: `Inlinks <= 1` (wrong for a page with one real inlink and no self-link). Ask Screaming Frog to ignore self-links (a crawl setting the audit cannot enforce on recorded exports).
- Evidence: seed #683 crawl rows; `map-sitemap-membership.ts` orphan branch; `test/sitemap-membership.test.ts` exists · 2026-11-18. Outside doc on SF `Inlinks` semantics still to be read.
- Pitfalls: link export rows typed other than `Hyperlink` (canonical, sitemap, rel=next) must not count; a done-criterion case with self, canonical and sitemap rows only.

### F3 · How does schema conformance compare routes and fill id tokens?

- Pick (A): key built pages by `new URL(fileUrl(rel, policy)).pathname` and plan routes by the same policy transform, so `/x/` and `x.html` meet; derive `[site-url]` and `[current-url]` from the build's URL policy and the route, so plans need not repeat them per route. Plan-supplied per-route values still win for other tokens. Reason: reads the one source instead of a copy (3a). Cost: the plan's Token Sources site URL is no longer compared; site URL correctness stays with the existing site-url check (`lib/architecture/site-url-check.js`).
- Rejected: plan-wide `tokens` block in `schema-plan` (new field, parser plus three producers change, still a copy). Producer repeats per route and parser refuses unbound id tokens (194 copies per plan).
- Evidence: `verify-schema-conformance.js` `resolveTokens`, `inspectRoutes`; `_shared/libraries/file-route` `fileUrl`; `schema-plan/index.js` route parsing; three producers use `[site-url]` (local, national, ecommerce) · 2026-11-18.
- Pitfalls: a plan route key with no trailing slash vs one with (both normalize); a plan route that is truly absent still reports `SCHEMA_PLANNED_ROUTE_MISSING` (existing case kept as the break case).

### F4 · One frontmatter fence reader?

- Pick (A): `frontmatterPrerendered` and `extractRenderOrder` use the existing line-anchored `splitFrontmatter`; nothing else in dev-build-astro hand-splits a fence. Scope note: emdash `route-families.ts` readers are line-anchored at the start and are a separate skill; leave unless a consultant shows the same failure there.
- Rejected: patch `indexOf('---', 3)` to `indexOf('\n---', 3)` in place (fixes one copy, leaves the other).
- Pitfalls: a file whose closing fence is the last line with no newline; `splitFrontmatter` needs a trailing newline. A done-criterion case.

### F5 · What replaces Check 23's lifecycle regexes when the kit moves to `window`?

- Pick (A): move `pageshow`/`pagehide` listeners to `window` in the kit layout, typed header, emdash layout, guides, `migrate-to-baseline.js` and the MPA fixture copies; delete Check 23's three lifecycle regexes and the `verify-mockup-prefix.js` literal assertion (they read source text and cannot prove an event fires, 2a); prove the behavior in the existing Playwright `test/mpa-navigation/e2e/mpa.spec.ts` bfcache scenario: after Back restores from bfcache, motion init has re-run. Cost: an existing slow e2e gains one assertion.
- Rejected: rewrite the regexes to accept `window` (still pins a literal, 4a). Delete Check 23 entirely (its import and file-presence parts are separate claims; the plan may judge them under 2a).
- Evidence: WHATWG HTML spec fires `pageshow`/`pagehide` at the Window (to probe in headless Chromium at charting); `e2e/mpa.spec.ts` already uses `window.addEventListener('pageshow')` · 2026-11-18.
- Pitfalls: already-built client sites keep the `document` form; `migrate-to-baseline.js` is the recovery path (5a) and writes the `window` form.

### F6 · How does render coverage know which files are page data?

- Pick (A): pair from the page map: the data files are the `data_file` entries of `.page-map.json` (resolved under `_approved/` when the mirror exists); a file the map does not name is not page data and is not read; delete the skip list and the `PAIRING_UNMATCHED_FILE` "not named" halt. Keep the halt for a named file whose route has no built page. Reason: the page map is the one source (3a, 2a). Cost: a page data file the map forgot is no longer caught here; the page-map writer owns completeness.
- Rejected: add `_approved/`-relative sink and `ui/` skips (R1 again). Stop mirroring non-page files in `approved-page-data.js save` (still a second list).
- Pitfalls: page-map paths vs mirror paths must map one way; a done-criterion case with the Korvat shape (page files, `ui/*.json`, sink) in a synthetic fixture.

### F7 · Check 19 and the `@import ... layer()` case

- Pick (A): repair, because Check 19 is the only owner of a real property (unlayered first-party CSS beats Tailwind v4 utilities): a stylesheet reached from the entry stylesheet only through `@import "<file>" layer(<name>)` is layered; files under `src/styles/` that no entry imports are judged as now. Rejected: delete (nothing else catches it); judge dist CSS (pre-page has no dist).
- Evidence: CSS Cascade 5 `@import ... layer()` puts the whole imported sheet in that layer (primary spec, to cite).

## Split

One epic or flat issues, all in repo `framework`, no `blocked-by` between them:

1. `orphan-links` issue: `built-link-orphans` (F1; owns `verify-href-gate.js` orphan finding, deletes nav-closure and intent contract) and `crawl-self-link-orphans` (F2; owns `map-sitemap-membership.ts`). Independent.
2. `schema-route-identity` (F3; owns `verify-schema-conformance.js`).
3. `astro-fence-reader` (F4; owns `frontmatterPrerendered`, `extractRenderOrder`). Touches `verify-href-gate.js` like leaf 1; file overlap is not a dependency.
4. `bfcache-window-events` (F5; owns kit layouts, guides, migration, Check 23 lifecycle part, MPA fixture and e2e assertion).
5. `page-map-data-pairing` (F6; owns `data-extractor.ts`, `route-pairing.ts`).
6. `layer-import-check` (F7; owns `css-checks.js`).

## Operations and key parts to probe

- No outside operation.
- Key parts: existing self-tests and suites at head (`verify-href-gate.js --self-test`, `verify-nav-closure.js --self-test`, `bun run test:schema-conformance`, `test/sitemap-membership.test.ts`, `validators:verify-render-coverage-fixtures`, `verify-astro-architecture.js` self-test, `test:mpa-navigation` with installed Playwright Chromium); Chromium dispatch of `pageshow` at window, not document (free headless probe).
