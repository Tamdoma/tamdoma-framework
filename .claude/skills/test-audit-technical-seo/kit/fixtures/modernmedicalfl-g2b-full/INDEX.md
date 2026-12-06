# Fixture: modernmedicalfl-g2b-full

Complete real Screaming Frog 24.3 full-tier export bundle for the export-ingest tests.

## Files

- `manifest.json` — crawl manifest from the real run, `export_tier: "full"`, `structured_data_extraction: "enabled"`, status `complete`.
- `raw/` — all 32 CSVs the run delivered, byte-identical to the recorded bundle, except `contains_structured_data_detailed_report.csv` whose rows are trimmed to a 30-row sample: ingest registers the file as a no-row noop (`schema-values-input`), proven output-preserving by byte-identical ingest findings before and after the trim (technical-seo-spine, implementation/check-fix-input-comparison-*.log).

## Source

- Crawl: `https://modernmedicalfl.com/`, run `2026-10-18T11-03-29Z-d91f1b47` (2026-10-18), Screaming Frog SEO Spider 24.3, profile `technical-audit-v1` digest `1b7235725d932ddf29b99c28b050cd31d0b791e546d36d920ac5a0be3ea3f511`.
- Recorded under `issues/chart/seo-crawl-exports/recordings/modernmedicalfl-2026-10-18-candidates/` by the G2b proof and copied here verbatim.
- `crawl.seospider` (21 MB) is listed in `manifest.files` but deliberately absent — it is not an ingest input.
- `vps_host_alias` was already redacted by the upstream capture; no scrubbing applied. This is the real bundle, not a synthetic stand-in.

## What it proves

- The nine export tabs the full tier gained in 24.3 (`Content:All`, `Images:All`, `JavaScript:All`, `Pagination:All`, five `Security:Missing * Header` filters) and their real headers.
- Zero-match shape: the four header-only `security_missing_*` files have a header row and no data rows; `security_missing_contentsecuritypolicy_header.csv` has 152.
- Post-analysis columns (`No. Near Duplicates`, semantic-similarity scores) present but empty — unavailable measurements.
- Input for `check-ingest-input-completeness.ts` cases and the recorded ingest replay in `kit/fixtures/recordings/modernmedicalfl-g2b-full/`.
