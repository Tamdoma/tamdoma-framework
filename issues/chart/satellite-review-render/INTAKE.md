# Intake: satellite-review-render

## Scope

Satellite rendered review and render output: measurement and review routing assume pre-package (pooled) chrome, and photo delivery is optimized for one placement only. Destination: framework repo, one standalone issue.

## Provenance

- GitHub: Tamdoma/tamdoma-framework#435
- GitHub: Tamdoma/tamdoma-framework#437
- GitHub: Tamdoma/tamdoma-framework#423
- GitHub: Tamdoma/tamdoma-framework#417
- GitHub: Tamdoma/tamdoma-framework#404
- GitHub: Tamdoma/tamdoma-framework#416
- GitHub: Tamdoma/tamdoma-framework#418
- Operator: chart-framework door pane wA:pMT, 2026-10-27T19:03Z (autopilot switch-on, handed list = the 29 freshly pulled framework seeds)

## Source: Tamdoma/tamdoma-framework#435

# Rendered review fails every renderer 1.12.0 site on menu and phone-header checks that the screenshots show passing (suspected: page-measure still uses pre-1.12.0 chrome selectors)

Source: Tamdoma/tamdoma-framework#435
URL: https://github.com/Tamdoma/tamdoma-framework/issues/435

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On 2026-10-27, network `apollo-house-nyc-2026-q4`, framework release `8e87f3ad9b7ebaea7f81d44e797eda0889e08967`, all 10 sites built from site-design packages at renderer 1.12.0. Rendered review round r5 (`test-rendered-satellite-batch`, handoff `seo/satellite-network/apollo-house-nyc-2026-q4/08-review/handoffs/rendered-review-r5-b1.json`) failed all 10 sites on measured fields:

- `menu_open.last_link_visible: false` on all 10 sites.
- `menu_open.closes.tap.closed: false` on site-1 and site-3, and `focus_on_toggle: false` on the other 8.
- Phone header at 360 and 390: `toggle_visible: false` with `brand_text: ""` on 9 sites (all but site-2).

The reviewer recorded that the screenshots show the last menu link, the Menu toggle and the brand on screen, but failed the sites because review and verify judge the same measured fields.

## Location

`.claude/skills/_shared/libraries/page-measure.mjs` (rendered-review capture), reached through `prepare-rendered-review.ts` / `satellite-site-capture.ts` in the `review-prep` and `network-rendered-review` phases of `satellite-network-v2`.

## Reproduction

1. Build a satellite network whose sites carry site-design packages (renderer 1.12.0).
2. Run review-prep and the rendered-review batch.
3. Every site whose package header is not classed `site-topbar` or `site-header` fails the phone-header checks, and every site fails `last_link_visible`.

Seen on 10 of 10 sites in one network.

## Expected behavior

The capture finds the menu links and the header of any package chrome, so measured menu and header fields match what the page renders.

## Urgency

Blocks the human gate for every network on renderer 1.12.0: each site fails rendered review, and verify would turn the false failures into design repairs, spending the one repair per cycle on defects the package does not have. Local workaround: in `page-measure.mjs`, select `details.site-menu a[href]` for the last-link checks and fall back to `document.querySelector('header')` in the phone-header expression. With that change `page-measure.test.ts` and `page-measure-runtime.test.ts` still pass (27/27). A recapture must be forced, because the `prepare-rendered-review.ts` request fingerprint (build record, dist tree, sitemap, capture manifest, package hash) does not cover the measure library, so a measure fix alone resumes the old request.

## Suspected cause

Supported hypothesis: the measure expressions still target the pre-1.12.0 pooled chrome markup.

- `EXPR_LAST_LINK_FOCUSED` and `EXPR_LAST_LINK_VISIBLE` (around lines 252 and 258) select `details.site-menu nav a[href]`. Renderer 1.12.0 emits the menu from `site-package-render.ts:157` as `<details class="site-menu"><summary>…</summary><ul><li><a …>`, with no `<nav>` (confirmed in `site-4/07-build/dist/index.html`). The last link is never found.
- Contributing: `captureMenuOpen` then Tab-walks up to 40 times looking for that link, moving focus out of the menu. The renderer's focus-leave handler closes the menu, so the following tap at the summary reopens it instead of closing it. That matches the `closes.tap` failures.
- `EXPR_PHONE_HEADER` (around line 271) finds the chrome only through `.site-topbar` or `.site-header`, and otherwise returns `toggle_visible: false, brand_text: ''`. Package `chrome.html` names its own header (site-4: `<header class="ks-header …">`). Site-2's package happens to use `site-header` and is the only site that passes.

