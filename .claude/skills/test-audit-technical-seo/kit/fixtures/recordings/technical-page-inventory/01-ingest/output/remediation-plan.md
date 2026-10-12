# Remediation Plan: page-inventory-ref-test

- Site: https://page-inventory.ref.test/
- Crawl end: 2026-04-20T11-40-45Z (manifest status: complete, export tier: extended)
- Source: `findings.json` beside this file (394 findings, 425-row `page_inventory`)
- Exports delivered: `internal_all.csv`. Every fact below comes from `Internal:All`. Dedicated exports were not in the bundle, so titles, descriptions, H1, canonicals, directives, redirects and image sizes use `Internal:All` as the fallback source.
- Platform hint: asset URLs under `/wp-content/` and `/elementor/` point to WordPress with Elementor. No `project_path` was given, so no file targets are listed.

## Executive Summary

No `crawl_overview` export was delivered, so this summary uses the manifest and the page inventory instead of a `site-overview` finding.

- URLs crawled: 425 (200: 385, 301: 36, 404: 4). HTML: 189, of which 149 return 200 and 145 are indexable.
- Canonicals on 200 HTML pages: 148 self, 1 other, 0 missing.
- Indexable HTML pages missing title or H1: 0.

| Severity | Count | auto-fixable | review-needed | external |
|---|---|---|---|---|
| error | 6 | 0 | 6 | 0 |
| warning | 259 | 258 | 1 | 0 |
| info | 129 | 44 | 79 | 6 |
| **total** | 394 | | | |

Unclassified findings: 0. AMP findings: 0.

Priorities: fix the two sitewide links to 404 pages, decide the noindex/canonical pattern on paginated archives, collapse the redirect chains, then batch-rewrite the long titles and descriptions.

## Errors

### E1. Broken URLs (http-status, review-needed)

| URL | Status | Unique inlinks | Reached via redirect from |
|---|---|---|---|
| `/toys-for-tots/` | 404 | 149 | - |
| `/early-bird-special/` | 404 | 149 | - |
| `/blog/why-hvac-air-filters-are-so-important/` | 404 | 1 | - |
| `/blog/what-happens-in-an-hvac-consultation/` | 404 | 0 | `/what-happens-in-an-hvac-consultation/` |

What to change:
1. `/toys-for-tots/` and `/early-bird-special/` each have 149 unique inlinks, which equals the number of 200 HTML pages. That pattern points to a sitewide header, footer or menu link. Either restore the pages or remove or replace the menu links in the WordPress menu or Elementor header/footer template. The business decides which.
2. `/blog/why-hvac-air-filters-are-so-important/` has 1 internal link. Restore the post, or 301 it to the closest live post and update the linking page.
3. `/blog/what-happens-in-an-hvac-consultation/` has no direct inlinks but is the target of a redirect (see E2).

### E2. Redirect to a broken target (redirect-chain, review-needed, crawl budget)

- `/what-happens-in-an-hvac-consultation/ (301)` -> `/blog/what-happens-in-an-hvac-consultation/ (404)`

What to change: pick a live destination, then point both URLs at it with a single 301. Derived from the `Internal:All` Redirect URL join because no `redirect_chains` export was delivered.

### E3. noindex combined with a cross-canonical (directives, review-needed)

- `/reviews/page/2/`: meta robots `noindex, nofollow, max-image-preview:large`, canonical `/reviews/`, indexability status `Canonicalised,noindex`.

What to change: send one signal. Either keep the page indexable with a self-canonical (the usual choice for paginated series) or keep noindex and drop the cross-canonical. This is an SEO plugin setting for paginated archives. Apply it together with I2 so all archive pagination follows one rule.

## Warnings

### W1. Multi-hop redirect chains (redirect-chain, auto-fixable, crawl budget)

| Start | Hops | Final |
|---|---|---|
| `/how-do-i-know-if-my-heat-pump-is-working-properly/` | `/blog/how-do-i-know-if-my-heat-pump-is-working-properly/` | `/blog/` (200) |
| `/furnace-repair-vs-furnace-replacement-whats-right-choice/` | `/blog/furnace-repair-vs-furnace-replacement-whats-right-choice/` | `/blog/` (200) |
| `/how-to-relight-your-furnace-pilot-light/` | `/blog/how-to-relight-your-furnace-pilot-light/` | `/blog/` (200) |
| `/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` | `/blog/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` | `/blog/` (200) |
| `/why-is-my-furnace-blowing-cold-air/` | `/blog/why-is-my-furnace-blowing-cold-air/` | `/blog/` (200) |

What to change: point each start URL straight at its final destination in the redirect manager, so each one takes a single 301 hop.

### W2. Cross-canonical (canonical, review-needed)

- `/reviews/page/2/` canonicalises to `/reviews/` (target 200, Indexable).

What to change: resolve this together with E3. A paginated page that canonicalises to page 1 hides the items listed on page 2.

### W3. H1 issues (h1, auto-fixable)

- `/careers/`: two H1s (`Working for`, `Robert B. Payne heating & air`). Merge them into one H1 or demote the second to H2 in the Elementor template.
- Duplicate H1 across paginated series: `/reviews/`, `/blog/`, `/reviews/page/2/`, `/blog/page/2/`, `/blog/page/3/`, `/blog/page/23/`. Page 2+ repeats the page 1 H1 ("Our Blog", "OUR REVIEWS"). Append the page number in the archive template, or leave it as is if E3/I2 keep these pages noindexed.

### W4. Page titles (page-title, auto-fixable)

122 pages on 200 HTML. 121 are over 60 characters and/or 561 px. 1 is under 30 characters. There are no missing, duplicate or placeholder titles.

What to change: rewrite each title to 60 characters or fewer and 561 px or fewer. Put the page topic first and shorten the brand suffix, which most titles share (for example `| Robert B. Payne`). Edit the per-page SEO title in the SEO plugin. If the suffix comes from a global title template, shortening it there fixes most rows at once. The full list is in Appendix A.

