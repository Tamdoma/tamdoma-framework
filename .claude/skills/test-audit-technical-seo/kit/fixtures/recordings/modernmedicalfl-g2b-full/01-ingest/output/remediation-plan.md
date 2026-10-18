---
site: https://modernmedicalfl.com
site_slug: modernmedicalfl-com
run_id: 2026-10-18T11-03-29Z-d91f1b47
crawl_end: 2026-10-18T11-08-37Z
export_tier: full
findings_path: findings.json
findings_total: 508
severity_counts: { error: 1, warning: 308, info: 199 }
fixability_counts: { auto-fixable: 37, review-needed: 466, external: 5 }
crawl_budget_impact_count: 66
unclassified_findings: 0
---

# Technical SEO Remediation Plan: modernmedicalfl.com

## Executive Summary

Screaming Frog 24.3 crawled 384 URLs (325 crawled, 59 external URLs blocked by their own robots.txt). The site has 152 internal URLs: 57 HTML pages, 89 images, 4 JS, 1 CSS and 1 XML sitemap. Every internal URL returns 2xx and is indexable. All 57 HTML pages have a self-referencing canonical and appear in the sitemap. Titles, meta descriptions and H1s show no missing, duplicate, or out-of-range values. No noindex, hreflang, pagination or AMP markup exists. (Source: `site-overview` SF-0378, handler `crawl-overview`.)

The site is in good technical health. The remaining work is hardening and cleanup, not indexation repair.

| Severity | Count | Main sources |
|----------|-------|--------------|
| error | 1 | 404 on an external YouTube channel URL linked from 6 pages |
| warning | 308 | Missing CSP header (152), redirected links (66), temporary Instagram redirect (57), images with empty alt (20), empty H2 (6), uppercase/underscore asset URLs (5), 1 page outside site navigation, 1 broken external link |
| info | 199 | Schema warnings (118), image weight and dimensions (58), redirect inventory (9), coverage notes and data gaps |

| Fixability | Count |
|------------|-------|
| auto-fixable | 37 |
| review-needed | 466 |
| external | 5 |

Every finding category matched a severity rule and a fixability rule. No `unclassified-finding` markers.

## Priority Actions

1. **A1 (auto-fixable).** Change the Elfsight script `src` from `https://apps.elfsight.com/p/platform.js` to `https://static.elfsight.com/platform/platform.js` on the 6 pages that load it. The old URL returns 301 to the new one.
2. **A2 (auto-fixable).** Compress the 30 internal images over 100 KB, and add `width`/`height` to `/images/` assets. The largest are `reception-chairs-wide.jpg` (297 KB), `reception-lounge-chandelier.webp` (262 KB) and `anniversary-block-party-flyer.webp` (240 KB).
3. **A3 (review-needed).** Add a Content-Security-Policy header. All 152 internal URLs lack one. The policy must allow GTM, Cloudflare Insights, Elfsight, LeadConnector, font CDNs, YouTube, Google Maps, md-hq.com scheduling and submit-form.com.
4. **A4 (review-needed).** Check the YouTube embeds on 6 pages. These same pages carry the 404 channel link and the empty first H2.
5. **A5 (review-needed).** Decide if `/dermaplaning-st-petersburg/` belongs in the site navigation. It is the only service page outside it.
6. **A6 (review-needed).** Supply a `priceRange` value for the MedicalClinic schema. Add `offers` to the 4 Product nodes, or drop the Product type.

## Errors

### E1. External 404: YouTube channel URL (`http-status`, review-needed)

- **Finding:** SF-0003 (`response_codes_client_error_(4xx).csv`). Related: SF-0309 (`external-link`, `all_outlinks.csv`).
- **Evidence:** `https://www.youtube-nocookie.com/channel/UCawkLpoShH7VZv5UVehNxxQ` returns 404. It is linked from 6 pages with anchor "Modern Medical Aesthetics", position Content, origin **Rendered HTML** only. The pages are `/agnes-rf-st-petersburg/`, `/botox-st-petersburg/`, `/dysport-st-petersburg/`, `/laser-treatments-st-petersburg/`, `/meet-the-team/` and `/xeomin-st-petersburg/`.
- **Context:** These 6 pages are exactly the pages with nofollow YouTube "Watch on" links (`all_inlinks.csv`) and exactly the pages with an empty first H2 (W5). The link appears only in rendered HTML. The most likely source is the YouTube nocookie player's own channel link, not site source code. The crawl cannot prove this.
- **What to change:**
  1. Open one of these pages in a browser.
  2. If the channel link is inside the YouTube iframe, no site change is possible. Close the finding or switch to a lite/facade embed.
  3. If the site template renders the link, point it to `https://www.youtube.com/channel/UCawkLpoShH7VZv5UVehNxxQ` after confirming that URL resolves.

