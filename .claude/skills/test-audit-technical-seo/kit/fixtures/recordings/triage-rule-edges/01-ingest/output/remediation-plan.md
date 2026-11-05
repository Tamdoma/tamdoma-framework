---
site: https://triage-edges.ref.test/
site_slug: triage-edges-ref-test
run_id: 2026-10-21T00-00-00Z-triage-rule-edges
crawl_end: 2026-10-21T00-05-00Z
export_tier: full
findings_path: findings.json
findings_total: 37
severity_counts: { error: 4, warning: 23, info: 10 }
fixability_counts: { auto-fixable: 10, review-needed: 18, external: 9 }
crawl_budget_impact_count: 2
unclassified_findings: 1
---

# Technical SEO Remediation Plan: triage-edges.ref.test

## Executive Summary

Screaming Frog 24.3, full tier, structured-data extraction enabled. `internal_all.csv` lists 15 internal URLs: 14 HTML pages and 1 PNG. Every URL returns 200. Every HTML page has a self-referencing canonical, one unique H1 and no robots directive. Two HTML pages are Non-Indexable. The XML sitemap advertises 12 distinct URLs.

The crawl overview (SF-0030, `crawl_overview.csv`) contradicts the rest of the bundle. It lists two "Site Crawled" values (`https://modernmedicalfl.com/` and `https://triage-edges.ref.test/`), 10 internal URLs (export has 15), 10 sitemap URLs (link export has 12) and 10 indexable URLs (export has 13). This plan uses the row-level exports and treats the overview totals as untrusted.

| Severity | Count | Main sources |
|----------|-------|--------------|
| error | 4 | 2 bad sitemap members, 1 indexability conflict on a sitemap member, 1 unclassified finding |
| warning | 23 | Short titles (10), missing meta descriptions (4), meta description length (3) and duplicates (2), pages missing from sitemap (2), sitemap orphan with zero inlinks (2 facts, 1 item) |
| info | 10 | In-range meta descriptions (5), structured-data zero coverage, crawl overview, 3 data gaps |

| Fixability | Count |
|------------|-------|
| auto-fixable | 10 |
| review-needed | 18 |
| external | 9 |

One finding has no Rule Table match and appears below as `unclassified-finding` (U1).

## Priority Actions

1. **A1 (auto-fixable).** Remove `/out-of-crawl/` (404, Blocked) and `/bad-member/` (Non-Indexable) from the sitemap, unless `/bad-member/` should rank (see E2).
2. **A2 (auto-fixable).** Add `/missing/` and `/missing-charset/` to the sitemap.
3. **A3 (review-needed).** Link `/orphan/` from a relevant page and keep it in the sitemap.
4. **A4 (auto-fixable).** Write meta descriptions for the 4 pages without one, and make `/about/` and `/desc155/` unique.
5. **A5 (review-needed).** Rewrite the 3 out-of-range meta descriptions and the 10 titles under 30 characters.
6. **A6 (pipeline).** Fix the crawl bundle: the overview mixes two sites, and several dedicated exports are header-only while `internal_all.csv` has data (see Data Gaps).

## Errors

### E1. Broken URL in sitemap: `/out-of-crawl/` (`sitemap-membership`, auto-fixable, crawl budget)

- **Finding:** `sitemap-membership` fact `member_without_internal_row` (`all_inlinks.csv`).
- **Evidence:** XML Sitemap row points to `https://triage-edges.ref.test/out-of-crawl/` with Status Code 404 and Crawlability Blocked. The URL has no `internal_all.csv` row.
- **What to change:** Remove the URL from the sitemap source or generator config. If the page should exist, restore it first and keep it listed.

### E2. Non-indexable URL in sitemap: `/bad-member/` (`sitemap-membership` auto-fixable + `indexability` review-needed, crawl budget)

- **Findings:** `sitemap-membership` fact `non_indexable_member` (`all_inlinks.csv`) and SF-0002 `indexability` (`internal_all.csv`). One plan item.
- **Evidence:** 200, `text/html`, Indexability Non-Indexable. Indexability Status, Meta Robots 1 and X-Robots-Tag 1 are all empty, so the crawl does not show why the page is non-indexable. The sitemap still advertises it.
- **What to change:**
  1. Decide if the page should be indexed. The crawl cannot answer this.
  2. If not, remove it from the sitemap (deterministic sitemap config change).
  3. If yes, find and remove the blocking signal, then keep it in the sitemap.

### U1. Unclassified finding: `/noindex-nonmember/` is Non-Indexable (`indexability`, review-needed)

- **Finding:** SF-0001 (`internal_all.csv`).
- **Evidence:** 200, `text/html`, Non-Indexable, 2 inlinks, self canonical, not in the sitemap. No reason is recorded.
- **Why unclassified:** Both `indexability` rules need an indexable expectation that conflicts with the block. This page shows none: it is outside the sitemap and nothing marks it as a page that should rank. No rule covers a non-indexable page with no conflicting signal, so it is not downgraded to `info`.
- **What to change:** Confirm the page is meant to be non-indexable. Add a Rule Table row for this case in `validation/spider-findings-triage`.

## Warnings

### W1. Sitemap orphan with zero inlinks: `/orphan/` (`sitemap-membership`, review-needed)