### W5. Meta descriptions (meta-description, auto-fixable)

- Missing: `/blog/`, `/blog/page/2/` (noindex), `/blog/page/3/` (noindex), `/blog/page/23/` (noindex), `/service-areas/`.
- Over 155 characters and/or 985 px: 119 pages. There are no duplicate or placeholder descriptions.

What to change: write unique descriptions for `/blog/` and `/service-areas/` first, because they are indexable. Trim the long ones to 155 characters or fewer and keep the call to action. The full list is in Appendix B.

## Info

### I1. Redirect inventory (redirect, review-needed)

36 URLs return 301 (no 302s). 32 of them still receive internal links, 55 inlinks in total. 14 old blog post URLs 301 to the `/blog/` index instead of a matching post, and Google may treat those as soft 404s.

What to change: update internal links to point at final URLs. This export does not identify which pages link to the redirected URLs, so an `all_inlinks` or `redirection_(3xx)_inlinks` export is needed. Review whether the post-to-`/blog/` redirects should go to a related live post instead. The full list is in Appendix C.

### I2. noindex,nofollow on blog pagination (directives, review-needed)

- `/blog/page/2/`: `noindex, nofollow, max-image-preview:large`, self-canonical.
- `/blog/page/3/`: `noindex, nofollow, max-image-preview:large`, self-canonical.
- `/blog/page/23/`: `noindex, nofollow, max-image-preview:large`, self-canonical.

The crawl does not show whether this was intended. nofollow on archive pages stops crawlers from following links to older posts that are listed only on page 2 and later. If those posts should be found through the archive, remove `nofollow`, and also `noindex` if pagination should be indexed. Decide together with E3.

### I3. Low internal linking (inlinks, review-needed)

40 indexable pages have fewer than 3 unique inlinks (all have exactly 2). All are under `/blog/`. None are orphans. Add contextual links from related service pages to the posts that matter most. Which links go where is an IA decision. An `all_inlinks` export would show whether the existing inlinks come from the nofollow archive pages.

### I4. Oversized images (image-asset, auto-fixable)

44 images are over 100 KB, 22 MB in total. The largest:

- `/wp-content/themes/rds-child/img/additional-assets/section-3.png`: 4419 KB (image/png)
- `/wp-content/themes/rds-child/img/additional-assets/section-2.png`: 3923 KB (image/png)
- `/wp-content/uploads/2024/04/ac-filter.jpg`: 1313 KB (image/jpeg)
- `/wp-content/uploads/2024/07/CGL5791-1.jpg`: 1057 KB (image/jpeg)
- `/wp-content/uploads/2024/07/CGL3550-1.jpg`: 815 KB (image/jpeg)
- `/wp-content/uploads/2024/07/CGC5848-1.jpg`: 723 KB (image/jpeg)
- `/wp-content/uploads/2024/07/CGC5866-1.jpg`: 713 KB (image/jpeg)
- `/wp-content/smush-webp/2025/06/Indoor-Air-Quality-1024x683.png.webp`: 644 KB (image/webp)
- `/wp-content/uploads/2024/07/CGL5382-1.jpg`: 579 KB (image/jpeg)
- `/wp-content/uploads/2024/04/How-to-select-the-right-MERV-rating-for-your-furnace-filter-2.jpg`: 554 KB (image/jpeg)

What to change: re-export the images at their display size and serve WebP or AVIF through the media library or an image optimisation plugin. The full list is in Appendix D.

## Crawl Budget Impact

- [warning] redirect-chain from `/how-do-i-know-if-my-heat-pump-is-working-properly/` (2 hops, final 200)
- [warning] redirect-chain from `/furnace-repair-vs-furnace-replacement-whats-right-choice/` (2 hops, final 200)
- [warning] redirect-chain from `/how-to-relight-your-furnace-pilot-light/` (2 hops, final 200)
- [warning] redirect-chain from `/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` (2 hops, final 200)
- [error] redirect-chain from `/what-happens-in-an-hvac-consultation/` (1 hop, final 404)
- [warning] redirect-chain from `/why-is-my-furnace-blowing-cold-air/` (2 hops, final 200)

## Fixability Groups

- **auto-fixable:** W1 redirect chains, W3 H1, W4 titles, W5 descriptions, I4 images.
- **review-needed:** E1 404s, E2 broken redirect target, E3 + W2 + I2 pagination signals, I1 redirect targets, I3 internal linking.
- **external:** Data Gaps below.

## Data Gaps

Conditional exports absent (`data_not_available`, info, external):

- `structured-data` (manifest `structured_data_extraction`: not_captured)
- `content`
- `pagination`
- `hreflang`
- `javascript`
- `pagespeed`

Non-conditional exports also absent. These surfaces fell back to `Internal:All` or could not be checked:

- `images_missing_alt_text` / `images_all`: missing alt text was not checked. Image sizes come from `Internal:All`.
- `sitemaps_all`: sitemap membership was not checked.
- `security_all`: security headers were not checked.
- `all_inlinks`, `all_outlinks`, `redirection_(3xx)_inlinks`: pages linking to redirected or 404 URLs, and external link health, were not checked.
- `redirects`, `redirect_chains`, `crawl_overview`: chains were derived from the Redirect URL join. There is no site-overview finding.
- `url_all`, `h2_all`: no URL-hygiene or H2 issues were found on HTML addresses in `Internal:All`.

Manifest note: `error_count` is 7, but `Internal:All` has 4 4xx/5xx rows. The difference is not explained by the delivered export.

Unrecognized exports: 0.

## Appendix A: Page titles

