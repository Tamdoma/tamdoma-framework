# Brief: media-range-seek

## What

Repair `windowStream` in `.claude/skills/dev-cf-workers-deploy/kit/media-range.mjs` so a ranged GET whose start lies past the first source chunk streams exactly the requested bytes instead of hanging, and change `checkMediaRange` in `.claude/skills/dev-cf-workers-deploy/scripts/deploy-core.ts` so deploy verification requests a middle window and a suffix window and requires the full GET to equal the committed file. The repair stays streaming: no whole-file buffering.

## Why

Tamdoma/tamdoma-framework#311: any range starting past the first stream chunk (mid-file, suffix, late open-ended) returns an empty 206 or 502 because `pull` returns after discarding a pre-window chunk without enqueuing, so the stream is never pulled again. Browsers cannot load moov-at-end videos or seek. The deploy check probes only `bytes=1-`, which stays inside chunk 1, so it passes while late ranges fail.

## Done-criteria

1. Through local workerd (Miniflare) with the real ASSETS binding, an asset several stream chunks long answers a bounded window starting past chunk 1, an open-ended range starting past chunk 1 and a suffix range each with 206, the exact `Content-Range` and exactly the requested bytes; on the current kit the same requests fail (red first), for each of the review wrapper, upload worker and media entry boots.
2. Through local workerd with ASSETS bound to the socket-backed source, a bounded window starting several source chunks in and ending well before EOF returns exactly the requested bytes, and the source request is cancelled before all chunks are sent.
3. The existing ranges, 416, HEAD, If-Range, malformed and multi-range behavior, and the window `Content-Length`, are unchanged.
4. `checkMediaRange` requests, per media file of length N, `bytes=S-E` with `S=floor(N/2)`, `E=min(N-1,S+1023)`, and `bytes=-min(1024,N)`, no longer requests `bytes=1-`, and records one `results[]` row per requested range in the existing evidence shape.
5. `checkMediaRange` halts with `MEDIA_RANGE_FAILED` against a served origin that answers the full GET and `bytes=1-` correctly but fails the middle or suffix window, and halts when the full GET body differs from the committed file at any byte outside both windows.
