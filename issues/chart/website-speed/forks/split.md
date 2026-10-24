# Split

## Question

Q1. How are #375, #376 and #377 handed off?

## Findings

- #376 needs neither an Astro build nor a Lighthouse gate and must not wait on them (B rebuttal B10). #375 and #377 are one asset and measurement outcome. (A,B)
- #375's encode and #377's gate are independent outcomes: the encode lands without the gate and the gate fails a heavy texture without the encode. Neither consumes the other's output. (A, after asset-weight and measurement-home were taken)
- Each GitHub report needs exactly one completion owner (shapes.md).

## Taken

A's pick (autopilot, 2026-10-23): three standalone issues with one leaf each, no `blocked-by`, debate no.

- `pagespeed-rank-preflight` owns Tamdoma/tamdoma-framework#376.
- `brand-raster-webp` owns Tamdoma/tamdoma-framework#375.
- `lighthouse-floor-gate` owns Tamdoma/tamdoma-framework#377.

Reason: each report closes when its own fix lands, the three run side by side, and no index file is needed beyond each ISSUE.md.

Rejected: one epic (adds a container and holds every close until the slowest leaf lands); one issue with #375 and #377 together (their outcomes are independent, and grouping would hold #375's close on the gate).

Consultant dissent: none (single slot; B dropped 2026-10-23).