## Warnings

### W1. Missing Content-Security-Policy header (`security-header`, review-needed), 152 findings

- **Source:** `security_missing_contentsecuritypolicy_header.csv`, one finding per URL. It covers all 152 internal URLs over HTTPS (HTML, images, JS, CSS, sitemap).
- **Other headers:** HSTS, X-Content-Type-Options, X-Frame-Options and Referrer-Policy exports are header-only (zero matches). Those headers are present.
- **What to change:**
  1. Start with a `Content-Security-Policy-Report-Only` header at the host or edge config.
  2. Build the allowlist from the third-party origins in `all_outlinks.csv`:
     - Analytics: `www.googletagmanager.com`, `ad.doubleclick.net`, `static.cloudflareinsights.com`
     - Elfsight: `static.elfsight.com`, `core.service.elfsight.com`, `service-reviews-ultimate.elfsight.com`, `universe-static.elfsightcdn.com`, `phosphor.utils.elfsightcdn.com`
     - LeadConnector: `widgets.leadconnectorhq.com`, `stcdn.leadconnectorhq.com`, `services.leadconnectorhq.com`, `images.leadconnectorhq.com`
     - Fonts: `fonts.bunny.net`, `fonts.googleapis.com`, `fonts.gstatic.com`
     - YouTube and Google: `www.youtube-nocookie.com`, `i.ytimg.com`, `yt3.ggpht.com`, `www.gstatic.com`, `www.google.com` (maps embed)
     - Frames and forms: `modernmedicalfl.md-hq.com` (frame), `submit-form.com` (form action)
  3. Switch to enforcing mode once reports are clean.
- **Why review-needed:** CSP depends on site-specific scripts and origins.

### W2. Links pointing at redirected URLs (`redirected-inlink`), 66 findings, crawl budget impact

Source: `redirection_(3xx)_inlinks.csv`. All 66 destinations are external.

| Group | Rows | Redirect | Fixability | What to change |
|-------|------|----------|------------|----------------|
| Elfsight script `https://apps.elfsight.com/p/platform.js` | 6 | 301 to `https://static.elfsight.com/platform/platform.js` (200) | auto-fixable | Update the script `src` (A1). Pages: botox, juvederm, facials, hydrafacial, skin-care-treatments, dermaplaning. |
| Instagram footer link `https://www.instagram.com/modernmedical.aesthetics/` | 57 (sitewide) | 302 to the Instagram login wall | review-needed | Do not replace with the login URL. Instagram redirects crawlers to its login page, so the profile URL is the correct target. Keep it and close the finding. |
| Vendor referral links: `www.alastin.com/ModernMedicalAesthetics`, `link.biote.info/u6b`, `skinbetter.pro/modernmedicalfl` | 3 | 301 to vendor pages with location or referral parameters | review-needed | These look like practitioner tracking links. Replacing them may break referral attribution. Keep them unless the vendors confirm the final URLs are equivalent. |

`crawl_budget_impact: true` follows the triage rule for every `redirected-inlink`. Real crawl budget cost is negligible because no destination is on modernmedicalfl.com.

### W3. Temporary redirect: Instagram (`redirect`, review-needed), 57 findings

- **Source:** `redirects.csv`. The 302 is `https://www.instagram.com/modernmedical.aesthetics/` to `https://www.instagram.com/accounts/login/...`, linked from all 57 pages, with `Temp Redirect in Chain = true`.
- **What to change:** Nothing on this site. Same root cause as the Instagram row in W2.

### W4. Images with empty alt text (`image-alt`, review-needed), 20 findings

