# Brief: header-fit-at-save

## What

`check-site-design.ts <site_root>` measures the header of the scratch prepare preview's home page, which `pinnedRendererViolations` already renders, with the existing `measurePhoneHeader` and `measureHeaderFit` over `serveStatic`, one browser launch per single-site run, at every header width the rendered review measures (360, 390, 1024, 1440). It judges with `measuredStateFailures`, moved from `verify-rendered-review.ts` to `_shared/libraries/` and imported by both the save check and the review, the review's copy removed. The widths come from one list exported by `satellite-site-capture.ts` (already hashed by `measurementIdentity`) and imported by the review (`measuredStateFailures`, `requireMeasuredJudged`) and the save check (B,C). The measure runs last, only when every other rule passed, before the scratch delete, never in `--network` mode. A misfit refuses `SITE_PACKAGE_HEADER_FIT: <width>: <failure>`; a failed browser launch refuses loudly. `SITE_PACKAGE_RULES` gains one line so the designer reads what the checker enforces. `SATELLITE_REVIEW_CAPTURE_STUB=1` skips the measure with one stderr line; every suite caller of the save check sets it, CLI spawn helpers (the `run-fixture-network.ts` design-check spawns included) and in-process callers of `pinnedRendererViolations` (B). `record-homepage-chain.ts` already deletes the stub before the design session and needs no edit (B).

## Why

#863: phone headers misfit on 7 of 10 sites (C) and were found only at rendered review, after build, capture and paid review, then repaired one round at a time. The save check renders the same header bytes and never measures them. Measuring where the package is saved, with the review's own judge, closes the loop at its source and keeps one definition of fit.

## Done-criteria

1. A #863-shaped package (a fixed-width logo beside a long menu label) is refused by the save check run without the stub, exit 1, with a `SITE_PACKAGE_HEADER_FIT` line naming 360. Proof: own test on real prepare output, failing before the change.
2. A fitting package passes the same unstubbed save check. Proof: own test.
3. Save and review judge header fit with one function, and the header widths have one definition imported by capture, review and save. Proof: the diff.
4. With the stub set the save check skips the measure and says so on stderr; no suite lane in `cheap` launches a browser through the save check. Proof: existing tests green and the diff. (B)
5. When the browser cannot launch, the save check refuses and never passes. Proof: own test.
6. The package rules text carries the header-fit rule once. Proof: existing rules-context tests green.
