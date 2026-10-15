# Media delivery

## Question
Q1: If the assets-only probe shows static assets ignore Range, how are videos served?
- Keep static assets for everything else and serve media from a range-capable origin (B).
- Keep a narrow Worker after go-live that answers Range for media only, which revises the static review-off contract (B, C for the wrapper part).
- If the probe shows native Range support, the review wrapper skips the Worker for media and no new serving path is needed (A).

### Carries
- Locks: review-off configuration forbids main, binding and run_worker_first (`dev-cf-workers-deploy/scripts/deploy-core.ts:2759-2766`), and the review wrapper must match the kit (`REVIEW_WRAPPER_MISMATCH`, `deploy-core.ts:435-449`).
- Related: [workers-deploy-run](../../workers-deploy-run/CHART.md) owns review deploy and header persistence, including [headers-owner](../../workers-deploy-run/forks/headers-owner.md).
- Related: [form-uploads deploy-shape](../../form-uploads/forks/deploy-shape.md) Taken 2026-10-15 adds a static-site Worker capability (entry, ASSETS binding, exact Worker-first paths) for upload sites. A media Worker after go-live reuses that capability rather than adding a second one (A,B,C in its exchange).

## Findings
- Live 2026-10-15 GET with `Range: bytes=0-1023` on the seed's workers.dev MP4: 200, full 2,764,747 bytes, no Content-Range, on a cache HIT (seed) and on a MISS (B).
- The review wrapper passes non-HTML straight to `env.ASSETS.fetch(request)` (`dev-cf-workers-deploy/kit/lens-review-worker.mjs:30-33`). Go-live writes a static config with no Worker (`deploy-core.ts:634-641`, B), so a wrapper-only fix cannot meet the production expectation (B).
- Cloudflare's static assets binding and overview pages (updated 2026-10-12) and limits page (updated 2026-04-23) say nothing about Range (A, read 2026-10-15). C's claim that the docs confirm 200 is not in them. The EmDash Worker does not proxy assets through ASSETS (`pattern-emdash-worker.ts`, A checked).
- Cache API can serve a Range from a stored object with Content-Length, but cache.put refuses a 206 (https://developers.cloudflare.com/workers/runtime-apis/cache/, read 2026-10-15, B). That is not a guarantee for ASSETS.
- HTTP lets a server ignore Range (RFC 9110 section 14, B), but this destination needs seeking to work. Bounded, suffix and open-ended ranges, 416, HEAD and validators all need defined answers (B).
- Pitfall: buffering a whole video in Worker memory to slice it (B,C).
