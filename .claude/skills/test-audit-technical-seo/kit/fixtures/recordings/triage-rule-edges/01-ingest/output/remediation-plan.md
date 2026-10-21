---
site: https://triage-edges.ref.test/
site_slug: triage-edges-ref-test
run_id: 2026-10-21T00-00-00Z-triage-rule-edges
crawl_end: 2026-10-21T00-05-00Z
export_tier: full
findings_path: findings.json
findings_total: 27
plan_items: 26
severity_counts: { error: 0, warning: 17, info: 10 }
fixability_counts: { auto-fixable: 2, review-needed: 16, external: 9 }
crawl_budget_impact_count: 0
unclassified_findings: 0
---

# Technical SEO Remediation Plan: triage-edges.ref.test

## Executive Summary

Screaming Frog 24.3 crawled 10 internal URLs. All 10 are HTML pages that return 200, are indexable, sit at crawl depth 1, carry a self-referencing canonical and appear in the sitemap. No noindex, redirects, 4xx/5xx, hreflang, pagination, AMP or structured data exist. (Source: `site-overview` SF-0025, handler `crawl-overview`.)

`crawl_overview.csv` lists two `Site Crawled` values: `https://modernmedicalfl.com/` and `https://triage-edges.ref.test/`. The manifest site is `https://triage-edges.ref.test/`, so `provenance.target_host` is `triage-edges.ref.test`. Check the bundle before trusting the overview counts.

The work is on-page copy: meta description length on 3 pages, one duplicated description, short titles on every page, and one page with no internal links.

| Severity | Count | Main sources |
|----------|-------|--------------|
| error | 0 | none |
| warning | 17 | Titles under 30 characters (10), meta description too long (2), too short (1), duplicated (2), orphan page (2 findings, 1 plan item) |
| info | 10 | In-range meta descriptions (5), structured-data zero coverage (1), run overview (1), data gaps (3) |

| Fixability | Count |
|------------|-------|
| auto-fixable | 2 |
| review-needed | 16 |
| external | 9 |

Every finding category matched a severity rule and a fixability rule. No `unclassified-finding` markers.

## Priority Actions

1. **A1 (review-needed).** Shorten the meta descriptions on `/desc161/` (161 characters) and `/desc170/` (170 characters) to 160 or fewer.
2. **A2 (review-needed).** Expand the meta description on `/desc69/` (69 characters) to at least 70.
3. **A3 (auto-fixable).** Give `/about/` and `/desc155/` their own meta descriptions. They share one identical 155-character value.
4. **A4 (review-needed).** Link to `/orphan/` from a relevant page. It is indexable and in the sitemap but has 0 internal inlinks.
5. **A5 (review-needed).** Rewrite all 10 titles to 30 or more characters.

## Errors

None.

## Warnings

### W1. Meta description too long (`meta-description`, review-needed), 2 findings

Rule: `Meta Description 1 Length` over 160 characters (`libraries/on-page-elements-guide.md` Meta Descriptions). Source: `meta_description_all.csv`.

| Finding | URL | Length | Pixel width |
|---------|-----|--------|-------------|
| SF-0017 | `/desc161/` | 161 | 966 |
| SF-0018 | `/desc170/` | 170 | 1020 |

- **What to change:** Rewrite each description to 150-160 characters in page frontmatter, route metadata or SEO config. Keep the meaning and any call to action.
- **Why review-needed:** Cutting copy can drop meaning. A human picks the wording.

### W2. Meta description too short (`meta-description`, review-needed), 1 finding

- **Finding:** SF-0019, `/desc69/`, length 69, pixel width 414. Rule: under 70 characters.
- **What to change:** Expand the description toward 150-160 characters with page-specific copy.
- **Why review-needed:** Adding copy is a content decision.

### W3. Duplicate meta description (`meta-description`, auto-fixable), 2 findings

- **Findings:** SF-0013 (`/about/`) and SF-0014 (`/desc155/`). Both carry the same 155-character value: "Triage edge fixture page description written to land at exactly the target character count for this crawl bundle row. Triage edge fixture page description ".
- **What to change:** Write a unique description for each page in its frontmatter, route metadata or SEO config. Both lengths are in range, so only uniqueness changes.

### W4. Orphan page found only through the sitemap (`sitemap-membership`, review-needed), 1 plan item