| URL | Length | Pixels | Issues |
|---|---|---|---|
| `/` | 70 | 629 | over_60_chars, over_561_px |
| `/hvac/` | 67 | 608 | over_60_chars, over_561_px |
| `/service-area/fredericksburg-va/` | 96 | 870 | over_60_chars, over_561_px |
| `/service-area/goldvein-va/` | 100 | 873 | over_60_chars, over_561_px |
| `/service-area/sealston-va/` | 100 | 873 | over_60_chars, over_561_px |
| `/water-heaters/` | 66 | 601 | over_60_chars, over_561_px |
| `/heating/` | 70 | 627 | over_60_chars, over_561_px |
| `/hvac/air-ducts/` | 70 | 623 | over_60_chars, over_561_px |
| `/air-conditioning/repair/` | 67 | 606 | over_60_chars, over_561_px |
| `/reviews/` | 101 | 941 | over_60_chars, over_561_px |
| `/service-area/spotsylvania-va/` | 104 | 908 | over_60_chars, over_561_px |
| `/hvac/thermostats/` | 68 | 646 | over_60_chars, over_561_px |
| `/service-area/king-george-county-va/` | 86 | 779 | over_60_chars, over_561_px |
| `/service-area/king-george-va/` | 103 | 905 | over_60_chars, over_561_px |
| `/service-area/corbin-va/` | 98 | 853 | over_60_chars, over_561_px |
| `/air-conditioning/air-handler-repair/` | 67 | 593 | over_60_chars, over_561_px |
| `/service-area/stafford-va/` | 76 | 675 | over_60_chars, over_561_px |
| `/brands/` | 83 | 764 | over_60_chars, over_561_px |
| `/air-quality/` | 63 | 549 | over_60_chars |
| `/heating/oil-delivery/request-form/` | 83 | 768 | over_60_chars, over_561_px |
| `/blog/` | 22 | 195 | under_30_chars |
| `/service-areas/port-royal-va/` | 102 | 886 | over_60_chars, over_561_px |
| `/heating/furnaces/` | 67 | 617 | over_60_chars, over_561_px |
| `/financing/` | 70 | 643 | over_60_chars, over_561_px |
| `/heating/oil-delivery/` | 70 | 608 | over_60_chars, over_561_px |
| `/service-area/woodford-va/` | 100 | 882 | over_60_chars, over_561_px |
| `/about-us/awards/` | 96 | 872 | over_60_chars, over_561_px |
| `/service-area/bumpass-va/` | 87 | 778 | over_60_chars, over_561_px |
| `/heating/furnaces/installation/` | 67 | 598 | over_60_chars, over_561_px |
| `/air-conditioning/emergency/` | 64 | 588 | over_60_chars, over_561_px |
| `/air-conditioning/installation/` | 66 | 595 | over_60_chars, over_561_px |
| `/careers/` | 88 | 797 | over_60_chars, over_561_px |
| `/air-conditioning/ductless-mini-splits/` | 69 | 606 | over_60_chars, over_561_px |
| `/about-us/` | 96 | 867 | over_60_chars, over_561_px |
| `/air-conditioning/maintenance/` | 68 | 636 | over_60_chars, over_561_px |
| `/service-area/caroline-county-va/` | 89 | 785 | over_60_chars, over_561_px |
| `/about-us/why-us/` | 65 | 630 | over_60_chars, over_561_px |
| `/service-area/partlow-va/` | 99 | 864 | over_60_chars, over_561_px |
| `/water-heaters/repair/` | 66 | 594 | over_60_chars, over_561_px |
| `/heating/maintenance/` | 64 | 593 | over_60_chars, over_561_px |
| `/heating/boilers/repair/` | 62 | 561 | over_60_chars |
| `/service-area/locust-grove-va/` | 104 | 913 | over_60_chars, over_561_px |
| `/heating/unit-heaters/` | 67 | 595 | over_60_chars, over_561_px |
| `/schedule/` | 137 | 1243 | over_60_chars, over_561_px |
| `/heating/repair/` | 64 | 586 | over_60_chars, over_561_px |
| `/service-area/rappahannock-academy-va/` | 112 | 1014 | over_60_chars, over_561_px |
| `/service-area/bowling-green-va/` | 88 | 783 | over_60_chars, over_561_px |
| `/about-us/affiliations-charities/` | 98 | 872 | over_60_chars, over_561_px |
| `/service-area/hartwood-va/` | 100 | 882 | over_60_chars, over_561_px |
| `/heating/emergency/` | 65 | 597 | over_60_chars, over_561_px |
| `/heating/boilers/` | 66 | 596 | over_60_chars, over_561_px |
| `/hvac/air-filter-replacement/` | 64 | 565 | over_60_chars, over_561_px |
| `/customer-portal/` | 102 | 919 | over_60_chars, over_561_px |
| `/heating/furnaces/repair/` | 64 | 588 | over_60_chars, over_561_px |
| `/service-area/colonial-beach-va/` | 89 | 786 | over_60_chars, over_561_px |
| `/heating/oil-to-gas-conversion/` | 61 | 544 | over_60_chars |
| `/hvac/commercial/` | 64 | 588 | over_60_chars, over_561_px |
| `/air-conditioning/` | 61 | 538 | over_60_chars |
| `/service-areas/garrisonville-va/` | 105 | 907 | over_60_chars, over_561_px |
| `/heating/installation/` | 70 | 629 | over_60_chars, over_561_px |
| `/hvac/heat-pumps/installation/` | 68 | 625 | over_60_chars, over_561_px |
| `/hvac/heat-pumps/` | 66 | 606 | over_60_chars, over_561_px |
| `/air-quality/dehumidifiers/` | 61 | 546 | over_60_chars |
| `/service-area/thornburg-va/` | 84 | 746 | over_60_chars, over_561_px |
| `/service-area/ruther-glen-va/` | 79 | 707 | over_60_chars, over_561_px |
| `/hvac/geothermal/` | 64 | 585 | over_60_chars, over_561_px |
| `/hvac/maintenance-program/` | 65 | 620 | over_60_chars, over_561_px |
| `/hvac/heat-pumps/repair/` | 67 | 635 | over_60_chars, over_561_px |
| `/service-area/sumerduck-va/` | 102 | 914 | over_60_chars, over_561_px |
| `/faq/` | 104 | 945 | over_60_chars, over_561_px |
| `/blog/removing-heating-oil-tank-from-basement-2023/` | 65 | 612 | over_60_chars, over_561_px |
| `/blog/what-to-do-when-your-heater-wont-turn-off/` | 61 | 541 | over_60_chars |
| `/blog/how-to-tell-if-my-heat-exchanger-is-cracked/` | 62 | 563 | over_60_chars, over_561_px |
| `/service-area/richardsville-va/` | 105 | 908 | over_60_chars, over_561_px |
| `/blog/advantages-and-disadvantages-of-forced-air-systems/` | 68 | 638 | over_60_chars, over_561_px |
| `/blog/pros-and-cons-of-the-4-types-of-ductwork-for-your-home/` | 72 | 667 | over_60_chars, over_561_px |
| `/blog/roof-leaks-when-it-is-an-hvac-problem-and-not-the-roofers/` | 77 | 715 | over_60_chars, over_561_px |
| `/blog/weak-hot-water-pressure-heres-what-to-do/` | 60 | 562 | over_561_px |
| `/blog/give-up-the-ghost-how-to-prevent-thermal-tracking/` | 68 | 627 | over_60_chars, over_561_px |
| `/blog/home-problems-caused-by-negative-or-positive-air-pressure/` | 75 | 698 | over_60_chars, over_561_px |
| `/blog/2025-freon-refrigerant-changes/` | 79 | 727 | over_60_chars, over_561_px |
| `/blog/how-often-should-you-change-your-ac-filter/` | 119 | 1109 | over_60_chars, over_561_px |
| `/blog/what-factors-affect-air-conditioning-efficiency/` | 66 | 582 | over_60_chars, over_561_px |
| `/blog/3-reasons-your-air-conditioning-makes-clicking-noise/` | 70 | 636 | over_60_chars, over_561_px |
| `/blog/what-causes-an-air-conditioner-to-freeze-up/` | 62 | 566 | over_60_chars, over_561_px |
| `/blog/does-homeowners-insurance-cover-hvac-damage/` | 62 | 621 | over_60_chars, over_561_px |
| `/product-page/` | 77 | 712 | over_60_chars, over_561_px |
| `/blog/choosing-the-right-thermostat-for-your-heating-system-a-comprehensive-guide/` | 94 | 882 | over_60_chars, over_561_px |
| `/reviews/page/2/` | 110 | 1018 | over_60_chars, over_561_px |
| `/brands/trane/` | 90 | 827 | over_60_chars, over_561_px |
| `/brands/mitsubishi/` | 116 | 1040 | over_60_chars, over_561_px |
| `/blog/whats-that-smell-difference-between-mildew-and-mold/` | 71 | 665 | over_60_chars, over_561_px |
| `/blog/ways-your-hvac-unit-can-alleviate-allergies/` | 61 | 555 | over_60_chars |
| `/blog/ideal-indoor-humidity-levels-for-every-season/` | 63 | 562 | over_60_chars, over_561_px |
| `/blog/why-you-should-pair-a-dehumidifier-with-your-air-conditioning/` | 79 | 715 | over_60_chars, over_561_px |
| `/blog/common-hvac-noises/` | 64 | 602 | over_60_chars, over_561_px |
| `/blog/should-you-change-your-air-filter-more-often-in-the-summer/` | 77 | 708 | over_60_chars, over_561_px |
| `/blog/sizing-a-heating-system/` | 63 | 595 | over_60_chars, over_561_px |
| `/blog/hvac-load-calculation/` | 65 | 589 | over_60_chars, over_561_px |
| `/blog/4-ways-to-add-air-conditioning-if-your-home-has-a-boiler/` | 74 | 664 | over_60_chars, over_561_px |
| `/blog/robert-b-payne-inc-president-recognized-as-ethical-business-leader/` | 81 | 739 | over_60_chars, over_561_px |
| `/blog/how-to-inspect-and-clean-furnace-intake-and-exhaust-pipes/` | 75 | 689 | over_60_chars, over_561_px |
| `/blog/how-many-ac-units-do-you-need-in-your-house/` | 70 | 659 | over_60_chars, over_561_px |
| `/blog/why-you-should-choose-central-a-c-over-window-units/` | 70 | 663 | over_60_chars, over_561_px |
| `/blog/ductless-hvac-installation-costs-what-to-expect-and-how-to-budget/` | 84 | 770 | over_60_chars, over_561_px |
| `/blog/ductless-hvac-zoning-how-to-optimize-comfort-and-energy-efficiency/` | 85 | 789 | over_60_chars, over_561_px |
| `/blog/the-benefits-of-regular-air-conditioning-maintenance/` | 70 | 633 | over_60_chars, over_561_px |
| `/blog/maintenance-tips-for-prolonging-the-lifespan-of-your-ductless-hvac-system/` | 91 | 843 | over_60_chars, over_561_px |
| `/blog/4-types-of-air-conditioning-systems-for-mobile-homes/` | 70 | 645 | over_60_chars, over_561_px |
| `/blog/energy-saving-tips-for-your-air-conditioning-system/` | 69 | 624 | over_60_chars, over_561_px |
| `/blog/6-basic-air-conditioning-components-you-should-know/` | 69 | 646 | over_60_chars, over_561_px |
| `/blog/the-dos-and-donts-for-winterizing-your-air-conditioning-unit/` | 79 | 698 | over_60_chars, over_561_px |
| `/blog/6-best-commercial-grade-air-conditioner-ac-units/` | 76 | 690 | over_60_chars, over_561_px |
| `/blog/how-to-select-the-right-merv-rating-for-your-furnace-filter/` | 77 | 694 | over_60_chars, over_561_px |
| `/blog/common-problems-that-can-develop-with-zone-control-systems/` | 76 | 740 | over_60_chars, over_561_px |
| `/blog/humidifier-maintenance-how-often-to-change-the-water-panel/` | 78 | 739 | over_60_chars, over_561_px |
| `/blog/get-to-know-the-parts-of-a-hydronic-boiler-system/` | 67 | 603 | over_60_chars, over_561_px |
| `/blog/why-is-my-furnace-so-loud-and-how-do-i-fix-it/` | 64 | 578 | over_60_chars, over_561_px |
| `/blog/changing-furnace-filters-the-homeowners-guide-to-the-why-what-and-how/` | 91 | 864 | over_60_chars, over_561_px |
| `/blog/how-often-should-i-replace-my-furnace-filter/` | 63 | 554 | over_60_chars |
| `/blog/whats-the-difference-between-a-humidifier-and-dehumidifier/` | 78 | 714 | over_60_chars, over_561_px |
| `/blog/why-isnt-my-furnace-keeping-up-with-the-cold/` | 64 | 589 | over_60_chars, over_561_px |

