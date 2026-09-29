# Leaf-draft review C, renderer-nav-chrome

F1 chrome-copy Why, wrong lines. "Home" is at `render-page.ts:143`, the skip link at `:221`, the canonical at `:211` (grep -n on 2026-09-28).
Replace with: `dev-render-satellite/scripts/render-page.ts:111,143,221,243-248` and `render-page.ts:211,240-251`.

F2 chrome-copy criterion 4 contradicts the verify flow. `verify-network.ts:18` exits 1 only on a halt or an unmappable finding, and repairs exit 0 (`:6-17`). Its ITEM_KIND map holds only paragraphs, review and links (`:84-100`), so a chrome finding has no repair kind. The sentence "halts" also contradicts the next sentence "repairs chrome.json". editorial-identity criterion 7 already uses the repair flow.
Replace with: "Content verify emits item code `chrome_copy_invalid`, repair kind `chrome`, naming the site, route and field when a nav root has no label, a label exceeds 22 characters, or a required field is blank. ITEM_KIND gains `chrome`, whose repair rewrites `chrome.json`, not a page body. Verify halts only when `chrome.json` is missing."

F3 chrome-copy criterion 5 duplicates contact-page criterion 3. That leaf adds `noindex` to `data/sitemap.schema.json`, drops noindex entries from `sitemap.xml` and nav, and emits the robots meta. Both leaves are blocked by editorial-identity, so neither lands first by rule.
Replace the second sentence with: "The `noindex` sitemap field, its robots meta and its exclusion from `sitemap.xml` and nav are one shared change with `contact-page` criterion 3. Whichever leaf lands first adds it and the other reuses it. The 404 sets the same flag."

F4 ISSUE.md rebase list is short. `renderer-release-1-0-1` (plan.synthesis, no blocker) sets `RENDERER_VERSION` to `1.0.1` and freezes it. `one-client-link` (implement) plans `1.1.0` and deletes `extractAuthoredFooter` (`one-client-link/plan.md:111-114`), which is the footer chrome-copy's `footer_line` lands in.
Replace the last sentence with: "Whichever lands later rebases onto the earlier version, as do `renderer-release-1-0-1`, `one-client-link` and `contact-page`. No brief names a version number. `chrome-copy` writes `footer_line` into the footer as `one-client-link` leaves it."

F5 site-nav criterion 3 has no persistence surface. The renderer reads `07-build/variant-assignment.json`, whose sources are only seed, fixture and review (`variant-assignment.ts:174`, `site-dist.ts:377-382`). The planner writes `03-ia/sitemap.json`, whose schema has `additionalProperties: false`. `satellite-review` criterion 6 rewrites a site's assignment with `source: 'review'`, so a behaviour stored there would not survive a repair.
Replace with, appended to criterion 3: "The planner writes `header_behaviour` and `mobile_menu` per site to `03-ia/chrome-plan.json`. The renderer reads them from there and never from `variant-assignment.json`, so a review repair cannot change them."

F6 site-nav design lists `satellite-site-capture.ts`, `satellite-review-records.ts` and `rendered-satellite-review.md` as owned, but the open leaf `satellite-network-simplify/satellite-render/satellite-review` (merged, blocked by satellite-build) owns capture, the review worker, the repair and the records (its brief criteria 1, 4, 6).
Replace "Dependencies: blocked by `chrome-copy`" with: "Dependencies: blocked by `chrome-copy` for the section-root function and labels, and by `satellite-review` for the capture script, record types and repair it adds to."

F7 operator-photos criterion 7 misses the audit. `audit-core.ts:863-870` reads `06-images/image-manifest.json`, halts `IMAGE_SLOT_MISSING` for any listed slot without a file, and checks EXIF on those files. With raster slots gone the manifest lists none, and the audit never sees the photos.
Replace with, appended to criterion 7: "`checkImageSlotsAndExif` reads `06-images/photos.json` instead of manifest slots, halts `IMAGE_SLOT_MISSING` for a declared file that is absent, and checks EXIF on every photo. A site with no `photos.json` passes."

No other blocking findings. Phase names `content-verify` and `network-build` exist (`satellite-network-v2.md:124`). Playwright is installed (`package.json:139`). The other cited lines check out.