- **Findings:** SF-0022 (`sitemap-membership`, `sitemaps_all.csv`) and SF-0001 (`inlinks`, `internal_all.csv`), collapsed into this one item.
- **Evidence:** `https://triage-edges.ref.test/orphan/` is indexable, returns 200, is in the sitemap, and has `Inlinks` 0 in `Internal:All`.
- **What to change:** Add an internal link to `/orphan/` from a relevant page. Keep it in the sitemap. Remove it only if the page is unwanted.
- **Why review-needed:** The crawl does not show where the link belongs. `all_inlinks.csv` is header-only, so the link graph is not available. That is an information-architecture call.

### W5. Titles under 30 characters (`page-title`, review-needed), 10 findings

Rule: under 30 characters (`libraries/on-page-elements-guide.md` Title Tags). Source: `Internal:All` `Title 1`, used as fallback because `page_titles_all.csv` is header-only.

| Finding | URL | Title | Length |
|---------|-----|-------|--------|
| SF-0002 | `/` | Triage Edges Home | 17 |
| SF-0003 | `/about/` | Triage Edges about | 18 |
| SF-0004 | `/desc155/` | Triage Edges desc155 | 20 |
| SF-0005 | `/desc156/` | Triage Edges desc156 | 20 |
| SF-0006 | `/desc160/` | Triage Edges desc160 | 20 |
| SF-0007 | `/desc161/` | Triage Edges desc161 | 20 |
| SF-0008 | `/desc170/` | Triage Edges desc170 | 20 |
| SF-0009 | `/desc69/` | Triage Edges desc69 | 19 |
| SF-0010 | `/desc70/` | Triage Edges desc70 | 19 |
| SF-0011 | `/orphan/` | Triage Edges orphan | 19 |

- **What to change:** Write titles of 30-60 characters that name the page topic, in page frontmatter, route metadata or SEO config.
- **Why review-needed:** Title copy needs judgment. All titles are present and unique.

## Info

### I1. Meta descriptions in range (`meta-description`, external), 5 findings

Context only. Each recorded length is 70-160 characters, so no action is needed.

| Finding | URL | Length | Pixel width |
|---------|-----|--------|-------------|
| SF-0012 | `/` | 150 | 900 |
| SF-0015 | `/desc156/` | 156 | 936 |
| SF-0016 | `/desc160/` | 160 | 960 |
| SF-0020 | `/desc70/` | 70 | 420 |
| SF-0021 | `/orphan/` | 148 | 888 |

`/desc156/` and `/desc160/` exceed Screaming Frog's own 155-character filter. The guide cap is 160, so they pass. Pixel widths are recorded but are not the rule. `/about/` and `/desc155/` (155) are also in range and appear under W3.

### I2. Structured data: confirmed zero coverage (`structured-data-summary`, review-needed), 1 finding

- **Finding:** SF-0023. `structured_data_all.csv` is header-only and `manifest.structured_data_extraction` is `enabled`. No page carries structured data. `structured_data_error_report.csv` is also header-only.
- **What to change:** Decide which pages need schema, for example Organization on the homepage. That needs page intent review.

### I3. Run context (`site-overview`, external), 1 finding

SF-0025, `crawl_overview.csv`: 10 internal URLs, 10 in sitemap, 10 indexable, start date 2026-10-21. It carries the conflicting `Site Crawled` rows noted in the Executive Summary.

## Crawl Budget Impact

None. No duplicates, soft 404s, redirect chains, redirected inlinks or non-indexable sitemap URLs.

## AMP

None found.

## Data Gaps

| Finding | Handler | Gap | Next step |
|---------|---------|-----|-----------|
| SF-0024 | `security` | `security_all.csv` has no per-URL header-evidence columns. The five `security_missing_*_header.csv` files are header-only, which means zero URLs lack those headers. | No action for header presence. Header values were not checked. |
| SF-0026 | `pagespeed` | `pagespeed-ranked.json` is absent from the crawl root. | Run `bun run integration pagespeed collect` and `rank-pagespeed.ts`. |
| SF-0027 | `schema-values` | `schema-values.json` is absent although extraction is `enabled`. | Run `extract-schema-values.ts` on the crawl root. |

Export consistency notes (from `findings.json` `artifacts.consistency_notes`, not site defects):

- `page_titles_all.csv`, `h1_all.csv`, `canonicals_all.csv`, `directives_all.csv`, `url_all.csv`, `content_all.csv`, `security_all.csv` and `all_inlinks.csv` are header-only, while `internal_all.csv` lists 10 indexable HTML pages with titles, H1s, canonicals and nonzero inlinks. Title, H1, canonical and directive facts came from `Internal:All` as fallback. Content quality, URL hygiene and link-graph facts are unverified for this run.
- `crawl_overview.csv` names a second site, `https://modernmedicalfl.com/`.

No unrecognized exports. Every raw file matched a handler.
