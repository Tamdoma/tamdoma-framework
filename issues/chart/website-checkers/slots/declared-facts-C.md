# Slot C blind notes: declared-facts (Q1 to Q6)

Evidence tiers used below: T1 = live source read this session, 2026-10-29. T2 = self-test run this session, 2026-10-29. T3 = INTAKE.md reports (#483 #484 #485 #490 #491, unverified consumer logs).

## Q1. How do checks 16, 17, 18 and composition coverage find a composition's page, data file and rendered component? (#483)

### Pick

Resolve through declared records. Delete every name guess. One resolver per fact, shared by all four checkers:

1. Custom page file: composition `page` (required route, `design-create-compositions/kit/contracts.md`) mapped through Astro's own file-route rule: `/gljive/vrganji/` gives `src/pages/gljive/vrganji.astro` or `src/pages/gljive/vrganji/index.astro`, and `/` gives `src/pages/index.astro`. This is a platform rule, not a guess from the composition file name, and it works before any build exists. Check 18 then only asks: does the resolved file exist and is it not a `[param]` route file.
2. Rendered component: section `component` plus `variant` resolved through the component map. `variant: "image"` follows `imageVariant` to the image entry, then `astroComponent` names the tag (`design-create-components/kit/contracts.md`). Delete `compIdToPascalVariants` and its plural-s guessing.
3. Data file (coverage, custom and template): the `.page-map.json` entry for the route. Its `data_file` is the file the page actually imports, written from `.page-bindings.json` (`kit/pattern-page-map-writer.cjs`, page-assembly steps 7 and 8). Delete `src/data/pages/<slug>.json` and `src/data/<templateType>(s)/`.
4. Template dynamic route: no record links `templateType` to a route file (page-map `template` is the layout, not the type). Find it by declared content, not name: a `[param]` route file whose rendered tags match the template's resolved `astroComponent` set. Member data files then come from page-map entries whose `sources` include that route file. Delete the `guide/` directory and file-name search.
5. Check 17 split: search the page file and the resolved component's `astroComponent` file. `maxParagraphs` is declared on the component, so the component is a legal place for the split. Search both files, report the file that lacks it only when neither has it.

Reason: every fact above is already written down by its producer. Each deleted guess removes a whole class of false findings, not just the klobuk shapes. Cost: one shared resolver module, coverage gains a `.page-map.json` input, and the coverage fixture materializers must write a page-map entry (see Pitfalls).

Tests that prove the pick:

- New self-test in `verify-astro-architecture.js` style (it has `--self-test-*` runners today, none for checks 16 to 18): nested-hub custom page, `variant: "image"` hero, `[hub]/[slug].astro` template, split inside component. All must pass, plus a missing-page negative that must still fail.
- Coverage fixture runners, all existing and all must stay green after their materializers add page-map entries: `verify-n1-content-source-fixtures.js`, `verify-section-required-fields-fixtures.js`, `verify-extract-template-family-fixtures.ts`, `verify-image-prop-wiring-fixtures.js`, `verify-canonical-data-source-fixtures.js`, `verify-section-content-purity-fixtures.js`, `verify-approved-page-data-fixtures.ts`.
- `verify-page-map.js --self-test` (T2: PASS today) proves the page-map input shape coverage would read.
- `dev-build-astro/test/mpa-navigation/run.js` runs coverage against a real built fixture with `.page-bindings.json` shipped.

Consumers that break if done badly: the seven coverage fixture runners above (they materialize `src/data/pages/<slug>.json` with no page file and no page-map; a hard page-map requirement with no materializer update fails all of them). `verify-astro-architecture.js` also runs at the pre-page gate with `--composition-maps-path` before page assembly finishes, so checks 16 to 18 must not require `.page-map.json`; my pick does not.

### Rejected

- Widen the file-name heuristics (nested dirs, dynamic prefixes, variant suffixes): keeps the guessing loop that produced #483, #453 and #248. Each new IA shape becomes a new false finding.
- Drop checks 16 and 18: rejected at the map (X3, carried). They catch real drift once resolution is fixed.
- Resolve custom pages through `.page-map.json` too: page-map is written at `astro:build:done` in finalize. Checks 16 to 18 also run pre-build (pre-page-gate), where no page-map can exist. One resolver that needs a build would force a second pre-build path.

### Evidence

- T1, `composition-checks.js`: `relPage === slug` matching in checks 16, 17, 18; template route search by `typeLower` directory or file name; check 17 greps only the page file for the split. Read 2026-10-29.
- T1, `verify-composition-coverage.js`: custom data file is `src/data/pages/<basename>.json`; template members expected under `src/data/<templateType>(s)`. Read 2026-10-29.
- T1, `kit/pattern-page-map-writer.cjs` and `subroutines/phases/page-assembly.md` steps 7 and 8: binding is `{route, data_file, template, sources}`, `sources` lists the route file plus data and template, one binding per collection entry. Read 2026-10-29.
- T1, `design-create-compositions/kit/contracts.md`: `page` required ("URL path for this page"), section `variant` is `base | image`. `design-create-components/kit/contracts.md`: `astroComponent`, `imageVariant`, `imageVariantOf`, `contentArea.maxParagraphs`. Read 2026-10-29.
- T1, `subroutines/phases/pre-page-gate.md`: `verify-astro-architecture.js --composition-maps-path` runs before page assembly completes. Read 2026-10-29.
- T1, `verify-n1-content-source-fixtures.js` materializer writes `src/data/pages/<slug>.json` and no page-map. Read 2026-10-29.
- T3, #483: 18+ false findings, split inside `SectionWhatItIs`, hero rendered as `SectionHeroImage`.

### Pitfalls

1. Page-map `data_file` points at `src/data/_approved/pages/[slug].json` (page-assembly step 7), while coverage today reads `src/data/pages/<slug>.json`. If those are different files, coverage changes which file it judges. Removed by: the leaf first proves on one built fixture (mpa-navigation) that the page-map `data_file` carries the `sections` wrapper coverage checks. It is the file the page imports, so it is the right one to judge either way.
2. Two templates sharing the same component set make the dynamic-route match ambiguous. Removed by: report ambiguity as a finding naming both templates, never pick the first match silently.
3. A composition `page` route served by a dynamic route (custom page under `[hub]/`) resolves to no static file. Removed by: check 18 already forbids exactly this for CUSTOM pages, so "no static file, dynamic file covers the route" stays a check 18 finding with the route named, while checks 16 and 17 use that dynamic file instead of reporting the page missing.
4. Coverage run standalone (fixture runners) has no build. Removed by: materializers write the one-entry page-map from data they already hold (slug, data path, composition `page`). No fallback path in the verifier.

### Unasked question

Why do three records name a page's data file three ways (`src/data/pages/`, `src/data/_approved/pages/`, page-map `data_file`), and which skill owns deleting the two that lose? The fork fixes the checkers; the duplicate producers stay.

## Q2. How does the navigation spec carry a footer entry that runs an action instead of opening a route? (#484)

### Pick

Explicit link-or-action entry in navigation-spec-v1, closed action list with one member today: `consent-open`. Keep the shape the consumer already writes: `{label, href: null, action: "consent-open"}`. `invalidLink` accepts an entry only when exactly one of these holds: `href` is a string and no `action`, or `href` is null and `action` is in the closed list. Both set, neither set, or an unknown action stays invalid.

Nothing else in the closure path changes: `collectNavigationClosureHrefs` already skips a non-string `href`, so `verify-nav-closure.js` needs no edit. Two more places must move with the validator, both small:

1. `projectRelatedPageRoutes` in the same `lib/navigation/index.js` calls `normalizeRouteHref(link.href)` over footer links and would crash on `null`. Filter to string-`href` links there, same rule as `addHref`.
2. The render side gets its declared fact in the consent lifecycle: `consent-lifecycle.md` names the reopen control (a button carrying one declared marker, symmetric with `data-consent-accept`) and states the banner or CMP wiring listens for it. Today no framework text names a reopen control, so a spec-only fix makes the gate pass on a button that may do nothing on the next site.

Reason: the entry is a distinct kind, so the spec says so in one field with a closed list. Cost: validator branch, one filter, contract lines in `design-create-compositions/kit/contracts.md` (Navigation Spec Schema), `composition-validator.md`, `typed-nav-rendering.md`, and `consent-lifecycle.md`.

Tests that prove the pick:

- `verify-nav-closure.js --self-test` (T2: PASS today) plus two new fixtures beside the existing ten: action entry passes, unknown action fails as `NAV_CLOSURE_SPEC_INVALID`. `malformed-spec` must keep failing.
- `verify-canonical-data-source-fixtures.js` exercises `projectRelatedPageRoutes`; add a footer action entry to one fixture so the `null` crash is covered.

Consumers that break if done badly: `projectRelatedPageRoutes` (crash above, and it is the reference implementation build agents copy for the related-page-routes projection). `dev-build-emdash/scripts/build-seed.ts` coerces a missing footer `href` to `"#"`, so an action entry would seed as a dead `#` menu item; out of this leaf's files, but the leaf should name it so it is not silently shipped.

### Rejected

- Any entry with an `action` string is skipped: open list. A typo (`consent-opn`) passes the gate and renders a dead button. The closed list is one array; it costs nothing.
- Fragment href (`href: "#cookie-settings"`): no spec change, but it lies in the record. It reads as a route to every future reader, lands in related-page projections as a sibling link, and renders as an anchor that changes the URL hash. Saves one validator branch, buys permanent ambiguity.

### Evidence

- T1, `lib/navigation/index.js`: `invalidLink` requires string `href`; `addHref` skips non-string; `classifyNavigationHref` skips non-`/` hrefs; `projectRelatedPageRoutes` maps footer links through `normalizeRouteHref` which calls `href.split`. Read 2026-10-29.
- T1, repo-wide search: no `consent-open` or reopen marker anywhere in `.claude/skills`. `consent-lifecycle.md` section 3 owns grant paths and declares only `data-consent-accept`. Read 2026-10-29.
- T1, `dev-build-emdash/scripts/build-seed.ts`: footer link becomes `toCustomItem(label, link.href ?? "#")`. Read 2026-10-29.
- T2: `verify-nav-closure.js --self-test` PASS, 2026-10-29.
- T3, #484: entry fails every finalize round while the built footer button works.

### Pitfalls

1. Spec accepts the entry but nothing wires the button on future sites. Removed by: the `consent-lifecycle.md` marker line in the pick, so the wiring has a declared owner. A gate that proves the button opens the banner is Q3-shaped runtime work and stays out.
2. Action entries leak into route projections (related pages, EmDash menus). Removed by: the string-`href` filter in `projectRelatedPageRoutes`, and the named EmDash follow-up.
3. Desktop `link` and `cta` items share `invalidLink` with footer links, so the action shape becomes legal in the header too. Removed by: accept that. A header action entry is the same kind; restricting it to the footer adds a rule with no current failure behind it.

### Unasked question

Who checks that a `consent-open` button actually reopens anything? The spec fix proves the entry is well-formed, and no gate in the set clicks it.

## Q3. What does the script-execution gate do on a site whose analytics must wait for consent? (#485)

### Pick

Read the consent block the gate's config already carries (`privacy.consent.mode` and `default`, the same fields `verify-consent-lifecycle.js` reads). When the site starts denied (`simple_banner` or `external_cmp`), grant consent through the site's declared grant path before polling, through the existing blepsis `eval` op:

1. `simple_banner`: eval clicks `[data-consent-accept]`.
2. `external_cmp`: eval dispatches the declared `consent_update` event the bridge listens for.
3. Before granting, one single read (one `eval`, one `network`, no poll loop) records whether the global or loader already fired. On a deny-first site, already-fired is a fail with its own reason. This is the only runtime proof in the set that nothing loaded pre-consent; the static consent-lifecycle gate cannot prove it.
4. Mode `none`, default granted, or no config: today's path unchanged (poll immediately, noop without config).

Reason: the gate then asserts the same behavior the analytics config declares, and the two gates stop contradicting each other. It also proves the grant path works end to end, which no current gate does. Cost: one consent branch in `verifyScriptExecution`, report gains a pre-consent field, and the self-test stub adapter must model a grant (the stub already holds state in a temp file, so the accept eval flips it).

Tests that prove the pick:

- `verify-script-execution.js --self-test` (T2: PASS today, stub-blepsis cases gtm-pass, ga4-pass, retry cases) plus new cases: `ga4-consent-pass` (absent before grant, present after), `ga4-consent-preload-fail` (present before grant), `external-cmp-consent-pass`. Existing cases keep passing because their configs are not deny-first.
- `verify-consent-lifecycle.js --self-test` (T2: PASS today) stays green untouched; it proves the config fields and modes this pick reads.

Consumers that break if done badly: `dev-build-emdash/scripts/gate-script-execution.ts` runs this same script against a live EmDash site, with tests `script-dist-binding.test.ts` and `script-execution-base-url.test.ts`. The EmDash `fixture-simple-banner` site is deny-first, so the new branch runs there too and those tests must stay green.

### Rejected

- Skip the gate on consent sites: deletes the only runtime proof the loader ever fires, on exactly the sites (consent-required regions) where a broken grant path means analytics records nothing forever. The failure mode becomes invisible.
- Seed consent storage before load: the storage key and value format are per-site, undeclared anywhere in the framework. The gate would guess at each site's persistence shape, and even when right it bypasses the grant path, proving nothing about the banner.

### Evidence

- T1, `verify-script-execution.js`: polls `provider.globalExpression` and loader request after navigate with no consent step; already reads the analytics config via `readConfig`; adapter ops are `open_tab`, `navigate`, `eval`, `network`, `stop`. Read 2026-10-29.
- T1, `verify-consent-lifecycle.js`: reads `config.privacy.consent.mode` and `default`; `simple_banner` must start denied with accept wiring, accept marker `data-consent-accept` is a review finding when missing; `external_cmp` requires a `consent_update` listener bridge (`addEventListener('consent_update', ...)`). Read 2026-10-29.
- T1, `subroutines/analytics/consent-lifecycle.md` sections 1 to 3: modes `none`, `simple_banner`, `external_cmp` and their declared wiring. Read 2026-10-29.
- T2: `verify-script-execution.js --self-test` and `verify-consent-lifecycle.js --self-test` both PASS, 2026-10-29.
- T3, #485: gate fails every round on a site passing consent-lifecycle; loader injected only after banner accept.

### Pitfalls

1. A `simple_banner` site without `data-consent-accept` passes consent-lifecycle today (marker is review-only, fixture `simple_banner-marker-review-pass`) but the gate would find nothing to click and fail. Removed by: fail with a named reason (`consent accept control not found`) rather than a timeout. This does promote the marker to required in practice for deny-first sites; name that in the leaf so it is a chosen contract change, not a surprise.
2. Synthetic `consent_update` may not match what a real CMP bridge expects (payload shape). Removed by: dispatch the minimal declared shape only, and let the post-grant poll be the judge; a mismatch fails as loader-absent with the consent step named in the report, which is debuggable. No per-CMP branches.
3. The pre-grant read could race a slow loader that would have fired pre-consent a moment later. Removed by: keep today's post-navigate settle wait before the read, same timing the current first poll uses. It is a single read, so a borderline site can flake once; the alternative (polling to prove absence) proves nothing and costs the full deadline.

### Unasked question

Should the accept marker stop being review-only in `verify-consent-lifecycle.js`, now that a second gate needs it as the grant path? Two gates depending on one marker at two strictness levels is how #485-shaped contradictions start.

## Q4. What background does the text-contrast gate score text against? (#490)

### Pick

Keep the ancestor walk. Add one rule: text whose background cannot be proven by ancestry is `unresolved`, never failed. Concretely, the collector records `position` per layer. Walking from the element up, if an out-of-flow box (`absolute`, `fixed`, `sticky`) appears at or before the first opaque layer, and no opaque layer sits inside that box (earlier in the walk), the painted surface under the text is not the ancestor's, so report unresolved with reason `out-of-flow overlay`. Text with its own opaque background inside the overlay still scores normally.

`aria-hidden="true"` text (on the element or any ancestor) is not scored and not a finding. It is the producer's declared "not content" fact. Count it in the report as skipped so the number stays visible.

Reason: this deletes the false-fail class (203 of 205 fails in #490) by moving it into the unresolved bucket reviewers already triage with screenshots (235 unresolved on the same run). In-flow text keeps full fail signal. Cost: one field per layer in the collector, one branch in `resolveBackground`, one skip counter.

Tests that prove the pick:

- `measure-text-contrast.ts --self-test` (T2: PASS today; mixed and unresolved-only fixture dists, `collector/*` cases) plus new fixture cases: absolute light header over a dark section gives unresolved not fail; absolute box with its own opaque background still scores (and fails when the pair is bad); `aria-hidden` text gives the skipped count and no finding.

Consumers that break if done badly: readers of `.text-contrast-report.json` are `test-verify/subroutines/verify/text-contrast-measurement.md` (the route that runs it) and `dev-build-astro/test/declared-surfaces/e2e.spec.ts`. Adding a skipped counter is additive; changing finding states for overlay text changes verdicts on real sites from fail to pass-with-unresolved, which is the point, but the subroutine text should say overlay text is screenshot-checked.

### Rejected

- `document.elementsFromPoint` paint-order layers: closest to truth, worst price. Needs sample-point choice per text run, disagreement handling, scroll handling for fixed headers, and still lands on unresolved over photos and gradients (the homepage header in #490 sits on a photo). A large collector rewrite to reach the same bucket for the reported case.
- Screenshot pixel sampling: the intake's own hand-check used it, but as a gate it needs image decoding, glyph-edge and anti-aliasing handling, and per-point color picking over photos. Slowest and least deterministic option.

### Evidence

- T1, `measure-text-contrast.ts`: `collectPageEvidence` builds layers from element and each `parentElement` to `<html>`; `resolveBackground` composites over white and already returns unresolved for images, gradients, pseudo backgrounds and opacity below 1. No `position` or `aria-hidden` handling. Read 2026-10-29.
- T2: `measure-text-contrast.ts --self-test` PASS, 2026-10-29.
- T3, #490: 203 header fails at about 1:1 against light body, rendered header measures 16.29:1; 2 fails are the `aria-hidden` decorative hero word; 235 results already unresolved on the same site.

### Pitfalls

1. A real contrast fail inside an overlay header becomes unresolved and stops blocking. Removed by: nothing at gate level, and that is the honest trade. Today those fails are indistinguishable from 203 false ones, so no usable signal is lost; the subroutine line naming screenshot review for unresolved is the mitigation.
2. `sticky` headers paint over different sections as the page scrolls, so no single background exists. Removed by: sticky is in the out-of-flow list, so it reports unresolved, which is correct.
3. A positioned ancestor far above an opaque in-between layer (card inside an absolute panel) would wrongly go unresolved. Removed by: the rule stops at the first opaque layer; an opaque layer inside the positioned box keeps the score.

### Unasked question

Text over a background photo also cannot be proven by ancestry once the photo is a sibling or a lower sibling's layer, not only under overlays. Should any text whose painted-under element is an image be unresolved by the same rule, or is the overlay rule enough for the reported class?

## Q5. Where do producer and reader agree on the root route's spelling? (#491)

### Pick

The reader accepts `""` as `/`. Delete the `entry === ""` clause in `readBuildOriginRoutes` (`_shared/libraries/finished-site-review/site-capture.ts`). Its own normalization already maps `""` to `/` on the next line. Producer unchanged.

Reason: `""` is an Astro platform fact (`pages[].pathname` for the root). One deleted clause fixes every existing `.build-origin.json` and every installed `website/build-origin.cjs` copy immediately. Cost: one clause, one test case.

Tests that prove the pick:

- `test-verify/test/site-capture.test.ts`, `readBuildOriginRoutes` cases: add `routes: ["", "about/"]` expecting `["/", "/about"]`. The existing non-string rejection case must keep throwing.

Consumers that break: none found. `readBuildOriginRoutes` has one caller shape (`run-site-capture.ts` imports from the same module); accepting one more spelling removes a halt, it changes no output for records that already parse. The other routes reader, `measure-text-contrast.ts` `collectRoutes`, already maps `""` to `/`, so the fix makes the two readers agree.

### Rejected

- Producer writes `/`-prefixed routes: does nothing for kit copies already installed in consumer repos or `dist` records already written. It also churns a byte-identical kit pattern (helper-loading check, version-migration tests) to restate what the reader can accept in one clause.
- Both: the producer half buys nothing once the reader accepts `""`, and doubles the touched surface.
- One shared reader via `_shared/libraries/file-route/index.js`: that module projects files to routes and reads URL policy; it does not read `routes[]`. Folding route-list reading into it crosses a CJS and TS boundary to solve a one-clause disagreement.

### Evidence

- T1, `site-capture.ts` `readBuildOriginRoutes`: throws on `entry === ""` before `entry.startsWith("/") ? entry : "/" + entry`, which maps `""` to `/`. Read 2026-10-29.
- T1, `kit/pattern-build-origin.cjs`: `routes: pages.map((p) => p.pathname).sort()` verbatim. Read 2026-10-29.
- T1, `measure-text-contrast.ts` `collectRoutes` and `normalizeRoute`: `""` becomes `/` today. Read 2026-10-29.
- T3, #491: removing the clause locally yielded 29 routes starting `["/", "/404", ...]`.

### Pitfalls

1. An empty string from a genuinely malformed record now reads as the homepage. Removed by: nothing needed. A routes list containing `""` plus no real root would capture `/` and fail downstream as a missing page, which is the correct failure either way; the current halt gives no more protection.

### Unasked question

Two readers of `.build-origin.json` routes already spell normalization two ways (`site-capture.ts`, `measure-text-contrast.ts`). Is route normalization worth one shared function before a third reader appears, or is two the stable count?

## Q6. How does this chart split into leaves?

### Pick

Five independent leaves, one per report, under one issue carrying all five sources. No leaf waits on another, so all five can run in parallel.

Reason: the touched files do not overlap. Q1: `composition-checks.js`, `verify-composition-coverage.js`, coverage fixture materializers. Q2: `lib/navigation/index.js`, nav contracts, one consent-lifecycle.md section. Q3: `verify-script-execution.js` and its stub fixtures. Q4: `measure-text-contrast.ts` and its fixture dists. Q5: `site-capture.ts` and one test. Each leaf proves itself with the existing self-test named above, which fits the carried lock that `cheap` runs no hook or render tests. Cost: five small reviews instead of fewer big ones; Q5 is a one-clause leaf and still worth its own because it unblocks finished-site-review on every site today.

### Rejected

- Group by skill (one dev-build-astro leaf for Q1+Q2+Q3, one test-verify leaf for Q4+Q5): Q1 is the largest change in the chart; bundling makes its review carry two unrelated consent and nav changes, and one leaf's failure holds the other two. Q5 would wait on Q4's fixture work for no reason.
- One leaf for all five: smallest overhead, worst review and worst failure isolation. The shared theme lives in the chart, not in shared code.

### Evidence

- T1, file inventory above, read 2026-10-29: no file appears in two picks except Q2 naming a `consent-lifecycle.md` line while Q3 reads consent config fields in a different file.
- T1, `verification-gates.json`: the five gates are separate entries (composition-coverage, architecture-compliance, nav-closure, script-execution in dev-build-astro; text-contrast and finished-site-review run under test-verify), so each leaf's done-proof is its own gate self-test. Read 2026-10-29.
- Carries, door practice: done-criteria proven by leaf-own tests because `cheap` runs no hook or render-satellite tests.

### Pitfalls

1. Q2 and Q3 both touch the consent story: Q2 declares a reopen marker in `consent-lifecycle.md`, Q3 clicks the accept marker. If the two leaves choose clashing marker names or wording, the contract muddles. Removed by: the one issue carries all five sources, so each leaf brief names the other's marker decision; no code dependency exists between them.
2. Q1's coverage fixture changes could mask a real coverage regression if a materializer is updated wrong. Removed by: keep every existing fixture expectation (exit codes and findings) identical; the materializer only adds the page-map entry.

### Unasked question

All five reports came from one site's finalize and render-verify rounds being run to residue. Is there a leaf-shaped fix for "correct site cannot pass its gates" being discovered only by a full consumer run, for example one built fixture site with a hub IA, a consent banner and an overlay header that runs the whole gate set in this repo?
