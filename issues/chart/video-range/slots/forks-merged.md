# Merged map, video-range

## Fog
1. Probe 2026-10-18T00:05Z (A): anonymous GET on flexadur's workers.dev jpeg. flexadur's `wrangler.jsonc` has assets only, no `main`, and deploy.yaml has no review block. Every Range form (bounded, open-ended, suffix, unsatisfiable, cache-busted) answered 200, full 377,388 bytes, no Content-Range, no Accept-Ranges, HIT. Limits: one site, one jpeg, HIT only, deployed config inferred from the local file (B's D1 caution applies). Together with the seed's review-path MP4 (HIT and MISS), static assets do not answer Range with or without a Worker.
2. So the D2 branch (route media around the wrapper) is closed (A; B's D2 was conditional on native support).

## Systems view
3. Missing sensor: no deploy phase sends a Range request. Liveness demands 200 HTML (`deploy-core.ts:1021,1038`), so media cannot join it (B).
4. Target narrowed: satisfiable single-range GETs for shipped audio/video, from an inventory of built media. Empty media scope is recorded, not a pass. Images, fonts and CSS are out (A,B).

## Serving options (disagreement)
5. O1 R2 media origin (B prefers): R2 honors Range natively. Adds publication, URL mapping, CSP and CORS, versioned keys for rollback.
6. O2 narrow media Worker kept after go-live, extending form-uploads' static-site capability, streaming a window from ASSETS without buffering (A prefers). B's concern: the prefix is still read and discarded.
7. A's case for O2: (a) review sites run on workers.dev with no zone. An R2 bucket's custom domain needs a zone, and r2.dev is not for production, so O1 cannot serve review mode without a Worker anyway. (b) Workers static assets cap each file (25 MiB), bounding the prefix cost. (c) One serving path for review and production, one store of truth for media. (A, not yet checked by B)
8. O3 Cache API: no effect on workers.dev, so it cannot serve review mode (A). Not an ASSETS fix (B).
9. Upload worker is not reusable for media: GET-only, 200 attachment, no range, MP4 excluded, 30-day retention (`kit/upload-worker.mjs:110-130`, `kit/upload-settings.json:10,21`) (B).

## Sensor placement (B, A agrees)
10. One shared media-range checker at S1 review deploy (`deploy-core.ts:2544-2555`), S2 bring-up and review-off (`:3028-3032`, `:3210-3222`), S3 go-live (`:3641-3672`), persisted in the existing evidence shapes (`libraries/contracts.ts:469,503,583,599`). A failure blocks that phase's success write.

## Acceptance (B)
11. P1 byte ranges incl. a start after byte zero, 416. P2 HEAD, If-Range, malformed and multi-range handling defined. P3 real deployed good case per path, cold and warm, review and production, plus planted 200-for-Range. P4 claim only byte delivery unless a real iOS playback and seek is observed.

## Split
12. One leaf media-range: serving path plus the checker at S1-S3. Local proof through the Miniflare review fixture (`test/upload-review-rejection.test.ts:25,51,56`) for P1-P2. P3 needs a new grant for a disposable Worker, review on and off. Old form-upload grant ended 2026-10-16 (`forks/deploy-shape.md:22,26`) (A,B).
