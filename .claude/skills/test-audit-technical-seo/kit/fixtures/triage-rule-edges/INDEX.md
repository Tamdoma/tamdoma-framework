# Fixture: triage-rule-edges

Hand-written Screaming Frog 24.3 full-tier export bundle for the triage-rule-table leaf's recorded-session proof (brief criterion 4).

## Files

- `manifest.json` — synthetic crawl manifest, `export_tier: "full"`, `structured_data_extraction: "enabled"`, status `complete`, site `https://triage-edges.ref.test/` (a fixture host, never crawled).
- `raw/` — 32 CSVs: the three edge inputs (`internal_all.csv`, `sitemaps_all.csv`, `meta_description_all.csv`) plus `crawl_overview.csv` are populated; the other 28 exports carry their real 24.3 headers with zero data rows — the shape the G2b run proved is a valid zero-match export.

## Edge rows

- `https://triage-edges.ref.test/orphan/` — indexable HTML page, listed in `sitemaps_all.csv`, `Inlinks` 0 in `internal_all.csv`: the sitemap-only orphan fact.
- `desc155/` `desc156/` `desc160/` `desc70/` — `Meta Description 1 Length` values inside the 70–160 range: no length finding.
- `desc161/` `desc170/` — over 160: too-long `warning` + `review-needed`.
- `desc69/` — under 70: too-short `warning` + `review-needed`.

## Derivation

Headers are copied byte-identical from `kit/fixtures/modernmedicalfl-g2b-full/raw/` (real SF 24.3 full-tier headers, BOM included); data rows are generated with lengths asserted exactly. `check-ingest-input-completeness.ts` reports `{"complete":true}` on this manifest.

## What it proves

Input for `capture-page-inventory-ingest.ts --manifest …/triage-rule-edges/manifest.json --dest …/recordings/triage-rule-edges`, whose recording proves the merged triage rule table's sitemap-orphan and 70–160 description rules under a real model session.
