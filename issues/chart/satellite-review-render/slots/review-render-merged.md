# Merged fork notes: review-render (A + B)

Sources: A's research (forks/review-render.md Findings, written after this merge), [review-render-B.md](review-render-B.md). Tags show which slot holds each point.

## Q1 (#435) package chrome measurement and recapture

Options:
- Renderer-owned menu plus semantic header (A,B). Links `details.site-menu a[href]` (drop `nav`), toggle `details.site-menu > summary`, chrome root = the `header` containing the menu, else the first `header`; pooled `.site-topbar` kept first so frozen pooled rebuilds measure as before (A). Brand = first link outside the menu (A) / the home link outside the menu (B). Same lookup feeds desktop header fit and scrolled/anchor cover; pinned = rendered header with computed position sticky or fixed, not `data-behaviour` (A,B). Cost: one shared lookup string reused by five expressions.
- Missing target reported as a failure, never as a zero-overflow pass (B; A agrees).
- Two reported selector swaps only (rejected A,B: leaves header-fit and pinned checks on pooled markup).
- Require packages to adopt pooled classes or measurement attributes (rejected A,B: turns a measurement bug into redesign and spends the one repair).
- Recapture identity: hash the measurement source automatically (A,B). A: one hash over `page-measure.mjs` and `satellite-site-capture.ts` replaces `CAPTURE_CONTRACT_VERSION` (the capture set and measured shapes live in those two files). B: hash `page-measure.mjs`, keep the manual version for other changes. Both: record it in each capture manifest and compare it in `peerCaptureCurrent` as well as the request fingerprint, so an unchanged peer is not reused with old measurements (B; A adopts).
- Manual version bump only (rejected A,B: the #435 recurrence path).

Evidence: page-measure.mjs EXPR_LAST_LINK_* (`nav` ancestor), EXPR_PHONE_HEADER (`.site-topbar ?? .site-header`, early return gives toggle_visible false), EXPR_HEADER_FIT (`.site-header nav ul, .site-topbar nav ul`), JS_PINNED_COVER (`header[data-behaviour="pinned"], .site-topbar`); site-package-render.ts packageMenuHtml (`details.site-menu > ul`, focusout closes); fixture chrome.html `<header>{{{logo}}}{{{nav}}}</header>` with no brand link; prepare-rendered-review.ts requirementsFingerprint + CAPTURE_CONTRACT_VERSION "6"; peerCaptureCurrent checks build/dist/package only (A,B; better-than-training, HEAD 4d6c1ff7f, 2026-10-27).

Pitfalls: arbitrary chrome has no guaranteed brand link, so brand_text may be empty while brand_clipped stays judgeable (A,B; proof uses a differently classed header, a utility link before the brand, a home link inside the menu). Broader lookup turning real defects green (B; proof keeps a hidden toggle, a clipped brand, an unreachable last link and a sticky header covering an anchor red). Recapture of peers (B; proof changes measurement source with build/dist unchanged).

Open: B Q4, what minimum header semantics package authoring promises. A: none new; measurement degrades to a reported failure when no header exists.

## Q2 (#437) package layout defects into the one design repair

Options:
- Reuse `kind: design` (A,B). The rubric widens design from leaked template-name headings to any P1 failure on a package site whose cause is the package's markup or CSS (overlap, clipping, wrap, overflow, hidden or covered controls); wrong words stay `page_content` or `chrome`, a bad photo entry stays `photo` (A,B). Drop the required `heading` field; a design finding is `url_path` + `failure` (A,B). Reason text `${url_path}: ${failure}`.
- All page_content on package sites becomes design (rejected A,B: copy goes to a worker that cannot edit it).
- Separate layout request, worker or allowance (rejected A,B).
- Merge order: B moves the design/variety merge before the content/photo halt and writes requests first. A keeps the halt first: a rerun of verify after the copy fix writes the same requests, no repair work is lost, and every halt still leaves no output.
- Single-site networks: designFindings feed the request merge only inside the `siteIds.length >= 2` block, so a one-site design finding writes nothing (B). A adopts: the design-request merge runs at any site count, variety pairs only with two or more.
- Request `source`: B renames `network-variety` to a general rendered-review source. A keeps the value (design-prep reads `reasons` only; rename is wording).

Evidence: rendered-satellite-review.md Step 2 and Step 3 (design reserved for leaked headings, "any other P1 fail" is page_content); verify-rendered-review.ts mergeReviewFindings throws PAGE_CONTENT_REPAIR_REQUIRED, mergeVarietyFindings folds designFindings into one request per site under DESIGN_REPAIR_ALLOWANCE; site-review.schema.json and satellite-review-records.ts parseFinding require `heading`; design-prep.ts reads reviewRequest.reasons (A,B; better-than-training, 2026-10-27).

Pitfalls: classification by symptom instead of owner (B: reviewer needs package source; A: rule is "words wrong → content/chrome, else design on a package site", renderer-owned defects reach the operator through the existing blocked row after the one repair). Mixed failures (A,B: proof carries layout + variety + copy on one network).

Open: B Q5, does the reviewer receive the package files.

## Q3 (#423, #417) responsive photos

Options:
- Derivatives for every placed photo in `copyPhotosToAssets` (drop the hero-background filter), and `photoImg`, the only package photo emitter (heroFigures and inline figures), emits `srcset` and `sizes` (A,B). Today derivatives exist only for hero backgrounds and nothing emits them, so every package photo ships full size (A,B). Sizes: `100vw` where no tighter guarantee exists (A,B); A adds `sizes="auto, 100vw"` on lazy images (HTML `sizes=auto`, Chromium 126+) and `fetchpriority="high"` on eager ones. Widths: A keeps the existing 640/1024; B suggests 480/640/1024/1280.
- Section backgrounds: B converts them to the responsive img path; A leaves CSS background-image unchanged and narrows the outcome to photos rendered as `<img>` (package site.css may style `[data-section]` backgrounds; no report names them).
- #417 legacy design-slot path: no change (A,B); frozen bundles stay (B-frozen). The fix ships as a new renderer version, not a re-freeze of 1.12.0, since 1.12.0 already built consumer sites (A,B).
- Hub thumbnails: not on the package path (packageItemsHtml emits links only); add none (A,B).
- Patch only the reported hero, or lower the floor (rejected A,B).

Evidence: site-dist.ts copyPhotosToAssets (`placement !== "hero-background"` return before the derivative loop), HERO_SRCSET_WIDTHS; render-page.ts photoImg (no srcset), bodyWithPhotos section background `url()`; site-package-render.ts heroFigures, expandPackageBindings (no photo bindings), packageItemsHtml (links only); renderers/1.12.0 frozen, RENDERER_VERSION 1.12.0 (A,B; better-than-training, 2026-10-27).

Pitfalls: stub images exercise the decode fallback (B: proof uses real decodable large and small images); no upscaling or duplicate widths for small sources (B); performance claim (A,B: proof is candidate selection at phone width, no Lighthouse score claim).

## Points where slots differ

1. Q1 brand anchor: first link outside the menu (A) vs home link outside the menu (B).
2. Q1 manual contract version: delete (A) vs keep beside the hash (B).
3. Q2 merge order: halt first (A) vs write design requests first (B).
4. Q2 request source rename: keep (A) vs rename (B).
5. Q3 section backgrounds: unchanged and excluded (A) vs responsive img (B).
6. Q3 widths: 640/1024 (A) vs 480/640/1024/1280 (B).
