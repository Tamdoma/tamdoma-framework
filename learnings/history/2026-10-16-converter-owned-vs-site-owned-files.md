# Case: conversion fit checks flag the converter's own outputs (2026-10-16)

## What happened

`convert-route-families` review: write-profile's rerun mode broke twice because
the new route-family scan classified converter-generated files as site-owned.
(1) A rerun with `--offer-slug` hit `OFFER_URL_TAKEN` on `spring-sale.astro` —
the file the previous run generated. (2) A rerun on a project with an adapted
kept route hit `DATA_IMPORT_REMAINS` on the `../data/shared/*` imports the
adaptation itself injected.

## Evidence

`review-A.md` Fix 1/2 on `emdash-convert-fit/convert-route-families`;
`check-review-rerun-offer-*.log`, `check-review-rerun-kept-*.log`.

## Abstract learning

When a converter gains "don't touch / refuse" classification over the project
tree, every new predicate must treat converter-owned files (the written-hashes
ledger, generated markers) as converter output, not site content. Each new
exemption list needs the ledger check too — the three places that already had
it (kept-route candidacy, ROUTE_OVERWRITES_SSR, DATA_IMPORT_REMAINS skip)
caught it; the two new ones (offer-URL collision, import scan) did not. Probe:
convert once, rerun the same command, diff the verdict.
