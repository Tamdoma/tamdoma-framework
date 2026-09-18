# Intake: astro-mpa-default

## Scope
Generated Astro sites are multi-page by default with document-ready initialization, and the checks and analytics defaults agree with that. Second outcome: a read-only inventory of deployed consumers carrying the router.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#21

## Source: Tamdoma/tamdoma-framework#21

# dev-build-astro makes every site an SPA by default: ClientRouter in the shared layout template silently breaks GA4 page_view counting

Source: Tamdoma/tamdoma-framework#21
URL: https://github.com/Tamdoma/tamdoma-framework/issues/21

Unverified intake.

## Observation

`dev-build-astro` makes every site it builds a single-page app, silently, by
default. `kit/pattern-layout-template.astro` rendered `<ViewTransitions />` (the
pre-Astro-5 name for `<ClientRouter />`) with `enableViewTransitions = true` as
the prop default, so every consumer layout derived from the template shipped a
client-side router unless someone opted out per page.

`<ClientRouter />` is not an animation component. It intercepts link clicks,
swaps the document body, and pushes history entries. `libraries/view-transitions-guide.md`
described it as "smooth, app-like page navigation... Zero JavaScript required for
basic transitions", which is false for the router and true only of the CSS
at-rule the guide never mentioned. Searching the whole skill for
`@view-transition` returned nothing: the browser-native, cross-document path was
absent from the skill entirely.

Downstream damage observed on one consumer site (189 static marketing pages, no
app-like requirement anywhere in the brief):

1. GA4 counted one `page_view` per session instead of one per page. The GTM
   container built by `arch-create-analytics-config` has `GA4 - Config` on a
   Page View trigger, which fires only on a real document load. Every subsequent
   navigation arrived as `gtm.historyChange-v2` with zero tags fired. Confirmed
   in GTM Preview: events 5, 9, 11 are History Change, "Tags Fired: None".
2. `arch-create-analytics-config` emitted `spa_mode: false` for that site while
   the site did have a router, so the mismatch was invisible in the deliverable.
   The skill's framework default is `spa_mode: true` (`subroutines/prep/analyze-requirements.md`)
   and the reconciliation step in `dev-build-astro/subroutines/analytics/apply-config.md`
   is supposed to derive the real value from the built project. Whatever
   happened, the two skills disagreed with reality in opposite directions and
   nothing failed.
3. The failure is silent in every direction. The site builds, renders, and looks
   correct. It surfaced only weeks later when a human opened GTM Preview and
   asked why nothing fired.

Two ordinary MPA assumptions are also broken by the router and were papered over
in the skill rather than questioned: component scripts needed
`astro:page-load` re-init, duplicate-listener guards and DOM re-query logic, and
`motion-check.js` made `astro:before-swap` teardown a BLOCKING architecture
requirement. All of that complexity exists only to serve the router.

## Location

`Tamdoma/tamdoma-framework`, skill `dev-build-astro`, with a second-order defect
in `arch-create-analytics-config`.

Files carrying the defect (all verified present before the fix):

- `kit/pattern-layout-template.astro` — rendered the router; `transition:persist` on `<header>`
- `libraries/view-transitions-guide.md` — 501 lines prescribing the router, no mention of `@view-transition`
- `libraries/astro-syntax-quickref.md` — router setup + `transition:persist` + swap-event lifecycle
- `libraries/performance-checklist.md` — "ViewTransitions component added to base layout" as a checklist item
- `libraries/typed-nav-rendering.md` — `transition:persist="header"`
- `libraries/motion-mount-guide.md` — mandated `astro:before-swap` teardown
- `subroutines/phases/whole-skill-default.md` — router in the canonical BaseLayout example and in the phase completion table
- `subroutines/phases/build-mockup.md` — described production builds as retaining "the existing router behavior"
- `subroutines/analytics/apply-config.md` — derived `spa_mode` by sniffing for the router
- `scripts/lib/architecture/motion-check.js` — BLOCKING gate requiring router-only teardown
- `scripts/verify-mockup-prefix.js` — asserted the router line was present in the template
- `kit/pattern-astro-config-template.mjs` — comment referencing the `ClientRouter.js` request chain
- `arch-create-analytics-config/subroutines/prep/analyze-requirements.md` — `spa_mode = true` framework default
- `arch-create-analytics-config/kit/quickref.md`, `libraries/spa-tracking.md` — `spa_mode: true` examples

## Reproduction

Reported as reproducing on every site `dev-build-astro` has built, because the
router came from the shared layout template's default rather than from any
project decision. Not yet checked against other consumer repos — that audit is
the main ask here.

