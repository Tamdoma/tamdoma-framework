# Brief: page-map-data-pairing

## What

`render-paragraph-coverage` reads `(route, data_file)` pairs from `.page-map.json` and never walks unmapped files under `src/data/`. The `ANALYTICS_SINK_PATH` skip and its two #458 fixtures go.

## Why

Seed #651. The census walks `src/data/_approved/`, where the approved copy step also places `analytics.public.json` and `ui/*.json`, and halts `PAIRING_UNMATCHED_FILE` on them.

## Done-criteria

1. A fixture project whose `src/data/_approved/` holds `analytics.public.json` and `ui/*.json` beside page data pairs every mapped page and completes (#651).
2. A mapped `data_file` that is missing, or whose route has no built page, halts `PAIRING_UNMATCHED_FILE`.
3. A `data_file` written with or without the `_approved/` segment resolves to the same file once when `_approved/` exists.
4. A `data_file: null` entry stays skipped and a `.ts` data file stays in `skippedFiles`.
5. A JSON file under `src/data/` that no page-map entry names is never read.