## Appendix B: Meta descriptions

| URL | Length | Pixels | Issues |
|---|---|---|---|
| `/` | 158 | 970 | over_155_chars |
| `/hvac/` | 159 | 1001 | over_155_chars, over_985_px |
| `/service-area/goldvein-va/` | 330 | 2039 | over_155_chars, over_985_px |
| `/service-area/sealston-va/` | 344 | 2073 | over_155_chars, over_985_px |
| `/air-conditioning/repair/` | 156 | 940 | over_155_chars |
| `/reviews/` | 157 | 992 | over_155_chars, over_985_px |
| `/service-area/spotsylvania-va/` | 366 | 2279 | over_155_chars, over_985_px |
| `/service-area/king-george-county-va/` | 347 | 2177 | over_155_chars, over_985_px |
| `/service-area/king-george-va/` | 322 | 1960 | over_155_chars, over_985_px |
| `/service-area/corbin-va/` | 339 | 2028 | over_155_chars, over_985_px |
| `/privacy-policy/` | 361 | 2235 | over_155_chars, over_985_px |
| `/service-area/stafford-va/` | 355 | 2184 | over_155_chars, over_985_px |
| `/air-quality/` | 158 | 954 | over_155_chars |
| `/heating/oil-delivery/request-form/` | 329 | 1996 | over_155_chars, over_985_px |
| `/blog/` | 0 | 0 | missing |
| `/service-areas/port-royal-va/` | 370 | 2268 | over_155_chars, over_985_px |
| `/heating/furnaces/` | 159 | 987 | over_155_chars, over_985_px |
| `/financing/` | 158 | 1010 | over_155_chars, over_985_px |
| `/service-area/woodford-va/` | 317 | 1954 | over_155_chars, over_985_px |
| `/about-us/awards/` | 156 | 961 | over_155_chars |
| `/service-area/bumpass-va/` | 341 | 2082 | over_155_chars, over_985_px |
| `/heating/furnaces/installation/` | 158 | 976 | over_155_chars |
| `/air-conditioning/emergency/` | 156 | 958 | over_155_chars |
| `/careers/` | 157 | 990 | over_155_chars, over_985_px |
| `/air-conditioning/ductless-mini-splits/` | 159 | 963 | over_155_chars |
| `/about-us/` | 156 | 966 | over_155_chars |
| `/air-conditioning/maintenance/` | 158 | 1011 | over_155_chars, over_985_px |
| `/service-area/caroline-county-va/` | 312 | 1963 | over_155_chars, over_985_px |
| `/service-area/partlow-va/` | 330 | 2000 | over_155_chars, over_985_px |
| `/service-area/` | 354 | 2185 | over_155_chars, over_985_px |
| `/water-heaters/repair/` | 157 | 986 | over_155_chars, over_985_px |
| `/heating/maintenance/` | 156 | 992 | over_155_chars, over_985_px |
| `/heating/boilers/repair/` | 159 | 962 | over_155_chars |
| `/service-area/locust-grove-va/` | 320 | 1937 | over_155_chars, over_985_px |
| `/heating/unit-heaters/` | 158 | 956 | over_155_chars |
| `/schedule/` | 160 | 985 | over_155_chars |
| `/service-area/rappahannock-academy-va/` | 354 | 2213 | over_155_chars, over_985_px |
| `/service-area/bowling-green-va/` | 331 | 2033 | over_155_chars, over_985_px |
| `/energy-savings-agreement/` | 157 | 998 | over_155_chars, over_985_px |
| `/service-area/hartwood-va/` | 328 | 2017 | over_155_chars, over_985_px |
| `/heating/boilers/` | 159 | 959 | over_155_chars |
| `/hvac/air-filter-replacement/` | 160 | 967 | over_155_chars |
| `/customer-portal/` | 156 | 979 | over_155_chars |
| `/heating/furnaces/repair/` | 157 | 956 | over_155_chars |
| `/service-area/colonial-beach-va/` | 357 | 2214 | over_155_chars, over_985_px |
| `/heating/oil-to-gas-conversion/` | 159 | 979 | over_155_chars |
| `/hvac/commercial/` | 158 | 1000 | over_155_chars, over_985_px |
| `/contact-us/` | 159 | 964 | over_155_chars |
| `/service-areas/garrisonville-va/` | 357 | 2157 | over_155_chars, over_985_px |
| `/heating/installation/` | 158 | 983 | over_155_chars |
| `/hvac/heat-pumps/installation/` | 159 | 1005 | over_155_chars, over_985_px |
| `/hvac/heat-pumps/` | 155 | 986 | over_985_px |
| `/air-quality/dehumidifiers/` | 160 | 987 | over_155_chars, over_985_px |
| `/service-area/thornburg-va/` | 320 | 2023 | over_155_chars, over_985_px |
| `/service-area/ruther-glen-va/` | 354 | 2212 | over_155_chars, over_985_px |
| `/hvac/geothermal/` | 160 | 993 | over_155_chars, over_985_px |
| `/hvac/heat-pumps/repair/` | 157 | 954 | over_155_chars |
| `/service-area/sumerduck-va/` | 339 | 2076 | over_155_chars, over_985_px |
| `/faq/` | 159 | 998 | over_155_chars, over_985_px |
| `/blog/removing-heating-oil-tank-from-basement-2023/` | 318 | 1983 | over_155_chars, over_985_px |
| `/blog/what-to-do-when-your-heater-wont-turn-off/` | 321 | 1956 | over_155_chars, over_985_px |
| `/blog/how-to-tell-if-my-heat-exchanger-is-cracked/` | 275 | 1667 | over_155_chars, over_985_px |
| `/service-area/richardsville-va/` | 363 | 2250 | over_155_chars, over_985_px |
| `/blog/advantages-and-disadvantages-of-forced-air-systems/` | 314 | 1906 | over_155_chars, over_985_px |
| `/blog/pros-and-cons-of-the-4-types-of-ductwork-for-your-home/` | 308 | 1893 | over_155_chars, over_985_px |
| `/blog/roof-leaks-when-it-is-an-hvac-problem-and-not-the-roofers/` | 282 | 1684 | over_155_chars, over_985_px |
| `/blog/does-your-home-need-an-air-exchanger/` | 312 | 1890 | over_155_chars, over_985_px |
| `/blog/weak-hot-water-pressure-heres-what-to-do/` | 298 | 1858 | over_155_chars, over_985_px |
| `/blog/7-home-heating-system-types/` | 320 | 1971 | over_155_chars, over_985_px |
| `/blog/give-up-the-ghost-how-to-prevent-thermal-tracking/` | 292 | 1824 | over_155_chars, over_985_px |
| `/blog/home-problems-caused-by-negative-or-positive-air-pressure/` | 308 | 1850 | over_155_chars, over_985_px |
| `/blog/2025-freon-refrigerant-changes/` | 355 | 2212 | over_155_chars, over_985_px |
| `/blog/how-often-should-you-change-your-ac-filter/` | 314 | 1876 | over_155_chars, over_985_px |
| `/blog/what-factors-affect-air-conditioning-efficiency/` | 323 | 1877 | over_155_chars, over_985_px |
| `/blog/3-reasons-your-air-conditioning-makes-clicking-noise/` | 331 | 2030 | over_155_chars, over_985_px |
| `/blog/what-causes-an-air-conditioner-to-freeze-up/` | 294 | 1732 | over_155_chars, over_985_px |
| `/blog/does-homeowners-insurance-cover-hvac-damage/` | 336 | 2147 | over_155_chars, over_985_px |
| `/blog/how-to-troubleshoot-a-blinking-thermostat/` | 301 | 1845 | over_155_chars, over_985_px |
| `/product-page/` | 375 | 2316 | over_155_chars, over_985_px |
| `/blog/choosing-the-right-thermostat-for-your-heating-system-a-comprehensive-guide/` | 323 | 1969 | over_155_chars, over_985_px |
| `/reviews/page/2/` | 166 | 1044 | over_155_chars, over_985_px |
| `/blog/whats-that-smell-difference-between-mildew-and-mold/` | 291 | 1790 | over_155_chars, over_985_px |
| `/blog/cheap-vs-expensive-air-filters/` | 298 | 1792 | over_155_chars, over_985_px |
| `/blog/ways-your-hvac-unit-can-alleviate-allergies/` | 335 | 2031 | over_155_chars, over_985_px |
| `/blog/ideal-indoor-humidity-levels-for-every-season/` | 351 | 2132 | over_155_chars, over_985_px |
| `/blog/why-you-should-pair-a-dehumidifier-with-your-air-conditioning/` | 311 | 1972 | over_155_chars, over_985_px |
| `/blog/page/2/` | 0 | 0 | missing |
| `/blog/should-you-change-your-air-filter-more-often-in-the-summer/` | 296 | 1849 | over_155_chars, over_985_px |
| `/blog/page/3/` | 0 | 0 | missing |
| `/blog/what-to-do-when-your-boiler-breaks/` | 313 | 1910 | over_155_chars, over_985_px |
| `/blog/hvac-load-calculation/` | 316 | 1919 | over_155_chars, over_985_px |
| `/blog/page/23/` | 0 | 0 | missing |
| `/blog/what-is-a-warm-air-furnace/` | 310 | 1915 | over_155_chars, over_985_px |
| `/blog/how-to-install-your-furnace-air-filter/` | 312 | 1890 | over_155_chars, over_985_px |
| `/blog/4-ways-to-add-air-conditioning-if-your-home-has-a-boiler/` | 331 | 2042 | over_155_chars, over_985_px |
| `/blog/robert-b-payne-inc-president-recognized-as-ethical-business-leader/` | 332 | 2087 | over_155_chars, over_985_px |
| `/blog/how-to-inspect-and-clean-furnace-intake-and-exhaust-pipes/` | 286 | 1741 | over_155_chars, over_985_px |
| `/blog/how-many-ac-units-do-you-need-in-your-house/` | 281 | 1719 | over_155_chars, over_985_px |
| `/blog/why-you-should-choose-central-a-c-over-window-units/` | 302 | 1866 | over_155_chars, over_985_px |
| `/blog/what-to-do-before-turning-on-ac-in-summer/` | 285 | 1743 | over_155_chars, over_985_px |
| `/blog/ductless-hvac-installation-costs-what-to-expect-and-how-to-budget/` | 358 | 2217 | over_155_chars, over_985_px |
| `/blog/ductless-hvac-zoning-how-to-optimize-comfort-and-energy-efficiency/` | 289 | 1760 | over_155_chars, over_985_px |
| `/blog/the-benefits-of-regular-air-conditioning-maintenance/` | 326 | 1973 | over_155_chars, over_985_px |
| `/blog/maintenance-tips-for-prolonging-the-lifespan-of-your-ductless-hvac-system/` | 348 | 2089 | over_155_chars, over_985_px |
| `/blog/can-i-mix-different-refrigerants/` | 371 | 2250 | over_155_chars, over_985_px |
| `/blog/4-types-of-air-conditioning-systems-for-mobile-homes/` | 298 | 1827 | over_155_chars, over_985_px |
| `/blog/energy-saving-tips-for-your-air-conditioning-system/` | 305 | 1871 | over_155_chars, over_985_px |
| `/blog/6-basic-air-conditioning-components-you-should-know/` | 330 | 2059 | over_155_chars, over_985_px |
| `/blog/the-dos-and-donts-for-winterizing-your-air-conditioning-unit/` | 324 | 2011 | over_155_chars, over_985_px |
| `/blog/6-best-commercial-grade-air-conditioner-ac-units/` | 316 | 1906 | over_155_chars, over_985_px |
| `/blog/how-to-select-the-right-merv-rating-for-your-furnace-filter/` | 320 | 1951 | over_155_chars, over_985_px |
| `/blog/why-your-pilot-light-keeps-going-out/` | 290 | 1703 | over_155_chars, over_985_px |
| `/blog/common-problems-that-can-develop-with-zone-control-systems/` | 345 | 2153 | over_155_chars, over_985_px |
| `/blog/humidifier-maintenance-how-often-to-change-the-water-panel/` | 298 | 1857 | over_155_chars, over_985_px |
| `/blog/get-to-know-the-parts-of-a-hydronic-boiler-system/` | 330 | 2026 | over_155_chars, over_985_px |
| `/blog/why-is-my-furnace-so-loud-and-how-do-i-fix-it/` | 314 | 1905 | over_155_chars, over_985_px |
| `/blog/how-long-should-a-furnace-last/` | 350 | 2163 | over_155_chars, over_985_px |
| `/service-areas/` | 0 | 0 | missing |
| `/blog/changing-furnace-filters-the-homeowners-guide-to-the-why-what-and-how/` | 320 | 1939 | over_155_chars, over_985_px |
| `/blog/how-often-should-i-replace-my-furnace-filter/` | 298 | 1809 | over_155_chars, over_985_px |
| `/blog/do-air-conditioners-dehumidify/` | 313 | 1898 | over_155_chars, over_985_px |
| `/blog/whats-the-difference-between-a-humidifier-and-dehumidifier/` | 307 | 1888 | over_155_chars, over_985_px |
| `/blog/perfect-indoor-humidity-for-all-seasons/` | 304 | 1885 | over_155_chars, over_985_px |
| `/blog/why-isnt-my-furnace-keeping-up-with-the-cold/` | 328 | 2040 | over_155_chars, over_985_px |

