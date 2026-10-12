# Fixture: internal-all-robert

Recorded real `Internal:All` export for the technical page inventory tests.

## Files

- `manifest.json` — crawl manifest, reduced to the `internal_all.csv` entry.
- `raw/internal_all.csv` — full 425-row export, all content kept.

## Source

- Crawl: `seo/robertbpayne-com/crawls/2026.04.20.04.38.43/` under the Robert B Payne client checkout (`/home/ivan/Work/mutual/United Comfort Group/Robert B Payne/`). Screaming Frog "Internal: All" tab, export tier `extended`.
- Recorded: 2026-10-12.
- Writer: `scripts/generate-internal-all-robert-fixture.ts`, run once with `--source <crawl root> --dest <this folder>`. Regenerating produces byte-identical output from the same source.

## Scrub

- Host `www.robertbpayne.com` replaced by `page-inventory.ref.test` in every cell; paths, status codes, content types, titles and H1 text kept verbatim.
- `manifest.site` and `manifest.site_slug` rewritten to match the scrubbed host. `vps_host_alias` redacted to `fixture` (the source field already holds a redacted placeholder). `manifest.files` trimmed to the shipped export.

## What it proves and does not prove

- Proves mapping on a real export shape: 425 rows; 385 status 200; 189 text/html; 145 status-200 indexable HTML rows whose canonical is self or absent, spread across path depths 0–3; one cross-page canonical (`/reviews/page/2/` → `/reviews/`, Non-Indexable); 149 rows with a canonical element; 4 non-indexable canonical rows.
- Does not prove `conflicting` canonical handling (no `Canonical Link Element 2` column in this export) or missing-column handling; those cases run on small derived exports in the leaf's own tests.
- The fixture is an input to `build-page-inventory.ts`, not a writer-output stand-in: the writer contract is proven end-to-end by the recorded ingest session under `kit/fixtures/recordings/technical-page-inventory/`.