- **Source:** `images_missing_alt_text.csv`. The crawl overview reports 20 "Missing Alt Text" and 0 "Missing Alt Attribute", so the attribute exists but is empty.
- **6 internal SVGs** under `/images/icons/membership/` (additional-savings, anniversary-bonus, complimentary-treatments, monthly-spendable-credit, birthday-gift, member-savings). `all_inlinks.csv` shows `/membership/` as their only linking page.
  - **What to change:** If each icon sits next to a text label, empty `alt=""` is correct for decorative images. Leave it. If the icon carries meaning alone, write alt text describing the benefit.
- **14 YouTube thumbnails** (`i.ytimg.com/vi/*/hqdefault.jpg`). The export does not name the page that renders them. They are likely the video gallery (`/videos/`) or embed facades.
  - **What to change:** Set the alt text to the video title in the video/facade component.

### W5. Empty first H2 (`h2`, review-needed), 6 findings

- **Source:** `h2_all.csv`. `H2-1` is empty on the same 6 pages as E1. `H2-2` holds the real first heading (for example "What Is Botox?").
- **What to change:** Inspect the rendered DOM. If the empty H2 comes from the YouTube player markup, there is no site fix. If it comes from the site template (for example a video section heading with no text), remove the empty `<h2>` or give it text.

### W6. Uppercase and underscores in asset URLs (`url-hygiene`, review-needed), 5 findings

- **Source:** `url_all.csv`. All 5 URLs are Astro build assets under `/_astro/` (for example `MobileNav.CfW79ghn.js`, `_slug_.DGkuPPTX.css`). No HTML page URL has uppercase letters, underscores, parameters or more than 115 characters.
- **What to change:** No change recommended. These are content-hashed bundle filenames generated by the build, not crawlable page URLs. The triage table rates uppercase URLs as warning, so they are listed here.

### W7. Service page outside sitewide navigation (`internal-link`, review-needed), 1 finding

- **Source:** SF-0307 (`all_inlinks.csv`).
- **Evidence:** `/dermaplaning-st-petersburg/` is the only HTML page (1 of 57) with no Navigation, Header or Footer inlink. It has 7 unique inlinks, versus 57 for every other page except the homepage. All inlinks are in-content, from `/services/`, `/facials-st-petersburg/`, `/hydrafacial-st-petersburg/`, `/skin-care-treatments-st-petersburg/`, `/skin-laser-facials-st-petersburg/` and `/acne-facial-st-petersburg/`. It is the only HTML page at crawl depth 2.
- **What to change:** If the page is a peer of the other facial services, add it to the services menu next to HydraFacial and Facials. This gives it the same sitewide links as its siblings.

### W8. Broken external link (`external-link`, review-needed), 1 finding

Same URL and 6 source pages as E1. Apply the E1 action.

## Info

### I1. Image weight and dimensions (`image-asset`), 58 findings

- **30 internal images over 100 KB** (auto-fixable). The full list with byte sizes is in `findings.json` under handler `images-all`.
  - **What to change:** Re-encode them at a lower quality or smaller size, or serve responsive `srcset` variants through the Astro image pipeline.
- **1 internal image with no reported dimensions** (auto-fixable): `/images/services/wellness/weight-loss-clinic-tour-poster.jpg`. Add the intrinsic dimensions.
- **27 third-party images with no reported dimensions** (review-needed). These are YouTube thumbnails and avatars, Elfsight review avatars, and a LeadConnector image. They cannot be changed at the source. Set explicit `width`/`height` on the wrapping elements to prevent layout shift.
- The crawl overview separately counts 63 images "Missing Size Attributes" (HTML `width`/`height`). That is the same layout-shift concern.

### I2. Structured data warnings (`structured-data-summary` 57, `structured-data-detail` 61), review-needed

- Structured data extraction is `enabled`. All 57 HTML pages carry JSON-LD with **0 validation errors**. Google Local Business Listing is detected on every page, Breadcrumb on 56, and Product, Review and Aggregate Rating on 4.
- **`priceRange` recommended for `MedicalClinic`:** 57 detail rows. The detailed report counts 151 occurrences, so pages carry 2 to 3 MedicalClinic nodes each.
  - **What to change:** Supply a `priceRange` value from the business (for example `$$`) and add it to the shared MedicalClinic entity.
  - **Duplicate nodes:** Confirm that the repeated MedicalClinic nodes on each page are intended. A single `@id`-referenced entity is cleaner. `schema-values.json` would show the values but was not produced (Data Gaps).
