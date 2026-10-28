# Slot B blind notes: review-render

Independent position, 2026-10-27. Read the supplied intake, my opening map sections C2/I9/I11 and measurement fork, the B-frozen/B-built locks, and repository source. No peer notes or fork files read. This is source-backed design research, not a browser reproduction or implementation. Evidence tiers follow **Research** in `chart-issues/assets/questions.md`.

## Q1. Package chrome measurement and recapture

### Pick, reason and cost

**D1. Measure the existing renderer-owned menu and semantic site header.** Select links through `details.site-menu a[href]` and the toggle through `details.site-menu > summary`. Remove the `nav` ancestry assumption. Find the site header containing that menu, rather than requiring `.site-header` or `.site-topbar`. Identify its brand through the home link outside the menu, rather than its first arbitrary anchor. Retain actual visibility, hit testing, keyboard reachability and clipping checks.

Use the same package-aware header/menu identification for desktop header fit and scrolled/anchor coverage. Those expressions also assume pooled markup. For sticky/fixed coverage, use the rendered header's computed positioning and geometry rather than requiring the old `data-behaviour` attribute. A missing or ambiguous measurement target must be reported as such, not returned as a successful zero-overflow result. This fixes observation without consuming a package's repair allowance or requiring existing 1.12.0 packages to adopt pooled classes.

**D2. Bind capture reuse to the measurement implementation automatically.** Hash `page-measure.mjs` with the existing file-hash machinery. Include that identity in the existing requirements fingerprint and each capture manifest. Compare it in `peerCaptureCurrent`, as well as the request-resume decision. A missing identity means an old capture needs recapture. Keep the existing capture-contract revision for other capture-set/schema changes. Add no cache or parallel freshness file.

This revises my opening-map preference for a manual contract bump. The question requires a measurement change to force recapture, and a manual bump does not guarantee that. It also leaves the separate peer-capture reuse path untouched. Cost: one source digest, one manifest field, small read-time checks, and recapture even after a nonfunctional measurement-source edit. The first run invalidates old captures and requires fresh judgments under their new hashes.

### Rejected options

**O1. Add only the two reported selector substitutions.** Leaves desktop header checks able to return false success and sticky/anchor checks dependent on legacy chrome.

**O2. Only bump `CAPTURE_CONTRACT_VERSION`.** Useful for this release, but future edits can forget it. More importantly, planned sites recapture while unchanged peer sites can still reuse old measurements.

**O3. Require existing packages to adopt pooled classes or new measurement attributes before review.** Turns a measurement defect into redesign work and may spend the one repair on sound layouts. Semantic discovery covers the reported arbitrary-class headers without that migration.

**O4. Let screenshot prose override failed measurements.** Leaves reviewer and verifier judging different contracts and can conceal real clipped or hidden controls.

### Evidence

**E1 — operator, intake #435, report dated 2026-10-27.** Ten 1.12.0 sites reportedly fail link visibility and nine fail header discovery despite visible controls. The alleged focus-close sequence is plausible, but its full causal chain was not replayed here.

**E2 — better-than-training, inspected 2026-10-27.** `page-measure.mjs`: `EXPR_LAST_LINK_*` requires `nav`; `EXPR_PHONE_HEADER` requires two legacy classes and takes the first anchor; `EXPR_HEADER_FIT` requires legacy classes plus `nav ul` and returns zeros when none exists; `JS_PINNED_COVER` requires old pinned selectors. `site-package-render.ts::packageMenuHtml` emits direct `ul` children and closes on focus leaving.

**E3 — better-than-training, inspected 2026-10-27.** `prepare-rendered-review.ts::requirementsFingerprint` hashes contract version, build/dist/sitemap/manifests/package, but not measurement source. `peerCaptureCurrent` checks build/dist/package only. `satellite-site-capture.ts::captureSite` currently writes no measurement identity. Existing `page-measure.test.ts` exercises pooled header classes and a nested menu `nav`, so its green result alone cannot establish package support.

### Pitfalls and what removes them

**R1. Arbitrary valid chrome has no universal brand selector.** `site-design.ts::checkPackageRender` requires nav/body bindings but does not establish a unique semantic header or brand anchor. Prove discovery on actual 1.12.0 chrome with a differently classed header, a preceding utility link, and a home link inside the menu as well as the brand outside it. If chrome lacks identifiable header/brand semantics, report that structural limitation explicitly. Do not claim that arbitrary HTML can be identified reliably by a larger selector list.

**R2. A changed request can still contain stale peer measurements.** Prove a measurement-source change with build/dist bytes unchanged recaptures both planned and peer sites, changes the relevant manifest hashes, and invalidates old reviews. An unchanged second run must resume.

**R3. Broader discovery can turn real defects green.** Browser proof must include hidden/covered toggles, a clipped brand, a menu whose last link cannot be reached, and a sticky header covering an anchor. Static chrome must remain distinguishable from pinned chrome. Exercise the actual package DOM and a frozen pooled rebuild without changing either frozen renderer.

