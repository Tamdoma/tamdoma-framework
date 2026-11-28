# Intake: lens-review-wrapper

## Scope

Lens review mode always shows the toolbar: no pre-review browser copy is reused, and the partner logo loads under the review CSP.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#935
- GitHub: Tamdoma/tamdoma-framework#939
- Operator: door message 2026-11-28 (switch-on, /chart-issues args)

## Source: Tamdoma/tamdoma-framework#935

# Lens toolbar missing on a page the browser cached before review mode was deployed: the page loads without the Lens scripts until a hard reload

Source: Tamdoma/tamdoma-framework#935
URL: https://github.com/Tamdoma/tamdoma-framework/issues/935

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On 2026-11-26 a consumer test site (workers.dev) was deployed without review mode, a page was opened in Chrome, and about an hour later review mode was deployed with that page's HTML unchanged. A normal navigation to the page then showed no `#tamdoma-lens-root`, no `script[src*="lens.tamdoma.ai"]` and no Lens resource loads, although `localStorage.lens_session` was valid and the token exchange returned `pageScope: null`. A direct `curl` of the same URL returned both Lens scripts and the review CSP. Response headers on the rewritten HTML: `cache-control: public, max-age=0, must-revalidate`, `etag: "<asset hash>"`, `cf-cache-status: HIT`. `curl -H 'If-None-Match: "<that etag>"'` returned 304.

## Location

`.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs:34-58`, the `fetch` handler. The consumer copy `website/lens-review-worker.mjs` is byte-identical to the kit file.

## Reproduction

1. Deploy a site with review mode off.
2. Load a page in a browser.
3. Deploy review mode on without changing that page's HTML.
4. Navigate to the page normally (link click or address bar, not a hard reload).

Result: the page renders without the Lens toolbar, every time, until a hard reload. Seen on one page reached by link from another page that did show the toolbar.

## Expected behavior

HTML served through the review wrapper is never satisfied from a browser copy cached before review mode. The reverse also holds at go-live: after review mode is turned off, a browser does not keep showing a review-mode copy.

## Urgency

A reviewer who opened the site shortly before a review round opens cannot comment on the pages they already visited and gets no hint why. Workaround: hard reload (Ctrl+Shift+R) per page, or in the affected browser run `fetch(path, {cache: 'reload'})` for every sitemap path (done for 194 pages; afterwards the toolbar appeared and the navigation entry had `transferSize` 300, a 304 revalidation of the refreshed copy).

## Suspected cause

Supported hypothesis: the handler forwards the request, including `If-None-Match`, to `env.ASSETS.fetch(request)` and builds the rewritten response with `new Response(html, response)`, which keeps the static asset's `etag` and `cache-control`. The injected scripts change the body but not the validator, so a browser holding the pre-review body revalidates, gets 304, and reuses the body without the Lens scripts. Supported by the 304 answer to the conditional `curl` and by the fix through `cache: 'reload'`.

Whose view: agent.

Files read: `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (framework copy installed in the consumer project, identical to `website/lens-review-worker.mjs`; not the destination repository's source, link to it unverified), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` line 177 only (`reviewWrapperName`).

Not inspected: whether `deploy-core.ts` header checks accept a changed validator or `no-store` on review HTML, whether the go-live flow already purges caches or changes ETags, and whether a 304 from `env.ASSETS` carries a `text/html` content type (which decides if it reaches the rewrite path). A 200 answer to the conditional request would disprove the hypothesis.

Related reports: none found. Searched Tamdoma/tamdoma-framework, all states: author @me `created:>=2026-11-24` limit 30, `lens-review-worker etag` limit 10, `review wrapper cache` limit 10.

## Source: Tamdoma/tamdoma-framework#939

# Lens toolbar partner logo is blocked by CSP in review mode: review-csp-contract.ts has no img-src requirement for the Lens API origin

Source: Tamdoma/tamdoma-framework#939
URL: https://github.com/Tamdoma/tamdoma-framework/issues/939

Origin repo: Tamdoma/korvat

Unverified intake.

## Observation

On a site deployed in Lens review mode, the partner logo in the Lens toolbar does not load. The toolbar shows the alt text "Logo" instead of the image. The logo request goes to `<Lens API origin>/public/partners/tamdoma/logo`, which answers 200 with `image/svg+xml`, but the site's Content Security Policy blocks it because `img-src` does not list the Lens API origin. The rest of the toolbar works, and commenting works on the home page and on inner pages. The defect is cosmetic.

