# Intake: video-range

## Scope
MP4 and other media on every deployed site answer byte-range requests with 206, Content-Range and Accept-Ranges, in review mode and after go-live, so video plays on iPhone and iPad.

Grouping approved by operator 2026-10-15 ("1a | 2a |", new-seed round). Kept apart from workers-deploy-run so that chart does not wait on a media serving decision.

## Provenance
- GitHub: Tamdoma/tamdoma-framework#266
- Operator: 2026-10-15 chart-issues door, "Let's also do the consulting for the new issues that just came in." Grouping answer "1a | 2a |".

## Source: Tamdoma/tamdoma-framework#266
# dev-cf-workers-deploy: MP4 assets return 200 instead of 206 for Range requests, so iOS Safari will not play video

Source: Tamdoma/tamdoma-framework#266
URL: https://github.com/Tamdoma/tamdoma-framework/issues/266

Unverified intake.

## Observation
Workers static assets ignore byte-range requests. On 2026-10-15, `curl -H 'Range: bytes=0-1023' https://lily-oak-wellness-spa.authoritly.workers.dev/videos/lobby-tour-01.mp4` returned HTTP 200 with the full 2,764,747-byte body and `cf-cache-status: HIT`. The response had no `Content-Range` or `Accept-Ranges` header. A cache-busting query gave the same result, and images behave the same way.

`lens-review-worker.mjs` returns `env.ASSETS.fetch(request)` unchanged for non-HTML responses, so the Range header reaches the assets binding but is not honored.

Consumers cannot patch the wrapper locally. `deploy-core.ts` `assertReviewWrapperMatchesKit` halts with `REVIEW_WRAPPER_MISMATCH` when the wrapper differs from the kit.

## Location
dev-cf-workers-deploy review mode (kit `lens-review-worker.mjs`). Consumer project: lily-oak-wellness-spa, `wrangler.jsonc` with `assets.run_worker_first: true` and `main: lens-review-worker.mjs`.

## Reproduction
1. Deploy a site that ships an MP4 under `public/`, with review mode on.
2. Run `curl -s -D - -o /dev/null -H 'Range: bytes=0-1023' <workers.dev URL>/<path>.mp4`.
3. Observe HTTP 200 with the full body instead of a 206 partial response. This happens on every request.

## Expected behavior
- Media requests with a Range header return 206 with `Content-Range` and `Accept-Ranges: bytes`.
- Unsatisfiable ranges return 416.
- The production configuration after go-live (review off) also answers Range requests with 206.

## Urgency
Autoplaying hero and background MP4s show only the poster image on iPhone and iPad. Known workaround: none in the consumer repo, because the wrapper cannot be edited.

## Source: operator 2026-10-15 new seeds
Let's also do the consulting for the new issues that just came in. Map them out and consult with slot B and C so we can resolve those as well.

Grouping answer: "1a | 2a |" (#260 into blueprint-walk, #261 and #262 into walk-resume, #265 into check-accuracy, new charts emdash-speed for #263 and #264, video-range for #266 and redirect-inventory for #267; #268 checked with one fresh test run before closing).

## Agent findings
New-seed map by A, B and C at 28d1f011c, 2026-10-15, covering seeds #260 to #268: [map-merged](../emdash-speed/slots/map-merged.md), [map-A](../emdash-speed/slots/map-A.md), [map-B](../emdash-speed/slots/map-B.md), [map-C](../emdash-speed/slots/map-C.md), rebuttals [B](../emdash-speed/slots/map-rebuttal-B.md) and [C](../emdash-speed/slots/map-rebuttal-C.md).
- #266 (A,B,C): see [media delivery](forks/media-delivery.md). The assets-only probe narrows the cause but does not choose a serving path if native Range is missing (B rebuttal R4).
- Proof before handoff: the assets-only probe, then one real range request per case on the chosen path, cold and warm, in review and production configuration (A,B).