### Question the fork does not ask

**Q4. What minimum header and brand semantics does package authoring promise?** The current checker does not answer this. Prefer a unique semantic site header and home-linked brand over author-configured selector maps. Any newly required authoring constraint must be explicit, with a disposition for existing pinned packages, rather than silently assumed by measurement.

## Q2. Package layout findings into the one design repair

### Pick, reason and cost

**D3. Reuse `kind: design`, classified by the file that owns the defect.** A package template or `site.css` defect is design, including an obscured heading or a CSS-wrapped Menu label. Wrong authored words remain `page_content` or the existing `chrome` field route. A defective photo entry remains `photo`. A renderer-owned markup defect is not something a package worker can repair and needs an explicit operator disposition.

Generalize the existing design-finding contract beyond heading leakage. Keep `url_path` and `failure` with page/state/capture evidence and the implicated package file or selector. Stop requiring `heading` for every design finding. Update the rubric, records parser/schema and merge formatting together. The label wrapping from package CSS does not become a `chrome.json` copy repair merely because it appears in the header.

**D4. Complete the design/variety merge before applying content/photo halts.** First validate current reviews and required variety evidence. Collect layout and variety reasons into the existing per-site request and allowance calculation. Persist the actionable design requests and blocked rows, then report any genuine content/photo blocker through its existing halt. Such a blocked pass remains blocked and must not claim a successful envelope. This keeps true copy failures out of design while preserving the available design work in the same pass.

Run the common design merge for a single-site network too. Only the pairwise variety input is conditional on having peers. Keep the current one repair per package cycle. Combine all reasons for a site before issuing its repair, and block an exhausted allowance instead of opening another cycle. Replace the misleading request `source: network-variety` with one general rendered-review source, since variety and layout can coexist in one request. Cost: a narrow contract change and merge ordering change, with no new worker or repair budget.

### Rejected options

**O5. Convert all `page_content` findings on package sites into design.** A package does not own authored body copy, photo descriptions or content facts. This routes defects to a worker without authority to fix them.

**O6. Add a separate layout repair request, worker or allowance.** Duplicates the existing package repair and lets variety and layout compete for or bypass the same budget.

**O7. Keep the early content halt, or ask operators to hand-write variety requests.** Drops valid repair work from mixed passes and misstates its source.

### Evidence

**E4 — operator, intake #437, report dated 2026-10-27.** Package CSS reportedly hid a contact H1 and wrapped a Menu label. Manual requests reached revision-2 design repairs. This supports the route's feasibility, not independent proof of the repaired rendering.

**E5 — better-than-training, inspected 2026-10-27.** Rendered reviewer **Step 2: Judge P1** and **Step 3: Findings and write** reserve design for template-name headings and send other failures to page content. `satellite-review-records.ts::ReviewFinding` and `parseFinding` require `heading` on design findings. `verify-rendered-review.ts::mergeReviewFindings` throws on content/photo before the variety block.

**E6 — better-than-training, inspected 2026-10-27.** `mergeVarietyFindings` already folds design reasons and same-design pairs into one request per site and enforces `DESIGN_REPAIR_ALLOWANCE`. Its caller currently runs only within the multi-site block. `DesignReviewRequest` and its write schema fix source to `network-variety`. `design-prep.ts` already consumes review reasons, increments revision within the same cycle, and blocks a spent allowance.

### Pitfalls and what removes them

**R4. Classification follows visible symptoms rather than ownership.** Give the reviewer package-source access and require a concrete owner with capture evidence. Contrast an H1 hidden by CSS with an incorrect H1 string, and a CSS-wrapped toggle with an incorrect authored nav label. Check those outcomes with judgment, not required prose wording.

**R5. Mixed failures still discard repair work.** Exercise layout, variety, genuine copy and photo failures together. Design requests and exhausted-allowance rows must survive before the copy/photo halt. Preserve freshness and coverage validation before publishing requests.

**R6. The shared route works only for pairs or spends two repairs.** Exercise one packaged site with layout failure, and a site carrying both layout and variety reasons. Each gets one request, one same-cycle repair, then a blocked disposition if it fails again. No automatic redesign of pooled or other pinned sites.

### Question the fork does not ask

**Q5. Does the rendered reviewer receive the owning package files?** A PNG proves overlap but cannot by itself identify whether CSS, renderer markup or content owns it. The review inputs must make that distinction possible. The existing capture hashes identify the build, but do not give the worker the source by themselves.

## Q3. Responsive placed photos and the legacy homepage path

### Pick, reason and cost