- **`offers` recommended for `Product`:** 4 pages: `/hydrafacial-st-petersburg/`, `/facials-st-petersburg/`, `/skin-care-treatments-st-petersburg/` and `/dermaplaning-st-petersburg/`.
  - **What to change:** Add `offers` with real prices, or model the treatment as a `Service` instead of `Product` if no fixed price is published.

### I3. Thin content (`content-quality`, review-needed), 2 findings

- `/monthly-specials/` has 177 words and `/body-contouring-st-petersburg/` has 188, both below the 200-word threshold.
- **What to change:** Expand body-contouring with treatment detail. Monthly specials is a promotional page, so thin content may be acceptable there.

### I4. Redirect inventory (`redirect`, review-needed), 9 findings

- These are 301s to external destinations: Elfsight (6, see W2) and the 3 vendor links.
- No internal redirects. `redirect_chains.csv` is empty (no multi-hop chains or loops).

### I5. External destinations blocked by their own robots.txt (`external-link`, review-needed), 3 findings

- **Blocked destinations:** the Google Maps embed iframe (39 pages), the `modernmedicalfl.md-hq.com/embedded/schedule.php` booking iframe (`/book-appointment/`), and dynamically loaded `ad.doubleclick.net` collect beacons (57 grouped URLs).
- **What to change:** No action. These are third-party robots rules.
- **Side effect:** The crawl overview reports "Pages with Blocked Resources: 57" for the same reason.

### I6. Architecture context (`crawl-depth` 1, `inlinks` 1, `h2` inventory 1), review-needed

- **Crawl depth:** 1 page at depth 0, 55 at depth 1 and 1 at depth 2 (dermaplaning, see W7).
- **H2s:** every page has multiple H2s (2 to 20). That is inventory only.

### I7. Run context (`site-overview`, external), 1 finding

- **Slow responses:** the crawl overview records 8 internal URLs with about 20 s response time, all static assets (`_slug_.DGkuPPTX.css` and 7 images) in `internal_all.csv`.
- **Likely cause:** crawler or CDN contention during the crawl.
- **Next step:** Re-check with the PageSpeed run (Data Gaps) before acting.

## Crawl Budget Impact

- **Flagged:** 66 `redirected-inlink` findings (W2). All target external hosts, so the effect on Googlebot crawling of modernmedicalfl.com is negligible.
- **Not present:** no duplicate or soft-404 content, no redirect chains, no non-indexable URLs in the sitemap, no orphaned indexable pages, and no internal URLs resolving through redirects.

## AMP

No AMP URLs, `amphtml` link elements, or AMP URL patterns were found. No action.

## Data Gaps

| Gap | Source | Effect |
|-----|--------|--------|
| `pagespeed-ranked.json` absent from crawl root | handler `pagespeed` | No Core Web Vitals findings. Run `bun run integration pagespeed collect` and `rank-pagespeed.ts`, then re-ingest. |
| `schema-values.json` absent while structured data extraction is `enabled` | handler `schema-values` | No `schema-review` flags (self-rating, hours conflict, incomplete entity, ambiguous main entity). Run `extract-schema-values.ts` on this run folder and re-ingest. |
| `Security:All` carries no header-evidence columns | handler `security` | Covered by the five `security_missing_*_header` exports. No real gap in header coverage. |
| `content_all.csv` post-crawl analysis columns are empty on every row (near duplicates, semantic similarity, spelling, grammar) | handler `content`, SF-0306 | Duplicate and language-quality checks were not measured. Treat them as unknown, not zero. Enable Crawl Analysis plus spelling/grammar in the SF config to measure them. |
| `crawl.seospider` listed in `manifest.files` but absent from `raw/` | `unrecognized-export` | No effect on findings. It is the binary crawl database, not a CSV export. |
| Ingest registry parser skips the Bulk Exports table: a blank line follows the table separator in `spider-findings-ingest.md` | pipeline | The completeness preflight did not check `links-inlinks`, `links-outlinks`, `redirects-3xx-inlinks` or `schema-values-input`. Their required columns were confirmed present by hand for this run. |
