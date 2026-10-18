---
site: https://modernmedicalfl.com
site_slug: modernmedicalfl-com
run_id: 2026-10-18T11-03-29Z-d91f1b47
crawl_end: 2026-10-18T11-08-37Z
export_tier: core
findings_path: findings.json
findings_total: 11
severity_counts: { error: 1, warning: 0, info: 10 }
fixability_counts: { auto-fixable: 0, review-needed: 3, external: 8 }
crawl_budget_impact_count: 0
unclassified_findings: 0
---

# Technical SEO Remediation Plan: modernmedicalfl.com

## Executive Summary

This is a core-tier bundle. It holds three exports: `internal_all.csv`, `response_codes_client_error_(4xx).csv` and `crawl_overview.csv`. Screaming Frog 24.3 found 384 URLs and crawled 325. The other 59 are external URLs blocked by their own robots.txt. The site has 152 internal URLs: 57 HTML pages, 89 images, 4 JS, 1 CSS and 1 XML file. Every internal URL returns 200 and is indexable. (Source: `site-overview` SF-0004.)

`internal_all.csv` stood in for the title, meta description, H1, canonical and directive exports, which this tier does not deliver. All 57 HTML pages passed those checks. Each has a unique title (42-60 chars, max 559 px), a unique meta description (146-155 chars, max 981 px), a unique H1 and a self-referencing canonical. No page carries noindex or nofollow.

The one defect the bundle proves is an external 404. The crawl overview also counts issues this bundle cannot locate per URL: 152 URLs missing a Content-Security-Policy header, 20 images missing alt text, 30 images over 100 kB, 63 images missing size attributes, 6 unsafe cross-origin links and 5 external 3xx redirects. A full-tier crawl is needed to turn these counts into fixes (see Data Gaps).

| Severity | Count | Main sources |
|----------|-------|--------------|
| error | 1 | 404 on an external YouTube channel URL with 6 inlinks |
| warning | 0 | none |
| info | 10 | Architecture context (2), run overview (1), data gaps (7) |

| Fixability | Count |
|------------|-------|
| auto-fixable | 0 |
| review-needed | 3 |
| external | 8 |

Every category matched a severity rule and a fixability rule. There are no `unclassified-finding` markers.

## Priority Actions

1. **A1 (review-needed).** Find and fix the 6 links to the 404 YouTube channel URL (E1).
2. **A2 (external).** Re-run the crawl with `export_tier: full` so the overview counts above become per-URL findings. Run `bun run integration pagespeed collect` and `extract-schema-values.ts` as well.
3. **A3 (review-needed).** Decide if `/dermaplaning-st-petersburg/` needs more internal links (I1).

## Errors

### E1. External 404: YouTube channel URL (`http-status`, review-needed)

- **Finding:** SF-0003 (`response_codes_client_error_(4xx).csv`).
- **Evidence:** `https://www.youtube-nocookie.com/channel/UCawkLpoShH7VZv5UVehNxxQ` returns 404 Not Found. It has 6 inlinks. The URL is outside the site.
- **Limit:** This bundle has no `Links:All Inlinks` export, so it cannot name the 6 linking pages.
- **What to change:**
  1. Search the site source and the rendered pages for `youtube-nocookie.com/channel/UCawkLpoShH7VZv5UVehNxxQ`.
  2. If the link is in site code, point it to a working channel URL such as `https://www.youtube.com/channel/UCawkLpoShH7VZv5UVehNxxQ`. Confirm that URL resolves first.
  3. If the link comes from inside the YouTube embed, the site cannot change it. Close the finding or switch to a lite embed.

## Warnings

None.

## Info

### I1. Underlinked page (`inlinks`, review-needed), 1 finding

- **Finding:** SF-0002 (`internal_all.csv`).
- **Evidence:** `/dermaplaning-st-petersburg/` has 7 unique inlinks. Every other HTML page has 57. It is also the only page at crawl depth 2.
- **What to change:** Decide if the page belongs in the main navigation or the services menu. If it does, add the link there. This is an architecture choice, so it is not auto-fixable.

### I2. Crawl depth (`crawl-depth`, review-needed), 1 finding

- **Finding:** SF-0001 (`internal_all.csv`).
- **Evidence:** HTML pages by depth: 1 at depth 0, 55 at depth 1, 1 at depth 2 (`/dermaplaning-st-petersburg/`). The site structure is flat.
- **What to change:** Nothing on its own. It is the same page as I1.

### I3. Run context (`site-overview`, external), 1 finding

- **Finding:** SF-0004 (`crawl_overview.csv`).
- **Evidence:** The crawl ran on 2026-10-18 from 04:03:48 to 04:08:25 (4m35s). The overview reports 0 internal 3xx, 4xx and 5xx URLs, 0 internal URLs blocked by robots.txt and 0 non-indexable internal URLs. All 152 URLs use HTTPS with 0 mixed content.
- **What to change:** Nothing. This is summary context.

## Crawl Budget Impact

None. This bundle has no redirect, duplicate-content or sitemap evidence. The overview reports 0 internal redirects and 0 redirect chains.

## AMP

No AMP findings. No HTML page has an `amphtml` link element.

## Data Gaps

These are missing data, not site defects. Fix them with a richer crawl (`external`).

| Finding | Handler | Missing input | Effect |
|---------|---------|---------------|--------|
| SF-0005 | `structured-data` | `structured_data_all.csv` | No schema validation, even though `structured_data_extraction` is `enabled` |
| SF-0006 | `content` | `content_all.csv` | No duplicate, thin-content or readability facts |
| SF-0007 | `pagination` | `pagination_all.csv` | No pagination facts |
| SF-0008 | `hreflang` | `hreflang_all.csv` | No hreflang facts |
| SF-0009 | `javascript` | `javascript_all.csv` | No rendered-vs-source comparison |
| SF-0010 | `pagespeed` | `pagespeed-ranked.json` | No Core Web Vitals |
| SF-0011 | `schema-values` | `schema-values.json` | No schema value review |

Other handlers have no export in this core-tier bundle. That means no per-URL coverage for missing alt text, image assets, security headers, sitemap membership, URL hygiene, H2, 5xx, redirects, redirect chains, redirected inlinks, internal and external links, or structured-data detail. The overview counts in the Executive Summary show at least the security-header, alt-text and image-weight families have real issues to locate. No exports were unmatched.

**What to change:** Re-run `bun run integration seo-spider pull --url https://modernmedicalfl.com/` at `export_tier: full`. Then run `bun run integration pagespeed collect` and `rank-pagespeed.ts`, and re-run this analysis route.