**D5. Generate candidates in the existing shared asset stage and consume them wherever the active package renderer emits a placed photo.** Remove the `hero-background` filter from `copyPhotosToAssets`. Use a small fixed width set below intrinsic width, such as 480/640/1024/1280, without upscaling, and retain intrinsic dimensions, alt/decorative semantics and eager/lazy intent. Reuse hashed asset output and `photoImg` rather than introducing another optimizer or asset manifest. Deduplicate repeated source/width work within the build where the same source is reused.

`photoImg` must emit `srcset` and truthful `sizes`. Use `100vw` where package CSS supplies no tighter layout guarantee. A smaller card-specific size requires an actual card-width contract, not a universal guessed width. Preserve eager loading for leading photos and lazy loading below the fold. Do not claim that responsive candidates alone guarantee a Lighthouse score.

The active section-background path also needs attention: `bodyWithPhotos` currently places the full source in CSS `background-image`. Generating candidates alone leaves that photo unoptimized. To satisfy the question's all-photo `srcset` requirement, emit its decorative image through the shared responsive image path while preserving its background positioning, content overlay and opaque contrast surface. That requires package-layout proof, not just HTML attribute assertions.

**D6. Treat #417's retired homepage slot path as historical coverage, not a second implementation target.** Publish the photo fix as a new frozen package renderer. Do not edit old frozen bundles or automatically move existing pins. Operator-named redesign is how an existing affected network obtains the new package renderer, consistent with B-frozen/B-built.

Cost: extra encoding and asset bytes during builds, a shared image-emission change, and a versioned renderer release. No per-request image service. Decoder failures must be reported with source context rather than silently passing as optimized source-only output. An intrinsically small image legitimately needs no larger derivative set.

### Rejected options

**O8. Patch only the reported hero or lower the Lighthouse floor.** Leaves other placements downloading large sources and weakens the gate without fixing delivery.

**O9. Generate derivatives but leave `photoImg`, backgrounds or other consumers using only `src`.** Files existing in assets do not make browsers request them.

**O10. Extend legacy `photo.<slot>` bindings or backport into frozen pooled bundles.** Revives a retired contract and conflicts with immutable rebuilds and explicit pin changes.

**O11. Add package photo bindings or hub thumbnails to close historical #423 wording.** These are not active features to repair. `packageItemsHtml` currently emits link lists, and package bindings contain no `photo.<slot>` grammar. Add no new presentation feature under this fix.

### Evidence

**E7 — operator, intake #423/#417, reports read 2026-10-27.** Historical 1.11.x builds reportedly missed the performance floor with large single-source heroes and thumbnails. #423 reports a local all-placement candidate fix clearing its five-site build. These observations do not establish that the active package renderer still has either legacy thumbnail or photo-slot emitters.

**E8 — better-than-training, inspected 2026-10-27.** `site-dist.ts::copyPhotosToAssets` returns before derivatives unless placement is hero-background. `render-page.ts::photoImg` emits no `srcset`/`sizes`; `bodyWithPhotos` uses source-only CSS backgrounds. `site-package-render.ts::heroFigures` calls that image helper even for hero-background placements. Thus generated candidates are not sufficient even for that placement on the active renderer.

**E9 — better-than-training, inspected 2026-10-27.** `site-package-render.ts::expandPackageBindings` supports body/items/nav/logo/client_link plus site.name/page.title, not photo slots. `packageItemsHtml` is the package hub/list route. Legacy `homepage-design-render.ts::DesignSiteFacts` carries href/alt/decorative photo slots. `site-dist-photos.test.ts` uses header-only image fixtures and explicitly dropped old derivative coverage, so it cannot prove real encoding or browser candidate selection.

**E10 — operator, B-frozen/B-built decisions dated 2026-10-26, read 2026-10-27.** Frozen pooled bundles remain rebuild-only and built networks retain their pins until named for redesign. These locks rule out silent upgrades or edits to old bundles.

### Pitfalls and what removes them

**R7. Tests accept unreadable image stubs and exercise the source-only decoder fallback.** Prove derivatives with decodable real large and small images, inspect candidate pixel widths, and assert real browser `currentSrc`/transfer behavior at representative viewport sizes. Do not make decoder failure a successful responsive-image proof.

**R8. `sizes` overstates or understates arbitrary package layouts.** Check actual rendered widths, high-density selection, and section-background cover behavior. Keep a conservative viewport size where there is no tighter package contract. Assert no upscaling or duplicate widths for small sources.

**R9. Source works but the shipped renderer or performance still fails.** Execute the actual newly frozen bundle with representative large photos and measure Lighthouse against the unchanged floor. Separately prove existing frozen pins rebuild unchanged. This pass ran neither proof and claims no score improvement.

### Question the fork does not ask

**Q6. Does “every photo” include decorative section backgrounds, and are hub thumbnails actually still required on the package path?** My pick includes existing section backgrounds and excludes inventing missing thumbnail or photo-binding features. If a real active package photo consumer is found beyond these emitters, trace it to the same candidate metadata rather than adding an independent delivery path.