Whose view: both (reviewer observation, agent code reading).

Files read: `.claude/skills/_shared/libraries/page-measure.mjs` (`EXPR_MENU_STATE`, `EXPR_LAST_LINK_*`, `EXPR_PHONE_HEADER`, `captureMenuOpen`), `.claude/skills/dev-render-satellite/scripts/site-package-render.ts:157`, `.claude/skills/test-audit-satellite-network/scripts/prepare-rendered-review.ts` (fingerprint), `site-2` and `site-4` built `index.html`.

Not inspected: whether `JS_PINNED_COVER` (`header[data-behaviour="pinned"], .site-topbar`) also misses package headers for the scrolled checks. The recapture with the workaround had not finished when this was filed, so it is not yet proven that it clears every listed failure.

Related reports: Tamdoma/tamdoma-framework#373 (closed; earlier phone-menu toggle overlap on renderer 1.10.2, different defect). Searched Tamdoma/tamdoma-framework, states all: own reports since 2026-10-25 (limit 40, bodies matched on page-measure/last_link_visible/toggle_visible/site-menu nav: none), "page-measure.mjs selectors" (limit 10: none), "last_link_visible" and "page-measure" (limit 5: #373, #344, #355 and others, none covering this).

## Source: Tamdoma/tamdoma-framework#437

# rendered-review-verify halts PAGE_CONTENT_REPAIR_REQUIRED with no repair route when a site-design package template causes a page layout defect (renderer 1.12.0)

Source: Tamdoma/tamdoma-framework#437
URL: https://github.com/Tamdoma/tamdoma-framework/issues/437

Origin repo: MDConsultingNY/apollo-house

Unverified intake.

## Observation

On 2026-10-27, network `apollo-house-nyc-2026-q4`, framework release `8e87f3ad9b7ebaea7f81d44e797eda0889e08967`, all 10 sites on site-design packages at renderer 1.12.0. Rendered review round r7 failed two sites on layout defects that come from the site's own package CSS:

- site-3 `/book-appointment` at 1440: the page photo covers the H1 "Book Appointment" (`page_content` finding). The cause was a package rule, `.folio--contact .folio-body > * { grid-column: 1 / 8; }`, overriding the hero photo's placement in `site-3/05-design-system/site-design/site.css`.
- site-8, every page at 360: the package's round menu toggle wraps "Menu" as "Me" / "nu" (8 `page_content` findings). The cause was package header CSS letting the summary shrink.

`network-review-verify` then halted before reaching the variety merge:

```
HALT: PAGE_CONTENT_REPAIR_REQUIRED: site=site-3 url_path=/book-appointment: contact page, 1440 default: page photo overlaps and hides the H1 'Book Appointment' (book-appointment-1440.png).
```

It wrote no `repairs.json`, no design-review-request and no log. The same network also had three same_design variety pairs that never became design requests, because the halt comes first.

## Location

`.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts`, `mergeReviewFindings` (around lines 384-392), route `rendered-review-verify`, blueprint `satellite-network-v2`.

## Reproduction

1. Build a satellite network from site-design packages (renderer 1.12.0).
2. Have the rendered reviewer file a `page_content` finding whose cause is package markup or CSS (an overlapped heading, a wrapped toggle label).
3. Run `network-review-verify`.

It halts every time such a finding exists. Seen on 2 of 10 sites in one network.

## Expected behavior

A layout defect on a package site can reach the design lane's one repair (`05-design-system/design-review-request.json` → `design-prep.ts` repair unit), the same way variety findings do, instead of halting with no route.

## Urgency

Blocks the human gate for any package network whose review finds a template layout defect, and the halt also stops the variety merge, so the network's other design repairs are never written. Workaround used: hand-write `site-N/05-design-system/design-review-request.json` (`reasons` from the site review findings, `pairs: []`, `source: "network-variety"`), re-enter `network-homepage-design`, and let `design-prep.ts` emit the repair unit. That worked (sites 3 and 8 repaired at revision 2, `check-site-design.ts` exits 0), but it bends the request schema, whose `source` is fixed to `network-variety`.

