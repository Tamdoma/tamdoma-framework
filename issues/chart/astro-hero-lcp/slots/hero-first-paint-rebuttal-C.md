# Rebuttal: hero-first-paint (slot C)

Disagreement only. Points in the merged notes not listed here are points I hold no disagreement on, including "Where slots differ" items 1 and 3 as merged.

## D1. Blepsis with a server-injected stub is not yet proven as the gate driver

The A proof shows the stub works on one local fixture. It does not show the gate tests the shipped document, or that it fails closed when the stub never runs. Server injection serves modified HTML, and two concrete cases break it silently:

- A built page carrying a `<meta http-equiv="Content-Security-Policy">` with a hash- or nonce-based `script-src` blocks the injected inline stub. Pass A then runs unstubbed, the page reveals normally, the element reads visible, and the gate passes a site that starts hidden. Nothing in the merged method checks that the stub installed.
- Pass B must be the untouched load. If the stubbed and untouched passes share a browser profile or cache, pass B can be served the cached stubbed document and never reveal, so a real offender reads as hidden in both passes and passes the filter.

Evidence: tier `better-than-training`, A proof in the merged notes, 2026-10-21, blepsis 0.1.0 at 412x823 on a fixture with no CSP and one route per pass. Tier `better-than-training`, this repo inspected at 042d4644d, 2026-10-21: the only existing blepsis gate, `verify-script-execution.js`, wraps tab opening and navigation in bounded retries for retryable daemon and launch failures, so blepsis is the flakier driver to multiply across routes, viewports, and passes. The same inspection found two existing Playwright drivers in dev-build-astro (`motion-runtime-fixtures.js`, `verify-variant-parity.ts`) launching through `_shared/libraries/browser-owner`, and Playwright `addInitScript` installs the stub without rewriting served bytes (Playwright primary docs, https://playwright.dev/docs/api/class-browsercontext#browser-context-add-init-script, cited from model knowledge in my fork notes since the brief bars live outside calls).

Change: use Playwright with `addInitScript`. If blepsis is kept because the consumer verification environment guarantees blepsis and not Playwright, the gate must assert a stub-installed flag in pass A, assert its absence in pass B, fail loud when either assertion fails, run the passes in separate tabs with no shared cache, and add a fixture whose page carries a meta CSP.

## D2. Do not accept the bottom-of-viewport hole as a stated limit for custom observers

The merged pitfalls accept that an element hidden in both passes passes the filter, removing it only for the kit observer. The reported sites are the custom-observer case: the intake's project shipped its own `reveal-observer.js`, and the merged evidence notes the lily-oak build carried the mockup's own CSS and observer, not the kit. A custom observer with a shrunk root or a threshold leaves a first-viewport element hidden until the visitor scrolls, which is exactly the destination's failure, and the two-pass filter as merged passes it.

Evidence: tier `operator`, intake #336, 2026-10-21, custom `.reveal` CSS and observer on the LCP elements. Tier `better-than-training`, this repo at 042d4644d, 2026-10-21: the kit observer itself uses `rootMargin: '0px 0px -10% 0px'` with threshold 0.1, so this trigger shape is the framework's own pattern, not an edge case a custom observer is unlikely to copy.

Change: in pass B, after the settle read, scroll by about a quarter viewport, settle again, and re-read the same elements collected in pass A. Flag an element hidden in pass A, hidden before the scroll, and visible after it. Drawers, modals, and inactive slides stay hidden through a scroll, so the filter keeps its meaning. Cost is one scroll and one settle per route in pass B only.

## D3. Candidate rule drops CSS background-image heroes

The merged candidate rule covers direct text and media elements. A hero whose image is a CSS `background-image` on a container with no direct text and no media child is not a candidate, so a keyframe or ancestor hide on that container alone goes unread. Hero banners with background photos are a named shape in this framework, not a hypothetical.

Evidence: tier `better-than-training`, this repo at 042d4644d, 2026-10-21: `design-create-components` contracts describe `heroes-banners` as hero images and CTA banners with background photos, carried with a `background` field. Background images are LCP-eligible paints under the merged evidence's own sources (web.dev LCP, merged notes, updated 2025-03-31).

Change: add elements whose computed `background-image` contains a `url()` to the candidate rule. Gradients are excluded by the `url()` test, and the ancestor effective-opacity read already in the method does the judging, so this is one more condition in the same page evaluation.
