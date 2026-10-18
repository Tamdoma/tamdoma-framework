# Slot A: blind fork map, video-range

## Fog closed by a read-only probe
- 2026-10-18T00:05Z, anonymous GET, `https://flexadur.withered-silence-050f.workers.dev/images/portfolio-ober.jpg`. flexadur's `wrangler.jsonc` has assets only, no `main` (`/home/ivan/Work/mutual/flexadur/wrangler.jsonc`), and its deploy.yaml has no review block. `Range: bytes=0-1023`, `bytes=99999999-`, `bytes=-500`, and a cache-busting query: every answer 200, full 377,388 bytes, no Content-Range, no Accept-Ranges, `cf-cache-status: HIT`.
- Limits: one site, one jpeg, HIT only, deployed version assumed to match the local config. It matches the seed's MP4 result through the review wrapper, HIT and MISS.
- Conclusion: Workers static assets do not answer Range, with or without a Worker. A wrapper-only change cannot fix review mode by passing Range through, and go-live (no Worker) has no fix at all today. Cloudflare docs are silent (search 2026-10-18 found only the general cache range doc, https://developers.cloudflare.com/cache/reference/range-requests/).

## Systems view
- Wrong sensor: no deploy or go-live check sends a Range request. The defect reached a client device. A media Range check in the existing smoke/go-live verify is the balancing loop that was missing.
- Target: "every media file answers Range" is too wide. The need is seekable media a browser fetches with Range (video, audio). Images and PDFs are served whole by browsers and gain nothing.

## Options if native Range is absent (it is)
- O1 narrow Worker, media paths only, kept after go-live: reuse form-uploads' static-site Worker capability (entry, ASSETS binding, exact Worker-first paths). The handler fetches the asset without Range and returns a 206 window by streaming, never buffering. Handles bounded, open-ended, suffix, 416, HEAD, If-Range against the ETag. Same code in review and production, so one implementation.
- O2 R2 media origin: R2 honors Range natively, but adds an upload sync, a second store of truth for media and a second URL scheme. More moving parts.
- O3 Cache API trick (cache.put full 200, cache.match with Range returns 206): no slicing code, but the Cache API has no effect on workers.dev, which is where review mode runs. Rejected.
- Recommend O1. Cost: the Worker streams the prefix bytes before the window. Bounded by the per-file asset size limit.

## Split
- L1 media-range: range helper plus Worker-first media paths in review and production configs, the review wrapper calling the same helper, and a Range check in deploy verification. Local proof with `wrangler dev` or miniflare covering every range form. Live proof needs a deploy grant on a disposable Worker (review on and off).

## Pitfalls
- Buffering the whole file to slice it (A,B,C earlier).
- Breaking the review-off lock (no main) without amending it narrowly to "media paths only".
- Worker-first paths that also catch HTML would put a Worker on every page.