## Suspected cause

Supported hypothesis: `mergeReviewFindings` still applies the pre-package rule that every `page_content` finding is a page-body problem with no automated repair, and throws `GateHalt("PAGE_CONTENT_REPAIR_REQUIRED")`. On renderer 1.12.0 the package templates and `site.css` own page layout and chrome, so many `page_content` findings are design defects the design lane could repair. The code comment at the merge (D13, all-kind-design-review D5) states that design findings only feed `mergeVarietyFindings`, and `DESIGN_REVIEW_REQUEST_SCHEMA` (around line 452) fixes `source` to `"network-variety"`, so there is no request shape for a non-variety design repair.

Contributing: the halt throws before `mergeVarietyFindings` runs, so the same run also drops every same_design pair's request.

Whose view: agent (code reading plus the run's halt and the two design repairs that fixed the defects).

Files read: `verify-rendered-review.ts` (`mergeReviewFindings`, `mergeVarietyFindings`, `DESIGN_REVIEW_REQUEST_SCHEMA`, design-request write around lines 808-831), `.claude/skills/design-satellite-homepage/scripts/design-prep.ts` (review-request repair path), both sites' `08-review/site-review.json`.

Not inspected: whether the reviewer rubric could already file these as `design` findings, which would route through `designFindings`. If it can, the defect may instead be the rubric steering package layout defects to `page_content`.

Related reports: Tamdoma/tamdoma-framework#373 and #382 (closed; same halt code, but caused by a renderer menu CSS defect on 1.10.x, fixed in the renderer, not the routing gap for package sites). Searched Tamdoma/tamdoma-framework, states all: "PAGE_CONTENT_REPAIR_REQUIRED" (limit 10: #373, #382, #349), "page_content site-design package repair" (limit 10: none), own reports since 2026-10-25 with bodies matching PAGE_CONTENT_REPAIR_REQUIRED/mergeReviewFindings (limit 50: none).

## Source: Tamdoma/tamdoma-framework#423

# Satellite hero-image photos and hub card thumbnails ship the full-size source with no srcset, so network-build halts LIGHTHOUSE_FLOOR_FAILED (site-4 home 84, article 80)

Source: Tamdoma/tamdoma-framework#423
URL: https://github.com/Tamdoma/tamdoma-framework/issues/423

Origin repo: MDConsultingNY/see-beyond-beauty

Unverified intake.

## Observation

Network `sbb-scarsdale-ny-2026-q4`, renderer 1.11.3, Linux, bun 1.4.3. `run-sites.ts` halted `HALT NETWORK_BUILD_FAILED site=site-4: site site-4 audit: index:performance,acne-scar-treatment-guide:performance` (`LIGHTHOUSE_FLOOR_FAILED`, floor 85). Two manual Lighthouse runs per page gave the same scores:

- `/`: performance 84. LCP 4.5 s. The LCP element is `<img class="hero-photo" src="/assets/town-rooftops-late-summer.6b1a9e013d6b0fba.webp" width="1600" height="900" loading="eager">` (363 KB, no srcset).
- `/acne-scar-treatment-guide/`: performance 80. LCP 5.5 s. The hero photo is 1536x1024, 318 KB, no srcset. Hub card thumbnails are full-size 1370-1536 px WebP files.

Only `hero-background` photos get WebP derivatives.

## Location

- `.claude/skills/dev-render-satellite/scripts/site-dist.ts` placed-photo mapping: `if (photo.placement !== "hero-background") return { ...photo, href };` precedes the `HERO_SRCSET_WIDTHS` derivative loop. Still present in release 8e87f3ad9 (renderer 1.12.0).
- `.claude/skills/dev-render-satellite/scripts/render-page.ts` `photoImg` and the hub thumb markup emit no `srcset`/`sizes`.
- satellite-network-v2, network-build phase.

## Reproduction

Build a network with a large (1500-1600 px, 300+ KB) photo placed as a page hero image (not hero-background), or a topic hub with card thumbnails. Seen on site-4 of 5. Sites 1-3 passed with smaller photos.

## Expected behavior

Every placed photo gets smaller candidates with `srcset` and `sizes` that fit where it is shown (hub thumbs sized for the card), so pages stay above the performance floor, as hero-background photos do after #371.

## Urgency

Blocks network-build for any site with large non-background photos. Workaround applied locally as renderer 1.11.4: derivatives at 480/640/1024/1280w for every placed photo, `srcset` plus `sizes` on article images and hub thumbs (`(min-width: 48rem) 20rem, 100vw`), `fetchpriority="high"` on eager photos. After that, all 5 sites passed.

## Suspected cause

The derivative step was scoped to `hero-background` only (from #371), so the other placements kept the full-size source. The render-page markup has no srcset path for them.
Whose view: agent.
Files read: release copies of `site-dist.ts` and `render-page.ts` (`git show tamdomasource/release:…`), the network-build r19 log.
Not inspected: whether any later release adds derivatives through a different file.
Related reports: Tamdoma/tamdoma-framework#417 (same gap on designed-homepage bound photos, different code path), #371 (hero-background fix). Searched Tamdoma/tamdoma-framework, all states, "srcset photo derivatives" and "srcset hub thumbnail", limit 8.

## Source: Tamdoma/tamdoma-framework#417

# Satellite designed homepage hero photo ships the full-size source with no srcset, so network-build halts LIGHTHOUSE_FLOOR_FAILED (LCP 4.4s) on a large hero (suspected)

Source: Tamdoma/tamdoma-framework#417
URL: https://github.com/Tamdoma/tamdoma-framework/issues/417

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network `cvva-pbn-2026-q4`, renderer 1.11.3 (local build carrying the #410 and #416 workarounds), Linux, bun 1.4.3.

`run-sites.ts` halted `HALT NETWORK_BUILD_FAILED site=site-6: site site-6 audit: index:performance`. Lighthouse performance 84 vs floor 85. LCP 4.4s, FCP 1.7s, CLS 0.001.

The LCP element is the saved design's `<img class="ph-hero-photo" src="{{photo.hero}}">`. It resolved to `/assets/photo.c89bb34ac4c1831a.jpg` (1600x1067, 478 KB) with no `srcset`. The dist has 640w/1024w WebP derivatives only for other photos. Sites 1-5 passed with smaller hero files (104-409 KB).

## Location

`dev-render-satellite` network-build, designed homepages (`06-homepage-design/home.html` with a `photo.<slot>` binding on `<img src>`).

## Reproduction

Build a network whose homepage design binds `{{photo.hero}}` on an `<img>` and whose placed hero photo is large (~480 KB 1600w JPEG). Seen once on site-6 of 10. Sites 7-10 were not reached.

## Expected behavior

A design-bound photo `<img>` is served with smaller candidates so the homepage stays above the performance floor, as hero-background photos are after #371.

## Urgency

Blocks network-build for any network whose homepage design binds a large photo. Workaround applied locally: build WebP derivatives for design-bound home photos, pass the srcset into the design photo slots and add `srcset` to the bound `<img>`, then freeze as 1.11.4 and repoint `renderer-upgrade.json`.

## Suspected cause

`.claude/skills/dev-render-satellite/scripts/site-dist.ts` (the `ctx.photos` map, ~line 984) builds the `HERO_SRCSET_WIDTHS` (640, 1024) WebP derivatives only when `photo.placement === "hero-background"`. Home-design photo slots are not hero-background placements, so they get none. Contributing: the `realSlots` map (~line 1030) passes only `href` into `resolveHomepageDesign`, and `scripts/homepage-design-render.ts` `resolveAttr`/`checkAttrs` binds `photo.<slot>` to `src`/`href` only, with no srcset in `DesignSiteFacts.photoSlots`. So a designed homepage cannot emit a srcset.

Whose view: both (reporter observation, agent inspection).

Files read: `scripts/site-dist.ts`, `scripts/homepage-design-render.ts`, `scripts/render-page.ts` (`heroBgImg` is the only srcset emitter), `templates/context.ts` (`PlacedPhoto.srcset`), site-6 `07-build/dist/index.html` and `dist/assets`. These are the consumer's installed framework copy with local edits, not the destination source.

Not inspected: whether a re-run on the local fix clears the floor on all 10 sites (build running at filing time).

Related reports: #371 (closed, same floor failure for hero-background photos, fix did not extend to design slots); #410 and #416 (other designed-homepage floor failures on the same network); #396 (font CLS floor failure). Searched Tamdoma/tamdoma-framework, all states: `--author @me created:>=2026-10-24` limit 20, "srcset design photo" limit 8, "hero photo LCP" limit 8.

## Source: Tamdoma/tamdoma-framework#404

# rendered-review-verify halts SITE_REVIEW_STALE after every repair round that recaptures a site, because the repair batch re-reviews only the repaired sites and every other site's P2 entry still pins the old peer capture hash

Source: Tamdoma/tamdoma-framework#404
URL: https://github.com/Tamdoma/tamdoma-framework/issues/404

Origin repo: MDConsultingNY/sun-aesthetic-clinic

Unverified intake.

## Observation

In network `sun-aesthetic-2026-q4` on renderer 1.11.2, verify round 6 wrote assignment repairs for site-1 and site-9. `batch-lane.ts repair` then made `rendered-review-r7-b1.json`, which had only site-1 and site-9 as units. The repair batch re-rendered, recaptured and re-reviewed those two sites.

The next verify (gate handoff `20261026T170000__network-review-verify`) halted before it wrote the envelope, STATUS or the gate log:

```
HALT: SITE_REVIEW_STALE: site=site-2: review stale
```

site-2's own build record, dist and capture hashes are current. Its P2 entry pins the peer capture hashes from round 6 (`rendered-review-r6-b1`). Two of those peers changed in round 7:
- site-1: recorded `04de33c4…`, now `2bad7156…`
- site-9: recorded `c79fbabc…`, now `0197e6a2…`

`grep` finds the old hashes in the `site-review.json` of sites 2, 3, 4, 5, 6, 7, 8 and 10, which is every site that wasn't repaired.

## Location

- `.claude/skills/test-audit-satellite-network/scripts/verify-rendered-review.ts:829-884` (the per-site freshness loop)
- `.claude/skills/_shared/libraries/satellite-review-records.ts:896-925` (`reviewFreshness`, the peer manifest check)
- `.claude/workflow/scripts/batch-lane.ts` repair (units = repaired sites only)
- satellite-network-v2, phase network-review-verify

## Reproduction

1. Let verify emit repairs for a subset of sites.
2. Run `batch-lane.ts repair` and the repair batch to completion.
3. Rerun verify. It halts on the first non-repaired site whose review compared against a repaired site. Here that site was shown as affected, so the halt was `SITE_REVIEW_STALE`. A peer that isn't affected would get `PEER_REVIEW_STALE` at `:868-872`.

Seen once, on repair round 7. It should happen on any repair that changes a capture manifest.

## Expected behavior

After a repair round completes, verify can evaluate the result. Either the repair round refreshes or re-reviews the sites that compared against the recaptured ones, or freshness treats it as expected when a repaired peer's capture changes. Not provided which is intended.

## Urgency

A repair round that changes captures can never reach a passing verify. The only exit I know is to re-enter at review-prep and re-review all sites, which costs a full review round each time. The network is blocked before the human gate. This happened on Linux, not Windows.

## Suspected cause

Two rules don't fit together, and repair can't converge without a full re-review:
- `reviewFreshness` (`satellite-review-records.ts:913-924`) marks a review stale when any compared peer's live capture manifest hash differs from the one pinned in its P2 entry.
- The repair lane only re-reviews the units in `repairs.json`, and those are exactly the sites whose captures change.

Whose view: agent.

Files read: `verify-rendered-review.ts:815-895` and `satellite-review-records.ts:870-925`. Both are installed framework copies in the consumer repo, from release update commit 2d777b7a0 (release 063376a0f4b71a27e5ec33648416397ef512886e), not the upstream source.

Not inspected: whether `affectedSites` is meant to include every reviewed site, and whether a repair-lane step should re-review dependent peers. The hypothesis would be disproved if a repair round is known to pass verify without re-reviewing peers.

Related reports:
- #349 (closed): verify merged failed reviews from older builds instead of halting `SITE_REVIEW_STALE`. That is the staleness halt this report hits, not the same defect.
- #403 (open): the chrome look-alike issue that triggered this repair round.

Searched Tamdoma/tamdoma-framework, all states: author @me since 2026-10-24 (limit 20), "SITE_REVIEW_STALE" (limit 6), "repair stale peer" (limit 6), "peer capture stale repair" (limit 8).

## Source: Tamdoma/tamdoma-framework#416

# Satellite header logo <img class="site-mark"> has no width or height, so it shifts the header on load and adds to LIGHTHOUSE_FLOOR_FAILED on designed homepages

Source: Tamdoma/tamdoma-framework#416
URL: https://github.com/Tamdoma/tamdoma-framework/issues/416

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

Network `cvva-pbn-2026-q4` (renderer pinned 1.11.0 via `00-network/renderer-upgrade.json`, Linux, bun 1.4.3). `run-sites.ts` halted `HALT NETWORK_BUILD_FAILED site=site-2: site site-2 audit: index:performance` (`LIGHTHOUSE_FLOOR_FAILED`). Lighthouse performance was 82 against a floor of 85. Every metric was fast except CLS 0.34, attributed to `main#main`.

Lighthouse named two causes:
1. Design font faces without weight or style. This is already reported as #410.
2. The header brand image `<img class="site-mark" src="/favicon.png" alt="">` has no `width` or `height` attributes. This report covers that one.

site-1 passed with the same code by a small margin.

## Location

`dev-render-satellite`, network-build phase. `.claude/skills/dev-render-satellite/scripts/render-page.ts` `headerModule()` (about line 229). Present in the frozen bundles 1.11.0 to 1.11.2.

## Reproduction

Build a satellite network whose sites have saved homepage designs, then let the per-site audit run Lighthouse on the homepage. The halt is intermittent per site. It hit 1 of 2 sites before the build stopped.

## Expected behavior

The header image reserves its box before the image loads, so it adds no layout shift.

## Urgency

This blocks network-build for designed networks when the font shift from #410 pushes the total CLS over the floor.

The local workaround: add `width="96" height="96"` to the `site-mark` img, together with a fix for #410. Then freeze a bumped renderer (1.11.3) and point `renderer-upgrade.json` `to_version` at it. Note that `design-prep.ts` writes `to_version` from `DESIGN_MIN_RENDERER` (1.11.0), so rerunning prep pins the designs back to a renderer without the fix.

## Suspected cause

Supported hypothesis:
- `headerModule()` emits the img with no intrinsic size.
- `templates/styles.ts:190` sets `.site-mark { height: 2rem; width: auto; }`, so the width is 0 until the PNG decodes.
- The header then reflows, which shifts `main`.
- `favicon-assign.ts` always renders the favicon at 96x96 (`size: 96`), so the aspect ratio is fixed and known when the page renders.

Whose view: both the reporter and the agent.

Files read:
- `render-page.ts` `headerModule()`
- `templates/styles.ts:190-191`
- `favicon-assign.ts:325-360`
- `site-dist.ts:1040-1060`

Not inspected: how much of the 0.34 CLS each cause contributes on its own. Lighthouse's per-element shift breakdown would settle that.

Related reports:
- #410: font faces lack weight and style. This is the other CLS cause in the same failure.
- #396 and #372: font preload and CLS on the Lighthouse floor. These are a different mechanism.
- #406: the header shows the favicon instead of the logo. Same element, different defect.

Searched Tamdoma/tamdoma-framework, all states:
- `--author @me created:>=2026-10-24`, limit 30
- "font-face designStylesheet", limit 10
- "site-mark CLS", limit 10
- "LIGHTHOUSE_FLOOR_FAILED", limit 10

## Source: Tamdoma/tamdoma-framework#418

# Saved satellite homepage design with hex surface_foreground role colors passes design checks, then network-build halts TOKEN_CONTRACT_FAILED

Source: Tamdoma/tamdoma-framework#418
URL: https://github.com/Tamdoma/tamdoma-framework/issues/418

Origin repo: Tamdoma/tamdoma-framework

Unverified intake.

## Observation

network-build halted on one designed site:

```
HALT NETWORK_BUILD_FAILED site=site-7: token contrast stamp failed: HALT: TOKEN_CONTRACT_FAILED
```

site-7's saved design (`site-7/05-design-system/homepage-design/manifest.json`, rendered to `site-7/05-design-system/tokens.yaml`) gives some dark-scheme `surface_foreground` role colors as raw hex instead of scheme references:

- `base.inverse: '#ffffff'`
- `card` and `elevated`: `body: '#2a2116'`, `heading: '#14213a'`, `link: '#7a2e1d'`, `muted: '#5c5040'`

The other roles use references such as `text.primary` and `brand.accent`. The design was saved and the network-homepage-design phase closed with no error. Sites 1-6 built and passed audit before the halt. Sites 8-10 were never reached and have no hex roles.

## Location

- Network cvva-pbn-2026-q4, satellite-network-v2 blueprint, network-homepage-design to network-build.
- Render side: `dev-render-satellite` `scripts/site-dist.ts` calls `stampTokensFile` from `.claude/skills/design-create-design-system/scripts/verify-token-contrast.ts`.
- Design side: `design-satellite-homepage` (`subroutines/units/site-design.md`, `scripts/record-design-step.ts`), `.claude/skills/_shared/libraries/homepage-design.ts`.
- Renderer 1.11.4 (local build), Linux, bun 1.4.3.

## Reproduction

1. Have a site design session write a manifest palette whose `semantic.colors.<scheme>.surface_foreground` roles include a hex string.
2. Close network-homepage-design. Nothing rejects the design.
3. Run network-build. It halts `TOKEN_CONTRACT_FAILED` on that site.

Seen once, on 1 of 10 sites.

## Expected behavior

A palette the build's token contract rejects is caught when the design is saved.

## Urgency

network-build cannot finish for the network. Every earlier site is rebuilt on the next run. The workaround is an operator-named redesign through `00-network/homepage-design-request.json` (`operator_named_sites`), re-entering network-homepage-design, then rerunning network-build. `design-prep.ts` also rewrites `00-network/renderer-upgrade.json` `to_version` back to `DESIGN_MIN_RENDERER` on every run, so a locally pinned renderer must be repointed after the re-entry.

## Suspected cause

Supported hypothesis. `verify-token-contrast.ts:36` `schemeValue` treats every role value as a dot reference into the scheme and walks it segment by segment, so `'#ffffff'` resolves to nothing, `checkContract` (`:107`) fails and `stampTokensFile` throws `TOKEN_CONTRACT_FAILED`.

The main condition is that the design phase never runs this contract on the saved palette. `parseHomepageDesignManifest` (`homepage-design.ts:158`) only checks that `palette` is an object. `record-design-step.ts` does not call the contrast check. `.claude/workspaces/seo/satellite-network/schemas/satellite-tokens.schema.json` pattern-checks hex on primitive colors only and puts no rule on `surface_foreground` values. The contributing condition is that `site-design.md` says role classes resolve to `surface_foreground` but does not say the values must be references.

Whose view: both.

Files read: `verify-token-contrast.ts`, `homepage-design.ts:150-165`, `design-prep.ts:369-430`, `site-design.md`, `satellite-tokens.schema.json`, `record-design-step.ts` (grep only), and the site-7 `tokens.yaml`.

Not inspected: whether `check-design-instructions.ts` or a design-side test checks role values. A design-time check that already rejects hex roles would disprove the main condition.

Related reports:
- Tamdoma/tamdoma-framework#411: same pattern (the design passes design checks, then the build rejects the palette), but a different case (an unknown `brand` key, `TOKEN_REF_UNRESOLVED` in `tokens-css.ts`).
- Tamdoma/tamdoma-framework#414: a different token halt at network-build (dark-only scheme schema drift).
- #417, #416, #410: earlier renderer issues found on the same network.

Searched: Tamdoma/tamdoma-framework, all states, own reports since 2026-10-24 (limit 20), "surface_foreground hex" (limit 8), "TOKEN_CONTRACT_FAILED" (limit 8).

## Source: operator 2026-10-27T19:03Z

I just pulled a new set off gh issues. Analyze them and use slot b consultant (active codex pane in this herdr tab) to help you. Think about them from a systems thinking perspective. Consolidate them together and see if the same systemic issue plagues multiple of those issues. Then consolidate them together and find the best most elegant solutions. Always lean towards removing code and removing bloated overengineered subsystems if that helps resolving the problem and making things faster, cheaper and better quality. Do it on autopilot and when you're done charting, tell the watcher (watch-framework tab) to start the lifecycle process.

## Agent findings

Opening map (A and B blind, merged): [map-merged.md](../satellite-design-lane/slots/map-merged.md). Chart-specific findings live in forks/.