## Appendix C: Redirects

| Source | Destination | Destination status | Inlinks to source |
|---|---|---|---|
| `/hvac-services/indoor-air-quality/` | `/air-quality/` | 200 | 9 |
| `/air-conditioners/` | `/air-conditioning/` | 200 | 1 |
| `/hvac-services/geothermal-heating-cooling/` | `/hvac/geothermal/` | 200 | 1 |
| `/heating/oil-delivery/prices/` | `/heating/oil-delivery/` | 200 | 8 |
| `/blog/prevent-indoor-air-quality-problems/` | `/blog/` | 200 | 1 |
| `/blog/optimizing-your-furnace-efficiency-pro-tips-for-winter-warmth/` | `/blog/` | 200 | 1 |
| `/blog/ductless-hvac-for-home-additions-a-smart-solution-for-expanding-comfort/` | `/blog/` | 200 | 1 |
| `/hvac` | `/hvac/` | 200 | 2 |
| `/contact-us/request-service/` | `/schedule/` | 200 | 1 |
| `/about-us/financing/` | `/financing/` | 200 | 2 |
| `/hvac-products/` | `/product-page/` | 200 | 1 |
| `/heating/oil-delivery` | `/heating/oil-delivery/` | 200 | 1 |
| `/hvac-services/` | `/hvac/` | 200 | 2 |
| `/hvac-services/residential/` | `/hvac/` | 200 | 1 |
| `/hvac-services/commercial/` | `/hvac/commercial/` | 200 | 1 |
| `/air-conditioners/installation/` | `/air-conditioning/installation/` | 200 | 1 |
| `/how-do-i-know-if-my-heat-pump-is-working-properly/` | `/blog/how-do-i-know-if-my-heat-pump-is-working-properly/` | 301 | 1 |
| `/furnace-repair-vs-furnace-replacement-whats-right-choice/` | `/blog/furnace-repair-vs-furnace-replacement-whats-right-choice/` | 301 | 1 |
| `/blog/how-to-relight-your-furnace-pilot-light/` | `/blog/` | 200 | 2 |
| `/how-to-relight-your-furnace-pilot-light/` | `/blog/how-to-relight-your-furnace-pilot-light/` | 301 | 1 |
| `/blog/when-to-consider-water-heater-repair/` | `/blog/` | 200 | 2 |
| `/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` | `/blog/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` | 301 | 1 |
| `/blog/how-do-i-know-if-my-heat-pump-is-working-properly/` | `/blog/` | 200 | 0 |
| `/blog/benefits-of-a-zone-control-heating-and-cooling-system/` | `/blog/` | 200 | 1 |
| `/blog/furnace-repair-vs-furnace-replacement-whats-right-choice/` | `/blog/` | 200 | 0 |
| `/heating/repair` | `/heating/repair/` | 200 | 1 |
| `/blog/why-its-essential-to-do-hvac-maintenance/` | `/blog/` | 200 | 1 |
| `/blog/tips-for-hiring-the-right-hvac-technicians/` | `/blog/` | 200 | 1 |
| `/contact/` | `/contact-us/` | 200 | 1 |
| `/what-happens-in-an-hvac-consultation/` | `/blog/what-happens-in-an-hvac-consultation/` | 404 | 1 |
| `/furnace-troubleshooting-common-problems-easy-solutions/` | `/blog/what-factors-affect-air-conditioning-efficiency/` | 200 | 2 |
| `/why-is-my-furnace-blowing-cold-air/` | `/blog/why-is-my-furnace-blowing-cold-air/` | 301 | 2 |
| `/blog/how-to-take-care-of-your-heating-oil-tank-during-summer/` | `/blog/` | 200 | 1 |
| `/blog/changing-air-filters-frequently-improves-air-quality/` | `/blog/` | 200 | 2 |
| `/blog/why-is-my-furnace-blowing-cold-air/` | `/blog/` | 200 | 0 |
| `/blog/seven-steps-for-staying-snug-how-to-care-for-your-gas-furnace/` | `/blog/` | 200 | 0 |

