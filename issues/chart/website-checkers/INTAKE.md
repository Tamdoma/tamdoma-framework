# Intake: website-checkers

## Scope

framework, autopilot pass of 2026-10-29 over the 26 open reports, split at the opening map (A's pick 1a). This chart: #483 #484 #485 #490 #491.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#483
- GitHub: Tamdoma/tamdoma-framework#484
- GitHub: Tamdoma/tamdoma-framework#485
- GitHub: Tamdoma/tamdoma-framework#490
- GitHub: Tamdoma/tamdoma-framework#491
- Operator: door pane wA:pMT, 2026-10-29T07:14Z

## Source: Tamdoma/tamdoma-framework#483

# Composition checks 16/17/18 and verify-composition-coverage key on src/pages/<slug>.astro and src/data/pages/<slug>.json file names and ignore the composition page, variant and template fields, so 18+ false findings on a site whose pages live at src/pages/gljive/<slug>.astro and [hub]/[slug].astro

Source: Tamdoma/tamdoma-framework#483
URL: https://github.com/Tamdoma/tamdoma-framework/issues/483

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-page-assembly-finalize`, framework release 7427df8. The r4 and r5 finalize logs record these failures on a site whose routes all build and render (29 routes, first-paint 58/58 screenshots, schema-conformance PASS):

- Six species compositions (`custom/vrganji.json` etc.) carry `"page": "/gljive/vrganji/"`. Their pages are `website/src/pages/gljive/<slug>.astro` with data under `website/src/data/species/`. Check 16, Check 18 and `verify-composition-coverage.js` look for `src/pages/<slug>.astro` and `src/data/pages/<slug>.json` and report each as missing: 18 findings.
- Homepage composition says `comp-section-hero` with `"variant": "image"`; the page renders `SectionHeroImage`. Check 16 ignores `variant` and reports the hero component missing: 3 findings.
- Template GUIDE is served by `src/pages/[hub]/[slug].astro`. Check 16 looks for a route under `guide/` or with "guide" in the file name and reports the template unrouted.
- Check 17: `SectionWhatItIs` partitions its body at `maxParagraphs` 4 inside the component. The checker greps only the page file for `.split(/\n\n` and reports the overflow unhandled.

The build, the rendered HTML and the schema all match the compositions. Moving pages to the expected file names would change URLs the IA fixes, and duplicating the split in the page would copy component logic.

## Location

- `.claude/skills/dev-build-astro/scripts/lib/architecture/composition-checks.js`: Check 16 walks `src/pages` and compares `relPage` (file path without `.astro`) against the composition file name (lines 88-91, 171-177, 297-300); Check 17 greps the page source for a `.split(/\n\n` pattern (line 315); Check 18 (line 397) walks `src/pages` the same way.
- `.claude/skills/dev-build-astro/scripts/verify-composition-coverage.js`: `path.basename(p, '.astro')` as the page identity (line 206); member data files expected under `src/data/<templateType>(s)` (lines 842-881).
- Logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-28-klobuk-page-assembly-finalize-r4.md` (F1) and `-r5.md`.

## Reproduction

Build a site whose IA nests custom pages under a hub (`/gljive/<slug>/`), serves a template through `[hub]/[slug].astro`, or picks a component variant via a composition `variant` field. Run the finalize architecture checks. Seen on every finalize round of this project.

## Expected behavior

Not provided beyond: the checkers should resolve a composition to its page through the composition's own `page` route and `variant`/template fields rather than the composition file name.

## Urgency

Blocking gates that cannot pass on a correct site; the owner accepted the findings as residue to continue the phase. No workaround short of restructuring routes against the IA.

## Suspected cause

The checkers derive page identity from file names (`relPage`, `basename`) and expected data paths from fixed folders, and never read the composition's `page`, `variant` or template-route fields; any site whose IA puts a custom page below a hub, resolves a template through a dynamic route, or selects a component variant falls outside the implied convention.
Whose view: both.
Files read: `composition-checks.js` and `verify-composition-coverage.js` (installed copies in the consumer repo, release 7427df8; not the destination source), the six species compositions and the homepage composition, `website/src/pages/` tree, the r4 and r5 logs.
Not inspected: whether a composition-level route override already exists in the design-create-compositions schema that the checkers would honour; that would narrow this to a producer gap.
Related reports: Tamdoma/tamdoma-framework#453 (open; verify-astro-architecture check 12 keys proseClasses by astroComponent, same file-name-keyed pattern in a sibling check), #248 (closed; Gate 12 and composition-coverage misreading composition fields, a different field). Searched Tamdoma/tamdoma-framework, states all, "composition checks page" limit 6 and author @me created:>=2026-10-26 limit 30.

## Source: Tamdoma/tamdoma-framework#484

# navigation-spec-v1 has no action-link shape, so a footer "cookie settings" entry that reopens the consent banner (href null, action consent-open) fails verify-nav-closure

Source: Tamdoma/tamdoma-framework#484
URL: https://github.com/Tamdoma/tamdoma-framework/issues/484

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-page-assembly-finalize`, framework release 7427df8. The owner decided (Q10) that the footer carries a "Postavke kolačića" (cookie settings) entry that reopens the consent banner instead of navigating. The composition `_navigation-spec.json` records it as `footer.columns[4].links[4]` with `"href": null, "action": "consent-open"`. The `nav-closure` gate fails on that entry in every finalize round (r4 F2, r5), because the spec format has no shape for a link that triggers an action rather than a route, and the checker classifies every entry by `href`.

The built footer renders the entry as a button that opens the consent banner; the site's consent-lifecycle gate passes.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-nav-closure.js`: `internalNavigationEntries` filters `collectNavigationClosureHrefs(navigationSpec)` by `classifyNavigationHref(entry.href)` (lines 91-96); no branch for an `action` entry.
- navigation-spec-v1 as produced by `design-create-compositions` (`composition-maps/<project>/_navigation-spec.json`); fixtures under `.claude/skills/dev-build-astro/scripts/fixtures/nav-closure/` carry only `href` links.
- Logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-28-klobuk-page-assembly-finalize-r4.md` (F2) and `-r5.md`.

## Reproduction

Add a footer entry whose purpose is to reopen the consent manager (a GDPR-standard footer item) and run the finalize gates. Seen on every finalize round of this project.

## Expected behavior

Not provided beyond: a consent-settings footer entry should be representable in the navigation spec and not counted as a broken route.

## Urgency

Blocking gate on a correct, consent-required footer item. The owner accepted the finding as residue; the alternative, dropping the entry, removes the visitor's way to change their cookie choice.

## Suspected cause

The navigation spec models every entry as a route (`href`) and `verify-nav-closure.js` classifies entries only by that field, so an entry whose correct behaviour is a client action has no valid representation and reads as a missing or malformed route.
Whose view: both.
Files read: `verify-nav-closure.js` (installed copy in the consumer repo, release 7427df8; not the destination source), `_navigation-spec.json` for this project, the nav-closure fixtures, the r4 and r5 logs.
Not inspected: `design-create-compositions` navigation-spec schema source and whether `collectNavigationClosureHrefs` in the shared library drops or throws on a null `href`.
Related reports: Tamdoma/tamdoma-framework#248 (closed; a composition `action` marker rejected by a link-target check, same pattern on a form binding). Searched Tamdoma/tamdoma-framework, states all, "nav-closure footer" limit 6 and author @me created:>=2026-10-26 limit 30.

## Source: Tamdoma/tamdoma-framework#485

# verify-script-execution polls for window.gtag and the gtag/js request on first load without granting consent, so it fails on every site that follows the analytics-config rule "nothing may load before the visitor grants consent" and passes consent-lifecycle

Source: Tamdoma/tamdoma-framework#485
URL: https://github.com/Tamdoma/tamdoma-framework/issues/485

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-page-assembly-finalize`, framework release 7427df8, provider `ga4-direct`. `website/.script-execution-report.json` from the gate:

```
"checks": { "containerGlobal": false, "loaderRequest": false },
"verdict": "fail", "reason": "checks did not hold within deadline"
```

The analytics config produced by `arch-create-analytics-config` for this site says (`analytics-config.yaml` line 12): "Nothing may load or send before the visitor grants consent. See client-side-tracking.md 'Consent Gate'." The built site honours that: the GA4 loader is injected only after the consent banner's accept action. The `consent-lifecycle` gate in the same skill passes. The `script-execution` gate fails on every finalize round (r4 F3, r5) because it navigates to the page, waits 2 s, then polls `typeof window.gtag === 'function'` and a `gtag/js?id=` network line until its deadline, without any consent interaction.

The two gates in the same post-build set require opposite page behaviour on first load.

## Location

- `.claude/skills/dev-build-astro/scripts/verify-script-execution.js`: provider `globalExpression` and `loaderMatch` (lines 45-46); navigate, sleep, `pollContainerGlobal`, `pollLoaderRequest` (around lines 395-420); no consent step.
- `.claude/skills/dev-build-astro/scripts/verify-consent-lifecycle.js` (passes on the same build).
- `.spec/workspaces/website/deliverables/architecture/analytics-config/klobuk/analytics-config.yaml` (consent rule).
- Logs: `.spec/workspaces/website/logs/development/dev-build-astro/2026-10-28-klobuk-page-assembly-finalize-r4.md` (F3) and `-r5.md`.

## Reproduction

Build any site whose analytics config carries the consent-gate rule and whose consent banner defaults to denied. Run the post-build gates. `script-execution` fails, `consent-lifecycle` passes. Seen on every finalize round of this project.

## Expected behavior

Not provided beyond: a site that loads GA4 only after consent should not fail a script-execution check, and two gates in one set should not contradict each other.

## Urgency

Blocking gate; the owner accepted the finding as residue to keep the consent rule. The alternative, loading gtag before consent, breaks the GDPR requirement the analytics config states.

## Suspected cause

`verify-script-execution.js` was written for a loader that runs on first paint and has no step that grants consent (or reads the config's consent mode) before polling, while the analytics config and the consent-lifecycle gate require the loader to wait for consent; the gate asserts the pre-consent state the config forbids.
Whose view: both.
Files read: `verify-script-execution.js` and `verify-consent-lifecycle.js` (installed copies in the consumer repo, release 7427df8; not the destination source), `analytics-config.yaml` for this project, `website/.script-execution-report.json`, the r4 and r5 logs.
Not inspected: whether the gate accepts a provider or config flag that skips or defers the check under a consent gate; that would make this a configuration gap rather than a contradiction.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, "script-execution gtag" limit 6 (empty) and author @me created:>=2026-10-26 limit 30.

## Source: Tamdoma/tamdoma-framework#490

# measure-text-contrast walks DOM ancestors for the background, so text in a position:absolute overlay header (light text over a dark hero/section) is scored 1:1 against the light page background: 203 false fails on a site whose rendered header measures 16.29:1

Source: Tamdoma/tamdoma-framework#490
URL: https://github.com/Tamdoma/tamdoma-framework/issues/490

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-render-verify`, route `render`, `verify/text-contrast-measurement`, framework release 7427df8. Report `website/.text-contrast-report.json` (ts 2026-10-28T16:32:04Z, 29 routes, headless Chromium 360 px and 1440 px, light scheme): verdict `fail`, 205 fails.

- 203 fails are header text (logo wordmark and nav labels) scored about 1:1. The header is `.site-header { position: absolute; inset: 0 0 auto 0; z-index: 30; color: var(--t-inverse) }` (`website/src/styles/variant.css` line 61): light text drawn over the first section, which is a dark surface on 28 routes and the hero photo on `/`.
- Screenshot pixel sampling of the same renders: 16.29:1 on 28 routes and at least 6.39:1 over the homepage photo.
- The other 2 fails are the decorative hero word "GLJIVE" (`aria-hidden="true"`), which matches the approved mockup.
- 235 h2 results are `unresolved` (background image or gradient in the ancestor chain).

## Location

`.claude/skills/test-verify/scripts/measure-text-contrast.ts`: the in-page collector (lines 150-175) builds the background from `getComputedStyle` of `element` and each `parentElement` up to `<html>`, then `resolveBackground` composites those layers over the base (lines 196-217). Run by `.claude/skills/test-verify/subroutines/verify/text-contrast-measurement.md` on route `render`.

## Reproduction

Build a site whose header is absolutely positioned over a dark first section (a common overlay-header pattern) with light header text and a light `body` background. Run test-verify route `render`. Seen on all 29 routes of this site.

## Expected behavior

Not provided beyond: text drawn over an out-of-flow overlay should be measured against what is painted beneath it, or reported unresolved, not failed against an ancestor the text does not sit on visually.

## Urgency

The gate fails a site with no contrast defect and buries any real contrast fail among 203 false ones. Workaround: the reviewer checks screenshots by hand and reports the gate result as a script false positive.

## Suspected cause

The background is taken from the DOM ancestor chain, which for an absolutely positioned header is `body`/`html` (light), not the section painted underneath it. The collector has no branch for out-of-flow elements (`position: absolute/fixed`) or stacking order, so overlay text always composites over the page background.
Whose view: agent (reviewer screenshots plus script reading).
Files read: `measure-text-contrast.ts` (lines 1-120, 150-230; installed copy in the consumer repo, release 7427df8; not the destination source), `website/.text-contrast-report.json`, `website/src/styles/variant.css` line 61, the render-verify log `.spec/workspaces/website/logs/testing/test-verify/2026-10-28-klobuk-render-verify.md` (V7).
Not inspected: whether the decorative aria-hidden hero word is intended to be exempt; a branch in the collector that handles positioned ancestors would disprove the main claim.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, "text-contrast-measurement", "text-contrast absolute header", "contrast measurement position absolute" limit 5-6, and author @me created:>=2026-10-26 limit 30.

## Source: Tamdoma/tamdoma-framework#491

# finished-site-review halts BUILD_ORIGIN_ROUTES_MISSING on every build whose .build-origin.json lists the homepage as "" (the Astro pathname build-origin.cjs records for the root route)

Source: Tamdoma/tamdoma-framework#491
URL: https://github.com/Tamdoma/tamdoma-framework/issues/491

Origin repo: CastrumS/klobuk-website

Unverified intake.

## Observation

Blueprint `national-brand-website`, phase `development-render-verify`, route `render`, `verify/finished-site-review`, framework release 7427df8. `run-site-capture` halted:

```
BUILD_ORIGIN_ROUTES_MISSING: path=…/website/dist/.build-origin.json: route entries must be non-empty strings
```

`website/dist/.build-origin.json` (written by the kit's `website/build-origin.cjs`, `routes: pages.map((p) => p.pathname).sort()`, line 93) begins `"routes": ["", "404/", "branje-gljiva/", …]`. The empty string is the homepage: Astro's build-done `pages[].pathname` for the root route. Build config `format: directory`, `trailing_slash: always`, 29 routes.

`readBuildOriginRoutes` in `site-capture.ts` rejects `entry === ""` before normalizing, although its own normalization turns any entry into `/path` and keeps `/` for the root. With the `entry === ""` clause removed locally, the same record yields 29 routes starting `["/", "/404", "/branje-gljiva"]`.

## Location

- `.claude/skills/_shared/libraries/finished-site-review/site-capture.ts` `readBuildOriginRoutes` (lines 121-147; the check at line 135).
- `.claude/skills/dev-build-astro/kit` `build-origin.cjs` (as copied to `website/build-origin.cjs`, line 93).
- Log: `.spec/workspaces/website/logs/testing/test-verify/2026-10-28-klobuk-render-verify.md` (V8).

## Reproduction

Build any kit site with a homepage and run test-verify route `render`. The capture halts before any screenshot. Seen on this site's first render-verify run; not checked on `format: file` builds.

## Expected behavior

Not provided beyond: the root route recorded by the kit should be accepted as `/`, so the finished-site review runs.

## Urgency

The finished-site review never runs, so render-verify ends with residue coverage and the phase cannot close cleanly. Workaround in use: the local one-clause patch above, which a framework update will overwrite.

## Suspected cause

The producer (`build-origin.cjs`) and the consumer (`readBuildOriginRoutes`) disagree on the root route's spelling: Astro reports the root pathname as the empty string, the kit records it verbatim, and the reader treats an empty string as a malformed entry rather than as the root.
Whose view: agent.
Files read: `site-capture.ts` (lines 105-150), `website/build-origin.cjs` (route line), `website/dist/.build-origin.json`; installed copies in the consumer repo, release 7427df8; not the destination source.
Not inspected: whether `format: file` builds record the root differently (for example `index.html`), which would narrow the scope to directory-format builds.
Related reports: none found. Searched Tamdoma/tamdoma-framework, states all, "BUILD_ORIGIN_ROUTES_MISSING", "build-origin homepage route", "site-capture routes" limit 5-6, and author @me created:>=2026-10-26 limit 30.

## Source: operator 2026-10-29T07:14Z

"Ok, let's chart these all out. Be a systems thinker: see if there are redundant parts of the system that will reduce the amount of code, and not just stack new code so that the complexity is increased. Look at inputs and outputs and all types of feedback loops that make these issues continue happening and being reported. Use slot b and c consultants (active in this tab now in herdr), and use autopilot."

## Agent findings

Shared opening map (A, B, C, 2026-10-29, HEAD 4561e7959c): issues/chart/hook-budget/slots/map-merged.md, with map-A.md, map-B.md, map-C.md and the rebuttals map-rebuttal-B.md, map-rebuttal-C.md beside it.

Loop: checkers re-derive a fact the producer declared (file names, href shape, first load without consent, DOM ancestry, empty root string), correct sites fail, the owner accepts residue, and phase-validity's voided-acceptance loop follows. Keep checks 16, 17 and 18; fix only how they resolve a composition to its page (X3). #484's blocker is the nav-spec validator invalidLink, not only nav-closure (B,C).
