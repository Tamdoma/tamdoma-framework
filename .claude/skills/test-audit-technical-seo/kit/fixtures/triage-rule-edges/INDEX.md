# Fixture: triage-rule-edges

Hand-written Screaming Frog 24.3 full-tier export bundle for the triage-rule-table leaf's recorded-session proof (brief criterion 4).

## Files

- `manifest.json` — synthetic crawl manifest, `export_tier: "full"`, `structured_data_extraction: "enabled"`, status `complete`, site `https://triage-edges.ref.test/` (a fixture host, never crawled).
- `raw/` — 32 CSVs: the four edge inputs (`internal_all.csv`, `sitemaps_all.csv`, `all_inlinks.csv`, `meta_description_all.csv`) plus `crawl_overview.csv` are populated; the other 27 exports carry their real 24.3 headers with zero data rows — the shape the G2b run proved is a valid zero-match export.

## Edge rows

- `https://triage-edges.ref.test/orphan/` — indexable HTML page, an `XML Sitemap` destination in `all_inlinks.csv` (listed twice across two sitemap sources; dedupe keeps one member), `Inlinks` 0 in `internal_all.csv`: the sitemap-only orphan fact, emitted once.
- `https://triage-edges.ref.test/missing/` — indexable `text/html` `Internal:All` row with no `XML Sitemap` row: missing-from-sitemap.
- `https://triage-edges.ref.test/missing-charset/` — same with `Content Type` `text/html; charset=utf-8`: media type before `;` still matches.
- `https://triage-edges.ref.test/noindex-nonmember/` — `Non-Indexable` nonmember: excluded from missing.
- `https://triage-edges.ref.test/bad-member/` — `Non-Indexable` `XML Sitemap` destination: bad member (`non_indexable_member`).
- `https://triage-edges.ref.test/out-of-crawl/` — `XML Sitemap` destination with no `Internal:All` row: bad member carrying the link row's `Status Code` 404 and `Crawlability` `Blocked` (`member_without_internal_row`).
- `https://triage-edges.ref.test/asset.png` — indexable `image/png` nonmember: excluded from missing (non-HTML).
- `desc155/` `desc156/` `desc160/` `desc70/` — `Meta Description 1 Length` values inside the 70–160 range: no length finding.
- `desc161/` `desc170/` — over 160: too-long `warning` + `review-needed`.
- `desc69/` — under 70: too-short `warning` + `review-needed`.
- `all_inlinks.csv` also carries a `Hyperlink` and an `HTML Canonical` row so only `XML Sitemap` types count as membership; `sitemaps_all.csv` adds `/bad-member/` since `Sitemaps:All` inventories crawl-discovered sitemap URLs.

## Derivation

Headers are copied byte-identical from `kit/fixtures/modernmedicalfl-g2b-full/raw/` (real SF 24.3 full-tier headers, BOM included); data rows are generated with lengths asserted exactly. `check-ingest-input-completeness.ts` reports `{"complete":true}` on this manifest.

## What it proves

Input for `capture-page-inventory-ingest.ts --manifest …/triage-rule-edges/manifest.json --dest …/recordings/triage-rule-edges`, whose recording proves the merged triage rule table's sitemap-orphan and 70–160 description rules under a real model session.