## Appendix D: Images over 100 KB

| URL | Size | Type |
|---|---|---|
| `/wp-content/themes/rds-child/img/additional-assets/section-3.png` | 4419 KB | image/png |
| `/wp-content/themes/rds-child/img/additional-assets/section-2.png` | 3923 KB | image/png |
| `/wp-content/uploads/2024/04/ac-filter.jpg` | 1313 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGL5791-1.jpg` | 1057 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGL3550-1.jpg` | 815 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGC5848-1.jpg` | 723 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGC5866-1.jpg` | 713 KB | image/jpeg |
| `/wp-content/smush-webp/2025/06/Indoor-Air-Quality-1024x683.png.webp` | 644 KB | image/webp |
| `/wp-content/uploads/2024/07/CGL5382-1.jpg` | 579 KB | image/jpeg |
| `/wp-content/uploads/2024/04/How-to-select-the-right-MERV-rating-for-your-furnace-filter-2.jpg` | 554 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGL3279-1.jpg` | 462 KB | image/jpeg |
| `/wp-content/uploads/2024/07/CGL4770-1.jpg` | 447 KB | image/jpeg |
| `/wp-content/themes/rds-child/img/about-page/about-img.jpg?v=20250902132825` | 445 KB | image/jpeg |
| `/wp-content/uploads/2024/04/Mitsubishi-Elite-Diamond-Contractor-1.png` | 441 KB | image/png |
| `/wp-content/uploads/2024/04/Mitsubishi-Elite-Diamond-Contractor.png` | 441 KB | image/png |
| `/wp-content/themes/rds-child/img/value-prop/value-prop-img.jpg?v=20250924153133` | 437 KB | image/jpeg |
| `/wp-content/themes/rds-child/img/additional-assets/section-1.png` | 420 KB | image/png |
| `/wp-content/uploads/2025/06/CS-3-Indoor-Unit-and-IAQ-Products.jpg` | 334 KB | image/jpeg |
| `/wp-content/uploads/2024/04/Pros-and-Cons-of-Different-Types-of-Humidifiers-2.jpg` | 305 KB | image/jpeg |
| `/wp-content/uploads/2024/04/Pros-and-Cons-of-Different-Types-of-Humidifiers-4.jpg` | 305 KB | image/jpeg |
| `/wp-content/uploads/2024/07/Rectangle-1.png` | 303 KB | image/png |
| `/wp-content/uploads/2025/06/CS-4-New-Attic-System-and-Ductwork.jpg` | 302 KB | image/jpeg |
| `/wp-content/uploads/2024/07/ccblackandwhite_181120081250_Hires-1.png` | 272 KB | image/png |
| `/wp-content/uploads/2024/04/how-to-choose-the-right-size-air-conditioner-for-your-home-1024x808-1.jpg` | 271 KB | image/jpeg |
| `/wp-content/uploads/2024/04/4-types-of-air-conditioning-systems-1024x925-1.jpg` | 244 KB | image/jpeg |
| `/wp-content/uploads/2024/04/repairing-your-old-hvac-vs.-buying-a-new-one-which-is-cheaper-1024x683-1.jpg` | 223 KB | image/jpeg |
| `/wp-content/uploads/2024/04/ductless-hvac-zoning-1024x683-3.jpg` | 212 KB | image/jpeg |
| `/wp-content/uploads/2024/04/Pros-and-Cons-of-Ductless-Mini-Split-Heat-Pumps-1024x748-1.jpg` | 199 KB | image/jpeg |
| `/wp-content/uploads/2024/07/RBP-0-for-60-AmStd-Web-Graphic.jpg` | 194 KB | image/jpeg |
| `/wp-content/uploads/2024/04/what-causes-an-air-conditioner-to-freeze-up.jpg` | 194 KB | image/jpeg |
| `/wp-content/uploads/2024/04/ductless-hvac-and-indoor-air-quality-1024x683-3.jpg` | 172 KB | image/jpeg |
| `/wp-content/uploads/2024/04/cheap-vs-expensive-air-filters-1024x683-1.jpg` | 164 KB | image/jpeg |
| `/wp-content/uploads/2024/04/energy-saving-tips-for-your-air-conditioning-system-1024x768-3.jpg` | 155 KB | image/jpeg |
| `/wp-content/uploads/2025/06/Air-Handler.png` | 139 KB | image/png |
| `/wp-content/uploads/2024/04/how-to-inspect-and-clean-furnace-intake-and-exhaust-pipes-1024x680-1.jpg` | 138 KB | image/jpeg |
| `/wp-content/uploads/2024/04/Maintenance-Tips-for-Prolonging-the-Lifespan-of-Your-Ductless-HVAC-System-1.jpg` | 131 KB | image/jpeg |
| `/wp-content/uploads/2024/07/robert-b-payne_calendar.png` | 117 KB | image/png |
| `/wp-content/uploads/2024/04/installing-a-new-ac-unit-1024x683-1.jpg` | 114 KB | image/jpeg |
| `/wp-content/uploads/2025/10/Condensation-on-a-window-indicating-high-humidity.jpg` | 113 KB | image/jpeg |
| `/wp-content/uploads/2024/04/why-is-my-furnace-so-loud-and-how-do-i-fix-it-1024x683-1.jpg` | 109 KB | image/jpeg |
| `/wp-content/uploads/2025/04/CGL5791-1.jpg` | 105 KB | image/jpeg |
| `/wp-content/uploads/2024/04/does-homeowners-insurance-cover-hvac-damage-1024x684-2.jpg` | 105 KB | image/jpeg |
| `/wp-content/uploads/2024/04/ductless-hvac-installation-costs-1024x683-3.jpg` | 104 KB | image/jpeg |
| `/wp-content/smush-webp/2024/07/CGL5791-1024x683.jpg.webp` | 103 KB | image/webp |
