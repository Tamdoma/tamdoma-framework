# Brief: analytics-sink-skip

## What

Render paragraph coverage skips the analytics public-ID sink `src/data/analytics.public.json` as non-page data and lists it among skipped files, while any other eligible unmapped JSON in the census tree still halts `PAIRING_UNMATCHED_FILE`.

## Why

Tamdoma/tamdoma-framework#458: `extractDataFiles` treats every JSON under `src/data` as page data, and the analytics contract fixes its committed sink there, so coverage halts on every site with analytics config and no `src/data/_approved` tree. Consumers patch the installed copy, which each framework update overwrites.

## Done-criteria

1. A built site with `src/data/analytics.public.json`, no `_approved` tree and page data all named by `.page-map.json` passes the extraction and pairing stage of render coverage, with the sink reported as skipped with an analytics reason.
2. The same site with an extra unmapped page JSON under `src/data` still halts `PAIRING_UNMATCHED_FILE` naming that file.
3. An otherwise eligible file with the same name elsewhere in the census tree (e.g. `src/data/pages/analytics.public.json`) is not skipped by the analytics rule and still needs a page-map entry; the existing shared, private and `_approved` root rules are unchanged (B F14).
4. The skipped path equals the sink path the analytics config schema fixes as its `const`, checked by reading that schema.