- **Findings:** `sitemap-membership` fact `sitemap_only_orphan` (`all_inlinks.csv`) and SF-0003 `inlinks` zero-inlinks (`internal_all.csv`). Collapsed into one item.
- **Evidence:** Indexable, 200, in the sitemap (listed twice in `all_inlinks.csv`, counted once), `Internal:All` Inlinks 0.
- **What to change:** Add an internal link from a relevant page and keep the URL in the sitemap. Remove it only if the page is unwanted. Which page links to it is an information-architecture call.

### W2. Indexable pages missing from sitemap (`sitemap-membership`, auto-fixable)

| URL | Content Type | Inlinks |
|-----|--------------|---------|
| `/missing/` | `text/html` | 4 |
| `/missing-charset/` | `text/html; charset=utf-8` | 2 |

- **What to change:** Add both to the sitemap generator. `/noindex-nonmember/` (Non-Indexable) and `/asset.png` (image) are correctly not flagged.

### W3. Missing meta descriptions (`meta-description`, auto-fixable)

- **Findings:** SF-0024 to SF-0027 (`internal_all.csv` fallback; `meta_description_all.csv` has no row for these URLs).
- **URLs:** `/missing/`, `/missing-charset/`, `/noindex-nonmember/`, `/bad-member/`.
- **What to change:** Add a 70 to 160 character description in page frontmatter or SEO config. The two non-indexable pages can wait for the E2 and U1 decisions.

### W4. Duplicate meta descriptions (`meta-description`, auto-fixable)

- **Findings:** SF-0015 (`/about/`), SF-0016 (`/desc155/`) (`meta_description_all.csv`).
- **Evidence:** Same 155-character text on both pages. Length is in range.
- **What to change:** Give each page its own description.

### W5. Meta description length out of range (`meta-description`, review-needed)

The cap is the `libraries/on-page-elements-guide.md` Meta Descriptions rule: over 160 is too long, under 70 is too short. The crawler's own filter labels are not used.

| Finding | URL | Length | Verdict |
|---------|-----|--------|---------|
| SF-0019 | `/desc161/` | 161 | too long |
| SF-0020 | `/desc170/` | 170 | too long |
| SF-0021 | `/desc69/` | 69 | too short |

- **What to change:** Rewrite the copy. Trimming can drop meaning or the call to action, and expanding is a content decision.

### W6. Titles under 30 characters (`page-title`, review-needed)

- **Findings:** SF-0004 to SF-0013 (`internal_all.csv` fallback; `page_titles_all.csv` is header-only).
- **Evidence:** Title 1 Length 17 to 20 on `/`, `/about/`, `/desc155/`, `/desc156/`, `/desc160/`, `/desc161/`, `/desc170/`, `/desc69/`, `/desc70/`, `/orphan/`. The guide marks under 30 as too short. The other 4 HTML pages have titles but no recorded length.
- **What to change:** Write fuller titles. This needs copy judgment, not a mechanical change.

## Info

| Finding | Category | Fixability | Note |
|---------|----------|------------|------|
| SF-0014, SF-0017, SF-0018, SF-0022, SF-0023 | `meta-description` | external | In range: `/` 150, `/desc156/` 156, `/desc160/` 160, `/desc70/` 70, `/orphan/` 148. No action. |
| SF-0028 | `structured-data-summary` | review-needed | Extraction enabled and `structured_data_all.csv` has zero rows. No crawled URL carries structured data. Decide which pages need schema. |
| SF-0030 | `site-overview` | external | Summary context. Totals contradict the row exports (see Executive Summary). |

## Crawl Budget Impact

- E1 `/out-of-crawl/`: 404 URL advertised in the sitemap.
- E2 `/bad-member/`: Non-Indexable URL advertised in the sitemap.

## Data Gaps

| Finding | Handler | Gap | Fix |
|---------|---------|-----|-----|
| SF-0029 | `security` | `security_all.csv` has no header-evidence columns. The five `security_missing_*_header` exports are header-only, which means zero matches, not a gap. | None needed unless header values are required. |
| SF-0031 | `pagespeed` | `pagespeed-ranked.json` absent from the crawl root. | Run `bun run integration pagespeed collect`, then `rank-pagespeed.ts`. |
| SF-0032 | `schema-values` | `schema-values.json` absent while extraction is enabled. | Run `extract-schema-values.ts` on this run folder. |

Bundle inconsistencies that are not `data_not_available` findings:

- `crawl_overview.csv` names two sites, including `https://modernmedicalfl.com/`. Its totals do not match the row exports.
- `page_titles_all.csv`, `h1_all.csv`, `canonicals_all.csv` and `directives_all.csv` are header-only, but `internal_all.csv` has titles, H1s and canonicals for every HTML page. Facts here use the `Internal:All` fallback.
- `meta_description_all.csv` has no rows for 4 HTML pages that `internal_all.csv` lists.
- `all_inlinks.csv` has 1 Hyperlink row. `Internal:All` Inlinks counts imply more, so no dead-end or underlink facts were derived from the link export.
- `Crawl Depth` is empty on every `internal_all.csv` row, so no crawl-depth facts exist.

No `unrecognized-export` findings: all 32 files matched a handler.
