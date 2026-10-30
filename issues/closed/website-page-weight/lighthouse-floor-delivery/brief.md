# Brief: lighthouse-floor-delivery

## What

The Lighthouse floor gate measures what the deployed site delivers and does not fail a page on one load-distorted run.

- `_shared/libraries/static-http.mjs` `serveStatic` answers a 200 request for a compressible text type (html, css, js/mjs, json, svg, xml, txt, vtt) whose body is 50 bytes or more with `content-encoding: br` (Brotli quality 5) when the request's `accept-encoding` allows it, else `gzip` when allowed, else identity, always with `vary: accept-encoding`; compression applies after any HTML transform; Range responses and all other types stay identity bytes. The header comment states this.
- `dev-build-astro/scripts/verify-lighthouse-floor.js` runs each selected page once; a below-floor page runs again, up to three runs, stopping as soon as one run reaches the floor, and its best score governs. Every run line prints score, `environment.benchmarkIndex` and the 1-minute load average. A below-floor run with `benchmarkIndex <= 1000` ends that page with `LIGHTHOUSE_ENVIRONMENT:<route>` (earlier runs printed) instead of a floor verdict; `LIGHTHOUSE_FLOOR` needs three below-floor runs all above 1000. Any non-pass exits non-zero.
- `dev-build-astro/subroutines/phases/post-build-gate.md` lists `LIGHTHOUSE_ENVIRONMENT` as a measurement result, not a site defect: rerun the gate once on a quiet machine, and a second environment result goes to the operator.

## Why

#482: the gate served dist uncompressed (about 96 KB more text on the critical path than the Cloudflare-served site) and took one run per page on a loaded host, so the same build scored 52, 71 and 81 in the gate against 85 on a quiet compressing server, and the phase blocked on a defect the deployed site does not have. Lighthouse's own slow-host signal (benchmark index at or below 1000) did not fire on this 32-core host at load average 25 (measured 4913.5), so it cannot be the only guard.

## Done-criteria

1. `serveStatic` returns Brotli-encoded bytes that decode to the exact file for each of html, css, js, mjs, json, svg, xml, txt and vtt files requested offering `br` (A,C), gzip for a request offering only `gzip`, and identity for a request offering neither, each with `vary: accept-encoding`; a png, an mp4, a range request on a text file, and a text body under 50 bytes stay identity bytes; an HTML transform's output is what gets compressed; on the base commit every response is identity.
2. The floor gate's run policy, fed report sequences, yields: a page passing on the first run runs once; a page below the floor on run one and at the floor on run two passes after two runs; three below-floor runs with benchmark index above 1000 give `LIGHTHOUSE_FLOOR` with all three runs printed; a below-floor run with benchmark index 1000 or below gives `LIGHTHOUSE_ENVIRONMENT` at that run, not `LIGHTHOUSE_FLOOR`; every run line carries score, benchmark index and load average; a missing score keeps its current `LIGHTHOUSE_SCORE_MISSING` verdict.
3. `post-build-gate.md` names `LIGHTHOUSE_ENVIRONMENT` with its one-rerun-then-operator remedy and the per-run evidence fields.
