---
site: https://triage-edges.ref.test/
site_slug: triage-edges-ref-test
run_id: 2026-10-21T00-00-00Z-triage-rule-edges
crawl_end: 2026-10-21T00-05-00Z
export_tier: full
findings_path: findings.json
findings_total: 19
plan_items: 18
severity_counts: { error: 0, warning: 7, info: 12 }
fixability_counts: { auto-fixable: 2, review-needed: 6, external: 11 }
crawl_budget_impact_count: 0
unclassified_findings: 0
---

# Technical SEO Remediation Plan: triage-edges.ref.test

## Executive Summary

Screaming Frog 24.3 (full tier) crawled 10 internal URLs. All 10 are HTML, return 200, are indexable, carry a self-referencing canonical, and are listed in the sitemap. Crawl depth is 1 for every page. (Source: `site-overview` SF-0017, handler `crawl-overview`, joined with `internal_all.csv` and `sitemaps_all.csv`.)

There are no errors. The work is three meta-description length rewrites, one duplicate description pair, and one orphan page that is reachable only through the sitemap.

| Severity | Count | Main sources |
|----------|-------|--------------|
| error | 0 | |
| warning | 7 | Meta description too long (2) or too short (1), duplicate meta description (2), sitemap-only orphan (2 findings, 1 plan item) |
| info | 12 | In-range meta descriptions (7), zero structured data (1), site overview (1), data gaps (3) |

| Fixability | Count |
|------------|-------|
| auto-fixable | 2 |
| review-needed | 6 |
| external | 11 |

Every finding category matched a Rule Table row. No `unclassified-finding` markers. No finding meets the Crawl Budget Impact Rules.

## Priority Actions

1. **A1 (review-needed).** Add an internal link to `/orphan/` from a relevant page, or remove it from the sitemap if the page is unwanted (W1).
2. **A2 (review-needed).** Shorten the meta descriptions on `/desc161/` and `/desc170/` to 160 characters or fewer (W2).
3. **A3 (review-needed).** Expand the meta description on `/desc69/` to at least 70 characters (W3).
4. **A4 (auto-fixable).** Give `/about/` and `/desc155/` distinct meta descriptions (W4).

## Errors

None.

## Warnings

### W1. Orphan page found only in the sitemap (`sitemap-membership`, review-needed)

- **Findings:** SF-0015 (`sitemap-membership`, `sitemaps_all.csv`, fact `sitemap_only_orphan`) and SF-0001 (`inlinks`, `internal_all.csv`, fact `zero_inlinks`). Collapsed into one item per the triage rule.
- **URL:** `https://triage-edges.ref.test/orphan/`
- **Evidence:** Indexable, status 200, listed in `sitemaps_all.csv`, `Inlinks` 0 in `internal_all.csv`. No other indexable page has fewer than 2 inlinks.
- **Why review-needed:** `all_inlinks.csv` has no rows, so the crawl does not show which page should link here. Where the new link belongs is an information-architecture call.
- **What to change:**
  1. Decide if `/orphan/` is a wanted page.
  2. If yes, add a contextual link to it from the most related page or from site navigation. Keep it in the sitemap.
  3. If no, remove it from the sitemap generator and unpublish or redirect it.

### W2. Meta description too long (`meta-description`, review-needed), 2 findings

The cap is 160 characters (`libraries/on-page-elements-guide.md`, Meta Descriptions).

| Finding | URL | Length | Pixel width |
|---------|-----|--------|-------------|
| SF-0007 | `/desc161/` | 161 | 966 |
| SF-0008 | `/desc170/` | 170 | 1020 |

- **What to change:** Rewrite each description to 160 characters or fewer in the page frontmatter, route metadata, or SEO config. Keep the main message and call to action. Do not trim mechanically, which can cut a word mid-sentence (both current values already end mid-phrase).

### W3. Meta description too short (`meta-description`, review-needed), 1 finding

| Finding | URL | Length | Pixel width |
|---------|-----|--------|-------------|
| SF-0009 | `/desc69/` | 69 | 414 |

- **What to change:** Expand the description to at least 70 characters with page-specific copy. The current value ends mid-word ("the t").

### W4. Duplicate meta description (`meta-description`, auto-fixable), 2 findings

- **Findings:** SF-0012 (`/about/`), SF-0013 (`/desc155/`), source `meta_description_all.csv`.
- **Evidence:** Both pages carry the same 155-character description, starting "Triage edge fixture page description written to land at exactly the target character count...".
- **What to change:** Write a unique description for each page in its frontmatter, route metadata, or SEO config. Both lengths are in range, so only uniqueness changes.

## Info

### I1. Meta descriptions in range (`meta-description`, external), 7 findings

Context only. No action.

| Finding | URL | Length |
|---------|-----|--------|
| SF-0002 | `/` | 150 |
| SF-0003 | `/about/` | 155 |
| SF-0004 | `/desc155/` | 155 |
| SF-0005 | `/desc156/` | 156 |
| SF-0006 | `/desc160/` | 160 |
| SF-0010 | `/desc70/` | 70 |
| SF-0011 | `/orphan/` | 148 |

The boundary values 70 and 160 are inside the range and produce no length finding.

### I2. No structured data on any page (`structured-data-summary`, review-needed)

- **Finding:** SF-0014 (`structured_data_all.csv`). Extraction was `enabled` and the export has zero rows, so no page carries schema.
- **What to change:** Decide which schema each page type needs. At minimum add an `Organization` entity on the homepage (`libraries/severity-classification.md` rates its absence High). The summary export cannot say which types fit each page, so this needs review.

### I3. Site overview (`site-overview`, external)

- **Finding:** SF-0017 (`crawl_overview.csv`). 10 internal URLs, 10 in sitemap, 10 indexable, start date 2026-10-21.

## Crawl Budget Impact

None. No finding matches the Crawl Budget Impact Rules.

## Data Gaps

| Finding | Handler | Source | Gap |
|---------|---------|--------|-----|
| SF-0016 | `security` | `security_all.csv` | No header-evidence columns. Header presence comes only from the five `security_missing_*_header` exports, all of which have zero rows (no page is missing HSTS, CSP, X-Content-Type-Options, X-Frame-Options, or Referrer-Policy). |
| SF-0018 | `pagespeed` | `pagespeed-ranked.json` | File absent. Run `bun run integration pagespeed collect` and `rank-pagespeed.ts` for Core Web Vitals. |
| SF-0019 | `schema-values` | `schema-values.json` | File absent although extraction was `enabled`. Run `extract-schema-values.ts`. |

No unrecognized exports. All 32 raw files matched a handler.

### Bundle consistency warnings

These exports are present but have zero rows while `internal_all.csv` shows populated data for the same pages. Ingest took no facts from Internal:All for these surfaces, so titles, H1s, canonicals, URL hygiene, content quality, and the internal link graph are unverified by their dedicated exports:

- `page_titles_all.csv`, `h1_all.csv`, `canonicals_all.csv`, `url_all.csv`, `content_all.csv`, `all_inlinks.csv`.

`crawl_overview.csv` has two `Site Crawled` rows: `https://modernmedicalfl.com/` and `https://triage-edges.ref.test/`. Only the second matches `manifest.site`. `provenance.target_host` is `triage-edges.ref.test`, taken from the manifest.