1. Build any site from `dev-build-astro`.
2. `grep -r "astro:transitions" src/` → the layout imports it.
3. Load the site, open GTM Preview, click an internal link.
4. The navigation appears as `gtm.historyChange-v2`, not `Container Loaded`.
   `GA4 - Config` and every GA4 event tag show under "Tags Not Fired".
5. GA4 Realtime shows one page view for a multi-page browsing session.

## Expected behavior

Marketing sites built by this skill should be multi-page apps. Page transitions
should come from the browser's cross-document View Transition API, declared once
in `src/styles/app.css`:

```css
@view-transition {
  navigation: auto;
}

@media (prefers-reduced-motion: reduce) {
  @view-transition {
    navigation: none;
  }
}
```

This ships no JavaScript, keeps every navigation a real document load, and
degrades to an ordinary page load in browsers without support (Firefox today).
Chrome 126+ and Safari 18.2+ support it. `transition:name` / `transition:animate`
keep working; only `transition:persist` and the swap events are router-only.

A client router should be a blocking build error, not a default, because the
failure it causes is invisible at build time.

## Urgency

High, and the highest-value part is the audit. The fix itself is mechanical; the
risk is that an unknown number of already-delivered consumer sites are running
as SPAs right now with GA4 undercounting page views by roughly the number of
pages per session. That data is not recoverable retroactively — GA4 does not
backfill. Every month this sits, more analytics history is wrong.

Workaround applied locally in the `d-r-maintenance-office-cleaning` consumer
repo, vendored `.claude/` only, not yet upstream:

- Removed `<ClientRouter />`, the `enableViewTransitions` prop and
  `transition:persist` from the layout template and the consumer's BaseLayout.
- Declared the `@view-transition` at-rule with the reduced-motion opt-out in
  `app.css`.
- Made the inline `astro:page-load` mount bridge unconditional so production and
  mockup builds share one mount signal, and dropped the swap-teardown path.
- Rewrote `view-transitions-guide.md` around the CSS at-rule and corrected the
  six other library/subroutine files listed above.
- Added `scripts/lib/architecture/mpa-check.js` as BLOCKING Check 28: fails on
  any `astro:transitions` import, `<ClientRouter />` / `<ViewTransitions />`
  render, `transition:persist`, or swap-event handler under `src/`, and fails if
  `app.css` is missing the at-rule or its reduced-motion opt-out.
- Inverted `motion-check.js` to reject swap teardown instead of requiring it.
- Flipped the `arch-create-analytics-config` `spa_mode` default to `false` and
  turned `apply-config`'s reconciliation into a HALT on a detected router.

Verified after the change: 189 pages build, `dist/` contains no router bundle,
both `@view-transition` rules reach the built CSS, Check 28 passes, and the
mockup-prefix self-test passes.

Suggested framework-side follow-up beyond porting the above:

1. Audit every consumer repo for `astro:transitions` and report which sites have
   been shipping as SPAs and since when.
2. For each affected site, note the GA4 undercount window so the client can be
   told rather than discovering it themselves.

## Agent findings
Inspected 2026-09-18 at HEAD 16184d20a, under `.claude/skills/dev-build-astro/` unless stated.
- `kit/pattern-layout-template.astro:19,45,108` imports and enables the router except in mockups; `:167,184` router directives; `:222-226` init on `astro:page-load`, teardown on `astro:before-swap`; `:228-230` mockup-only DOM-ready bridge (both).
- `scripts/lib/architecture/motion-check.js:21-39,95` (Check 23) and `scripts/verify-mockup-prefix.js:211-213` enforce the router pattern; `scripts/lib/mockup-prefix/index.js:331` likewise (both).
- `subroutines/analytics/apply-config.md:156-172` infers SPA from imports; `arch-create-analytics-config/subroutines/prep/analyze-requirements.md:172,248-253,364` defaults `spa_mode` on; `arch-create-analytics-config/subroutines/api/fetch-docs.md` fetches view-transitions docs to support it; `libraries/view-transitions-guide.md:7-14,342-344` documents the SPA default (both).
- Astro documents native navigation as the default and client routing as opt-in (docs.astro.build/en/guides/view-transitions/, B). Astro 6 removed `<ViewTransitions />`, so the kit layout does not build on Astro 6 or 7 (A, v6 upgrade guide).
- Consumer audit (A, read-only, ~/Work): the router is present in `personal/Igor Zujic/src/layouts/BaseLayout.astro:6,51` (astro ^5.17.3); flexadur, Stopsol and Reliable Clinical Experts layouts have no router; every vendored kit copy carries it; d-r-maintenance-office-cleaning is not under ~/Work.
- GA4 enhanced measurement can count history changes, so "one page_view per session" is per-site evidence, not universal (B).