The review-mode `img-src` on the affected site is the same as the production one: `'self' https://cdn.shopify.com https://region1.google-analytics.com https://www.google-analytics.com https://www.googletagmanager.com`. In review mode only `script-src`, `style-src` and `connect-src` gain Lens sources.

## Location

- `integrations/lens/review-csp-contract.ts`: `REVIEW_REQUEST_KINDS` and `REVIEW_CSP_REQUIREMENTS`
- `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (imports the contract)
- `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts:582-609` (`REVIEW_WRAPPER_FILES` copies the wrapper and the contract into the project on each review deploy)
- Workflow: `dev-cf-workers-deploy` review deploy of an Astro site whose own CSP has an `img-src` directive

## Reproduction

1. Take a site whose CSP sets `img-src` without the Lens API origin.
2. Deploy it in Lens review mode with `dev-cf-workers-deploy`.
3. Open any page on the review host and look at the Lens toolbar.

Seen on every page checked, on 2026-11-28. Frequency: always on that site. Other sites: Not provided.

## Expected behavior

The partner logo shows in the toolbar in review mode. Production CSP stays without any Lens origin.

## Urgency

Low. Cosmetic only, reviewers can still comment. Known workaround: none that lasts. A hand edit of the project copy `website/review-csp-contract.ts` is overwritten by the next review deploy, because `deploy-core.ts` recopies it.

## Suspected cause

Supported hypothesis: `REVIEW_CSP_REQUIREMENTS` in `integrations/lens/review-csp-contract.ts` has four request kinds (`script-element`, `stylesheet-element`, `api-connection`, `inline-style`). `api-connection` adds `REVIEW_API_ORIGIN` to `connect-src` only. No kind covers an image request, so nothing adds `REVIEW_API_ORIGIN` to `img-src`, while the toolbar loads its partner logo as an image from that origin. Any site with a restrictive `img-src` (or a restrictive `default-src` and no `img-src`) would block the logo. A fifth kind in the same shape as `api-connection` (`requiredSource: REVIEW_API_ORIGIN`, `baseDirective: 'img-src'`, `directiveChains: [['img-src', 'default-src']]`), added to `REVIEW_REQUEST_KINDS` as well, would cover it. This is the reporter's reading of the contract, not a tested change.

Whose view: both (an implementation agent found the cause, the filing agent read the contract and confirmed there is no `img-src` kind).

Files read: `integrations/lens/review-csp-contract.ts` (lines 1-120), `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` (import at line 22, `REVIEW_WRAPPER_FILES` at 582), `.claude/skills/dev-cf-workers-deploy/kit/lens-review-worker.mjs` (import at line 8). These are the installed framework copies in the consumer project, not the destination source. The project copies `website/review-csp-contract.ts` and `website/lens-review-worker.mjs` were reported byte-identical to them.

Not inspected: the Lens widget source (where the logo URL is built), the tests under `.claude/hooks/tests/csp-*` and `dev-cf-workers-deploy/test/`, and the framework source repository itself. Would disprove: the current framework source already having an image kind in the contract, or the widget loading the logo by a route other than an `<img>` or CSS image from the API origin.

Related reports: Tamdoma/tamdoma-framework#935 (also about the Lens toolbar in review mode, but a different defect: the toolbar is missing on a cached page). Searched Tamdoma/tamdoma-framework, states all: author @me created since 2026-11-26 (limit 40), "review-csp-contract img-src" (limit 10), "Lens toolbar logo" (limit 10).

## Source: operator door message 2026-11-28 (switch-on)

I just pulled a bunch of issues, seventy-two. You need to categorize them, consolidate them. Do it with the help of two helper consultant slots.Slot B will be Claude Fable 5.2 medium effort. Slot C will be AGY, Neon High Effort. Full Autopilot Mode. Lifecycle route. Think about all the issues from the systems perspective and consult with consultants. Come up with the easiest, most elegant solutions that will solve most of the problems. Always lean towards reducing complexity and reducing the lines of code instead of adding on top of them. Simplicity, clarity, and elegance. After you're done with a single chart, run akrogon next and nudge the w-framework watcher agent.

## Agent findings

Split of the 2026-11-28 pull (56 new reports, #883-#940) by A at the signposts; see issues/chart/local-landing-services/forks/signposts.md. 16 pulled reports already owned by earlier charts were skipped (#650 #677 #682 #723 #787 #789 #791 #795 #809 #810 #811 #848 #852 #855 #856 #858).
